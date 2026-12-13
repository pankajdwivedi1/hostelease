import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

const APP_VERSION_CACHE_TTL_MS = 60_000;
let cachedVersionPayload: {
    latestVersion: string;
    apkUrl: string;
    releaseNotes: string;
    forceUpdate: boolean;
} | null = null;
let cachedVersionAt = 0;

const VERSION_CACHE_HEADERS = {
    "Cache-Control": "public, max-age=60, s-maxage=300, stale-while-revalidate=600",
    "CDN-Cache-Control": "public, max-age=300, stale-while-revalidate=600",
    "Cloudflare-CDN-Cache-Control": "public, max-age=300, stale-while-revalidate=600",
};

/**
 * GET /api/app-version
 * Public endpoint — no auth required.
 * Returns latest APK version info so installed apps can self-check for updates.
 *
 * Config source priority:
 *   1. platform_settings table (id: 'app_version_config')
 *   2. Railway Environment variables:
 *        LATEST_APP_VERSION = "1.0.1"
 *        LATEST_APK_URL     = "https://..."
 *        APK_RELEASE_NOTES  = "What changed..."
 *        FORCE_APP_UPDATE   = "false" | "true"
 */
export async function GET() {
    const now = Date.now();
    if (cachedVersionPayload && now - cachedVersionAt < APP_VERSION_CACHE_TTL_MS) {
        return NextResponse.json(
            {
                success: true,
                ...cachedVersionPayload,
            },
            { headers: VERSION_CACHE_HEADERS }
        );
    }

    let dbConfig: any = null;
    try {
        const row = await prisma.platformSetting.findUnique({
            where: { id: "app_version_config" }
        });
        if (row?.settings && typeof row.settings === "object") {
            dbConfig = row.settings;
        }
    } catch {
        // Fallback to env vars on DB lookup failure
    }

    const payload = {
        latestVersion: dbConfig?.latestVersion || process.env.LATEST_APP_VERSION || "1.0.0",
        apkUrl: dbConfig?.apkUrl || process.env.LATEST_APK_URL || "",
        releaseNotes: dbConfig?.releaseNotes || process.env.APK_RELEASE_NOTES || "Performance improvements and bug fixes.",
        forceUpdate:
            dbConfig?.forceUpdate === true ||
            dbConfig?.forceUpdate === "true" ||
            process.env.FORCE_APP_UPDATE === "true",
    };

    cachedVersionPayload = payload;
    cachedVersionAt = now;

    return NextResponse.json(
        {
            success: true,
            ...payload,
        },
        {
            headers: VERSION_CACHE_HEADERS,
        }
    );
}
