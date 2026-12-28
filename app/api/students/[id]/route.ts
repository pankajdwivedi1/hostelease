export const dynamic = "force-dynamic";

import { NextRequest, NextResponse } from "next/server";
import { adminAuth } from "@/lib/firebase-admin";
import { db } from "@/lib/dbAdapter";
import { writeAdminAuditLog, writeHostelActivityLog } from "@/lib/auditLog";
import { canEditStudent, getAuthSession, isPrivilegedSession } from "@/lib/authSession";
import { AADHAAR_LOCKED_STUDENT_FIELDS, preserveAadhaarDynamicFields } from "@/lib/aadhaarVerify";

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: studentId } = await params;
    const student = await db.students.getById(studentId);

    if (!student) {
      return NextResponse.json(
        { error: "Student not found" },
        { status: 404 }
      );
    }

    const currentTenantId = await db.getTenantIdOrThrow();
    const session = getAuthSession(request);
    const isPrivileged = isPrivilegedSession(session);
    let isAllowedWarden = false;

    if (!isPrivileged) {
      const isWarden = session?.role === "warden";
      if (isWarden) {
        // 1. Verify student hostel matches warden's authorized hostel
        const studentHostel = String(student.hostelName || "").trim().toLowerCase();
        const authorizedHostels = (session?.hostelNames || []).map(h => h.trim().toLowerCase());

        const isAuthorizedHostel = authorizedHostels.length === 0 || authorizedHostels.includes(studentHostel);
        if (!isAuthorizedHostel) {
          return NextResponse.json(
            { error: "Unauthorized: You can only remove students belonging to your assigned hostel." },
            { status: 403 }
          );
        }

        // 2. Check if allowWardenRemoveStudent is enabled for this hostel or in tenant settings
        const { prisma } = await import("@/lib/prisma");
        const hostelRecord = await prisma.hostel.findFirst({
          where: { tenantId: currentTenantId, name: { equals: student.hostelName, mode: 'insensitive' } }
        });
        const adminSettings = await prisma.adminSettings.findFirst({
          where: { tenantId: currentTenantId }
        });

        const allowRemoval = hostelRecord
          ? Boolean(hostelRecord.allowWardenRemoveStudent)
          : Boolean(adminSettings?.allowWardenRemoveStudent);

        if (!allowRemoval) {
          return NextResponse.json(
            { error: "Action Blocked: Student removal is currently disabled for wardens. Enable 'Allow Warden to Remove Students' in Super Admin." },
            { status: 403 }
          );
        }

        isAllowedWarden = true;
      }
    }

    if (!isPrivileged && !isAllowedWarden) {
      return NextResponse.json({ error: "Administrator or authorized warden access required" }, { status: 403 });
    }

    // Get Firebase UID for deletion from Auth
    const firebaseUID = student.firebaseUID;

    if (firebaseUID) {
      try {
        await adminAuth.deleteUser(firebaseUID);
      } catch (firebaseError: any) {
        console.error("Error deleting user from Firebase Auth:", firebaseError);
        if (firebaseError.code !== "auth/user-not-found") {
          // Continue even if Firebase delete fails but log it
          console.warn("Firebase Auth deletion failed, continuing with DB deletion");
        }
      }
    }

    // ⚡ AUTO-CLOSE ACTIVE GATE PASS: If the student currently has an open gate pass, auto-resolve it so it clears from the live gate screen
    const now = new Date();
    const istTimeStr = now.toLocaleTimeString("en-IN", { timeZone: "Asia/Kolkata", hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: true });
    const istDateStr = `${String(now.getDate()).padStart(2, '0')}-${String(now.getMonth() + 1).padStart(2, '0')}-${now.getFullYear()}`;
    
    await db.gatePasses.updateOne(
      { studentId: studentId, status: "out" },
      {
        status: "auto-resolved",
        checkInTime: now,
        checkInIstTime: istTimeStr,
        checkInIstDate: istDateStr,
        qrTokenUsedIn: "STUDENT_DELETED_AUTO_CLOSE"
      }
    ).catch(() => {});

    // Delete permissions using adapter
    await db.permissions.deleteMany({ studentId: studentId });

    // Perform database-aware deletion
    await db.students.delete(studentId);

    // 📝 AUDIT LOG: Record this sensitive action with complete restorable student snapshot
    const adminEmail = session?.email || session?.phone || "admin";
    const studentSnapshot = {
      ...student,
      deletedAt: new Date().toISOString(),
      deletedBy: adminEmail,
      actionType: 'DELETE',
      isHostelActivity: true
    };
    delete (studentSnapshot as any).faceDescriptor;
    delete (studentSnapshot as any).webAuthnCredentials;
    delete (studentSnapshot as any).deviceHistory;

    writeAdminAuditLog({
      action: "STUDENT_DELETED",
      entityType: "student",
      entityId: studentId,
      entityName: student.name || "Unknown Student",
      details: studentSnapshot,
      performedBy: adminEmail,
    }).catch(console.error); // fire-and-forget

    // 📝 LOG ACTIVITY
    try {
      await writeHostelActivityLog({
        hostelName: student.hostelName,
        actionType: 'DELETE',
        studentName: student.name || "Unknown Student",
        erpId: student.erpInformation || "N/A",
        operator: adminEmail,
        changeSummary: "Student removed from hostel roster",
      });
    } catch (logErr) {
      console.error("Failed to write hostel activity log for delete:", logErr);
    }

    return NextResponse.json(
      { success: true, message: "Student deleted successfully" },
      { status: 200 }
    );
  } catch (error: any) {
    console.error("Error deleting student:", error);
    return NextResponse.json(
      { error: error.message || "Failed to delete student" },
      { status: 500 }
    );
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    // ⚡ NEXT.js 15+ Compatibility: params is a Promise
    const { id: studentId } = await params;
    const body = await request.json();
    console.log(`PATCH Action [${body.action || "update"}] for student: ${studentId}`);

    if (!studentId) {
      return NextResponse.json({ error: "Student ID is required" }, { status: 400 });
    }

    const student = await db.students.getById(studentId);
    if (!student) return NextResponse.json({ error: "Student not found" }, { status: 404 });
    const currentTenantId = await db.getTenantIdOrThrow();
    const session = getAuthSession(request);

    if (!canEditStudent(session, student)) {
      return NextResponse.json({ error: "You are not authorized to update this student" }, { status: 403 });
    }

    if (session?.role === "warden") {
      const { prisma } = await import("@/lib/prisma");
      const hostelRecord = await prisma.hostel.findFirst({
        where: { tenantId: currentTenantId, name: { equals: student.hostelName, mode: 'insensitive' } }
      });
      const adminSettings = await prisma.adminSettings.findFirst({
        where: { tenantId: currentTenantId }
      });
      const allowEdit = hostelRecord
        ? Boolean(hostelRecord.allowWardenEditProfile)
        : Boolean(adminSettings?.allowWardenEditProfile);

      if (!allowEdit) {
        return NextResponse.json(
          { error: "Action Blocked: Student profile editing is currently disabled for wardens. Enable 'Allow Warden to Edit Profiles' in Super Admin." },
          { status: 403 }
        );
      }
    }

    if (session?.role === "student") {
      const permittedStudentFields = new Set([
        "name", "email", "gender", "phoneNumber", "phone_number", "dob", "category", "fatherName", "father_name",
        "fatherNumber", "father_number", "motherName", "mother_name", "motherNumber", "mother_number",
        "permanentAddress", "permanent_address", "homePinCode", "home_pin_code", "homeState", "home_state",
        "erpInformation", "erpId", "erp_id", "joiningDate", "joining_date", "branch", "collegeName",
        "college_name", "year", "semester", "section", "floorNumber", "floor_number", "localGuardianAddress",
        "local_guardian_address", "localGuardianPhoneNumber", "local_guardian_phone_number", "profilePicture",
        "profile_picture", "faceDescriptor", "face_descriptor", "dynamicFields", "dynamic_fields",
        "registrationId", "registration_id",
      ]);
      const restrictedStudentFields = new Set([
        "hostelName", "hostel_name", "roomNumber", "room_number", "deviceId", "device_id",
        "deviceResetCount", "device_reset_count", "deviceHistory", "device_history",
        "webAuthnCredentials", "web_authn_credentials", "studentStatus", "student_status",
        "isProfileLocked", "is_profile_locked", "tenantId", "tenant_id", "role", "isAdmin",
        "firebaseUID", "firebase_uid", "supabaseId", "supabase_id",
      ]);
      const bodyKeys = Object.keys(body);
      const unknownKeys = bodyKeys.filter((key) => {
        if (restrictedStudentFields.has(key)) return true;
        if (permittedStudentFields.has(key)) return false;
        if (key.startsWith("custom_")) return false;
        return true;
      });
      if (unknownKeys.length > 0) {
        // Also allow any non-restricted field explicitly enforced for this student's hostel
        const studentHostel = String(student.hostelName || "").trim();
        let activeEnforcedKeys = new Set<string>();
        if (studentHostel) {
          const rules = await db.fieldEnforcement.find({
            hostelName: { $regex: `^${studentHostel}$` }
          }).catch(() => []);
          const activeRule = (rules || []).find((r: any) =>
            r.isActive && String(r.hostelName || "").trim().toLowerCase() === studentHostel.toLowerCase()
          );
          if (activeRule && Array.isArray(activeRule.enforcedFields)) {
            activeEnforcedKeys = new Set(
              activeRule.enforcedFields.map((f: any) => String(f.fieldId || "")).filter(Boolean)
            );
          }
        }
        const stillDisallowed = unknownKeys.some(
          (key) => restrictedStudentFields.has(key) || !activeEnforcedKeys.has(key)
        );
        if (stillDisallowed) {
          return NextResponse.json({ error: "Students may only update editable profile fields" }, { status: 403 });
        }
      }

      // 🛡️ AADHAAR LOCK ENFORCEMENT: Students cannot overwrite Aadhaar-verified identity fields
      // or spoof server-controlled dynamicFields.aadhaar* keys.
      const existingDyn = (student.dynamicFields && typeof student.dynamicFields === "object") ? student.dynamicFields : {};
      if (body.dynamicFields && typeof body.dynamicFields === "object") {
        body.dynamicFields = preserveAadhaarDynamicFields(body.dynamicFields, existingDyn);
      }
      if ((existingDyn as any).aadhaarVerified === true) {
        for (const lockedKey of AADHAAR_LOCKED_STUDENT_FIELDS) {
          if (lockedKey in body) {
            delete body[lockedKey];
          }
        }
        if (body.dynamicFields && typeof body.dynamicFields === "object" && (existingDyn as any).gender) {
          body.dynamicFields.gender = (existingDyn as any).gender;
        }
      }
    }
    if (session?.role === "warden" && ["hostelName", "hostel_name", "deviceId", "device_id", "webAuthnCredentials", "web_authn_credentials", "faceDescriptor", "face_descriptor", "studentStatus", "student_status"].some((key) => key in body)) {
      return NextResponse.json({ error: "Wardens cannot change hostel assignment, device, biometric credentials, or attendance status through this route" }, { status: 403 });
    }

    // ⚡ SYNC WITH FIREBASE AUTH: If email is being updated, we MUST update it in Firebase too
    if (body.email) {
      try {
        const firebaseUID = student.firebaseUID;
        const currentEmail = student.email;

        if (firebaseUID && body.email.toLowerCase() !== currentEmail?.toLowerCase()) {
          console.log(`[AUTH_SYNC] Updating email in Firebase for ${firebaseUID} to ${body.email}`);
          await adminAuth.updateUser(firebaseUID, {
            email: body.email.toLowerCase(),
          });
        }
      } catch (authError: any) {
        console.error("❌ Firebase Auth update failed:", authError);
      }
    }

    // 🎓 ERP ID VALIDATION & AUTO-SYNC (Bypassed for Admins & Guest accounts)
    const isAdminRequest = isPrivilegedSession(session) || session?.role === "warden";

    const incomingErp = body.erpInformation || body.erpId || body.erp_id;
    if (incomingErp && typeof incomingErp === 'string') {
      const isGuestOrAdmin = isAdminRequest || student?.registrationId?.toUpperCase().startsWith("GUEST") || (student as any)?.role === "admin" || (student as any)?.isAdmin;

      const { validateErpId } = await import("@/lib/erpValidation");
      const validation = validateErpId(incomingErp, student?.collegeName || (student as any)?.college, { isAdmin: isGuestOrAdmin });
      if (!isGuestOrAdmin && !validation.isValid) {
        return NextResponse.json({ error: validation.error }, { status: 400 });
      }
      body.erpInformation = validation.cleanedValue;
      body.erpId = validation.cleanedValue;
      body.erp_id = validation.cleanedValue;
    }

    // 🛡️ STRICT DATABASE UNIQUENESS CHECK
    // Prevents duplicate Student Mobile Number, ERP ID, Registration ID, and Email from mistakenly overwriting or colliding with another student.
    // Parent mobile numbers (fatherNumber, motherNumber) are deliberately permitted to be identical.
    const { checkStudentUniqueness } = await import("@/lib/studentUniqueness");
    const uniquenessCheck = await checkStudentUniqueness({
      currentStudentId: studentId,
      tenantId: currentTenantId,
      phoneNumber: body.phoneNumber || body.phone_number,
      erpInformation: body.erpInformation || body.erpId || body.erp_id,
      email: body.email,
      registrationId: body.registrationId || body.registration_id,
    });

    if (uniquenessCheck.hasConflict) {
      return NextResponse.json(
        { error: uniquenessCheck.conflictMessage, field: uniquenessCheck.field },
        { status: 409 }
      );
    }

    // ✅ NEW: Extract any non-standard fields (custom dynamic fields) and merge them into dynamicFields
    const standardFields = new Set([
      'firebaseUID', 'firebase_uid', 'name', 'email', 'phoneNumber', 'phone_number',
      'hostelName', 'hostel_name', 'roomNumber', 'room_number', 'profilePicture', 'profile_picture',
      'studentStatus', 'student_status', 'supabaseId', 'supabase_id', 'tenantId', 'tenant_id',
      'dob', 'category', 'fatherName', 'father_name', 'fatherNumber', 'father_number',
      'motherName', 'mother_name', 'motherNumber', 'mother_number', 'permanentAddress', 'permanent_address',
      'homePinCode', 'home_pin_code', 'homeState', 'home_state', 'erpInformation', 'erp_id',
      'joiningDate', 'joining_date', 'branch', 'collegeName', 'college_name', 'year', 'semester',
      'section', 'floorNumber', 'floor_number', 'localGuardianAddress', 'local_guardian_address',
      'localGuardianPhoneNumber', 'local_guardian_phone_number', 'registrationId', 'registration_id',
      'createdByErpId', 'created_by_erp_id', 'deviceId', 'device_id', 'deviceResetCount', 'device_reset_count',
      'deviceHistory', 'device_history', 'isProfileLocked', 'is_profile_locked', 'faceDescriptor', 'face_descriptor',
      'thumbImpressionId', 'thumb_impression_id', 'attendanceMode', 'attendance_mode',
      'webAuthnCredentials', 'web_authn_credentials', 'lastCheckInLocation', 'last_check_in_location',
      'authProvider', 'auth_provider', 'action', 'dynamicFields', 'dynamic_fields'
    ]);

    const customKeys = Object.keys(body).filter(key => !standardFields.has(key));
    if (customKeys.length > 0 || body.dynamicFields) {
      try {
        console.log(`[DynamicFields] Processing dynamic fields updates. Custom keys: ${customKeys.join(', ')}`);
        const student = await db.students.getById(studentId);
        const currentDynamicFields = student?.dynamicFields || {};
        const clientDynamicFields = body.dynamicFields || {};
        const mergedDynamicFields = { 
          ...currentDynamicFields, 
          ...clientDynamicFields 
        };
        
        customKeys.forEach(key => {
          mergedDynamicFields[key] = body[key];
          delete body[key];
        });
        
        body.dynamicFields = session?.role === "student"
          ? preserveAadhaarDynamicFields(mergedDynamicFields, currentDynamicFields)
          : mergedDynamicFields;
      } catch (err: any) {
        console.error("❌ Failed to process dynamic fields update:", err);
      }
    }

    // 🛡️ ANTI-SPOOF GATEKEEPER: Run in-process MiniFASNetV2 ONNX neural check on updated photo
    if (body.profilePicture && (body.profilePicture.startsWith("data:image/") || body.profilePicture.startsWith("data:"))) {
      try {
        const { verifyFaceAndLivenessServer } = await import("@/lib/serverAntiSpoof");
        const livenessCheck = await verifyFaceAndLivenessServer({
          liveImage: body.profilePicture,
          clientDescriptor: Array.isArray(body.faceDescriptor) ? body.faceDescriptor : undefined,
          box: body.box && typeof body.box === "object" ? body.box : undefined
        });
        delete body.box;

        if (livenessCheck.isSpoof) {
          console.warn(`🛑 [Student Update Blocked] Presentation attack rejected for student ${studentId}: ${livenessCheck.reason}`);
          return NextResponse.json(
            { error: `Photo Update Rejected: ${livenessCheck.reason}. You must capture a real physical face in person.` },
            { status: 422 }
          );
        }
      } catch (spoofErr: any) {
        console.warn("⚠️ [Student Update] Anti-spoof server check warning:", spoofErr.message);
      }
    }

    // ✅ Save updated profile picture directly to Cloudflare R2 CDN ($0 Railway egress)
    if (body.profilePicture && (body.profilePicture.startsWith("data:image/") || body.profilePicture.startsWith("data:"))) {
      try {
        const student = await db.students.getById(studentId);
        const firebaseUID = student?.firebaseUID || studentId;
        const tenantId = student?.tenantId || "default";
        
        const { saveFileToRailway } = await import("@/lib/fileStorage");
        const filename = `${firebaseUID}_${Date.now()}`;
        const savedUrl = await saveFileToRailway(body.profilePicture, `profile-pictures/${tenantId}`, filename);
        if (savedUrl) {
          body.profilePicture = savedUrl;
        }
        console.log(`[Storage] Saved updated profile picture to R2 for ${filename} -> ${body.profilePicture}`);
      } catch (err: any) {
        console.warn("❌ Failed to save updated profile picture to R2:", err.message);
      }
    }


    // 🔒 If profile picture is updated with a valid faceDescriptor, immediately stop and clear enforcement
    const isNewPhotoUpload = typeof body.profilePicture === 'string' && (body.profilePicture.startsWith("data:image/") || body.profilePicture.startsWith("data:"));

    if (isNewPhotoUpload && Array.isArray(body.faceDescriptor) && body.faceDescriptor.length >= 68) {
      const currentDyn = typeof body.dynamicFields === 'object' && body.dynamicFields !== null 
        ? { ...body.dynamicFields } 
        : (typeof (await db.students.getById(studentId))?.dynamicFields === 'object' ? { ...(await db.students.getById(studentId))?.dynamicFields } : {});
      currentDyn.requiresFaceRecapture = false;
      body.dynamicFields = currentDyn;
      console.log(`✅ [Face Recapture Complete] Cleared requiresFaceRecapture for ${studentId}`);
    } else if (isNewPhotoUpload && (!body.faceDescriptor || !Array.isArray(body.faceDescriptor) || body.faceDescriptor.length === 0)) {
      body.faceDescriptor = [];
      console.log(`🔒 [Option A Enforcement] New profile picture uploaded for ${studentId}. Cleared old faceDescriptor vector array.`);
    } else if (body.faceDescriptor === undefined) {
      // 🛡️ CRITICAL PRESERVATION: If faceDescriptor was not part of this update (e.g. warden updated ERP ID or room),
      // DO NOT overwrite or delete the existing faceDescriptor in the database!
      delete body.faceDescriptor;
    }

    // Fetch previous student state before updating for field-level change tracking
    const previousStudent = await db.students.getById(studentId);

    // Use the Database Adapter for a database-aware update (Mongo/Supabase)
    const updatedStudent = await db.students.update(studentId, body);

    if (!updatedStudent) {
      return NextResponse.json({ error: "Student not found" }, { status: 404 });
    }

    const response = NextResponse.json({ success: true, student: updatedStudent }, { status: 200 });

    const adminHeader = request.headers.get("x-admin-email") || request.headers.get("x-warden-username");
    const isOperatorAdmin = Boolean(adminHeader || body.isAdmin || body.operator || isAdminRequest);
    const operator = isOperatorAdmin ? (adminHeader || body.operator || "admin") : "Self (Student)";
    const adminEmail = isOperatorAdmin ? operator : "Self (Student)";

    // 🔓 DEVICE RESET: If admin resets a student's device, we MUST also clear the
    // browser-side 'trusted_device_owner' cookie so the student can re-register freely.
    if (body.action === "resetDevice") {
      const student = await db.students.getById(studentId);
      const updateData = {
        deviceId: null,
        webAuthnCredentials: [], // Also clear biometric if used
        isProfileLocked: false,  // Unlock profile so they can register new device
        deviceResetCount: (student?.deviceResetCount || 0) + 1,
        deviceHistory: [
          ...((student as any)?.deviceHistory || []),
          { 
            deviceId: student?.deviceId || "none", 
            action: "reset_by_admin", 
            timestamp: new Date().toISOString() 
          }
        ]
      };
      
      await db.students.update(studentId, updateData);
      console.log(`🔓 [DEVICE_RESET] Cleared device mapping for student: ${studentId}`);

      // 🚨 Dispatch Dean Security Alert if device has been reset multiple times
      if (updateData.deviceResetCount >= 2) {
        try {
          import("@/lib/pushNotification").then(({ sendPushNotification }) => {
            sendPushNotification("admin", "dean", "deanSecurityAlert", {
              title: "⚠️ Security Alert: High Device Reset Count",
              body: `Student ${updatedStudent?.name || student?.name || "Student"} has had their device mapping reset ${updateData.deviceResetCount} times.`,
              url: "/admin/students"
            }).catch(() => {});
          });
        } catch (e) {}
      }

      // 📝 AUDIT LOG: device reset
      writeAdminAuditLog({
        action: "STUDENT_DEVICE_RESET",
        entityType: "student",
        entityId: studentId,
        entityName: updatedStudent?.name || "Unknown",
        details: { resetAt: new Date().toISOString() },
        performedBy: adminEmail,
      }).catch(console.error);

      response.cookies.set('trusted_device_owner', '', {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        maxAge: 0, // Immediately expire the cookie → browser deletes it
        path: '/'
      });
    }

    const hasProfileFields = Boolean(
      body.name !== undefined ||
      body.erpInformation !== undefined ||
      body.erpId !== undefined ||
      body.roomNumber !== undefined ||
      body.phoneNumber !== undefined ||
      body.email !== undefined ||
      body.fatherName !== undefined ||
      body.fatherNumber !== undefined ||
      body.motherName !== undefined ||
      body.motherNumber !== undefined ||
      body.permanentAddress !== undefined ||
      body.collegeName !== undefined ||
      body.branch !== undefined ||
      body.year !== undefined ||
      body.semester !== undefined ||
      body.floorNumber !== undefined ||
      body.profilePicture !== undefined ||
      body.category !== undefined ||
      body.dob !== undefined ||
      body.dynamicFields !== undefined
    );

    if (body.action !== "resetDevice") {
      if (body.isProfileLocked !== undefined && !hasProfileFields) {
        // 📝 AUDIT LOG: dedicated profile lock/unlock toggle
        writeAdminAuditLog({
          action: body.isProfileLocked ? "STUDENT_PROFILE_LOCKED" : "STUDENT_PROFILE_UNLOCKED",
          entityType: "student",
          entityId: studentId,
          entityName: updatedStudent?.name || "Unknown",
          details: { changedAt: new Date().toISOString() },
          performedBy: adminEmail,
        }).catch(console.error);
      } else if (body.studentStatus && !hasProfileFields) {
        // 📝 AUDIT LOG: dedicated status change
        writeAdminAuditLog({
          action: "STUDENT_STATUS_CHANGED",
          entityType: "student",
          entityId: studentId,
          entityName: updatedStudent?.name || "Unknown",
          details: { newStatus: body.studentStatus, changedAt: new Date().toISOString() },
          performedBy: adminEmail,
        }).catch(console.error);
      }

      // Write general edit audit log (Dean/Warden profile edits)
      if (isOperatorAdmin && (hasProfileFields || (!body.action && body.isProfileLocked === undefined && !body.studentStatus))) {
        writeAdminAuditLog({
          action: "STUDENT_EDITED",
          entityType: "student",
          entityId: studentId,
          entityName: updatedStudent?.name || "Unknown",
          details: { editedAt: new Date().toISOString() },
          performedBy: adminEmail,
        }).catch(console.error);

        // 📝 Compute exact field-level diffs
        const diffs: string[] = [];
        if (body.roomNumber !== undefined && String(body.roomNumber).trim() !== String(previousStudent?.roomNumber || "").trim()) {
          diffs.push(`Room: ${previousStudent?.roomNumber || 'None'} → ${body.roomNumber}`);
        }
        const incomingErp = body.erpInformation || body.erpId || body.erp_id;
        if (incomingErp !== undefined && String(incomingErp).trim() !== String(previousStudent?.erpInformation || "").trim()) {
          diffs.push(`ERP ID: ${previousStudent?.erpInformation || 'None'} → ${incomingErp}`);
        }
        if (body.name !== undefined && String(body.name).trim() !== String(previousStudent?.name || "").trim()) {
          diffs.push(`Name: ${previousStudent?.name || 'None'} → ${body.name}`);
        }
        if (body.phoneNumber !== undefined && String(body.phoneNumber).trim() !== String(previousStudent?.phoneNumber || "").trim()) {
          diffs.push(`Phone: ${previousStudent?.phoneNumber || 'None'} → ${body.phoneNumber}`);
        }
        if (body.hostelName !== undefined && String(body.hostelName).trim() !== String(previousStudent?.hostelName || "").trim()) {
          diffs.push(`Hostel: ${previousStudent?.hostelName || 'None'} → ${body.hostelName}`);
        }
        if (body.floorNumber !== undefined && String(body.floorNumber).trim() !== String(previousStudent?.floorNumber || "").trim()) {
          diffs.push(`Floor: ${previousStudent?.floorNumber || 'None'} → ${body.floorNumber}`);
        }
        if (body.branch !== undefined && String(body.branch).trim() !== String(previousStudent?.branch || "").trim()) {
          diffs.push(`Branch: ${previousStudent?.branch || 'None'} → ${body.branch}`);
        }
        if (body.year !== undefined && String(body.year).trim() !== String(previousStudent?.year || "").trim()) {
          diffs.push(`Year: ${previousStudent?.year || 'None'} → ${body.year}`);
        }
        if (body.semester !== undefined && String(body.semester).trim() !== String(previousStudent?.semester || "").trim()) {
          diffs.push(`Semester: ${previousStudent?.semester || 'None'} → ${body.semester}`);
        }
        if (body.fatherName !== undefined && String(body.fatherName).trim() !== String(previousStudent?.fatherName || "").trim()) {
          diffs.push(`Father Name: ${previousStudent?.fatherName || 'None'} → ${body.fatherName}`);
        }
        if (body.fatherNumber !== undefined && String(body.fatherNumber).trim() !== String(previousStudent?.fatherNumber || "").trim()) {
          diffs.push(`Father Phone: ${previousStudent?.fatherNumber || 'None'} → ${body.fatherNumber}`);
        }
        if (body.motherName !== undefined && String(body.motherName).trim() !== String(previousStudent?.motherName || "").trim()) {
          diffs.push(`Mother Name: ${previousStudent?.motherName || 'None'} → ${body.motherName}`);
        }
        if (body.motherNumber !== undefined && String(body.motherNumber).trim() !== String(previousStudent?.motherNumber || "").trim()) {
          diffs.push(`Mother Phone: ${previousStudent?.motherNumber || 'None'} → ${body.motherNumber}`);
        }
        if (body.collegeName !== undefined && String(body.collegeName).trim() !== String(previousStudent?.collegeName || "").trim()) {
          diffs.push(`College: ${previousStudent?.collegeName || 'None'} → ${body.collegeName}`);
        }
        if (body.permanentAddress !== undefined && String(body.permanentAddress).trim() !== String(previousStudent?.permanentAddress || "").trim()) {
          diffs.push(`Address updated`);
        }
        if (body.profilePicture !== undefined && body.profilePicture !== previousStudent?.profilePicture) {
          diffs.push(`Photo updated`);
        }
        const changeSummary = diffs.length > 0 ? diffs.join(", ") : "Profile details updated";

        // 📝 LOG ACTIVITY (Dean/Warden edits)
        try {
          await writeHostelActivityLog({
            hostelName: updatedStudent.hostelName,
            actionType: 'UPDATE',
            studentName: updatedStudent.name || "Unknown Student",
            erpId: updatedStudent.erpInformation || "N/A",
            operator: adminEmail,
            changeSummary,
          });
        } catch (logErr) {
          console.error("Failed to write hostel activity log for update:", logErr);
        }
      }
    }

    return response;

  } catch (error: any) {
    console.error("❌ BACKEND PATCH ERROR:", error);
    return NextResponse.json(
      { error: error.message || "Internal Server Error during PATCH" },
      { status: 500 }
    );
  }
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const resolvedParams = await (params as any);
    const rawId = resolvedParams.id;
    const studentId = decodeURIComponent(rawId || '').trim();
    let student = await db.students.getById(studentId);

    if (!student) {
      student = await db.students.findOne({
        _id: studentId,
        firebaseUID: studentId,
        registrationId: studentId,
        erpId: studentId,
        phoneNumber: studentId,
        email: studentId,
        name: studentId
      });
    }

    if (!student) {
      return NextResponse.json(
        { error: "Student not found" },
        { status: 404 }
      );
    }

    // Fast lookup for latest gate pass history using skipCount
    let lastOuting = null;
    const studentDbId = (student.id || student._id || "").toString();
    try {
      let historyRes = await db.gatePasses.list(
        { studentId: studentDbId },
        { limit: 1, sortField: 'checkOutTime', sortOrder: 'desc', skipCount: true }
      );
      if ((!historyRes?.records || historyRes.records.length === 0) && student.registrationId) {
        try {
          historyRes = await db.gatePasses.list(
            { registrationId: student.registrationId },
            { limit: 1, sortField: 'checkOutTime', sortOrder: 'desc', skipCount: true }
          );
        } catch (e) {}
      }
      if (historyRes?.records && historyRes.records.length > 0) {
        lastOuting = historyRes.records[0];
        if (student.studentStatus === 'out' && (lastOuting.status === 'out' || lastOuting.action === 'CHECK_OUT')) {
          student.studentStatus = 'out';
        }
      }
    } catch (e) {
      console.warn("Could not fetch last outing for student:", e);
    }

    // Check if the current/latest outing is genuine Home-Leave or a normal Gate-Pass Outing
    const lastOutingType = String((lastOuting as any)?.type || (lastOuting as any)?.requestType || '').toLowerCase().trim();
    const isOutingGatePass = lastOuting && (lastOutingType === 'outing' || lastOutingType === 'gatepass' || lastOutingType === 'gate-pass' || lastOutingType === 'pass');
    const isOutingHomeLeave = lastOuting && (lastOutingType.includes('leave') || lastOutingType === 'hleave');
    const studentDynamicLeave = (student as any)?.dynamicFields?.outingType === 'leave' || !!(student as any)?.dynamicFields?.leaveTo;

    if (isOutingGatePass && !studentDynamicLeave) {
      // ⚡ STRICT RULE: For students on regular GATE-PASS (outing), do NOT attach old expired leaves
      const s = student as any;
      s.outingType = (lastOuting as any)?.type || 'GATE-PASS';
      s.leaveFrom = null;
      s.leaveTo = null;
      s.leaveReason = null;
      if (lastOuting) {
        lastOuting = {
          ...lastOuting,
          type: (lastOuting as any).type || 'GATE-PASS',
          fromDateTime: null,
          toDateTime: null,
          expectedReturnDate: null,
          reason: null
        };
      }
    } else if (isOutingHomeLeave || (student.studentStatus === 'out' && studentDynamicLeave)) {
      // ⚡ HOME-LEAVE: Look up active leave permission or student dynamicFields
      try {
        const s = student as any;
        s.outingType = (lastOuting as any)?.type || 'HOME-LEAVE';
        s.leaveFrom = s.dynamicFields?.leaveFrom || (lastOuting as any)?.fromDateTime || (lastOuting as any)?.checkOutTime || null;
        s.leaveTo = s.dynamicFields?.leaveTo || (lastOuting as any)?.toDateTime || (lastOuting as any)?.expectedReturnDate || null;
        s.leaveReason = s.dynamicFields?.leaveReason || (lastOuting as any)?.reason || null;

        let permRes = await db.permissions.list(
          { studentId: studentDbId },
          { limit: 5 } as any
        );
        let perms = Array.isArray(permRes) ? permRes : (permRes?.records || (permRes as any)?.permissions || []);
        if (perms.length === 0 && student.registrationId) {
          try {
            const fallbackPermRes = await db.permissions.list(
              { registrationId: student.registrationId },
              { limit: 5 } as any
            );
            perms = Array.isArray(fallbackPermRes) ? fallbackPermRes : (fallbackPermRes?.records || (fallbackPermRes as any)?.permissions || []);
          } catch (e) {}
        }

        const activeLeavePerm = perms.find((p: any) => {
          const t = String(p.requestType || '').toLowerCase();
          return (t.includes('leave') || t === 'hleave') && p.status !== 'cancelled' && p.status !== 'rejected';
        });

        if (activeLeavePerm) {
          const genuineReason = activeLeavePerm.reason || s.dynamicFields?.leaveReason || (lastOuting as any)?.reason || null;
          s.leaveFrom = activeLeavePerm.fromDateTime || s.leaveFrom || s.dynamicFields?.leaveFrom || null;
          s.leaveTo = activeLeavePerm.toDateTime || s.leaveTo || s.dynamicFields?.leaveTo || null;
          s.leaveReason = genuineReason;
          s.permissionStatus = activeLeavePerm.status;

          if (lastOuting) {
            lastOuting = {
              ...lastOuting,
              fromDateTime: s.leaveFrom,
              toDateTime: s.leaveTo,
              expectedReturnDate: s.leaveTo,
              reason: genuineReason,
            };
          }
        }
      } catch (e) {
        console.warn("Could not fetch leave permission for student:", e);
      }
    } else {
      // Inside student or no active leave
      const s = student as any;
      if (lastOuting) {
        s.outingType = (lastOuting as any).type || 'outing';
        s.leaveFrom = null;
        s.leaveTo = null;
        s.leaveReason = null;
      }
    }

    return NextResponse.json({ success: true, student, lastOuting }, { status: 200 });
  } catch (error: any) {
    console.error("Error fetching student:", error);
    return NextResponse.json(
      { error: error.message || "Failed to fetch student" },
      { status: 500 }
    );
  }
}
