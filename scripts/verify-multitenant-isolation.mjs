import assert from "node:assert/strict";
import crypto from "node:crypto";
import dotenv from "dotenv";
import { PrismaClient } from "@prisma/client";

dotenv.config({ path: ".env.local" });
dotenv.config({ path: ".env" });

const BASE_URL = process.env.VERIFY_BASE_URL || "http://localhost:3001";
const prisma = new PrismaClient();

function signSession(payloadObj) {
  const secret = process.env.AUTH_SESSION_SECRET || process.env.FIREBASE_ADMIN_PRIVATE_KEY;
  if (!secret) throw new Error("Missing AUTH_SESSION_SECRET / FIREBASE_ADMIN_PRIVATE_KEY in env");
  const payload = Buffer.from(
    JSON.stringify({
      ...payloadObj,
      expiresAt: Date.now() + 60 * 60 * 1000,
    })
  ).toString("base64url");
  const sig = crypto.createHmac("sha256", secret).update(payload).digest("base64url");
  return `${payload}.${sig}`;
}

async function run() {
  const suffix = Date.now().toString(36);
  const slugA = `verify-a-${suffix}`;
  const slugB = `verify-b-${suffix}`;
  const idA = crypto.randomUUID();
  const idB = crypto.randomUUID();
  const studentAId = `stu_a_${suffix}`;
  const studentBId = `stu_b_${suffix}`;
  const auditIdA = crypto.randomUUID();

  try {
    console.log("1. Provisioning two isolated test campuses...");
    await prisma.$transaction([
      prisma.tenant.create({
        data: {
          id: idA,
          name: "Verify Campus A",
          slug: slugA,
          adminEmail: `a-${suffix}@example.com`,
          subscriptionStatus: "active",
          isActive: true,
        },
      }),
      prisma.tenant.create({
        data: {
          id: idB,
          name: "Verify Campus B",
          slug: slugB,
          adminEmail: `b-${suffix}@example.com`,
          subscriptionStatus: "active",
          isActive: true,
        },
      }),
      prisma.adminSettings.create({ data: { tenantId: idA, adminPassword: "passA" } }),
      prisma.adminSettings.create({ data: { tenantId: idB, adminPassword: "passB" } }),
    ]);

    console.log("2. Verifying same hostel name + same registrationId across both tenants...");
    await prisma.hostel.create({ data: { tenantId: idA, name: "BOYS HOSTEL" } });
    await prisma.hostel.create({ data: { tenantId: idB, name: "BOYS HOSTEL" } });

    await prisma.student.create({
      data: {
        id: studentAId,
        tenantId: idA,
        firebaseUid: `fb_a_${suffix}`,
        name: "Student A",
        email: `studenta-${suffix}@example.com`,
        phoneNumber: "9000000001",
        hostelName: "BOYS HOSTEL",
        roomNumber: "101",
        registrationId: "BOYS-0001",
      },
    });
    await prisma.student.create({
      data: {
        id: studentBId,
        tenantId: idB,
        firebaseUid: `fb_b_${suffix}`,
        name: "Student B",
        email: `studentb-${suffix}@example.com`,
        phoneNumber: "9000000002",
        hostelName: "BOYS HOSTEL",
        roomNumber: "101",
        registrationId: "BOYS-0001",
      },
    });

    console.log("3. Verifying PushSubscription and AdminAuditLog tenant isolation...");
    await prisma.pushSubscription.create({
      data: {
        tenantId: idA,
        userId: "admin",
        userType: "dean",
        subscription: { endpoint: `https://push.test/${suffix}/a` },
      },
    });
    await prisma.pushSubscription.create({
      data: {
        tenantId: idB,
        userId: "admin",
        userType: "dean",
        subscription: { endpoint: `https://push.test/${suffix}/b` },
      },
    });
    const subsForA = await prisma.pushSubscription.findMany({ where: { tenantId: idA, userId: "admin" } });
    assert.equal(subsForA.length, 1);
    assert.equal(subsForA[0].tenantId, idA);

    await prisma.adminAuditLog.create({
      data: {
        id: auditIdA,
        tenantId: idA,
        tenantSlug: slugA,
        action: "STUDENT_CREATED",
        entityType: "student",
        entityName: "Student A",
        details: { isHostelActivity: true, hostelName: "BOYS HOSTEL", studentName: "Student A" },
      },
    });

    const cookieA = signSession({ role: "admin", tenantId: idA, tenantSlug: slugA, phone: "9000000001" });
    const cookieB = signSession({ role: "admin", tenantId: idB, tenantSlug: slugB, phone: "9000000002" });

    console.log("4. Verifying HTTP cross-tenant session & delete blocking...");
    const crossPostHostelRes = await fetch(`${BASE_URL}/api/admin/hostels?tenant=${slugB}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Cookie: `hosteleaze-session=${cookieA}`,
      },
      body: JSON.stringify({ name: "HIJACK HOSTEL" }),
    });
    assert.equal(crossPostHostelRes.status, 403, "Tenant A admin cookie must be rejected on Tenant B hostel mutation");

    const crossStudentsRes = await fetch(`${BASE_URL}/api/students?tenant=${slugB}`, {
      headers: { Cookie: `hosteleaze-session=${cookieA}` },
    });
    assert.ok(
      crossStudentsRes.status === 401 || crossStudentsRes.status === 403,
      `Tenant A admin cookie must be blocked from Tenant B student list (got ${crossStudentsRes.status})`
    );

    const crossDeleteRes = await fetch(`${BASE_URL}/api/students/${studentAId}?tenant=${slugB}`, {
      method: "DELETE",
      headers: { Cookie: `hosteleaze-session=${cookieB}` },
    });
    assert.ok(
      crossDeleteRes.status === 403 || crossDeleteRes.status === 404,
      `Tenant B must not delete Tenant A student (got ${crossDeleteRes.status})`
    );
    const stillExistsA = await prisma.student.findUnique({ where: { id: studentAId } });
    assert.ok(stillExistsA, "Student A must remain intact in database");

    const crossLogsRes = await fetch(`${BASE_URL}/api/hostels/logs?hostelName=BOYS%20HOSTEL&tenant=${slugB}`, {
      headers: { Cookie: `hosteleaze-session=${cookieB}` },
    });
    assert.equal(crossLogsRes.status, 200);
    const crossLogsJson = await crossLogsRes.json();
    assert.equal(
      (crossLogsJson.logs || []).some((l) => l.id === auditIdA),
      false,
      "Tenant B must never see Tenant A audit logs"
    );

    const unauthLogsRes = await fetch(`${BASE_URL}/api/hostels/logs?hostelName=BOYS%20HOSTEL&tenant=${slugA}`);
    assert.equal(unauthLogsRes.status, 401, "Unauthenticated logs access must be rejected");

    console.log("5. Verifying tenant-bound GatePass QR generation and cross-tenant rejection...");
    const qrRes = await fetch(`${BASE_URL}/api/getpass/generate-qr?gate=Main%20Gate&tenant=${slugA}`);
    assert.equal(qrRes.status, 200);
    const qrJson = await qrRes.json();
    const parsedQr = JSON.parse(qrJson.qrData);
    assert.equal(parsedQr.tn, slugA, "Generated QR must embed tenant slug");

    const crossScanRes = await fetch(`${BASE_URL}/api/getpass/scan?tenant=${slugB}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ qrData: qrJson.qrData, registrationId: "BOYS-0001" }),
    });
    assert.equal(crossScanRes.status, 403, "Tenant A QR scanned on Tenant B portal must return 403");

    console.log("6. Verifying PostgreSQL transaction RLS context helper...");
    const rlsVal = await prisma.$transaction(
      async (tx) => {
        await tx.$executeRaw`SELECT set_config('app.current_tenant_id', ${idA}, true)`;
        const rows = await tx.$queryRaw`SELECT current_setting('app.current_tenant_id', true) AS tid`;
        return rows[0]?.tid;
      },
      { maxWait: 10000, timeout: 20000 }
    );
    assert.equal(rlsVal, idA);

    console.log("ALL_MULTITENANT_SECURITY_CHECKS_PASSED");
  } finally {
    console.log("Cleaning up test fixtures...");
    await prisma.adminAuditLog.deleteMany({ where: { id: auditIdA } }).catch(() => {});
    await prisma.pushSubscription.deleteMany({ where: { tenantId: { in: [idA, idB] } } }).catch(() => {});
    await prisma.tenant.deleteMany({ where: { id: { in: [idA, idB] } } }).catch(() => {});
    await prisma.$disconnect();
  }
}

run().catch((err) => {
  console.error("VERIFICATION_FAILED:", err);
  process.exit(1);
});
