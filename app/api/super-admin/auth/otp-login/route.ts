export const dynamic = "force-dynamic";

import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/dbAdapter";
import { getTenantFromRequest } from "@/lib/tenant";
import { sendMSG91_WidgetOTP, verifyMSG91_WidgetOTP } from "@/lib/msg91";
import { deleteOtpEntry, getOtpEntry, saveOtpEntry } from "@/lib/otpCache";
import { setAuthSessionCookie } from "@/lib/authSession";
import { getSuperAdminQRChallenge, saveSuperAdminQRChallenge } from "@/lib/superAdminQRStore";

export async function POST(request: NextRequest) {
    try {
        const body = await request.json();
        const { action, otp, challengeId } = body;

        const tenant = await getTenantFromRequest().catch(() => null);
        const isPlatformTenant = !tenant || tenant.slug === "ogi";

        // 1. Resolve registered Super Admin / Dean / Contact Phone for this tenant
        let registeredPhone = "";
        try {
            const settings = await db.settings.get();
            const bankDetails = (settings?.universityBankDetails as any) || {};
            const rawPhone = (
                settings?.superAdminPhone ||
                bankDetails.superAdminPhone ||
                settings?.deanPhone ||
                bankDetails.deanPhone ||
                bankDetails.contactPhone ||
                (isPlatformTenant ? process.env.SUPERADMIN_PHONE : "") ||
                ""
            ).replace(/\D/g, "");
            registeredPhone = rawPhone.length > 10 ? rawPhone.slice(-10) : rawPhone;
        } catch (dbErr) {
            console.warn("DB settings fetch failed in otp-login:", dbErr);
        }

        if (!registeredPhone && isPlatformTenant && process.env.SUPERADMIN_PHONE) {
            registeredPhone = process.env.SUPERADMIN_PHONE.replace(/\D/g, "").slice(-10);
        }

        if (!registeredPhone || registeredPhone.length !== 10) {
            return NextResponse.json({
                success: false,
                error: "No registered Super Admin phone number found in system settings."
            }, { status: 400 });
        }

        const cacheKey = `superadmin_login_otp_${tenant?._id || "platform"}_${registeredPhone}`;

        // ACTION A: REQUEST OTP
        if (action === "request-otp") {
            const smsResponse = await sendMSG91_WidgetOTP(registeredPhone);

            if (!smsResponse.success) {
                return NextResponse.json({
                    success: false,
                    error: `Failed to send SMS OTP: ${smsResponse.error || "SMS Gateway Error"}`
                }, { status: 500 });
            }

            const expires = Date.now() + 5 * 60 * 1000; // 5 min
            await saveOtpEntry(cacheKey, {
                reqId: smsResponse.reqId,
                expires
            });

            const maskedPhone = "******" + registeredPhone.slice(-4);
            return NextResponse.json({
                success: true,
                maskedPhone,
                message: `6-digit OTP sent to registered mobile: ${maskedPhone}`
            });
        }

        // ACTION B: VERIFY OTP & ISSUE AUTH SESSION
        if (action === "verify-otp") {
            const cleanOtp = (otp || "").toString().trim();
            if (!cleanOtp || cleanOtp.length !== 6) {
                return NextResponse.json({
                    success: false,
                    error: "Please enter a valid 6-digit OTP."
                }, { status: 400 });
            }

            const cached = await getOtpEntry(cacheKey);
            if (!cached) {
                return NextResponse.json({
                    success: false,
                    error: "OTP has expired or was not requested. Please request a new OTP."
                }, { status: 400 });
            }

            if (Date.now() > cached.expires) {
                await deleteOtpEntry(cacheKey);
                return NextResponse.json({
                    success: false,
                    error: "OTP has expired. Please request a fresh OTP."
                }, { status: 400 });
            }

            const verification = await verifyMSG91_WidgetOTP(registeredPhone, cached.reqId || "", cleanOtp);
            if (!verification.success) {
                return NextResponse.json({
                    success: false,
                    error: verification.error || "Invalid OTP code entered."
                }, { status: 400 });
            }

            // OTP valid! Clear cache
            await deleteOtpEntry(cacheKey);

            // If this was paired with a QR challenge on screen, mark the challenge approved (memory + DB)
            if (challengeId) {
                const session = await getSuperAdminQRChallenge(challengeId);
                if (session) {
                    session.status = "APPROVED";
                    session.approvedBy = "SuperAdminOTPAuth";
                    await saveSuperAdminQRChallenge(session);
                }
            }

            // Issue authenticated session cookies scoped appropriately
            const response = NextResponse.json({
                success: true,
                tenantSlug: tenant?.slug,
                message: "Super Admin authenticated successfully via OTP"
            });

            setAuthSessionCookie(response, {
                role: "superadmin",
                scope: isPlatformTenant ? "platform" : "tenant",
                tenantId: tenant?._id,
                tenantSlug: tenant?.slug,
                phone: registeredPhone
            });

            if (tenant?.slug) {
                response.cookies.set("tenant-slug", tenant.slug, {
                    path: "/",
                    maxAge: 60 * 60 * 24 * 180,
                    sameSite: "lax",
                    httpOnly: false
                });
            }

            response.cookies.set("userType", "superadmin", {
                path: "/",
                maxAge: 315360000,
                sameSite: "lax",
                httpOnly: false
            });

            response.cookies.set("tenant-expired", "false", {
                path: "/",
                maxAge: 315360000,
                sameSite: "lax",
                httpOnly: false
            });

            console.log(`✅ [SUPERADMIN_AUTH] Super Admin logged in successfully via mobile OTP.`);
            return response;
        }

        return NextResponse.json({ success: false, error: "Invalid action" }, { status: 400 });
    } catch (err: any) {
        console.error("Super Admin OTP Login exception:", err);
        return NextResponse.json({ success: false, error: err?.message || "Internal server error" }, { status: 500 });
    }
}
