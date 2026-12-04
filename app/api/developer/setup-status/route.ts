export const dynamic = "force-dynamic";

import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
    try {
        if (process.env.DEVELOPER_LOGIN_PASSWORD || process.env.SUPERADMIN_LOGIN_PASSWORD) {
            return NextResponse.json({ success: true, isSetup: true });
        }
        const [bossAuth, devSettings] = await Promise.all([
            prisma.platformSetting.findUnique({ where: { id: "boss_superadmin_auth" } }).catch(() => null),
            prisma.adminSettings.findFirst({
                where: { developerPassword: { not: null } },
                select: { id: true, developerPassword: true }
            }).catch(() => null)
        ]);
        const isSetup = Boolean(
            bossAuth ||
            (devSettings?.developerPassword && devSettings.developerPassword.trim() !== "")
        );
        
        return NextResponse.json({ 
            success: true, 
            isSetup 
        });
    } catch (error: any) {
        console.error("Setup status check error:", error);
        return NextResponse.json({ 
            success: false, 
            error: error.message 
        }, { status: 500 });
    }
}
