export const dynamic = "force-dynamic";

import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getTenantFromRequest } from "@/lib/tenant";
import { createSuperAdminQRChallenge } from "@/lib/superAdminQRStore";

export async function POST(request: Request) {
    try {
        const tenant = await getTenantFromRequest();
        if (!tenant) {
            return NextResponse.json(
                { error: "College / tenant not found. Please access via your registered campus portal link." },
                { status: 404 }
            );
        }

        const { password } = await request.json();
        const inputPassword = typeof password === "string" ? password.trim() : "";

        if (!inputPassword) {
            return NextResponse.json(
                { error: "Password is required" },
                { status: 400 }
            );
        }

        const isPlatformTenant = tenant.slug === "ogi";
        let allowedPassword = "";

        if (isPlatformTenant) {
            allowedPassword = (process.env.DEVELOPER_LOGIN_PASSWORD || process.env.SUPERADMIN_LOGIN_PASSWORD || "").trim();
            if (!allowedPassword) {
                try {
                    const ogiSettings = await prisma.adminSettings.findFirst({
                        where: { tenantId: tenant._id },
                        select: { developerPassword: true }
                    });
                    allowedPassword = (ogiSettings?.developerPassword || "").trim();
                } catch (dbError) {
                    console.warn("Could not fetch platform settings; using environment configuration only.");
                }
            }
            if (!allowedPassword) {
                return NextResponse.json(
                    { error: "Developer authentication is not configured. Set DEVELOPER_LOGIN_PASSWORD in the environment." },
                    { status: 503 }
                );
            }
        } else {
            const tenantSettings = await prisma.adminSettings.findFirst({
                where: { tenantId: tenant._id },
                select: { developerPassword: true }
            });
            allowedPassword = (tenantSettings?.developerPassword || "").trim();
            if (!allowedPassword) {
                return NextResponse.json(
                    { error: `Super Admin password is not configured for ${tenant.name}. Please click Forgot Password? to set it.` },
                    { status: 401 }
                );
            }
        }

        if (inputPassword === allowedPassword) {
            // Password verified! Generate dynamic 2-Factor QR code challenge scoped to this tenant
            const userAgent = request.headers.get("user-agent") || "";
            const forwardedFor = request.headers.get("x-forwarded-for") || "";
            const ip = forwardedFor ? forwardedFor.split(",")[0].trim() : "Internal";

            const challenge = createSuperAdminQRChallenge({
                userAgent,
                ip,
                tenantId: tenant._id,
                tenantSlug: tenant.slug,
                scope: isPlatformTenant ? "platform" : "tenant"
            });

            console.log(`🔐 [SUPERADMIN_AUTH:${tenant.slug}] Password verified. Generated QR challenge ${challenge.challengeId}`);

            return NextResponse.json({
                success: true,
                requiresQR: true,
                tenantSlug: tenant.slug,
                challengeId: challenge.challengeId,
                token: challenge.token,
                qrPayload: challenge.qrPayload,
                expiresInSeconds: challenge.expiresInSeconds
            });
        } else {
            return NextResponse.json(
                { error: "Invalid password" },
                { status: 401 }
            );
        }
    } catch (error: any) {
        console.error("Developer authentication error:", error);
        return NextResponse.json(
            { error: error?.message || "Internal server error" },
            { status: 500 }
        );
    }
}
