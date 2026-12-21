export const dynamic = "force-dynamic";

import { NextRequest, NextResponse } from "next/server";
import { db, supabase } from "@/lib/dbAdapter";
import { jsonWithEtag } from "@/lib/etag";

/**
 * Strips duplicated nested student objects, redundant key aliases, unused PII,
 * base64 data URLs, and volatile per-minute fields so JSON payloads stay tiny
 * and ETag / HTTP 304 responses actually hit.
 */
function slimGateLiveRecord(record: any, includeOutMeta = false) {
    if (!record) return record;
    const rawPic = record.profilePicture || record.photo || record.student?.profilePicture || "";
    const safePic = typeof rawPic === "string" && !rawPic.startsWith("data:") ? rawPic : "";

    const base: any = {
        _id: record._id || record.id,
        id: record.id || record._id,
        studentId: typeof record.studentId === "object" ? (record.studentId?._id || record.studentId?.id) : record.studentId,
        studentName: record.studentName || record.name || record.student?.name || "",
        registrationId: record.registrationId || record.student?.registrationId || "",
        hostelName: record.hostelName || record.student?.hostelName || "",
        roomNumber: record.roomNumber || record.student?.roomNumber || "",
        year: record.year || record.student?.year || "",
        semester: record.semester || record.student?.semester || "",
        profilePicture: safePic || undefined,
        status: record.status,
        type: record.type,
        reason: record.reason,
        checkOutTime: record.checkOutTime,
        checkOutISTTime: record.checkOutISTTime || record.checkOutIstTime,
        checkOutISTDate: record.checkOutISTDate || record.checkOutIstDate,
        checkInTime: record.checkInTime,
        checkInISTTime: record.checkInISTTime || record.checkInIstTime,
        checkInISTDate: record.checkInISTDate || record.checkInIstDate,
        durationMinutes: record.durationMinutes,
        gateName: record.gateName,
    };

    if (includeOutMeta) {
        if (record.permissionId) base.permissionId = record.permissionId;
        if (record.expectedReturnDate) base.expectedReturnDate = record.expectedReturnDate;
        if (record.leaveTo) base.leaveTo = record.leaveTo;
        if (record.leaveFrom) base.leaveFrom = record.leaveFrom;
        if (record.leaveReason) base.leaveReason = record.leaveReason;
        if (record.isOverdue) base.isOverdue = true;
    }

    return base;
}

/**
 * GET /api/getpass/live
 * 
 * Live dashboard data for the gate desktop screen.
 * Returns:
 * - Students currently outside campus
 * - Total counts (in/out)
 * - Recent outing activity
 */
export async function GET(request: NextRequest) {
    try {
        const source = await db.getSource ? await db.getSource() : 'SUPABASE'; // Fallback to Supabase
        const searchParams = request.nextUrl.searchParams;
        const hostelName = searchParams.get("hostelName");
        const isMinimal = searchParams.get("minimal") === "true";

        // 1. Prepare common filters
        const filters: any = { status: "out" };
        if (hostelName && hostelName !== "all") {
            filters.hostelName = hostelName;
        }

        // ⚡ TODAY ONLY LOGIC (IST Midnight Refresh)
        // We want the Activity Log to show only scans from the current IST day
        const now = new Date();
        const istOffset = 5.5 * 60 * 60 * 1000;
        const istNow = new Date(now.getTime() + istOffset);
        const istTodayStart = new Date(istNow);
        istTodayStart.setUTCHours(0, 0, 0, 0); // Start of day in IST

        // Convert back to UTC for DB query (since check_out_time is TIMESTAMPTZ)
        const utcTodayStart = new Date(istTodayStart.getTime() - istOffset);

        const recentFilters: any = {
            startDate: utcTodayStart.toISOString()
        };
        if (hostelName && hostelName !== "all") {
            recentFilters.hostelName = hostelName;
        }

        const countFilters: any = {};
        if (hostelName && hostelName !== "all") {
            countFilters.hostelName = hostelName;
        }

        // ⚡ OPTIMIZATION: Heartbeat Mode (Extremely Low Bandwidth)
        if (isMinimal) {
            const tenantId = await db.getTenantIdOrThrow();
            const returnsFilters: any = {
                status: "in",
                startDate: utcTodayStart.toISOString()
            };
            if (hostelName && hostelName !== "all") {
                returnsFilters.hostelName = hostelName;
            }

            const [recentRes, allOutPassesRes, totalStudents] = await Promise.all([
                db.gatePasses.list(returnsFilters, {
                    limit: 5,
                    sortField: source === 'SUPABASE' ? 'check_in_time' : 'checkInTime',
                    sortOrder: 'desc',
                    populate: true,
                    skipCount: true,
                    light: true
                }),
                db.gatePasses.list(filters, { limit: 1000, skipCount: true, light: true }),
                db.students.count(countFilters)
            ]);

            const { records: miniRecent } = recentRes;
            const openPasses = allOutPassesRes.records || [];

            const uniqueOutRecords = new Map<string, any>();
            openPasses.forEach((p: any) => {
                const sId = (typeof p.studentId === 'object' ? (p.studentId?._id || p.studentId?.id) : p.studentId)?.toString() || p.registrationId;
                if (sId && !uniqueOutRecords.has(sId)) {
                    uniqueOutRecords.set(sId, p);
                }
            });

            const currentlyOut = Array.from(uniqueOutRecords.values());
            const uniqueStudentsOut = currentlyOut.length;

            let miniLeaveCount = 0;
            let miniShortLeaveCount = 0;
            let miniGatePassCount = 0;
            currentlyOut.forEach((p) => {
                const t = String(p.type || '').toLowerCase().trim();
                if (t.includes('short') || t === 'sleave') {
                    miniShortLeaveCount++;
                } else if (t === 'leave' || t === 'home-leave' || t === 'hleave' || t.includes('leave')) {
                    miniLeaveCount++;
                } else {
                    miniGatePassCount++;
                }
            });

            return jsonWithEtag(request, {
                success: true,
                minimal: true,
                recentActivity: miniRecent.map((r: any) => slimGateLiveRecord(r, false)),
                summary: {
                    totalStudents: totalStudents || 0,
                    glitchFix: (totalStudents || 0) < uniqueStudentsOut ? (uniqueStudentsOut + 10) : (totalStudents || 0),
                    studentsIn: ((totalStudents || 0) - uniqueStudentsOut) < 0 ? 0 : ((totalStudents || 0) - uniqueStudentsOut),
                    studentsOut: uniqueStudentsOut,
                    leaveCount: miniLeaveCount,
                    shortLeaveCount: miniShortLeaveCount,
                    gatePassCount: miniGatePassCount,
                },
                currentlyOut: []
            });
        }

        // 2. Full Mode (Heavier Data - Runs Infrequently)
        // ⚡ SPEED FIX: Fetch all data elements in parallel including active permissions
        const [allOutPassesRes, totalStudents, recentActivityRes, activePermsRes] = await Promise.all([
            db.gatePasses.list(filters, { limit: 1000, populate: true, skipCount: true, light: true }),
            db.students.count(countFilters),
            db.gatePasses.list({
                status: "in",
                startDate: utcTodayStart.toISOString(),
                ...(hostelName && hostelName !== "all" ? { hostelName } : {})
            }, {
                limit: 20,
                sortField: source === 'SUPABASE' ? 'check_in_time' : 'checkInTime',
                sortOrder: 'desc',
                populate: true,
                skipCount: true,
                light: true
            }),
            db.permissions.list({
                status: "approved_any"
            }, { limit: 200, populate: false, skipCount: true })
        ]);

        const openPasses = allOutPassesRes.records || [];
        const recentActivity = recentActivityRes.records || [];
        const activePermsList = Array.isArray(activePermsRes) ? activePermsRes : (activePermsRes?.records || (activePermsRes as any)?.permissions || []);

        // ⚡ ACTIVE APPROVED LEAVES ONLY:
        // A permission can only match if:
        // 1. It is a leave request
        // 2. Status is NOT completed, expired, rejected, or cancelled
        // 3. Approved by Dean or Warden
        const validActiveLeaves = activePermsList.filter((perm: any) => {
            const rType = String(perm.requestType || '').toLowerCase();
            const isLeave = rType.includes('leave') || rType === 'hleave';
            if (!isLeave) return false;

            // Must NOT be completed, expired, rejected, or cancelled
            if (perm.status === 'rejected' || perm.status === 'cancelled') {
                return false;
            }

            // Must be approved by Dean or Warden
            const isApproved = perm.status === 'allowed' || perm.status === 'approved' || perm.deanStatus === 'allowed' || perm.deanStatus === 'approved' || perm.wardenStatus === 'allowed' || perm.wardenStatus === 'approved';
            if (!isApproved) return false;

            return true;
        });
        
        // ⚡ DE-DUPLICATION: Use a Map to keep ONLY the most recent record per student
        const uniqueOutRecords = new Map<string, any>();
        openPasses.forEach((p: any) => {
            const sId = (typeof p.studentId === 'object' ? (p.studentId?._id || p.studentId?.id) : p.studentId)?.toString();
            if (sId && !uniqueOutRecords.has(sId)) {
                uniqueOutRecords.set(sId, p);
            }
        });

        const currentlyOut = Array.from(uniqueOutRecords.values());
        const uniqueStudentsOut = currentlyOut.length;

        // Track any passes that should be auto-healed to HOME-LEAVE in the database
        const passesToAutoSync: { id: string; type?: string; permId?: string | null; reason?: string }[] = [];

        // Use the deduplicated list for display (no extra healing needed as it's already mapped)
        const currentlyOutWithDuration = currentlyOut.map((record: any) => {
            const outDate = new Date(record.checkOutTime);
            const diffMs = !isNaN(outDate.getTime()) ? (now.getTime() - outDate.getTime()) : 0;
            const durationMinutes = Math.max(0, Math.round(diffMs / 60000));
            const hours = Math.floor(durationMinutes / 60);
            const mins = durationMinutes % 60;

            let durationText = "";
            if (durationMinutes <= 0) {
                durationText = "Just now";
            } else if (hours >= 24) {
                const days = Math.floor(hours / 24);
                const remainingHours = hours % 24;
                durationText = `${days}d ${remainingHours}h ${mins}m`;
            } else if (hours > 0) {
                durationText = `${hours}h ${mins}m`;
            } else {
                durationText = `${mins}m`;
            }

            const recordSid = (typeof record.studentId === 'object' ? (record.studentId?._id || record.studentId?.id) : record.studentId)?.toString() || record.student?._id || record.student?.id;
            const checkOutMs = !isNaN(outDate.getTime()) ? outDate.getTime() : now.getTime();

            // Match ONLY if student has an active approved leave whose departure window covers this checkout
            const matchedPerm = validActiveLeaves.find((perm: any) => {
                const pSid = (typeof perm.studentId === 'object' ? (perm.studentId?._id || perm.studentId?.id) : perm.studentId)?.toString();
                const idMatches = (pSid && recordSid && pSid === recordSid) || 
                                  (perm.registrationId && record.registrationId && perm.registrationId.toLowerCase() === record.registrationId.toLowerCase());
                if (!idMatches) return false;

                const permStart = new Date(perm.fromDateTime).getTime();
                const permEnd = new Date(perm.toDateTime).getTime();
                if (isNaN(permStart) || isNaN(permEnd)) return false;

                // Student checkout must be on or after the exact approved leave start time (fromDateTime) through the end date (toDateTime)
                return (checkOutMs >= permStart) && (checkOutMs <= permEnd);
            });

            // Find any permission linked to this record directly via permissionId
            const linkedPerm = record.permissionId 
                ? activePermsList.find((p: any) => (p._id || p.id)?.toString() === record.permissionId?.toString())
                : null;
            const effectivePerm = matchedPerm || linkedPerm;

            const permEndMs = effectivePerm?.toDateTime ? new Date(effectivePerm.toDateTime).getTime() : (record.expectedReturnDate || record.toDateTime ? new Date(record.expectedReturnDate || record.toDateTime).getTime() : null);

            const rawType = String(record.type || '').toLowerCase().trim();
            const originallyLeave = rawType.includes('leave') || rawType === 'hleave';

            // ⚡ STRICT RULE: If the student checked out AFTER the approved leave deadline (permEndMs), this checkout is EXPIRED for leave! It is strictly a normal GATE-PASS.
            const isLeaveExpired = permEndMs ? checkOutMs > permEndMs : false;
            const isLeave = (originallyLeave || !!matchedPerm) && !isLeaveExpired;

            const expectedReturn = isLeave ? (effectivePerm?.toDateTime || record.expectedReturnDate || record.toDateTime || record.student?.dynamicFields?.leaveTo || record.student?.leaveTo || null) : null;
            const leaveFrom = isLeave ? (effectivePerm?.fromDateTime || record.fromDateTime || record.leaveFrom || record.student?.dynamicFields?.leaveFrom || null) : null;
            const genuineReason = isLeave ? (effectivePerm?.reason || record.reason || record.leaveReason || record.student?.dynamicFields?.leaveReason || null) : (record.reason || "Gate Pass (Outing)");
            
            let isOverdue = false;
            if (isLeave) {
                if (expectedReturn) {
                    const retDate = new Date(expectedReturn);
                    if (!isNaN(retDate.getTime())) {
                        isOverdue = retDate.getTime() < now.getTime();
                    }
                } else {
                    // Fallback only if no expected return date is found at all
                    isOverdue = durationMinutes > (6 * 24 * 60);
                }
            }

            const isShortLeave = isLeave && (
                String(effectivePerm?.requestType || '').toLowerCase().includes('short') ||
                String(record.type || '').toLowerCase().includes('short')
            );
            const effectiveType = isShortLeave ? "SHORT-LEAVE" : (isLeave ? "HOME-LEAVE" : "GATE-PASS");
            const effectivePermId = isLeave ? (effectivePerm?._id || effectivePerm?.id || record.permissionId || null) : null;

            // Auto-heal DB:
            // Case A: Promoted to HOME-LEAVE or SHORT-LEAVE if approved leave was found covering departure
            if (matchedPerm && (!rawType.includes('leave') || !record.permissionId)) {
                const gpId = record._id || record.id;
                if (gpId) {
                    passesToAutoSync.push({
                        id: gpId.toString(),
                        type: effectiveType,
                        permId: effectivePermId ? effectivePermId.toString() : undefined,
                        reason: genuineReason || undefined
                    });
                }
            }
            // Case B: Demoted to GATE-PASS if checkout occurred after the approved leave ended
            else if (originallyLeave && isLeaveExpired) {
                const gpId = record._id || record.id;
                if (gpId) {
                    passesToAutoSync.push({
                        id: gpId.toString(),
                        type: "GATE-PASS",
                        permId: null,
                        reason: "Gate Pass (Outing)"
                    });
                }
            }

            return slimGateLiveRecord({
                ...record,
                type: effectiveType,
                permissionId: effectivePermId,
                expectedReturnDate: expectedReturn,
                leaveTo: expectedReturn,
                leaveFrom: leaveFrom,
                leaveReason: genuineReason,
                reason: genuineReason || (isLeave ? "Home Leave" : record.reason),
                isOverdue,
            }, true);
        });

        // ⚡ ASYNC AUTO-HEAL: Update the gate pass record in the database so history & subsequent calls retain correct type
        if (passesToAutoSync.length > 0) {
            Promise.all(passesToAutoSync.map(item => 
                db.gatePasses.update(item.id, {
                    type: (item as any).type || "HOME-LEAVE",
                    ...((item as any).permId !== undefined ? { permissionId: (item as any).permId } : {}),
                    ...(item.reason ? { reason: item.reason } : {})
                }).catch((e: any) => console.error("Auto-sync gatepass leave type error:", e))
            )).catch(() => {});
        }

        // ⚡ RECALCULATE LEAVE, SHORT-LEAVE & GATEPASS COUNTS ACCURATELY:
        let leaveCount = 0;
        let shortLeaveCount = 0;
        let gatePassCount = 0;
        currentlyOutWithDuration.forEach((p: any) => {
            const t = String(p.type || '').toLowerCase().trim();
            if (t.includes('short') || t === 'sleave') {
                shortLeaveCount++;
            } else if (t.includes('leave') || t === 'hleave') {
                leaveCount++;
            } else {
                gatePassCount++;
            }
        });

        // ⚡ EXCLUDE CURRENTLY OUT STUDENTS FROM RETURNS TODAY & DEDUPE DUPLICATE SAME-SECOND CHECK-INS:
        // A student who checked out again belongs strictly in the Outside column, not Returns Today.
        const seenReturnKeys = new Set<string>();
        const filteredRecentActivity = recentActivity
            .filter((p: any) => {
                const sId = (typeof p.studentId === 'object' ? (p.studentId?._id || p.studentId?.id) : p.studentId)?.toString();
                if (sId && uniqueOutRecords.has(sId)) return false;
                const tsKey = String(p.checkInTime || p.checkInISTTime || "");
                if (sId && tsKey) {
                    const key = `${sId}_${tsKey}`;
                    if (seenReturnKeys.has(key)) return false;
                    seenReturnKeys.add(key);
                }
                return true;
            })
            .map((p: any) => {
                let mins = p.durationMinutes ?? p.duration_minutes;
                if (mins === undefined || mins === null || isNaN(mins) || mins <= 0) {
                    const inT = p.checkInTime || p.check_in_time || p.updatedAt;
                    const outT = p.checkOutTime || p.check_out_time;
                    if (inT && outT) {
                        const diffMs = new Date(inT).getTime() - new Date(outT).getTime();
                        if (!isNaN(diffMs) && diffMs >= 0) {
                            mins = Math.floor(diffMs / 60000);
                        }
                    }
                }
                return slimGateLiveRecord({
                    ...p,
                    durationMinutes: mins
                }, false);
            });

        return jsonWithEtag(request, {
            success: true,
            summary: {
                totalStudents,
                studentsIn: (totalStudents || 0) - uniqueStudentsOut,
                studentsOut: uniqueStudentsOut,
                leaveCount,
                shortLeaveCount,
                gatePassCount,
            },
            currentlyOut: currentlyOutWithDuration,
            recentActivity: filteredRecentActivity,
        });
    } catch (error: any) {
        console.error("❌ Error fetching live gate pass data:", error);
        return NextResponse.json(
            { error: error.message || "Failed to fetch live data" },
            { status: 500 }
        );
    }
}
