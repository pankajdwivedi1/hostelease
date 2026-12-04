export const dynamic = "force-dynamic";

import { NextRequest, NextResponse } from "next/server";
import { getTenantFromRequest } from "@/lib/tenant";
import { otpCache } from "@/lib/otpCache";
import { verifyMSG91_WidgetOTP } from "@/lib/msg91";
import { db } from "@/lib/dbAdapter";
import { setAuthSessionCookie } from "@/lib/authSession";

export async function POST(request: NextRequest) {
  try {
    const tenant = await getTenantFromRequest();
    if (!tenant) {
      return NextResponse.json({ success: false, error: "College / tenant not found" }, { status: 404 });
    }

    const { phoneNumber, otp, reqId } = await request.json();
    if (!phoneNumber || !otp) {
      return NextResponse.json({ success: false, error: "Phone number and OTP are required" }, { status: 400 });
    }

    // Clean phone number
    let cleaned = phoneNumber.replace(/\D/g, "");
    if (cleaned.length < 7 || cleaned.length > 15) {
      return NextResponse.json({ success: false, error: "Please enter a valid mobile number (7 to 15 digits)" }, { status: 400 });
    }

    // Verify that this parent phone is actually registered to a student in THIS tenant
    const coreDigits = cleaned.length >= 10 ? cleaned.slice(-10) : cleaned;
    const spaceFormatted = coreDigits.length === 10 ? `${coreDigits.slice(0, 5)} ${coreDigits.slice(5)}` : coreDigits;
    let students = await db.students.list({ search: coreDigits });
    if (!students || students.length === 0) {
      students = await db.students.list({ search: spaceFormatted });
    }
    const cleanDbPhone = (num: string | null | undefined) => (num ? String(num).replace(/\D/g, "") : "");
    const hasRegisteredWard = (students || []).some((s: any) =>
      cleanDbPhone(s.fatherNumber).endsWith(coreDigits) ||
      cleanDbPhone(s.motherNumber).endsWith(coreDigits) ||
      cleanDbPhone(s.localGuardianPhoneNumber).endsWith(coreDigits)
    );
    if (!hasRegisteredWard) {
      return NextResponse.json({
        success: false,
        error: "This mobile number is not registered as a parent/guardian for any student in this college."
      }, { status: 403 });
    }

    // If client provided reqId, we can verify statelessly directly via MSG91!
    if (reqId) {
      const verification = await verifyMSG91_WidgetOTP(cleaned, reqId, otp);
      if (!verification.success) {
        return NextResponse.json({ success: false, error: verification.error || "Invalid OTP" }, { status: 400 });
      }
      
      otpCache.delete(cleaned);
      console.log(`[PARENT LOGIN] Stateless verification successful for phone: ${cleaned}`);
      const response = NextResponse.json({ success: true, message: "OTP verified successfully" });
      setAuthSessionCookie(response, { role: "parent", tenantId: tenant._id, tenantSlug: tenant.slug, phone: cleaned });
      return response;
    }

    const cachedData = otpCache.get(cleaned);

    if (!cachedData) {
      return NextResponse.json({ success: false, error: "OTP expired or not found. Please request a new one." }, { status: 400 });
    }

    if (Date.now() > cachedData.expires) {
      otpCache.delete(cleaned);
      return NextResponse.json({ success: false, error: "OTP expired. Please request a new one." }, { status: 400 });
    }

    // Verify
    if (cachedData.otp) {
      if (cachedData.otp !== otp) {
        return NextResponse.json({ success: false, error: "Invalid OTP" }, { status: 400 });
      }
    } else {
      // Verify using MSG91 Widget API
      const verification = await verifyMSG91_WidgetOTP(cleaned, cachedData.reqId as string, otp);
      if (!verification.success) {
        return NextResponse.json({ success: false, error: verification.error || "Invalid OTP" }, { status: 400 });
      }
    }

    // Clear cache after successful verification
    otpCache.delete(cleaned);
    console.log(`[PARENT LOGIN] Verification successful for phone: ${cleaned}`);
    
    const response = NextResponse.json({ success: true, message: "OTP verified successfully" });
    setAuthSessionCookie(response, { role: "parent", tenantId: tenant._id, tenantSlug: tenant.slug, phone: cleaned });
    return response;
  } catch (error: any) {
    console.error("❌ Verify OTP crash:", error);
    return NextResponse.json({ success: false, error: error.message || "Verification failed" }, { status: 500 });
  }
}
