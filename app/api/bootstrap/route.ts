export const dynamic = "force-dynamic";

import { NextRequest, NextResponse } from "next/server";
import { getTenantConfig, getSubscriptionStatus } from "@/lib/tenant";
import { db } from "@/lib/dbAdapter";
import { prisma } from "@/lib/prisma";

/**
 * GET /api/bootstrap
 *
 * Unified real-time application bootstrap endpoint.
 * Returns maintenance status, tenant branding, subscription status, and core admin settings
 * in a single live round-trip instead of 4-5 separate startup calls.
 */
export async function GET(request: NextRequest) {
    try {
        const [config, subscription, settings, maintenanceRow] = await Promise.all([
            getTenantConfig().catch(() => ({
                name: "Hosteleaze",
                logo: null,
                primaryColor: "#3b82f6",
                secondaryColor: "#1e40af",
                defaultCountryCode: "+91",
            })),
            getSubscriptionStatus().catch(() => ({
                isExpired: false,
                daysRemaining: 30,
                status: "active",
            })),
            db.settings.get().catch(() => null),
            prisma.platformSetting
                .findUnique({ where: { id: "boss_maintenance_mode" } })
                .catch(() => null),
        ]);

        const mSettings = (maintenanceRow?.settings as any) || {};
        const maintenance = {
            enabled: Boolean(mSettings.enabled),
            message:
                mSettings.message ||
                "We are currently performing scheduled platform maintenance and system updates. All services will resume shortly.",
            estimatedTime: mSettings.estimatedTime || "",
            updatedAt: maintenanceRow?.updatedAt?.toISOString() || new Date().toISOString(),
        };

        const notifSettings = (settings?.notificationSettings as any) || {};

        return NextResponse.json(
            {
                success: true,
                maintenance,
                tenant: config,
                subscription,
                settings: {
                    success: true,
                    startTime: settings?.attendanceStartTime || "21:00",
                    endTime: settings?.attendanceEndTime || "22:30",
                    locations: settings?.hostelLocations || [],
                    overlapRadius: settings?.overlapRadius || false,
                    prioritizeAssignedHostel: settings?.prioritizeAssignedHostel || false,
                    wifiWhitelist: settings?.wifiWhitelist || [],
                    isPaymentEnabled: settings?.isPaymentEnabled || false,
                    hostelFeeAmount: settings?.hostelFeeAmount || 0,
                    universityBankDetails: settings?.universityBankDetails || {},
                    paymentInstructions: settings?.paymentInstructions || "",
                    leaveApprovalMethod: settings?.leaveApprovalMethod || "app",
                    registrationFieldsConfig: settings?.registrationFieldsConfig || {},
                    formBuilderConfig: settings?.formBuilderConfig || [],
                    enforceMandatoryPush: Boolean(notifSettings.enforceMandatoryPush),
                    enableVideoVoiceCall: notifSettings.enableVideoVoiceCall !== false,
                    undertakingText: notifSettings.undertakingText || (settings as any)?.undertakingText || "",
                    gatepassGates: notifSettings.gatepassGates || (settings as any)?.gatepassGates || [],
                },
            },
            {
                status: 200,
                headers: {
                    "Cache-Control": "no-store, no-cache, must-revalidate, max-age=0",
                },
            }
        );
    } catch (error: any) {
        console.error("❌ Error in /api/bootstrap:", error);
        return NextResponse.json(
            { success: false, error: error.message || "Bootstrap failed" },
            { status: 500 }
        );
    }
}
