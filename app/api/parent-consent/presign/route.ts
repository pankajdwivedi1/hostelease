import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { createConsentPresignedUpload, isR2Configured } from "@/lib/r2Storage";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  try {
    if (!isR2Configured()) {
      return NextResponse.json(
        { error: "Cloudflare R2 is not configured", fallback: true },
        { status: 503 }
      );
    }

    const body = await request.json().catch(() => ({}));
    const leaveId = String(body?.leaveId || "").trim();
    const rawExt = String(body?.fileExt || "webm").toLowerCase().trim();
    const fileExt = rawExt === "mp4" ? "mp4" : "webm";
    let contentType = String(body?.contentType || (fileExt === "mp4" ? "video/mp4" : "video/webm")).toLowerCase().trim();
    if (contentType.includes("webm")) {
      contentType = "video/webm";
    } else if (contentType.includes("mp4")) {
      contentType = "video/mp4";
    } else {
      contentType = fileExt === "mp4" ? "video/mp4" : "video/webm";
    }

    if (!leaveId) {
      return NextResponse.json(
        { error: "Missing leaveId" },
        { status: 400 }
      );
    }

    try {
      // Single lightweight query for readable R2 key naming (no heavy populate)
      const perm = await prisma.permission.findUnique({
        where: { id: leaveId },
        select: {
          student: {
            select: {
              name: true,
              registrationId: true,
              tenant: { select: { slug: true } },
            },
          },
        },
      }).catch(() => null);

      const student = perm?.student || null;
      let studentSlug = "";
      if (student?.name) {
        const cleanName = String(student.name).trim().replace(/[^a-zA-Z0-9]+/g, "_").replace(/^_+|_+$/g, "") || "Student";
        const cleanErp = student.registrationId
          ? String(student.registrationId).trim().replace(/[^a-zA-Z0-9_-]+/g, "")
          : "";
        studentSlug = cleanErp ? `_${cleanName}_${cleanErp}` : `_${cleanName}`;
      }

      const tenantSlug = student?.tenant?.slug
        ? String(student.tenant.slug).toLowerCase().replace(/[^a-z0-9-]/g, "")
        : "default";
      const safeLeaveId = leaveId.replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 80) || "leave";
      const key = `tenants/${tenantSlug}/consent${studentSlug}_${safeLeaveId}_${Date.now()}.${fileExt}`;

      const presigned = await createConsentPresignedUpload(key, contentType, 300);
      return NextResponse.json(
        {
          success: true,
          ...presigned,
        },
        { status: 200 }
      );
    } catch (innerErr: unknown) {
      const message = innerErr instanceof Error ? innerErr.message : "Failed to create presigned upload URL";
      console.error("❌ [Parent Consent Presign] Failed:", innerErr);
      return NextResponse.json({ error: message, fallback: true }, { status: 500 });
    }
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Invalid request";
    return NextResponse.json({ error: message, fallback: true }, { status: 400 });
  }
}
