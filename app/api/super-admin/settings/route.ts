export const dynamic = "force-dynamic";

import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { isSuperAdminSession } from "@/lib/authSession";
import { uploadDataUrlToR2IfNeeded } from "@/lib/r2Storage";

const DEFAULT_SETTINGS = {
    bankName: "PNB Bank",
    accountName: "DR. PANKAJ DWIVEDI",
    accountNumber: "06102413001048",
    ifsc: "PUNB0061010",
    upiId: "pankaj86.dwivedi-1@okicici",
    enableRazorpay: true,
    razorpayKeyId: "rzp_live_TAKnbp18wnY8Mu",
    razorpayKeySecret: "KEXn7SaynyjQ0uQhIlscY1Sc",
    pricePerStudentPerMonth: 25,
    discount1Month: 0,
    discount3Month: 15,
    discount6Month: 25,
    discount12Month: 30,
    bankTransferDiscount: 3,
    supportWhatsappNumber: "8269418956",
    customQrCodeUrl: "",
    globalPushEnabled: true,
    parentCurfewAbsentEnabled: true,
    parentGateScanInOutEnabled: true,
    wardenLeaveRequestEnabled: true,
    deanLeaveRequestEnabled: true,
    studentLeaveDecisionEnabled: true,
    curfewStart: "21:30",
    curfewEnd: "22:30",
    gracePeriodMinutes: 15,
    parentConsentVideoUploadedEnabled: true,
    outingOverdueEnabled: true,
    paymentVerifiedEnabled: true,
    leaveDecisionEnabled: true,
    outingGracePeriod: 30,
    absoluteOutingCutoff: "20:30",
    enforceMandatoryPush: false
};

export async function GET(request: NextRequest) {
    try {
    if (!isSuperAdminSession(request)) return NextResponse.json({ success: false, error: "Super admin access required" }, { status: 403 });
        try {
            const row = await prisma.platformSetting.findUnique({
                where: { id: 'boss_payment_config' }
            });
            if (row?.settings) {
                return NextResponse.json({ success: true, settings: { ...DEFAULT_SETTINGS, ...(row.settings as any) } });
            }
        } catch (e: any) {
            console.warn("Railway platformSettings GET error, using default:", e?.message);
        }

        return NextResponse.json({ success: true, settings: DEFAULT_SETTINGS });
    } catch (error: any) {
        return NextResponse.json({ success: false, error: error.message }, { status: 500 });
    }
}

export async function POST(request: NextRequest) {
    try {
    if (!isSuperAdminSession(request)) return NextResponse.json({ success: false, error: "Super admin access required" }, { status: 403 });
        const settings = await request.json();
        if (settings && typeof settings === "object") {
            if (typeof settings.customQrCodeUrl === "string" && settings.customQrCodeUrl.startsWith("data:image/")) {
                settings.customQrCodeUrl = await uploadDataUrlToR2IfNeeded(settings.customQrCodeUrl, "platform/payment/qr");
            }
            if (typeof settings.qrCodeUrl === "string" && settings.qrCodeUrl.startsWith("data:image/")) {
                settings.qrCodeUrl = await uploadDataUrlToR2IfNeeded(settings.qrCodeUrl, "platform/payment/qr");
            }
        }

        await prisma.platformSetting.upsert({
            where: { id: 'boss_payment_config' },
            update: {
                settings: settings as any,
                updatedAt: new Date()
            },
            create: {
                id: 'boss_payment_config',
                settings: settings as any
            }
        });

        // ⚡ If curfewStart or curfewEnd is updated from Super Admin, also sync adminSettings attendance times across all tenants
        if (settings.curfewStart || settings.curfewEnd) {
            const syncData: any = {};
            if (settings.curfewStart) syncData.attendanceStartTime = settings.curfewStart;
            if (settings.curfewEnd) syncData.attendanceEndTime = settings.curfewEnd;
            await prisma.adminSettings.updateMany({
                data: syncData
            });
            const { clearSettingsCache } = await import("@/lib/dbAdapter");
            clearSettingsCache();
        }

        return NextResponse.json({ success: true });
    } catch (error: any) {
        console.error("Save platform settings error:", error);
        return NextResponse.json({ success: false, error: error.message || "Failed to save settings" }, { status: 500 });
    }
}
