import { NextRequest } from "next/server";
import {
    AttendanceMarkedEvent,
    gateEventEmitter,
    GateStatusEvent,
    HostelActivityEvent,
    NewPermissionEvent,
    PermissionUpdateEvent,
} from "@/lib/eventEmitter";
import { resolveRequestTenantId } from "@/lib/tenant";
import { AuthSession, getAuthSession, isPlatformSuperAdmin, isStaffSession } from "@/lib/authSession";
import { prisma } from "@/lib/prisma";
import fs from "fs";
import path from "path";

export const dynamic = "force-dynamic";

// Evaluated once per Railway server container boot/deployment
function getBuildVersion(): string {
    if (process.env.RAILWAY_DEPLOYMENT_ID) return process.env.RAILWAY_DEPLOYMENT_ID;
    if (process.env.RAILWAY_GIT_COMMIT_SHA) return process.env.RAILWAY_GIT_COMMIT_SHA;
    try {
        const buildIdPath = path.join(process.cwd(), ".next", "BUILD_ID");
        if (fs.existsSync(buildIdPath)) {
            return fs.readFileSync(buildIdPath, "utf8").trim();
        }
    } catch (_) {}
    return process.env.BUILD_ID || `deploy-${Date.now()}`;
}

const SERVER_INSTANCE_ID = getBuildVersion();

function matchesSubscriberTenant(eventTenantId: string | undefined | null, subscriberTenantId: string | null): boolean {
    if (!eventTenantId || !subscriberTenantId) return false;
    return String(eventTenantId) === String(subscriberTenantId);
}

function matchesWardenHostel(session: AuthSession | null, hostelName: string | undefined | null): boolean {
    if (!session || session.role !== "warden") return true;
    if (!session.hostelNames || session.hostelNames.length === 0) return true;
    if (!hostelName) return true;
    const target = hostelName.trim().toLowerCase();
    return session.hostelNames.some((h) => h.trim().toLowerCase() === target);
}

async function resolveAllowedStudentScope(session: AuthSession | null, tenantId: string | null) {
    const studentIds = new Set<string>();
    const registrationIds = new Set<string>();
    if (!session) return { studentIds, registrationIds };

    if (session.role === "student") {
        if (session.studentId) studentIds.add(String(session.studentId).trim());
        if (session.registrationId) registrationIds.add(String(session.registrationId).trim().toUpperCase());

        if (studentIds.size === 0 && tenantId && (session.uid || session.email)) {
            try {
                const stud = await prisma.student.findFirst({
                    where: {
                        tenantId,
                        OR: [
                            ...(session.uid ? [{ firebaseUid: session.uid }] : []),
                            ...(session.email ? [{ email: { equals: session.email, mode: "insensitive" as const } }] : []),
                        ],
                    },
                    select: { id: true, registrationId: true },
                });
                if (stud?.id) studentIds.add(String(stud.id));
                if (stud?.registrationId) registrationIds.add(String(stud.registrationId).trim().toUpperCase());
            } catch {}
        }
    } else if (session.role === "parent" && tenantId) {
        const coreDigits = (session.phone || "").replace(/\D/g, "").slice(-10);
        if (coreDigits.length >= 7) {
            try {
                const children = await prisma.student.findMany({
                    where: {
                        tenantId,
                        OR: [
                            { fatherNumber: { contains: coreDigits } },
                            { motherNumber: { contains: coreDigits } },
                            { localGuardianPhoneNumber: { contains: coreDigits } },
                        ],
                    },
                    select: {
                        id: true,
                        registrationId: true,
                        fatherNumber: true,
                        motherNumber: true,
                        localGuardianPhoneNumber: true,
                    },
                });
                for (const c of children) {
                    const matched = [c.fatherNumber, c.motherNumber, c.localGuardianPhoneNumber].some((num) =>
                        String(num || "").replace(/\D/g, "").endsWith(coreDigits)
                    );
                    if (matched) {
                        if (c.id) studentIds.add(String(c.id));
                        if (c.registrationId) registrationIds.add(String(c.registrationId).trim().toUpperCase());
                    }
                }
            } catch {}
        }
    }

    return { studentIds, registrationIds };
}

function matchesOwnStudent(
    scope: { studentIds: Set<string>; registrationIds: Set<string> },
    studentId?: string | null,
    registrationId?: string | null
): boolean {
    if (studentId && scope.studentIds.has(String(studentId).trim())) return true;
    if (registrationId && scope.registrationIds.has(String(registrationId).trim().toUpperCase())) return true;
    return false;
}

export async function GET(request: NextRequest) {
    const encoder = new TextEncoder();
    const session = getAuthSession(request);
    const subscriberTenantId = await resolveRequestTenantId(request);

    if (session && !isPlatformSuperAdmin(session) && session.tenantId && subscriberTenantId && session.tenantId !== subscriberTenantId) {
        return new Response("Forbidden", { status: 403 });
    }

    const effectiveTenantId = (!isPlatformSuperAdmin(session) && session?.tenantId) || subscriberTenantId;
    const isStaff = isStaffSession(session);
    const isStudentOrParent = Boolean(session && (session.role === "student" || session.role === "parent"));
    const ownScope = isStudentOrParent
        ? await resolveAllowedStudentScope(session, effectiveTenantId)
        : { studentIds: new Set<string>(), registrationIds: new Set<string>() };

    const stream = new ReadableStream({
        start(controller) {
            // Send initial connected message & server deployment version
            controller.enqueue(encoder.encode(`event: connected\ndata: ${JSON.stringify({ connected: true, tenantId: effectiveTenantId, role: session?.role || null, timestamp: Date.now() })}\n\n`));
            controller.enqueue(encoder.encode(`event: system_version\ndata: ${JSON.stringify({ version: SERVER_INSTANCE_ID })}\n\n`));

            // Gate status changes: staff see their tenant/hostel; students & parents only see their own status (no other student PII)
            const onGateStatusChange = (eventData: GateStatusEvent) => {
                if (!matchesSubscriberTenant(eventData?.tenantId, effectiveTenantId)) return;
                if (isStaff) {
                    if (!matchesWardenHostel(session, eventData?.hostelName)) return;
                    try {
                        controller.enqueue(encoder.encode(`event: gate_status\ndata: ${JSON.stringify(eventData)}\n\n`));
                    } catch (e) {
                        console.warn("⚠️ Error pushing SSE message:", e);
                    }
                    return;
                }
                if (isStudentOrParent && matchesOwnStudent(ownScope, eventData?.studentId, eventData?.registrationId)) {
                    try {
                        const studentSafePayload = {
                            studentId: eventData.studentId,
                            studentStatus: eventData.studentStatus,
                            outingType: eventData.outingType ?? null,
                            action: eventData.action,
                            istTime: eventData.istTime,
                            checkOutISTTime: eventData.checkOutISTTime,
                            checkOutTime: eventData.checkOutTime,
                            checkInISTTime: eventData.checkInISTTime,
                            checkInTime: eventData.checkInTime,
                            timestamp: eventData.timestamp,
                        };
                        controller.enqueue(encoder.encode(`event: gate_status\ndata: ${JSON.stringify(studentSafePayload)}\n\n`));
                    } catch (e) {
                        console.warn("⚠️ Error pushing student SSE gate_status:", e);
                    }
                }
            };

            // Staff-only: real-time hostel activity
            const onHostelActivity = (eventData: HostelActivityEvent) => {
                if (!isStaff || !matchesSubscriberTenant(eventData?.tenantId, effectiveTenantId)) return;
                if (!matchesWardenHostel(session, eventData?.hostelName)) return;
                try {
                    controller.enqueue(encoder.encode(`event: hostel_activity\ndata: ${JSON.stringify(eventData)}\n\n`));
                } catch (e) {
                    console.warn("⚠️ Error pushing SSE hostel_activity message:", e);
                }
            };

            // Tenant-wide gate/attendance settings updates
            const onGateSettingsUpdate = (data: any) => {
                if (!matchesSubscriberTenant(data?.tenantId, effectiveTenantId)) return;
                try {
                    controller.enqueue(encoder.encode(`event: gate_settings\ndata: ${JSON.stringify(data)}\n\n`));
                } catch (e) {
                    console.warn("⚠️ Error pushing SSE gate_settings message:", e);
                }
            };

            // Permission updates: staff see their tenant/hostel; students & parents only see their own permissions
            const onPermissionUpdate = (data: PermissionUpdateEvent) => {
                if (!matchesSubscriberTenant(data?.tenantId, effectiveTenantId)) return;
                if (isStaff) {
                    try {
                        controller.enqueue(encoder.encode(`event: permission_update\ndata: ${JSON.stringify(data)}\n\n`));
                    } catch (e) {
                        console.warn("⚠️ Error pushing SSE permission_update message:", e);
                    }
                    return;
                }
                if (isStudentOrParent && matchesOwnStudent(ownScope, data?.studentId, null)) {
                    try {
                        controller.enqueue(encoder.encode(`event: permission_update\ndata: ${JSON.stringify(data)}\n\n`));
                    } catch (e) {
                        console.warn("⚠️ Error pushing student SSE permission_update:", e);
                    }
                }
            };

            // Staff-only: new leave/gatepass requests submitted by students
            const onNewPermission = (data: NewPermissionEvent) => {
                if (!isStaff || !matchesSubscriberTenant(data?.tenantId, effectiveTenantId)) return;
                if (!matchesWardenHostel(session, data?.hostelName)) return;
                try {
                    controller.enqueue(encoder.encode(`event: new_permission\ndata: ${JSON.stringify(data)}\n\n`));
                } catch (e) {
                    console.warn("⚠️ Error pushing SSE new_permission message:", e);
                }
            };

            // Staff-only: real-time student attendance marks
            const onAttendanceMarked = (data: AttendanceMarkedEvent) => {
                if (!isStaff || !matchesSubscriberTenant(data?.tenantId, effectiveTenantId)) return;
                if (!matchesWardenHostel(session, data?.hostelName)) return;
                try {
                    controller.enqueue(encoder.encode(`event: attendance_marked\ndata: ${JSON.stringify(data)}\n\n`));
                } catch (e) {
                    console.warn("⚠️ Error pushing SSE attendance_marked message:", e);
                }
            };

            gateEventEmitter.on("gate_status_change", onGateStatusChange);
            gateEventEmitter.on("gate_settings_update", onGateSettingsUpdate);
            gateEventEmitter.on("permission_update", onPermissionUpdate);
            if (isStaff) {
                gateEventEmitter.on("hostel_activity", onHostelActivity);
                gateEventEmitter.on("new_permission", onNewPermission);
                gateEventEmitter.on("attendance_marked", onAttendanceMarked);
            }

            // Heartbeat ping every 45s (keeps connection alive with zero wasted requests)
            const interval = setInterval(() => {
                try {
                    controller.enqueue(encoder.encode(`: ping\n\n`));
                } catch (e) {
                    clearInterval(interval);
                }
            }, 45000);

            // Cleanup when client disconnects
            request.signal.addEventListener("abort", () => {
                clearInterval(interval);
                gateEventEmitter.off("gate_status_change", onGateStatusChange);
                gateEventEmitter.off("gate_settings_update", onGateSettingsUpdate);
                gateEventEmitter.off("permission_update", onPermissionUpdate);
                if (isStaff) {
                    gateEventEmitter.off("hostel_activity", onHostelActivity);
                    gateEventEmitter.off("new_permission", onNewPermission);
                    gateEventEmitter.off("attendance_marked", onAttendanceMarked);
                }
                try {
                    controller.close();
                } catch (e) {}
            });
        }
    });

    return new Response(stream, {
        headers: {
            "Content-Type": "text/event-stream",
            "Cache-Control": "no-cache, no-transform",
            "Connection": "keep-alive",
            "X-Accel-Buffering": "no",
        }
    });
}
