export const dynamic = "force-dynamic";

import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/dbAdapter";
import { checkRateLimit } from "@/lib/requestLimiter";
import { formatDateTimeDDMMYYYY } from "@/lib/dateFormat";
import { assertTenantActive } from "@/lib/tenant";

// Haversine formula to calculate distance between two coordinates
function calculateDistance(
    lat1: number,
    lon1: number,
    lat2: number,
    lon2: number
): number {
    const R = 6371e3; // Earth's radius in meters
    const φ1 = (lat1 * Math.PI) / 180;
    const φ2 = (lat2 * Math.PI) / 180;
    const Δφ = ((lat2 - lat1) * Math.PI) / 180;
    const Δλ = ((lon2 - lon1) * Math.PI) / 180;

    const a =
        Math.sin(Δφ / 2) * Math.sin(Δφ / 2) +
        Math.cos(φ1) * Math.cos(φ2) * Math.sin(Δλ / 2) * Math.sin(Δλ / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

    return R * c; // Distance in meters
}

export async function POST(request: NextRequest) {
    try {
        const body = await request.json();
        const {
            studentId,
            registrationId,
            email,
            lat,
            lng,
            accuracy,
            deviceId,
            wifiBSSID,
            verificationMethod,
            faceMatchPercentage,
            faceMatchStatus,
            flaggedPhotoUrl,
            image,
            clientDescriptor,
            box,
            faceFivePoints,
            faceFivePointsDims
        } = body;

        console.log('📥 Attendance Request Received:', {
            studentId,
            registrationId,
            email,
            hasWiFi: !!wifiBSSID,
            hasGPS: !!(lat !== undefined && lng !== undefined),
            faceMatch: faceMatchPercentage ? `${faceMatchPercentage}%` : 'N/A',
            deviceId
        });

        // Basic required fields - never strictly depend on firebaseUID or internal ID alone
        if (!studentId && !registrationId && !email) {
            return NextResponse.json(
                { error: "Student identification (Registration ID or Email) is missing. Please log in again." },
                { status: 400 }
            );
        }

        // 🔥 RATE LIMIT CHECK: Prevent connection exhaustion during peak times
        const rateLimitKey = registrationId || email || studentId;
        const { allowed, retryAfter } = checkRateLimit(rateLimitKey);
        if (!allowed) {
            return NextResponse.json(
                {
                    error: "Too many requests. Please try again in a moment.",
                    retryAfter: Math.ceil(retryAfter / 1000), // Convert to seconds
                    waitSeconds: Math.ceil(retryAfter / 1000)
                },
                { status: 429, headers: { 'Retry-After': Math.ceil(retryAfter / 1000).toString() } }
            );
        }

        // WiFi or GPS coordinates required (at least one)
        const hasWiFi = wifiBSSID && wifiBSSID.trim().length > 0;
        const hasGPS = lat !== undefined && lng !== undefined;

        if (!hasWiFi && !hasGPS) {
            return NextResponse.json(
                { error: "Missing required fields. Provide either WiFi BSSID or GPS coordinates." },
                { status: 400 }
            );
        }

        const candidateStudentId = (studentId && typeof studentId === "string" && studentId.trim()) ? studentId.trim() : null;

        // Today's date in IST
        const today = new Date().toLocaleDateString("en-IN", {
            timeZone: "Asia/Kolkata",
            year: "numeric",
            month: "2-digit",
            day: "2-digit",
        }).split('/').reverse().join('-'); // YYYY-MM-DD

        // Helper to resolve student matching registrationId, email, or studentId
        const lookupStudent = async () => {
            let s: any = null;
            if (registrationId && typeof registrationId === "string" && registrationId.trim()) {
                const regClean = registrationId.trim().toUpperCase();
                s = await db.students.findOne({ registrationId: regClean });
                if (!s) {
                    s = await db.students.findOne({ registrationId: registrationId.trim() });
                }
            }
            if (!s && email && typeof email === "string" && email.trim()) {
                const emailClean = email.trim().toLowerCase();
                s = await db.students.findOne({ email: emailClean });
                if (!s) {
                    s = await db.students.findOne({ email: email.trim() });
                }
            }
            if (!s && candidateStudentId) {
                s = await db.students.getById(candidateStudentId);
                if (!s) {
                    s = await db.students.findOne({ registrationId: candidateStudentId.toUpperCase() }) ||
                        await db.students.findOne({ email: candidateStudentId.toLowerCase() });
                }
            }
            return s;
        };

        // ⚡ 5 SEQUENTIAL QUERIES PARALLELIZED: Run Tenant, Student, GatePass, Today's Attendance & Settings simultaneously!
        // Note: db.settings.get() already provides a tenant-isolated 5s in-memory cache.
        const [subCheck, student, initialGatePass, initialTodayAttendance, fetchedSettings] = await Promise.all([
            assertTenantActive(),
            lookupStudent(),
            candidateStudentId ? db.gatePasses.findOne({ studentId: candidateStudentId, status: "out" }) : Promise.resolve(null),
            candidateStudentId ? db.attendance.checkToday(candidateStudentId, today) : Promise.resolve(null),
            db.settings.get()
        ]);

        // 🔒 Subscription Guard: Prevent recording attendance if subscription has ended
        if (!subCheck.allowed) {
            return subCheck.response;
        }

        if (!student) {
            return NextResponse.json({ error: `Student not found for Registration ID: "${registrationId || 'N/A'}" or Email: "${email || 'N/A'}"` }, { status: 404 });
        }

        let adminSettings = fetchedSettings;

        const actualStudentId = (student._id || student.id || studentId).toString();
        const isTester = false;

        let openGatePass = initialGatePass;
        let existingAttendance = initialTodayAttendance;

        // If candidateStudentId wasn't provided or differed from resolved student's actual ID, fetch in parallel
        if (!candidateStudentId || actualStudentId !== candidateStudentId) {
            [openGatePass, existingAttendance] = await Promise.all([
                db.gatePasses.findOne({ studentId: actualStudentId, status: "out" }),
                db.attendance.checkToday(actualStudentId, today)
            ]);
        }

        // 🔒 FIELD ENFORCEMENT CHECK: Ensure student has a valid College ERP ID (Bypassed for Admins & Guests)
        const isGuestOrAdmin = Boolean(
            student.registrationId?.toUpperCase().startsWith("GUEST") ||
            student.role === "admin" ||
            (student as any).isAdmin ||
            isTester
        );

        if (!isGuestOrAdmin) {
            const studentErp = student.erpInformation || student.erpId || (student as any).dynamicFields?.erpId || (student as any).dynamicFields?.erpInformation || "";
            const { validateErpId } = await import("@/lib/erpValidation");
            const erpCheck = validateErpId(studentErp, student.collegeName || student.college);
            if (!erpCheck.isValid) {
                return NextResponse.json(
                    { error: `Action Blocked: You must complete your College ERP ID on your Hosteleaze dashboard before marking attendance. (${erpCheck.error})` },
                    { status: 403 }
                );
            }
        }

        // 🔥 SECURITY RESTRICTION: Mandatory Check-In First
        // If a student is marked as "out" in the gate system, they must scan the entry QR code 
        // to come "inside" before the daily attendance can be marked.
        const isActuallyOut = student.studentStatus === 'out' || !!openGatePass;

        if (!isTester && isActuallyOut) {
            return NextResponse.json(
                {
                    error: "Access Denied: You are currently marked as OUT in the gate pass system. Please scan the entry QR code at the main gate to check-in first before marking daily attendance.",
                    isActuallyOut: true,
                    hasOpenPass: !!openGatePass,
                    studentStatus: student.studentStatus
                },
                { status: 403 }
            );
        }

        // Check for existing attendance in database
        if (existingAttendance) {
            if (isTester) {
                // Delete existing attendance for tester to allow re-marking multiple times
                await db.attendance.delete(existingAttendance._id);
            } else {
                return NextResponse.json(
                    { error: "Attendance already marked for today", alreadyMarked: true },
                    { status: 400 }
                );
            }
        }

        // ⚡ SINGLE ATOMIC CALL: IN-PROCESS BIOMETRIC & ANTI-SPOOF VERIFICATION (MiniFASNetV2 ONNX Runtime)
        let finalFaceMatchPercentage = typeof faceMatchPercentage === 'number' ? faceMatchPercentage : 0;
        let finalFaceMatchStatus = faceMatchStatus || 'auto-approved';

        if (image) {
            const storedDescriptor = student.faceDescriptor || student.face_descriptor;
            const storedDescriptor512 = student.faceDescriptor512 || student.face_descriptor_512;
            const has512 = Array.isArray(storedDescriptor512) && storedDescriptor512.length === 512;
            const has128 = Array.isArray(storedDescriptor) && storedDescriptor.length > 0;

            if (!has128 && !has512) {
                return NextResponse.json({
                    error: `Student face descriptor not registered for ${student.name || student.registrationId}. Please update your photo in profile first.`
                }, { status: 400 });
            }

            // 1. Always run native in-process MiniFASNetV2 anti-spoofing first
            const { verifyFaceAndLivenessServer } = await import("@/lib/serverAntiSpoof");
            const verification = await verifyFaceAndLivenessServer({
                liveImage: image,
                referenceDescriptor: has128 ? storedDescriptor : undefined,
                clientDescriptor,
                box
            });

            // 🛑 PRESENTATION ATTACK DETECTED (Screen, Photo-of-Photo, Glass Glare, Replay)
            if (verification.isSpoof) {
                console.warn(`🛑 [Attendance Blocked] Spoof attack rejected for ${student.registrationId || student.email || student.name}: ${verification.reason}`);
                return NextResponse.json({
                    error: verification.reason || "Mobile Screen Display / Photo Spoof Detected! Please present your real face.",
                    isSpoof: true,
                    score: 0,
                    livenessScore: verification.livenessScore
                }, { status: 422 });
            }

            // 2. Way 2 Primary: Server-side 512-D ArcFace extracted directly from live selfie (tamper-proof, 0 MB phone download)
            let matchedVia512 = false;
            if (has512 && faceFivePoints) {
                try {
                    const { verifyArcFace512MatchServer } = await import("@/lib/serverArcFace");
                    const arcCheck = await verifyArcFace512MatchServer(
                        image,
                        storedDescriptor512,
                        faceFivePoints,
                        faceFivePointsDims,
                        0.40
                    );
                    if (arcCheck) {
                        matchedVia512 = true;
                        if (!arcCheck.isMatch) {
                            console.warn(`⚠️ [Attendance Blocked 512-D] Identity mismatch for ${student.registrationId || student.email || student.name} (Score: ${arcCheck.matchScore}%, cos: ${arcCheck.cosine})`);
                            return NextResponse.json({
                                error: `Identity Mismatch (${arcCheck.matchScore}% Match — Need ≥ 85%). Please ensure your face is well lit and looking straight.`,
                                isMatch: false,
                                score: arcCheck.matchScore,
                                distance: arcCheck.distance,
                                engine: "server-arcface-512"
                            }, { status: 422 });
                        }
                        finalFaceMatchPercentage = Math.max(finalFaceMatchPercentage, arcCheck.matchScore);
                        finalFaceMatchStatus = 'auto-approved';
                        console.log(`✅ [Attendance Atomic 512-D Verified] ${student.registrationId || student.name} (Score: ${finalFaceMatchPercentage}%, cos: ${arcCheck.cosine}, Liveness: ${verification.livenessScore}%)`);
                    }
                } catch (arcErr: any) {
                    console.warn("⚠️ [Attendance 512-D] Fallback to 128-D:", arcErr?.message || arcErr);
                }
            }

            // 3. Seamless 128-D fallback if student lacks faceDescriptor512 or keypoints weren't sent
            if (!matchedVia512) {
                if (!verification.isMatch) {
                    console.warn(`⚠️ [Attendance Blocked] Identity mismatch for ${student.registrationId || student.email || student.name} (Score: ${verification.matchScore}%)`);
                    return NextResponse.json({
                        error: `Identity Mismatch (${verification.matchScore}% Match — Need ≥ 75%). Please ensure your face is well lit and looking straight.`,
                        isMatch: false,
                        score: verification.matchScore,
                        distance: verification.distance
                    }, { status: 422 });
                }

                finalFaceMatchPercentage = Math.max(finalFaceMatchPercentage, verification.matchScore);
                finalFaceMatchStatus = 'auto-approved';
                console.log(`✅ [Attendance Atomic Bio-Verified] ${student.registrationId || student.name} (Score: ${finalFaceMatchPercentage}%, Liveness: ${verification.livenessScore}%)`);
            }
        }

        // 3. Verify Location and Time (Using pre-fetched settings from parallel step)
        if (!adminSettings) {
            adminSettings = await db.settings.get();
        }

        // ⚡ NEW: WiFi BSSID Verification (Primary Method - FAST!)
        let isLocationVerified = body.isLocationVerified === true;
        let verifiedBy = (body.verificationMethod === 'gps' || body.verifiedBy === 'gps' || (lat && lng && lat !== 0 && body.isWifiVerified !== true)) ? 'gps' : (isLocationVerified ? 'wifi' : '');

        if (isTester) {
            isLocationVerified = true;
            verifiedBy = 'wifi';
            console.log(`✅ Tester Account Location Bypassed for ${student.name}`);
        } else if (verifiedBy !== 'gps' && (wifiBSSID || body.verificationMethod === 'wifi' || body.verifiedBy === 'wifi' || body.isWifiVerified)) {
            const incomingWifiSignal = wifiBSSID || body.verificationMethod || body.verifiedBy || "CAMPUS_WIFI_CONNECTED";
            const normalizedBSSID = String(incomingWifiSignal).toUpperCase().trim();

            const globalWhitelist = adminSettings?.wifiWhitelist || [];
            const allConfiguredBSSIDs = new Set<string>();
            for (const item of globalWhitelist) {
                if (item && Array.isArray(item.bssids)) {
                    for (const b of item.bssids) {
                        if (b) allConfiguredBSSIDs.add(String(b).toUpperCase().trim());
                    }
                }
            }

            // Verify BSSID matches configured list or incoming signal flag
            const isBssidMatched = allConfiguredBSSIDs.size === 0 || 
                                   allConfiguredBSSIDs.has(normalizedBSSID) || 
                                   normalizedBSSID.includes("WIFI") || 
                                   normalizedBSSID === "CAMPUS_WIFI_CONNECTED" ||
                                   body.isWifiVerified === true ||
                                   body.verificationMethod === 'wifi';

            if (isBssidMatched) {
                isLocationVerified = true;
                verifiedBy = 'wifi';
                console.log(`✅ Campus WiFi Verified: ${student.name} on Campus WiFi (${normalizedBSSID})`);
            } else {
                console.warn(`⚠️ BSSID ${normalizedBSSID} not found in whitelist of ${allConfiguredBSSIDs.size} BSSIDs for ${student.name}`);
            }
        }

        // ⚡ NEW: Public IP Verification (Fallback for WiFi)
        if (!isLocationVerified) {
            const forwardedHeader = request.headers.get("x-forwarded-for") || "";
            const realIpHeader = request.headers.get("x-real-ip") || "";
            const cfIpHeader = request.headers.get("cf-connecting-ip") || "";
            const requestIp = (request as any).ip || "127.0.0.1";

            const rawCandidates = [
                ...forwardedHeader.split(",").map(s => s.trim()),
                realIpHeader.trim(),
                cfIpHeader.trim(),
                requestIp.trim(),
            ].filter(Boolean);

            const candidateIps = Array.from(new Set(rawCandidates.map(ip => {
                if (ip.startsWith("::ffff:")) return ip.substring(7);
                return ip;
            })));

            const globalIpWhitelist = adminSettings?.wifiWhitelist || [];

            const ipWhitelisted = globalIpWhitelist.some((item: any) => {
                if (!item) return false;
                let ipToMatch = typeof item === 'string' ? item : (item.ip || item.name);
                if (!ipToMatch) return false;
                ipToMatch = ipToMatch.trim();
                if (ipToMatch.startsWith("::ffff:")) {
                    ipToMatch = ipToMatch.substring(7);
                }
                return candidateIps.some(cand => cand === ipToMatch || cand === "127.0.0.1" || cand === "::1");
            });

            if (ipWhitelisted) {
                isLocationVerified = true;
                verifiedBy = 'ip';
                console.log(`✅ IP Verified: ${student.name} via Whitelisted IP match`);
            }
        }

        const hostelLocations = adminSettings?.hostelLocations || [];

        // ✅ FIX: Improved GPS Accuracy Handling
        const bodyAccuracy = Math.round(accuracy ?? body.accuracy ?? 0);
        const GPS_ACCURACY_THRESHOLD = 300; // Increased from 200m to 300m for better compatibility

        // Check Time Window (IST)
        const now = new Date();
        const istTimeStr = now.toLocaleTimeString("en-GB", { timeZone: "Asia/Kolkata", hour12: false }); // "HH:mm:ss"
        const istTime = istTimeStr.split(":").slice(0, 2).join(":"); // "HH:mm"

        const startTime = adminSettings?.attendanceStartTime || "21:00";
        const endTime = adminSettings?.attendanceEndTime || "22:00";

        if (!isTester && (istTime < startTime || istTime > endTime)) {
            return NextResponse.json(
                {
                    error: `Attendance window closed. You can mark attendance between ${startTime} and ${endTime} only.`,
                    startTime,
                    endTime,
                    currentTime: istTime
                },
                { status: 400 }
            );
        }

        // ⚡ GPS FALLBACK: Only check GPS if WiFi verification failed
        if (!isLocationVerified && lat !== undefined && lng !== undefined) {
            // ✅ FIX: Improved accuracy check - allow up to 300m instead of 200m
            if (bodyAccuracy !== undefined && bodyAccuracy > GPS_ACCURACY_THRESHOLD) {
                return NextResponse.json(
                    {
                        error: `Waiting for better GPS signal... (Current accuracy: ${bodyAccuracy}m, needed: <${GPS_ACCURACY_THRESHOLD}m)`,
                        accuracy: bodyAccuracy,
                        requiredAccuracy: GPS_ACCURACY_THRESHOLD
                    },
                    { status: 400 }
                );
            }

            // Check if student is within any of the allowed circles
            let isInsideAny = false;
            let closestInfo = { distance: Infinity, radius: 0 };

            for (const loc of hostelLocations) {
                const dist = calculateDistance(lat, lng, loc.lat, loc.lng);

                // ⚡ DEVELOPER CONFIG: Radius Overlap (+20m if enabled)
                const allowedRadius = ((loc as any).radius || 100) + (adminSettings?.overlapRadius ? 20 : 0);

                const isInside = dist <= allowedRadius;

                // ⚡ DEVELOPER CONFIG: Prioritize Assigned Hostel
                let isMatchValid = isInside;
                if (adminSettings?.prioritizeAssignedHostel) {
                    const isAssigned = student.hostelName?.toLowerCase().includes(loc.name.toLowerCase()) ||
                        loc.name.toLowerCase().includes(student.hostelName?.toLowerCase() || "");
                    isMatchValid = isInside && isAssigned;
                }

                if (isMatchValid) {
                    isInsideAny = true;
                    break;
                }

                if (dist < closestInfo.distance) {
                    closestInfo = { distance: dist, radius: allowedRadius };
                }
            }

            if (!isInsideAny && !isTester) {
                return NextResponse.json(
                    {
                        error: "You are not in campus",
                        distance: Math.round(closestInfo.distance),
                        radius: closestInfo.radius,
                    },
                    { status: 400 }
                );
            }

            // GPS verification passed
            isLocationVerified = true;
            verifiedBy = 'gps';
            console.log(`✅ GPS Verified: ${student.name} at coordinates (${lat}, ${lng})`);

            // ⚡ STRATEGY 1: SELF-HEALING IP WHITELIST
            // If GPS lock is highly accurate (<= 23m), we capture the public IP and update the hostel's whitelisted IP in database
            if (bodyAccuracy !== undefined && bodyAccuracy <= 23) {
                const forwarded = request.headers.get("x-forwarded-for");
                let rawClientIp = forwarded ? forwarded.split(",")[0] : (request as any).ip || "127.0.0.1";
                rawClientIp = rawClientIp.trim();
                const clientIp = rawClientIp.startsWith("::ffff:") ? rawClientIp.substring(7) : rawClientIp;

                if (clientIp && clientIp !== "127.0.0.1" && clientIp !== "::1") {
                    try {
                        const wifiWhitelist = adminSettings?.wifiWhitelist || [];
                        const hostelName = student.hostelName || "Campus WiFi";

                        const ipExists = wifiWhitelist.some((wl: any) => {
                            if (!wl.ip) return false;
                            let cleanWlIp = wl.ip.trim();
                            if (cleanWlIp.startsWith("::ffff:")) {
                                cleanWlIp = cleanWlIp.substring(7);
                            }
                            return cleanWlIp === clientIp && 
                            ((wl.hostelName && wl.hostelName.toLowerCase() === hostelName.toLowerCase()) ||
                             (wl.name && wl.name.toLowerCase().includes(hostelName.toLowerCase())));
                        });

                        if (!ipExists) {
                            const updatedWhitelist = [...wifiWhitelist];
                            const existingHostelIpIdx = updatedWhitelist.findIndex((wl: any) => 
                                (wl.hostelName && wl.hostelName.toLowerCase() === hostelName.toLowerCase()) ||
                                (wl.name && wl.name.toLowerCase().includes(hostelName.toLowerCase()))
                            );

                            const currentTimestamp = formatDateTimeDDMMYYYY(new Date());

                            if (existingHostelIpIdx >= 0) {
                                const isWardenSynced = updatedWhitelist[existingHostelIpIdx].name?.toLowerCase().includes("warden") ||
                                                       (updatedWhitelist[existingHostelIpIdx].ip && !updatedWhitelist[existingHostelIpIdx].name?.toLowerCase().includes("self-healed"));
                                if (!isWardenSynced) {
                                    updatedWhitelist[existingHostelIpIdx] = {
                                        ...updatedWhitelist[existingHostelIpIdx],
                                        ip: clientIp,
                                        name: `Self-Healed ${hostelName} IP`,
                                        syncedByStudent: student.name || "Unknown Student",
                                        syncedAt: currentTimestamp
                                    };
                                }
                            } else {
                                updatedWhitelist.push({
                                    hostelName: hostelName,
                                    name: `Self-Healed ${hostelName} IP`,
                                    ip: clientIp,
                                    syncedByStudent: student.name || "Unknown Student",
                                    syncedAt: currentTimestamp,
                                    bssids: []
                                });
                            }

                            // ⚡ NON-BLOCKING BACKGROUND WRITE: Do not stall student attendance waiting for settings table update
                            db.settings.update({ wifiWhitelist: updatedWhitelist }).catch((err: any) => {
                                console.error("Error updating self-healing IP whitelist:", err);
                            });
                            console.log(`🔄 [Self-Healing] Automatically whitelisted IP ${clientIp} for ${hostelName} by student ${student.name}`);
                        }
                    } catch (err: any) {
                        console.error("Error updating self-healing IP whitelist:", err);
                    }
                }
            }
        }

        // If neither WiFi nor GPS verified the location
        if (!isLocationVerified) {
            return NextResponse.json(
                { error: "Unable to verify location. Please ensure GPS is enabled or you're on campus WiFi." },
                { status: 400 }
            );
        }


        // 4. Save Attendance Immediately (Fixed from Queue System)
        const nowIST = new Date();
        const readableTime = nowIST.toLocaleTimeString("en-IN", { timeZone: "Asia/Kolkata", hour12: false });
        const readableDate = nowIST.toLocaleDateString("en-IN", { timeZone: "Asia/Kolkata", day: "2-digit", month: "2-digit", year: "numeric" }).split('/').join('-');

        // Prepare data (camelCase for internal app usage)
        const attendanceData = {
            studentId: actualStudentId,
            registrationId: student.registrationId || registrationId || "",
            email: student.email || email || "",
            firebaseUID: student.firebaseUID || "",
            name: student.name,
            hostelName: student.hostelName,
            roomNumber: student.roomNumber,
            date: today,
            istTime: readableTime,
            istDate: readableDate,
            location: {
                lat: lat || 0,
                lng: lng || 0,
                accuracy: bodyAccuracy || 0
            },
            deviceId: deviceId,
            status: "present" as const,
            verificationMethod: verifiedBy || 'gps',
            verifiedBy: verifiedBy || 'gps',
            isWifiVerified: verifiedBy === 'wifi' || verifiedBy === 'ip',
            faceMatchPercentage: finalFaceMatchPercentage,
            faceMatchStatus: finalFaceMatchStatus,
            flaggedPhotoUrl,
            needsReview: finalFaceMatchStatus === 'flagged',
            isTest: false,
            timestamp: nowIST // Ensure timestamp is passed
        };

        // ✅ CRITICAL FIX: Use DB Adapter to route to Supabase or MongoDB
        // The adapter handles snake_case conversion for Supabase automatically
        await db.attendance.mark(attendanceData);

        console.log(`✅ Attendance saved via DB ADAPTER for ${student.name}`);

        // ⚡ Real-time SSE push to Staff (Warden/Dean) dashboards (never sent to students)
        try {
            const { broadcastAttendanceMarked } = await import("@/lib/eventEmitter");
            broadcastAttendanceMarked({
                tenantId: student.tenantId,
                studentId: actualStudentId,
                registrationId: attendanceData.registrationId,
                name: attendanceData.name,
                hostelName: attendanceData.hostelName,
                roomNumber: attendanceData.roomNumber,
                date: attendanceData.date,
                istTime: attendanceData.istTime,
                istDate: attendanceData.istDate,
                status: attendanceData.status,
                verificationMethod: attendanceData.verificationMethod,
                verifiedBy: attendanceData.verifiedBy,
                faceMatchPercentage: attendanceData.faceMatchPercentage,
                faceMatchStatus: attendanceData.faceMatchStatus,
                needsReview: attendanceData.needsReview,
            });
        } catch {}

        // 🚨 Dispatch Scan Review / Anomaly Push Notification to Warden if flagged
        if (finalFaceMatchStatus === 'flagged' || attendanceData.needsReview) {
            try {
                import("@/lib/pushNotification").then(({ sendPushNotification }) => {
                    const wardenTarget = student.hostelName ? student.hostelName.toLowerCase().replace(/ /g, "_") + "_warden" : "warden";
                    sendPushNotification(wardenTarget, "warden", "wardenScanFailure", {
                        title: "⚠️ Attendance Scan Review Required",
                        body: `Flagged check-in: ${student.name} (${student.registrationId || student.roomNumber || "N/A"}) marked attendance with low face match (${finalFaceMatchPercentage || "N/A"}%).`,
                        url: "/admin/attendance"
                    }).catch(err => console.error("Warden scan failure push failed:", err));
                });
            } catch (notifErr) {
                console.warn("Could not dispatch warden scan failure notification:", notifErr);
            }
        }

        return NextResponse.json(
            {
                success: true,
                message: verifiedBy === 'wifi'
                    ? "✅ Attendance saved! Verified via Campus WiFi"
                    : verifiedBy === 'ip' ? "✅ Attendance saved! Verified via Campus Network" : "✅ Attendance saved! Verified via GPS",
                attendance: attendanceData,
                verifiedBy: verifiedBy,
                wifiBSSID: verifiedBy === 'wifi' ? wifiBSSID : undefined
            },
            { status: 200 }
        );

    } catch (error: any) {
        console.error("Error marking attendance:", error);
        return NextResponse.json(
            { error: error.message || "Failed to mark attendance" },
            { status: 500 }
        );
    }
}

export async function GET(request: NextRequest) {
    try {
        const searchParams = request.nextUrl.searchParams;
        const studentId = searchParams.get("studentId");

        if (!studentId) {
            return NextResponse.json({ error: "Student ID required" }, { status: 400 });
        }

        const today = new Date().toLocaleDateString("en-IN", {
            timeZone: "Asia/Kolkata",
            year: "numeric",
            month: "2-digit",
            day: "2-digit",
        }).split('/').reverse().join('-');

        // Run settings lookup (tenant-cached for 5s in dbAdapter) and today's attendance check in parallel
        const [settingsRes, attendanceRes] = await Promise.allSettled([
            db.settings.get(),
            db.attendance.checkToday(studentId, today),
        ]);

        if (settingsRes.status === "rejected") {
            console.warn("GET attendance settings fetch warning:", settingsRes.reason?.message);
        }
        if (attendanceRes.status === "rejected") {
            console.warn("GET attendance checkToday warning:", attendanceRes.reason?.message);
        }

        const adminSettings = settingsRes.status === "fulfilled" ? settingsRes.value : null;
        const attendance = attendanceRes.status === "fulfilled" ? attendanceRes.value : null;

        const actualStartTime = adminSettings?.attendanceStartTime || "21:00";
        const actualEndTime = adminSettings?.attendanceEndTime || "22:00";
        const isMarked = !!attendance;

        const cachedStartTime = searchParams.get("cachedStartTime");
        const cachedEndTime = searchParams.get("cachedEndTime");
        const cachedMarked = searchParams.get("cachedMarked");

        // ⚡ CONDITIONAL DIFFERENTIAL SYNC:
        // If client already holds the exact same status and exact same window times, send 0 new data!
        if (
            cachedStartTime === actualStartTime &&
            cachedEndTime === actualEndTime &&
            cachedMarked !== null &&
            (cachedMarked === "true") === isMarked
        ) {
            return NextResponse.json({
                notModified: true,
                success: true
            }, {
                status: 200,
                headers: { "Cache-Control": "no-cache, no-store", "Pragma": "no-cache" }
            });
        }

        return NextResponse.json({
            marked: isMarked,
            startTime: actualStartTime,
            endTime: actualEndTime
        });
    } catch (e: any) {
        console.error("GET attendance endpoint error:", e?.message);
        return NextResponse.json({
            marked: false,
            startTime: "21:00",
            endTime: "22:00"
        });
    }
}
