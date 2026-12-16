export const dynamic = "force-dynamic";

import { NextRequest, NextResponse } from "next/server";
import { GET as getStudents } from "@/app/api/students/route";
import { GET as getPermissions } from "@/app/api/permissions/route";
import { GET as getAttendance } from "@/app/api/students/attendance/route";
import { GET as getNotifications } from "@/app/api/student/notifications/route";
import { GET as getProfileBlockers } from "@/app/api/student/profile-blockers/route";
import { GET as getCheckNetwork } from "@/app/api/check-network/route";

function buildSubRequest(baseReq: NextRequest, pathAndQuery: string): NextRequest {
    const url = new URL(pathAndQuery, baseReq.url);
    return new NextRequest(url, {
        method: "GET",
        headers: baseReq.headers,
    });
}

async function readHandlerResult(promise: Promise<Response>) {
    try {
        const res = await promise;
        const data = await res.json().catch(() => null);
        return { status: res.status, ok: res.ok, data };
    } catch (err: any) {
        return { status: 500, ok: false, data: { error: err?.message || "Sub-request failed" } };
    }
}

/**
 * GET /api/student/sync
 *
 * Combines the 4 real-time student dashboard sync calls
 * (profile versionCheck, permissions light, attendance status, notifications)
 * into a single live HTTP round-trip by invoking the existing route handlers in parallel.
 */
export async function GET(request: NextRequest) {
    try {
        const sp = request.nextUrl.searchParams;
        const studentId = sp.get("studentId") || "";
        const firebaseUID = sp.get("firebaseUID") || "";
        const supabaseId = sp.get("supabaseId") || "";
        const registrationId = sp.get("registrationId") || "";
        const email = sp.get("email") || "";
        const hostelName = sp.get("hostelName") || "";
        const tenant = sp.get("tenant") || "";
        const updatedAt = sp.get("updatedAt") || "";
        const versionCheck = sp.get("versionCheck") === "true";
        const cachedRequiresFaceRecapture = sp.get("cachedRequiresFaceRecapture") || "false";
        const cachedStartTime = sp.get("cachedStartTime") || "";
        const cachedEndTime = sp.get("cachedEndTime") || "";
        const cachedMarked = sp.get("cachedMarked");
        const isManualPull = sp.get("manualPull") === "true";
        const includeBlockers = sp.get("includeBlockers") !== "false";
        const includeNetwork = sp.get("includeNetwork") !== "false";

        const tenantSuffix = tenant ? `&tenant=${encodeURIComponent(tenant)}` : "";

        // 1. Students profile sync query
        const stuParams = new URLSearchParams();
        if (firebaseUID) stuParams.set("firebaseUID", firebaseUID);
        if (supabaseId) stuParams.set("supabaseId", supabaseId);
        if (studentId) stuParams.set("studentId", studentId);
        if (registrationId) stuParams.set("registrationId", registrationId);
        if (email) stuParams.set("email", email);
        if (versionCheck && updatedAt) {
            stuParams.set("versionCheck", "true");
            stuParams.set("updatedAt", updatedAt);
        }
        stuParams.set("cachedRequiresFaceRecapture", cachedRequiresFaceRecapture);
        if (tenant) stuParams.set("tenant", tenant);

        const hasStudentLookup = Boolean(firebaseUID || supabaseId || studentId || registrationId || email);

        // 2. Permissions sync query
        const permUrl = `/api/permissions?studentId=${encodeURIComponent(studentId)}&light=true${tenantSuffix}`;

        // 3. Attendance sync query
        const attParams = new URLSearchParams();
        attParams.set("studentId", studentId);
        if (!isManualPull) {
            if (cachedStartTime) attParams.set("cachedStartTime", cachedStartTime);
            if (cachedEndTime) attParams.set("cachedEndTime", cachedEndTime);
            if (cachedMarked !== null) attParams.set("cachedMarked", cachedMarked);
        }
        if (tenant) attParams.set("tenant", tenant);

        // 4. Notifications sync query
        const notifUrl = `/api/student/notifications?studentId=${encodeURIComponent(studentId)}&hostelName=${encodeURIComponent(hostelName)}${tenantSuffix}`;

        // 5. Profile blockers sync query (strictly studentId, registrationId, email — never firebaseUID)
        const blockersParams = new URLSearchParams();
        if (studentId) blockersParams.set("studentId", studentId);
        if (registrationId) blockersParams.set("registrationId", registrationId);
        if (email) blockersParams.set("email", email);
        if (tenant) blockersParams.set("tenant", tenant);
        const blockersUrl = `/api/student/profile-blockers?${blockersParams.toString()}`;

        // 6. Campus network check query
        const networkUrl = `/api/check-network${tenant ? `?tenant=${encodeURIComponent(tenant)}` : ""}`;

        const [
            studentResult,
            permissionsResult,
            attendanceResult,
            notificationsResult,
            blockersResult,
            networkResult,
        ] = await Promise.all([
            hasStudentLookup
                ? readHandlerResult(getStudents(buildSubRequest(request, `/api/students?${stuParams.toString()}`)))
                : Promise.resolve(null),
            studentId
                ? readHandlerResult(getPermissions(buildSubRequest(request, permUrl)))
                : Promise.resolve(null),
            studentId
                ? readHandlerResult(getAttendance(buildSubRequest(request, `/api/students/attendance?${attParams.toString()}`)))
                : Promise.resolve(null),
            studentId
                ? readHandlerResult(getNotifications(buildSubRequest(request, notifUrl)))
                : Promise.resolve(null),
            studentId && includeBlockers
                ? readHandlerResult(getProfileBlockers(buildSubRequest(request, blockersUrl)))
                : Promise.resolve(null),
            includeNetwork
                ? readHandlerResult(getCheckNetwork(buildSubRequest(request, networkUrl)))
                : Promise.resolve(null),
        ]);

        return NextResponse.json(
            {
                success: true,
                student: studentResult,
                permissions: permissionsResult,
                attendance: attendanceResult,
                notifications: notificationsResult,
                blockers: blockersResult,
                network: networkResult,
            },
            {
                status: 200,
                headers: {
                    "Cache-Control": "no-store, no-cache, must-revalidate, max-age=0",
                    Pragma: "no-cache",
                },
            }
        );
    } catch (error: any) {
        console.error("❌ Error in /api/student/sync:", error);
        return NextResponse.json(
            { success: false, error: error?.message || "Student sync failed" },
            { status: 500 }
        );
    }
}
