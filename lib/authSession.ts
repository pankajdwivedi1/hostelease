import { createHmac, timingSafeEqual } from "crypto";
import { NextRequest, NextResponse } from "next/server";

export const AUTH_SESSION_COOKIE = "hosteleaze-session";
// 10 Years TTL (matching persistent userType cookie max-age 315360000) - Permanent session
const SESSION_TTL_SECONDS = 10 * 365 * 24 * 60 * 60;

export type AuthSessionRole = "student" | "parent" | "warden" | "dean" | "admin" | "superadmin" | "getpass";

export type AuthSession = {
  role: AuthSessionRole;
  scope?: "platform" | "tenant";
  tenantId?: string;
  tenantSlug?: string;
  studentId?: string;
  registrationId?: string;
  uid?: string;
  email?: string;
  phone?: string;
  hostelNames?: string[];
  expiresAt: number;
};

export function isPlatformSuperAdmin(session: AuthSession | null | undefined): boolean {
  return session?.role === "superadmin" && session.scope !== "tenant";
}

function normalizeSlugHint(slug: string | null | undefined): string | null {
  const clean = (slug || "").trim().toLowerCase();
  if (!clean || clean === "default" || clean === "www" || clean === "localhost" || clean.includes(":")) {
    return null;
  }
  return clean === "oist" ? "ogi" : clean;
}

function getRequestTenantSlugHint(request: NextRequest): string | null {
  const queryTenant = normalizeSlugHint(request.nextUrl?.searchParams?.get("tenant"));
  if (queryTenant) return queryTenant;

  const headerTenant = normalizeSlugHint(request.headers.get("x-tenant-slug"));
  if (headerTenant) return headerTenant;

  const host = request.headers.get("host") || "";
  if (host.includes(".localhost")) {
    const sub = normalizeSlugHint(host.split(".localhost")[0]);
    if (sub) return sub;
  } else if (host.includes(".hosteleaze.com")) {
    const sub = normalizeSlugHint(host.split(".hosteleaze.com")[0]);
    if (sub) return sub;
  } else if (host.includes(".railway.app")) {
    const rawSub = host.split(".railway.app")[0];
    if (rawSub && !rawSub.includes("hostelease") && !rawSub.includes("hosteleaze")) {
      const sub = normalizeSlugHint(rawSub);
      if (sub) return sub;
    }
  }

  const cookieTenant = normalizeSlugHint(request.cookies.get("tenant-slug")?.value);
  if (cookieTenant) return cookieTenant;

  return null;
}

export function unauthorizedJson(message = "Authentication required", status = 401) {
  return NextResponse.json({ error: message }, { status });
}

/** Returns session or an error response. Does not mutate any app data. */
export function requireAuthSession(
  request: NextRequest,
  roles?: AuthSessionRole[]
): { session: AuthSession; error: null } | { session: null; error: NextResponse } {
  const session = getAuthSession(request);
  if (!session) return { session: null, error: unauthorizedJson() };
  if (roles && !roles.includes(session.role)) {
    return { session: null, error: unauthorizedJson("Insufficient permissions", 403) };
  }
  return { session, error: null };
}

function sessionSecret() {
  const secret = process.env.AUTH_SESSION_SECRET || process.env.FIREBASE_ADMIN_PRIVATE_KEY;
  if (!secret) throw new Error("AUTH_SESSION_SECRET is required to issue authenticated sessions");
  return secret;
}

function sign(value: string) {
  return createHmac("sha256", sessionSecret()).update(value).digest("base64url");
}

export function setAuthSessionCookie(response: NextResponse, session: Omit<AuthSession, "expiresAt">) {
  const payload = Buffer.from(JSON.stringify({
    ...session,
    expiresAt: Date.now() + SESSION_TTL_SECONDS * 1000,
  })).toString("base64url");
  response.cookies.set(AUTH_SESSION_COOKIE, `${payload}.${sign(payload)}`, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_TTL_SECONDS,
  });
}

export function clearAuthSessionCookie(response: NextResponse) {
  response.cookies.set(AUTH_SESSION_COOKIE, "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
}

export function getAuthSession(request: NextRequest): AuthSession | null {
  // 🛡️ CRYPTOGRAPHIC SESSION COOKIE ONLY (Never trust spoofable x-user-type headers or unsigned userType cookies)
  const token = request.cookies.get(AUTH_SESSION_COOKIE)?.value;
  if (!token) return null;

  const [payload, signature] = token.split(".");
  if (!payload || !signature) return null;

  try {
    const expected = Buffer.from(sign(payload));
    const supplied = Buffer.from(signature);
    if (expected.length === supplied.length && timingSafeEqual(expected, supplied)) {
      const session = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as AuthSession;
      if (!session.role || !Number.isFinite(session.expiresAt) || session.expiresAt <= Date.now()) {
        return null;
      }

      // 🔒 TENANT BOUNDARY CHECK: Non-platform sessions (including tenant-scoped superadmin) are strictly locked to their issued tenant.
      if (!isPlatformSuperAdmin(session) && session.tenantSlug) {
        const requestSlug = getRequestTenantSlugHint(request);
        const sessionSlug = normalizeSlugHint(session.tenantSlug);
        if (requestSlug && sessionSlug && requestSlug !== sessionSlug) {
          return null;
        }
      }

      return session;
    }
  } catch {
    return null;
  }

  return null;
}

export function isSessionValidForTenant(session: AuthSession | null, tenantId: string | null | undefined): boolean {
  if (!session) return false;
  if (isPlatformSuperAdmin(session)) return true;
  if (!tenantId) return false;
  if (session.tenantId && session.tenantId !== tenantId) return false;
  return true;
}

export function isPrivilegedSession(session: AuthSession | null) {
  return session?.role === "admin" || session?.role === "dean" || session?.role === "superadmin";
}

export function isStaffSession(session: AuthSession | null) {
  return isPrivilegedSession(session) || session?.role === "warden" || session?.role === "getpass";
}

export function isSuperAdminSession(request: NextRequest) {
  return isPlatformSuperAdmin(getAuthSession(request));
}

/** Null if OK; otherwise a 403 response. Dean/admin/superadmin only. */
export function requirePrivileged(request: NextRequest): NextResponse | null {
  if (!isPrivilegedSession(getAuthSession(request))) {
    return unauthorizedJson("Administrator access required", 403);
  }
  return null;
}

/** Null if OK; otherwise a 403 response. Privileged + warden (+ getpass when allowed). */
export function requireStaff(request: NextRequest, opts?: { allowGetpass?: boolean }): NextResponse | null {
  const session = getAuthSession(request);
  if (!session) return unauthorizedJson("Authentication required", 401);
  if (isPrivilegedSession(session) || session.role === "warden") return null;
  if (opts?.allowGetpass && session.role === "getpass") return null;
  return unauthorizedJson("Staff access required", 403);
}

/** Null if OK; otherwise a 403 response. */
export function requireSuperAdmin(request: NextRequest): NextResponse | null {
  if (!isSuperAdminSession(request)) {
    return unauthorizedJson("Super admin access required", 403);
  }
  return null;
}

export function canAccessStudent(
  session: AuthSession | null,
  student: {
    _id?: string;
    id?: string;
    tenantId?: string;
    registrationId?: string;
    email?: string;
    studentEmail?: string;
    hostelName?: string;
    fatherNumber?: string;
    motherNumber?: string;
    localGuardianPhoneNumber?: string;
  }
) {
  if (!session) return false;
  if (isPlatformSuperAdmin(session)) return true;
  if (session.tenantId && student.tenantId && session.tenantId !== student.tenantId) {
    return false;
  }
  if (isPrivilegedSession(session)) return true;

  if (session.role === "student") {
    const studentDbId = String(student._id || student.id || "").trim();
    const studentRegId = String(student.registrationId || "").trim().toUpperCase();
    const studentEmail = String(student.email || student.studentEmail || "").trim().toLowerCase();
    const studentFirebaseUid = String((student as any).firebaseUID || (student as any).firebase_uid || "").trim();

    // 1. Strict Match by Student Internal DB ID (_id)
    const sessionStudentId = String(session.studentId || "").trim();
    if (sessionStudentId && studentDbId && sessionStudentId === studentDbId) {
      return true;
    }

    // 2. Strict Match by Student Email ID (Case-insensitive)
    const sessionEmail = String(session.email || "").trim().toLowerCase();
    if (sessionEmail && studentEmail && sessionEmail === studentEmail) {
      return true;
    }

    // 3. Strict Match by Student Registration ID
    const sessionRegId = String(session.registrationId || "").trim().toUpperCase();
    if (sessionRegId && studentRegId && sessionRegId === studentRegId) {
      return true;
    }

    // 4. Fallback match by Firebase UID
    if (session.uid && studentFirebaseUid && session.uid === studentFirebaseUid) {
      return true;
    }

    return false;
  }

  if (session.role === "parent") {
    const phone = (session.phone || "").replace(/\D/g, "").slice(-10);
    return Boolean(
      phone &&
        [student.fatherNumber, student.motherNumber, student.localGuardianPhoneNumber]
          .some((value) => (value || "").replace(/\D/g, "").slice(-10) === phone)
    );
  }

  if (session.role === "warden") {
    if (!session.hostelNames || session.hostelNames.length === 0) return true;
    return Boolean(
      session.hostelNames.some(
        (name) => name.toLowerCase() === (student.hostelName || "").toLowerCase()
      )
    );
  }

  return false;
}

export function canEditStudent(
  session: AuthSession | null,
  student: {
    _id?: string;
    id?: string;
    tenantId?: string;
    registrationId?: string;
    email?: string;
    studentEmail?: string;
    hostelName?: string;
  }
) {
  if (!session) return false;
  if (isPlatformSuperAdmin(session)) return true;
  if (session.tenantId && student.tenantId && session.tenantId !== student.tenantId) {
    return false;
  }
  if (isPrivilegedSession(session)) return true;

  if (session.role === "student") {
    const studentDbId = String(student._id || student.id || "").trim();
    const studentRegId = String(student.registrationId || "").trim().toUpperCase();
    const studentEmail = String(student.email || student.studentEmail || "").trim().toLowerCase();
    const studentFirebaseUid = String((student as any).firebaseUID || (student as any).firebase_uid || "").trim();

    // 1. Strict Match by Student Internal DB ID (_id)
    const sessionStudentId = String(session.studentId || "").trim();
    if (sessionStudentId && studentDbId && sessionStudentId === studentDbId) {
      return true;
    }

    // 2. Strict Match by Student Email ID (Case-insensitive)
    const sessionEmail = String(session.email || "").trim().toLowerCase();
    if (sessionEmail && studentEmail && sessionEmail === studentEmail) {
      return true;
    }

    // 3. Strict Match by Student Registration ID
    const sessionRegId = String(session.registrationId || "").trim().toUpperCase();
    if (sessionRegId && studentRegId && sessionRegId === studentRegId) {
      return true;
    }

    // 4. Fallback match by Firebase UID
    if (session.uid && studentFirebaseUid && session.uid === studentFirebaseUid) {
      return true;
    }

    return false;
  }

  if (session.role === "warden") {
    if (!session.hostelNames || session.hostelNames.length === 0) return true;
    return session.hostelNames.some(
      (name) => name.trim().toLowerCase() === (student.hostelName || "").trim().toLowerCase()
    );
  }

  return false;
}