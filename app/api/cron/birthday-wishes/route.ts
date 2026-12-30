import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { sendPushNotification } from "@/lib/pushNotification";
import { getBirthdayFirstName, getISTDateParts, isBirthdayToday } from "@/lib/birthday";

export const dynamic = "force-dynamic";

const BIRTHDAY_SENDER_ID = "system_birthday";

/**
 * GET /api/cron/birthday-wishes
 * Trigger once daily (recommended: 08:00 AM IST via external cron).
 * - Sends 1 in-app Notification + 1 Web Push per birthday student.
 * - Duplicate-guarded so retries never send twice on the same day.
 * - Zero background intervals / zero extra idle RAM.
 * - Supports ?dryRun=true to preview matched students without sending.
 */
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

    const dryRun = request.nextUrl.searchParams.get("dryRun") === "true";
    const now = new Date();
    const ist = getISTDateParts(now);

    // Start & end of today in IST (+05:30)
    const startOfTodayIST = new Date(`${ist.dateKey}T00:00:00+05:30`);
    const endOfTodayIST = new Date(`${ist.dateKey}T23:59:59+05:30`);

    const activeTenants = await prisma.tenant.findMany({
      where: { isActive: true, isDeleted: false },
      select: { id: true, name: true },
    });

    if (activeTenants.length === 0) {
      return NextResponse.json({ success: true, date: ist.dateKey, matched: 0, sent: 0 });
    }

    const tenantNameById = new Map(activeTenants.map((t) => [t.id, t.name]));
    const activeTenantIds = activeTenants.map((t) => t.id);

    // Fetch minimal fields only for students who have a DOB stored
    const studentsWithDob = await prisma.student.findMany({
      where: {
        tenantId: { in: activeTenantIds },
        dob: { not: null },
      },
      select: {
        id: true,
        name: true,
        hostelName: true,
        tenantId: true,
        dob: true,
      },
    });

    const birthdayStudents = studentsWithDob.filter((s) => isBirthdayToday(s.dob, now));

    if (birthdayStudents.length === 0) {
      return NextResponse.json({
        success: true,
        date: ist.dateKey,
        matched: 0,
        sent: 0,
        dryRun,
      });
    }

    // Duplicate guard: skip students who already received a birthday wish today
    const existingWishes = await prisma.notification.findMany({
      where: {
        senderId: BIRTHDAY_SENDER_ID,
        targetType: "individual",
        targetStudentId: { in: birthdayStudents.map((s) => s.id) },
        createdAt: { gte: startOfTodayIST },
      },
      select: { targetStudentId: true },
    });
    const alreadySentIds = new Set(existingWishes.map((w) => w.targetStudentId).filter(Boolean));

    const pendingStudents = birthdayStudents.filter((s) => !alreadySentIds.has(s.id));

    if (dryRun) {
      return NextResponse.json({
        success: true,
        dryRun: true,
        date: ist.dateKey,
        matched: birthdayStudents.length,
        alreadySent: alreadySentIds.size,
        wouldSend: pendingStudents.map((s) => ({
          id: s.id,
          name: s.name,
          hostelName: s.hostelName,
        })),
      });
    }

    let sentInApp = 0;
    let sentPush = 0;

    for (const student of pendingStudents) {
      const firstName = getBirthdayFirstName(student.name);
      const fromLabel = student.hostelName || (student.tenantId ? tenantNameById.get(student.tenantId) : "") || "HostelEaze";
      const title = `Happy Birthday, ${firstName}! 🎂`;
      const body = `Happy Birthday, Dear ${firstName}! Wishing you happiness, good health, and a wonderful year ahead — from ${fromLabel} Family ✨`;

      try {
        await prisma.notification.create({
          data: {
            tenantId: student.tenantId || undefined,
            senderId: BIRTHDAY_SENDER_ID,
            targetType: "individual",
            targetStudentId: student.id,
            message: body,
            priority: "normal",
            expiresAt: endOfTodayIST,
          },
        });
        sentInApp += 1;
      } catch (notifErr) {
        console.warn(`[Birthday Cron] In-app notification failed for ${student.id}:`, notifErr);
      }

      try {
        const pushRes = await sendPushNotification(
          student.id,
          "student",
          "studentBirthday",
          {
            title,
            body,
            url: "/",
            tag: `birthday-${ist.dateKey}-${student.id}`,
          },
          { tenantId: student.tenantId || undefined }
        );
        if (pushRes?.success) sentPush += 1;
      } catch (pushErr) {
        console.warn(`[Birthday Cron] Push failed for ${student.id}:`, pushErr);
      }
    }

    return NextResponse.json({
      success: true,
      date: ist.dateKey,
      matched: birthdayStudents.length,
      skippedDuplicates: alreadySentIds.size,
      sentInApp,
      sentPush,
    });
  } catch (error: any) {
    console.error("[Birthday Cron] Error:", error);
    return NextResponse.json(
      { success: false, error: error?.message || "Failed to send birthday wishes" },
      { status: 500 }
    );
  }
}
