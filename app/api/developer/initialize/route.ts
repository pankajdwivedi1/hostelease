export const dynamic = "force-dynamic";

import { NextResponse } from "next/server";
import { db } from "@/lib/dbAdapter";
import { prisma } from "@/lib/prisma";
import { setAuthSessionCookie } from "@/lib/authSession";

export async function POST(request: Request) {
    try {
        const { password } = await request.json();

        if (!password || password.length < 6) {
            return NextResponse.json(
                { error: "Password must be at least 6 characters" },
                { status: 400 }
            );
        }

        // Check globally if platform superadmin/developer is already initialized
        const [bossAuth, globalDevSettings] = await Promise.all([
            prisma.platformSetting.findUnique({ where: { id: "boss_superadmin_auth" } }).catch(() => null),
            prisma.adminSettings.findFirst({
                where: { developerPassword: { not: null } },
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

        // Initialize developer password
        await db.settings.update({ developerPassword: password });

        const response = NextResponse.json({
            success: true,
            message: "Developer account initialized successfully"
        });
        setAuthSessionCookie(response, { role: "superadmin" });
        return response;
    } catch (error: any) {
        console.error("Developer initialization error:", error);
        return NextResponse.json(
            { error: error.message || "Internal server error" },
            { status: 500 }
        );
    }
}
