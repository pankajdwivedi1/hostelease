import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { sendPushNotification } from "@/lib/pushNotification";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const cronSecret = (process.env.CRON_SECRET || "").trim();
    if (cronSecret) {
      const authHeader = request.headers.get("authorization") || "";
      const provided =
        request.headers.get("x-cron-secret") ||
        (authHeader.toLowerCase().startsWith("bearer ") ? authHeader.slice(7).trim() : "");
      if (provided !== cronSecret) {
        return NextResponse.json({ error: "Unauthorized cron request" }, { status: 401 });
      }
    }

    // 1. Fetch Global Settings
    let settings: any = {};
    try {
      const platformSetting = await prisma.platformSetting.findUnique({
        where: { id: "boss_payment_config" }
      }).catch(() => null);
      if (platformSetting?.settings) {
        settings = typeof platformSetting.settings === 'string' ? JSON.parse(platformSetting.settings) : platformSetting.settings;
      }
    } catch (e) {
      settings = {};
    }

    // If master push notifications are disabled globally, exit early
    if (settings.globalPushEnabled === false) {
      return NextResponse.json({
        success: true,
        message: "Web Push notifications are disabled globally."
      });
    }

    const now = new Date();
    // Get current time in IST
    const istTimeStr = now.toLocaleTimeString("en-IN", { timeZone: "Asia/Kolkata", hour12: false }); // "HH:MM:SS"
    const [currH, currM] = istTimeStr.split(":").map(Number);
    const currentMinutes = currH * 60 + currM;

    // Get current date string in IST YYYY-MM-DD
    const istDateStr = now.toLocaleDateString("en-IN", { timeZone: "Asia/Kolkata" });
    const [d, m, y] = istDateStr.split("/");
    const todayStr = `${y}-${m.padStart(2, '0')}-${d.padStart(2, '0')}`;

    // Let the user force run everything with a query param for testing: ?force=true
    const isForced = request.nextUrl.searchParams.get("force") === "true";

    // Load active non-deleted tenants once for multi-campus scanning
    const activeTenants = await prisma.tenant.findMany({
      where: { isActive: true, isDeleted: false },
      select: { id: true, name: true, slug: true }
    });
    const activeTenantIds = activeTenants.map((t) => t.id);

    // ----------------------------------------------------
    // PHASE A: Outing Overdue Scanner (Multi-tenant, batched queries)
    // ----------------------------------------------------
    let outingsNotifiedCount = 0;
    const overdueDetails: any[] = [];

    if (settings.outingOverdueEnabled !== false && activeTenantIds.length > 0) {
      const outingGracePeriod = settings.outingGracePeriod ?? 30;
      const absoluteOutingCutoff = settings.absoluteOutingCutoff || "20:30";

      // Fetch active gate passes across ALL active colleges
      const activePasses = await prisma.gatePass.findMany({
        where: { status: "out", tenantId: { in: activeTenantIds } }
      });

      if (activePasses.length > 0) {
        const studentIds = Array.from(new Set(activePasses.map((p) => p.studentId).filter(Boolean)));
        const permIds = Array.from(new Set(activePasses.map((p) => p.permissionId).filter((id): id is string => Boolean(id))));

        const [studentsList, permsList] = await Promise.all([
          studentIds.length > 0
            ? prisma.student.findMany({
                where: { id: { in: studentIds } },
                select: {
                  id: true,
                  tenantId: true,
                  name: true,
                  hostelName: true,
                  fatherNumber: true,
                  dynamicFields: true
                }
              })
            : Promise.resolve([]),
          permIds.length > 0
            ? prisma.permission.findMany({
                where: { id: { in: permIds } },
                select: { id: true, toDateTime: true }
              })
            : Promise.resolve([])
        ]);

        const studentMap = new Map(studentsList.map((s) => [s.id, s]));
        const permMap = new Map(permsList.map((p) => [p.id, p]));

        // Parse absolute cutoff today in IST
        const [cutH, cutM] = absoluteOutingCutoff.split(":").map(Number);
        const absoluteCutoffDate = new Date();
        absoluteCutoffDate.setHours(cutH, cutM, 0, 0);

        for (const pass of activePasses) {
          const student = pass.studentId ? studentMap.get(pass.studentId) : undefined;
          if (!student) continue;

          // Ensure pass and student share the same tenant
          if (pass.tenantId && student.tenantId !== pass.tenantId) continue;

          const perm = pass.permissionId ? permMap.get(pass.permissionId) : undefined;

          const rawType = String(pass.type || '').toLowerCase().trim();
          const isLeavePass = rawType.includes('leave') || rawType === 'hleave';

          // Get expected return date/time
          let expectedReturn: Date;
          if (isLeavePass) {
            const dynFields: any = student.dynamicFields || {};
            const leaveToVal = perm?.toDateTime || dynFields?.leaveTo;
            expectedReturn = leaveToVal ? new Date(leaveToVal) : new Date(now.getTime() + 24 * 60 * 60 * 1000);
          } else {
            const outTime = new Date(pass.checkOutTime || now);
            const duration = pass.durationMinutes || 0;
            expectedReturn = new Date(outTime.getTime() + duration * 60 * 1000);
          }

          // Calculate grace return time
          const graceReturn = new Date(expectedReturn.getTime() + outingGracePeriod * 60 * 1000);

          const isOverdue = isLeavePass ? (now > expectedReturn) : (now > graceReturn || now > absoluteCutoffDate);

          if (isOverdue) {
            // 1. Notify Warden
            const wardenUsername = student.hostelName ? student.hostelName.toLowerCase().replace(/ /g, "_") + "_warden" : "";
            if (wardenUsername) {
              sendPushNotification(wardenUsername, "warden", "studentOutingOverdue", {
                title: "Student Outing Overdue",
                body: `Student ${student.name} is overdue from outing. Expected back: ${expectedReturn.toLocaleTimeString("en-IN", { timeZone: "Asia/Kolkata" })}`,
                url: "/"
              }, { tenantId: student.tenantId }).catch(err => console.error("Warden outing overdue push failed:", err));
            }

            // 2. Notify Parent
            const parentUserId = student.fatherNumber || (student.id + "_parent");
            sendPushNotification(parentUserId, "parent", "parentOutingOverdue", {
              title: "Outing Overdue Alert",
              body: `Your ward ${student.name} has not returned from their outing on time.`,
              url: "/"
            }, { tenantId: student.tenantId }).catch(err => console.error("Parent outing overdue push failed:", err));

            outingsNotifiedCount++;
            overdueDetails.push({ tenantId: student.tenantId, student: student.name, expected: expectedReturn.toISOString() });
          }
        }
      }
    }

    // ----------------------------------------------------
    // PHASE B: Curfew Absentee Scanner (Runs only during nightly window)
    // ----------------------------------------------------
    let curfewNotifiedCount = 0;
    const curfewDetails: any[] = [];

    const curfewEnd = settings.curfewEnd || "22:30";
    const gracePeriodMinutes = settings.gracePeriodMinutes ?? 15;

    const [endH, endM] = curfewEnd.split(":").map(Number);
    const targetMinutes = endH * 60 + endM + gracePeriodMinutes;

    // Trigger curfew alert if current time falls within 30 minutes after target
    const isCurfewTriggerTime = currentMinutes >= targetMinutes && currentMinutes < (targetMinutes + 30);

    if (isCurfewTriggerTime || isForced) {
      if (settings.parentCurfewAbsentEnabled !== false && activeTenants.length > 0) {
        for (const tenant of activeTenants) {
          const [students, attendanceData, approvedLeaves] = await Promise.all([
            prisma.student.findMany({
              where: { tenantId: tenant.id },
              select: { id: true, name: true, fatherNumber: true, motherNumber: true }
            }),
            prisma.attendance.findMany({
              where: { tenantId: tenant.id, date: todayStr },
              select: { studentId: true }
            }),
            prisma.permission.findMany({
              where: {
                student: { tenantId: tenant.id },
                isHidden: false,
                fromDateTime: { lte: now },
                toDateTime: { gte: now },
                OR: [
                  { status: "allowed" },
                  { status: "approved" },
                  { deanStatus: "allowed" },
                  { deanStatus: "approved" }
                ]
              },
              select: { studentId: true }
            })
          ]);

          if (students.length === 0) continue;

          const presentIds = new Set(attendanceData.map((a) => String(a.studentId)));
          const onLeaveIds = new Set(approvedLeaves.map((l) => String(l.studentId)));

          // Filter out absentees
          const absentees = students.filter((student) => {
            if (presentIds.has(student.id)) return false;
            if (onLeaveIds.has(student.id)) return false;
            return true;
          });

          // Send push notifications to parents of curfew absentees
          const notifyPromises = absentees.map(async (student) => {
            const parentPhone = student.fatherNumber || student.motherNumber;
            if (!parentPhone) return;

            const parentUserId = student.fatherNumber || (student.id + "_parent");

            const res = await sendPushNotification(parentUserId, "parent", "parentNightAbsent", {
              title: "Night Attendance Alert (Auto)",
              body: `Your ward ${student.name} has NOT marked night curfew attendance for today ${todayStr}.`,
              url: "/"
            }, { tenantId: tenant.id });

            if (res.success) {
              curfewNotifiedCount++;
            }
          });

          await Promise.all(notifyPromises);
          curfewDetails.push({ tenant: tenant.name, absenteesCount: absentees.length });
        }
      }
    }

    // ----------------------------------------------------
    // PHASE C: Student Curfew Attendance Reminders
    // ----------------------------------------------------
    // ⚠️ DISABLED BY DEFAULT: this phase performs a full tenant + student + attendance scan and then
    // fans out per-student push notifications. It is intentionally behind an explicit feature flag because
    // the full scan is expensive and can spike CPU/RAM when the route is triggered frequently.
    let reminderNotifiedCount = 0;
    const reminderDetails: any[] = [];
    const isReminderParam = request.nextUrl.searchParams.get("phase") === "reminder";
    const reminderFeatureEnabled = process.env.ENABLE_CURFEW_REMINDERS === "true";

    // 45 minutes before curfewEnd
    const reminderMinutes = Math.max(0, (endH * 60 + endM) - 45);
    const isReminderTriggerTime = currentMinutes >= reminderMinutes && currentMinutes < (endH * 60 + endM);

    if (reminderFeatureEnabled && (isReminderTriggerTime || (isForced && isReminderParam))) {
      for (const tenant of activeTenants) {
        const [students, attendanceData] = await Promise.all([
          prisma.student.findMany({
            where: { tenantId: tenant.id },
            select: { id: true }
          }),
          prisma.attendance.findMany({
            where: { tenantId: tenant.id, date: todayStr },
            select: { studentId: true }
          })
        ]);
        if (students.length === 0) continue;

        const presentIds = new Set(attendanceData.map((a) => String(a.studentId)));
        const pendingStudents = students.filter((s) => !presentIds.has(s.id));

        const notifyPromises = pendingStudents.map(async (student) => {
          const res = await sendPushNotification(student.id, "student", "studentAttendanceReminder", {
            title: "⏰ Curfew Attendance Reminder",
            body: `Night attendance closes at ${curfewEnd}. Please mark your attendance before cutoff!`,
            url: "/attendance"
          }, { tenantId: tenant.id }).catch(() => ({ success: false }));

          if (res && (res as any).success) {
            reminderNotifiedCount++;
          }
        });

        await Promise.all(notifyPromises);
        reminderDetails.push({ tenant: tenant.name, pendingCount: pendingStudents.length });
      }
    }

    return NextResponse.json({
      success: true,
      today: todayStr,
      time: istTimeStr,
      outings: {
        enabled: settings.outingOverdueEnabled !== false,
        notifiedCount: outingsNotifiedCount,
        overdueStudents: overdueDetails
      },
      curfew: {
        run: isCurfewTriggerTime || isForced,
        enabled: settings.parentCurfewAbsentEnabled !== false,
        notifiedCount: curfewNotifiedCount,
        details: curfewDetails
      },
      reminders: {
        run: isReminderTriggerTime || (isForced && isReminderParam),
        notifiedCount: reminderNotifiedCount,
        details: reminderDetails
      }
    });

  } catch (error: any) {
    console.error("Cron check-curfew worker failed:", error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
