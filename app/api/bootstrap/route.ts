export const dynamic = "force-dynamic";

import { NextRequest, NextResponse } from "next/server";
import { getTenantConfig, getSubscriptionStatus, getCurrentTenantId, getTenantFromRequest } from "@/lib/tenant";
import { buildEffectiveTenantPaymentConfig, resolveTenantPaymentConfig } from "@/lib/subscriptionPricing";
import { buildDefaultFormBuilderConfig } from "@/lib/formTemplates";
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
        const [settings, platformRows] = await Promise.all([
            db.settings.get().catch(() => null),
            prisma.platformSetting
                .findMany({
                    where: { id: { in: ["boss_maintenance_mode", "boss_payment_config"] } },
                })
                .catch(() => []),
        ]);

        const bankOpt = settings ? { universityBankDetails: settings.universityBankDetails } : undefined;
        const [config, subscription] = await Promise.all([
            getTenantConfig(bankOpt).catch(() => ({
                name: "Hosteleaze",
                logo: null,
                primaryColor: "#3b82f6",
                secondaryColor: "#1e40af",
                defaultCountryCode: "+91",
            })),
            getSubscriptionStatus(bankOpt).catch(() => ({
                isExpired: false,
                daysRemaining: 30,
                status: "active",
            })),
        ]);

        const maintenanceRow = platformRows.find((r) => r.id === "boss_maintenance_mode") || null;
        const paymentConfigRow = platformRows.find((r) => r.id === "boss_payment_config") || null;

        let paymentSettings: any = null;
        if (settings) {
            paymentSettings = buildEffectiveTenantPaymentConfig(
                paymentConfigRow?.settings,
                settings.universityBankDetails
            );
        } else {
            const resolvedTenantId =
                (subscription as any)?.tenantId ||
                (await getCurrentTenantId().catch(() => null));
            paymentSettings = await resolveTenantPaymentConfig(
                resolvedTenantId,
                settings?.universityBankDetails
            ).catch(() => null);
        }

        let safePaymentSettings: any = undefined;
        if (paymentSettings) {
            safePaymentSettings = { ...paymentSettings };
            delete safePaymentSettings.razorpayKeySecret;
        }

        const subscriptionWithPayment = subscription
            ? {
                  ...subscription,
                  ...(safePaymentSettings ? { paymentSettings: safePaymentSettings } : {}),
              }
            : {
                  isDefault: true,
                  ...(safePaymentSettings ? { paymentSettings: safePaymentSettings } : {}),
              };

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
        const tenantInfo = await getTenantFromRequest().catch(() => null);
        const savedFormConfig = Array.isArray(settings?.formBuilderConfig)
            ? settings.formBuilderConfig
            : [];
        const effectiveFormBuilderConfig = savedFormConfig.length > 0
            ? savedFormConfig
            : buildDefaultFormBuilderConfig({ tenantSlug: tenantInfo?.slug });

        return NextResponse.json(
            {
                success: true,
                maintenance,
                tenant: config,
                subscription: subscriptionWithPayment,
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
                    deanName: (settings?.universityBankDetails as any)?.deanName || "",
                    deanEmail: (settings?.universityBankDetails as any)?.deanEmail || (settings?.universityBankDetails as any)?.email || "",
                    deanPhone: settings?.deanPhone || (settings?.universityBankDetails as any)?.deanPhone || "",
                    paymentInstructions: settings?.paymentInstructions || "",
                    leaveApprovalMethod: settings?.leaveApprovalMethod || "app",
                    registrationFieldsConfig: settings?.registrationFieldsConfig || {},
                    formBuilderConfig: effectiveFormBuilderConfig,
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
