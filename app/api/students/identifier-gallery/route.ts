import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { db } from "@/lib/dbAdapter";
import { requireStaff } from "@/lib/authSession";
import { getTenantFromRequest } from "@/lib/tenant";

export const dynamic = "force-dynamic";

/**
 * GET /api/students/identifier-gallery
 * 
 * Returns lightweight biometric face descriptors and identification metadata
 * for all registered students for instant 1:N offline-capable facial recognition.
 */
export async function GET(request: NextRequest) {
  try {
    const authErr = requireStaff(request, { allowGetpass: true });
    if (authErr) return authErr;

    const [tenantId, tenant] = await Promise.all([
      db.getTenantIdOrThrow(),
      getTenantFromRequest().catch(() => null),
    ]);

    const baseSelect = {
      id: true,
      name: true,
      registrationId: true,
      erpId: true,
      erpInformation: true,
      hostelName: true,
      roomNumber: true,
      profilePicture: true,
      studentStatus: true,
      fatherNumber: true,
      motherNumber: true,
      collegeName: true,
      branch: true,
      year: true,
      semester: true,
      dynamicFields: true,
      faceDescriptor: true,
    };

    let students: any[];
    try {
      students = await prisma.student.findMany({
        where: { tenantId },
        select: {
          ...baseSelect,
          faceDescriptor512: true,
        },
      });
    } catch (colErr: any) {
      // Safe fallback if add_face_descriptor_512.sql hasn't been applied on Railway yet (zero 500 errors)
      const msg = String(colErr?.message || "");
      if (msg.includes("face_descriptor_512") || colErr?.code === "P2022") {
        students = await prisma.student.findMany({
          where: { tenantId },
          select: baseSelect,
        });
      } else {
        throw colErr;
      }
    }

    // Map to clean client model
    const gallery = students.map((s) => {
      const dynamicFields: any = typeof s.dynamicFields === "object" ? s.dynamicFields : {};
      const pic = typeof s.profilePicture === "string" && !s.profilePicture.startsWith("data:")
        ? s.profilePicture
        : null;
      const vec512 = Array.isArray(s.faceDescriptor512) && s.faceDescriptor512.length === 512
        ? s.faceDescriptor512
        : undefined;
      return {
        id: s.id,
        name: s.name,
        registrationId: s.registrationId || "",
        erpId: s.erpId || s.erpInformation || "",
        hostelName: s.hostelName || "",
        roomNumber: s.roomNumber || "",
        profilePicture: pic,
        studentStatus: s.studentStatus || "in",
        outingType: dynamicFields?.outingType || "outing",
        leaveTo: dynamicFields?.leaveTo || null,
        fatherNumber: s.fatherNumber || "",
        motherNumber: s.motherNumber || "",
        collegeName: s.collegeName || "",
        branch: s.branch || "",
        year: s.year || "",
        semester: s.semester || "",
        faceDescriptor: s.faceDescriptor,
        ...(vec512 ? { faceDescriptor512: vec512 } : {}),
      };
    });

    return NextResponse.json({
      success: true,
      tenantId,
      tenantSlug: tenant?.slug || null,
      count: gallery.length,
      students: gallery
    });
  } catch (error: any) {
    console.error("❌ Failed to fetch identifier biometric gallery:", error);
    return NextResponse.json(
      { success: false, error: "Failed to load biometric gallery" },
      { status: 500 }
    );
  }
}
