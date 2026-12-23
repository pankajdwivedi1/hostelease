import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { db } from "@/lib/dbAdapter";
import { isDirectConsentVideoUrl } from "@/lib/r2Storage";
import { broadcastPermissionUpdate } from "@/lib/eventEmitter";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => ({}));
    const leaveId = String(body?.leaveId || "").trim();
    const consentUrl = String(body?.consentUrl || "").trim();

    if (!leaveId || !consentUrl) {
      return NextResponse.json(
        { error: "Missing leaveId or consentUrl" },
        { status: 400 }
      );
    }

    if (!consentUrl.startsWith("https://") || !isDirectConsentVideoUrl(consentUrl)) {
      return NextResponse.json(
        { error: "Invalid consent video URL" },
        { status: 400 }
      );
    }

    // Single fast atomic update (avoids 3 sequential round-trips)
    const updated = await prisma.permission.update({
      where: { id: leaveId },
      data: {
        parentConsentUrl: consentUrl,
        parentStatus: "approved",
      },
      select: {
        id: true,
        studentId: true,
        status: true,
        wardenStatus: true,
        deanStatus: true,
        parentStatus: true,
        parentConsentUrl: true,
        student: {
          select: {
            id: true,
            tenantId: true,
            name: true,
            hostelName: true,
            profilePicture: true,
          },
        },
      },
    });

    const student = updated.student;

    // ⚡ Instant 0ms SSE sync to Student, Warden, and Dean dashboards (flips PENDING -> PLAY CONSENT immediately)
    broadcastPermissionUpdate({
      tenantId: student?.tenantId || undefined,
      permissionId: updated.id,
      studentId: updated.studentId,
      status: updated.status,
      wardenStatus: updated.wardenStatus ?? undefined,
      deanStatus: updated.deanStatus ?? undefined,
      parentStatus: updated.parentStatus || "approved",
      parentConsentUrl: consentUrl,
    });

    // Fire-and-forget push notifications to Warden, Dean, and Student
    if (student) {
      import("@/lib/pushNotification")
        .then(async ({ sendPushNotification }) => {
          const studentPhoto = student.profilePicture || undefined;

          if (student.hostelName) {
            try {
              const hostels = await db.hostels.getAll();
              const matchedHostel = (hostels || []).find((h: any) => h.name === student.hostelName);
              const wardenId = matchedHostel?.wardenUsername;
              if (wardenId) {
                sendPushNotification(wardenId, "warden", "parentConsentVideoUploaded", {
                  title: "Parent Consent Video Uploaded",
                  body: `${student.name}'s parent uploaded a leave consent video.`,
                  url: "/",
                  icon: studentPhoto || "/icons/icon-192x192.png",
                  image: studentPhoto,
                }).catch((err) => console.error("Warden parent consent video upload push failed:", err));
              }
            } catch (err) {
              console.error("Hostel lookup for warden consent push failed:", err);
            }
          }

          sendPushNotification("admin", "dean", "parentConsentVideoUploaded", {
            title: "Parent Consent Video Uploaded",
            body: `Consent video uploaded for student ${student.name}.`,
            url: "/",
            icon: studentPhoto || "/icons/icon-192x192.png",
            image: studentPhoto,
          }).catch((err) => console.error("Dean parent consent video upload push failed:", err));

          if (student.id) {
            sendPushNotification(student.id.toString(), "student", "parentConsentVideoUploaded", {
              title: "Parent Consent Video Received",
              body: "Your parent has successfully uploaded the leave consent video.",
              url: "/",
              icon: studentPhoto || "/icons/icon-192x192.png",
              image: studentPhoto,
            }).catch((err) => console.error("Student parent consent video upload push failed:", err));
          }
        })
        .catch(() => {});
    }

    return NextResponse.json(
      {
        success: true,
        webViewLink: consentUrl,
        storage: "r2",
      },
      { status: 200 }
    );
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Failed to save consent video";
    console.error("❌ [Parent Consent Confirm] Failed:", error);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
