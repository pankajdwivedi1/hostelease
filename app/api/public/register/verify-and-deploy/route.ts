export const dynamic = "force-dynamic";

import { NextRequest, NextResponse } from "next/server";
import { verifyMSG91_WidgetOTP } from "@/lib/msg91";
import { deleteOtpEntry, getOtpEntry } from "@/lib/otpCache";
import { allocateNextCampusCode } from "@/lib/campusCode";
import { buildDefaultFormBuilderConfig } from "@/lib/formTemplates";
import { prisma } from "@/lib/prisma";
import crypto from "crypto";

export async function POST(request: NextRequest) {
    try {
        const body = await request.json();
        // Here `accessToken` is actually the 6-digit OTP entered by the user
        const { name, slug, adminEmail, contactName, contactPhone, totalHostelars, adminPassword, accessToken } = body;

        if (!name || !slug || !adminEmail || !contactName || !contactPhone || !totalHostelars || !accessToken) {
            return NextResponse.json({ success: false, error: "Missing required fields or OTP code." }, { status: 400 });
        }

        const chosenAdminPassword = typeof adminPassword === "string" && adminPassword.trim().length >= 6
            ? adminPassword.trim()
            : crypto.randomBytes(6).toString("hex");

        let cleaned = contactPhone.replace(/\D/g, "");
        if (cleaned.length < 7 || cleaned.length > 15) {
            return NextResponse.json({ success: false, error: "Please enter a valid mobile number (7 to 15 digits)" }, { status: 400 });
        }

        // Verify OTP using stored state (memory + DB fallback)
        const otpKey = "register_" + cleaned;
        const cachedData = await getOtpEntry(otpKey);
        
        if (!cachedData || (!cachedData.reqId && !cachedData.otp)) {
            return NextResponse.json({ success: false, error: "OTP expired or not requested. Please request a new OTP." }, { status: 400 });
        }
        
        if (Date.now() > cachedData.expires) {
            await deleteOtpEntry(otpKey);
            return NextResponse.json({ success: false, error: "OTP expired. Please request a new OTP." }, { status: 400 });
        }

        if (cachedData.otp) {
            if (cachedData.otp !== accessToken) {
                return NextResponse.json({ success: false, error: "Invalid OTP Code" }, { status: 400 });
            }
        } else {
            const verification = await verifyMSG91_WidgetOTP(cleaned, cachedData.reqId!, accessToken);
            if (!verification.success) {
                return NextResponse.json({ success: false, error: verification.error || "Invalid OTP Code" }, { status: 400 });
            }
        }

        // OTP verified successfully, clear stored entry
        await deleteOtpEntry(otpKey);

        const cleanSlug = slug.toLowerCase().trim().replace(/[^a-z0-9-]/g, "");
        if (!cleanSlug || cleanSlug === "ogi" || cleanSlug === "oist" || cleanSlug === "www" || cleanSlug === "default" || cleanSlug === "localhost") {
            return NextResponse.json({ success: false, error: "This subdomain slug is reserved. Please choose another." }, { status: 400 });
        }

        // Check if slug exists in Prisma (Railway PostgreSQL)
        const existingInPrisma = await prisma.tenant.findUnique({
            where: { slug: cleanSlug }
        }).catch(() => null);

        if (existingInPrisma) {
            return NextResponse.json({ success: false, error: "This subdomain slug is already taken. Please choose another." }, { status: 409 });
        }

        const tenantId = crypto.randomUUID();
        const campusCode = await allocateNextCampusCode();
        const tenantEndDate = new Date(Date.now() + 14 * 24 * 60 * 60 * 1000); // 14 days trial

        // Extract default country code from contactPhone (e.g. +61 or +91)
        const countryCodeMatch = contactPhone.match(/^\+\d+/);
        const derivedCountryCode = countryCodeMatch ? countryCodeMatch[0] : "+91";
        const deanPhone10 = cleaned.length > 10 ? cleaned.slice(-10) : cleaned;

        const bankDetails = {
            contactName,
            contactPhone,
            deanPhone: deanPhone10,
            totalHostelars,
            defaultCountryCode: derivedCountryCode
        };

        // Atomically deploy Tenant + initial AdminSettings in Railway PostgreSQL (Prisma batch transaction)
        await prisma.$transaction([
            (prisma.tenant as any).create({
                data: {
                    id: tenantId,
                    name,
                    slug: cleanSlug,
                    campusCode,
                    adminEmail,
                    subscriptionStatus: 'trial',
                    primaryColor: '#3b82f6',
                    isActive: true,
                    subscriptionEndDate: tenantEndDate
                }
            }),
            prisma.adminSettings.create({
                data: {
                    tenantId: tenantId,
                    adminPassword: chosenAdminPassword,
                    wardenPassword: "",
                    getpassPassword: "",
                    formBuilderConfig: buildDefaultFormBuilderConfig({ tenantSlug: cleanSlug }) as any,
                    universityBankDetails: bankDetails as any
                }
            })
        ]);

        // Return success and tenant-specific credentials (never expose global env passwords)
        return NextResponse.json({
            success: true,
            tenant: {
                _id: tenantId,
                name: name,
                slug: cleanSlug,
                campusCode,
                adminEmail: adminEmail,
                deanPhone: deanPhone10,
                defaultAdminPass: typeof adminPassword === "string" && adminPassword.trim().length >= 6
                    ? "Password set by you during registration"
                    : chosenAdminPassword,
                passwordSetByUser: typeof adminPassword === "string" && adminPassword.trim().length >= 6
            }
        });
    } catch (error: any) {
        console.error("Error in public verify-and-deploy:", error);
        return NextResponse.json({ success: false, error: error.message }, { status: 500 });
    }
}
