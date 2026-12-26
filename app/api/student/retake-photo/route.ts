import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/dbAdapter";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
    try {
        const body = await req.json();
        const { studentId, registrationId, email, firebaseUID, profilePicture, faceDescriptor, faceDescriptor512, faceFivePoints, faceFivePointsDims } = body;

        if (!studentId && !registrationId && !email && !firebaseUID) {
            return NextResponse.json({ success: false, error: "Registration ID, Email, or Student ID is required" }, { status: 400 });
        }

        if (!profilePicture || typeof profilePicture !== 'string' || profilePicture.length < 100) {
            return NextResponse.json({ success: false, error: "Valid live profile picture is required" }, { status: 400 });
        }

        // 🛡️ ANTI-SPOOF CHECK: Block digital screens, mobile gallery photos, and paper cutouts
        const { verifyFaceAndLivenessServer } = await import("@/lib/serverAntiSpoof");
        const liveness = await verifyFaceAndLivenessServer({ liveImage: profilePicture });
        if (liveness.isSpoof) {
            console.warn("❌ Registration Photo Rejected (Spoof):", liveness.reason);
            return NextResponse.json({
                success: false,
                error: `Photo Rejected: ${liveness.reason}. You must capture a real physical face in person.`
            }, { status: 400 });
        }

        if (!faceDescriptor || !Array.isArray(faceDescriptor) || faceDescriptor.length < 128) {
            return NextResponse.json({ success: false, error: "Valid 128-dimensional face embedding is required" }, { status: 400 });
        }

        // Fetch current student primarily by registrationId or email (User requirement: never depend on firebaseUID)
        let student: any = null;
        if (registrationId && typeof registrationId === "string" && registrationId.trim()) {
            const regClean = registrationId.trim().toUpperCase();
            student = await db.students.findOne({ registrationId: regClean });
            if (!student) {
                student = await db.students.findOne({ registrationId: registrationId.trim() });
            }
        }
        if (!student && email && typeof email === "string" && email.trim()) {
            const emailClean = email.trim().toLowerCase();
            student = await db.students.findOne({ email: emailClean });
            if (!student) {
                student = await db.students.findOne({ email: email.trim() });
            }
        }
        if (!student && studentId && typeof studentId === "string" && studentId.trim()) {
            student = await db.students.getById(studentId);
            if (!student) {
                student = await db.students.findOne({ registrationId: studentId.trim().toUpperCase() }) ||
                          await db.students.findOne({ email: studentId.trim().toLowerCase() });
            }
        }
        if (!student && firebaseUID) {
            student = await db.students.findOne({ firebaseUID });
        }
        if (!student) {
            return NextResponse.json({ success: false, error: "Student profile not found" }, { status: 404 });
        }

        const dynamicFields = typeof student.dynamicFields === 'object' && student.dynamicFields !== null 
            ? { ...student.dynamicFields } 
            : {};

        // Explicitly clear the enforcement retake flag upon successful capture
        dynamicFields.requiresFaceRecapture = false;
        if (dynamicFields.dynamicFields && typeof dynamicFields.dynamicFields === 'object') {
            dynamicFields.dynamicFields = {
                ...dynamicFields.dynamicFields,
                requiresFaceRecapture: false
            };
        }

        let finalProfilePicture = profilePicture;
        if (profilePicture && (profilePicture.startsWith("data:image/") || profilePicture.startsWith("data:"))) {
            try {
                const { saveFileToRailway } = await import("@/lib/fileStorage");
                const studentUid = student.registrationId || student._id || student.id || student.firebaseUID || "student";
                const tenantFolder = student.tenantId || "default";
                const filename = `${studentUid}_${Date.now()}`;
                const savedUrl = await saveFileToRailway(profilePicture, `profile-pictures/${tenantFolder}`, filename);
                if (savedUrl) {
                    finalProfilePicture = savedUrl;
                }
            } catch (r2Err: any) {
                console.warn("⚠️ Failed to upload retaken photo to R2:", r2Err.message);
            }
        }

        const updatePayload: any = {
            profilePicture: finalProfilePicture,
            faceDescriptor,
            dynamicFields,
            updatedAt: new Date().toISOString(),
            firebaseUid: (student as any).firebaseUid || student.firebaseUID || firebaseUID,
            email: student.email,
            phoneNumber: student.phoneNumber
        };
        if (
            Array.isArray(faceDescriptor512) &&
            faceDescriptor512.length === 512 &&
            faceDescriptor512.every((v: any) => typeof v === "number" && Number.isFinite(v))
        ) {
            updatePayload.faceDescriptor512 = faceDescriptor512;
        } else if (faceFivePoints) {
            // Best-effort 512-D ArcFace generation on Railway server (0 MB download on student phone)
            try {
                const { extractArcFace512Server } = await import("@/lib/serverArcFace");
                const vec = await extractArcFace512Server(profilePicture, faceFivePoints, faceFivePointsDims);
                if (vec && vec.length === 512) {
                    updatePayload.faceDescriptor512 = vec;
                }
            } catch (arcErr: any) {
                console.warn("⚠️ [Retake ArcFace 512-D] Skipped:", arcErr?.message || arcErr);
            }
        }

        const studentIdToUpdate = student._id || student.id;
        const updated = await db.students.update(studentIdToUpdate, updatePayload);

        // 🔄 Best-effort: mark Field Enforcement "profilePicture" progress as completed too
        try {
            const hostelName = String(student.hostelName || "").trim();
            if (hostelName) {
                const rules = await db.fieldEnforcement.find({
                    hostelName: { $regex: `^${hostelName}$` }
                });
                const enforcement = (rules || []).find(
                    (r: any) => String(r.hostelName || "").trim().toLowerCase() === hostelName.toLowerCase()
                );
                const photoField = (enforcement?.enforcedFields || []).find(
                    (f: any) =>
                        String(f?.fieldId || "").trim().toLowerCase() === "profilepicture" ||
                        String(f?.fieldLabel || "").trim().toLowerCase() === "profile photo"
                );
                if (photoField) {
                    await db.studentFieldProgress.upsert({
                        studentId: String(studentIdToUpdate),
                        fieldId: photoField.fieldId || "profilePicture",
                        hostelName,
                        firebaseUID: String(studentIdToUpdate),
                        fieldLabel: photoField.fieldLabel || "Profile Photo",
                        isCompleted: true,
                        completedAt: new Date(),
                    });
                }
            }
        } catch (progressErr: any) {
            console.warn("⚠️ [Retake Photo] Could not sync field enforcement progress:", progressErr?.message || progressErr);
        }

        return NextResponse.json({
            success: true,
            message: "Live face photo and embeddings saved successfully!",
            student: updated || { ...student, ...updatePayload }
        });
    } catch (error: any) {
        console.error("Retake Photo POST Error:", error);
        return NextResponse.json({ success: false, error: error.message }, { status: 500 });
    }
}
