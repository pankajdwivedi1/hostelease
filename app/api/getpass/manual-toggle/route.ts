export const dynamic = "force-dynamic";

import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/dbAdapter";
import crypto from 'crypto';
import { broadcastGateEvent } from "@/lib/eventEmitter";
import { assertTenantActive } from "@/lib/tenant";
import { parseAsIST } from "@/lib/dateFormat";
import { getAuthSession, unauthorizedJson } from "@/lib/authSession";
import { classifyOutingBadge, isShortLeaveType } from "@/lib/leaveRules";

/**
 * Helper: Get IST time and date strings
 */
function getISTStrings(date: Date) {
    const istOffset = 5.5 * 60 * 60 * 1000;
    const istDate = new Date(date.getTime() + istOffset);

    let rawHours = istDate.getUTCHours();
    const minutes = String(istDate.getUTCMinutes()).padStart(2, "0");
    const seconds = String(istDate.getUTCSeconds()).padStart(2, "0");
    const ampm = rawHours >= 12 ? "PM" : "AM";
    let hours12 = rawHours % 12;
    if (hours12 === 0) hours12 = 12;
    const hours = String(hours12).padStart(2, "0");
    const istTime = `${hours}:${minutes}:${seconds} ${ampm}`;

    const day = String(istDate.getUTCDate()).padStart(2, "0");
    const month = String(istDate.getUTCMonth() + 1).padStart(2, "0");
    const year = istDate.getUTCFullYear();
    const istDateStr = `${day}-${month}-${year}`;

    return { istTime, istDate: istDateStr };
}

function formatRoleLabel(role: string): string {
    switch (String(role || "").toLowerCase()) {
        case "warden": return "Warden";
        case "dean": return "Dean";
        case "admin": return "Admin";
        case "superadmin": return "Super Admin";
        case "getpass": return "Gate";
        default: return role ? role.charAt(0).toUpperCase() + role.slice(1) : "Staff";
    }
}

function isGenericActorName(val: string, roleLabel: string): boolean {
    const clean = val.trim().toLowerCase();
    if (!clean) return true;
    return (
        clean === roleLabel.toLowerCase() ||
        clean === "admin" ||
        clean === "dean" ||
        clean === "warden" ||
        clean === "superadmin" ||
        clean === "super admin" ||
        clean === "getpass" ||
        clean === "gate" ||
        clean === "staff"
    );
}

function resolveManualActorLabel(
    session: { role: string; email?: string; phone?: string; hostelNames?: string[] },
    operator: string | undefined,
    settings: any
): string {
    const role = String(session.role || "").toLowerCase();
    const roleLabel = formatRoleLabel(role);
    let actorName = "";

    // 1. Prefer real configured staff names from server settings (never spoofable)
    if (role === "dean") {
        const deanName = String(settings?.universityBankDetails?.deanName || "").trim();
        if (deanName) actorName = deanName;
    } else if (role === "warden") {
        const accounts: any[] = Array.isArray(settings?.wardenAccounts) ? settings.wardenAccounts : [];
        const sessionHostels = Array.isArray(session.hostelNames)
            ? session.hostelNames.map((h) => String(h).trim().toLowerCase())
            : [];
        const matched = accounts.find((acc: any) => {
            const accHostels: string[] = Array.isArray(acc?.hostels)
                ? acc.hostels.map((h: any) => String(h).trim().toLowerCase())
                : [];
            return sessionHostels.length > 0 && accHostels.some((h) => sessionHostels.includes(h));
        });
        const accName = String(matched?.name || matched?.username || "").trim();
        if (accName && !/^\+?\d{7,}$/.test(accName)) {
            actorName = accName;
        } else if (session.hostelNames && session.hostelNames.length > 0 && session.hostelNames[0]) {
            actorName = String(session.hostelNames[0]).trim();
        }
    }

    // 2. Fallback to session email local-part if it is descriptive
    if (!actorName && session.email && session.email.includes("@")) {
        const local = session.email.split("@")[0].trim();
        if (!isGenericActorName(local, roleLabel)) actorName = local;
    }

    // 3. Fallback to operator string passed from dashboard (e.g. email/name), skipping generic role strings
    if (!actorName && operator) {
        const rawOp = String(operator).trim();
        const opName = rawOp.includes("@") ? rawOp.split("@")[0].trim() : rawOp;
        if (!isGenericActorName(opName, roleLabel)) actorName = opName;
    }

    if (actorName && !isGenericActorName(actorName, roleLabel)) {
        return `By ${actorName} (${roleLabel})`;
    }
    return `By ${roleLabel}`;
}

/**
 * POST /api/getpass/manual-toggle
 * Allows Wardens/Admins to manually toggle a student's campus status
 */
export async function POST(request: NextRequest) {
    try {
        const body = await request.json();
        const { studentId, studentIds, searchId, action, requestType = 'HOME-LEAVE', reason = '', operator = '', fromDateTime, toDateTime, source, enforceNoExistingLeave = false } = body;
        const targetIds: string[] = studentIds || (studentId ? [studentId] : []);

        // 1. Subscription Guard: Block toggling student status if subscription is expired
        if (action !== 'find') {
            const subCheck = await assertTenantActive();
            if (!subCheck.allowed) {
                return subCheck.response;
            }
        }

        // 2. Validate Authorization from signed session only (never trust body/cookie userType)
        const session = getAuthSession(request);
        const allowedRoles = ['admin', 'dean', 'warden', 'superadmin', 'getpass'] as const;
        if (!session || !allowedRoles.includes(session.role as typeof allowedRoles[number])) {
            console.error(`[ManualToggle] Unauthorized access attempt with session role: "${session?.role || 'none'}"`);
            return unauthorizedJson("Unauthorized access", 403);
        }
        const userType = session.role;
        let cachedActorLabel: string | null = null;
        const getActorLabel = async () => {
            if (cachedActorLabel) return cachedActorLabel;
            const shouldLoadSettings = userType === "dean" || userType === "warden";
            const settings = shouldLoadSettings ? await db.settings.get().catch(() => null) : null;
            cachedActorLabel = resolveManualActorLabel(session, operator, settings);
            return cachedActorLabel;
        };

        // 🔍 SEARCH ACTION: Just find and return student profile for verification
        if (action === 'find' && searchId) {
            const s = searchId.trim();
            const isEmail = s.includes('@');
            const hasPhoneLength = /^\+?[0-9]{10,13}$/.test(s);
            const hasSpecialChars = /[^a-zA-Z0-9\s\-\/\.\']/.test(s);

            if (isEmail || hasPhoneLength || hasSpecialChars) {
                return NextResponse.json({ error: "Enter only Name, Registration or ERP ID" }, { status: 400 });
            }

            // Single fast indexed/case-insensitive search across Reg ID, ERP ID, Name, and IDs
            const results = await db.students.list({ gatepassSearch: s }, { limit: 15, light: true });
            let student: any = null;
            if (results && results.length > 0) {
                const lower = s.toLowerCase();
                const exactMatch = results.find((st: any) =>
                    st.registrationId?.toLowerCase() === lower ||
                    st.erpInformation?.toLowerCase() === lower ||
                    st.erpId?.toLowerCase() === lower ||
                    String(st.id || st._id || "").toLowerCase() === lower ||
                    st.name?.toLowerCase() === lower
                );
                const prefixMatch = !exactMatch ? results.find((st: any) =>
                    st.name?.toLowerCase().startsWith(lower) ||
                    st.registrationId?.toLowerCase().endsWith(lower) ||
                    st.erpInformation?.toLowerCase().startsWith(lower)
                ) : null;
                student = exactMatch || prefixMatch || results[0];
            }

            if (!student) {
                return NextResponse.json({ error: "No student exists in the database for the entered details." }, { status: 404 });
            }
            return NextResponse.json({ success: true, student, matches: results });
        }

        if (targetIds.length === 0 && searchId) {
            // Find student by registration or ERP ID or Name
            const s = searchId.trim();
            let student = await db.students.findOne({
                registrationId: s,
                erpId: s,
                erpInformation: s,
                _id: s,
                id: s,
                firebaseUID: s,
                name: s
            });
            if (!student) {
                const results = await db.students.list({ gatepassSearch: s }, { limit: 5 });
                if (results && results.length > 0) {
                    const exactMatch = results.find((st: any) =>
                        st.registrationId?.toLowerCase() === s.toLowerCase() ||
                        st.erpInformation?.toLowerCase() === s.toLowerCase() ||
                        st.erpId?.toLowerCase() === s.toLowerCase() ||
                        st.name?.toLowerCase() === s.toLowerCase()
                    );
                    student = exactMatch || results[0];
                }
            }
            if (student) targetIds.push((student.id || student._id).toString());
        }

        if (targetIds.length === 0) {
            return NextResponse.json({ error: "No student IDs provided" }, { status: 400 });
        }

        const now = new Date();
        const { istTime, istDate } = getISTStrings(now);
        let processedCount = 0;
        let lastNewStatus: "in" | "out" | undefined;
        let lastStudentName: string | undefined;
        let lastOutingType: string | undefined;
        let lastCreatedPermission: unknown = undefined;

        const queueAuditLog = (payload: any) => {
            import("@/lib/auditLog")
                .then(({ writeAdminAuditLog }) => writeAdminAuditLog(payload))
                .catch((err) => console.warn("Background audit log error:", err));
        };

        for (const id of targetIds) {
            const student = await db.students.getById(id.toString());
            if (!student) continue;

            const currentStatus = student.studentStatus || "in";
            const isTargetOut = action === 'out' ? true : (action === 'in' ? false : (currentStatus === "in"));

            // ⚡ GATE FACE CAMERA COOLDOWN GUARD: Enforce the EXACT same Anti-Spoof Cooldown as QR Scanning!
            // (Manual entry by Admins/Wardens is completely preserved without cooldown)
            if (source === "face_camera" || source === "camera") {
                try {
                    const studentDbId = (student._id || student.id).toString();
                    const [recentPasses, settings] = await Promise.all([
                        db.gatePasses.list(
                            { studentId: studentDbId },
                            { limit: 1, sortField: 'checkOutTime', sortOrder: 'desc', skipCount: true }
                        ),
                        db.settings.get().catch(() => null)
                    ]);
                    const last = recentPasses?.records?.[0] as any;
                    if (last) {
                        const nowMs = Date.now();
                        const parseSafeDate = (timeVal: any, dateVal: any) => {
                            if (!timeVal) return 0;
                            const timeStr = String(timeVal);
                            if (timeStr.includes('T') || timeStr.includes('Z') || timeStr.length > 10) {
                                const parsed = new Date(timeStr);
                                if (!isNaN(parsed.getTime())) return parsed.getTime();
                            }
                            if (dateVal && timeStr.includes(':')) {
                                const dateStr = String(dateVal);
                                const dateParts = dateStr.split(/[-/]/);
                                const timeParts = timeStr.split(':');
                                if (dateParts.length === 3 && timeParts.length >= 2) {
                                    const day = parseInt(dateParts[0]);
                                    const month = parseInt(dateParts[1]) - 1;
                                    const year = parseInt(dateParts[2]);
                                    const hour = parseInt(timeParts[0]);
                                    const minute = parseInt(timeParts[1]);
                                    const second = timeParts[2] ? parseInt(timeParts[2]) : 0;
                                    const parsed = new Date(year, month, day, hour, minute, second);
                                    if (!isNaN(parsed.getTime())) return parsed.getTime();
                                }
                            }
                            const parsed = new Date(timeVal);
                            return isNaN(parsed.getTime()) ? 0 : parsed.getTime();
                        };

                        const lastOutMs = parseSafeDate(last.checkOutTime, last.checkOutISTDate);
                        const lastInMs = parseSafeDate(last.checkInTime, last.checkInISTDate);
                        const mostRecentMs = Math.max(lastOutMs, lastInMs);
                        const timeDiff = nowMs - mostRecentMs;

                        let cooldownMinutes = 5;
                        let allowEmergencyExit = true;
                        if (settings?.qrScanCooldownMinutes !== undefined) {
                            cooldownMinutes = Number(settings.qrScanCooldownMinutes);
                        }
                        if (settings?.allowEmergencyExitWithoutCooldown !== undefined) {
                            allowEmergencyExit = Boolean(settings.allowEmergencyExitWithoutCooldown);
                        }

                        const isExitAction = currentStatus === "in";
                        const shouldBypassCooldown = isExitAction && allowEmergencyExit && timeDiff >= 3000;
                        const cooldownMs = Math.max(15000, cooldownMinutes * 60 * 1000);

                        if (!shouldBypassCooldown && timeDiff < cooldownMs) {
                            const elapsedSecs = Math.floor(timeDiff / 1000);
                            const remainingSecs = Math.max(1, Math.ceil((cooldownMs - timeDiff) / 1000));
                            const remainingMins = Math.ceil(remainingSecs / 60);
                            const isSeconds = remainingSecs < 60;
                            const remainingText = isSeconds ? `${remainingSecs} second(s)` : `${remainingMins} minute(s)`;

                            console.log(`🚫 [FACE_CAM_GUARD]: Blocked scan for ${student.name}. Cooldown Active (${elapsedSecs}s < ${cooldownMs / 1000}s)`);

                            return NextResponse.json({
                                success: false,
                                action: "cooldown_blocked",
                                error: `Anti-Spoof Cooldown: You scanned ${Math.floor(elapsedSecs / 60) > 0 ? `${Math.floor(elapsedSecs / 60)}m ago` : `${elapsedSecs}s ago`}. Please wait ${remainingText} before scanning again.`,
                                message: `Anti-Spoof Cooldown: Please wait ${remainingText} before scanning again.`,
                                newStatus: currentStatus,
                                studentName: student.name,
                                hostelName: student.hostelName,
                                isDuplicate: true,
                                remainingSeconds: remainingSecs
                            }, { status: 400 });
                        }
                    }
                } catch (guardErr) {
                    console.warn("⚠️ Face camera cooldown check failed:", guardErr);
                }
            }

            if (isTargetOut) {
                // MARK OUT (HOME-LEAVE or GATE-PASS)
                const passOutFilters: any = {
                    studentId: id.toString(),
                    status: "out",
                };
                let { records: existingPasses } = await db.gatePasses.list(passOutFilters, { skipCount: true });
                if ((!existingPasses || existingPasses.length === 0) && student.registrationId) {
                    try {
                        const fallbackPasses = await db.gatePasses.list({ registrationId: student.registrationId, status: "out" }, { skipCount: true });
                        if (fallbackPasses?.records?.length > 0) {
                            existingPasses = fallbackPasses.records;
                        }
                    } catch (e) {}
                }

                let initialCheckOutTime = now;
                let initialIstTime = istTime;
                let initialIstDate = istDate;

                if (existingPasses && existingPasses.length > 0) {
                    const firstPass = existingPasses[0];
                    if (firstPass && firstPass.checkOutTime) {
                        initialCheckOutTime = new Date(firstPass.checkOutTime);
                        initialIstTime = firstPass.checkOutISTTime || firstPass.checkOutIstTime || istTime;
                        initialIstDate = firstPass.checkOutISTDate || firstPass.checkOutIstDate || istDate;
                    }
                    for (const oldPass of existingPasses) {
                        if (!oldPass) continue;
                        const diffMs = now.getTime() - new Date(oldPass.checkOutTime).getTime();
                        await db.gatePasses.update(oldPass._id, {
                            checkInTime: now,
                            checkInISTTime: istTime,
                            checkInISTDate: istDate,
                            status: "auto-resolved",
                            durationMinutes: Math.round(diffMs / 60000),
                            qrTokenUsedIn: "BULK_AUTO_CLOSE"
                        });
                    }
                }

                // Determine target outing type:
                // Check if the student already has an active approved HOME-LEAVE permission from Dean/Warden!
                let targetType = requestType;
                let passReason = reason;
                let createdPermId: string | undefined;

                // Look up student's existing unexpired HOME-LEAVE / SHORT-LEAVE permission (including Warden-approved with Dean pending)
                type PermissionRecord = {
                    _id?: unknown;
                    id?: unknown;
                    requestType?: string;
                    status?: string;
                    wardenStatus?: string;
                    deanStatus?: string;
                    fromDateTime?: string | Date;
                    toDateTime?: string | Date;
                    reason?: string;
                };
                const permsRes = await db.permissions.list({
                    studentId: id.toString(),
                    status: "all"
                }, { limit: 25, skipCount: true });
                const activePerms: PermissionRecord[] = Array.isArray(permsRes)
                    ? permsRes
                    : ((permsRes as { records?: PermissionRecord[]; permissions?: PermissionRecord[] })?.records ||
                       (permsRes as { permissions?: PermissionRecord[] })?.permissions ||
                       []);
                const isInactivePerm = (p: PermissionRecord) => (
                    p.status === 'completed' ||
                    p.status === 'rejected' ||
                    p.status === 'cancelled' ||
                    p.status === 'expired' ||
                    p.wardenStatus === 'rejected' ||
                    p.wardenStatus === 'cancelled' ||
                    p.wardenStatus === 'expired' ||
                    p.deanStatus === 'rejected' ||
                    p.deanStatus === 'cancelled' ||
                    p.deanStatus === 'expired'
                );
                const isLeavePerm = (p: PermissionRecord) => {
                    const rType = String(p.requestType || '').toLowerCase();
                    return rType === 'home-leave' || rType === 'leave' || rType === 'hleave' || isShortLeaveType(rType);
                };
                const approvedHomeLeave = activePerms.find((p) => {
                    if (!isLeavePerm(p) || isInactivePerm(p)) return false;
                    const isApproved =
                        p.status === 'allowed' || p.status === 'approved' ||
                        p.wardenStatus === 'allowed' || p.wardenStatus === 'approved' ||
                        p.deanStatus === 'allowed' || p.deanStatus === 'approved';
                    const isOngoing =
                        Boolean(p.fromDateTime) &&
                        new Date(p.fromDateTime!).getTime() <= now.getTime() &&
                        (!p.toDateTime || new Date(p.toDateTime).getTime() >= now.getTime());
                    return isApproved && isOngoing;
                });
                const existingUnexpiredLeave = approvedHomeLeave || activePerms.find((p) => {
                    if (!isLeavePerm(p) || isInactivePerm(p)) return false;
                    return !p.toDateTime || new Date(p.toDateTime).getTime() >= now.getTime();
                });

                const matchedLeave = approvedHomeLeave || existingUnexpiredLeave;
                const isExplicitLeaveApplication = Boolean(
                    enforceNoExistingLeave ||
                    (fromDateTime && toDateTime && (requestType === 'HOME-LEAVE' || requestType === 'leave'))
                );
                if (matchedLeave && isExplicitLeaveApplication && targetIds.length === 1) {
                    return NextResponse.json(
                        {
                            error: "Leave already applied. A new leave can only be applied if the old leave is rejected, expired, or removed by the student."
                        },
                        { status: 400 }
                    );
                }
                const isShortLeavePerm = isShortLeaveType(matchedLeave?.requestType || targetType);

                const actorLabel = await getActorLabel();
                const cleanInputReason = String(reason || "").trim();
                const isPlaceholderReason = (
                    !cleanInputReason ||
                    cleanInputReason === "Home Leave (Manual Approval)" ||
                    cleanInputReason === "Management Override" ||
                    cleanInputReason === "Manual Override" ||
                    cleanInputReason === "Manual Management Override"
                );
                const manualDefaultReason = `Manual Leave — ${actorLabel}`;

                if (matchedLeave) {
                    targetType = isShortLeavePerm ? 'SHORT-LEAVE' : 'HOME-LEAVE';
                    const defaultLeaveReason = approvedHomeLeave
                        ? (isShortLeavePerm ? 'Approved Short Leave' : 'Approved Home Leave')
                        : manualDefaultReason;
                    passReason = !isPlaceholderReason ? cleanInputReason : (matchedLeave.reason || defaultLeaveReason);
                    createdPermId = matchedLeave._id ? String(matchedLeave._id) : (matchedLeave.id ? String(matchedLeave.id) : undefined);
                } else if (isShortLeavePerm) {
                    targetType = 'SHORT-LEAVE';
                    passReason = !isPlaceholderReason ? cleanInputReason : manualDefaultReason;
                } else if (targetType === 'HOME-LEAVE' || targetType === 'leave') {
                    targetType = 'HOME-LEAVE';
                    passReason = !isPlaceholderReason ? cleanInputReason : manualDefaultReason;
                } else {
                    targetType = 'GATE-PASS';
                    passReason = !isPlaceholderReason ? cleanInputReason : `Gate Pass — ${actorLabel}`;
                }

                let permIdToUse = createdPermId;
                const fromDateToUse = matchedLeave?.fromDateTime ? new Date(matchedLeave.fromDateTime) : (fromDateTime ? (parseAsIST(fromDateTime) || new Date(fromDateTime)) : initialCheckOutTime);
                const defaultSixDaysLater = new Date(fromDateToUse.getTime() + 6 * 24 * 60 * 60 * 1000);
                const leaveToDateToUse = matchedLeave?.toDateTime ? new Date(matchedLeave.toDateTime) : (toDateTime ? (parseAsIST(toDateTime) || new Date(toDateTime)) : defaultSixDaysLater);

                // Only create a new permission record if no active/pending unexpired leave already exists!
                if (!matchedLeave && (targetType === 'HOME-LEAVE' || targetType === 'leave')) {
                    try {
                        const newPerm = await db.permissions.create({
                            studentId: id.toString(),
                            fromDateTime: fromDateToUse,
                            toDateTime: leaveToDateToUse,
                            reason: passReason,
                            requestType: "leave",
                            status: "pending",
                            wardenStatus: userType === "warden" ? "allowed" : "pending",
                            deanStatus: (userType === "dean" || userType === "admin" || userType === "superadmin") ? "allowed" : "pending",
                            parentStatus: "pending",
                        });
                        if (newPerm) {
                            permIdToUse = (newPerm._id || newPerm.id)?.toString();
                            lastCreatedPermission = newPerm;
                        }
                    } catch (permCreateErr) {
                        console.warn("Failed to create permission record during manual leave toggle:", permCreateErr);
                    }
                }

                const isAnyLeaveTarget = targetType === 'HOME-LEAVE' || targetType === 'SHORT-LEAVE' || targetType === 'leave';
                const resolvedOutingType = classifyOutingBadge(targetType);

                await db.gatePasses.create({
                    studentId: id.toString(),
                    firebaseUID: student.firebaseUID,
                    studentName: student.name,
                    hostelName: student.hostelName,
                    roomNumber: student.roomNumber,
                    registrationId: student.registrationId,
                    checkOutTime: fromDateToUse,
                    checkOutISTTime: initialIstTime,
                    checkOutISTDate: initialIstDate,
                    fromDateTime: fromDateToUse,
                    toDateTime: isAnyLeaveTarget ? leaveToDateToUse : (toDateTime ? new Date(toDateTime) : undefined),
                    expectedReturnDate: isAnyLeaveTarget ? leaveToDateToUse : (toDateTime ? new Date(toDateTime) : undefined),
                    status: "out",
                    type: targetType,
                    reason: passReason,
                    permissionId: permIdToUse,
                    gateName: body.gateName || actorLabel,
                    qrTokenUsedOut: "MANUAL_BY_" + userType.toUpperCase(),
                });

                const updatedDynamicFields = {
                    ...((student as any).dynamicFields || {}),
                    outingType: resolvedOutingType,
                    leaveFrom: isAnyLeaveTarget ? fromDateToUse.toISOString() : null,
                    leaveTo: isAnyLeaveTarget ? leaveToDateToUse.toISOString() : null,
                    leaveReason: isAnyLeaveTarget ? passReason : null,
                };

                await db.students.update(id.toString(), { 
                    studentStatus: "out",
                    dynamicFields: updatedDynamicFields
                });
                
                // ⚡ REAL-TIME BROADCAST: Notify all connected Warden/Dean/Gate terminals immediately
                broadcastGateEvent({
                    tenantId: (student as any).tenantId || (await db.getTenantIdOrThrow().catch(() => undefined)),
                    studentId: id.toString(),
                    studentStatus: "out",
                    outingType: resolvedOutingType,
                    action: "manual_out",
                    studentName: student.name,
                    hostelName: student.hostelName,
                    roomNumber: student.roomNumber,
                    registrationId: student.registrationId || (student as any).erpId || "",
                    phoneNumber: student.phoneNumber || "",
                    profilePicture: student.profilePicture || (student as any).photo || "",
                    year: student.year,
                    semester: student.semester,
                    istTime: istTime,
                    checkOutISTTime: istTime,
                    checkOutTime: now.toISOString()
                });
                lastNewStatus = "out";
                lastStudentName = student.name;
                lastOutingType = targetType;

                // Send Web Push Notification to Parent (Fire & Forget)
                const parentPhone = student.fatherNumber || student.motherNumber || student.localGuardianPhoneNumber;
                if (parentPhone) {
                    import("@/lib/pushNotification").then(({ sendPushNotification }) => {
                        const parentUserId = student.fatherNumber || (student._id.toString() + "_parent");
                        const studentPhoto = (student as any)?.profilePicture || (student as any)?.photoUrl || (student as any)?.photo || (student as any)?.image;
                        sendPushNotification(parentUserId, "parent", "parentScanInOut", {
                            title: "Gate Out-Pass Alert",
                            body: `Your ward ${student.name} has checked OUT from campus at ${istTime} via Gate Camera.`,
                            url: "/",
                            icon: studentPhoto || "/icons/icon-192x192.png",
                            image: studentPhoto || undefined
                        }).catch(err => console.error("Web Push to parent failed:", err));
                    }).catch(e => console.error("Failed to load pushNotification helper:", e));
                }

                queueAuditLog({
                    action: "MANUAL_STATUS_OVERRIDE_OUT",
                    entityType: "student",
                    entityId: id.toString(),
                    entityName: student.name,
                    details: { status: "out", requestType: targetType, reason: passReason },
                    performedBy: operator || userType
                });
            } else {
                // MARK IN (Returned)
                const passInFilters: any = {
                    studentId: id.toString(),
                    status: "out",
                };

                const openPassesRes = await db.gatePasses.list(passInFilters, { skipCount: true });
                let uniqueOpenPasses = openPassesRes.records || [];

                if (uniqueOpenPasses.length === 0 && student.registrationId) {
                    try {
                        const fallbackOpen = await db.gatePasses.list({ registrationId: student.registrationId, status: "out" }, { skipCount: true });
                        if (fallbackOpen?.records?.length > 0) {
                            uniqueOpenPasses = fallbackOpen.records;
                        }
                    } catch (e) {}
                }

                let mainPassCheckOutTime: string | undefined;
                let mainPassCheckOutISTTime: string | undefined;
                let mainPassDurationMinutes: number | undefined;

                if (uniqueOpenPasses.length > 0) {
                    for (let i = 0; i < uniqueOpenPasses.length; i++) {
                        const pass = uniqueOpenPasses[i];
                        if (!pass) continue;
                        const passId = (pass._id || pass.id)?.toString();
                        if (!passId) continue;
                        const checkOutDateObj = pass.checkOutTime ? new Date(pass.checkOutTime) : now;
                        const diffMs = Math.max(0, now.getTime() - (isNaN(checkOutDateObj.getTime()) ? now.getTime() : checkOutDateObj.getTime()));
                        const passDurationMinutes = Math.round(diffMs / 60000);
                        const isMainRecord = i === 0;
                        const isCameraCheckIn = source === "face_camera" || source === "camera";
                        const resolvedInGateName = body.gateName || (isCameraCheckIn ? (pass.gateName || "Main Gate") : await getActorLabel());
                        await db.gatePasses.update(passId, {
                            checkInTime: now,
                            checkInISTTime: istTime,
                            checkInISTDate: istDate,
                            status: isMainRecord ? "in" : "auto-resolved",
                            qrTokenUsedIn: "MANUAL_BY_" + userType.toUpperCase(),
                            inGateName: resolvedInGateName,
                            durationMinutes: passDurationMinutes
                        });

                        if (isMainRecord) {
                            mainPassDurationMinutes = passDurationMinutes;
                            if (pass.checkOutTime && !isNaN(checkOutDateObj.getTime())) {
                                mainPassCheckOutTime = checkOutDateObj.toISOString();
                            }
                            mainPassCheckOutISTTime = (pass as any).checkOutISTTime || (pass as any).checkOutIstTime || undefined;
                        }

                        if (pass.permissionId) {
                            try {
                                await db.permissions.update(pass.permissionId.toString(), { status: "completed" });
                            } catch (pErr) {
                                console.warn("Failed to complete linked permission:", pErr);
                            }
                        }
                    }
                }

                // Complete all remaining active permissions for this student upon return
                try {
                    const activePermsRes = await db.permissions.list({ studentId: id.toString(), status: "allowed" }, { skipCount: true });
                    let activePerms = Array.isArray(activePermsRes) ? activePermsRes : (activePermsRes?.records || (activePermsRes as any)?.permissions || []);
                    if (activePerms.length === 0 && student.registrationId) {
                        try {
                            const fallbackPerms = await db.permissions.list({ registrationId: student.registrationId, status: "allowed" } as any, { skipCount: true });
                            activePerms = Array.isArray(fallbackPerms) ? fallbackPerms : (fallbackPerms?.records || (fallbackPerms as any)?.permissions || []);
                        } catch (e) {}
                    }
                    for (const p of activePerms) {
                        const pId = (p._id || p.id)?.toString();
                        if (pId) {
                            await db.permissions.update(pId, { status: "completed" });
                        }
                    }
                } catch (pErr) {
                    console.warn("Failed to complete permissions on return:", pErr);
                }

                let updatedDynamicFields = typeof student.dynamicFields === 'string'
                    ? JSON.parse(student.dynamicFields || '{}')
                    : { ...(student.dynamicFields || {}) };
                delete updatedDynamicFields.leaveTo;
                delete updatedDynamicFields.leaveFrom;
                delete updatedDynamicFields.leaveReason;

                await db.students.update(id.toString(), { 
                    studentStatus: "in",
                    dynamicFields: updatedDynamicFields
                });

                // ⚡ REAL-TIME BROADCAST: Notify all connected Warden/Dean/Gate terminals immediately
                broadcastGateEvent({
                    tenantId: (student as any).tenantId || (await db.getTenantIdOrThrow().catch(() => undefined)),
                    studentId: id.toString(),
                    studentStatus: "in",
                    action: "manual_in",
                    studentName: student.name,
                    hostelName: student.hostelName,
                    roomNumber: student.roomNumber,
                    registrationId: student.registrationId || (student as any).erpId || "",
                    phoneNumber: student.phoneNumber || "",
                    profilePicture: student.profilePicture || (student as any).photo || "",
                    year: student.year,
                    semester: student.semester,
                    istTime: istTime,
                    checkOutISTTime: mainPassCheckOutISTTime,
                    checkOutTime: mainPassCheckOutTime,
                    checkInISTTime: istTime,
                    checkInTime: now.toISOString(),
                    durationMinutes: mainPassDurationMinutes
                });
                lastNewStatus = "in";
                lastStudentName = student.name;
                lastOutingType = "GATE-PASS";

                // Send Web Push Notification to Parent (Fire & Forget)
                const parentPhone = student.fatherNumber || student.motherNumber || student.localGuardianPhoneNumber;
                if (parentPhone) {
                    import("@/lib/pushNotification").then(({ sendPushNotification }) => {
                        const parentUserId = student.fatherNumber || (student._id.toString() + "_parent");
                        const studentPhoto = (student as any)?.profilePicture || (student as any)?.photoUrl || (student as any)?.photo || (student as any)?.image;
                        sendPushNotification(parentUserId, "parent", "parentScanInOut", {
                            title: "Gate Check-In Alert",
                            body: `Your ward ${student.name} has checked IN to campus at ${istTime} via Gate Camera.`,
                            url: "/",
                            icon: studentPhoto || "/icons/icon-192x192.png",
                            image: studentPhoto || undefined
                        }).catch(err => console.error("Web Push to parent failed:", err));
                    }).catch(e => console.error("Failed to load pushNotification helper:", e));
                }

                queueAuditLog({
                    action: "MANUAL_STATUS_OVERRIDE_IN",
                    entityType: "student",
                    entityId: id.toString(),
                    entityName: student.name,
                    details: { status: "in", reason: reason || "Returned to Campus" },
                    performedBy: operator || userType
                });
            }
            processedCount++;
        }

        return NextResponse.json({
            success: true,
            message: `Successfully updated status for ${processedCount} students.`,
            count: processedCount,
            eventTimestamp: now.toISOString(),
            istTime,
            ...(lastNewStatus === "out" ? {
                checkOutTime: now.toISOString(),
                checkOutISTTime: istTime,
            } : lastNewStatus === "in" ? {
                checkInTime: now.toISOString(),
                checkInISTTime: istTime,
            } : {}),
            ...(lastNewStatus ? { newStatus: lastNewStatus } : {}),
            ...(lastStudentName ? { studentName: lastStudentName } : {}),
            ...(lastOutingType ? { outingType: lastOutingType } : {}),
            ...(lastCreatedPermission ? { permission: lastCreatedPermission } : {})
        });
    } catch (error: any) {
        console.error("❌ Bulk toggle error:", error);
        return NextResponse.json(
            { error: error.message || "Bulk operation failed" },
            { status: 500 }
        );
    }
}
