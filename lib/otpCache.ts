import { prisma } from "./prisma";

export interface OtpEntry {
  otp?: string;
  reqId?: string;
  expires: number;
}

const globalForOtp = global as unknown as {
  otpCache: Map<string, OtpEntry>;
};

export const otpCache = globalForOtp.otpCache || (globalForOtp.otpCache = new Map<string, OtpEntry>());

const DB_KEY_PREFIX = "otp_cache_";

/** Stores an OTP entry in both in-memory Map and PostgreSQL so verification survives container restarts/replicas. */
export async function saveOtpEntry(key: string, entry: OtpEntry): Promise<void> {
  otpCache.set(key, entry);
  try {
    await prisma.platformSetting.upsert({
      where: { id: `${DB_KEY_PREFIX}${key}` },
      update: { settings: entry as any, updatedAt: new Date() },
      create: { id: `${DB_KEY_PREFIX}${key}`, settings: entry as any },
    });
  } catch (err) {
    console.warn("⚠️ OTP DB persistence failed (falling back to memory cache):", err);
  }
}

/** Retrieves an OTP entry from memory or PostgreSQL fallback. */
export async function getOtpEntry(key: string): Promise<OtpEntry | null> {
  const mem = otpCache.get(key);
  if (mem) return mem;
  try {
    const row = await prisma.platformSetting.findUnique({
      where: { id: `${DB_KEY_PREFIX}${key}` },
    });
    if (row?.settings && typeof row.settings === "object") {
      return row.settings as unknown as OtpEntry;
    }
  } catch (err) {
    console.warn("⚠️ OTP DB read failed:", err);
  }
  return null;
}

/** Deletes an OTP entry from both memory and PostgreSQL. */
export async function deleteOtpEntry(key: string): Promise<void> {
  otpCache.delete(key);
  try {
    await prisma.platformSetting.deleteMany({
      where: { id: `${DB_KEY_PREFIX}${key}` },
    });
  } catch {
    // Safe to ignore if already removed
  }
}
