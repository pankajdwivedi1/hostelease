export const dynamic = "force-dynamic";

import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/dbAdapter";
import { assertTenantActive, getTenantFromRequest } from "@/lib/tenant";
import { sendMSG91_WidgetOTP, verifyMSG91_WidgetOTP } from "@/lib/msg91";
import { otpCache } from "@/lib/otpCache";
import { setAuthSessionCookie } from "@/lib/authSession";
import { recordGateHeartbeat, resolveHeartbeatTenantContext } from "@/lib/gateHeartbeatStore";

const resolveConfiguredPassword = (value: string | null | undefined, envKey: string, tenantSlug: string, schemaDefault = "") => {
    const dbValue = (value || "").trim();
    if (tenantSlug !== "ogi") {
        return dbValue;
    }
    const envValue = (process.env[envKey] || "").trim();
    if (envValue && (!dbValue || (schemaDefault && dbValue === schemaDefault))) {
        return envValue;
    }
    return dbValue || envValue;
};

export async function POST(request: NextRequest) {
    try {
        const tenant = await getTenantFromRequest();
        if (!tenant) {
            return NextResponse.json(
                { error: "College / tenant not found. Please access via your registered campus portal link." },
                { status: 404 }
            );
        }

        // 🔒 Subscription Guard: Prevent warden login if subscription has ended
        const subCheck = await assertTenantActive();
        if (!subCheck.allowed) {
            return subCheck.response;
        }

        const body = await request.json();
        const { password, hostelId, phoneNumber, otp, deviceId, deviceName } = body;

        if (!password) {
            return NextResponse.json(
                { error: "Password is required" },
                { status: 400 }
            );
        }

        if (!hostelId) {
            return NextResponse.json(
                { error: "Hostel selection is required" },
                { status: 400 }
            );
        }

        // 1. Handle GETPASS login (Supports dynamic gates like Main Gate, Gate 1, Gate 2)
        if (hostelId === 'getpass' || String(hostelId).startsWith('getpass_') || String(hostelId).startsWith('gate_')) {
            const settings = await db.settings.get();
            const gates: any[] = (settings?.notificationSettings as any)?.gatepassGates || (settings as any)?.gatepassGates || [];

            let targetGate: any = null;
            const hId = String(hostelId);
            if (hId.startsWith('getpass_')) {
                const gId = hId.replace('getpass_', '');
                targetGate = gates.find((g: any) => g.id === gId || g.name?.toUpperCase() === gId.toUpperCase());
            } else if (hId.startsWith('gate_')) {
                const gId = hId.replace('gate_', '');
                targetGate = gates.find((g: any) => g.id === gId || g.name?.toUpperCase() === gId.toUpperCase());
            }

            if (!targetGate && gates.length > 0) {
                targetGate = gates[0];
            }

            const gatePassword = targetGate?.password
                ? targetGate.password.trim()
                : resolveConfiguredPassword(settings?.getpassPassword, "GETPASS_LOGIN_PASSWORD", tenant.slug, "GET456");

            if (!gatePassword) {
                return NextResponse.json(
                    { error: "Gatepass authentication is not configured. Please set password in Manage Gatepass." },
                    { status: 503 }
                );
            }

            if (password.trim() === gatePassword.trim()) {
                const gateName = targetGate?.name || 'MAIN GATE';
                const gateMode = targetGate?.mode || (settings?.enableGateCameraScan ? 'camera' : 'qr');
                const gateId = targetGate?.id || 'main-gate';
                try {
                    const { slug } = await resolveHeartbeatTenantContext();
                    await recordGateHeartbeat({
                        tenantSlug: slug,
                        gateId,
                        gateName,
                        mode: gateMode,
                        deviceId: deviceId ? String(deviceId).trim() : undefined,
                        deviceName: deviceName ? String(deviceName).trim() : undefined,
                        status: "online",
                        ip: request.headers.get("x-forwarded-for") || undefined,
                    });
                } catch (_) {}
                const response = NextResponse.json({
                    success: true,
                    type: 'getpass',
                    gateId,
                    gateName: gateName,
                    gateMode: gateMode,
                    hostelName: gateName,
                    authorizedHostels: []
                }, { status: 200 });
                setAuthSessionCookie(response, { role: "getpass", tenantId: tenant._id, tenantSlug: tenant.slug });
                return response;
            } else {
                return NextResponse.json(
                    { error: `Invalid password for ${targetGate?.name || 'Gatepass'}` },
                    { status: 401 }
                );
            }
        }

        // 2. Try to find the specific hostel strictly within this tenant
        const hostel = await db.hostels.getById(hostelId);
        if (!hostel || (hostel.tenantId && hostel.tenantId !== tenant._id)) {
            return NextResponse.json(
                { error: "Invalid hostel selected" },
                { status: 404 }
            );
        }

        // 3. Fetch Global Settings & Warden Accounts for this tenant
        const settings = await db.settings.get();
        const globalPassword = resolveConfiguredPassword(settings?.wardenPassword, "WARDEN_LOGIN_PASSWORD", tenant.slug, "warden456");
        const wardenAccounts = settings?.wardenAccounts || [];

        // 4. Check for dedicated Multi-Hostel Account first
        const matchedAccount = wardenAccounts.find((acc: any) => {
            const hasHostel = acc.hostels && Array.isArray(acc.hostels) && acc.hostels.includes(hostel.name);
            const accPass = (acc.password || "").trim() || globalPassword;
            return hasHostel && accPass && password.trim() === accPass;
        });

        const validPassword = matchedAccount
            ? ((matchedAccount.password || "").trim() || globalPassword)
            : (resolveConfiguredPassword(hostel.wardenPassword, "WARDEN_LOGIN_PASSWORD", tenant.slug) || globalPassword);

        if (!validPassword) {
            return NextResponse.json(
                { error: "Warden authentication is not configured for this hostel." },
                { status: 503 }
            );
        }

        if (password.trim() !== validPassword.trim()) {
            return NextResponse.json(
                { error: "Invalid authentication key for this hostel" },
                { status: 401 }
            );
        }

        // 5. Match Registered Warden Mobile Number (from hostel.wardenUsername or matchedAccount)
        let cleanInputPhone = (phoneNumber || "").replace(/\D/g, "");
        if (cleanInputPhone.length > 10) {
            cleanInputPhone = cleanInputPhone.slice(-10);
        }

        if (!cleanInputPhone || cleanInputPhone.length < 10) {
            return NextResponse.json(
                { error: "Please enter your 10-digit registered warden mobile number." },
                { status: 400 }
            );
        }

        const extractNumbers = (str: string): string[] => {
            if (!str) return [];
            const matches = str.match(/\d{10}/g) || [];
            return Array.from(new Set(matches));
        };

        const registeredPhones = [
            ...extractNumbers(hostel.wardenUsername || ""),
            ...(matchedAccount ? extractNumbers(matchedAccount.phone || matchedAccount.username || "") : [])
        ];
        const isMatchedPhone = registeredPhones.includes(cleanInputPhone) ||
            (hostel.wardenUsername && hostel.wardenUsername.replace(/\D/g, "").includes(cleanInputPhone));

        if (!isMatchedPhone) {
            return NextResponse.json({
                error: `Mobile number +91 ${cleanInputPhone} is not registered for ${hostel.name}. Only the assigned warden mobile number can access this dashboard.`
            }, { status: 400 });
        }

        const cacheKey = `warden_${tenant._id}_${hostel._id}_${cleanInputPhone}`;

        // 6. Handle OTP Verification if OTP is supplied
        if (otp && typeof otp === "string" && otp.trim().length === 6) {
            const cached = otpCache.get(cacheKey);
            if (!cached) {
                return NextResponse.json({
                    error: "OTP session expired or not found. Please request a new OTP."
                }, { status: 400 });
            }

            if (Date.now() > cached.expires) {
                otpCache.delete(cacheKey);
                return NextResponse.json({
                    error: "OTP has expired. Please request a new OTP."
                }, { status: 400 });
            }

            const verifyRes = await verifyMSG91_WidgetOTP(cleanInputPhone, cached.reqId || "", otp.trim());
            if (!verifyRes.success) {
                return NextResponse.json({
                    error: verifyRes.error || "Invalid OTP entered. Please try again."
                }, { status: 400 });
            }

            otpCache.delete(cacheKey);

            const response = NextResponse.json({
                success: true,
                hostelName: matchedAccount ? matchedAccount.hostels.join(", ") : hostel.name,
                hostelId: hostel._id,
                authorizedHostels: matchedAccount ? matchedAccount.hostels : [hostel.name],
                wardenUsername: hostel.wardenUsername,
                wardenPhone: cleanInputPhone,
                tenantSlug: tenant.slug,
                tenantId: tenant._id
            }, { status: 200 });
            setAuthSessionCookie(response, {
                role: "warden",
                tenantId: tenant._id,
                tenantSlug: tenant.slug,
                phone: cleanInputPhone,
                hostelNames: matchedAccount ? matchedAccount.hostels : [hostel.name],
            });
            return response;
        }

        // 7. Send OTP via MSG91
        const smsResponse = await sendMSG91_WidgetOTP(cleanInputPhone);
        if (!smsResponse.success) {
            return NextResponse.json({
                error: `Failed to send OTP to ${cleanInputPhone}: ${smsResponse.error || "SMS service error"}`
            }, { status: 500 });
        }

        otpCache.set(cacheKey, {
            reqId: smsResponse.reqId,
            expires: Date.now() + 5 * 60 * 1000,
            phone: cleanInputPhone
        } as any);

        return NextResponse.json({
            success: true,
            requireOtp: true,
            reqId: smsResponse.reqId,
            phone: cleanInputPhone,
            message: `OTP sent successfully to registered warden number +91 ******${cleanInputPhone.slice(-4)}`
        }, { status: 200 });

    } catch (error: any) {
        console.error("❌ Error validating warden credentials:", error);
        return NextResponse.json(
            { error: `Authentication failed: ${error.message || 'Unknown error'}` },
            { status: 500 }
        );
    }
}
