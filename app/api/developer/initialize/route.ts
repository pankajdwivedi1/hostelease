export const dynamic = "force-dynamic";

import { NextResponse } from "next/server";
import { db } from "@/lib/dbAdapter";
import { prisma } from "@/lib/prisma";
import { getTenantFromRequest } from "@/lib/tenant";
import { setAuthSessionCookie } from "@/lib/authSession";

export async function POST(request: Request) {
    try {
        const tenant = await getTenantFromRequest();
        if (!tenant) {
            return NextResponse.json(
                { error: "College / tenant not found." },
                { status: 404 }
            );
        }

        const { password } = await request.json();
        const cleanPassword = typeof password === "string" ? password.trim() : "";

        if (!cleanPassword || cleanPassword.length < 6) {
            return NextResponse.json(
                { error: "Password must be at least 6 characters" },
                { status: 400 }
            );
        }

        const isPlatformTenant = tenant.slug === "ogi";
        if (isPlatformTenant) {
            const [bossAuth, globalDevSettings] = await Promise.all([
                prisma.platformSetting.findUnique({ where: { id: "boss_superadmin_auth" } }).catch(() => null),
                prisma.adminSettings.findFirst({
                    where: { tenantId: tenant._id, developerPassword: { not: null } },
                    select: { id: true, developerPassword: true }
                }).catch(() => null)
            ]);
            if (
                process.env.DEVELOPER_LOGIN_PASSWORD ||
                process.env.SUPERADMIN_LOGIN_PASSWORD ||
                bossAuth ||
                (globalDevSettings?.developerPassword && globalDevSettings.developerPassword.trim() !== "")
            ) {
                return NextResponse.json(
                    { error: "Developer account is already initialized" },
                    { status: 403 }
                );
            }
        } else {
            const tenantSettings = await prisma.adminSettings.findFirst({
                where: { tenantId: tenant._id },
                select: { developerPassword: true }
            }).catch(() => null);
            if (tenantSettings?.developerPassword && tenantSettings.developerPassword.trim() !== "") {
                return NextResponse.json(
                    { error: "Super Admin password is already initialized for this college" },
                    { status: 403 }
                );
            }
        }

        // Initialize developer password for this tenant
        await db.settings.update({ developerPassword: cleanPassword });

        const response = NextResponse.json({
            success: true,
            message: "Developer account initialized successfully"
        });
        setAuthSessionCookie(response, {
            role: "superadmin",
            scope: isPlatformTenant ? "platform" : "tenant",
            tenantId: tenant._id,
            tenantSlug: tenant.slug
        });
        return response;
    } catch (error: any) {
        console.error("Developer initialization error:", error);
        return NextResponse.json(
            { error: error.message || "Internal server error" },
            { status: 500 }
        );
    }
}
