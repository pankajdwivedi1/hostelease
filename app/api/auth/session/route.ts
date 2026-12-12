import { NextRequest, NextResponse } from "next/server";
import { adminAuth } from "@/lib/firebase-admin";
import { clearAuthSessionCookie, getAuthSession, setAuthSessionCookie } from "@/lib/authSession";
import { prisma } from "@/lib/prisma";
import { getTenantById, getTenantFromRequest } from "@/lib/tenant";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const session = getAuthSession(request);
  return NextResponse.json(
    {
      authenticated: Boolean(session),
      role: session?.role || null,
    },
    { headers: { "Cache-Control": "no-store" } }
  );
}

export async function POST(request: NextRequest) {
  const authorization = request.headers.get("authorization") || "";
  const idToken = authorization.startsWith("Bearer ") ? authorization.slice(7) : "";
  if (!idToken) return NextResponse.json({ error: "Firebase ID token required" }, { status: 401 });

  // Protect existing non-student sessions from being overwritten by background Firebase token refreshes
  const existingSession = getAuthSession(request);
  const forceStudent = request.headers.get("x-force-student-session") === "true";
  if (existingSession && existingSession.role !== "student" && !forceStudent) {
    return NextResponse.json({
      success: true,
      preservedRole: existingSession.role,
    });
  }

  try {
    const decoded = await adminAuth.verifyIdToken(idToken);
    const cleanEmail = (decoded.email || "").toLowerCase().trim();
    const requestTenant = await getTenantFromRequest().catch(() => null);

    let studentDbId: string | undefined;
    let registrationId: string | undefined;
    let sessionTenantId: string | undefined = requestTenant?._id;
    let sessionTenantSlug: string | undefined = requestTenant?.slug;

    try {
      let student = await prisma.student.findFirst({
        where: {
          ...(requestTenant?._id ? { tenantId: requestTenant._id } : {}),
          OR: [
            { firebaseUid: decoded.uid },
            ...(cleanEmail ? [{ email: { equals: cleanEmail, mode: "insensitive" as const } }] : []),
          ],
        },
        select: { id: true, registrationId: true, tenantId: true },
      });

      if (!student) {
        student = await prisma.student.findFirst({
          where: {
            OR: [
              { firebaseUid: decoded.uid },
              ...(cleanEmail ? [{ email: { equals: cleanEmail, mode: "insensitive" as const } }] : []),
            ],
          },
          select: { id: true, registrationId: true, tenantId: true },
        });
      }

      if (student) {
        studentDbId = String(student.id || "");
        registrationId = student.registrationId || undefined;
        if (student.tenantId) {
          sessionTenantId = student.tenantId;
          const t = await getTenantById(student.tenantId).catch(() => null);
          if (t?.slug) sessionTenantSlug = t.slug;
        }
      }
    } catch (dbErr) {
      console.warn("[AUTH_SESSION] Database student lookup notice:", dbErr);
    }

    const response = NextResponse.json({
      success: true,
      studentId: studentDbId,
      registrationId,
      tenantSlug: sessionTenantSlug,
    });
    setAuthSessionCookie(response, {
      role: "student",
      tenantId: sessionTenantId,
      tenantSlug: sessionTenantSlug,
      studentId: studentDbId,
      registrationId: registrationId,
      email: cleanEmail,
      uid: decoded.uid,
    });
    return response;
  } catch {
    return NextResponse.json({ error: "Invalid Firebase ID token" }, { status: 401 });
  }
}

export async function DELETE() {
  const response = NextResponse.json({ success: true });
  clearAuthSessionCookie(response);
  return response;
}
