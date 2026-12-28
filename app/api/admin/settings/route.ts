import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/dbAdapter";
import { createCachedResponse } from "@/lib/cacheHelper";
import { getAuthSession, isPrivilegedSession, unauthorizedJson } from "@/lib/authSession";
import { broadcastGateSettingsUpdate } from "@/lib/eventEmitter";
import { invalidateTenantWhitelistCache } from "@/lib/wifiWhitelistCache";
import { getTenantFromRequest } from "@/lib/tenant";
import { buildDefaultFormBuilderConfig } from "@/lib/formTemplates";
import { normalizeAadhaarMode } from "@/lib/aadhaarVerify";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
    try {
        // ⚡ CONCURRENT EXECUTION: Run settings, platformConfig, hostels, and tenant metadata in parallel
        const [settingsRes, platformConfigRes, allHostelsRes, tenantRes] = await Promise.allSettled([
            db.settings.get(),
            (async () => {
                const { prisma } = await import("@/lib/prisma");
                return await prisma.platformSetting.findUnique({
                    where: { id: 'boss_payment_config' }
                });
            })(),
            db.hostels.getAll(),
            getTenantFromRequest()
        ]);

        const settings = settingsRes.status === "fulfilled" ? settingsRes.value : null;
        const platformConfig = platformConfigRes.status === "fulfilled" ? platformConfigRes.value : null;
        const allHostels = allHostelsRes.status === "fulfilled" ? allHostelsRes.value : [];
        const tenant = tenantRes.status === "fulfilled" ? tenantRes.value : null;

        const savedFormBuilderConfig = Array.isArray(settings?.formBuilderConfig)
            ? settings.formBuilderConfig
            : [];
        const effectiveFormBuilderConfig = savedFormBuilderConfig.length > 0
            ? savedFormBuilderConfig
            : buildDefaultFormBuilderConfig({ tenantSlug: tenant?.slug });

        // Only signed server sessions may see plaintext passwords (never trust client userType cookie/header)
        const session = getAuthSession(request);
        const isAdmin = isPrivilegedSession(session);

        let enforceMandatoryPush = false;
        if (platformConfig?.settings) {
            const s = platformConfig.settings as any;
            if (s.enforceMandatoryPush === true) enforceMandatoryPush = true;
        }

        if (settings?.notificationSettings?.enforceMandatoryPush === true) {
            enforceMandatoryPush = true;
        }

        let hostelAlertsMap: Record<string, boolean> = {};
        (allHostels || []).forEach((h: any) => {
            if (h?.name) {
                hostelAlertsMap[h.name.toUpperCase()] = h.allowStudentNotification !== false;
            }
        });

        return createCachedResponse({
            success: true,
            tenantSlug: tenant?.slug || null,
            tenantName: tenant?.name || null,
            hostelAlertsMap,
            locations: settings?.hostelLocations || [],
            startTime: settings?.attendanceStartTime || "21:00",
            endTime: settings?.attendanceEndTime || "22:00",
            registrationFieldsConfig: settings?.registrationFieldsConfig || {},
            aadhaarVerificationMode: normalizeAadhaarMode((settings?.registrationFieldsConfig as any)?.aadhaarVerificationMode),
            formBuilderConfig: effectiveFormBuilderConfig,
            formBuilderVersions: settings?.formBuilderVersions || [],
            universityBankDetails: settings?.universityBankDetails || {},
            hostelFeeAmount: settings?.hostelFeeAmount || 0,
            paymentInstructions: settings?.paymentInstructions || "",
            isPaymentEnabled: settings?.isPaymentEnabled || false,
            wardenPassword: isAdmin ? (settings?.wardenPassword || "") : "••••••••",
            adminPassword: isAdmin ? (settings?.adminPassword || "") : "••••••••",
            deanName: (settings?.universityBankDetails as any)?.deanName || "",
            deanEmail: (settings?.universityBankDetails as any)?.deanEmail || (settings?.universityBankDetails as any)?.email || "",
            deanPhone: settings?.deanPhone || settings?.universityBankDetails?.deanPhone || "",
            developerPassword: isAdmin ? (settings?.developerPassword || "") : "••••••••",
            superAdminPhone: settings?.superAdminPhone || settings?.universityBankDetails?.superAdminPhone || "",
            overlapRadius: settings?.overlapRadius || false,
            prioritizeAssignedHostel: settings?.prioritizeAssignedHostel || false,
            getpassPassword: isAdmin ? (settings?.getpassPassword || "") : "••••••••",
            wifiWhitelist: settings?.wifiWhitelist || [],
            enableManualAttendance: settings?.enableManualAttendance ?? false,
            notificationSettings: settings?.notificationSettings || {},
            leaveApprovalMethod: settings?.leaveApprovalMethod || 'app',
            enforceUniqueErpId: settings?.enforceUniqueErpId || false,
            enforceUniquePhone: settings?.enforceUniquePhone || false,
            enforceUniqueEmail: settings?.enforceUniqueEmail || false,
            enforceUniqueFace: settings?.enforceUniqueFace || false,
            allowWardenAddStudent: settings?.allowWardenAddStudent || false,
            allowDeanAddStudent: settings?.allowDeanAddStudent || false,
            allowWardenEditProfile: settings?.allowWardenEditProfile || false,
            allowDeanEditProfile: settings?.allowDeanEditProfile || false,
            allowWardenRemoveStudent: settings?.allowWardenRemoveStudent || false,
            allowDeanRemoveStudent: settings?.allowDeanRemoveStudent || false,
            allowBulkStudentUpdates: settings?.allowBulkStudentUpdates || false,
            allowBulkPermissionManagement: settings?.allowBulkPermissionManagement ?? true,
            superAdminNotifications: settings?.superAdminNotifications !== false,
            deanNotifications: settings?.deanNotifications !== false,
            parentNotifications: settings?.parentNotifications !== false,
            studentNotifications: settings?.studentNotifications !== false,
            enableVideoVoiceCall: ((settings?.notificationSettings as any)?.enableVideoVoiceCall ?? (settings as any)?.enableVideoVoiceCall) !== false,
            qrScanCooldownMinutes: settings?.qrScanCooldownMinutes !== undefined ? settings.qrScanCooldownMinutes : 5,
            allowEmergencyExitWithoutCooldown: settings?.allowEmergencyExitWithoutCooldown !== undefined ? settings.allowEmergencyExitWithoutCooldown : true,
            enableGateCameraScan: (() => {
                const notif = (settings?.notificationSettings as any) || {};
                const gates: any[] = notif.gatepassGates || (settings as any)?.gatepassGates || [];
                const anyCamera = Array.isArray(gates) && gates.some((g: any) => g.mode === 'camera');
                return anyCamera || notif.enableGateCameraScan === true || (settings as any)?.enableGateCameraScan === true;
            })(),
            gatepassGates: (settings?.notificationSettings as any)?.gatepassGates || (settings as any)?.gatepassGates || [],
            enforceMandatoryPush
        }, request, 0);
    } catch (error: any) {
        console.error("Error fetching admin settings:", error);
        return NextResponse.json(
            { error: error.message || "Failed to fetch settings" },
            { status: 500 }
        );
    }
}

// POST - Update admin settings
export async function POST(request: NextRequest) {
    try {
        const session = getAuthSession(request);
        if (!isPrivilegedSession(session)) {
            return unauthorizedJson("Administrator access required", 403);
        }

        const body = await request.json();
        const {
            locations,
            startTime,
            endTime,
            registrationFieldsConfig,
            formBuilderConfig,
            universityBankDetails,
            hostelFeeAmount,
            paymentInstructions,
            isPaymentEnabled,
            overlapRadius,
            prioritizeAssignedHostel,
            getpassPassword,
            wifiWhitelist,
            enableManualAttendance,
            adminPassword,
            wardenPassword,
            developerPassword,
            notificationSettings,
            leaveApprovalMethod,
            qrScanCooldownMinutes
        } = body;

        const updateData: any = {};
        if (locations) updateData.hostelLocations = locations;
        if (startTime) updateData.attendanceStartTime = startTime;
        if (endTime) updateData.attendanceEndTime = endTime;
        if (registrationFieldsConfig) {
            const existingForReg = await db.settings.get();
            const existingReg = (existingForReg?.registrationFieldsConfig && typeof existingForReg.registrationFieldsConfig === "object")
                ? existingForReg.registrationFieldsConfig
                : {};
            updateData.registrationFieldsConfig = {
                ...existingReg,
                ...registrationFieldsConfig,
            };
        }
        
        if (formBuilderConfig) {
            updateData.formBuilderConfig = formBuilderConfig;
        }

        if (universityBankDetails) {
            const existingSettings = await db.settings.get();
            const existingBankDetails = existingSettings?.universityBankDetails || {};
            const bankCopy = { ...universityBankDetails };
            if (typeof bankCopy.qrImage === "string" && bankCopy.qrImage.startsWith("data:image/")) {
                const { uploadDataUrlToR2IfNeeded } = await import("@/lib/r2Storage");
                const tenantForQr = await getTenantFromRequest().catch(() => null);
                const slugClean = String(tenantForQr?.slug || "default").toLowerCase().replace(/[^a-z0-9-]/g, "");
                bankCopy.qrImage = await uploadDataUrlToR2IfNeeded(bankCopy.qrImage, `tenants/${slugClean}/payment/qr`);
            }
            if (typeof bankCopy.customQrCodeUrl === "string" && bankCopy.customQrCodeUrl.startsWith("data:image/")) {
                const { uploadDataUrlToR2IfNeeded } = await import("@/lib/r2Storage");
                const tenantForQr = await getTenantFromRequest().catch(() => null);
                const slugClean = String(tenantForQr?.slug || "default").toLowerCase().replace(/[^a-z0-9-]/g, "");
                bankCopy.customQrCodeUrl = await uploadDataUrlToR2IfNeeded(bankCopy.customQrCodeUrl, `tenants/${slugClean}/payment/qr`);
            }
            updateData.universityBankDetails = {
                ...existingBankDetails,
                ...bankCopy
            };
        }
        if (hostelFeeAmount !== undefined) updateData.hostelFeeAmount = hostelFeeAmount;
        if (paymentInstructions !== undefined) updateData.paymentInstructions = paymentInstructions;
        if (isPaymentEnabled !== undefined) updateData.isPaymentEnabled = isPaymentEnabled;
        if (overlapRadius !== undefined) updateData.overlapRadius = overlapRadius;
        if (prioritizeAssignedHostel !== undefined) updateData.prioritizeAssignedHostel = prioritizeAssignedHostel;
        if (getpassPassword !== undefined) updateData.getpassPassword = typeof getpassPassword === 'string' ? getpassPassword.trim() : getpassPassword;
        if (wifiWhitelist !== undefined) updateData.wifiWhitelist = wifiWhitelist;
        if (enableManualAttendance !== undefined) updateData.enableManualAttendance = enableManualAttendance;
        if (adminPassword !== undefined) updateData.adminPassword = typeof adminPassword === 'string' ? adminPassword.trim() : adminPassword;
        if (wardenPassword !== undefined) updateData.wardenPassword = typeof wardenPassword === 'string' ? wardenPassword.trim() : wardenPassword;
        if (developerPassword !== undefined) updateData.developerPassword = typeof developerPassword === 'string' ? developerPassword.trim() : developerPassword;
        if (notificationSettings !== undefined) updateData.notificationSettings = notificationSettings;
        if (leaveApprovalMethod !== undefined) updateData.leaveApprovalMethod = leaveApprovalMethod;
        if (qrScanCooldownMinutes !== undefined) updateData.qrScanCooldownMinutes = Number(qrScanCooldownMinutes);
        if (body.deanPhone !== undefined) {
            let cleanPhone = String(body.deanPhone).replace(/\D/g, "");
            if (cleanPhone.length > 10) cleanPhone = cleanPhone.slice(-10);
            updateData.deanPhone = cleanPhone;
            const currentSettings = await db.settings.get();
            const bankDetails = (currentSettings?.universityBankDetails as any) || {};
            updateData.universityBankDetails = {
                ...bankDetails,
                deanPhone: cleanPhone
            };
        }
        if (body.superAdminPhone !== undefined) {
            let cleanPhone = String(body.superAdminPhone).replace(/\D/g, "");
            if (cleanPhone.length > 10) cleanPhone = cleanPhone.slice(-10);
            updateData.superAdminPhone = cleanPhone;
            const currentSettings = await db.settings.get();
            const bankDetails = (currentSettings?.universityBankDetails as any) || (updateData.universityBankDetails || {});
            updateData.universityBankDetails = {
                ...bankDetails,
                superAdminPhone: cleanPhone
            };
        }

        // Dynamic field safeguard rules
        if (body.enforceUniqueErpId !== undefined) updateData.enforceUniqueErpId = body.enforceUniqueErpId;
        if (body.enforceUniquePhone !== undefined) updateData.enforceUniquePhone = body.enforceUniquePhone;
        if (body.enforceUniqueEmail !== undefined) updateData.enforceUniqueEmail = body.enforceUniqueEmail;
        if (body.enforceUniqueFace !== undefined) updateData.enforceUniqueFace = body.enforceUniqueFace;

        // Aadhaar Secure QR onboarding mode (off | optional | required), stored in registrationFieldsConfig JSON
        if (body.aadhaarVerificationMode !== undefined) {
            const currentSettings = await db.settings.get();
            const existingRegCfg = (currentSettings?.registrationFieldsConfig && typeof currentSettings.registrationFieldsConfig === "object")
                ? currentSettings.registrationFieldsConfig
                : {};
            const baseRegCfg = (updateData.registrationFieldsConfig && typeof updateData.registrationFieldsConfig === "object")
                ? updateData.registrationFieldsConfig
                : existingRegCfg;
            updateData.registrationFieldsConfig = {
                ...existingRegCfg,
                ...baseRegCfg,
                aadhaarVerificationMode: normalizeAadhaarMode(body.aadhaarVerificationMode),
            };
        }

        // Manual registration delegation rules
        const tenantId = await db.getTenantIdOrThrow();
        let hostelRowsUpdated = false;
        if (body.allowWardenAddStudent !== undefined) {
            updateData.allowWardenAddStudent = body.allowWardenAddStudent;
            const { prisma } = await import("@/lib/prisma");
            await prisma.hostel.updateMany({ where: { tenantId }, data: { allowWardenAddStudent: body.allowWardenAddStudent } }).catch(() => {});
            hostelRowsUpdated = true;
        }
        if (body.allowDeanAddStudent !== undefined) updateData.allowDeanAddStudent = body.allowDeanAddStudent;
        if (body.allowWardenEditProfile !== undefined) {
            updateData.allowWardenEditProfile = body.allowWardenEditProfile;
            const { prisma } = await import("@/lib/prisma");
            await prisma.hostel.updateMany({ where: { tenantId }, data: { allowWardenEditProfile: body.allowWardenEditProfile } }).catch(() => {});
            hostelRowsUpdated = true;
        }
        if (body.allowDeanEditProfile !== undefined) updateData.allowDeanEditProfile = body.allowDeanEditProfile;
        if (body.allowWardenRemoveStudent !== undefined) {
            updateData.allowWardenRemoveStudent = body.allowWardenRemoveStudent;
            const { prisma } = await import("@/lib/prisma");
            await prisma.hostel.updateMany({ where: { tenantId }, data: { allowWardenRemoveStudent: body.allowWardenRemoveStudent } }).catch(() => {});
            hostelRowsUpdated = true;
        }
        if (hostelRowsUpdated) {
            db.clearHostelsCache(tenantId);
        }
        if (body.allowDeanRemoveStudent !== undefined) updateData.allowDeanRemoveStudent = body.allowDeanRemoveStudent;
        if (body.allowBulkStudentUpdates !== undefined) updateData.allowBulkStudentUpdates = body.allowBulkStudentUpdates;
        if (body.allowBulkPermissionManagement !== undefined) updateData.allowBulkPermissionManagement = body.allowBulkPermissionManagement;

        // Role-based notification master switches
        if (body.superAdminNotifications !== undefined) updateData.superAdminNotifications = body.superAdminNotifications;
        if (body.deanNotifications !== undefined) updateData.deanNotifications = body.deanNotifications;
        if (body.parentNotifications !== undefined) updateData.parentNotifications = body.parentNotifications;
        if (body.studentNotifications !== undefined) updateData.studentNotifications = body.studentNotifications;
        if (body.enableGateCameraScan !== undefined || body.gatepassGates !== undefined) {
            const currentSettings = await db.settings.get();
            const notifSettings = (currentSettings?.notificationSettings as any) || {};
            const isCam = body.enableGateCameraScan !== undefined 
                ? body.enableGateCameraScan === true 
                : (Array.isArray(body.gatepassGates) ? body.gatepassGates.some((g: any) => g.mode === 'camera') : false);
            updateData.notificationSettings = {
                ...notifSettings,
                ...(updateData.notificationSettings || {}),
                enableGateCameraScan: isCam,
                ...(body.gatepassGates !== undefined ? { gatepassGates: body.gatepassGates } : {})
            };
        }
        if (body.enableVideoVoiceCall !== undefined) {
            updateData.enableVideoVoiceCall = body.enableVideoVoiceCall === true;
            const currentSettings = await db.settings.get();
            const notifSettings = (currentSettings?.notificationSettings as any) || {};
            updateData.notificationSettings = {
                ...notifSettings,
                ...(updateData.notificationSettings || {}),
                enableVideoVoiceCall: body.enableVideoVoiceCall === true
            };
        }

        const settings = await db.settings.update(updateData);
        invalidateTenantWhitelistCache(tenantId);

        // ⚡ INSTANT REALTIME BROADCAST: Notify all active gatepass screens across campus immediately on any change
        const notif = (settings?.notificationSettings as any) || (updateData?.notificationSettings as any) || {};
        const broadcastGates = notif.gatepassGates || body.gatepassGates || [];
        const broadcastIsCam = notif.enableGateCameraScan !== undefined 
            ? notif.enableGateCameraScan 
            : (Array.isArray(broadcastGates) ? broadcastGates.some((g: any) => g.mode === 'camera') : false);

        broadcastGateSettingsUpdate({
            tenantId,
            gatepassGates: broadcastGates,
            enableGateCameraScan: broadcastIsCam,
            qrScanCooldownMinutes: settings?.qrScanCooldownMinutes ?? 3,
            enableVideoVoiceCall: notif.enableVideoVoiceCall !== false,
            notificationSettings: notif,
            startTime: settings?.attendanceStartTime || updateData.attendanceStartTime,
            endTime: settings?.attendanceEndTime || updateData.attendanceEndTime,
            superAdminNotifications: settings?.superAdminNotifications !== false,
            deanNotifications: settings?.deanNotifications !== false,
            parentNotifications: settings?.parentNotifications !== false,
            studentNotifications: settings?.studentNotifications !== false,
            timestamp: Date.now()
        });

        // Attendance time is updated in settings; daily attendance slot is already shown directly in student & admin dashboards.
        return NextResponse.json({
            success: true,
            settings,
            startTime: settings?.attendanceStartTime || updateData.attendanceStartTime,
            endTime: settings?.attendanceEndTime || updateData.attendanceEndTime
        });
    } catch (error: any) {
        console.error("Error updating admin settings:", error);
        return NextResponse.json(
            { error: error.message || "Failed to update settings" },
            { status: 500 }
        );
    }
}


