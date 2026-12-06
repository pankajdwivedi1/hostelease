export const dynamic = "force-dynamic";

import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getTenantFromRequest } from "@/lib/tenant";

export async function GET() {
    try {
        const tenant = await getTenantFromRequest().catch(() => null);
        if (tenant && tenant.slug !== "ogi") {
            const tenantSettings = await prisma.adminSettings.findFirst({
                where: { tenantId: tenant._id },
                select: { developerPassword: true }
            }).catch(() => null);
            return NextResponse.json({
                success: true,
                isSetup: Boolean(tenantSettings?.developerPassword && tenantSettings.developerPassword.trim() !== "")
            });
        }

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
