export const dynamic = "force-dynamic";

import { NextRequest, NextResponse } from "next/server";
import { db, supabase } from "@/lib/dbAdapter";
import { validators } from "@/lib/validation";
import { broadcastGateEvent } from "@/lib/eventEmitter";
import { assertTenantActive, getCurrentTenantId, getTenantFromRequest } from "@/lib/tenant";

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

/**
 * POST /api/getpass/scan
 */
export async function POST(request: NextRequest) {
    try {
        // 🔒 Subscription Guard: Prevent gate scans if subscription has ended
        const subCheck = await assertTenantActive();
        if (!subCheck.allowed) {
            return subCheck.response;
        }

        const body = await request.json();
        const { qrData, firebaseUID, email, phoneNumber, registrationId, deviceId } = body;

        const effectiveIdentifier = firebaseUID || email || phoneNumber || registrationId;

        // Validate required fields
        if (!qrData || !effectiveIdentifier) {
            return NextResponse.json(
                { error: "Missing required fields: qrData or student identifier (firebaseUID/email/phone)" },
                { status: 400 }
            );
        }

        // Parse QR data
        let parsedQR: any;
        try {
            parsedQR = JSON.parse(qrData);
        } catch {
            return NextResponse.json(
                { error: "Invalid QR code data" },
                { status: 400 }
            );
        }

        // Verify it's a GETPASS QR code
        if (parsedQR.app !== "hosteleaze-getpass") {
            return NextResponse.json(
                { error: "This is not a valid GATEPASS QR code" },
                { status: 400 }
            );
        }

        const token = parsedQR.t;
        const gateName = parsedQR.g || "Main Gate";
        const qrTenantSlug = typeof parsedQR.tn === "string" ? parsedQR.tn.toLowerCase().trim() : null;
        const currentTenant = await getTenantFromRequest().catch(() => null);
        if (qrTenantSlug && qrTenantSlug !== "default" && currentTenant?.slug && qrTenantSlug !== String(currentTenant.slug).toLowerCase()) {
            return NextResponse.json(
                { error: "Access denied: This GatePass QR belongs to another campus." },
                { status: 403 }
            );
        }

        // Verification logic for Digital Signature & Live Expiry
        try {
            const [timestampStr, signature] = token.split('.');
            const timestamp = parseInt(timestampStr);
            const secret = process.env.GATEPASS_SECRET || "hosteleaze_secure_gate_key_2026";

            // Re-create the signature (supports tenant-bound QR and legacy gate-only QR during rolling refresh)
            const crypto = await import('crypto');
            const dataToVerify = qrTenantSlug
                ? `${qrTenantSlug}:${gateName}:${timestamp}`
                : `${gateName}:${timestamp}`;
            const expectedSignature = crypto.createHmac('sha256', secret).update(dataToVerify).digest('hex');

            // 1. Check if signature is valid
            if (signature !== expectedSignature) {
                throw new Error("Invalid signature");
            }

            // 2. Strict Live Token Validation (Dynamic rotation interval + 10s network buffer)
            const nowMs = Date.now();
            const rotationSeconds = typeof parsedQR.s === 'number' && parsedQR.s > 0 ? parsedQR.s : 15;
            const MAX_LIVE_SCAN_AGE_MS = (rotationSeconds + 10) * 1000;

            if (nowMs - timestamp > MAX_LIVE_SCAN_AGE_MS) {
                return NextResponse.json(
                    { error: "QR code has expired. Please scan the live QR code displayed at the gate.", expired: true },
                    { status: 410 }
                );
            }
        } catch (err) {
            return NextResponse.json(
                { error: "This is an invalid or tempered QR code." },
                { status: 400 }
            );
        }


        // Find the student with fast parallel lookup (Priority: Reg ID / Email / ID / Phone / Firebase UID)
        const candidateStrings = Array.from(new Set(
            [registrationId, email, firebaseUID, phoneNumber]
                .map((v) => (typeof v === "string" ? v.trim() : ""))
                .filter(Boolean)
        ));

        let student: any = null;
        for (const s of candidateStrings) {
            if (student) break;
            const { canonical, digitsOnly, last10 } = validators.normalizePhoneNumber(s);
            const directHits = await Promise.all([
                db.students.findOne({ registrationId: s, email: s, _id: s, phoneNumber: s, firebaseUID: s }),
                ...(canonical && canonical !== s ? [db.students.findOne({ phoneNumber: canonical })] : []),
                ...(last10 && last10.length === 10 && last10 !== s && last10 !== canonical ? [db.students.findOne({ phoneNumber: last10 })] : []),
                ...(digitsOnly && digitsOnly !== s && digitsOnly !== canonical && digitsOnly !== last10 ? [db.students.findOne({ phoneNumber: digitsOnly })] : [])
            ]);
            student = directHits.find(Boolean) || null;

            if (!student) {
                try {
                    const searchResults = await db.students.list({ gatepassSearch: s }, { limit: 5, light: true });
                    if (searchResults && searchResults.length > 0) {
                        student = searchResults[0];
                    }
                } catch (searchErr) {
                    console.warn("⚠️ gatepassSearch fallback error:", searchErr);
                }
            }
        }

        if (!student) {
            return NextResponse.json(
                { error: "Student not found. Please register first." },
                { status: 404 }
            );
        }

        const expectedTenantId = await getCurrentTenantId();
        if (expectedTenantId && student.tenantId && String(student.tenantId) !== expectedTenantId) {
            return NextResponse.json(
                { error: "Access denied: Student record does not belong to this campus." },
                { status: 403 }
            );
        }

        // 🔗 AUTO-LINK & UPGRADE REAL FIREBASE UID:
        // If student record has a temporary placeholder UID (or different UID) and incoming firebaseUID is provided,
        // permanently upgrade & link the incoming real official UID to the database!
        if (student && typeof firebaseUID === 'string' && firebaseUID.trim()) {
            const cleanUID = firebaseUID.trim();
            if (cleanUID && student.firebaseUID !== cleanUID) {
                console.log(`🔗 [AUTO_UPGRADE_SCAN_UID] Upgrading student ${student.name} (${student.email || student.phoneNumber}) from "${student.firebaseUID}" to official UID "${cleanUID}"`);
                try {
                    await db.students.update(student._id ? student._id.toString() : student.id, { firebaseUID: cleanUID });
                    student.firebaseUID = cleanUID;
                } catch (linkErr) {
                    console.warn("⚠️ Auto-upgrade scan firebaseUID failed (non-critical):", linkErr);
                }
            }
        }

        // ============================================================
        // 🔒 BIOMETRIC FACE RETAKE ENFORCEMENT
        // ============================================================
        const scanDyn = (student as any).dynamicFields || {};
        const isRetakeFlagged = Boolean(
            scanDyn.requiresFaceRecapture ||
            scanDyn.dynamicFields?.requiresFaceRecapture ||
            (student as any).requiresFaceRecapture
        );

        if (isRetakeFlagged) {
            console.warn(`🚫 [FACE_RETAKE_BLOCKED] GatePass scan blocked for ${student.name} (${student.registrationId || student.email}). Face retake is required.`);
            return NextResponse.json(
                {
                    success: false,
                    error: "⛔ GatePass Blocked: You must complete your live profile photo retake on your Hosteleaze dashboard before leaving campus.",
                    code: "FACE_RETAKE_REQUIRED",
                    requiresFaceRecapture: true,
                    studentName: student.name
                },
                { status: 403 }
            );
        }

        // ============================================================
        // 🔒 DEVICE BINDING ENFORCEMENT (Deactivated for Browser/PWA)
        // ============================================================
        // Deactivated for browser/PWA to eliminate false-alarm blocks when
        // students clear cache, change browsers, or scan via external apps.
        // True hardware binding will be reintroduced in native Android .apk.
        if (deviceId?.trim()) {
            console.log(`📱 [DEVICE_INFO] GatePass scan with device ID for ${student.name}: ${deviceId.slice(0, 8)}...`);
        }
        // ============================================================

        const now = new Date();
        const { istTime, istDate } = getISTStrings(now);

        // Check student's current campus status
        const currentStatus = student.studentStatus || "in";

        // ============================================================
        // ⚡ SPEED OPTIMIZATION: Query all DB dependencies in parallel (skipping unused counts)!
        // ============================================================
        let activity: any[] = [];
        let openPasses: any[] = [];
        let activePermissions: any[] = [];

        const studentDbId = (student._id || student.id).toString();

        try {
            const [activityRes, openPassesRes, permissionsRes] = await Promise.all([
                db.gatePasses.list({ studentId: studentDbId }, { limit: 1, sortField: 'checkOutTime', sortOrder: 'desc', skipCount: true }),
                db.gatePasses.list({ studentId: studentDbId, status: "out" }, { skipCount: true }),
                db.permissions.list({ studentId: studentDbId }, { skipCount: true })
            ]);

            activity = activityRes?.records || [];
            openPasses = openPassesRes?.records || [];
            activePermissions = permissionsRes?.records || [];

            // ⚡ FALLBACK: If open passes were not found by studentId, check by registrationId
            if (openPasses.length === 0 && student.registrationId) {
                try {
                    const fallbackOpen = await db.gatePasses.list({ registrationId: student.registrationId, status: "out" }, { skipCount: true });
                    if (fallbackOpen?.records?.length > 0) {
                        openPasses = fallbackOpen.records;
                    }
                } catch (e) {}
            }

            if (activity.length === 0 && student.registrationId) {
                try {
                    const fallbackAct = await db.gatePasses.list({ registrationId: student.registrationId }, { limit: 1, sortField: 'checkOutTime', sortOrder: 'desc', skipCount: true });
                    if (fallbackAct?.records?.length > 0) {
                        activity = fallbackAct.records;
                    }
                } catch (e) {}
            }
        } catch (dbErr) {
            console.error("⚠️ Failed to load scan database dependencies in parallel:", dbErr);
        }

        // 🔥 DOUBLE SCAN GUARD: Prevent duplicate entries from double-tapping or network lag
        // We block any scan action (Outing or Return) if the student did something within the last 8 seconds
        try {
            if (activity && activity.length > 0 && activity[0]) {
                const last = activity[0] as any;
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

                // Check for token reuse - prevents same QR code image being scanned twice instantly
                const isTokenReuse = last.qrTokenUsedOut === token || last.qrTokenUsedIn === token;

                // ⚡ QR SCAN COOLDOWN GUARD: Enforce configurable minimum minutes between consecutive scans
                let cooldownMinutes = 5;
                let allowEmergencyExit = true;
                try {
                    const settings = await db.settings.get();
                    if (settings?.qrScanCooldownMinutes !== undefined) {
                        cooldownMinutes = Number(settings.qrScanCooldownMinutes);
                    }
                    if (settings?.allowEmergencyExitWithoutCooldown !== undefined) {
                        allowEmergencyExit = Boolean(settings.allowEmergencyExitWithoutCooldown);
                    }
                } catch (sErr) {}

                // ⚡ DIRECTION-AWARE EMERGENCY OUTING:
                // If student is currently IN campus and wants to go OUT, and allowEmergencyExit is enabled:
                // Allow immediate exit without waiting for cooldown (requiring only 3s camera debounce buffer)
                const isExitAction = currentStatus === "in";
                const shouldBypassCooldown = isExitAction && allowEmergencyExit && !isTokenReuse && timeDiff >= 3000;

                const cooldownMs = Math.max(15000, cooldownMinutes * 60 * 1000);

                if (!shouldBypassCooldown && (isTokenReuse || (timeDiff < cooldownMs))) {
                    const elapsedSecs = Math.floor(timeDiff / 1000);
                    const remainingSecs = Math.max(1, Math.ceil((cooldownMs - timeDiff) / 1000));
                    const remainingMins = Math.ceil(remainingSecs / 60);
                    const isSeconds = remainingSecs < 60;
                    const remainingText = isSeconds ? `${remainingSecs} second(s)` : `${remainingMins} minute(s)`;
                    
                    console.log(`🚫 [SCAN_GUARD]: Blocked scan for ${student.name}. Reason: ${isTokenReuse ? 'Token Reused' : `Cooldown Active (${elapsedSecs}s < ${cooldownMs/1000}s)`}`);
                    
                    return NextResponse.json({
                        success: false, 
                        action: "cooldown_blocked",
                        error: isTokenReuse 
                            ? "This QR pass token was already scanned." 
                            : `Anti-Spoof Cooldown: You scanned ${Math.floor(elapsedSecs/60) > 0 ? `${Math.floor(elapsedSecs/60)}m ago` : `${elapsedSecs}s ago`}. Please wait ${remainingText} before scanning again.`,
                        message: `Anti-Spoof Cooldown: Please wait ${remainingText} before scanning again.`,
                        newStatus: currentStatus,
                        studentName: student.name,
                        hostelName: student.hostelName,
                        isDuplicate: true
                    }, { status: 400 });
                }
            }
        } catch (guardError) {
            console.warn("⚠️ Scan guard check failed (skipping):", guardError);
            // We continue anyway if the check fails to avoid blocking legitimate users
        }

        if (currentStatus === "in") {
            // STUDENT IS GOING OUT (CHECK-OUT)
            // ⚡ FIX: Find ALL open passes and close them before starting a new one
            if (openPasses && openPasses.length > 0) {
                console.log(`[SCAN_OUT] Found ${openPasses.length} stale passes for ${student.name}. Resolving...`);
                for (const oldPass of openPasses) {
                    if (!oldPass) continue;
                    const oldPassId = oldPass._id || oldPass.id;
                    const diffMs = now.getTime() - new Date(oldPass.checkOutTime).getTime();
                    await db.gatePasses.update(oldPassId, {
                        checkInTime: now,
                        checkInISTTime: istTime,
                        checkInISTDate: istDate,
                        status: "auto-resolved", // Use auto-resolved to keep history clean
                        durationMinutes: Math.round(diffMs / 60000),
                        qrTokenUsedIn: "SYSTEM_AUTO_CLOSE_ON_NEW_OUTING"
                    });
                }
            }

            // ⚡ CHECK FOR PERMISSIONS: Is this an approved "Leave" or just a regular Outing?
            // Find if any permission covers "NOW" and is approved (by dean, warden OR fully allowed)
            const activeLeave = activePermissions?.find((p: any) => {
                const isFullyAllowed = p.status === "allowed" || p.status === "approved";
                const isDeanAllowed = p.deanStatus === "allowed" || p.deanStatus === "approved";
                const isWardenAllowed = p.wardenStatus === "allowed" || p.wardenStatus === "approved";

                if (!isFullyAllowed && !isDeanAllowed && !isWardenAllowed) return false;

                // Skip cancelled or rejected permissions
                if (p.status === "cancelled" || p.status === "rejected") return false;

                const start = new Date(p.fromDateTime).getTime();
                const end = new Date(p.toDateTime).getTime();
                const currentTime = now.getTime();
                // Strict exact-time leave activation: A leave can ONLY be activated on or after its exact approved start date and time
                const isWithinLeaveWindow = currentTime >= start && currentTime <= end;
                if (!isWithinLeaveWindow) return false;

                // Check for all leave request types (leave, home-leave, home, home_leave)
                const rType = String(p.requestType || '').trim().toLowerCase();
                const isLeaveType = rType === "leave" || rType === "home-leave" || rType === "home" || rType === "home_leave" || rType.includes("leave");
                if (!isLeaveType) return false;

                // Only skip if another CURRENTLY OPEN pass is already using this permission
                const permId = (p._id || p.id)?.toString();
                const isAlreadyOpen = openPasses?.some((op: any) => (op.permissionId || op.permission_id)?.toString() === permId);
                if (isAlreadyOpen) return false;

                return true;
            });

            // Create new gate pass (check-out)
            const isShortLeave = Boolean(activeLeave && String(activeLeave.requestType || '').toLowerCase().includes('short'));
            const passType = isShortLeave ? "SHORT-LEAVE" : (activeLeave ? "HOME-LEAVE" : "GATE-PASS");

            const fallbackTenantId = student.tenantId || (student as any).tenant_id || (await getCurrentTenantId());
            const gatePass = await db.gatePasses.create({
                studentId: (student._id || student.id).toString(),
                tenantId: fallbackTenantId || undefined,
                firebaseUID: student.firebaseUID || (student as any).firebase_uid || (student as any).firebaseUid || "",
                studentName: student.name,
                hostelName: student.hostelName,
                roomNumber: student.roomNumber,
                registrationId: student.registrationId,
                phoneNumber: student.phoneNumber,
                checkOutTime: now,
                checkOutISTTime: istTime,
                checkOutISTDate: istDate,
                fromDateTime: activeLeave?.fromDateTime ? new Date(activeLeave.fromDateTime) : now,
                toDateTime: activeLeave?.toDateTime ? new Date(activeLeave.toDateTime) : undefined,
                expectedReturnDate: activeLeave?.toDateTime ? new Date(activeLeave.toDateTime) : undefined,
                reason: activeLeave?.reason || (isShortLeave ? "Short Leave" : (activeLeave ? "Home Leave" : "Gate Pass (Outing)")),
                status: "out",
                type: passType,
                permissionId: activeLeave?._id || activeLeave?.id || null,
                gateName: gateName,
                qrTokenUsedOut: token,
            });

            // Update student status to "out" and update dynamicFields with genuine leave reason & dates
            const studentDbId = (student._id || student.id || student.firebaseUID).toString();
            try {
                const updatedDynamicFields = {
                    ...((student as any).dynamicFields || {}),
                    outingType: isShortLeave ? "short_leave" : (activeLeave ? "leave" : "outing"),
                    leaveFrom: activeLeave?.fromDateTime ? new Date(activeLeave.fromDateTime).toISOString() : null,
                    leaveTo: activeLeave?.toDateTime ? new Date(activeLeave.toDateTime).toISOString() : null,
                    leaveReason: activeLeave?.reason || null,
                };
                await db.students.update(studentDbId, { 
                    studentStatus: "out",
                    dynamicFields: updatedDynamicFields
                });
            } catch (statusErr) {
                console.warn("⚠️ Student status update to 'out' failed (non-critical):", statusErr);
            }

            // ⚡ REAL-TIME BROADCAST: Notify all connected Warden/Dean dashboards immediately
            broadcastGateEvent({
                tenantId: (student as any).tenantId || currentTenant?._id?.toString(),
                studentId: (student._id || student.id).toString(),
                studentStatus: "out",
                outingType: isShortLeave ? "short_leave" : (activeLeave ? "leave" : "outing"),
                action: "checkout",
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
                checkOutTime: new Date().toISOString()
            });

            // Send Web Push Notification to Parent (Fire & Forget)
            const parentPhone = student.fatherNumber || student.motherNumber || student.localGuardianPhoneNumber;
            if (parentPhone) {
                import("@/lib/pushNotification").then(({ sendPushNotification }) => {
                    const parentUserId = student.fatherNumber || (student._id.toString() + "_parent");
                    const studentPhoto = (student as any)?.profilePicture || (student as any)?.photoUrl || (student as any)?.photo || (student as any)?.image;
                    sendPushNotification(parentUserId, "parent", "parentScanInOut", {
                        title: "Gate Out-Pass Alert",
                        body: `Your ward ${student.name} has checked OUT from campus at ${istTime} via ${gateName}.`,
                        url: "/",
                        icon: studentPhoto || "/icons/icon-192x192.png",
                        image: studentPhoto || undefined
                    }).catch(err => console.error("Web Push to parent failed:", err));
                }).catch(e => console.error("Failed to load pushNotification helper:", e));
            }

            return NextResponse.json({
                success: true,
                action: "checkout",
                message: `${student.name}, you are now checked OUT from campus.`,
                gatePass: gatePass ? {
                    id: gatePass._id || gatePass.id,
                    checkOutTime: (gatePass as any).checkOutISTTime || (gatePass as any).checkOutIstTime,
                    checkOutDate: (gatePass as any).checkOutISTDate || (gatePass as any).checkOutIstDate,
                    gateName: gatePass.gateName,
                } : null,
                studentName: student.name,
                hostelName: student.hostelName,
                roomNumber: student.roomNumber,
                registrationId: student.registrationId,
                newStatus: "out",
            });
        } else {
            // STUDENT IS COMING BACK (CHECK-IN)
            // ⚡ REUSE: openPasses is already fetched in parallel at the top!

            if (!openPasses || openPasses.length === 0) {
                // No open pass found but status is "out" - fix status
                const studentDbId = (student._id || student.id || student.firebaseUID).toString();
                try {
                    let updatedDynamicFields = typeof student.dynamicFields === 'string'
                        ? JSON.parse(student.dynamicFields || '{}')
                        : { ...(student.dynamicFields || {}) };
                    delete updatedDynamicFields.leaveTo;
                    delete updatedDynamicFields.leaveFrom;
                    delete updatedDynamicFields.leaveReason;

                    await db.students.update(studentDbId, { 
                        studentStatus: "in",
                        dynamicFields: updatedDynamicFields
                    });
                } catch (statusErr) {
                    console.warn("⚠️ Student status update to 'in' failed (non-critical):", statusErr);
                }

                // ⚡ REAL-TIME BROADCAST: Notify all connected Warden/Dean dashboards immediately
                broadcastGateEvent({
                    tenantId: (student as any).tenantId || currentTenant?._id?.toString(),
                    studentId: (student._id || student.id).toString(),
                    studentStatus: "in",
                    action: "checkin",
                    studentName: student.name,
                    hostelName: student.hostelName,
                    roomNumber: student.roomNumber,
                    registrationId: student.registrationId || (student as any).erpId || "",
                    phoneNumber: student.phoneNumber || "",
                    profilePicture: student.profilePicture || (student as any).photo || "",
                    year: student.year,
                    semester: student.semester,
                    istTime: istTime,
                    checkInISTTime: istTime,
                    checkInTime: new Date().toISOString()
                });

                return NextResponse.json({
                    success: true,
                    action: "checkin",
                    message: `${student.name}, you are now checked IN to campus.`,
                    studentName: student.name,
                    hostelName: student.hostelName,
                    roomNumber: student.roomNumber,
                    newStatus: "in",
                    durationMinutes: 0,
                });
            }

            // Close ALL open gate passes found
            let totalDuration = 0;
            let lastUpdatedPass: any = null;
            let mainPassCheckOutTime: string | undefined;
            let mainPassCheckOutISTTime: string | undefined;
            let mainPassDurationMinutes: number | undefined;

            for (let i = 0; i < openPasses.length; i++) {
                const pass = openPasses[i];
                if (!pass) continue;
                const passId = pass._id || pass.id;
                const diffMs = Math.max(0, now.getTime() - new Date(pass.checkOutTime).getTime());
                const durationMinutes = Math.round(diffMs / 60000);
                totalDuration = durationMinutes; // Use the most relevant duration

                // ⚡ FIX: Only mark the FIRST (most recent) record as "in"
                // Subsequent ones are marked as "auto-resolved" to hide them from the dashboard
                const isMainRecord = i === 0;

                const updated = await db.gatePasses.update(passId, {
                    checkInTime: now,
                    checkInISTTime: istTime,
                    checkInISTDate: istDate,
                    status: isMainRecord ? "in" : "auto-resolved", // Only one "in" record
                    qrTokenUsedIn: token,
                    inGateName: gateName || "Main Gate",
                    durationMinutes
                });

                if (isMainRecord) {
                    lastUpdatedPass = updated;
                    mainPassDurationMinutes = durationMinutes;
                    const rawOut = pass.checkOutTime;
                    if (rawOut) {
                        const outDate = new Date(rawOut);
                        if (!isNaN(outDate.getTime())) mainPassCheckOutTime = outDate.toISOString();
                    }
                    mainPassCheckOutISTTime = (pass as any).checkOutISTTime || (pass as any).checkOutIstTime || undefined;
                }

                if (pass.permissionId) {
                    try {
                        const passType = String(pass.type || '').toLowerCase();
                        if (passType.includes('leave') || passType === 'hleave') {
                            const passEnd = pass.toDateTime || pass.expectedReturnDate;
                            const passEndMs = passEnd ? new Date(passEnd).getTime() : 0;
                            // Only complete the leave permission if student returns after or at the scheduled leave end date
                            if (passEndMs > 0 && now.getTime() >= passEndMs) {
                                await db.permissions.update(pass.permissionId.toString(), { status: "completed" });
                            }
                        }
                    } catch (pErr) {
                        console.warn("Failed to complete linked permission on scan checkin:", pErr);
                    }
                }
            }

            // Update student status to "in"
            try {
                let updatedDynamicFields = typeof student.dynamicFields === 'string'
                    ? JSON.parse(student.dynamicFields || '{}')
                    : { ...(student.dynamicFields || {}) };

                const leaveEndVal = updatedDynamicFields.leaveTo;
                const leaveEndMs = leaveEndVal ? new Date(leaveEndVal).getTime() : 0;
                // Only clear leave details if the approved leave has ended (past toDateTime)
                if (leaveEndMs === 0 || now.getTime() >= leaveEndMs) {
                    delete updatedDynamicFields.leaveTo;
                    delete updatedDynamicFields.leaveFrom;
                    delete updatedDynamicFields.leaveReason;
                    updatedDynamicFields.outingType = "outing";
                }

                await db.students.update(studentDbId, { 
                    studentStatus: "in",
                    dynamicFields: updatedDynamicFields
                });
            } catch (statusErr) {
                console.warn("⚠️ Student status update to 'in' failed (non-critical):", statusErr);
            }

            // ⚡ REAL-TIME BROADCAST: Notify all connected Warden/Dean dashboards immediately
            broadcastGateEvent({
                tenantId: (student as any).tenantId || currentTenant?._id?.toString(),
                studentId: (student._id || student.id).toString(),
                studentStatus: "in",
                action: "checkin",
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

            // Send Web Push Notification to Parent (Fire & Forget)
            const parentPhone = student.fatherNumber || student.motherNumber || student.localGuardianPhoneNumber;
            if (parentPhone && lastUpdatedPass) {
                import("@/lib/pushNotification").then(({ sendPushNotification }) => {
                    const parentUserId = student.fatherNumber || (student._id.toString() + "_parent");
                    const studentPhoto = (student as any)?.profilePicture || (student as any)?.photoUrl || (student as any)?.photo || (student as any)?.image;
                    sendPushNotification(parentUserId, "parent", "parentScanInOut", {
                        title: "Gate Check-In Alert",
                        body: `Your ward ${student.name} has checked IN to campus at ${istTime} via ${lastUpdatedPass?.gateName || "Main Gate"}.`,
                        url: "/",
                        icon: studentPhoto || "/icons/icon-192x192.png",
                        image: studentPhoto || undefined
                    }).catch(err => console.error("Web Push to parent failed:", err));
                }).catch(e => console.error("Failed to load pushNotification helper:", e));
            }

            // Mark the used leave permission as "completed" ONLY if student returned after the scheduled leave end date
            const usedPermissionId = (openPasses[0] as any)?.permissionId || (openPasses[0] as any)?.permission_id;
            const openPassType = String((openPasses[0] as any)?.type || '').toLowerCase();
            const openPassEnd = (openPasses[0] as any)?.toDateTime || (openPasses[0] as any)?.expectedReturnDate;
            const openPassEndMs = openPassEnd ? new Date(openPassEnd).getTime() : 0;
            if (usedPermissionId && (openPassType.includes('leave') || openPassType === 'hleave') && openPassEndMs > 0 && now.getTime() >= openPassEndMs) {
                try {
                    await db.permissions.update(usedPermissionId, { status: "completed" });
                    console.log(`✅ Permission ${usedPermissionId} marked as completed after student checked in after leave end date.`);
                } catch (permErr) {
                    console.warn("⚠️ Could not mark permission as completed (non-critical):", permErr);
                }
            }

            // Format duration for display (using last/most relevant)
            const hours = Math.floor(totalDuration / 60);
            const mins = totalDuration % 60;
            const durationText = hours > 0
                ? `${hours}h ${mins}m`
                : `${mins} minutes`;

            return NextResponse.json({
                success: true,
                action: "checkin",
                message: `Welcome back, ${student.name}! You were out for ${durationText}.`,
                gatePass: lastUpdatedPass ? {
                    id: lastUpdatedPass._id,
                    checkOutTime: lastUpdatedPass.checkOutISTTime,
                    checkOutDate: lastUpdatedPass.checkOutISTDate,
                    checkInTime: lastUpdatedPass.checkInISTTime,
                    checkInDate: lastUpdatedPass.checkInISTDate,
                    durationMinutes: totalDuration,
                    gateName: lastUpdatedPass.gateName,
                } : null,
                studentName: student.name,
                hostelName: student.hostelName,
                roomNumber: student.roomNumber,
                newStatus: "in",
                durationMinutes: totalDuration,
                durationText,
            });
        }
    } catch (error: any) {
        console.error("❌ Error processing gate pass scan:", error);
        return NextResponse.json(
            { error: error.message || "Failed to process scan" },
            { status: 500 }
        );
    }
}

