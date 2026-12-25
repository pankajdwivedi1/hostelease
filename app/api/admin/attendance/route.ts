export const dynamic = "force-dynamic";

import { NextResponse, NextRequest } from "next/server";
import { db } from "@/lib/dbAdapter";
import { createCachedResponse } from "@/lib/cacheHelper";
import { getAuthSession, isPrivilegedSession, unauthorizedJson } from "@/lib/authSession";

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function GET(request: NextRequest) {
    try {
        const session = getAuthSession(request);
        if (!session || (!isPrivilegedSession(session) && session.role !== "warden")) {
            return unauthorizedJson("Staff access required", 403);
        }

        const { searchParams } = new URL(request.url);
        const date = searchParams.get("date"); // Format: YYYY-MM-DD
        const startDate = searchParams.get("startDate");
        const endDate = searchParams.get("endDate");
        const hostelName = searchParams.get("hostelName");
        const studentId = searchParams.get("studentId");
        const id = searchParams.get("id");
        const limitParam = searchParams.get("limit");
        const limit = limitParam ? parseInt(limitParam, 10) : 2000;

        if (id) {
            const record = await db.attendance.getById(id);
            return NextResponse.json({ success: true, record });
        }

        // Date Validation Logic
        if (!studentId && !startDate && !date) {
            return NextResponse.json({ error: "Date or Date Range required" }, { status: 400 });
        }

        const filters = {
            date,
            startDate,
            endDate,
            hostelName,
            studentId
        };

        const attendance = await db.attendance.list(filters, { limit });

        return createCachedResponse({ success: true, attendance }, request, 0);
    } catch (error: any) {
        console.error("Error fetching attendance logs:", error);
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}

export async function POST(request: NextRequest) {
    try {
        const session = getAuthSession(request);
        if (!session || (!isPrivilegedSession(session) && session.role !== "warden")) {
            return unauthorizedJson("Staff access required", 403);
        }

        const body = await request.json();
        const { studentIds, markedBy, action, date } = body;

        const now = new Date();
        const istDate = now.toLocaleDateString("en-IN", { timeZone: "Asia/Kolkata", day: "2-digit", month: "2-digit", year: "numeric" }).split('/').join('-');
        const istTime = now.toLocaleTimeString("en-IN", { timeZone: "Asia/Kolkata", hour12: false });
        const today = now.toLocaleDateString("en-IN", { timeZone: "Asia/Kolkata", year: "numeric", month: "2-digit", day: "2-digit" }).split('/').reverse().join('-');

        if (action === 'unmarkBulk') {
            if (!studentIds || !Array.isArray(studentIds) || studentIds.length === 0) {
                return NextResponse.json({ error: "Student IDs are required" }, { status: 400 });
            }
            const result = await db.attendance.unmarkBulk(studentIds, date || today);
            const count = result.deletedCount ?? (result as any).count ?? 0;
            return NextResponse.json({ success: true, count });
        }

        if (action === 'markBulkDirect' && body.attendanceRecords) {
            const result = await db.attendance.markBulk(body.attendanceRecords);
            return NextResponse.json({ success: true, count: result.count });
        }

        const currentTenantId = await db.getTenantIdOrThrow();

        if (action === "cameraMatch") {
            const { studentId, faceMatchPercentage, faceScore, markedBy } = body;
            if (!studentId || typeof studentId !== "string") {
                return NextResponse.json({ error: "studentId is required" }, { status: 400 });
            }

            const { prisma } = await import("@/lib/prisma");
            const student = await prisma.student.findFirst({
                where: { id: studentId.trim(), tenantId: currentTenantId },
                select: {
                    id: true,
                    firebaseUid: true,
                    name: true,
                    hostelName: true,
                    roomNumber: true,
                    studentStatus: true,
                },
            });

            if (!student) {
                return NextResponse.json({ error: "Student not found in this tenant" }, { status: 404 });
            }

            if (student.studentStatus !== "in") {
                return NextResponse.json({ error: "Student is currently marked OUT" }, { status: 400 });
            }

            const existingToday = await prisma.attendance.findFirst({
                where: { tenantId: currentTenantId, studentId: student.id, date: today },
            });

            if (existingToday) {
                return NextResponse.json({
                    success: true,
                    alreadyMarked: true,
                    record: { ...existingToday, _id: existingToday.id },
                });
            }

            const userType = session.role === "warden" ? "warden" : "admin";
            const pct = typeof faceMatchPercentage === "number" ? Math.round(faceMatchPercentage) : 95;
            const score = typeof faceScore === "number" ? Number(faceScore.toFixed(4)) : null;
            const validBodyId = typeof body.id === "string" && UUID_REGEX.test(body.id.trim()) ? body.id.trim() : undefined;

            const recordData: any = {
                ...(validBodyId ? { id: validBodyId } : {}),
                studentId: student.id,
                firebaseUid: student.firebaseUid || student.id,
                firebaseUID: student.firebaseUid || student.id,
                name: student.name,
                hostelName: student.hostelName,
                roomNumber: student.roomNumber,
                date: today,
                istTime,
                istDate,
                location: { lat: 0, lng: 0, accuracy: 0 },
                status: "present",
                faceMatchPercentage: pct,
                faceScore: score,
                faceMatchStatus: "verified",
                verificationMethod: "warden-camera",
                verifiedBy: "warden-camera",
                needsReview: false,
                isTest: false,
                timestamp: now.toISOString(),
                tenantId: currentTenantId,
                deviceId: "warden-camera",
                markedBy: markedBy || (userType === "warden" ? "Warden Camera" : "Admin Camera"),
            };

            await db.attendance.markBulk([recordData]);
            const savedRecord = await prisma.attendance.findFirst({
                where: { tenantId: currentTenantId, studentId: student.id, date: today },
            });

            if (!savedRecord) {
                return NextResponse.json({ error: "Failed to persist camera attendance record" }, { status: 500 });
            }

            // Real-time SSE push to all open Admin/Warden/Dean dashboards and the student's own dashboard
            try {
                const { broadcastAttendanceMarked } = await import("@/lib/eventEmitter");
                broadcastAttendanceMarked({
                    tenantId: currentTenantId,
                    studentId: student.id,
                    name: student.name,
                    hostelName: student.hostelName,
                    roomNumber: student.roomNumber,
                    date: today,
                    istTime,
                    istDate,
                    status: "present",
                    verificationMethod: "warden-camera",
                    faceMatchPercentage: pct,
                });
            } catch {}

            return NextResponse.json({
                success: true,
                alreadyMarked: false,
                record: { ...savedRecord, _id: savedRecord.id },
            });
        }

        if (!studentIds || !Array.isArray(studentIds) || studentIds.length === 0) {
            return NextResponse.json({ error: "Student IDs are required" }, { status: 400 });
        }

        const userType = session.role === "warden" ? "warden" : "admin";
        
        // Fetch students in batches of 100 to avoid Supabase URL size limits
        const BATCH_SIZE = 100;
        const students: any[] = [];
        for (let i = 0; i < studentIds.length; i += BATCH_SIZE) {
            const batchIds = studentIds.slice(i, i + BATCH_SIZE);
            const batchStudents = await db.students.list({
                _id: { $in: batchIds },
                tenant_id: currentTenantId
            }, { limit: batchIds.length });
            if (Array.isArray(batchStudents)) {
                students.push(...batchStudents);
            }
        }

        const attendanceRecords: any[] = [];
        
        for (const studentId of studentIds) {
            const student = students.find((s: any) => s._id.toString() === studentId);
            if (!student) continue;

            // Only mark if "IN" or status matches
            if (student.studentStatus !== 'in') continue;

            // Prepare bulk data
            attendanceRecords.push({
                studentId: student._id.toString(),
                firebaseUid: student.firebaseUid || student.firebaseUID || student._id.toString(),
                firebaseUID: student.firebaseUid || student.firebaseUID || student._id.toString(),
                name: student.name,
                hostelName: student.hostelName,
                roomNumber: student.roomNumber,
                date: today,
                istTime: istTime,
                istDate: istDate,
                location: { lat: 0, lng: 0, accuracy: 0 },
                status: "present",
                faceMatchStatus: "manual-override",
                needsReview: false,
                isTest: false,
                timestamp: now.toISOString(),
                tenantId: currentTenantId,
                deviceId: `marked-by-${userType}`,
                markedBy: markedBy || `Admin (${userType})`
            });
        }

        if (attendanceRecords.length > 0) {
            // ⚡ BULK INSERT: Send all records to DB in one single trip
            await db.attendance.markBulk(attendanceRecords);

            // Real-time SSE push (skip emitting per-row if massive bulk batch > 100 to avoid burst traffic)
            if (attendanceRecords.length <= 100) {
                try {
                    const { broadcastAttendanceMarked } = await import("@/lib/eventEmitter");
                    for (const rec of attendanceRecords) {
                        broadcastAttendanceMarked({
                            tenantId: currentTenantId,
                            studentId: rec.studentId,
                            name: rec.name,
                            hostelName: rec.hostelName,
                            roomNumber: rec.roomNumber,
                            date: today,
                            istTime,
                            istDate,
                            status: "present",
                            verificationMethod: rec.faceMatchStatus || "manual-override",
                        });
                    }
                } catch {}
            }
        }

        return NextResponse.json({ success: true, count: attendanceRecords.length });
    } catch (error: any) {
        console.error("Error marking manual attendance:", error);
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}

export async function DELETE(request: Request) {
    try {
        const { searchParams } = new URL(request.url);
        const id = searchParams.get("id")?.trim() || "";
        const studentId = searchParams.get("studentId")?.trim() || "";
        const dateParam = searchParams.get("date")?.trim() || "";

        if (!id && !studentId) {
            return NextResponse.json({ error: "Attendance ID or studentId is required" }, { status: 400 });
        }

        if (id && UUID_REGEX.test(id)) {
            await db.attendance.delete(id);
        } else if (studentId && UUID_REGEX.test(studentId)) {
            const today = new Date()
                .toLocaleDateString("en-IN", { timeZone: "Asia/Kolkata", year: "numeric", month: "2-digit", day: "2-digit" })
                .split("/")
                .reverse()
                .join("-");
            await db.attendance.unmarkBulk([studentId], dateParam || today);
        } else if (!id) {
            return NextResponse.json({ error: "Valid attendance ID is required" }, { status: 400 });
        }

        return NextResponse.json({ success: true });
    } catch (error: any) {
        console.error("Error unmarking attendance:", error);
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}
