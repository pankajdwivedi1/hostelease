import crypto from "crypto";
import { prisma } from "./prisma";

export interface QRLoginSession {
    id: string;
    token: string;
    status: "PENDING" | "APPROVED" | "EXPIRED";
    createdAt: number;
    expiresAt: number;
    approvedBy?: string;
    userAgent?: string;
    ip?: string;
    tenantId?: string;
    tenantSlug?: string;
    scope?: "platform" | "tenant";
}

const DB_QR_PREFIX = "sa_qr_";

const globalQRStore = global as unknown as { __superAdminQRSessions?: Map<string, QRLoginSession> };
if (!globalQRStore.__superAdminQRSessions) {
    globalQRStore.__superAdminQRSessions = new Map<string, QRLoginSession>();
}
export const activeQRSessions = globalQRStore.__superAdminQRSessions;

async function persistQRSession(session: QRLoginSession): Promise<void> {
    try {
        await prisma.platformSetting.upsert({
            where: { id: `${DB_QR_PREFIX}${session.id}` },
            update: { settings: session as any, updatedAt: new Date() },
            create: { id: `${DB_QR_PREFIX}${session.id}`, settings: session as any }
        });
    } catch (err) {
        console.warn("⚠️ SuperAdmin QR DB persistence failed:", err);
    }
}

export async function getSuperAdminQRChallenge(challengeId: string): Promise<QRLoginSession | null> {
    const mem = activeQRSessions.get(challengeId);
    if (mem) return mem;
    try {
        const row = await prisma.platformSetting.findUnique({
            where: { id: `${DB_QR_PREFIX}${challengeId}` }
        });
        if (row?.settings && typeof row.settings === "object") {
            const parsed = row.settings as unknown as QRLoginSession;
            activeQRSessions.set(challengeId, parsed);
            return parsed;
        }
    } catch (err) {
        console.warn("⚠️ SuperAdmin QR DB read failed:", err);
    }
    return null;
}

export async function saveSuperAdminQRChallenge(session: QRLoginSession): Promise<void> {
    activeQRSessions.set(session.id, session);
    await persistQRSession(session);
}

export async function deleteSuperAdminQRChallenge(challengeId: string): Promise<void> {
    activeQRSessions.delete(challengeId);
    try {
        await prisma.platformSetting.deleteMany({
            where: { id: `${DB_QR_PREFIX}${challengeId}` }
        });
    } catch {
        // Ignore if already removed
    }
}

// Periodic cleanup of expired challenges
if (typeof setInterval !== "undefined") {
    setInterval(() => {
        const now = Date.now();
        for (const [id, session] of activeQRSessions.entries()) {
            if (now > session.expiresAt) {
                activeQRSessions.delete(id);
            }
        }
    }, 15000);
}

/**
 * Creates a new secure 90-second QR login challenge (memory + DB persisted).
 */
export function createSuperAdminQRChallenge(metadata?: {
    userAgent?: string;
    ip?: string;
    tenantId?: string;
    tenantSlug?: string;
    scope?: "platform" | "tenant";
}) {
    const challengeId = "qr_sa_" + crypto.randomBytes(8).toString("hex") + "_" + Date.now().toString(36);
    const token = crypto.randomBytes(16).toString("hex");
    const now = Date.now();
    const expiresAt = now + 90 * 1000; // 90 seconds lifetime

    const sessionData: QRLoginSession = {
        id: challengeId,
        token,
        status: "PENDING",
        createdAt: now,
        expiresAt,
        userAgent: metadata?.userAgent || "",
        ip: metadata?.ip || "",
        tenantId: metadata?.tenantId,
        tenantSlug: metadata?.tenantSlug,
        scope: metadata?.scope || "platform"
    };

    activeQRSessions.set(challengeId, sessionData);
    void persistQRSession(sessionData);

    const qrPayload = JSON.stringify({
        app: "hosteleaze-superadmin-qr",
        challengeId,
        token,
        t: now
    });

    return {
        challengeId,
        token,
        qrPayload,
        expiresAt,
        expiresInSeconds: 90
    };
}
