"use client";

/**
 * Coalesces simultaneous student dashboard startup/refresh calls
 * (profile versionCheck, permissions, attendance status, notifications)
 * into a single live /api/student/sync HTTP request.
 */

const inflightSyncMap = new Map<string, Promise<any>>();
const lastSyncCache = new Map<string, { data: any; time: number }>();

const SYNC_COALESCE_WINDOW_MS = 10000;

function resolveNormalizedTenant(explicitTenant?: string): string {
    const clean = (explicitTenant || "").trim().toLowerCase();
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

export interface StudentSyncRequestParams {
    studentId?: string;
    firebaseUID?: string;
    supabaseId?: string;
    registrationId?: string;
    email?: string;
    hostelName?: string;
    tenant?: string;
    updatedAt?: string;
    versionCheck?: boolean;
    cachedRequiresFaceRecapture?: boolean;
    cachedStartTime?: string;
    cachedEndTime?: string;
    cachedMarked?: boolean;
    manualPull?: boolean;
}

export async function getSharedStudentSync(
    params: StudentSyncRequestParams,
    extraHeaders?: Record<string, string>,
    forceFresh = false
): Promise<any> {
    if (typeof window === "undefined") return null;

    const normalizedTenant = resolveNormalizedTenant(params.tenant);
    const identityKey = String(params.studentId || params.registrationId || params.email || "").trim().toLowerCase();
    // Dedupe strictly by student identity + tenant (never firebaseUID, which caused duplicate parallel sync calls)
    const key = `${identityKey}|${normalizedTenant}`;
    const now = Date.now();

    if (!forceFresh) {
        const cached = lastSyncCache.get(key);
        if (cached && now - cached.time < SYNC_COALESCE_WINDOW_MS) {
            return cached.data;
        }
        const inflight = inflightSyncMap.get(key);
        if (inflight) {
            return inflight;
        }
    }

    const sp = new URLSearchParams();
    if (params.studentId) sp.set("studentId", params.studentId);
    if (params.firebaseUID) sp.set("firebaseUID", params.firebaseUID);
    if (params.supabaseId) sp.set("supabaseId", params.supabaseId);
    if (params.registrationId) sp.set("registrationId", params.registrationId);
    if (params.email) sp.set("email", params.email);
    if (params.hostelName) sp.set("hostelName", params.hostelName);
    if (normalizedTenant) sp.set("tenant", normalizedTenant);
    if (params.versionCheck && params.updatedAt) {
        sp.set("versionCheck", "true");
        sp.set("updatedAt", params.updatedAt);
    }
    if (params.cachedRequiresFaceRecapture !== undefined) {
        sp.set("cachedRequiresFaceRecapture", String(params.cachedRequiresFaceRecapture));
    }
    if (!params.manualPull) {
        if (params.cachedStartTime) sp.set("cachedStartTime", params.cachedStartTime);
        if (params.cachedEndTime) sp.set("cachedEndTime", params.cachedEndTime);
        if (params.cachedMarked !== undefined) sp.set("cachedMarked", String(params.cachedMarked));
    } else {
        sp.set("manualPull", "true");
    }

    const promise = fetch(`/api/student/sync?${sp.toString()}`, {
        cache: "no-store",
        headers: {
            "Cache-Control": "no-cache, no-store",
            Pragma: "no-cache",
            ...(extraHeaders || {}),
        },
    })
        .then(async (res) => {
            if (!res.ok) return null;
            const data = await res.json().catch(() => null);
            if (data?.success) {
                lastSyncCache.set(key, { data, time: Date.now() });
            }
            return data;
        })
        .catch(() => null)
        .finally(() => {
            if (inflightSyncMap.get(key) === promise) {
                inflightSyncMap.delete(key);
            }
        });

    inflightSyncMap.set(key, promise);
    return promise;
}
