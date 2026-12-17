import { headers } from 'next/headers';
import { NextResponse } from 'next/server';
import { cache } from 'react';
import { prisma } from './prisma';

/**
 * Resolves the current tenant from the request headers
 * injected by the global Next.js middleware.
 */
// ⚡ IN-MEMORY CACHE + SINGLEFLIGHT LOCK for resolved tenants (Prevents DB pool spikes when TTL expires)
const tenantCache = new Map<string, { tenant: any, expires: number }>();
const tenantPendingMap = new Map<string, Promise<any>>();
const TENANT_CACHE_TTL = 60 * 1000; // 1 minute cache

/**
 * Resolves the current tenant from the request headers
 * injected by the global Next.js middleware.
 */
export const getTenantFromRequest = cache(async () => {
    if (process.env.MOCK_TENANT_ID) {
        return {
            _id: process.env.MOCK_TENANT_ID,
            name: 'Mock Tenant',
            slug: 'mock',
            isActive: true,
        };
    }
    let slug: string | null = null;
    try {
        const headersList = await (headers as any)();
        slug = headersList.get('x-tenant-slug');

        // 1. ⚡ FIRST FALLBACK: Check if a query parameter was passed in the URL (via x-url or referer header)
        if (!slug || slug === 'default') {
            const fullUrl = headersList.get('x-url');
            if (fullUrl) {
                try {
                    const url = new URL(fullUrl);
                    const urlTenant = url.searchParams.get('tenant');
                    if (urlTenant) {
                        slug = urlTenant;
                    }
                } catch {}
            }
        }

        if (!slug || slug === 'default') {
            const referer = headersList.get('referer');
            if (referer) {
                try {
                    const refTenant = new URL(referer).searchParams.get('tenant');
                    if (refTenant) {
                        slug = refTenant;
                    }
                } catch {}
            }
        }

        // 2. ⚡ SECOND FALLBACK: Resolve from cookies if still missing
        if (!slug || slug === 'default') {
            const cookiesList = headersList.get('cookie') || '';
            const match = cookiesList.match(/(?:^|;\s*)tenant-slug=([^;]+)/);
            if (match) {
                slug = decodeURIComponent(match[1]);
            }
        }

        // 3. ⚡ THIRD FALLBACK: Resolve from Host header if still missing
        if (!slug || slug === 'default') {
            const host = headersList.get('host') || '';
            if (host.includes('.localhost')) {
                slug = host.split('.localhost')[0];
            } else if (host.includes('.hosteleaze.com')) {
                const sub = host.split('.hosteleaze.com')[0];
                if (sub !== 'www') slug = sub;
            } else if (host.includes('.railway.app')) {
                const sub = host.split('.railway.app')[0];
                if (sub && !sub.includes('hostelease') && !sub.includes('hosteleaze')) {
                    slug = sub;
                }
            }
        }
    } catch (hErr) {
        // Headers not available in direct context
    }

    // 🛠️ FALLBACK: If resolving via main domain/localhost (no specific subdomain),
    // default to NEXT_PUBLIC_TENANT_SLUG or the main active tenant ("ogi") so production works seamlessly.
    if (!slug || slug === 'default' || slug === 'www' || slug === 'localhost' || slug.includes(':')) {
        const envSlug = process.env.NEXT_PUBLIC_TENANT_SLUG;
        slug = envSlug || 'ogi';
    }

    let normalizedSlug = (slug || 'ogi').toLowerCase();
    // ⚡ OIST / OGI ALIAS SUPPORT: Map 'oist' slug to 'ogi' which is the database slug for OGI tenant.
    if (normalizedSlug === 'oist') {
        normalizedSlug = 'ogi';
    }

    // ⚡ Check local memory cache first
    const cached = tenantCache.get(normalizedSlug);
    if (cached && cached.expires > Date.now()) {
        return cached.tenant;
    }

    // Coalesce concurrent cold lookups for the same tenant slug onto one DB query
    const pending = tenantPendingMap.get(normalizedSlug);
    if (pending) {
        return pending;
    }

    const resolvePromise = (async () => {
        let tenant: any = null;
        let dbLookupFailed = false;
        try {
            const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(normalizedSlug);
            tenant = await prisma.tenant.findFirst({
                where: {
                    OR: [
                        { slug: normalizedSlug },
                        ...(isUuid ? [{ id: normalizedSlug }] : [])
                    ],
                    isDeleted: false
                }
            });
        } catch (prismaErr: any) {
            dbLookupFailed = true;
            console.warn(`⚠️ [Tenant] Prisma lookup failed for "${normalizedSlug}":`, prismaErr?.message);
        }

        // Default fallback ONLY for OGI / OIST tenant when database server is unreachable
        if (dbLookupFailed && !tenant && (normalizedSlug === 'ogi' || normalizedSlug === 'oist' || normalizedSlug === '26739d24-0214-409b-aa81-42e628e88c2b')) {
            tenant = {
                id: "26739d24-0214-409b-aa81-42e628e88c2b",
                name: "ORIENTAL GROUP OF INSTITUTES",
                slug: "ogi",
                logoUrl: "https://cdn.hosteleaze.in/tenants/ogi/logo.png",
                subscriptionStatus: "active",
                subscriptionEndDate: "2028-12-31T23:59:59.999Z",
                isActive: true
            };
        }

        // If DB lookup failed transiently, fall back to last known cached tenant instead of failing the request
        if (dbLookupFailed && !tenant && cached?.tenant) {
            return cached.tenant;
        }

        if (!tenant) {
            return null;
        }

        // Map tenant to camelCase structure expected by app
        const resolvedTenant = {
            _id: tenant.id,
            name: tenant.name,
            slug: tenant.slug,
            campusCode: (tenant as any).campusCode || null,
            logo: tenant.logoUrl || tenant.logo,
            logoUrl: tenant.logoUrl || tenant.logo,
            primaryColor: tenant.primaryColor,
            secondaryColor: tenant.secondaryColor,
            subscriptionStatus: tenant.subscriptionStatus,
            subscriptionEndDate: tenant.subscriptionEndDate,
            isActive: tenant.isActive,
            adminEmail: tenant.adminEmail,
            createdAt: tenant.createdAt,
            defaultCountryCode: (tenant as any).defaultCountryCode || (tenant as any).default_country_code || "+91",
        };

        // Store in cache
        tenantCache.set(normalizedSlug, {
            tenant: resolvedTenant,
            expires: Date.now() + TENANT_CACHE_TTL
        });

        return resolvedTenant;
    })();

    tenantPendingMap.set(normalizedSlug, resolvePromise);
    try {
        return await resolvePromise;
    } finally {
        tenantPendingMap.delete(normalizedSlug);
    }
});

/**
 * Gets the tenantId string from the current request context.
 * Useful for filtering database queries.
 */
export async function getCurrentTenantId() {
    const tenant = await getTenantFromRequest();
    return tenant ? tenant._id.toString() : null;
}

/**
 * Resolves tenant ID directly from an incoming NextRequest, honoring an explicit
 * `?tenant=<slug>` query param first (preventing cross-tab cookie collisions)
 * before falling back to `getCurrentTenantId()`.
 */
export async function resolveRequestTenantId(request?: { nextUrl?: { searchParams: URLSearchParams } } | null): Promise<string | null> {
    const rawSlug = request?.nextUrl?.searchParams?.get('tenant')?.trim().toLowerCase();
    if (rawSlug && rawSlug !== 'default') {
        const normalizedSlug = rawSlug === 'oist' ? 'ogi' : rawSlug;
        const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(normalizedSlug);
        try {
            const tenant = await prisma.tenant.findFirst({
                where: {
                    OR: [
                        { slug: normalizedSlug },
                        ...(isUuid ? [{ id: normalizedSlug }] : [])
                    ],
                    isDeleted: false
                },
                select: { id: true }
            });
            return tenant?.id ? tenant.id.toString() : null;
        } catch {
            return null;
        }
    }
    return await getCurrentTenantId().catch(() => null);
}

/**
 * Returns tenant-specific UI configurations like branding colors and name.
 */
export async function getTenantConfig(options?: { universityBankDetails?: any }) {
    const tenant = await getTenantFromRequest();
    if (!tenant) return null;

    let defaultCountryCode = "+91";
    try {
        let bankDetails: any = options?.universityBankDetails;
        if (bankDetails === undefined) {
            const { prisma } = await import("@/lib/prisma");
            const settings = await prisma.adminSettings.findFirst({
                where: { tenantId: tenant._id },
                select: { universityBankDetails: true }
            });
            bankDetails = settings?.universityBankDetails || {};
        }
        if (bankDetails?.defaultCountryCode) {
            defaultCountryCode = bankDetails.defaultCountryCode;
        }
    } catch (err) {
        // Fallback to default
    }

    return {
        name: tenant.name,
        slug: tenant.slug,
        campusCode: (tenant as any).campusCode || null,
        logo: tenant.logo,
        primaryColor: tenant.primaryColor,
        secondaryColor: tenant.secondaryColor,
        defaultCountryCode,
    };
}

const subscriptionStatusCache = new Map<string, { status: any; expires: number }>();
const subscriptionStatusPendingMap = new Map<string, Promise<any>>();
const SUBSCRIPTION_STATUS_CACHE_TTL = 15 * 1000; // 15s cache + singleflight prevents DB pool spikes

export function clearSubscriptionStatusCache(tenantId?: string) {
    if (tenantId) {
        subscriptionStatusCache.delete(String(tenantId));
    } else {
        subscriptionStatusCache.clear();
    }
}

/**
 * Returns the subscription status and days remaining for the current tenant.
 */
export async function getSubscriptionStatus(options?: { universityBankDetails?: any }) {
    const tenant = await getTenantFromRequest();
    if (!tenant) return null;

    const tenantId = String(tenant._id || tenant.id);
    const nowMs = Date.now();
    const cached = subscriptionStatusCache.get(tenantId);
    if (cached && cached.expires > nowMs) {
        return cached.status;
    }

    const pending = subscriptionStatusPendingMap.get(tenantId);
    if (pending) {
        return pending;
    }

    const resolveStatusPromise = (async () => {
        let freshTenant: any = null;
        try {
            freshTenant = await prisma.tenant.findUnique({
                where: { id: tenantId },
                select: { subscriptionStatus: true, subscriptionEndDate: true, isActive: true, logoUrl: true, name: true }
            });
        } catch (e) {}

        if (freshTenant) {
            tenant.subscriptionStatus = freshTenant.subscriptionStatus || tenant.subscriptionStatus;
            tenant.subscriptionEndDate = freshTenant.subscriptionEndDate || tenant.subscriptionEndDate;
            tenant.isActive = freshTenant.isActive !== undefined ? freshTenant.isActive : tenant.isActive;
            tenant.name = freshTenant.name || tenant.name;
            if (freshTenant.logoUrl) {
                tenant.logo = freshTenant.logoUrl;
                tenant.logoUrl = freshTenant.logoUrl;
            }
        }

        const now = new Date();
        const rawEndDate = tenant.subscriptionEndDate ? new Date(tenant.subscriptionEndDate) : null;
        let endOfDayDate: Date | null = null;
        let daysRemaining = null;

        if (rawEndDate && !isNaN(rawEndDate.getTime())) {
            // Extract the calendar date string (YYYY-MM-DD)
            const iso = rawEndDate.toISOString();
            const datePart = iso.split('T')[0];
            // In Indian Standard Time (Asia/Kolkata, +05:30), the subscription expires strictly at 23:59:59.999 IST of that date
            const istEndOfDay = new Date(`${datePart}T23:59:59.999+05:30`);
            // If the stored date has non-zero UTC hours (e.g. an exact renewal timestamp later than midnight), use the later of the two
            endOfDayDate = (rawEndDate.getUTCHours() === 0 && rawEndDate.getUTCMinutes() === 0)
                ? istEndOfDay
                : (istEndOfDay.getTime() > rawEndDate.getTime() ? istEndOfDay : rawEndDate);

            const diffTime = endOfDayDate.getTime() - now.getTime();
            daysRemaining = Math.max(0, Math.ceil(diffTime / (1000 * 60 * 60 * 24)));
        }

        const [studentCount, fetchedSettings] = await Promise.all([
            prisma.student.count({ where: { tenantId } }).catch(() => 0),
            options?.universityBankDetails !== undefined
                ? Promise.resolve({ universityBankDetails: options.universityBankDetails })
                : prisma.adminSettings.findFirst({
                    where: { tenantId },
                    select: { universityBankDetails: true }
                }).catch(() => null),
        ]);

        const bankDetails: any = fetchedSettings?.universityBankDetails || {};
        const renewalUtr = bankDetails.renewalUtr || null;
        const renewalStatus = bankDetails.renewalStatus || null;
        const renewalSubmittedAt = bankDetails.renewalSubmittedAt || null;
        const fallbackStudentCount = bankDetails?.totalHostelars ? Number(bankDetails.totalHostelars) : 0;

        const isExpired = (endOfDayDate && now > endOfDayDate) || tenant.subscriptionStatus === 'expired' || tenant.isActive === false;
        const isWarning = !isExpired && daysRemaining !== null && daysRemaining <= 7 && daysRemaining >= 0;

        const logo = freshTenant?.logoUrl || tenant.logo || tenant.logoUrl || null;

        const resolvedStatus = {
            status: tenant.subscriptionStatus || "active",
            isActive: tenant.isActive !== false,
            endDate: endOfDayDate || rawEndDate,
            rawEndDate: rawEndDate,
            startDate: tenant.createdAt,
            name: freshTenant?.name || tenant.name,
            logo: logo,
            logoUrl: logo,
            tenantId: tenantId,
            daysRemaining: daysRemaining,
            studentCount: studentCount > 0 ? studentCount : (fallbackStudentCount > 0 ? fallbackStudentCount : 0),
            isWarning,
            isExpired,
            renewalUtr,
            renewalStatus,
            renewalSubmittedAt
        };

        subscriptionStatusCache.set(tenantId, {
            status: resolvedStatus,
            expires: Date.now() + SUBSCRIPTION_STATUS_CACHE_TTL
        });

        return resolvedStatus;
    })();

    subscriptionStatusPendingMap.set(tenantId, resolveStatusPromise);
    try {
        return await resolveStatusPromise;
    } finally {
        subscriptionStatusPendingMap.delete(tenantId);
    }
}

/**
 * Asserts that the current tenant's subscription is active.
 * Returns an HTTP 403 Forbidden Response if the subscription has ended.
 */
export async function assertTenantActive() {
    const status = await getSubscriptionStatus();
    if (status && status.isExpired) {
        return {
            allowed: false,
            response: NextResponse.json(
                {
                    error: "College subscription has ended. Please contact your administration to renew the service.",
                    isExpired: true,
                    subscriptionStatus: status.status,
                    daysRemaining: 0
                },
                { status: 403 }
            )
        };
    }
    return { allowed: true, status };
}

const tenantByIdCache = new Map<string, { tenant: any, expires: number }>();
const tenantByIdPendingMap = new Map<string, Promise<any>>();

/**
 * Finds a tenant by its internal ID.
 */
export async function getTenantById(id: string) {
    if (!id) return null;
    const cached = tenantByIdCache.get(id);
    if (cached && cached.expires > Date.now()) {
        return cached.tenant;
    }

    const pending = tenantByIdPendingMap.get(id);
    if (pending) {
        return pending;
    }

    const lookupPromise = (async () => {
        const tenant = await prisma.tenant.findUnique({
            where: { id }
        });

        if (!tenant) return null;
        const resolved = {
            _id: tenant.id,
            name: tenant.name,
            slug: tenant.slug,
            createdAt: tenant.createdAt,
            subscriptionEndDate: tenant.subscriptionEndDate,
            subscriptionStatus: tenant.subscriptionStatus
        };

        tenantByIdCache.set(id, {
            tenant: resolved,
            expires: Date.now() + 5 * 60 * 1000 // 5 minutes cache
        });

        return resolved;
    })();

    tenantByIdPendingMap.set(id, lookupPromise);
    try {
        return await lookupPromise;
    } finally {
        tenantByIdPendingMap.delete(id);
    }
}

