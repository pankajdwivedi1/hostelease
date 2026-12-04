import { prisma } from "@/lib/prisma";
import { getTenantFromRequest } from "@/lib/tenant";

export interface GateHeartbeatRecord {
  timestamp: number;
  gateId?: string;
  gateName?: string;
  mode?: string;
  deviceId?: string;
  deviceName?: string;
  isExplicitlyOffline?: boolean;
  ip?: string;
  lastDbPersistAt?: number;
}

interface TenantHeartbeatCache {
  loadedAt: number;
  records: Record<string, GateHeartbeatRecord>;
}

// 12-hour operating shift window (matches existing terminal session policy)
export const GATE_SESSION_ACTIVE_WINDOW_MS = 12 * 60 * 60 * 1000;
const DB_PERSIST_INTERVAL_MS = 3 * 60 * 1000;
const DB_REFRESH_TTL_MS = 10 * 1000;

function getGlobalTenantCaches(): Map<string, TenantHeartbeatCache> {
  const g = globalThis as unknown as {
    __gateHeartbeatsByTenant?: Map<string, TenantHeartbeatCache>;
  };
  if (!g.__gateHeartbeatsByTenant) {
    g.__gateHeartbeatsByTenant = new Map<string, TenantHeartbeatCache>();
  }
  return g.__gateHeartbeatsByTenant;
}

function getSettingDocId(tenantSlug: string): string {
  const clean = (tenantSlug || "ogi").toLowerCase().trim() || "ogi";
  return `gate_heartbeats:${clean}`;
}

export async function resolveHeartbeatTenantContext(): Promise<{
  slug: string;
  tenantId: string | null;
}> {
  try {
    const tenant = await getTenantFromRequest();
    if (tenant) {
      return {
        slug: String(tenant.slug || "ogi").toLowerCase(),
        tenantId: tenant._id ? String(tenant._id) : null,
      };
    }
  } catch (_) {}
  return { slug: "ogi", tenantId: null };
}

export async function getTenantHeartbeatsMap(
  tenantSlug: string,
  forceRefresh = false
): Promise<Record<string, GateHeartbeatRecord>> {
  const slug = (tenantSlug || "ogi").toLowerCase().trim() || "ogi";
  const caches = getGlobalTenantCaches();
  const existing = caches.get(slug);
  const now = Date.now();

  if (!forceRefresh && existing && now - existing.loadedAt < DB_REFRESH_TTL_MS) {
    return existing.records;
  }

  // Hydrate from PostgreSQL PlatformSetting so restarts / Railway instances share live gate states
  try {
    const row = await prisma.platformSetting.findUnique({
      where: { id: getSettingDocId(slug) },
    });
    const dbRecords =
      row?.settings && typeof row.settings === "object" && !Array.isArray(row.settings)
        ? ({ ...(row.settings as unknown as Record<string, GateHeartbeatRecord>) })
        : ({} as Record<string, GateHeartbeatRecord>);

    // Merge newer in-memory entries (not yet persisted during 3-minute throttle window)
    const merged: Record<string, GateHeartbeatRecord> = { ...dbRecords };
    if (existing?.records) {
      for (const [k, memRec] of Object.entries(existing.records)) {
        const dbRec = merged[k];
        if (!dbRec || (memRec?.timestamp || 0) > (dbRec?.timestamp || 0)) {
          merged[k] = memRec;
        }
      }
    }

    caches.set(slug, { loadedAt: now, records: merged });
    return merged;
  } catch (err) {
    if (existing?.records) return existing.records;
    const empty: Record<string, GateHeartbeatRecord> = {};
    caches.set(slug, { loadedAt: now, records: empty });
    return empty;
  }
}

export function findHeartbeatRecord(
  records: Record<string, GateHeartbeatRecord>,
  gateId?: string | null,
  gateName?: string | null
): GateHeartbeatRecord | null {
  const keysToTry: string[] = [];
  if (gateId) {
    const cleanId = gateId.trim();
    keysToTry.push(cleanId, cleanId.toLowerCase(), cleanId.toUpperCase());
    if (cleanId.toLowerCase() === "main-gate") {
      keysToTry.push("main gate", "gate 1");
    }
  }
  if (gateName) {
    const cleanName = gateName.trim();
    keysToTry.push(cleanName, cleanName.toLowerCase(), cleanName.toUpperCase());
  }

  let best: GateHeartbeatRecord | null = null;
  for (const key of keysToTry) {
    const rec = records[key];
    if (rec && (!best || rec.timestamp > best.timestamp)) {
      best = rec;
    }
  }
  return best;
}

export async function recordGateHeartbeat(params: {
  tenantSlug?: string;
  gateId: string;
  gateName?: string;
  mode?: string;
  deviceId?: string;
  deviceName?: string;
  status?: "online" | "offline";
  ip?: string;
}): Promise<{ gateId: string; status: "online" | "offline"; recordedAt: number }> {
  const slug = (params.tenantSlug || "ogi").toLowerCase().trim() || "ogi";
  const gateId = String(params.gateId || "main-gate").trim();
  const gateName = params.gateName ? String(params.gateName).trim() : undefined;
  const isOffline = params.status === "offline";
  const now = Date.now();

  const records = await getTenantHeartbeatsMap(slug, false);
  const existing = findHeartbeatRecord(records, gateId, gateName);

  const shouldPersistToDb =
    !existing ||
    Boolean(existing.isExplicitlyOffline) !== isOffline ||
    (params.mode && existing.mode !== params.mode) ||
    (params.deviceId && existing.deviceId !== params.deviceId) ||
    now - (existing.lastDbPersistAt || 0) >= DB_PERSIST_INTERVAL_MS;

  const nextRecord: GateHeartbeatRecord = {
    timestamp: now,
    gateId,
    gateName: gateName || existing?.gateName,
    mode: params.mode || existing?.mode || "qr",
    deviceId: params.deviceId || existing?.deviceId,
    deviceName: params.deviceName || existing?.deviceName,
    isExplicitlyOffline: isOffline,
    ip: params.ip || existing?.ip,
    lastDbPersistAt: shouldPersistToDb ? now : existing?.lastDbPersistAt || now,
  };

  records[gateId] = nextRecord;
  records[gateId.toLowerCase()] = nextRecord;
  if (gateName) {
    records[gateName.toLowerCase()] = nextRecord;
  }
  // Keep "main-gate" and "GATE 1" / "MAIN GATE" aliases aligned when logging in or logging out
  if (gateId.toLowerCase() === "main-gate") {
    records["main gate"] = nextRecord;
  }

  getGlobalTenantCaches().set(slug, { loadedAt: now, records });

  if (shouldPersistToDb) {
    try {
      await prisma.platformSetting.upsert({
        where: { id: getSettingDocId(slug) },
        create: { id: getSettingDocId(slug), settings: records as any },
        update: { settings: records as any, updatedAt: new Date() },
      });
    } catch (err) {
      console.warn("⚠️ Failed to persist gate heartbeat to DB:", err);
    }
  }

  return {
    gateId,
    status: isOffline ? "offline" : "online",
    recordedAt: now,
  };
}
