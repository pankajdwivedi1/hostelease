import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/dbAdapter";
import { getTenantFromRequest } from "@/lib/tenant";
import { sendMSG91_WidgetOTP, verifyMSG91_WidgetOTP } from "@/lib/msg91";
import { deleteOtpEntry, getOtpEntry, saveOtpEntry } from "@/lib/otpCache";
import { checkRateLimit } from "@/lib/rateLimit";
import { setAuthSessionCookie } from "@/lib/authSession";

const resolveConfiguredPassword = (value: string | undefined, envKey: string, tenantSlug: string, schemaDefault: string) => {
  const dbValue = (value || "").trim();
  if (tenantSlug !== "ogi") {
    return dbValue;
  }
  const envValue = (process.env[envKey] || "").trim();
  if (envValue && (!dbValue || dbValue === schemaDefault)) {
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

    const body = await request.json();
    const { password, phoneNumber, otp } = body;

    if (!password) {
      return NextResponse.json(
        { error: "Password is required" },
        { status: 400 }
      );
    }

    // Fetch strictly from this tenant's settings
    const settings = await db.settings.get();
    const configuredPassword = resolveConfiguredPassword(settings?.adminPassword, "ADMIN_LOGIN_PASSWORD", tenant.slug, "pankajdwivedi81");

    if (!configuredPassword) {
      return NextResponse.json(
        { error: "Admin authentication is not configured for this college." },
        { status: 503 }
      );
    }

    if (password.trim() !== configuredPassword) {
      return NextResponse.json(
        { error: "Invalid authentication key" },
        { status: 401 }
      );
    }

    // Match Registered Dean Mobile Number
    let cleanInputPhone = (phoneNumber || "").replace(/\D/g, "");
    if (cleanInputPhone.length > 10) {
      cleanInputPhone = cleanInputPhone.slice(-10);
    }

    if (!cleanInputPhone || cleanInputPhone.length < 10) {
      return NextResponse.json(
        { error: "Please enter your 10-digit registered Dean mobile number." },
        { status: 400 }
      );
    }

    const bankDetails: any = settings?.universityBankDetails || {};
    let registeredDeanPhone = (settings?.deanPhone || bankDetails?.deanPhone || "").replace(/\D/g, "");
    if (registeredDeanPhone.length > 10) registeredDeanPhone = registeredDeanPhone.slice(-10);

    let fallbackPhone = (bankDetails?.contactPhone || "").replace(/\D/g, "");
    if (fallbackPhone.length > 10) fallbackPhone = fallbackPhone.slice(-10);

    const effectiveRegisteredPhone =
      registeredDeanPhone.length === 10
        ? registeredDeanPhone
        : fallbackPhone.length === 10
          ? fallbackPhone
          : "";

    if (!effectiveRegisteredPhone || cleanInputPhone !== effectiveRegisteredPhone) {
      return NextResponse.json({
        error: `Mobile number +91 ${cleanInputPhone} does not match the registered Dean mobile number for ${tenant.name}.`
      }, { status: 400 });
    }

    const cacheKey = `dean_auth_${tenant._id}_${cleanInputPhone}`;

    // Handle OTP verification if supplied
    if (otp && typeof otp === "string" && otp.trim().length === 6) {
      const cached = await getOtpEntry(cacheKey);
      if (!cached) {
        return NextResponse.json({
          error: "OTP session expired or not found. Please request a new OTP."
        }, { status: 400 });
      }

      if (Date.now() > cached.expires) {
        await deleteOtpEntry(cacheKey);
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

      await deleteOtpEntry(cacheKey);

      const response = NextResponse.json({
        success: true,
        role: "dean",
        deanPhone: cleanInputPhone,
        tenantSlug: tenant.slug,
        tenantId: tenant._id
      }, { status: 200 });
      setAuthSessionCookie(response, {
        role: "admin",
        tenantId: tenant._id,
        tenantSlug: tenant.slug,
        phone: cleanInputPhone
      });
      return response;
    }

    const rl = checkRateLimit({
      key: `dean_otp_${tenant._id}_${cleanInputPhone}`,
      limit: 5,
      windowMs: 5 * 60 * 1000,
    });
    if (!rl.allowed) {
      return NextResponse.json(
        { error: `Too many OTP requests. Please wait ${rl.retryAfterSeconds}s before trying again.` },
        { status: 429, headers: { "Retry-After": String(rl.retryAfterSeconds) } }
      );
    }

    // Send OTP via MSG91
    const smsResponse = await sendMSG91_WidgetOTP(cleanInputPhone);
    if (!smsResponse.success) {
      return NextResponse.json({
        error: `Failed to send OTP to ${cleanInputPhone}: ${smsResponse.error || "SMS service error"}`
      }, { status: 500 });
    }

    await saveOtpEntry(cacheKey, {
      reqId: smsResponse.reqId,
      expires: Date.now() + 5 * 60 * 1000,
    });

    return NextResponse.json({
      success: true,
      requireOtp: true,
      reqId: smsResponse.reqId,
      phone: cleanInputPhone,
      message: `OTP sent successfully to Dean registered mobile number +91 ******${cleanInputPhone.slice(-4)}`
    }, { status: 200 });

  } catch (error: any) {
    console.error("Error validating admin credentials:", error);
    return NextResponse.json(
      { error: "Failed to validate credentials" },
      { status: 500 }
    );
  }
}
