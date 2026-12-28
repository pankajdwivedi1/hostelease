export const dynamic = "force-dynamic";

import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/dbAdapter";
import { jsonWithEtag } from "@/lib/etag";
import { validators, validateStudentRegistration } from "@/lib/validation";
import { getCurrentTenantId, getTenantById, assertTenantActive } from "@/lib/tenant";
import { writeHostelActivityLog } from "@/lib/auditLog";
import { Prisma } from "@prisma/client";
import { getAuthSession, isPrivilegedSession, unauthorizedJson } from "@/lib/authSession";
import { classifyOutingBadge, isShortLeaveType } from "@/lib/leaveRules";
import {
  buildVerifiedDynamicFieldsMeta,
  normalizeAadhaarMode,
  preserveAadhaarDynamicFields,
  verifyAadhaarVerificationToken,
} from "@/lib/aadhaarVerify";

export async function POST(request: NextRequest) {
  try {
    // 🔒 Subscription Guard: Prevent student registration if subscription has ended
    const subCheck = await assertTenantActive();
    if (!subCheck.allowed) {
      return subCheck.response;
    }

    const body = await request.json();
    const tenantId = await getCurrentTenantId();
    const { firebaseUID, supabase_id, name, email, phoneNumber, hostelName, roomNumber, profilePicture, fatherName, fatherNumber, motherName, motherNumber, permanentAddress, homeState, erpInformation, joiningDate, branch, collegeName, year, semester, section, localGuardianAddress, localGuardianPhoneNumber, dob, category, deviceId, faceDescriptor, faceDescriptor512, faceFivePoints, faceFivePointsDims, floorNumber } = body;

    // ✅ NEW: Input validation & sanitization
    const validation = validateStudentRegistration(body);
    if (!validation.valid) {
      console.error("❌ VALIDATION FAILED for student:", { firebaseUID, errors: validation.errors, body });
      return NextResponse.json(
        { error: "Validation failed", details: validation.errors },
        { status: 400 }
      );
    }

    // ✅ RELAXED: Only mandatory: firebaseUID, phoneNumber, hostelName, roomNumber (Email optional if phone login)
    if (!firebaseUID || !phoneNumber || !hostelName || !roomNumber) {
      return NextResponse.json(
        { error: "Missing required fields: firebaseUID, phoneNumber, hostelName, roomNumber" },
        { status: 400 }
      );
    }

    // 🛡️ Mandatory Face Descriptor Requirement during student onboarding
    if (body.isOnboarding) {
      if (!faceDescriptor || !Array.isArray(faceDescriptor) || faceDescriptor.length < 68) {
        return NextResponse.json(
          { error: "A valid biometric face descriptor is required for student registration. Please capture a clear face photo." },
          { status: 400 }
        );
      }
    }

    // Load admin settings for uniqueness configuration and prefix mapping
    const adminSettings = await db.settings.get();

    // Find existing student strictly by Registration ID / Email first (Rule #3: never match another email by colliding Firebase UID)
    let existingStudent: any = null;
    if (body.registrationId) {
      existingStudent = await db.students.findOne({ registrationId: String(body.registrationId).trim() });
    }
    if (!existingStudent && email) {
      existingStudent = await db.students.findOne({ email: email.toLowerCase().trim() });
    }
    if (!existingStudent && !email && firebaseUID) {
      existingStudent = await db.students.findOne({ firebaseUID });
    }
    if (!existingStudent && !email && supabase_id) {
      existingStudent = await db.students.findOne({ supabaseId: supabase_id });
    }
    if (!existingStudent && !email && phoneNumber) {
      existingStudent = await db.students.findOne({ phoneNumber: phoneNumber.trim() });
    }

    // ✅ Check for duplicate phone numbers belonging to another student (if enforced)
    // 🛡️ STRICT DATABASE UNIQUENESS CHECK
    const { checkStudentUniqueness } = await import("@/lib/studentUniqueness");
    const uniquenessCheck = await checkStudentUniqueness({
      currentStudentId: existingStudent?._id || existingStudent?.id || existingStudent?.firebaseUID || null,
      tenantId,
      phoneNumber: phoneNumber,
      erpInformation: erpInformation,
      email: email,
      registrationId: body.registrationId,
    });
    if (uniquenessCheck.hasConflict) {
      return NextResponse.json(
        { error: uniquenessCheck.conflictMessage, field: uniquenessCheck.field },
        { status: 409 }
      );
    }

    if (adminSettings?.enforceUniquePhone) {
      const phoneExists = await db.students.findOne({ phoneNumber: phoneNumber.trim() });
      if (phoneExists && (!existingStudent || phoneExists.firebaseUID !== existingStudent.firebaseUID)) {
        return NextResponse.json(
          { error: "This phone number is already registered with another account" },
          { status: 409 }
        );
      }
    }

    // ✅ Check for duplicate email belonging to another student (if enforced)
    if (adminSettings?.enforceUniqueEmail && email) {
      const emailExists = await db.students.findOne({ email: email.toLowerCase().trim() });
      if (emailExists && (!existingStudent || emailExists.firebaseUID !== existingStudent.firebaseUID)) {
        return NextResponse.json(
          { error: "This email is already registered with another account" },
          { status: 409 }
        );
      }
    }

    // ✅ Check for duplicate ERP ID belonging to another student (if enforced)
    if (adminSettings?.enforceUniqueErpId && erpInformation) {
      const erpExists = await db.students.findOne({ erpInformation: erpInformation.trim() });
      if (erpExists && (!existingStudent || erpExists.firebaseUID !== existingStudent.firebaseUID)) {
        return NextResponse.json(
          { error: "This ERP ID is already registered under another student account" },
          { status: 409 }
        );
      }
    }

    // ✅ Check for duplicate face scan belonging to another student (if enforced)
    if (adminSettings?.enforceUniqueFace && faceDescriptor && Array.isArray(faceDescriptor) && faceDescriptor.length > 0) {
      const { prisma } = await import("@/lib/prisma");
      const allStudents = await prisma.student.findMany({
        where: {
          ...(tenantId ? { tenantId } : {}),
          faceDescriptor: { isEmpty: false }
        },
        select: {
          id: true,
          firebaseUid: true,
          name: true,
          registrationId: true,
          phoneNumber: true,
          faceDescriptor: true
        }
      });
      for (const s of allStudents) {
        if (!s) continue;
        if (existingStudent && (s.firebaseUid === existingStudent.firebaseUID || s.id === (existingStudent._id || existingStudent.id))) continue;
        if (s.faceDescriptor && Array.isArray(s.faceDescriptor) && s.faceDescriptor.length === faceDescriptor.length) {
          let sum = 0;
          for (let i = 0; i < faceDescriptor.length; i++) {
            const diff = faceDescriptor[i] - s.faceDescriptor[i];
            sum += diff * diff;
          }
          const distance = Math.sqrt(sum);
          if (distance < 0.35) { // ⚡ Strict 1-to-MANY threshold (<0.35) to prevent false duplicate blocks across dataset
            console.warn(`⚠️ Duplicate face detected during registration! Distance=${distance.toFixed(3)} to existing student "${s.name}" (${s.registrationId || s.phoneNumber})`);
            return NextResponse.json(
              { error: "A student profile with this face scan is already registered" },
              { status: 409 }
            );
          }
        }
      }
    }

    let registrationId = existingStudent?.registrationId;

    if (!registrationId) {
      let targetFormat = "";
      let prefix = "";

      if (hostelName) {
        try {
          const allHostels = await db.hostels.getAll();
          const cleanHostelName = hostelName.trim().toLowerCase();
          const foundHostel = allHostels.find((h: any) => cleanHostelName.includes(h.name.trim().toLowerCase()) || h.name.trim().toLowerCase().includes(cleanHostelName));
          if (foundHostel && foundHostel.registrationFormat) {
            targetFormat = foundHostel.registrationFormat;
          }
        } catch (err) {
          console.warn("Failed to fetch hostel for registration format:", err);
        }
      }

      // Default formats per hostel if not configured
      if (!targetFormat && hostelName) {
        const hUpper = hostelName.toUpperCase();
        if (hUpper.includes("BOYS")) targetFormat = "BOYS-{SEQ4}";
        else if (hUpper.includes("GANGOTRI")) targetFormat = "GANGOTRI-{SEQ4}";
        else if (hUpper.includes("GAYTRI")) targetFormat = "GAYTRI-{SEQ4}";
        else if (hUpper.includes("GHB") || hUpper.includes("GUEST")) targetFormat = "GHB-{SEQ4}";
      }

      // Extract prefix from format (e.g. BOYS from BOYS-{SEQ4})
      prefix = targetFormat ? targetFormat.split(/[-_{]/)[0].toUpperCase() : "";
      if (!prefix) {
        const cleanCollege = collegeName ? collegeName.toUpperCase().replace(/[^A-Z0-9]/g, '') : "";
        const cleanHostelPrefix = hostelName
          ? hostelName.toUpperCase().replace(/\bHOSTEL\b/g, '').trim().split(/\s+/)[0]?.replace(/[^A-Z0-9]/g, '')
          : "";
        const colName = cleanCollege || cleanHostelPrefix || "STU";
        const yearStr = joiningDate ? new Date(joiningDate).getFullYear().toString().slice(-2) : new Date().getFullYear().toString().slice(-2);
        prefix = `ST${colName}${yearStr}`;
      }

      // Find the highest number for this prefix
      const students = await db.students.list({ search: prefix });
      let nextNumber = 1;

      if (students && students.length > 0) {
        const regIds = students
          .map((s: any) => s.registrationId)
          .filter((id: string) => id && id.startsWith(prefix));

        if (regIds.length > 0) {
          const numbers = regIds
            .map((id: string) => {
              const cleanId = id.replace(prefix, '').replace(/[^0-9]/g, '');
              return parseInt(cleanId);
            })
            .filter((n: number) => !isNaN(n));

          if (numbers.length > 0) {
            nextNumber = Math.max(...numbers) + 1;
          }
        }
      }

      const seq4 = String(nextNumber).padStart(4, '0');
      const seq3 = String(nextNumber).padStart(3, '0');
      const currentYearStr = new Date().getFullYear().toString();
      const currentYYStr = currentYearStr.slice(-2);

      if (targetFormat) {
        let resId = targetFormat;
        resId = resId.replace(/{SEQ4}/gi, seq4);
        resId = resId.replace(/{SEQ3}/gi, seq3);
        resId = resId.replace(/{SEQ}/gi, seq4);
        resId = resId.replace(/{YEAR}/gi, currentYearStr);
        resId = resId.replace(/{YY}/gi, currentYYStr);
        if (!targetFormat.includes("{")) {
          resId = `${targetFormat}-${seq4}`;
        }
        registrationId = resId;
      } else {
        registrationId = `${prefix}-${seq4}`;
      }
    }

    // 🛡️ BANK-GRADE ANTI-SPOOF GATEKEEPER: Run in-process MiniFASNetV2 ONNX neural check on registration photo
    if (profilePicture && typeof profilePicture === "string" && (profilePicture.startsWith("data:image/") || profilePicture.startsWith("data:"))) {
      try {
        const { verifyFaceAndLivenessServer } = await import("@/lib/serverAntiSpoof");
        const livenessCheck = await verifyFaceAndLivenessServer({
          liveImage: profilePicture,
          clientDescriptor: Array.isArray(faceDescriptor) ? faceDescriptor : undefined
        });

        if (livenessCheck.isSpoof) {
          console.warn(`🛑 [Student Registration Blocked] Presentation attack rejected for ${name || email || phoneNumber}: ${livenessCheck.reason}`);
          return NextResponse.json(
            { error: `Registration Rejected: ${livenessCheck.reason}. You must capture a real physical face in person.` },
            { status: 422 }
          );
        }
      } catch (spoofErr: any) {
        console.warn("⚠️ [Student Registration] Anti-spoof server check warning:", spoofErr.message);
      }
    }

    // ✅ Save profile picture directly to Cloudflare R2 CDN ($0 Railway egress)
    let finalProfilePicture = profilePicture;
    if (profilePicture && (profilePicture.startsWith("data:image/") || profilePicture.startsWith("data:"))) {
      try {
        const { saveFileToRailway } = await import("@/lib/fileStorage");
        const filename = `${firebaseUID || 'student'}_${Date.now()}`;
        const savedUrl = await saveFileToRailway(profilePicture, `profile-pictures/${tenantId}`, filename);
        if (savedUrl) {
          finalProfilePicture = savedUrl;
        }
        console.log(`[Storage] Saved profile picture to R2/Storage for ${filename} -> ${finalProfilePicture}`);
      } catch (err: any) {
        console.warn("❌ Failed to save profile picture to R2:", err.message);
      }
    }


    // ✅ NEW: Sanitize inputs before storing
    const updateData: any = {
      firebaseUID: firebaseUID.trim(),
      email: validators.sanitizeEmail(email),
      phoneNumber: validators.sanitizePhoneNumber(phoneNumber),
      hostelName: validators.sanitizeInput(hostelName),
      roomNumber: String(roomNumber).trim(),
      registrationId,
      studentStatus: "in",
      tenantId,
      // ✅ OPTIONAL FIELDS: Only include if provided
      ...(name && { name: validators.sanitizeInput(name) }),
      ...(finalProfilePicture && { profilePicture: finalProfilePicture }),
      ...(fatherName && { fatherName: validators.sanitizeInput(fatherName) }),
      ...(fatherNumber && { fatherNumber: validators.sanitizePhoneNumber(fatherNumber) }),
      ...(motherName && { motherName: validators.sanitizeInput(motherName) }),
      ...(motherNumber && { motherNumber: validators.sanitizePhoneNumber(motherNumber) }),
      ...((permanentAddress || body.address || body.homePinCode) && { 
        permanentAddress: validators.sanitizeInput(permanentAddress || body.address || body.homePinCode),
        homePinCode: validators.sanitizeInput(permanentAddress || body.address || body.homePinCode)
      }),
      ...(homeState && { homeState: validators.sanitizeInput(homeState) }),
      ...(erpInformation && { erpInformation: validators.sanitizeInput(erpInformation) }),
      ...(joiningDate && { joiningDate: validators.formatDateForDB(joiningDate) }),
      ...(branch && { branch: validators.sanitizeInput(branch) }),
      ...(collegeName && { collegeName: validators.sanitizeInput(collegeName) }),
      ...(year && { year: String(year) }),
      ...(semester && { semester: String(semester) }),
      ...(section && { section: validators.sanitizeInput(section) }),
      ...(floorNumber && { floorNumber: String(floorNumber) }),
      ...(localGuardianAddress && { localGuardianAddress: validators.sanitizeInput(localGuardianAddress) }),
      ...(localGuardianPhoneNumber && { localGuardianPhoneNumber: validators.sanitizePhoneNumber(localGuardianPhoneNumber) }),
      ...(dob && { dob: validators.formatDateForDB(dob) }),
      ...(category && { category: validators.sanitizeInput(category) }),
      ...(faceDescriptor && { faceDescriptor }),
      ...(supabase_id && { supabaseId: supabase_id }),
      authProvider: supabase_id ? 'supabase' : 'firebase',
      dynamicFields: preserveAadhaarDynamicFields(
        {
          ...(existingStudent?.dynamicFields && typeof existingStudent.dynamicFields === 'object' ? existingStudent.dynamicFields : {}),
          ...(body.dynamicFields && typeof body.dynamicFields === 'object' ? body.dynamicFields : {}),
          ...(Array.isArray(faceDescriptor) && faceDescriptor.length >= 68 ? { requiresFaceRecapture: false } : {})
        },
        existingStudent?.dynamicFields
      ),
    };

    // 🛡️ AADHAAR SECURE QR ENFORCEMENT (server-verified HMAC token; never trust browser-edited fields)
    const aadhaarMode = normalizeAadhaarMode((adminSettings?.registrationFieldsConfig as any)?.aadhaarVerificationMode);
    const verifiedAadhaarPayload = body.aadhaarToken
      ? verifyAadhaarVerificationToken(body.aadhaarToken, tenantId || undefined)
      : null;
    const isExistingAadhaarVerified = Boolean((existingStudent?.dynamicFields as any)?.aadhaarVerified);
    const requestSession = getAuthSession(request);
    const isStaffBypass = isPrivilegedSession(requestSession) || requestSession?.role === "warden";

    if (body.aadhaarToken && !verifiedAadhaarPayload) {
      return NextResponse.json(
        { error: "Aadhaar verification session expired or invalid. Please re-scan your Aadhaar Secure QR code." },
        { status: 400 }
      );
    }

    if (verifiedAadhaarPayload) {
      const aStudent = verifiedAadhaarPayload.student;
      if (aStudent.name) updateData.name = validators.sanitizeInput(aStudent.name);
      if (aStudent.fatherName) updateData.fatherName = validators.sanitizeInput(aStudent.fatherName);
      if (aStudent.dob) {
        const parsedDob = validators.formatDateForDB(aStudent.dob);
        if (parsedDob) updateData.dob = parsedDob;
      }
      if (aStudent.permanentAddress) {
        const cleanAddr = validators.sanitizeInput(aStudent.permanentAddress);
        updateData.permanentAddress = cleanAddr;
        updateData.homePinCode = cleanAddr;
      }
      if (aStudent.homeState) updateData.homeState = validators.sanitizeInput(aStudent.homeState);
      updateData.dynamicFields = buildVerifiedDynamicFieldsMeta(
        updateData.dynamicFields,
        aStudent,
        verifiedAadhaarPayload.verifiedAt
      );
      if (aStudent.gender) updateData.dynamicFields.gender = aStudent.gender;
    } else if (isExistingAadhaarVerified && !isStaffBypass) {
      // Preserve previously Aadhaar-verified fields against overwrite
      if (existingStudent?.name) updateData.name = existingStudent.name;
      if (existingStudent?.fatherName) updateData.fatherName = existingStudent.fatherName;
      if (existingStudent?.dob) updateData.dob = existingStudent.dob;
      if (existingStudent?.permanentAddress) {
        updateData.permanentAddress = existingStudent.permanentAddress;
        updateData.homePinCode = existingStudent.permanentAddress;
      }
      if (existingStudent?.homeState) updateData.homeState = existingStudent.homeState;
      const existingGender = (existingStudent?.dynamicFields as any)?.gender;
      if (existingGender) updateData.dynamicFields.gender = existingGender;
    } else if (body.isOnboarding && aadhaarMode === "required" && !isStaffBypass) {
      if (body.aadhaarManualReviewRequested === true) {
        updateData.dynamicFields = {
          ...updateData.dynamicFields,
          aadhaarVerified: false,
          aadhaarManualReviewRequested: true,
          aadhaarManualReviewReason: validators.sanitizeInput(
            String(body.aadhaarManualReviewReason || "Old Aadhaar card or unreadable QR").slice(0, 200)
          ),
          aadhaarManualReviewRequestedAt: new Date().toISOString(),
        };
      } else {
        return NextResponse.json(
          { error: "Aadhaar Secure QR verification is required to complete onboarding. Please scan/upload your Aadhaar QR code or request warden manual review." },
          { status: 400 }
        );
      }
    }

    if (deviceId) {
      if (!existingStudent || !existingStudent.deviceId || existingStudent.deviceId.trim() === "") {
        updateData.deviceId = validators.isValidDeviceId(deviceId) ? deviceId : undefined;
      }
    }

    // Best-effort 512-D ArcFace MobileFaceNet extraction (never blocks enrollment if unavailable)
    let resolvedFaceDescriptor512: number[] | undefined;
    if (
      Array.isArray(faceDescriptor512) &&
      faceDescriptor512.length === 512 &&
      faceDescriptor512.every((v: any) => typeof v === "number" && Number.isFinite(v))
    ) {
      resolvedFaceDescriptor512 = faceDescriptor512;
    } else if (profilePicture && faceFivePoints) {
      try {
        const { extractArcFace512Server } = await import("@/lib/serverArcFace");
        const vec = await extractArcFace512Server(profilePicture, faceFivePoints, faceFivePointsDims);
        if (vec && vec.length === 512) {
          resolvedFaceDescriptor512 = vec;
        }
      } catch (arcErr: any) {
        console.warn("⚠️ [Enrollment ArcFace 512-D] Skipped:", arcErr?.message || arcErr);
      }
    }

    const student = await db.students.save(firebaseUID, {
      ...updateData,
      ...(resolvedFaceDescriptor512 ? { faceDescriptor512: resolvedFaceDescriptor512 } : {}),
    });

    // ✅ NEW: Auto-complete active field enforcements for newly registered/onboarded students
    try {
      const studentHostel = (hostelName || "").trim();
      if (studentHostel && student) {
        const rules = await db.fieldEnforcement.find({
          hostelName: { $regex: `^${studentHostel}$`, $options: "i" },
        });
        const enforcement = rules.find((r: any) => r.isActive);
        if (enforcement) {
          const enabledFields = enforcement.enforcedFields.filter((f: any) => f.isEnabled);
          for (const field of enabledFields) {
            await db.studentFieldProgress.upsert({
              studentId: student._id || student.id,
              firebaseUID: student.firebaseUID,
              hostelName: studentHostel,
              fieldId: field.fieldId,
              fieldLabel: field.fieldLabel,
              isCompleted: true,
              completedAt: new Date(),
            });
          }
          console.log(`[Field Enforcement] Auto-initialized ${enabledFields.length} rules as completed for new student: ${student.name}`);
        }
      }
    } catch (enforceError) {
      console.warn("⚠️ [Field Enforcement] Failed to auto-initialize progress for new onboarding student:", enforceError);
    }

    // 📝 LOG ACTIVITY (Newly onboarded students OR Dean/Warden updates ONLY)
    try {
      const adminEmail = request.headers.get("x-admin-email");
      const wardenUsername = request.headers.get("x-warden-username");
      const isOperatorAdmin = Boolean(adminEmail || wardenUsername);
      const isInitialOnboard = (body.isOnboarding === true || body.source === 'onboarding') && !existingStudent;

      if (student && (isInitialOnboard || isOperatorAdmin)) {
        const operator = isInitialOnboard ? "Self (Onboarding)" : (adminEmail || wardenUsername || "Admin");
        const actionType = isInitialOnboard ? 'ONBOARD' : (existingStudent ? 'UPDATE' : 'ADD');

        const summary = isInitialOnboard ? "New student registered via onboarding" : (existingStudent ? "Student details updated" : `New student created (Room: ${student.roomNumber || 'Unassigned'})`);
        await writeHostelActivityLog({
          hostelName: student.hostelName || hostelName,
          actionType,
          studentName: student.name || name || "Unknown Student",
          erpId: student.erpInformation || erpInformation || "N/A",
          operator,
          changeSummary: summary,
        });
      }
    } catch (logErr) {
      console.error("Failed to write hostel activity log:", logErr);
    }

    return NextResponse.json({ success: true, student }, { status: 200 });
  } catch (error: any) {
    console.error("Error creating/updating student:", error);
    return NextResponse.json(
      { error: error.message || "Failed to save student" },
      { status: 500 }
    );
  }
}

export async function PUT(request: NextRequest) {
  try {
    const body = await request.json();
    const { studentId, _id, id } = body;
    const targetId = studentId || _id || id;
    if (!targetId) {
      return NextResponse.json({ error: "Missing student ID" }, { status: 400 });
    }

    const updateFields: any = {};
    if (body.name) updateFields.name = body.name.trim();
    if (body.email) updateFields.email = body.email.toLowerCase().trim();
    if (body.phoneNumber) updateFields.phoneNumber = body.phoneNumber.trim();
    if (body.hostelName) updateFields.hostelName = body.hostelName.trim();
    if (body.roomNumber) updateFields.roomNumber = body.roomNumber.trim();
    if (body.fatherName !== undefined) updateFields.fatherName = body.fatherName;
    if (body.fatherNumber !== undefined) updateFields.fatherNumber = body.fatherNumber;
    if (body.motherName !== undefined) updateFields.motherName = body.motherName;
    if (body.motherNumber !== undefined) updateFields.motherNumber = body.motherNumber;
    if (body.collegeName !== undefined) updateFields.collegeName = body.collegeName;
    if (body.branch !== undefined) updateFields.branch = body.branch;
    if (body.year !== undefined) updateFields.year = body.year;
    if (body.semester !== undefined) updateFields.semester = body.semester;
    if (body.section !== undefined) updateFields.section = body.section;
    if (body.homeState !== undefined) updateFields.homeState = body.homeState;
    const targetPermAddress = body.permanentAddress || body.address || body.homePinCode;
    if (targetPermAddress !== undefined && targetPermAddress !== null && targetPermAddress !== "") {
      updateFields.permanentAddress = targetPermAddress;
      updateFields.homePinCode = targetPermAddress;
    }
    if (body.localGuardianAddress !== undefined) updateFields.localGuardianAddress = body.localGuardianAddress;
    if (body.localGuardianPhoneNumber !== undefined) updateFields.localGuardianPhoneNumber = body.localGuardianPhoneNumber;
    if (body.registrationId !== undefined) updateFields.registrationId = body.registrationId;
    if (body.erpInformation !== undefined) updateFields.erpInformation = body.erpInformation;
    if (body.gender !== undefined) updateFields.gender = body.gender;
    if (body.category !== undefined) updateFields.category = body.category;
    if (body.dob !== undefined) updateFields.dob = body.dob;
    if (body.floorNumber !== undefined) updateFields.floorNumber = body.floorNumber;
    if (body.deviceId !== undefined) updateFields.deviceId = body.deviceId;
    if (body.webAuthnCredentials !== undefined) updateFields.webAuthnCredentials = body.webAuthnCredentials;

    // 🛡️ Preserve Aadhaar-verified fields against student edits via PUT
    const putSession = getAuthSession(request);
    const isPutStaff = isPrivilegedSession(putSession) || putSession?.role === "warden";
    if (!isPutStaff) {
      const existingForPut = await db.students.getById(targetId).catch(() => null);
      if ((existingForPut?.dynamicFields as any)?.aadhaarVerified === true) {
        delete updateFields.name;
        delete updateFields.fatherName;
        delete updateFields.dob;
        delete updateFields.permanentAddress;
        delete updateFields.homePinCode;
        delete updateFields.homeState;
        delete updateFields.gender;
      }
    }

    // 🛡️ STRICT DATABASE UNIQUENESS CHECK
    // Prevents duplicate Student Mobile Number, ERP ID, Registration ID, and Email from mistakenly overwriting another student.
    // Parent mobile numbers (fatherNumber, motherNumber) are deliberately permitted to be identical.
    const { checkStudentUniqueness } = await import("@/lib/studentUniqueness");
    const currentTenantId = await db.getTenantIdOrThrow();
    const uniquenessCheck = await checkStudentUniqueness({
      currentStudentId: targetId,
      tenantId: currentTenantId,
      phoneNumber: updateFields.phoneNumber,
      erpInformation: updateFields.erpInformation,
      email: updateFields.email,
      registrationId: updateFields.registrationId,
    });

    if (uniquenessCheck.hasConflict) {
      return NextResponse.json(
        { error: uniquenessCheck.conflictMessage, field: uniquenessCheck.field },
        { status: 409 }
      );
    }

    const student = await db.students.update(targetId, { $set: updateFields });
    return NextResponse.json({ success: true, student }, { status: 200 });
  } catch (error: any) {
    console.error("Error updating student:", error);
    return NextResponse.json({ error: error.message || "Failed to update student" }, { status: 500 });
  }
}

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const checkValue = searchParams.get("checkValue");
    const checkField = searchParams.get("checkField"); // 'phoneNumber' | 'email' | 'erpInformation'

    if (checkValue && checkField) {
      const query: any = {};
      query[checkField] = checkField === "email" ? checkValue.toLowerCase().trim() : checkValue.trim();
      const existing = await db.students.findOne(query, { minimal: true });
      return NextResponse.json({ exists: !!existing, studentName: existing?.name || null }, { status: 200 });
    }

    const rawFirebaseUID = searchParams.get("firebaseUID");
    const firebaseUID = rawFirebaseUID ? rawFirebaseUID.trim() : null;
    const rawSupabaseId = searchParams.get("supabaseId");
    const supabaseId = rawSupabaseId ? rawSupabaseId.trim() : null;
    const rawEmail = searchParams.get("email");
    const email = rawEmail ? rawEmail.toLowerCase().trim() : null;
    const rawStudentId = searchParams.get("studentId") || searchParams.get("id");
    const studentIdParam = rawStudentId ? rawStudentId.trim() : null;
    const rawRegistrationId = searchParams.get("registrationId");
    const registrationIdParam = rawRegistrationId ? rawRegistrationId.trim() : null;
    const parentPhone = searchParams.get("parentPhone");
    const selectedStudentId = searchParams.get("selectedStudentId");
    const minimal = searchParams.get("minimal") === "true";
    const versionCheck = searchParams.get("versionCheck") === "true";
    const cachedUpdatedAt = searchParams.get("updatedAt");
    const cachedFlagParam = searchParams.get("cachedRequiresFaceRecapture");

    const NO_CACHE_HEADERS = {
      "Cache-Control": "no-store, no-cache, must-revalidate, proxy-revalidate",
      "Pragma": "no-cache",
      "Expires": "0"
    };

    const isNotModified = (student: any) => {
      const sDyn = student?.dynamicFields;
      const serverFlag = Boolean(
        sDyn && typeof sDyn === 'object' && (
          sDyn.requiresFaceRecapture ||
          sDyn.dynamicFields?.requiresFaceRecapture
        ) || (student as any)?.requiresFaceRecapture
      );
      // ⚡ If the student is flagged for face recapture on server, never send notModified (force fresh profile sync)
      if (serverFlag) {
        return false;
      }
      // ⚡ If client cached that it was flagged, but server is now UNFLAGGED, force fresh sync to dismiss student modal!
      if (cachedFlagParam === "true" && !serverFlag) {
        return false;
      }
      if (!versionCheck || !cachedUpdatedAt || !student?.updatedAt) return false;
      const cachedTime = new Date(cachedUpdatedAt).getTime();
      const serverTime = new Date(student.updatedAt).getTime();
      return Math.abs(serverTime - cachedTime) < 1000;
    };

    const enrichStudentOuting = async (stud: any) => {
      if (!stud) return stud;
      const sId = (stud.id || stud._id)?.toString();
      if (!sId) return stud;
      try {
        const openPass = await db.gatePasses.findOne({ studentId: sId, status: "out" });
        if (openPass) {
          stud.studentStatus = "out";
          stud.outingType = classifyOutingBadge(openPass.type);
          stud.leaveReason = openPass.reason;
          stud.leaveFrom = openPass.checkOutIstDate ? `${openPass.checkOutIstDate} ${openPass.checkOutIstTime || ''}` : openPass.checkOutTime;
          stud.leaveTo = (openPass as any).expectedReturnDate || (openPass as any).expectedReturnIstDate || null;
        } else {
          stud.studentStatus = stud.studentStatus || "in";
          stud.outingType = undefined;
        }
      } catch (err) {
        console.warn("Failed to enrich single student outing:", err);
      }
      return stud;
    };

    if (parentPhone) {
      let cleaned = parentPhone.replace(/\D/g, "");
      if (cleaned.length === 12 && cleaned.startsWith("91")) {
        cleaned = cleaned.substring(2);
      }

      const parentSession = getAuthSession(request);
      const parentSessionPhone = (parentSession?.phone || "").replace(/\D/g, "").slice(-10);
      const parentAllowed =
        isPrivilegedSession(parentSession) ||
        (parentSession?.role === "parent" && parentSessionPhone === cleaned.slice(-10));
      if (!parentAllowed) {
        return unauthorizedJson("Parent or staff authentication required", 403);
      }
      
      const tenantId = await getCurrentTenantId();
      if (!tenantId) {
        return NextResponse.json({ error: "Tenant context not found" }, { status: 400 });
      }

      const coreDigits = cleaned.length >= 10 ? cleaned.slice(-10) : cleaned;
      const spaceFormatted = coreDigits.length === 10 ? `${coreDigits.slice(0, 5)} ${coreDigits.slice(5)}` : coreDigits;

      let students = await db.students.list({ search: coreDigits });
      if (!students || students.length === 0) {
        students = await db.students.list({ search: spaceFormatted });
      }

      const cleanDbPhone = (num: string | null | undefined) => {
        if (!num) return "";
        return String(num).replace(/\D/g, "");
      };

      const matchedList = students?.filter((s: any) => {
        const fatherClean = cleanDbPhone(s.fatherNumber);
        const motherClean = cleanDbPhone(s.motherNumber);
        const lgClean = cleanDbPhone(s.localGuardianPhoneNumber);
        return (
          fatherClean.endsWith(coreDigits) ||
          motherClean.endsWith(coreDigits) ||
          lgClean.endsWith(coreDigits)
        );
      }) || [];

      if (matchedList.length === 0) {
        return NextResponse.json({ error: "Student not found for this parent number" }, { status: 404 });
      }

      let student = matchedList[0];
      if (selectedStudentId) {
        const found = matchedList.find((s: any) => s._id === selectedStudentId);
        if (found) {
          student = found;
        }
      }

      const [, tenant] = await Promise.all([
        enrichStudentOuting(student),
        student?.tenantId ? getTenantById(student.tenantId) : Promise.resolve(null),
      ]);
      return NextResponse.json({ 
        student, 
        students: matchedList,
        tenantSlug: tenant?.slug,
        tenantSubscription: tenant ? {
          status: tenant.subscriptionStatus,
          endDate: tenant.subscriptionEndDate,
          createdAt: tenant.createdAt
        } : null
      }, { status: 200 });
    }

    if (firebaseUID || email || studentIdParam || registrationIdParam) {
      let student: any = null;
      if (firebaseUID || email) {
        student = await (db.students as any).findOneFast({ firebaseUID: firebaseUID || undefined, email: email || undefined }, { minimal });
      }
      if (!student && studentIdParam) {
        student = await db.students.getById(studentIdParam);
      }
      if (!student && registrationIdParam) {
        student = await db.students.findOne({ registrationId: registrationIdParam }, { minimal });
      }

      // ⚡ AUTOMATIC REAL UID UPGRADE & LINKING (safe):
      // Only allow unauthenticated upgrade when existing UID is empty/placeholder.
      // Never let an attacker overwrite a real UID just by knowing the email.
      // Only link firebaseUID when student email matches (never let a colliding UID hijack another student)
      if (student && firebaseUID && firebaseUID.trim() && student.firebaseUID !== firebaseUID.trim() && (!email || String(student.email || "").toLowerCase().trim() === email)) {
        const existingUid = String(student.firebaseUID || "").trim();
        const isPlaceholder = !existingUid || existingUid.startsWith("pending_") || existingUid.startsWith("temp_") || existingUid === "undefined";
        const session = getAuthSession(request);
        const mayRelink =
          isPlaceholder ||
          isPrivilegedSession(session) ||
          (session?.role === "student" && session.uid === firebaseUID.trim());
        if (mayRelink) {
          const targetId = student.id || student._id;
          console.log(`🔗 [AUTO_UPGRADE_UID] Upgrading student ${student.name} (${student.email}) from "${student.firebaseUID}" to official UID "${firebaseUID.trim()}"`);
          try {
            await db.students.update(targetId, { firebaseUID: firebaseUID.trim() });
            student.firebaseUID = firebaseUID.trim();
          } catch (linkErr) {
            console.warn("⚠️ [AUTO_UPGRADE_UID] Failed to update UID in DB:", linkErr);
          }
        } else {
          console.warn(`⛔ [AUTO_UPGRADE_UID] Blocked UID overwrite for ${student.email}: existing="${existingUid}" attempted="${firebaseUID.trim()}"`);
        }
      }

      if (!student) {
        return NextResponse.json({ error: "Student not found" }, { status: 404 });
      }
      await enrichStudentOuting(student);

      if (isNotModified(student)) {
        return NextResponse.json({ 
          notModified: true, 
          success: true, 
          studentStatus: student.studentStatus || "in", 
          outingType: student.outingType,
          isProfileLocked: student.isProfileLocked !== undefined ? student.isProfileLocked : true
        }, { status: 200, headers: NO_CACHE_HEADERS });
      }
      const tenant = student.tenantId ? await getTenantById(student.tenantId) : null;
      return NextResponse.json({ 
        student, 
        tenantSlug: tenant?.slug,
        tenantSubscription: tenant ? {
          status: tenant.subscriptionStatus,
          endDate: tenant.subscriptionEndDate,
          createdAt: tenant.createdAt
        } : null
      }, { status: 200, headers: NO_CACHE_HEADERS });
    }

    if (supabaseId) {
      let student = await db.students.findOne({ supabaseId }, { minimal });
      
      // Auto-link fallback: if not found by supabaseId but email is provided
      if (!student && email) {
        console.log(`[Auto-Link] supabaseId search missed. Trying fallback by email: ${email}`);
        student = await db.students.findOne({ email }, { minimal });
        if (student) {
          console.log(`[Auto-Link] Found student by email. Linking to Supabase ID: ${supabaseId}`);
          try {
            await db.students.save(student.firebaseUID, {
              ...student,
              supabaseId,
              authProvider: 'supabase'
            });
            student.supabaseId = supabaseId;
            student.authProvider = 'supabase';
          } catch (linkErr: any) {
            console.error("Failed to auto-link Supabase ID in supabaseId query:", linkErr.message);
          }
        }
      }

      if (!student) {
        return NextResponse.json({ error: "Student not found" }, { status: 404, headers: NO_CACHE_HEADERS });
      }
      await enrichStudentOuting(student);

      if (isNotModified(student)) {
        return NextResponse.json({ 
          notModified: true, 
          success: true, 
          studentStatus: student.studentStatus || "in", 
          outingType: (student as any).outingType,
          isProfileLocked: student.isProfileLocked !== undefined ? student.isProfileLocked : true
        }, { status: 200, headers: NO_CACHE_HEADERS });
      }
      const tenant = student.tenantId ? await getTenantById(student.tenantId) : null;
      return NextResponse.json({ 
        student, 
        tenantSlug: tenant?.slug,
        tenantSubscription: tenant ? {
          status: tenant.subscriptionStatus,
          endDate: tenant.subscriptionEndDate,
          createdAt: tenant.createdAt
        } : null
      }, { status: 200, headers: NO_CACHE_HEADERS });
    }

    if (email) {
      const student = await db.students.findOne({ email }, { minimal });
      if (!student) {
        return NextResponse.json({ error: "Student not found" }, { status: 404, headers: NO_CACHE_HEADERS });
      }

      // Auto-link: if found by email, but supabaseId is missing from DB and provided in query params
      if (supabaseId && !student.supabaseId) {
        console.log(`[Auto-Link] Linking student ${student.email} to Supabase ID: ${supabaseId}`);
        try {
          await db.students.save(student.firebaseUID, {
            ...student,
            supabaseId,
            authProvider: 'supabase'
          });
          student.supabaseId = supabaseId;
          student.authProvider = 'supabase';
        } catch (linkErr: any) {
          console.error("Failed to auto-link Supabase ID in email query:", linkErr.message);
        }
      }

      await enrichStudentOuting(student);

      const tenant = student.tenantId ? await getTenantById(student.tenantId) : null;
      return NextResponse.json({ 
        student, 
        tenantSlug: tenant?.slug,
        tenantSubscription: tenant ? {
          status: tenant.subscriptionStatus,
          endDate: tenant.subscriptionEndDate,
          createdAt: tenant.createdAt
        } : null
      }, { status: 200, headers: NO_CACHE_HEADERS });
    }

    const search = searchParams.get("search");
    const hostelName = searchParams.get("hostelName");
    const collegeName = searchParams.get("collegeName");
    const semester = searchParams.get("semester");
    const branch = searchParams.get("branch");
    const section = searchParams.get("section");
    const requestedLimit = Number.parseInt(searchParams.get("limit") || "", 10);
    const requestedOffset = Number.parseInt(searchParams.get("offset") || "", 10);
    const listLimit = Number.isFinite(requestedLimit) && requestedLimit > 0
      ? Math.min(requestedLimit, 1000)
      : undefined;
    const listOffset = Number.isFinite(requestedOffset) && requestedOffset >= 0
      ? requestedOffset
      : undefined;

    // Roster listing requires staff session (prevents unauthenticated PII dump)
    const listSession = getAuthSession(request);
    if (!listSession || (!isPrivilegedSession(listSession) && listSession.role !== "warden")) {
      return unauthorizedJson("Staff access required to list students", 403);
    }

    // ⚡ BANDWIDTH FIX: Default to lightweight metadata for student lists to eliminate massive Base64 transfer
    const isFullRequested = searchParams.get("full") === "true";
    const light = !isFullRequested;

    const students = await db.students.list(
      { search, hostelName, collegeName, semester, branch, section },
      { light, includeBiometrics: !light, limit: listLimit, offset: listOffset }
    );

    if (light && students.length > 0) {
      try {
        const { prisma } = await import("@/lib/prisma");
        const studentIds = students.map((student: any) => student.id || student._id).filter(Boolean);
        const vectorRows = await prisma.$queryRaw<Array<{ id: string }>>`
          SELECT "_id" AS id
          FROM "students"
          WHERE "_id" IN (${Prisma.join(studentIds)})
            AND cardinality("face_descriptor") > 0
        `;
        const studentsWithVectors = new Set(vectorRows.map((row) => row.id));
        students.forEach((student: any) => {
          student.hasVector = studentsWithVectors.has(student.id || student._id);
        });
      } catch (vectorStatusError) {
        console.warn("Could not load student vector status for list:", vectorStatusError);
        students.forEach((student: any) => {
          student.hasVector = false;
        });
      }
    }

    // ⚡ SYNC STATUS: Ensure 'out' status matches open gate passes for everyone in the list
    let openPasses: any[] = [];
    let activeOutings = new Map<string, string>();
    let syncCount = 0;

    try {
      const studentIds = students.map((s: any) => s._id || s.id).filter(Boolean);

      // ⚡ CONCURRENT EXECUTION: Fetch open passes and active student permissions in parallel
      const [gatePassResult, permsList] = await Promise.all([
        studentIds.length > 0 ? db.gatePasses.list({
          status: "out",
          studentIds,
          ...(hostelName && hostelName !== "all" ? { hostelName } : {})
        }, { limit: studentIds.length, populate: false, skipCount: true }) : Promise.resolve({ records: [] }),
        studentIds.length > 0 ? (async () => {
          try {
            const { prisma } = await import("@/lib/prisma");
            return await prisma.permission.findMany({
              where: {
                studentId: { in: studentIds },
                status: { in: ['allowed', 'approved', 'pending'] }
              },
              select: {
                id: true,
                studentId: true,
                status: true,
                reason: true,
                fromDateTime: true,
                toDateTime: true,
                wardenStatus: true,
                deanStatus: true
              }
            });
          } catch (e) {
            return [];
          }
        })() : Promise.resolve([])
      ]);

      openPasses = gatePassResult.records || [];

      // Create a map of studentId -> outing details for efficient lookup
      const activeOutingMap = new Map<string, any>();
      const permissionsByStudentId = new Map<string, any[]>();
      (permsList || []).forEach((perm: any) => {
        const pSid = typeof perm.studentId === 'object' ? (perm.studentId?._id || perm.studentId?.id) : perm.studentId;
        if (!pSid) return;
        const key = pSid.toString();
        const studentPermissions = permissionsByStudentId.get(key) || [];
        studentPermissions.push(perm);
        permissionsByStudentId.set(key, studentPermissions);
      });
      const nowMs = Date.now();
      openPasses.forEach((p: any) => {
        const sId = typeof p.studentId === 'object' ? (p.studentId?._id || p.studentId?.id) : p.studentId;
        const normalizedType = classifyOutingBadge(p.type);
        const permissionId = p.permissionId || p.permission_id;
        const studentPermissions = sId ? (permissionsByStudentId.get(sId.toString()) || []) : [];
        const matchedActivePerm = studentPermissions.find((perm: any) => {
          const isApproved = ['allowed', 'approved'].includes(String(perm.status || '').toLowerCase()) ||
            ['allowed', 'approved'].includes(String(perm.wardenStatus || '').toLowerCase()) ||
            ['allowed', 'approved'].includes(String(perm.deanStatus || '').toLowerCase());
          if (!isApproved || (permissionId && String(perm.id) !== String(permissionId))) return false;
          const fromMs = perm.fromDateTime ? new Date(perm.fromDateTime).getTime() : 0;
          const toMs = perm.toDateTime ? new Date(perm.toDateTime).getTime() : 0;
          return fromMs > 0 && toMs > 0 && fromMs <= nowMs && nowMs <= toMs;
        });
        const hasApprovedPermission = Boolean(matchedActivePerm);
        const pCheckOutMs = new Date(p.checkOutTime || p.createdAt).getTime();
        const matchedPermForPass = permissionId ? studentPermissions.find((perm: any) => String(perm.id) === String(permissionId)) : null;
        const pLeaveEndMs = matchedPermForPass?.toDateTime ? new Date(matchedPermForPass.toDateTime).getTime() : (p.toDateTime || p.expectedReturnDate ? new Date(p.toDateTime || p.expectedReturnDate).getTime() : 0);
        const isLeavePassExpired = pLeaveEndMs > 0 ? pCheckOutMs > pLeaveEndMs : false;
        const isShortLeavePass =
          isShortLeaveType(p.type) ||
          isShortLeaveType(matchedPermForPass?.requestType) ||
          isShortLeaveType(matchedActivePerm?.requestType);
        const effectiveOutingType = (!isLeavePassExpired && isShortLeavePass)
          ? 'short_leave'
          : (!isLeavePassExpired && (hasApprovedPermission || normalizedType === 'leave'))
            ? 'leave'
            : 'outing';
        const isAnyLeaveType = effectiveOutingType === 'leave' || effectiveOutingType === 'short_leave';

        const passDetails = {
          id: p.id || p._id,
          status: p.status,
          permissionId: permissionId || null,
          hasApprovedPermission,
          outingType: effectiveOutingType,
          reason: isAnyLeaveType ? (p.reason || p.destination || null) : (p.reason || 'Gate Pass (Outing)'),
          checkOutTime: p.checkOutTime || null,
          checkInTime: p.checkInTime || null,
          fromDateTime: isAnyLeaveType ? (p.fromDateTime || (p.checkOutIstDate ? `${p.checkOutIstDate} ${p.checkOutIstTime || ''}` : p.checkOutTime)) : p.checkOutTime,
          toDateTime: isAnyLeaveType ? (p.toDateTime || p.expectedReturnDate || p.expectedReturnIstDate || null) : null,
          checkOutIstDate: p.checkOutIstDate,
          checkOutIstTime: p.checkOutIstTime,
        };
        if (sId) activeOutingMap.set(sId.toString(), passDetails);
        if (p.firebaseUID) activeOutingMap.set(String(p.firebaseUID), passDetails);
        if (p.registrationId) activeOutingMap.set(String(p.registrationId), passDetails);
      });

      students.forEach((s: any) => {
        const sId = (s.id || s._id)?.toString();
        const passInfo = (sId ? activeOutingMap.get(sId) : null) ||
                         (s.firebaseUID ? activeOutingMap.get(String(s.firebaseUID)) : null) ||
                         (s.registrationId ? activeOutingMap.get(String(s.registrationId)) : null);

        // ⚡ DATA CONSISTENCY FIX:
        // Priority 1: If Gatepass says OUT, stay OUT
        if (passInfo) {
          s.studentStatus = "out";
          s.activeGatePass = passInfo;
          s.outingType = passInfo.outingType;
          s.leaveReason = passInfo.reason;
          s.leaveFrom = passInfo.fromDateTime;
          s.leaveTo = passInfo.toDateTime;
          s.checkOutIstDate = passInfo.checkOutIstDate;
          s.checkOutIstTime = passInfo.checkOutIstTime;
          syncCount++;
        } else {
          s.studentStatus = "in";
          s.activeGatePass = null;
          s.outingType = undefined;
          s.leaveReason = undefined;
          s.leaveFrom = undefined;
          s.leaveTo = undefined;
        }

        // ⚡ BANDWIDTH PROTECTION: Only delete raw Base64 data (if any), keep lightweight Cloudflare R2 CDN URLs
        if (s.profilePicture && typeof s.profilePicture === 'string' && s.profilePicture.startsWith('data:')) {
          delete s.profilePicture;
        }
        // ⚡ CRITICAL BANDWIDTH FIX: Never send heavy 128-float face vectors in general student lists!
        s.hasVector = Boolean(Array.isArray(s.faceDescriptor) && s.faceDescriptor.length > 0);
        delete s.faceDescriptor;
        delete s.webAuthnCredentials;
        delete s.deviceHistory;
      });

      // 2. Enrich student leave information from active permissions
      try {
        const permsById = new Map<string, any>();
        (permsList || []).forEach((perm: any) => {
          const pSid = typeof perm.studentId === 'object' ? (perm.studentId?._id || perm.studentId?.id) : perm.studentId;
          if (pSid && !permsById.has(pSid.toString())) {
            permsById.set(pSid.toString(), perm);
          }
        });

        students.forEach((s: any) => {
          const sId = (s.id || s._id)?.toString();
          const perm = sId ? permsById.get(sId) : null;
          if (perm) {
            const permEndMs = perm.toDateTime ? new Date(perm.toDateTime).getTime() : 0;
            if (permEndMs >= nowMs || s.outingType === 'leave') {
              if (perm.fromDateTime) s.leaveFrom = perm.fromDateTime;
              if (perm.toDateTime) s.leaveTo = perm.toDateTime;
              if (perm.reason) s.leaveReason = perm.reason;
              s.permissionStatus = perm.status;
            }
          }
        });
      } catch (permErr) {
        console.warn("⚠️ Permission enrichment failed in list API:", permErr);
      }
    } catch (syncError) {
      console.warn("⚠️ Status sync failed in list API:", syncError);
    }

    return jsonWithEtag(request, {
      success: true,
      students,
      total: students.length,
      debug: {
        syncTotal: openPasses?.length || 0,
        uniqueStudentsOut: activeOutings?.size || 0,
        matchedStudentsInList: typeof syncCount !== 'undefined' ? syncCount : 0
      },
      count: students.length,
    }, 200);
  } catch (error: any) {
    console.error("❌ Error fetching students:", error.message);
    return NextResponse.json(
      { error: error.message || "Failed to fetch students" },
      { status: 500 }
    );
  }
}

