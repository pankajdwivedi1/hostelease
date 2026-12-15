import { NextResponse, NextRequest } from 'next/server';

export function middleware(request: NextRequest) {
    const hostname = request.headers.get('host') || '';
    const url = new URL(request.url);
    const pathname = url.pathname;

    // ⚡ 0. EXPLOIT & VULNERABILITY SCANNER BLOCKING:
    // Instantly abort requests for WordPress, PHP, .env, or known exploit probes with zero server overhead
    const lowerPath = pathname.toLowerCase();
    const isVulnerabilityScan =
        pathname !== '/robots.txt' &&
        pathname !== '/sitemap.xml' &&
        pathname !== '/.well-known/assetlinks.json' &&
        (
            lowerPath.includes('wp-') ||
            lowerPath.includes('/.env') ||
            lowerPath.includes('/env.') ||
            lowerPath.includes('__env') ||
            lowerPath.includes('/.git') ||
            lowerPath.includes('phpmyadmin') ||
            lowerPath.includes('xmlrpc') ||
            lowerPath.includes('actuator') ||
            lowerPath.includes('/eval-stdin') ||
            lowerPath.includes('solr') ||
            lowerPath.includes('telescope') ||
            lowerPath.includes('.credentials') ||
            lowerPath.includes('.htpasswd') ||
            lowerPath.includes('.pgpass') ||
            lowerPath.includes('.my.cnf') ||
            lowerPath.includes('master.key') ||
            lowerPath.includes('/_catalog') ||
            lowerPath.includes('/metrics') ||
            lowerPath.includes('/server-status') ||
            lowerPath.includes('/namespaces/default/secrets') ||
            lowerPath.includes('/elmah.axd') ||
            lowerPath.endsWith('.php') ||
            lowerPath.endsWith('.asp') ||
            lowerPath.endsWith('.aspx')
        );

    if (isVulnerabilityScan) {
        return new NextResponse('Not Found', { status: 404 });
    }

    // ⚡ 1. BOT & SCRAPER BLOCKING:
    // Drop aggressive commercial crawlers and automated security scanners that waste bandwidth
    const userAgent = (request.headers.get('user-agent') || '').toLowerCase();
    if (!pathname.startsWith('/api/webhooks')) {
        const isCommercialBot = 
            userAgent.includes('ahrefsbot') ||
            userAgent.includes('semrushbot') ||
            userAgent.includes('dotbot') ||
            userAgent.includes('petalbot') ||
            userAgent.includes('mj12bot') ||
            userAgent.includes('bytespider') ||
            userAgent.includes('zoominfobot') ||
            userAgent.includes('megaindex') ||
            userAgent.includes('blexbot') ||
            userAgent.includes('seekport') ||
            userAgent.includes('censys') ||
            userAgent.includes('shodan') ||
            userAgent.includes('zgrab') ||
            userAgent.includes('masscan') ||
            userAgent.includes('nikto') ||
            userAgent.includes('sqlmap') ||
            userAgent.includes('gobuster') ||
            userAgent.includes('dirbuster');
            
        if (isCommercialBot) {
            return new NextResponse('Access denied', { status: 403 });
        }
    }

    const tenantParam = url.searchParams.get('tenant');
    const headerTenant = request.headers.get('x-tenant-slug');
    const tenantCookie = request.cookies.get('tenant-slug')?.value;

    const resolveTenantSlug = () => {
        let slug = '';
        if (tenantParam) {
            slug = tenantParam;
        } else if (headerTenant && headerTenant !== 'default') {
            slug = headerTenant;
        } else if (hostname.includes('.localhost')) {
            slug = hostname.split('.localhost')[0];
        } else if (hostname.includes('.hosteleaze.com')) {
            const sub = hostname.split('.hosteleaze.com')[0];
            if (sub !== 'www') slug = sub;
        } else if (hostname.includes('.railway.app')) {
            const sub = hostname.split('.railway.app')[0];
            if (sub && !sub.includes('hostelease') && !sub.includes('hosteleaze')) {
                slug = sub;
            }
        }

        if (!slug) {
            const referer = request.headers.get('referer');
            if (referer) {
                try {
                    const refTenant = new URL(referer).searchParams.get('tenant');
                    if (refTenant) slug = refTenant;
                } catch {}
            }
        }

        if (!slug && tenantCookie) {
            slug = tenantCookie;
        }

        slug = (slug || '').trim().toLowerCase();
        if (
            !slug ||
            slug === 'www' ||
            slug === 'localhost' ||
            slug === 'default' ||
            slug.includes(':')
        ) {
            slug = (process.env.NEXT_PUBLIC_TENANT_SLUG || 'ogi').toLowerCase();
        }
        return slug;
    };

    const resolvedTenantSlug = resolveTenantSlug();
    const requestHeaders = new Headers(request.headers);
    requestHeaders.set('x-tenant-slug', resolvedTenantSlug);
    requestHeaders.set('x-url', request.url);

    // ⚡ API ROUTE PASSTHROUGH & EXPIRY GUARD:
    // API endpoints must never have tenant cookies set or be converted into HTML 404s,
    // but MUST still receive resolved x-tenant-slug and x-url request headers.
    if (pathname.startsWith('/api/')) {
        const isExemptRoute =
            pathname.startsWith('/api/developer/auth') ||
            pathname.startsWith('/api/super-admin') ||
            pathname.startsWith('/api/superadmin') ||
            pathname.startsWith('/api/admin/active-db') ||
            pathname.startsWith('/api/admin/subscription-status') ||
            pathname.startsWith('/api/admin/create-razorpay-order') ||
            pathname.startsWith('/api/admin/verify-razorpay-payment') ||
            pathname.startsWith('/api/admin/submit-direct-payment') ||
            pathname.startsWith('/api/admin/upload-payment-proof') ||
            pathname.startsWith('/api/admin/billing-history') ||
            pathname.startsWith('/api/admin/auth') ||
            pathname.startsWith('/api/bootstrap') ||
            pathname.startsWith('/api/tenant/config');

        const isExpiredCookie = request.cookies.get('tenant-expired')?.value === 'true';
        if (isExpiredCookie && !isExemptRoute) {
            return NextResponse.json(
                {
                    error: "College subscription has ended. Please contact your college administration to renew.",
                    isExpired: true,
                    blockedByMiddleware: true
                },
                { status: 403 }
            );
        }
        return NextResponse.next({
            request: {
                headers: requestHeaders,
            },
        });
    }

    const hostNameOnly = hostname.split(':')[0].toLowerCase();
    const isMainDomain = 
        hostNameOnly === 'localhost' || 
        hostNameOnly === '127.0.0.1' || 
        hostNameOnly === 'hosteleaze.com' || 
        hostNameOnly === 'www.hosteleaze.com' || 
        hostNameOnly.endsWith('.railway.app');

    // ⚡ LANDING PAGE PRESERVATION:
    // When visiting root '/' on main domain without explicit ?tenant= parameter or existing cookie,
    // do NOT set default tenant cookie so landing page loads for new visitors.
    if (isMainDomain && pathname === '/' && !tenantParam && !tenantCookie) {
        return NextResponse.next({
            request: {
                headers: requestHeaders,
            },
        });
    }

    const tenantSlug = resolvedTenantSlug;

    // ⚡ 5. GLOBAL EXPIRY INTERCEPTOR:
    // If the tenant subscription is flagged as expired, immediately block operational APIs for regular users
    const isExemptRoute =
        pathname.startsWith('/superadmin') ||
        pathname.startsWith('/login') ||
        pathname.startsWith('/auth') ||
        pathname.startsWith('/api/developer/auth') ||
        pathname.startsWith('/api/super-admin') ||
        pathname.startsWith('/api/superadmin') ||
        pathname.startsWith('/api/admin/active-db') ||
        pathname.startsWith('/api/admin/subscription-status') ||
        pathname.startsWith('/api/admin/create-razorpay-order') ||
        pathname.startsWith('/api/admin/verify-razorpay-payment') ||
        pathname.startsWith('/api/admin/submit-direct-payment') ||
        pathname.startsWith('/api/admin/upload-payment-proof') ||
        pathname.startsWith('/api/admin/billing-history') ||
        pathname.startsWith('/api/admin/auth') ||
        pathname.startsWith('/api/bootstrap') ||
        pathname.startsWith('/api/tenant/config');

    const isExpiredCookie = request.cookies.get('tenant-expired')?.value === 'true';
    // Do not trust client-set userType cookie for expiry bypass (spoofable).
    // Super-admin tools use exempt routes under /api/super-admin and /api/developer/auth.

    if (isExpiredCookie && !isExemptRoute && pathname.startsWith('/api/')) {
        return NextResponse.json(
            {
                error: "College subscription has ended. Please contact your college administration to renew.",
                isExpired: true,
                blockedByMiddleware: true
            },
            { status: 403 }
        );
    }

    const response = NextResponse.next({
        request: {
            headers: requestHeaders,
        },
    });

    // Persist valid slugs in a cookie only if not already set (prevents redundant Set-Cookie headers that break CDN caching)
    if (tenantSlug && tenantSlug !== 'default' && tenantCookie !== tenantSlug) {
        response.cookies.set('tenant-slug', tenantSlug, {
            path: '/',
            maxAge: 60 * 60 * 24 * 180, // 6 months
            sameSite: 'lax',
        });
    }

    response.headers.set('x-tenant-slug', tenantSlug);
    return response;
}

export const config = {
    matcher: [
        /*
         * Match all request paths except for:
         * - _next/static (static files)
         * - _next/image (image optimization files)
         * - favicon.ico (favicon file)
         * - models/ (Face-API & TensorFlow AI model shards)
         * - mediapipe/ (MediaPipe segmentation assets)
         * - onnx/ (ONNX WebAssembly runtime binaries)
         * - vendor/ (Static vendor bundles)
         * - videos/ (Static onboarding/help videos)
         * - icons/ (PWA icons)
         * - uploads/ (Static uploaded files)
         * - Static binary media, WASM/ONNX binaries & fonts
         */
        '/((?!_next/static|_next/image|favicon.ico|models/|mediapipe/|onnx/|vendor/|videos/|icons/|uploads/|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|woff|woff2|wasm|onnx)$).*)',
    ],
};
