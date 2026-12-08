"use client";

/**
 * Coalesces simultaneous startup calls from MaintenanceGuard, TenantGuard,
 * and StudentDashboard into a single live /api/bootstrap HTTP request.
 * Uses a 3-second mount-burst window so every page open / refresh is 100% real-time.
 */

let inflightPromise: Promise<any> | null = null;
let lastBootstrapData: any = null;
let lastBootstrapTime = 0;
let lastTenantKey = "";

const COALESCE_WINDOW_MS = 3000;

export async function getSharedBootstrap(tenantSlug?: string, forceFresh = false): Promise<any> {
    if (typeof window === "undefined") return null;

    const normalizedTenant = (tenantSlug || "").trim().toLowerCase();
    const now = Date.now();

    if (
        !forceFresh &&
        lastBootstrapData &&
        lastTenantKey === normalizedTenant &&
        now - lastBootstrapTime < COALESCE_WINDOW_MS
    ) {
        return lastBootstrapData;
    }

    if (!forceFresh && inflightPromise && lastTenantKey === normalizedTenant) {
        return inflightPromise;
    }

    lastTenantKey = normalizedTenant;
    const query = normalizedTenant ? `?tenant=${encodeURIComponent(normalizedTenant)}` : "";

    inflightPromise = fetch(`/api/bootstrap${query}`, { cache: "no-store" })
        .then(async (res) => {
            if (!res.ok) return null;
            const contentType = res.headers.get("content-type");
            if (!contentType || !contentType.includes("application/json")) return null;
            const data = await res.json();
            if (data?.success) {
                lastBootstrapData = data;
                lastBootstrapTime = Date.now();
            }
            return data;
        })
        .catch(() => null)
        .finally(() => {
            inflightPromise = null;
        });

    return inflightPromise;
}
