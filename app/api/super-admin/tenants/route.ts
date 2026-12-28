import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { allocateNextCampusCode } from "@/lib/campusCode";
import { buildDefaultFormBuilderConfig } from "@/lib/formTemplates";
import { sanitizeCustomPricingPayload } from "@/lib/subscriptionPricing";
import crypto from "crypto";
import { isSuperAdminSession } from "@/lib/authSession";
import { clearSettingsCache } from "@/lib/dbAdapter";
import { clearSubscriptionStatusCache } from "@/lib/tenant";
import { uploadDataUrlToR2IfNeeded } from "@/lib/r2Storage";

export const dynamic = 'force-dynamic';
export const revalidate = 0;

/**
 * GET: Fetch all colleges (Tenants) with extended stats
 * ?deleted=true to fetch Recycle Bin items
 */
export async function GET(request: NextRequest) {
    try {
    if (!isSuperAdminSession(request)) return NextResponse.json({ success: false, error: "Super admin access required" }, { status: 403 });
        const url = new URL(request.url);
        const showDeleted = url.searchParams.get('deleted') === 'true';
        
        const now = new Date();
        const tenMinutesAgo = new Date(now.getTime() - 10 * 60 * 1000);

        // 1. Fetch tenants with deletion filter from Railway PostgreSQL (Prisma)
        const prismaTenants = await prisma.tenant.findMany({
            where: showDeleted ? { isDeleted: true } : { isDeleted: false },
            orderBy: { createdAt: 'desc' }
        });

        const tenants = prismaTenants.map((t: any) => ({
            id: t.id,
            name: t.name,
            slug: t.slug,
            campus_code: t.campusCode || null,
            admin_email: t.adminEmail,
            is_active: t.isActive,
            is_deleted: t.isDeleted || false,
            deleted_at: t.deletedAt,
            subscription_status: t.subscriptionStatus,
            subscription_end_date: t.subscriptionEndDate,
            primary_color: t.primaryColor,
            created_at: t.createdAt,
            logo_url: t.logoUrl
        }));

        const tenantIds = tenants.map((t: any) => t.id);

        // 2. Get batched counts & settings per tenant in 3 queries total (scales cleanly for 100+ colleges)
        const statsMap = new Map<string, any>();
        if (tenantIds.length > 0) {
            const [studentCounts, trafficCounts, allSettings] = await Promise.all([
                prisma.student.groupBy({
                    by: ['tenantId'],
                    where: { tenantId: { in: tenantIds } },
                    _count: { _all: true },
                }).catch(() => []),
                prisma.attendance.groupBy({
                    by: ['tenantId'],
                    where: { tenantId: { in: tenantIds }, timestamp: { gte: tenMinutesAgo } },
                    _count: { _all: true },
                }).catch(() => []),
                prisma.adminSettings.findMany({
                    where: { tenantId: { in: tenantIds } },
                    select: { tenantId: true, universityBankDetails: true },
                }).catch(() => []),
            ]);

            const studentCountMap = new Map<string, number>(
                (studentCounts as any[]).map((row) => [row.tenantId, row._count?._all || 0])
            );
            const trafficMap = new Map<string, number>(
                (trafficCounts as any[]).map((row) => [row.tenantId, row._count?._all || 0])
            );
            const settingsMap = new Map<string, any>();
            for (const s of allSettings as any[]) {
                if (s?.tenantId && !settingsMap.has(s.tenantId)) {
                    settingsMap.set(s.tenantId, s.universityBankDetails || {});
                }
            }

            for (const id of tenantIds) {
                const bankDetails: any = settingsMap.get(id) || {};
                statsMap.set(id, {
                    id,
                    studentCount: studentCountMap.get(id) || 0,
                    liveTraffic: trafficMap.get(id) || 0,
                    renewalUtr: bankDetails.renewalUtr || null,
                    renewalStatus: bankDetails.renewalStatus || null,
                    renewalSubmittedAt: bankDetails.renewalSubmittedAt || null,
                    contactName: bankDetails.contactName || null,
                    contactPhone: bankDetails.contactPhone || null,
                    officialEmail: bankDetails.email || null,
                    address: bankDetails.address || null,
                    phone: bankDetails.phone || null,
                    gstin: bankDetails.gstin || null,
                    totalHostelars: bankDetails.totalHostelars || null,
                    features: bankDetails.features || { smsEnabled: true, biometricEnabled: true, advancedAnalytics: false },
                    storageBytes: bankDetails.lastStorageBytes || null,
                    storageQuotaMb: bankDetails.storageQuotaMb || 100,
                    customPricing: bankDetails.customPricing || null,
                });
            }
        }

        const formattedTenants = tenants.map((t: any) => {
            const stats = statsMap.get(t.id) as any;
            return {
                _id: t.id,
                name: t.name,
                slug: t.slug,
                campusCode: t.campus_code || null,
                logoUrl: t.logo_url,
                logo: t.logo_url,
                adminEmail: t.admin_email,
                isActive: t.is_active,
                isDeleted: t.is_deleted || false,
                deletedAt: t.deleted_at,
                subscriptionStatus: t.subscription_status,
                subscriptionEndDate: t.subscription_end_date,
                primaryColor: t.primary_color,
                createdAt: t.created_at,
                studentCount: stats?.studentCount || 0,
                liveTraffic: stats?.liveTraffic || 0,
                renewalUtr: stats?.renewalUtr || null,
                renewalStatus: stats?.renewalStatus || null,
                renewalSubmittedAt: stats?.renewalSubmittedAt || null,
                contactName: stats?.contactName || null,
                contactPhone: stats?.contactPhone || null,
                officialEmail: stats?.officialEmail || null,
                address: stats?.address || null,
                phone: stats?.phone || null,
                gstin: stats?.gstin || null,
                totalHostelars: stats?.totalHostelars || null,
                features: stats?.features,
                storageBytes: stats?.storageBytes || 0,
                storageQuotaMb: stats?.storageQuotaMb || 100,
                customPricing: stats?.customPricing || null
            };
        });

        let globalPulse = 0;
        try {
            globalPulse = await prisma.attendance.count({ where: { timestamp: { gte: tenMinutesAgo } } });
        } catch {
            globalPulse = 0;
        }

        return NextResponse.json({ 
            success: true, 
            tenants: formattedTenants,
            ...(showDeleted ? {} : {
                globalStats: {
                    totalActiveTraffic: globalPulse || 0,
                    revenueSummary: {
                        active: tenants.filter((t: any) => t.subscription_status === 'active').length || 0,
                        trial: tenants.filter((t: any) => t.subscription_status === 'trial').length || 0,
                        expired: tenants.filter((t: any) => t.subscription_status === 'expired').length || 0
                    }
                }
            })
        });
    } catch (error: any) {
        return NextResponse.json({ success: false, error: error.message }, { status: 500 });
    }
}

/**
 * POST: Restore a Tenant or Add New
 */
export async function POST(request: NextRequest) {
    try {
    if (!isSuperAdminSession(request)) return NextResponse.json({ success: false, error: "Super admin access required" }, { status: 403 });
        const body = await request.json();
        const { action, id } = body;

        // Handle Restore Action
        if (action === "restore" && id) {
            await prisma.tenant.updateMany({
                where: { id },
                data: { isDeleted: false, deletedAt: null }
            });
            
            return NextResponse.json({ success: true, message: "University restored to active duty." });
        }

        const { name, slug, adminEmail, subscriptionStatus, primaryColor, logoUrl, logo } = body;
        if (!name || !slug || !adminEmail) {
            return NextResponse.json({ success: false, error: "Missing required fields" }, { status: 400 });
        }

        const cleanSlug = slug.toLowerCase().trim();

        // Check if slug exists in Prisma
        const existingInPrisma = await prisma.tenant.findUnique({
            where: { slug: cleanSlug }
        }).catch(() => null);

        if (existingInPrisma) {
            return NextResponse.json({ success: false, error: "This slug/subdomain is already taken" }, { status: 409 });
        }

        const tenantId = crypto.randomUUID();
        const campusCode = await allocateNextCampusCode();
        const tenantEndDate = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);

        const [newTenant] = await prisma.$transaction([
            (prisma.tenant as any).create({
                data: {
                    id: tenantId,
                    name,
                    slug: cleanSlug,
                    campusCode,
                    adminEmail,
                    subscriptionStatus: subscriptionStatus || 'trial',
                    primaryColor: primaryColor || '#3b82f6',
                    isActive: true,
                    subscriptionEndDate: tenantEndDate,
                    logoUrl: await uploadDataUrlToR2IfNeeded(logoUrl || logo || null, `tenants/${cleanSlug.replace(/[^a-z0-9-]/g, "")}/branding/logo`)
                }
            }),
            prisma.adminSettings.create({
                data: {
                    tenantId,
                    adminPassword: "",
                    wardenPassword: "",
                    getpassPassword: "",
                    formBuilderConfig: buildDefaultFormBuilderConfig({ tenantSlug: cleanSlug }) as any,
                }
            })
        ]);

        return NextResponse.json({
            success: true,
            tenant: {
                _id: newTenant.id,
                name: newTenant.name,
                slug: newTenant.slug,
                campusCode: newTenant.campusCode || campusCode,
                logoUrl: newTenant.logoUrl,
                logo: newTenant.logoUrl,
                adminEmail: newTenant.adminEmail,
                subscriptionStatus: newTenant.subscriptionStatus || 'trial',
                isActive: true
            }
        });
    } catch (error: any) {
        return NextResponse.json({ success: false, error: error.message }, { status: 500 });
    }
}

/**
 * PATCH: Update University Status/Subscription
 */
export async function PATCH(request: NextRequest) {
    try {
    if (!isSuperAdminSession(request)) return NextResponse.json({ success: false, error: "Super admin access required" }, { status: 403 });
        const body = await request.json();
        const { id, is_active, subscriptionStatus, subscriptionEndDate, createdAt, contactName, contactPhone, totalHostelars, features, storageQuotaMb, customPricing, name, logoUrl, logo } = body;

        if (!id) return NextResponse.json({ success: false, error: "Tenant ID is required" }, { status: 400 });

        const updateData: any = {};
        if (name) updateData.name = name;
        if (logoUrl !== undefined || logo !== undefined) {
            const rawLogo = logoUrl !== undefined ? logoUrl : logo;
            const safeFolder = String(id).toLowerCase().replace(/[^a-z0-9-]/g, "");
            updateData.logoUrl = await uploadDataUrlToR2IfNeeded(rawLogo, `tenants/${safeFolder}/branding/logo`);
        }
        if (typeof is_active !== 'undefined') updateData.isActive = is_active;
        if (subscriptionStatus) updateData.subscriptionStatus = subscriptionStatus;
        if (typeof subscriptionEndDate !== 'undefined') {
            updateData.subscriptionEndDate = subscriptionEndDate ? new Date(subscriptionEndDate) : null;
        }
        if (typeof createdAt !== 'undefined') {
            updateData.createdAt = createdAt ? new Date(createdAt) : undefined;
        }

        // Run tenant update and adminSettings read in parallel to cut remote DB round-trip latency
        const hasContactUpdates = contactName !== undefined || contactPhone !== undefined || totalHostelars !== undefined || features !== undefined || storageQuotaMb !== undefined || customPricing !== undefined;
        const needsSettingsUpdate = Boolean(subscriptionStatus || subscriptionEndDate || hasContactUpdates);

        const [tenant, existingSettings] = await Promise.all([
            prisma.tenant.update({
                where: { id },
                data: updateData
            }),
            needsSettingsUpdate
                ? prisma.adminSettings.findFirst({ where: { tenantId: id } })
                : Promise.resolve(null),
        ]);
        clearSubscriptionStatusCache(id);

        // Update admin_settings in Railway PostgreSQL
        let bankDetails: any = (existingSettings?.universityBankDetails as any) || {};

        if (needsSettingsUpdate) {
            if (subscriptionStatus || subscriptionEndDate) {
                delete bankDetails.renewalUtr;
                delete bankDetails.renewalStatus;
                delete bankDetails.renewalSubmittedAt;
            }

            if (hasContactUpdates) {
                if (contactName !== undefined) bankDetails.contactName = contactName;
                if (contactPhone !== undefined) bankDetails.contactPhone = contactPhone;
                if (totalHostelars !== undefined) bankDetails.totalHostelars = totalHostelars;
                if (features !== undefined) bankDetails.features = features;
                if (storageQuotaMb !== undefined) bankDetails.storageQuotaMb = Number(storageQuotaMb) || 100;
                if (customPricing !== undefined) {
                    const sanitized = sanitizeCustomPricingPayload(customPricing);
                    if (sanitized) bankDetails.customPricing = sanitized;
                    else delete bankDetails.customPricing;
                }
            }

            if (existingSettings) {
                await prisma.adminSettings.update({
                    where: { id: existingSettings.id },
                    data: { universityBankDetails: bankDetails }
                });
            } else {
                await prisma.adminSettings.create({
                    data: { tenantId: id, universityBankDetails: bankDetails }
                });
            }
            clearSettingsCache(id);
        }

        const formattedTenant = {
            _id: tenant.id,
            name: tenant.name,
            slug: tenant.slug,
            logoUrl: tenant.logoUrl,
            logo: tenant.logoUrl,
            adminEmail: tenant.adminEmail,
            officialEmail: bankDetails.email || null,
            address: bankDetails.address || null,
            phone: bankDetails.phone || null,
            gstin: bankDetails.gstin || null,
            isActive: tenant.isActive,
            subscriptionStatus: tenant.subscriptionStatus,
            subscriptionEndDate: tenant.subscriptionEndDate,
            primaryColor: tenant.primaryColor,
            createdAt: tenant.createdAt,
            contactName: bankDetails.contactName || contactName,
            contactPhone: bankDetails.contactPhone || contactPhone,
            totalHostelars: bankDetails.totalHostelars || totalHostelars,
            features: bankDetails.features || features,
            storageQuotaMb: bankDetails.storageQuotaMb || Number(storageQuotaMb) || 100,
            customPricing: bankDetails.customPricing || null
        };

        return NextResponse.json({ success: true, tenant: formattedTenant });
    } catch (error: any) {
        console.error("Error updating tenant:", error);
        return NextResponse.json({ success: false, error: error.message }, { status: 500 });
    }
}

/**
 * DELETE: Soft Delete or Final Purge
 */
export async function DELETE(request: NextRequest) {
    try {
    if (!isSuperAdminSession(request)) return NextResponse.json({ success: false, error: "Super admin access required" }, { status: 403 });
        const url = new URL(request.url);
        const id = url.searchParams.get('id');
        const purge = url.searchParams.get('purge') === 'true';

        if (!id) return NextResponse.json({ success: false, error: "Tenant ID is required" }, { status: 400 });

        if (purge) {
            console.log(`[SuperAdmin] PERMANENT PURGE for tenant: ${id}`);

            // Purge related records from Railway PostgreSQL
            await prisma.gatePass.deleteMany({ where: { tenantId: id } });
            await prisma.attendance.deleteMany({ where: { tenantId: id } });
            await prisma.student.deleteMany({ where: { tenantId: id } });
            await prisma.hostel.deleteMany({ where: { tenantId: id } });
            await prisma.fieldEnforcement.deleteMany({ where: { tenantId: id } });
            await prisma.adminSettings.deleteMany({ where: { tenantId: id } });
            await prisma.tenant.deleteMany({ where: { id } });
            
            return NextResponse.json({ success: true, message: "University node DESTROYED successfully." });
        } else {
            console.log(`[SuperAdmin] SOFT DELETE (Recycle Bin) for tenant: ${id}`);

            await prisma.tenant.updateMany({
                where: { id },
                data: { isDeleted: true, deletedAt: new Date() }
            });

            return NextResponse.json({ success: true, message: "University moved to Recycle Bin." });
        }
    } catch (error: any) {
        console.error("Delete handler crash:", error);
        return NextResponse.json({ success: false, error: error.message }, { status: 500 });
    }
}
