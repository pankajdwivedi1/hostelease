"use client";

/**
 * Coalesces simultaneous startup calls from MaintenanceGuard, TenantGuard,
 * and StudentDashboard into a single live /api/bootstrap HTTP request.
 * Uses a 15-second mount-burst window (manual pulls still force fresh).
 */

const inflightBootstrapMap = new Map<string, Promise<any>>();
const lastBootstrapCache = new Map<string, { data: any; time: number }>();

const COALESCE_WINDOW_MS = 15000;

function resolveBootstrapTenant(explicitSlug?: string): string {
    const clean = (explicitSlug || "").trim().toLowerCase();
    if (clean && clean !== "default") return clean;
    if (typeof window === "undefined") return "";
    try {
        const urlTenant = new URLSearchParams(window.location.search).get("tenant")?.trim().toLowerCase();
        if (urlTenant && urlTenant !== "default") return urlTenant;
        const cookieMatch = document.cookie.match(/(?:^|;\s*)tenant-slug=([^;]+)/);
        const cookieTenant = cookieMatch ? decodeURIComponent(cookieMatch[1]).trim().toLowerCase() : "";
        if (cookieTenant && cookieTenant !== "default") return cookieTenant;
        const stored = (localStorage.getItem("lastTenantSlug") || "").trim().toLowerCase();
        if (stored && stored !== "default") return stored;
    } catch {}
    return "";
}

export async function getSharedBootstrap(tenantSlug?: string, forceFresh = false): Promise<any> {
    if (typeof window === "undefined") return null;

    const normalizedTenant = resolveBootstrapTenant(tenantSlug);
    const key = normalizedTenant || "default";
    const now = Date.now();

    if (!forceFresh) {
        const cached = lastBootstrapCache.get(key);
        if (cached && now - cached.time < COALESCE_WINDOW_MS) {
            return cached.data;
        }
        const inflight = inflightBootstrapMap.get(key);
        if (inflight) {
            return inflight;
        }
    }

    const query = normalizedTenant ? `?tenant=${encodeURIComponent(normalizedTenant)}` : "";

    const promise = fetch(`/api/bootstrap${query}`, { cache: "no-store" })
        .then(async (res) => {
            if (!res.ok) return null;
            const contentType = res.headers.get("content-type");
            if (!contentType || !contentType.includes("application/json")) return null;
            const data = await res.json();
            if (data?.success) {
                lastBootstrapCache.set(key, { data, time: Date.now() });
            }
            return data;
        })
        .catch(() => null)
        .finally(() => {
            if (inflightBootstrapMap.get(key) === promise) {
                inflightBootstrapMap.delete(key);
            }
        });

    inflightBootstrapMap.set(key, promise);
    return promise;
}
