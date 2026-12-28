export const dynamic = "force-dynamic";

import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/dbAdapter";
import { getCurrentTenantId } from "@/lib/tenant";
import { canEditStudent, getAuthSession } from "@/lib/authSession";
import {
  buildVerifiedDynamicFieldsMeta,
  decodeJp2ToJpeg,
  loadUidaiPublicKeys,
  normalizeAadhaarMode,
  signAadhaarVerificationToken,
  verifyAadhaarQr,
} from "@/lib/aadhaarVerify";
import { uploadPhotoToR2 } from "@/lib/r2Storage";
import crypto from "crypto";
import { validators } from "@/lib/validation";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => null);
    if (!body || typeof body !== "object") {
      return NextResponse.json({ status: "retry", message: "Invalid request payload." }, { status: 400 });
    }

    if (body.consent !== true) {
      return NextResponse.json(
        { status: "retry", message: "Please provide consent before verifying your Aadhaar QR code." },
        { status: 400 }
      );
    }

    const qrText = typeof body.qrText === "string" ? body.qrText.trim() : "";
    if (!qrText) {
      return NextResponse.json(
        { status: "retry", message: "QR code data is missing. Please scan or upload a clearer Aadhaar QR image." },
        { status: 400 }
      );
    }

    const tenantId = await getCurrentTenantId();
    const adminSettings = await db.settings.get().catch(() => null);
    const mode = normalizeAadhaarMode((adminSettings?.registrationFieldsConfig as any)?.aadhaarVerificationMode);
    if (mode === "off") {
      return NextResponse.json(
        { status: "disabled", message: "Aadhaar QR verification is currently disabled for this campus." },
        { status: 403 }
      );
    }

    let keys;
    try {
      keys = loadUidaiPublicKeys();
    } catch (certErr: any) {
      console.error("Aadhaar verify:", certErr?.code || "UIDAI_CERT_MISSING");
      return NextResponse.json(
        {
          status: "manual_check",
          code: "UIDAI_CERT_MISSING",
          message: "Aadhaar verification certificate is not configured on the server yet. Please contact the warden/admin.",
        },
        { status: 503 }
      );
    }

    const { student, photoJp2 } = verifyAadhaarQr(qrText, keys);
    const verifiedAtIso = new Date().toISOString();

    const session = getAuthSession(request);
    const emailHint = String(body.email || session?.email || "").trim().toLowerCase();

    // Decode embedded JPEG2000 photo (if present) and store on Cloudflare R2
    let r2PhotoUrl = "";
    let displayPhotoUrl = "";
    if (photoJp2) {
      const jpegBuf = await decodeJp2ToJpeg(photoJp2);
      if (jpegBuf && jpegBuf.length > 0) {
        const keyHash = crypto
          .createHash("sha256")
          .update(`${tenantId || "default"}:${emailHint || student.aadhaarLast4}:${Date.now()}`)
          .digest("hex")
          .slice(0, 16);
        const r2Key = `tenants/${String(tenantId || "default").toLowerCase().replace(/[^a-z0-9-]/g, "")}/aadhaar-photos/${student.aadhaarLast4 || "qr"}_${keyHash}.jpg`;
        try {
          r2PhotoUrl = await uploadPhotoToR2(jpegBuf, r2Key, "image/jpeg");
          displayPhotoUrl = r2PhotoUrl;
        } catch (r2Err: any) {
          console.warn("Aadhaar photo R2 upload skipped:", r2Err?.code || "R2_UNAVAILABLE");
          // Return in-memory data URL for immediate display without writing anything to local disk
          displayPhotoUrl = `data:image/jpeg;base64,${jpegBuf.toString("base64")}`;
        }
      }
    }

    const tokenStudent = r2PhotoUrl ? { ...student, aadhaarPhotoUrl: r2PhotoUrl } : { ...student };
    const responseStudent = displayPhotoUrl ? { ...student, aadhaarPhotoUrl: displayPhotoUrl } : { ...student };

    // If an authenticated existing student is verifying/re-verifying their profile,
    // save verified fields directly on the server (matched by _id, registrationId, or email — never Firebase UID).
    let savedToExistingStudent = false;
    if (session && session.role === "student") {
      let existingStudent: any = null;
      if (session.studentId) {
        existingStudent = await db.students.getById(session.studentId).catch(() => null);
      }
      if (!existingStudent && session.registrationId) {
        existingStudent = await db.students.findOne({ registrationId: session.registrationId }).catch(() => null);
      }
      if (!existingStudent && session.email) {
        existingStudent = await db.students.findOne({ email: session.email.toLowerCase().trim() }).catch(() => null);
      }

      if (existingStudent && canEditStudent(session, existingStudent)) {
        const targetId = String(existingStudent._id || existingStudent.id);
        const serverUpdate: Record<string, any> = {
          dynamicFields: buildVerifiedDynamicFieldsMeta(existingStudent.dynamicFields, tokenStudent, verifiedAtIso),
        };
        if (tokenStudent.name) serverUpdate.name = validators.sanitizeInput(tokenStudent.name);
        if (tokenStudent.fatherName) serverUpdate.fatherName = validators.sanitizeInput(tokenStudent.fatherName);
        if (tokenStudent.dob) {
          const parsedDob = validators.formatDateForDB(tokenStudent.dob);
          if (parsedDob) serverUpdate.dob = parsedDob;
        }
        if (tokenStudent.permanentAddress) {
          const sanitizedAddr = validators.sanitizeInput(tokenStudent.permanentAddress);
          serverUpdate.permanentAddress = sanitizedAddr;
          serverUpdate.homePinCode = sanitizedAddr;
        }
        if (tokenStudent.homeState) serverUpdate.homeState = validators.sanitizeInput(tokenStudent.homeState);
        if (tokenStudent.gender) serverUpdate.dynamicFields.gender = tokenStudent.gender;

        await db.students.update(targetId, serverUpdate);
        savedToExistingStudent = true;
      }
    }

    const aadhaarToken = signAadhaarVerificationToken({
      tenantId: tenantId || "",
      email: emailHint,
      student: tokenStudent,
    });

    return NextResponse.json({
      status: "verified",
      student: responseStudent,
      aadhaarToken,
      verifiedAt: verifiedAtIso,
      savedToExistingStudent,
    });
  } catch (err: any) {
    const code = err?.code || "VERIFY_FAILED";
    // NEVER log raw QR payloads or personal student data
    console.error("Aadhaar verify:", code);

    if (code === "NOT_SECURE_QR" || code === "CORRUPT_QR") {
      return NextResponse.json(
        {
          status: "retry",
          code,
          message: err.message || "Could not read a valid UIDAI Secure QR code.",
        },
        { status: 422 }
      );
    }

    return NextResponse.json(
      {
        status: "manual_check",
        code,
        message: "Could not verify Aadhaar QR digitally. Please try a fresh e-Aadhaar PDF or request warden manual review.",
      },
      { status: 422 }
    );
  }
}
