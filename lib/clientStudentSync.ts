"use client";

/**
 * Coalesces simultaneous student dashboard startup/refresh calls
 * (profile versionCheck, permissions, attendance status, notifications)
 * into a single live /api/student/sync HTTP request.
 */

let inflightSyncPromise: Promise<any> | null = null;
let lastSyncData: any = null;
let lastSyncTime = 0;
let lastSyncKey = "";

const SYNC_COALESCE_WINDOW_MS = 3000;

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

    const key = `${params.studentId || ""}|${params.firebaseUID || ""}|${params.tenant || ""}`;
    const now = Date.now();

    if (
        !forceFresh &&
        lastSyncData &&
        lastSyncKey === key &&
        now - lastSyncTime < SYNC_COALESCE_WINDOW_MS
    ) {
        return lastSyncData;
    }

    if (!forceFresh && inflightSyncPromise && lastSyncKey === key) {
        return inflightSyncPromise;
    }

    lastSyncKey = key;
    const sp = new URLSearchParams();
    if (params.studentId) sp.set("studentId", params.studentId);
    if (params.firebaseUID) sp.set("firebaseUID", params.firebaseUID);
    if (params.supabaseId) sp.set("supabaseId", params.supabaseId);
    if (params.registrationId) sp.set("registrationId", params.registrationId);
    if (params.email) sp.set("email", params.email);
    if (params.hostelName) sp.set("hostelName", params.hostelName);
    if (params.tenant) sp.set("tenant", params.tenant);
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

    inflightSyncPromise = fetch(`/api/student/sync?${sp.toString()}`, {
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
                lastSyncData = data;
                lastSyncTime = Date.now();
            }
            return data;
        })
        .catch(() => null)
        .finally(() => {
            inflightSyncPromise = null;
        });

    return inflightSyncPromise;
}
