export const dynamic = "force-dynamic";

import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { db } from "@/lib/dbAdapter";
import {
  GATE_SESSION_ACTIVE_WINDOW_MS,
  findHeartbeatRecord,
  getTenantHeartbeatsMap,
  recordGateHeartbeat,
  resolveHeartbeatTenantContext,
} from "@/lib/gateHeartbeatStore";

function formatLastActiveAgo(diffMs: number): string {
  if (diffMs < 45 * 1000) return "Just now";
  const mins = Math.floor(diffMs / 60000);
  if (mins <= 1) return "1 min ago";
  if (mins < 60) return `${mins} mins ago`;
  const hours = Math.floor(mins / 60);
  if (hours === 1) return "1 hr ago";
  return `${hours} hrs ago`;
}

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const gateId = searchParams.get("gateId");
    const gateName = searchParams.get("gateName");
    const isFresh = searchParams.get("fresh") === "1" || Boolean(gateId);

    const { slug: tenantSlug, tenantId } = await resolveHeartbeatTenantContext();
    const records = await getTenantHeartbeatsMap(tenantSlug, isFresh);

    // 1. Checking a specific gate (e.g. ?gateId=main-gate&gateName=GATE+1 or from SYNC button)
    if (gateId) {
      const trimmedId = gateId.trim();
      const trimmedName = gateName ? gateName.trim() : "";
      const record = findHeartbeatRecord(records, trimmedId, trimmedName);

      let timestamp = record ? record.timestamp : 0;
      const isExplicitlyOffline = Boolean(record?.isExplicitlyOffline);

      // Optional DB Fallback: Check if a pass was scanned at this specific gate today
      if (!timestamp && !isExplicitlyOffline) {
        try {
          const matchValues = Array.from(
            new Set(
              [
                trimmedId,
                trimmedName,
                trimmedId.toLowerCase() === "main-gate" ? "Main Gate" : "",
              ].filter(Boolean)
            )
          );

          const nameFilters = matchValues.flatMap((val) => [
            { gateName: { equals: val, mode: "insensitive" as const } },
            { inGateName: { equals: val, mode: "insensitive" as const } },
          ]);

          const recentPass = await prisma.gatePass.findFirst({
            where: {
              ...(tenantId ? { tenantId } : {}),
              OR: nameFilters,
            },
            orderBy: { updatedAt: "desc" },
            select: { updatedAt: true, checkInTime: true, checkOutTime: true },
          });

          if (recentPass) {
            const dateStr = recentPass.updatedAt || recentPass.checkInTime || recentPass.checkOutTime;
            if (dateStr) {
              const dbTs = new Date(dateStr).getTime();
              if (dbTs > timestamp) timestamp = dbTs;
            }
          }
        } catch (_) {}
      }

      const diff = timestamp ? Date.now() - timestamp : Infinity;
      const isOnline = !isExplicitlyOffline && timestamp > 0 && diff < GATE_SESSION_ACTIVE_WINDOW_MS;
      const lastActiveAgo = isExplicitlyOffline
        ? "Signed out"
        : timestamp
          ? isOnline
            ? "Active now"
            : `Inactive (${formatLastActiveAgo(diff)})`
          : "Offline (No signal)";

      return NextResponse.json(
        {
          success: true,
          gateId: trimmedId,
          online: isOnline,
          lastActiveAgo,
          lastActiveTimestamp: timestamp,
          mode: record?.mode || null,
          deviceId: record?.deviceId || null,
          deviceName: record?.deviceName || null,
        },
        {
          headers: { "Cache-Control": "no-store, no-cache, must-revalidate" },
        }
      );
    }

    // 2. Default GET: Return lastUpdate for existing clients + snapshot of all gate statuses
    const res = await db.gatePasses.list({}, { limit: 1, sortField: "updatedAt", sortOrder: "desc", light: true });

    let lastUpdate = 0;
    if (res.records && res.records.length > 0) {
      const record = res.records[0];
      const dateStr = record.updatedAt || record.checkInTime || record.checkOutTime || record.createdAt;
      if (dateStr) {
        lastUpdate = new Date(dateStr).getTime();
      }
    }

    const now = Date.now();
    const gateStatuses: Record<
      string,
      {
        online: boolean;
        lastActiveAgo: string;
        lastActiveTimestamp: number;
        deviceId?: string | null;
        deviceName?: string | null;
      }
    > = {};

    Object.entries(records).forEach(([id, rec]) => {
      const diff = now - rec.timestamp;
      const isOnline = !rec.isExplicitlyOffline && rec.timestamp > 0 && diff < GATE_SESSION_ACTIVE_WINDOW_MS;
      gateStatuses[id] = {
        online: isOnline,
        lastActiveAgo: rec.isExplicitlyOffline
          ? "Signed out"
          : isOnline
            ? "Active now"
            : `Inactive (${formatLastActiveAgo(diff)})`,
        lastActiveTimestamp: rec.timestamp,
        deviceId: rec.deviceId || null,
        deviceName: rec.deviceName || null,
      };
    });

    return NextResponse.json(
      {
        success: true,
        lastUpdate,
        gateStatuses,
      },
      {
        headers: { "Cache-Control": "no-store, no-cache, must-revalidate" },
      }
    );
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));
    const rawGateId = body?.gateId || "main-gate";
    const gateId = String(rawGateId).trim();
    const gateName = body?.gateName ? String(body.gateName).trim() : undefined;
    const mode = body?.mode || "qr";
    const deviceId = body?.deviceId ? String(body.deviceId).trim() : undefined;
    const deviceName = body?.deviceName ? String(body.deviceName).trim() : undefined;
    const isOffline = body?.status === "offline" || body?.action === "logout";

    const { slug: tenantSlug } = await resolveHeartbeatTenantContext();
    const result = await recordGateHeartbeat({
      tenantSlug,
      gateId,
      gateName,
      mode,
      deviceId,
      deviceName,
      status: isOffline ? "offline" : "online",
      ip: req.headers.get("x-forwarded-for") || undefined,
    });

    return NextResponse.json({
      success: true,
      gateId: result.gateId,
      status: result.status,
      deviceId: deviceId || null,
      recordedAt: result.recordedAt,
    });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
