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

    const students = await prisma.student.findMany({
      where: {
        tenantId
      },
      select: {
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
        faceDescriptor: true
      }
    });

    // Map to clean client model
    const gallery = students.map((s) => {
      const dynamicFields: any = typeof s.dynamicFields === "object" ? s.dynamicFields : {};
      const pic = typeof s.profilePicture === "string" && !s.profilePicture.startsWith("data:")
        ? s.profilePicture
        : null;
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
        faceDescriptor: s.faceDescriptor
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
