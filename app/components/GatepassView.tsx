"use client";

import React, { useState, useEffect, useCallback, useRef } from "react";
import { useRouter } from "next/navigation";
import FastAvatar, { preloadFastImage, preloadFastImagesBatch } from "@/app/components/FastAvatar";
import { formatToDDMMYYYY, formatDateDDMMYYYY, formatDateTimeDDMMYYYY, parseFlexibleDate } from "@/lib/dateFormat";
import { playGateChime, playGateWarningBuzz, speakGateStatus, warmupGateVoices } from "@/lib/gatepassAudio";
import { getGalleryFromIndexedDB, loadBiometricGalleryWithSync, searchLocalStudents, updateLocalStudentStatusInCache, withClientTenantParam } from "@/lib/localFaceGallery";

// ============================================================
// GATEPASS GATE DESKTOP — Split Screen: QR Code + Outing History
// ============================================================
// This page is designed to run on a desktop/screen at the campus gate.
// Left side: Rotating QR code (changes every 10 seconds)
// Right side: Live outing history and student counts
// ============================================================

import dynamic from "next/dynamic";
import QRCode from "qrcode";

const GateCameraScanner = dynamic(() => import("./GateCameraScanner"), { ssr: false });
const AiModelSyncModal = dynamic(() => import("./AiModelSyncModal"), { ssr: false });

function QRCodeCanvas({ data, size = 550 }: { data: string; size?: number }) {
    const canvasRef = useRef<HTMLCanvasElement>(null);

    useEffect(() => {
        if (!canvasRef.current || !data) return;
        const canvas = canvasRef.current;

        // ⚡ LOCAL GENERATION: Use 'qrcode' library to generate QR on the fly.
        // This makes your bandwidth egress 0 bytes for QR rotation.
        QRCode.toCanvas(canvas, data, {
            width: size,
            margin: 2,
            color: {
                dark: "#000000",
                light: "#ffffff"
            },
            errorCorrectionLevel: 'H'
        }, (error) => {
            if (error) console.error("QR Generation Error:", error);
            else {
                // After generation, we apply the custom styling/rounding to the canvas element
                canvas.style.borderRadius = "24px";
            }
        });

    }, [data, size]);

    return (
        <canvas
            ref={canvasRef}
            style={{ maxWidth: '100%', maxHeight: '100%', width: 'auto', height: 'auto', display: 'block' }}
            className="rounded-2xl border-[3px] border-[#00ff884d] shadow-[0_0_20px_rgba(0,255,136,0.1)]"
        />
    );
}

// ===================== Rectangle Timer with running border bars =====================
function RectangleTimer({ timeLeft, maxTime = 10 }: { timeLeft: number; maxTime?: number }) {
    const progress = timeLeft / maxTime; // 1 = full, 0 = empty
    const isLow = timeLeft <= 3;
    const color = isLow ? "#ff4444" : "#00ff88";
    const glowColor = isLow ? "rgba(255,68,68,0.6)" : "rgba(0,255,136,0.6)";

    // Animation offset for running bars — moves around the rectangle perimeter
    // We use CSS keyframes injected via style tag for the running effect
    return (
        <>
            <style>{`
                @keyframes runTop {
                    0%   { left: -100%; }
                    100% { left: 100%; }
                }
                @keyframes runRight {
                    0%   { top: -100%; }
                    100% { top: 100%; }
                }
                @keyframes runBottom {
                    0%   { right: -100%; }
                    100% { right: 100%; }
                }
                @keyframes runLeft {
                    0%   { bottom: -100%; }
                    100% { bottom: 100%; }
                }
                .rect-timer-bar-top {
                    animation: runTop 1s linear infinite;
                }
                .rect-timer-bar-right {
                    animation: runRight 1s linear infinite;
                    animation-delay: 0.25s;
                }
                .rect-timer-bar-bottom {
                    animation: runBottom 1s linear infinite;
                    animation-delay: 0.5s;
                }
                .rect-timer-bar-left {
                    animation: runLeft 1s linear infinite;
                    animation-delay: 0.75s;
                }
            `}</style>

            <div
                className="relative flex items-center justify-center"
                style={{
                    width: 120,
                    height: 52,
                    borderRadius: 8,
                    background: "#0a0a1a",
                    border: `2px solid ${color}33`,
                    boxShadow: `0 0 16px ${glowColor}40, inset 0 0 8px ${glowColor}10`,
                    overflow: "hidden",
                }}
            >
                {/* Progress fill */}
                <div
                    style={{
                        position: "absolute",
                        left: 0,
                        top: 0,
                        height: "100%",
                        width: `${progress * 100}%`,
                        background: `linear-gradient(90deg, ${color}22, ${color}44)`,
                        transition: "width 1s linear",
                        borderRadius: 6,
                    }}
                />

                {/* Running bar — TOP edge */}
                <div
                    className="rect-timer-bar-top"
                    style={{
                        position: "absolute",
                        top: 0,
                        height: 3,
                        width: "50%",
                        background: `linear-gradient(90deg, transparent, ${color}, transparent)`,
                        filter: `drop-shadow(0 0 4px ${color})`,
                        borderRadius: 2,
                    }}
                />

                {/* Running bar — RIGHT edge */}
                <div
                    className="rect-timer-bar-right"
                    style={{
                        position: "absolute",
                        right: 0,
                        width: 3,
                        height: "50%",
                        background: `linear-gradient(180deg, transparent, ${color}, transparent)`,
                        filter: `drop-shadow(0 0 4px ${color})`,
                        borderRadius: 2,
                    }}
                />

                {/* Running bar — BOTTOM edge */}
                <div
                    className="rect-timer-bar-bottom"
                    style={{
                        position: "absolute",
                        bottom: 0,
                        height: 3,
                        width: "50%",
                        background: `linear-gradient(270deg, transparent, ${color}, transparent)`,
                        filter: `drop-shadow(0 0 4px ${color})`,
                        borderRadius: 2,
                    }}
                />

                {/* Running bar — LEFT edge */}
                <div
                    className="rect-timer-bar-left"
                    style={{
                        position: "absolute",
                        left: 0,
                        width: 3,
                        height: "50%",
                        background: `linear-gradient(0deg, transparent, ${color}, transparent)`,
                        filter: `drop-shadow(0 0 4px ${color})`,
                        borderRadius: 2,
                    }}
                />

                {/* Center text */}
                <span
                    style={{
                        position: "relative",
                        zIndex: 1,
                        fontSize: 22,
                        fontWeight: 900,
                        color,
                        letterSpacing: 1,
                        fontVariantNumeric: "tabular-nums",
                        textShadow: `0 0 8px ${glowColor}`,
                    }}
                >
                    {timeLeft}s
                </span>
            </div>
        </>
    );
}

// ===================== Student Avatar with Blue Frame =====================
const StudentGateAvatar = React.memo(function StudentGateAvatar({
    record,
    onClick,
    fallbackGradient = "from-[#ff6b6b] to-[#ee5253]"
}: {
    record: any;
    onClick: () => void;
    fallbackGradient?: string;
}) {
    const [imgFailed, setImgFailed] = useState(false);
    const photoUrl = !imgFailed
        ? (record?.profilePicture || record?.photo || record?.student?.profilePicture || record?.student?.photo || null)
        : null;
    const initial = (record?.studentName?.trim()?.charAt(0) || record?.name?.trim()?.charAt(0) || "?").toUpperCase();

    return (
        <div
            onClick={onClick}
            className="w-6 h-6 sm:w-[26px] sm:h-[26px] rounded-md border border-blue-500 bg-[#161b2e] flex items-center justify-center text-white cursor-pointer shadow-sm hover:scale-105 transition-transform shrink-0 overflow-hidden relative group"
            title={`View profile for ${record?.studentName || record?.name || "Student"}`}
        >
            {photoUrl ? (
                <img
                    src={photoUrl}
                    alt={record?.studentName || record?.name || "Student"}
                    className="w-full h-full object-cover rounded-[inherit]"
                    loading="eager"
                    decoding="async"
                    onError={() => setImgFailed(true)}
                />
            ) : (
                <div className={`w-full h-full bg-gradient-to-br ${fallbackGradient} flex items-center justify-center font-black text-[9px] text-white`}>
                    {initial}
                </div>
            )}
        </div>
    );
});

// ===================== Types =====================
interface OutingRecord {
    _id: string;
    id?: string;
    studentId: string;
    studentName: string;
    hostelName: string;
    roomNumber: string;
    registrationId?: string;
    profilePicture?: string;
    photo?: string;
    year?: string;
    semester?: string;
    student?: any;
    checkOutTime: string;
    checkOutISTTime: string;
    checkOutISTDate: string;
    checkInTime?: string;
    checkInISTTime?: string;
    checkInISTDate?: string;
    status: "out" | "in";
    durationMinutes?: number;
    currentDurationMinutes?: number;
    currentDurationText?: string;
    gateName?: string;
    type?: "outing" | "leave" | string;
    expectedReturnDate?: string;
    isOverdue?: boolean;
}

interface LiveData {
    summary: {
        totalStudents: number;
        studentsIn: number;
        studentsOut: number;
        leaveCount?: number;
        shortLeaveCount?: number;
        gatePassCount?: number;
    };
    currentlyOut: OutingRecord[];
    recentActivity: OutingRecord[];
}

// ===================== Main Component =====================
export default function GatepassView({ 
    onClose, 
    initialScannerMode = "qr" 
}: { 
    onClose?: () => void;
    initialScannerMode?: "qr" | "camera";
}) {
    // SSR-safe initializers (populated immediately in client mount useEffect to prevent React hydration mismatch)
    const [scannerMode, setScannerMode] = useState<"qr" | "camera">(initialScannerMode);

    // 🖥️ Real Windows Computer Name + Motherboard Hardware UUID (via Desktop App bridge) or fallback Browser ID
    const [terminalDeviceId, setTerminalDeviceId] = useState<string>("DESKTOP-TERMINAL");
    const [terminalComputerName, setTerminalComputerName] = useState<string>("");

    // Hydrate terminal ID, stored gate settings, and PyWebView Option A native hardware bridge after mount
    useEffect(() => {
        if (typeof window === "undefined") return;

        // 1. Hydrate stored gate prefs after SSR hydration matches safely
        const savedMode = localStorage.getItem("activeGateMode") as "qr" | "camera" | null;
        if (savedMode === "camera" || savedMode === "qr") setScannerMode(savedMode);
        const savedName = localStorage.getItem("activeGateName");
        if (savedName) setGateName(savedName);
        const savedQr = localStorage.getItem("activeGateQrSeconds");
        if (savedQr && !isNaN(Number(savedQr))) setQrSeconds(Number(savedQr));
        const savedStandby = localStorage.getItem("activeGateStandbyMinutes");
        if (savedStandby && !isNaN(Number(savedStandby))) setStandbyMinutes(Number(savedStandby));
        const savedCooldown = localStorage.getItem("activeGateCooldownMinutes") || localStorage.getItem("qrScanCooldownMinutes");
        if (savedCooldown && !isNaN(Number(savedCooldown))) setCooldownMinutes(Number(savedCooldown));

        const nativeSavedId = localStorage.getItem("hosteleaze_native_hardware_id");
        const nativeSavedPc = localStorage.getItem("hosteleaze_native_computer_name");
        if (nativeSavedId) {
            setTerminalDeviceId(nativeSavedId);
        } else {
            let savedBrowserId = localStorage.getItem("hosteleaze_terminal_device_id");
            if (!savedBrowserId) {
                const screenRes = `${window.screen.width}x${window.screen.height}`;
                const cores = navigator.hardwareConcurrency || 4;
                const seed = `${screenRes}_${cores}_${Date.now()}`;
                let hash = 0;
                for (let i = 0; i < seed.length; i++) {
                    hash = ((hash << 5) - hash) + seed.charCodeAt(i);
                    hash |= 0;
                }
                const hex = Math.abs(hash).toString(16).toUpperCase().padStart(8, "0").slice(0, 8);
                savedBrowserId = `DESKTOP-${hex}`;
                localStorage.setItem("hosteleaze_terminal_device_id", savedBrowserId);
            }
            setTerminalDeviceId(savedBrowserId);
        }
        if (nativeSavedPc) {
            setTerminalComputerName(nativeSavedPc);
        }

        const applyNativeHardware = (hw: any) => {
            if (!hw) return;
            const hwId = String(hw.hardwareId || hw.motherboardUuid || hw.machineGuid || "").trim();
            const pcName = String(hw.computerName || "").trim();
            if (hwId) {
                setTerminalDeviceId(hwId);
                try {
                    localStorage.setItem("hosteleaze_native_hardware_id", hwId);
                    localStorage.setItem("hosteleaze_terminal_device_id", hwId);
                } catch {}
            }
            if (pcName) {
                setTerminalComputerName(pcName);
                try {
                    localStorage.setItem("hosteleaze_native_computer_name", pcName);
                    localStorage.setItem("hosteleaze_terminal_device_name", pcName);
                } catch {}
            }

            // On fresh Desktop App launch with no gate credentials selected yet, open /login so guard signs into assigned Gate (e.g. GATE3)
            if (
                !onClose &&
                (hwId || pcName) &&
                localStorage.getItem("userType") !== "getpass" &&
                !localStorage.getItem("activeGateId")
            ) {
                window.location.replace("/login?role=getpass");
            }
        };

        const pullFromBridge = async () => {
            try {
                if ((window as any).__HOSTELEAZE_NATIVE_HARDWARE__) {
                    applyNativeHardware((window as any).__HOSTELEAZE_NATIVE_HARDWARE__);
                }
                const api = (window as any).pywebview?.api;
                if (api && typeof api.get_hardware_identity === "function") {
                    const hw = await api.get_hardware_identity();
                    applyNativeHardware(hw);
                }
            } catch {}
        };

        pullFromBridge();
        const onHardwareEvent = (e: Event) => applyNativeHardware((e as CustomEvent).detail);
        window.addEventListener("hosteleaze-hardware-ready", onHardwareEvent);
        window.addEventListener("pywebviewready", pullFromBridge);
        return () => {
            window.removeEventListener("hosteleaze-hardware-ready", onHardwareEvent);
            window.removeEventListener("pywebviewready", pullFromBridge);
        };
    }, []);

    // Apply gatepass settings directly to state and local storage
    const applyGateSettings = useCallback((data: any) => {
        if (!data) return;
        const notif = data.notificationSettings || data.settings?.notificationSettings || {};
        const gates: any[] = data.gatepassGates || notif.gatepassGates || data.settings?.gatepassGates || [];
        const activeId = typeof window !== "undefined" ? localStorage.getItem("activeGateId") : null;
        const activeName = typeof window !== "undefined" ? localStorage.getItem("activeGateName") : null;

        const currentGate = gates.find((g: any) =>
            (activeId && g.id === activeId) ||
            (activeName && g.name?.toUpperCase() === activeName?.toUpperCase())
        ) || gates[0];

        if (currentGate) {
            const targetMode: "qr" | "camera" = currentGate.mode === "camera" ? "camera" : "qr";
            const targetSeconds: number = currentGate.qrSeconds || 15;
            const targetStandby: number = currentGate.standbyMinutes || 3;
            const targetCooldown: number = currentGate.cooldownMinutes ?? data.qrScanCooldownMinutes ?? 3;
            setScannerMode(targetMode);
            setGateName(currentGate.name);
            setQrSeconds(targetSeconds);
            setStandbyMinutes(targetStandby);
            setCooldownMinutes(targetCooldown);
            if (typeof window !== "undefined") {
                localStorage.setItem("activeGateId", currentGate.id);
                localStorage.setItem("activeGateName", currentGate.name);
                localStorage.setItem("activeGateMode", targetMode);
                localStorage.setItem("activeGateQrSeconds", String(targetSeconds));
                localStorage.setItem("activeGateStandbyMinutes", String(targetStandby));
                localStorage.setItem("activeGateCooldownMinutes", String(targetCooldown));
            }
        } else if (data.enableGateCameraScan || notif.enableGateCameraScan || data.settings?.enableGateCameraScan) {
            const targetCooldown: number = data.qrScanCooldownMinutes ?? 3;
            setCooldownMinutes(targetCooldown);
            setScannerMode("camera");
        } else {
            const targetCooldown: number = data.qrScanCooldownMinutes ?? 3;
            setCooldownMinutes(targetCooldown);
            setScannerMode("qr");
        }
    }, []);

    // Auto-sync scanner mode and gate identity from settings & storage
    useEffect(() => {
        let isMounted = true;

        const syncGateSettings = async () => {
            try {
                // Instantly load from localStorage if present
                const activeMode = typeof window !== "undefined" ? localStorage.getItem("activeGateMode") : null;
                const activeName = typeof window !== "undefined" ? localStorage.getItem("activeGateName") : null;
                if (activeMode === "camera" || activeMode === "qr") {
                    setScannerMode(activeMode);
                }
                if (activeName) {
                    setGateName(activeName);
                }

                // ⚡ 24-HOUR CLIENT CACHE: Check cached settings first (0 HTTP requests!)
                const cacheKey = "cached_gate_settings_v2";
                const cached = typeof window !== "undefined" ? localStorage.getItem(cacheKey) : null;
                if (cached) {
                    try {
                        const { data, ts } = JSON.parse(cached);
                        if (Date.now() - ts < 86400000 && data?.success) {
                            if (isMounted) applyGateSettings(data);
                            return;
                        }
                    } catch (_) {}
                }

                const res = await fetch("/api/admin/settings");
                if (res.status === 304) {
                    if (cached) {
                        try {
                            const parsed = JSON.parse(cached);
                            parsed.ts = Date.now();
                            localStorage.setItem(cacheKey, JSON.stringify(parsed));
                            if (isMounted && parsed.data) applyGateSettings(parsed.data);
                        } catch (_) {}
                    }
                    return;
                }
                if (!res.ok) return;
                const data = await res.json();
                if (!isMounted || !data?.success) return;
                try {
                    localStorage.setItem(cacheKey, JSON.stringify({ data, ts: Date.now() }));
                } catch (_) {}
                applyGateSettings(data);
            } catch (err) {
                console.warn("Gate mode auto-sync error:", err);
            }
        };

        syncGateSettings();

        // Listen for storage events across browser tabs/windows
        const handleStorageChange = () => {
            if (typeof window !== "undefined") {
                const savedMode = localStorage.getItem("activeGateMode") as "qr" | "camera";
                if (savedMode === "camera" || savedMode === "qr") {
                    setScannerMode(savedMode);
                }
                const savedName = localStorage.getItem("activeGateName");
                if (savedName) setGateName(savedName);
                const savedSeconds = localStorage.getItem("activeGateQrSeconds");
                if (savedSeconds && !isNaN(Number(savedSeconds))) {
                    setQrSeconds(Number(savedSeconds));
                }
                const savedStandby = localStorage.getItem("activeGateStandbyMinutes");
                if (savedStandby && !isNaN(Number(savedStandby))) {
                    setStandbyMinutes(Number(savedStandby));
                }
            }
        };
        window.addEventListener("storage", handleStorageChange);

        return () => {
            isMounted = false;
            window.removeEventListener("storage", handleStorageChange);
        };
    }, [applyGateSettings]);
    const router = useRouter();
    const recentPassMapRef = useRef<Map<string, number>>(new Map());
    const [qrData, setQrData] = useState<string>("");
    const [qrToken, setQrToken] = useState<string>("");
    const [qrExpiry, setQrExpiry] = useState<Date | null>(null);
    const [qrSeconds, setQrSeconds] = useState<number>(15);
    const [standbyMinutes, setStandbyMinutes] = useState<number>(3);
    const [cooldownMinutes, setCooldownMinutes] = useState<number>(3);
    const [timeLeft, setTimeLeft] = useState<number>(10); // Standard security interval
    const [liveData, setLiveData] = useState<LiveData | null>(null);
    const [selectedStudentId, setSelectedStudentId] = useState<string | null>(null);
    const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
    const [selectedStudent, setSelectedStudent] = useState<any>(null);
    const [lastOuting, setLastOuting] = useState<OutingRecord | null>(null);
    const [isLoadingProfile, setIsLoadingProfile] = useState(false);
    const [profileError, setProfileError] = useState<string | null>(null);
    // ⚡ In-memory cache: avoids re-fetching same student on repeat clicks
    const profileCache = useRef<Map<string, { student: any; lastOuting: any; ts: number }>>(new Map());
    const hydratedLiveCacheRef = useRef<LiveData | null>(null);
    const liveFetchInFlightRef = useRef<boolean>(false);
    const lastLiveSyncAtRef = useRef<number>(0);
    const liveReconcileTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const CACHE_TTL = 5 * 60 * 1000; // 5 minutes
    const LIVE_DATA_CACHE_KEY = "cached_gatepass_live_v1";
    const LIVE_CACHE_MAX_AGE_MS = 48 * 60 * 60 * 1000; // 48 hours for still-outside continuity

    const getISTDateKey = (ms: number) => new Date(ms + 5.5 * 60 * 60 * 1000).toISOString().slice(0, 10);

    const enrichOutDuration = (rec: any, nowMs: number) => {
        const outMs = rec?.checkOutTime ? new Date(rec.checkOutTime).getTime() : NaN;
        if (isNaN(outMs)) return rec;
        const mins = Math.max(0, Math.round((nowMs - outMs) / 60000));
        const hrs = Math.floor(mins / 60);
        const remMins = mins % 60;
        const text = mins <= 0
            ? "Just now"
            : hrs >= 24
                ? `${Math.floor(hrs / 24)}d ${hrs % 24}h ${remMins}m`
                : hrs > 0
                    ? `${hrs}h ${remMins}m`
                    : `${remMins}m`;
        return { ...rec, currentDurationMinutes: mins, currentDurationText: text };
    };

    const compactLiveRecord = (r: any) => ({
        ...r,
        student: r?.student ? {
            id: r.student.id || r.student._id,
            _id: r.student._id || r.student.id,
            name: r.student.name,
            registrationId: r.student.registrationId,
            year: r.student.year,
            semester: r.student.semester,
            hostelName: r.student.hostelName,
            roomNumber: r.student.roomNumber,
            profilePicture: r.student.profilePicture,
        } : undefined,
    });

    const hydrateLiveCache = useCallback((): LiveData | null => {
        if (typeof window === "undefined") return null;
        try {
            const raw = localStorage.getItem(LIVE_DATA_CACHE_KEY);
            if (!raw) return null;
            const parsed = JSON.parse(raw);
            const cachedData = parsed?.data;
            const cachedTs = Number(parsed?.ts || 0);
            if (!cachedData?.summary || !Array.isArray(cachedData.currentlyOut) || !cachedTs) return null;
            if (Date.now() - cachedTs > LIVE_CACHE_MAX_AGE_MS) return null;

            const nowMs = Date.now();
            const hydratedOut = cachedData.currentlyOut.map((rec: any) => enrichOutDuration(rec, nowMs));

            const sameISTDay = getISTDateKey(cachedTs) === getISTDateKey(nowMs);
            return {
                summary: cachedData.summary,
                currentlyOut: hydratedOut,
                recentActivity: sameISTDay && Array.isArray(cachedData.recentActivity) ? cachedData.recentActivity : [],
            };
        } catch {
            return null;
        }
    }, []);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string>("");
    const [currentTime, setCurrentTime] = useState(new Date());
    const [gateName, setGateName] = useState<string>("Main Gate");
    const [isFullscreen, setIsFullscreen] = useState(false);
    const [mounted, setMounted] = useState(false);
    const [showAiSyncModal, setShowAiSyncModal] = useState(false);
    const [isManualModalOpen, setIsManualModalOpen] = useState(false);
    const [manualSearchId, setManualSearchId] = useState("");
    const [isProcessingManual, setIsProcessingManual] = useState(false);
    const [manualError, setManualError] = useState("");
    const [manualSuccess, setManualSuccess] = useState("");
    const [foundStudent, setFoundStudent] = useState<any>(null);
    const [manualMatches, setManualMatches] = useState<any[]>([]);
    const [localSuggestions, setLocalSuggestions] = useState<any[]>([]);
    const [showProfileCard, setShowProfileCard] = useState(false);
    const manualInputRef = useRef<HTMLInputElement>(null);
    const manualSearchAbortRef = useRef<AbortController | null>(null);
    const localRosterRef = useRef<any[]>([]);
    const activeManualCardKeyRef = useRef<string>("");

    useEffect(() => {
        setMounted(true);
        warmupGateVoices();

        let cancelled = false;
        const hydrateLocalRoster = async () => {
            try {
                const cached = await getGalleryFromIndexedDB();
                if (!cancelled && Array.isArray(cached) && cached.length > 0) {
                    localRosterRef.current = cached;
                    return;
                }
            } catch {}
            // Fresh device: quietly sync local student roster in background after initial paint
            setTimeout(() => {
                if (cancelled) return;
                loadBiometricGalleryWithSync((students, fromCache) => {
                    if (!cancelled && Array.isArray(students) && (students.length > 0 || !fromCache)) {
                        localRosterRef.current = students;
                    }
                }).catch(() => {});
            }, 1200);
        };
        hydrateLocalRoster();

        const onGallerySynced = (e: any) => {
            if (Array.isArray(e?.detail)) {
                localRosterRef.current = e.detail;
            }
        };
        const onStudentStatusUpdated = (e: any) => {
            const { studentId, newStatus, registrationId } = e?.detail || {};
            if (!newStatus || localRosterRef.current.length === 0) return;
            const targetId = String(studentId || "").trim();
            const targetReg = String(registrationId || "").trim().toLowerCase();
            localRosterRef.current = localRosterRef.current.map((st) => {
                const stId = String(st?.id || st?._id || "").trim();
                const stReg = String(st?.registrationId || "").trim().toLowerCase();
                if ((targetId && stId === targetId) || (targetReg && stReg === targetReg)) {
                    return { ...st, studentStatus: newStatus };
                }
                return st;
            });
        };
        window.addEventListener("hosteleaze:gallery_synced", onGallerySynced);
        window.addEventListener("hosteleaze:student_status_updated", onStudentStatusUpdated);
        return () => {
            cancelled = true;
            window.removeEventListener("hosteleaze:gallery_synced", onGallerySynced);
            window.removeEventListener("hosteleaze:student_status_updated", onStudentStatusUpdated);
        };
    }, []);

    // ===================== Logout =====================
    const handleLogout = () => {
        const preservedNativeId = typeof window !== "undefined" ? localStorage.getItem("hosteleaze_native_hardware_id") : null;
        const preservedNativePc = typeof window !== "undefined" ? localStorage.getItem("hosteleaze_native_computer_name") : null;
        const preservedTermId = typeof window !== "undefined" ? localStorage.getItem("hosteleaze_terminal_device_id") : null;
        const preservedTermName = typeof window !== "undefined" ? localStorage.getItem("hosteleaze_terminal_device_name") : null;
        try {
            const storedGateId = typeof window !== "undefined" ? localStorage.getItem("activeGateId") : null;
            const storedGateName = typeof window !== "undefined" ? localStorage.getItem("activeGateName") : null;
            const tenantSlug = resolveGateTenantSlug();
            fetch(`/api/getpass/heartbeat?tenant=${encodeURIComponent(tenantSlug)}`, {
                method: "POST",
                keepalive: true,
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    gateId: storedGateId || "main-gate",
                    gateName: storedGateName || gateName || "Main Gate",
                    deviceId: terminalDeviceId,
                    deviceName: terminalComputerName || preservedTermName || "Campus PC",
                    status: "offline",
                    action: "logout",
                    timestamp: Date.now()
                })
            }).catch(() => {});
        } catch (_) {}
        localStorage.clear();
        if (preservedNativeId) localStorage.setItem("hosteleaze_native_hardware_id", preservedNativeId);
        if (preservedNativePc) localStorage.setItem("hosteleaze_native_computer_name", preservedNativePc);
        if (preservedTermId) localStorage.setItem("hosteleaze_terminal_device_id", preservedTermId);
        if (preservedTermName) localStorage.setItem("hosteleaze_terminal_device_name", preservedTermName);
        router.push("/login?logout=success");
    };

    const resolveGateTenantSlug = () => {
        if (typeof window === "undefined") return "ogi";
        const params = new URLSearchParams(window.location.search);
        const querySlug = params.get("tenant")?.trim().toLowerCase();
        if (querySlug && querySlug !== "default") return querySlug === "oist" ? "ogi" : querySlug;
        const host = window.location.hostname.toLowerCase();
        if (host.includes(".localhost")) {
            const sub = host.split(".localhost")[0];
            if (sub && sub !== "www") return sub === "oist" ? "ogi" : sub;
        } else if (host.includes(".hosteleaze.com")) {
            const sub = host.split(".hosteleaze.com")[0];
            if (sub && sub !== "www") return sub === "oist" ? "ogi" : sub;
        }
        const match = document.cookie.match(/(?:^|;\s*)tenant-slug=([^;]+)/);
        if (match) {
            const cookieSlug = decodeURIComponent(match[1]).trim().toLowerCase();
            if (cookieSlug && cookieSlug !== "default" && cookieSlug !== "www") {
                return cookieSlug === "oist" ? "ogi" : cookieSlug;
            }
        }
        return "ogi";
    };

    // ===================== Client-Side Cryptographic QR Generator (Zero Server Requests) =====================
    const generateLocalQRToken = async (gate: string) => {
        const tenantSlug = resolveGateTenantSlug();
        const timestamp = Date.now();
        const secret = "hosteleaze_secure_gate_key_2026";
        const encoder = new TextEncoder();
        const keyData = encoder.encode(secret);
        const messageData = encoder.encode(`${tenantSlug}:${gate}:${timestamp}`);

        const cryptoKey = await window.crypto.subtle.importKey(
            "raw",
            keyData,
            { name: "HMAC", hash: "SHA-256" },
            false,
            ["sign"]
        );

        const signatureBuffer = await window.crypto.subtle.sign(
            "HMAC",
            cryptoKey,
            messageData
        );

        const signature = Array.from(new Uint8Array(signatureBuffer))
            .map(b => b.toString(16).padStart(2, "0"))
            .join("");

        const signedToken = `${timestamp}.${signature}`;
        const expiresAt = new Date(timestamp + (qrSeconds + 10) * 1000);

        const qrData = JSON.stringify({
            t: signedToken,
            g: gate,
            tn: tenantSlug,
            s: qrSeconds,
            ts: timestamp,
            app: "hosteleaze-getpass",
        });

        return {
            qrData,
            token: signedToken,
            expiresAt,
        };
    };

    // ===================== Fetch / Generate new QR token =====================
    const fetchNewQR = useCallback(async () => {
        try {
            // ⚡ ZERO NETWORK CALLS: Generate strict 15s HMAC signature right in the browser
            if (typeof window !== "undefined" && window.crypto?.subtle) {
                const localToken = await generateLocalQRToken(gateName);
                setQrData(localToken.qrData);
                setQrToken(localToken.token);
                setQrExpiry(localToken.expiresAt);
                setTimeLeft(qrSeconds);
                setError("");
                return;
            }

            // Fallback for legacy environments
            const tenantSlug = resolveGateTenantSlug();
            const res = await fetch(`/api/getpass/generate-qr?gate=${encodeURIComponent(gateName)}&tenant=${encodeURIComponent(tenantSlug)}`);
            if (!res.ok) {
                setError("Waiting for server...");
                return;
            }
            const data = await res.json();

            if (data.success) {
                setQrData(data.qrData);
                setQrToken(data.token);
                setQrExpiry(new Date(data.expiresAt));
                setTimeLeft(qrSeconds);
                setError("");
            } else {
                setError("Failed to generate QR code");
            }
        } catch (err) {
            setError("Network error - retrying...");
        }
    }, [gateName]);

    // ===================== Fetch live data =====================
    // ===================== Fetch student profile (Instant 0ms Display) =====================
    const fetchStudentProfile = async (idOrObject: any, fallbackRecord?: any) => {
        const studentId = typeof idOrObject === 'object' 
            ? idOrObject._id || idOrObject.id || idOrObject.studentId 
            : idOrObject;

        if (!studentId || studentId === "[object Object]") return;

        // ⚡ Ground truth for real-time status: check if student is currently in liveData.currentlyOut
        const isCurrentlyOut = (liveData?.currentlyOut || []).some((item: any) => {
            const itemSid = item.studentId || item.student_id || item._id || item.id;
            return String(itemSid) === String(studentId);
        });
        const currentRealStatus = isCurrentlyOut ? 'out' : 'in';

        // ✅ Check cache first — instant load (0ms) for revisited students
        const cached = profileCache.current.get(studentId);
        if (cached && Date.now() - cached.ts < CACHE_TTL) {
            const studentWithFreshStatus = { ...cached.student, studentStatus: currentRealStatus };
            setSelectedStudent(studentWithFreshStatus);
            setLastOuting(cached.lastOuting);
            setIsProfileModalOpen(true);
            setIsLoadingProfile(false);
            setProfileError(null);
            return;
        }

        // ⚡ INSTANT DISPLAY (0ms):
        // Immediately render modal with all available record fields (Name, Hostel, Room, Reg ID, Photo, Parents, College, etc.)
        const s = fallbackRecord?.student || {};
        const initialStudent: any = {
            _id: studentId,
            id: studentId,
            name: fallbackRecord?.studentName || s?.name || fallbackRecord?.name || selectedStudent?.name || "Student",
            hostelName: fallbackRecord?.hostelName || s?.hostelName || "",
            roomNumber: fallbackRecord?.roomNumber || s?.roomNumber || "",
            registrationId: fallbackRecord?.registrationId || s?.registrationId || "",
            phoneNumber: fallbackRecord?.phoneNumber || s?.phoneNumber || "",
            fatherName: fallbackRecord?.fatherName || s?.fatherName || "",
            fatherNumber: fallbackRecord?.fatherNumber || s?.fatherNumber || "",
            motherName: fallbackRecord?.motherName || s?.motherName || "",
            motherNumber: fallbackRecord?.motherNumber || s?.motherNumber || "",
            erpInformation: fallbackRecord?.erpInformation || fallbackRecord?.erpId || s?.erpInformation || s?.erpId || "",
            erpId: fallbackRecord?.erpId || s?.erpId || fallbackRecord?.erpInformation || "",
            studentStatus: currentRealStatus,
            collegeName: fallbackRecord?.collegeName || s?.collegeName || "",
            branch: fallbackRecord?.branch || s?.branch || "",
            year: fallbackRecord?.year || s?.year || "",
            semester: fallbackRecord?.semester || s?.semester || "",
            permanentAddress: fallbackRecord?.permanentAddress || s?.permanentAddress || "",
            homeState: fallbackRecord?.homeState || s?.homeState || "",
            homePinCode: fallbackRecord?.homePinCode || s?.homePinCode || "",
            email: fallbackRecord?.email || s?.email || "",
            profilePicture: fallbackRecord?.profilePicture || s?.profilePicture || fallbackRecord?.photo || s?.photo || "",
            photo: fallbackRecord?.photo || s?.photo || fallbackRecord?.profilePicture || s?.profilePicture || "",
            outingType: fallbackRecord?.type || fallbackRecord?.outingType || fallbackRecord?.requestType || s?.outingType || s?.requestType || "GATE-PASS",
            leaveFrom: (String(fallbackRecord?.type || s?.outingType || '').toLowerCase().includes('leave') || String(fallbackRecord?.type || s?.outingType || '').toLowerCase() === 'hleave') ? (fallbackRecord?.fromDateTime || fallbackRecord?.leaveFrom || s?.leaveFrom || "") : "",
            leaveTo: (String(fallbackRecord?.type || s?.outingType || '').toLowerCase().includes('leave') || String(fallbackRecord?.type || s?.outingType || '').toLowerCase() === 'hleave') ? (fallbackRecord?.toDateTime || fallbackRecord?.leaveTo || fallbackRecord?.expectedReturnDate || fallbackRecord?.expectedReturnIstDate || s?.leaveTo || "") : "",
            leaveReason: (String(fallbackRecord?.type || s?.outingType || '').toLowerCase().includes('leave') || String(fallbackRecord?.type || s?.outingType || '').toLowerCase() === 'hleave') ? (fallbackRecord?.reason || fallbackRecord?.leaveReason || s?.leaveReason || "") : "",
        };

        if (initialStudent.profilePicture) {
            preloadFastImage(initialStudent.profilePicture);
        }

        if (initialStudent.fatherName || initialStudent.collegeName || initialStudent.profilePicture) {
            profileCache.current.set(studentId, {
                student: initialStudent,
                lastOuting: fallbackRecord,
                ts: Date.now(),
            });
        }

        setSelectedStudent(initialStudent);
        if (fallbackRecord && (fallbackRecord.checkOutTime || fallbackRecord.checkInTime || fallbackRecord.fromDateTime)) {
            setLastOuting(fallbackRecord);
        }
        setIsProfileModalOpen(true);
        setProfileError(null);
        setIsLoadingProfile(false); // ⚡ NEVER BLOCK WITH SPINNER

        // Asynchronous background fetch for full detailed fields
        try {
            const lookupId = studentId || fallbackRecord?.registrationId || fallbackRecord?.studentName;
            const res = await fetch(`/api/students/${encodeURIComponent(lookupId)}`);

            if (res.ok) {
                const data = await res.json();
                if (data.student) {
                    if (data.student.profilePicture) {
                        preloadFastImage(data.student.profilePicture);
                    }
                    const activeOuting = fallbackRecord || data.lastOuting || null;
                    const isOutingLeave = String(activeOuting?.type || activeOuting?.requestType || '').toLowerCase().includes('leave') || String(activeOuting?.type || activeOuting?.requestType || '').toLowerCase() === 'hleave';

                    const freshStudent = {
                        ...initialStudent,
                        ...data.student,
                        studentStatus: currentRealStatus,
                        outingType: activeOuting?.type || data.student?.outingType || initialStudent.outingType,
                        leaveFrom: isOutingLeave ? (data.student?.leaveFrom || initialStudent.leaveFrom || "") : "",
                        leaveTo: isOutingLeave ? (data.student?.leaveTo || initialStudent.leaveTo || "") : "",
                        leaveReason: isOutingLeave ? (data.student?.leaveReason || initialStudent.leaveReason || "") : "",
                    };
                    const freshLastOuting = activeOuting;
                    profileCache.current.set(studentId, {
                        student: freshStudent,
                        lastOuting: freshLastOuting,
                        ts: Date.now(),
                    });
                    setSelectedStudent(freshStudent);
                    if (freshLastOuting) setLastOuting(freshLastOuting);
                    setProfileError(null);
                }
            }
        } catch (err: any) {
            console.warn('[Profile] Background fetch error:', err?.message);
        }
    };

    const handleStudentClick = (rawId: any, fallbackRecord?: any) => {
        let studentId = typeof rawId === 'object' 
            ? (rawId?._id || rawId?.id || rawId?.studentId || rawId?.registrationId) 
            : rawId;

        if ((!studentId || studentId === "[object Object]") && fallbackRecord) {
            studentId = fallbackRecord.studentId || (fallbackRecord as any).student_id || fallbackRecord._id || fallbackRecord.id || fallbackRecord.registrationId;
        }

        if (!studentId || studentId === "[object Object]") return;
        setSelectedStudentId(studentId);
        fetchStudentProfile(studentId, fallbackRecord);
    };

    const fetchLiveData = useCallback(async (isMinimal = false) => {
        if (liveFetchInFlightRef.current) return;
        liveFetchInFlightRef.current = true;
        try {
            const tenantSlug = resolveGateTenantSlug();
            const res = await fetch(`/api/getpass/live?minimal=${isMinimal}&tenant=${encodeURIComponent(tenantSlug)}`);
            if (res.status === 304) {
                lastLiveSyncAtRef.current = Date.now();
                return;
            }
            if (!res.ok) return;
            const data = await res.json();
            lastLiveSyncAtRef.current = Date.now();

            if (data.success) {
                // ⚡ SMART MERGE: Keep prev currentlyOut ONLY in minimal heartbeat mode (which intentionally omits currentlyOut).
                // In canonical FULL sync (!data.minimal), always trust server's currentlyOut (including empty []).
                const nowMs = Date.now();
                setLiveData(prev => {
                    const incomingOut = Array.isArray(data.currentlyOut)
                        ? data.currentlyOut.map((rec: any) => enrichOutDuration(rec, nowMs))
                        : [];
                    const prevOut = prev?.currentlyOut || [];
                    const effectiveOut = data.minimal
                        ? ((incomingOut.length > 0 || !prevOut.length) ? incomingOut : prevOut)
                        : incomingOut;

                    if (data.minimal && prev) {
                        return {
                            ...prev,
                            summary: data.summary || prev.summary,
                            recentActivity: data.recentActivity || prev.recentActivity,
                            currentlyOut: effectiveOut
                        };
                    }
                    profileCache.current.clear();
                    return {
                        ...data,
                        currentlyOut: effectiveOut
                    };
                });
                setLoading(false);
            }
        } catch (err: any) {
            // Transient fetch failure during server reload or network switch
            console.warn("Live data fetch warning (auto-recovering):", err?.message || err);
        } finally {
            liveFetchInFlightRef.current = false;
        }
    }, []);

    // ===================== Gatepass Terminal Online Heartbeat =====================
    useEffect(() => {
        let lastHeartbeatAt = 0;
        const sendHeartbeat = (force = false) => {
            try {
                if (!mounted || !terminalDeviceId || terminalDeviceId === "DESKTOP-TERMINAL") return;
                if (typeof window !== "undefined") {
                    const isNativeApp = Boolean(
                        (window as any).__HOSTELEAZE_NATIVE_HARDWARE__ ||
                        (window as any).pywebview?.api ||
                        localStorage.getItem("hosteleaze_native_hardware_id")
                    );
                    if (isNativeApp && !onClose && localStorage.getItem("userType") !== "getpass" && !localStorage.getItem("activeGateId")) {
                        return;
                    }
                }
                const now = Date.now();
                if (!force && now - lastHeartbeatAt < 25000) return;
                lastHeartbeatAt = now;

                const storedGateId = typeof window !== "undefined" ? localStorage.getItem("activeGateId") : null;
                const storedGateName = typeof window !== "undefined" ? localStorage.getItem("activeGateName") : null;
                const effectiveGateId = storedGateId || "main-gate";
                const effectiveGateName = storedGateName || gateName || "Main Gate";

                const tenantSlug = resolveGateTenantSlug();
                fetch(`/api/getpass/heartbeat?tenant=${encodeURIComponent(tenantSlug)}`, {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                        gateId: effectiveGateId,
                        gateName: effectiveGateName,
                        mode: scannerMode,
                        deviceId: terminalDeviceId,
                        deviceName: terminalComputerName || (typeof window !== "undefined" ? (localStorage.getItem("hosteleaze_terminal_device_name") || "Campus PC") : "Campus PC"),
                        timestamp: now
                    })
                }).catch(() => {});
            } catch (_) {}
        };

        sendHeartbeat(true);

        // Self-heal heartbeat if dev/Railway server restarts while Gate terminal remains open (10 min interval cuts ~85% idle traffic)
        const keepaliveTimer = setInterval(() => {
            if (typeof document === "undefined" || document.visibilityState === "visible") {
                sendHeartbeat(false);
            }
        }, 600000);

        const handleWake = () => {
            if (typeof document === "undefined" || document.visibilityState === "visible") {
                sendHeartbeat(false);
            }
        };

        if (typeof window !== "undefined") {
            window.addEventListener("focus", handleWake);
            window.addEventListener("online", handleWake);
            document.addEventListener("visibilitychange", handleWake);
        }

        return () => {
            clearInterval(keepaliveTimer);
            if (typeof window !== "undefined") {
                window.removeEventListener("focus", handleWake);
                window.removeEventListener("online", handleWake);
                document.removeEventListener("visibilitychange", handleWake);
            }
        };
    }, [mounted, gateName, scannerMode, terminalDeviceId, terminalComputerName]);

    // ===================== Timer: Rotate QR every X seconds (Stopped in Camera Mode) =====================
    useEffect(() => {
        if (scannerMode !== "qr") return; // ⚡ STOPPED when in Camera / Face Scan Mode!

        fetchNewQR();
        const qrInterval = setInterval(() => {
            if (document.visibilityState === 'visible' && scannerMode === "qr") {
                fetchNewQR();
            }
        }, qrSeconds * 1000);
        return () => clearInterval(qrInterval);
    }, [fetchNewQR, qrSeconds, scannerMode]);

    // ===================== Audio Synth & Speech Synthesis Helpers =====================
    const playSuccessChime = playGateChime;
    const playWarningBuzz = playGateWarningBuzz;
    const speakStatus = speakGateStatus;

    // ===================== Central Optimistic Gatepass Processor (Instant 0ms Display & Single Sound) =====================
    const applyOptimisticGateUpdate = useCallback((studentData: any, action: "in" | "out" | "checkout" | "checkin" | "manual_out" | "manual_in") => {
        if (!studentData) return;

        // ⚡ Strict Action Ground Truth: support in/out, checkin/checkout, manual_in/manual_out
        const normalizedAction = String(action || studentData.studentStatus || "").toLowerCase().trim();
        const isCheckOut = normalizedAction === "checkout" || normalizedAction === "out" || normalizedAction === "manual_out";
        const actionText = isCheckOut ? "Check out" : "Check in";
        const studentId = String(studentData.studentId || studentData._id || studentData.id || "");
        const regId = String(studentData.registrationId || "");
        const studentName = String(studentData.name || studentData.studentName || "");

        // ⚡ Deduplication: prevent repeat sound/echo within 4000ms for this student
        const idsToCheck = [studentId, regId, studentName].filter(Boolean);
        const nowMs = Date.now();
        const alreadyDone = idsToCheck.some(id => {
            const lastTime = recentPassMapRef.current.get(id);
            return lastTime && (nowMs - lastTime < 4000);
        });

        if (!alreadyDone) {
            idsToCheck.forEach(id => recentPassMapRef.current.set(id, nowMs));
            if (typeof window !== "undefined") {
                (window as any).__lastGatepassSpoken = {
                    key: `${studentId || regId || studentName}_${isCheckOut ? "checkout" : "checkin"}`,
                    time: nowMs
                };
            }
            playSuccessChime();
            speakStatus(actionText);
        }

        // ⚡ INSTANT 0MS FEEDBACK: Update gate screen list immediately without waiting for network!
        setLiveData((prev: any) => {
            const basePrev = prev || {
                summary: { totalStudents: 0, studentsIn: 0, studentsOut: 0, leaveCount: 0, shortLeaveCount: 0, gatePassCount: 0 },
                currentlyOut: [],
                recentActivity: [],
            };
            const newSummary = { ...(basePrev.summary || {}) };
            const newCurrentlyOut = [...(basePrev.currentlyOut || [])];
            const newRecent = [...(basePrev.recentActivity || [])];

            const now = new Date();
            const nowIso = now.toISOString();
            const currentIstTime = studentData.checkOutISTTime || studentData.checkInISTTime || studentData.istTime || now.toLocaleTimeString('en-US', {
                timeZone: 'Asia/Kolkata',
                hour: '2-digit',
                minute: '2-digit',
                second: '2-digit',
                hour12: true
            });

            const isSameStudent = (r: any) => {
                const rStudentId = String(typeof r.studentId === 'object' ? (r.studentId?._id || r.studentId?.id || "") : (r.studentId || "")).trim();
                const rRegId = String(r.registrationId || (typeof r.studentId === 'object' ? r.studentId?.registrationId : "") || "").trim().toLowerCase();
                const rName = String(r.studentName || r.name || (typeof r.studentId === 'object' ? r.studentId?.name : "") || "").trim().toLowerCase();

                const targetStudentId = String(studentId).trim();
                const targetRegId = String(regId).trim().toLowerCase();
                const targetName = String(studentName).trim().toLowerCase();

                return (targetStudentId && (rStudentId === targetStudentId || r._id === targetStudentId)) ||
                       (targetRegId && rRegId && rRegId === targetRegId) ||
                       (targetName && rName && rName === targetName);
            };

            const existingMatch = [...newCurrentlyOut, ...newRecent].find(isSameStudent);
            const resolvedCheckOutTime = isCheckOut
                ? (studentData.checkOutTime || nowIso)
                : (studentData.checkOutTime || existingMatch?.checkOutTime || "");
            const resolvedCheckOutISTTime = isCheckOut
                ? (studentData.checkOutISTTime || currentIstTime)
                : (studentData.checkOutISTTime || existingMatch?.checkOutISTTime || "");
            const resolvedCheckInTime = !isCheckOut ? (studentData.checkInTime || nowIso) : undefined;
            const resolvedCheckInISTTime = !isCheckOut ? (studentData.checkInISTTime || currentIstTime) : undefined;
            let resolvedDurationMinutes: number | undefined = !isCheckOut
                ? (typeof studentData.durationMinutes === "number" && !isNaN(studentData.durationMinutes)
                    ? studentData.durationMinutes
                    : undefined)
                : undefined;
            if (!isCheckOut && resolvedDurationMinutes === undefined && resolvedCheckOutTime && resolvedCheckInTime) {
                const outMs = new Date(resolvedCheckOutTime).getTime();
                const inMs = new Date(resolvedCheckInTime).getTime();
                if (!isNaN(outMs) && !isNaN(inMs) && inMs >= outMs) {
                    resolvedDurationMinutes = Math.round((inMs - outMs) / 60000);
                }
            }

            const mapped: any = {
                _id: studentId,
                studentId: studentId,
                studentName: studentName,
                name: studentName,
                hostelName: studentData.hostelName || "",
                roomNumber: studentData.roomNumber || "",
                registrationId: regId,
                profilePicture: studentData.profilePicture || studentData.photo || "",
                photo: studentData.profilePicture || studentData.photo || "",
                year: studentData.year || "",
                semester: studentData.semester || "",
                status: isCheckOut ? "out" : "in",
                type: (studentData.outingType || studentData.type || "outing").toLowerCase().includes("leave") ? "leave" : "outing",
                phoneNumber: studentData.phoneNumber || studentData.fatherNumber || studentData.motherNumber || "",
                currentDurationText: "Just now",
                currentDurationMinutes: 0,
                durationMinutes: resolvedDurationMinutes,
                checkOutTime: resolvedCheckOutTime,
                checkOutISTTime: resolvedCheckOutISTTime,
                checkInTime: resolvedCheckInTime,
                checkInISTTime: resolvedCheckInISTTime,
            };

            let finalCurrentlyOut = newCurrentlyOut;
            let finalRecent = newRecent;

                const resolvedPhoto = studentData.profilePicture || studentData.photo || existingMatch?.profilePicture || existingMatch?.photo || existingMatch?.student?.profilePicture || "";
                const enrichedMapped = resolvedPhoto && !mapped.profilePicture
                    ? { ...mapped, profilePicture: resolvedPhoto, photo: resolvedPhoto }
                    : mapped;

                if (isCheckOut) {
                    // Add to Outside list immediately if not already there
                    if (!newCurrentlyOut.some(isSameStudent)) {
                        finalCurrentlyOut = [enrichedMapped, ...newCurrentlyOut];
                        newSummary.studentsOut = (newSummary.studentsOut || 0) + 1;
                        newSummary.studentsIn = Math.max(0, (newSummary.studentsIn || 0) - 1);
                        const lowerType = String(enrichedMapped.type || '').toLowerCase();
                        if (lowerType.includes("short") || lowerType === "sleave") {
                            newSummary.shortLeaveCount = (newSummary.shortLeaveCount || 0) + 1;
                        } else if (lowerType.includes("leave") || lowerType === "hleave") {
                            newSummary.leaveCount = (newSummary.leaveCount || 0) + 1;
                        } else {
                            newSummary.gatePassCount = (newSummary.gatePassCount || 0) + 1;
                        }
                    }
                    // ⚡ Student is now OUTSIDE: remove from Returns Today list
                    finalRecent = newRecent.filter(r => !isSameStudent(r));
                } else {
                    // ⚡ Check in (RETURNED): completely remove from Outside list immediately
                    const cleanOut = newCurrentlyOut.filter(r => !isSameStudent(r));
                    if (cleanOut.length !== newCurrentlyOut.length) {
                        newSummary.studentsOut = Math.max(0, (newSummary.studentsOut || 0) - (newCurrentlyOut.length - cleanOut.length));
                        newSummary.studentsIn = (newSummary.studentsIn || 0) + (newCurrentlyOut.length - cleanOut.length);
                    }
                    finalCurrentlyOut = cleanOut;

                    // Student has returned: Add to Returns Today list immediately
                    const cleanRecent = newRecent.filter(r => !isSameStudent(r));
                    finalRecent = [enrichedMapped, ...cleanRecent].slice(0, 20);
                }

                return {
                    ...basePrev,
                    summary: newSummary,
                    currentlyOut: finalCurrentlyOut,
                    recentActivity: finalRecent
                };
        });

        // Keep local IndexedDB student roster synchronized with live gate events
        updateLocalStudentStatusInCache(studentId, isCheckOut ? "out" : "in", regId).catch(() => {});

        // 🔄 Debounced background reconciliation (SSE already updates the UI in 0ms).
        // Avoids firing a full /api/getpass/live download on every single rush-hour scan.
        const elapsedSinceSync = Date.now() - lastLiveSyncAtRef.current;
        if (elapsedSinceSync >= 60_000) {
            if (!liveReconcileTimerRef.current) {
                liveReconcileTimerRef.current = setTimeout(() => {
                    liveReconcileTimerRef.current = null;
                    fetchLiveData(false);
                }, 3_000);
            }
        } else {
            if (liveReconcileTimerRef.current) clearTimeout(liveReconcileTimerRef.current);
            liveReconcileTimerRef.current = setTimeout(() => {
                liveReconcileTimerRef.current = null;
                fetchLiveData(false);
            }, 30_000);
        }
    }, [playSuccessChime, speakStatus, fetchLiveData]);

    // Persist latest canonical or optimistic live snapshot for instant next startup
    useEffect(() => {
        if (!liveData || typeof window === "undefined") return;
        if (liveData === hydratedLiveCacheRef.current) {
            hydratedLiveCacheRef.current = null;
            return;
        }
        try {
            localStorage.setItem(LIVE_DATA_CACHE_KEY, JSON.stringify({
                ts: Date.now(),
                data: {
                    summary: liveData.summary,
                    currentlyOut: (liveData.currentlyOut || []).map(compactLiveRecord),
                    recentActivity: (liveData.recentActivity || []).slice(0, 20).map(compactLiveRecord),
                },
            }));
        } catch {}
    }, [liveData]);

    useEffect(() => {
        if (!liveData) return;
        const urls = [
            ...(liveData.currentlyOut || []).map((r: any) => r?.profilePicture || r?.photo || r?.student?.profilePicture),
            ...(liveData.recentActivity || []).map((r: any) => r?.profilePicture || r?.photo || r?.student?.profilePicture),
        ];
        preloadFastImagesBatch(urls, 40);
    }, [liveData]);

    // ===================== Real-time SSE Connection (/api/admin/events) =====================
    useEffect(() => {
        // Hydrate cached student list in ~0ms before background server sync completes
        const cachedSnapshot = hydrateLiveCache();
        if (cachedSnapshot) {
            hydratedLiveCacheRef.current = cachedSnapshot;
            setLiveData(cachedSnapshot);
            setLoading(false);
        }

        // Initial load is ALWAYS FULL for canonical background reconciliation
        fetchLiveData(false);

        let eventSource: EventSource | null = null;
        let reconnectTimer: ReturnType<typeof setTimeout> | null = null;
        let isDisposed = false;
        let needsReconcileAfterReconnect = false;

        const connectSSE = () => {
            if (isDisposed || eventSource) return;
            try {
                eventSource = new EventSource(withClientTenantParam("/api/admin/events"));

                eventSource.addEventListener("connected", () => {
                    if (needsReconcileAfterReconnect) {
                        needsReconcileAfterReconnect = false;
                        fetchLiveData(false);
                    }
                });

                eventSource.addEventListener("gate_status", (event: MessageEvent) => {
                    try {
                        const data = JSON.parse(event.data);
                        console.log("⚡ [GATEPASS_SSE] Received live scan event:", data);

                        if (!data) return;

                        applyOptimisticGateUpdate(data, data.action || data.studentStatus);
                    } catch (parseErr) {
                        console.warn("Error parsing SSE gate_status:", parseErr);
                    }
                });

                // ⚡ Instant remote mode change (QR Code <-> Face Camera) in milliseconds via SSE (0 HTTP network calls!)
                eventSource.addEventListener("gate_settings", (event: MessageEvent) => {
                    try {
                        const data = event.data ? JSON.parse(event.data) : null;
                        console.log("⚡ [GATEPASS_SSE] Remote gate mode change received in milliseconds:", data);
                        if (data) {
                            try {
                                localStorage.setItem("cached_gate_settings_v2", JSON.stringify({ data, ts: Date.now() }));
                            } catch (_) {}
                            applyGateSettings(data);
                        }
                    } catch (_) {}
                });

                // ⚡ Auto-refresh across all campus gates when new code is deployed to Railway
                eventSource.addEventListener("system_version", (event: MessageEvent) => {
                    try {
                        const data = event.data ? JSON.parse(event.data) : null;
                        const serverVersion = data?.version;
                        if (!serverVersion) return;

                        const cachedVersion = sessionStorage.getItem("hosteleaze_deploy_version");
                        if (!cachedVersion) {
                            // First load on this tab: store initial version without reloading
                            sessionStorage.setItem("hosteleaze_deploy_version", serverVersion);
                            return;
                        }

                        // Code was pushed to Railway! Refresh screen automatically to run the latest code
                        if (cachedVersion !== serverVersion) {
                            console.log("⚡ [DEPLOY_DETECTED] New code deployed to Railway (" + serverVersion + "). Refreshing gate screen...");
                            sessionStorage.setItem("hosteleaze_deploy_version", serverVersion);

                            // Jitter delay (1.5s - 3.5s) to prevent concurrent server load from multiple campuses
                            const jitterMs = 1500 + Math.floor(Math.random() * 2000);
                            setTimeout(() => {
                                window.location.reload();
                            }, jitterMs);
                        }
                    } catch (err) {
                        console.warn("Error handling system_version event:", err);
                    }
                });

                eventSource.onerror = () => {
                    console.warn("SSE connection error in GatepassView, will auto-reconnect...");
                    needsReconcileAfterReconnect = true;
                    if (eventSource) {
                        eventSource.close();
                        eventSource = null;
                    }
                    if (!isDisposed && !reconnectTimer) {
                        reconnectTimer = setTimeout(() => {
                            reconnectTimer = null;
                            if (!isDisposed && !eventSource) connectSSE();
                        }, 1500);
                    }
                };
            } catch (err) {
                console.warn("Failed to connect SSE in GatepassView:", err);
            }
        };

        if (typeof window !== "undefined") {
            connectSSE();

            const handleResume = () => {
                if (typeof document !== "undefined" && document.visibilityState === "hidden") return;
                if (!eventSource) connectSSE();
                if (Date.now() - lastLiveSyncAtRef.current >= 60_000) {
                    fetchLiveData(false);
                }
            };

            document.addEventListener("visibilitychange", handleResume);
            window.addEventListener("focus", handleResume);
            return () => {
                isDisposed = true;
                if (reconnectTimer) clearTimeout(reconnectTimer);
                if (liveReconcileTimerRef.current) {
                    clearTimeout(liveReconcileTimerRef.current);
                    liveReconcileTimerRef.current = null;
                }
                if (eventSource) {
                    eventSource.close();
                    eventSource = null;
                }
                document.removeEventListener("visibilitychange", handleResume);
                window.removeEventListener("focus", handleResume);
            };
        }

        return () => {
            isDisposed = true;
            if (reconnectTimer) clearTimeout(reconnectTimer);
            if (eventSource) {
                eventSource.close();
            }
        };
    }, [fetchLiveData, applyOptimisticGateUpdate, hydrateLiveCache]);



    // Cleanup: Heartbeat fetcher and timer removed as they are no longer needed
    // fetchActivityHeartbeat was here - removed to save 200MB/day bandwidth.

    // ===================== Countdown timer (Stopped in Camera Mode) =====================
    useEffect(() => {
        if (scannerMode !== "qr") return; // ⚡ STOPPED when in Camera / Face Scan Mode!

        const countdownInterval = setInterval(() => {
            if (document.visibilityState === 'visible' && scannerMode === "qr") {
                setTimeLeft((prev) => (prev > 0 ? prev - 1 : qrSeconds));
            }
        }, 1000);
        return () => clearInterval(countdownInterval);
    }, [qrSeconds, scannerMode]);

    // Independent live clock updater (runs continuously)
    useEffect(() => {
        const clockInterval = setInterval(() => {
            setCurrentTime(new Date());
        }, 1000);
        return () => clearInterval(clockInterval);
    }, []);

    // ===================== Fullscreen toggle =====================
    useEffect(() => {
        const handleFullscreenChange = () => {
            setIsFullscreen(!!document.fullscreenElement);
        };
        document.addEventListener('fullscreenchange', handleFullscreenChange);
        return () => document.removeEventListener('fullscreenchange', handleFullscreenChange);
    }, []);

    const toggleFullscreen = () => {
        if (!document.fullscreenElement) {
            document.documentElement.requestFullscreen().catch(err => {
                console.error(`Error attempting to enable fullscreen: ${err.message}`);
            });
        } else {
            document.exitFullscreen();
        }
    };

    // ===================== Manual Status Toggle =====================
    const isManualQueryInvalid = (s: string) => {
        const isEmail = s.includes("@");
        const hasPhoneLength = /^\+?[0-9]{10,13}$/.test(s);
        const hasSpecialChars = /[^a-zA-Z0-9\s\-\/\.\']/.test(s);
        return isEmail || hasPhoneLength || hasSpecialChars;
    };

    const enrichStudentWithLiveStatus = useCallback((st: any) => {
        if (!st) return st;
        const stId = String(st._id || st.id || "").trim();
        const stReg = String(st.registrationId || "").trim().toLowerCase();
        const currentOut = liveData?.currentlyOut;
        if (Array.isArray(currentOut)) {
            const isOutNow = currentOut.some((r: any) => {
                const rSid = String(typeof r.studentId === "object" ? (r.studentId?._id || r.studentId?.id || "") : (r.studentId || "")).trim();
                const rReg = String(r.registrationId || "").trim().toLowerCase();
                return (stId && (rSid === stId || r._id === stId)) || (stReg && rReg && rReg === stReg);
            });
            return { ...st, studentStatus: isOutNow ? "out" : "in" };
        }
        return st;
    }, [liveData]);

    const openStudentProfileInstant = (selected: any, allMatches: any[]) => {
        const enrichedTop = enrichStudentWithLiveStatus(selected);
        const enrichedAll = allMatches.map(enrichStudentWithLiveStatus);
        const cardKey = String(enrichedTop._id || enrichedTop.id || enrichedTop.registrationId || "");
        activeManualCardKeyRef.current = cardKey;
        setLocalSuggestions([]);
        setFoundStudent(enrichedTop);
        setManualMatches(enrichedAll.length > 0 ? enrichedAll : [enrichedTop]);
        setShowProfileCard(true);

        // Silently verify live server profile & status in background without blocking 0ms UI
        const activeUserType = (typeof window !== "undefined" ? localStorage.getItem("userType") : null) || "getpass";
        const lookupKey = enrichedTop.registrationId || enrichedTop._id || enrichedTop.id || enrichedTop.name;
        if (lookupKey) {
            fetch("/api/getpass/manual-toggle", {
                method: "POST",
                credentials: "include",
                headers: { "Content-Type": "application/json", "x-user-type": activeUserType },
                body: JSON.stringify({ searchId: String(lookupKey), action: "find", userType: "gatekeeper" })
            })
                .then((r) => (r.ok ? r.json() : null))
                .then((srv) => {
                    const srvStudent = srv?.student;
                    if (!srv?.success || !srvStudent) return;
                    const srvKey = String(srvStudent._id || srvStudent.id || srvStudent.registrationId || "");
                    if (activeManualCardKeyRef.current === cardKey || activeManualCardKeyRef.current === srvKey) {
                        setFoundStudent((curr: any) => (curr ? { ...curr, ...srvStudent } : srvStudent));
                        if (srvStudent.studentStatus === "in" || srvStudent.studentStatus === "out") {
                            updateLocalStudentStatusInCache(srvStudent._id || srvStudent.id, srvStudent.studentStatus, srvStudent.registrationId).catch(() => {});
                        }
                    }
                })
                .catch(() => {});
        }
    };

    // STEP 1: Search for student (Local-First <5ms IndexedDB -> Server fallback if unsynced)
    const handleManualSearch = async (e?: React.FormEvent) => {
        if (e) e.preventDefault();
        if (!manualSearchId.trim()) return;

        const s = manualSearchId.trim();
        if (isManualQueryInvalid(s)) {
            setManualError("Enter only Name, Registration or ERP ID");
            return;
        }

        manualSearchAbortRef.current?.abort();
        setManualError("");
        setManualSuccess("");

        // 1. Try local device roster first (<5ms)
        let roster = localRosterRef.current;
        if (!roster || roster.length === 0) {
            const diskRoster = await getGalleryFromIndexedDB().catch(() => null);
            if (Array.isArray(diskRoster) && diskRoster.length > 0) {
                roster = diskRoster;
                localRosterRef.current = diskRoster;
            }
        }
        const localHits = searchLocalStudents(roster, s, 15);
        if (localHits.length > 0) {
            openStudentProfileInstant(localHits[0], localHits);
            return;
        }

        // 2. Fallback to server search if student isn't in local device cache yet
        const controller = new AbortController();
        manualSearchAbortRef.current = controller;
        let timedOut = false;
        const timeoutId = setTimeout(() => {
            timedOut = true;
            controller.abort();
        }, 25000);

        setIsProcessingManual(true);
        setFoundStudent(null);
        setManualMatches([]);
        setShowProfileCard(false);

        try {
            const activeUserType = (typeof window !== "undefined" ? localStorage.getItem("userType") : null) || "getpass";
            const res = await fetch("/api/getpass/manual-toggle", {
                method: "POST",
                credentials: "include",
                signal: controller.signal,
                headers: {
                    "Content-Type": "application/json",
                    "x-user-type": activeUserType
                },
                body: JSON.stringify({
                    searchId: manualSearchId.trim(),
                    action: "find",
                    userType: "gatekeeper"
                })
            });

            const data = await res.json();

            if (data.success && data.student) {
                activeManualCardKeyRef.current = String(data.student._id || data.student.id || data.student.registrationId || "");
                setLocalSuggestions([]);
                setFoundStudent(data.student);
                setManualMatches(Array.isArray(data.matches) && data.matches.length > 0 ? data.matches : [data.student]);
                setShowProfileCard(true);
            } else {
                setManualError(data.error || "No information exists in the database for the entered details.");
                playWarningBuzz();
                speakStatus("Search failed.");
            }
        } catch (err: any) {
            if (err?.name === "AbortError") {
                if (timedOut) {
                    setManualError("Search timed out. Please try again.");
                    playWarningBuzz();
                    speakStatus("Search timed out.");
                }
            } else {
                setManualError("Network error. Try again.");
                playWarningBuzz();
                speakStatus("Network error.");
            }
        } finally {
            clearTimeout(timeoutId);
            if (manualSearchAbortRef.current === controller) {
                manualSearchAbortRef.current = null;
            }
            setIsProcessingManual(false);
        }
    };

    // STEP 2: Final Toggle Action (Server-Confirmed Exact Millisecond Sync across Server & Local Memory)
    const handleFinalToggle = async () => {
        if (!foundStudent || isProcessingManual) return;

        const targetStudent = foundStudent;
        const studentDbId = String(targetStudent._id || targetStudent.id || "");
        const prevStatus: "in" | "out" = targetStudent.studentStatus === "out" ? "out" : "in";
        const fallbackAction: "in" | "out" = prevStatus === "out" ? "in" : "out";

        setIsProcessingManual(true);
        setManualError("");

        try {
            const activeUserType = (typeof window !== "undefined" ? localStorage.getItem("userType") : null) || "getpass";
            const res = await fetch("/api/getpass/manual-toggle", {
                method: "POST",
                credentials: "include",
                headers: {
                    "Content-Type": "application/json",
                    "x-user-type": activeUserType
                },
                body: JSON.stringify({
                    studentId: studentDbId,
                    userType: "gatekeeper",
                    requestType: "GATE-PASS",
                    gateName: gateName || "Main Gate"
                })
            });

            const data = await res.json();

            if (data.success) {
                const resolvedAction: "in" | "out" = (data.newStatus === "out" || data.newStatus === "in") ? data.newStatus : fallbackAction;
                const syncedStudent = {
                    ...targetStudent,
                    studentStatus: resolvedAction,
                    istTime: data.istTime,
                    checkOutTime: data.checkOutTime,
                    checkOutISTTime: data.checkOutISTTime,
                    checkInTime: data.checkInTime,
                    checkInISTTime: data.checkInISTTime,
                };
                setFoundStudent(syncedStudent);
                setManualSuccess(data.message || `Updated ${targetStudent.name}`);
                applyOptimisticGateUpdate(syncedStudent, resolvedAction);
                updateLocalStudentStatusInCache(studentDbId, resolvedAction, targetStudent.registrationId).catch(() => {});

                setTimeout(() => {
                    activeManualCardKeyRef.current = "";
                    setManualSuccess("");
                    setFoundStudent(null);
                    setManualMatches([]);
                    setLocalSuggestions([]);
                    setShowProfileCard(false);
                    setManualSearchId("");
                    setIsManualModalOpen(false);
                }, 1800);
            } else {
                setManualError(data.error || "Failed to toggle status");
                playWarningBuzz();
                speakStatus("Access Denied.");
            }
        } catch (err) {
            setManualError("Network error. Try again.");
            playWarningBuzz();
        } finally {
            setIsProcessingManual(false);
        }
    };

    const resetManualSearch = () => {
        manualSearchAbortRef.current?.abort();
        manualSearchAbortRef.current = null;
        activeManualCardKeyRef.current = "";
        setIsProcessingManual(false);
        setFoundStudent(null);
        setManualMatches([]);
        setLocalSuggestions([]);
        setShowProfileCard(false);
        setManualSearchId("");
        setManualError("");
        setManualSuccess("");
        setTimeout(() => manualInputRef.current?.focus(), 100);
    };

    useEffect(() => {
        if (isManualModalOpen && manualInputRef.current) {
            manualInputRef.current.focus();
        }
    }, [isManualModalOpen]);

    // ===================== Format time =====================
    const formatTime = (date: Date) => {
        const raw = date.toLocaleTimeString("en-IN", {
            timeZone: "Asia/Kolkata",
            hour: "2-digit",
            minute: "2-digit",
            second: "2-digit",
            hour12: true,
        });
        return raw.replace(/am/i, "AM").replace(/pm/i, "PM");
    };

    const formatDate = (dateVal: any) => formatDateDDMMYYYY(dateVal) || "--:--";

    // Standardize any timestamp or 24h string to 12-hour AM/PM format
    const formatISTTimeAMPM = (timeStr?: string, isoDateStr?: string) => {
        if (!timeStr && !isoDateStr) return "--:--";

        // If timeStr is already in AM/PM format
        if (timeStr && (timeStr.toUpperCase().includes("AM") || timeStr.toUpperCase().includes("PM"))) {
            return timeStr.trim();
        }

        // If timeStr is in 24-hour HH:mm or HH:mm:ss format
        if (timeStr && /^\d{1,2}:\d{2}(:\d{2})?$/.test(timeStr.trim())) {
            const parts = timeStr.trim().split(":");
            let hours = parseInt(parts[0], 10);
            const minutes = parts[1];
            const seconds = parts[2] ? `:${parts[2]}` : "";
            const ampm = hours >= 12 ? "PM" : "AM";
            hours = hours % 12;
            if (hours === 0) hours = 12;
            const formattedHours = String(hours).padStart(2, "0");
            return `${formattedHours}:${minutes}${seconds} ${ampm}`;
        }

        // Fallback: parse isoDateStr or timeStr as Date
        try {
            const target = isoDateStr || timeStr || "";
            const d = new Date(target);
            if (!isNaN(d.getTime())) {
                const raw = d.toLocaleTimeString("en-IN", {
                    timeZone: "Asia/Kolkata",
                    hour: "2-digit",
                    minute: "2-digit",
                    second: "2-digit",
                    hour12: true,
                });
                return raw.replace(/am/i, "AM").replace(/pm/i, "PM");
            }
        } catch (e) {
            // ignore
        }

        return timeStr || "--:--";
    };

    // ===================== Duration formatter =====================
    const formatDuration = (minutes: number | null | undefined, returnTimestamp?: any) => {
        if (returnTimestamp) {
            try {
                const d = new Date(returnTimestamp);
                if (!isNaN(d.getTime())) {
                    const diffMs = Date.now() - d.getTime();
                    const diffMins = Math.max(0, Math.floor(diffMs / 60000));
                    if (diffMins < 2) return "Just now";
                    if (diffMins >= 1440) {
                        const days = Math.floor(diffMins / 1440);
                        const hrs = Math.floor((diffMins % 1440) / 60);
                        const mins = diffMins % 60;
                        return `${days}d ${hrs}h ${mins}m`;
                    }
                    const hrs = Math.floor(diffMins / 60);
                    const mins = diffMins % 60;
                    if (hrs > 0) return `${hrs}h ${mins}m`;
                    return `${mins}m`;
                }
            } catch (e) {}
        }

        if (minutes === undefined || minutes === null || isNaN(minutes) || minutes <= 0) return "Just now";
        if (minutes >= 1440) {
            const days = Math.floor(minutes / 1440);
            const hrs = Math.floor((minutes % 1440) / 60);
            const mins = minutes % 60;
            return `${days}d ${hrs}h ${mins}m`;
        }
        const hrs = Math.floor(minutes / 60);
        const mins = minutes % 60;
        if (hrs > 0) return `${hrs}h ${mins}m`;
        return `${mins}m`;
    };

    // ===================== Outing Duration Formatter for Returned Gatepasses =====================
    const getCompletedOutingDuration = (record: any) => {
        let mins = record.durationMinutes ?? record.duration_minutes;

        if (mins === undefined || mins === null || isNaN(mins) || mins <= 0) {
            const inTime = record.checkInTime || record.check_in_time || record.updatedAt || record.updated_at;
            const outTime = record.checkOutTime || record.check_out_time;
            if (inTime && outTime) {
                const inMs = new Date(inTime).getTime();
                const outMs = new Date(outTime).getTime();
                if (!isNaN(inMs) && !isNaN(outMs) && inMs >= outMs) {
                    mins = Math.floor((inMs - outMs) / 60000);
                }
            }
        }

        if (mins === undefined || mins === null || isNaN(mins) || mins < 1) {
            return "1m";
        }

        if (mins >= 1440) {
            const days = Math.floor(mins / 1440);
            const hrs = Math.floor((mins % 1440) / 60);
            const m = mins % 60;
            return `${days}d ${hrs}h ${m}m`;
        }

        const hrs = Math.floor(mins / 60);
        const m = mins % 60;
        if (hrs > 0) return `${hrs}h ${m}m`;
        return `${m}m`;
    };

    const formatHostelDisplay = (name: string) => {
        if (!name) return name;
        return name.toUpperCase().trim();
    };

    const formatStudentSubtitle = (record: any) => {
        if (!record) return "";
        let year = (record.year || record.student?.year || record.student?.dynamicFields?.year || "").toString().trim().toUpperCase();
        let sem = (record.semester || record.student?.semester || record.student?.dynamicFields?.semester || "").toString().trim().toUpperCase();

        // Normalize Year (e.g., "1" -> "1ST YEAR", "4TH" -> "4TH YEAR")
        if (year && !year.includes("YEAR")) {
            if (year === "1" || year === "1ST") year = "1ST YEAR";
            else if (year === "2" || year === "2ND") year = "2ND YEAR";
            else if (year === "3" || year === "3RD") year = "3RD YEAR";
            else if (year === "4" || year === "4TH") year = "4TH YEAR";
            else year = `${year} YEAR`;
        }

        // Normalize Semester (e.g., "7" -> "7TH SEM", "1ST" -> "1ST SEM")
        if (sem && !sem.includes("SEM")) {
            if (sem === "1" || sem === "1ST") sem = "1ST SEM";
            else if (sem === "2" || sem === "2ND") sem = "2ND SEM";
            else if (sem === "3" || sem === "3RD") sem = "3RD SEM";
            else if (sem === "4" || sem === "4TH") sem = "4TH SEM";
            else if (sem === "5" || sem === "5TH") sem = "5TH SEM";
            else if (sem === "6" || sem === "6TH") sem = "6TH SEM";
            else if (sem === "7" || sem === "7TH") sem = "7TH SEM";
            else if (sem === "8" || sem === "8TH") sem = "8TH SEM";
            else sem = `${sem} SEM`;
        }

        const academicParts = [year, sem].filter(Boolean);
        const academicText = academicParts.join(" • ");

        const rawHostel = record.hostelName || record.student?.hostelName || "";
        const hostel = formatHostelDisplay(rawHostel) || "";
        const rawRoom = record.roomNumber || record.student?.roomNumber || "";
        const room = rawRoom ? rawRoom.toString().trim() : "";
        const hostelParts = [hostel, room].filter(Boolean);
        const hostelText = hostelParts.join(" • ");

        if (academicText && hostelText) {
            return `${academicText}---${hostelText}`;
        }
        return academicText || hostelText || "";
    };

    return (
        <div className="flex flex-col md:flex-row w-full min-h-screen md:h-screen bg-[#0a0a1a] font-sans text-white overflow-x-hidden overflow-y-auto touch-pan-y scrollbar-thin scrollbar-thumb-blue-500/20 scrollbar-track-transparent">
            {/* =================== LEFT PANEL: QR CODE =================== */}
            <div className="w-full md:w-[42%] flex flex-col items-center justify-center gap-4 sm:gap-6 p-3 sm:p-5 md:p-6 bg-gradient-to-b from-[#0a0a1a] via-[#0d1420] to-[#0a0a1a] border-b md:border-b-0 md:border-r border-[#00ff881a] relative shrink-0 transition-all duration-300 overflow-visible md:overflow-hidden touch-pan-y">

                {/* ── TOP HEADER: Row 1 (GATEPASS + Instructions) | Row 2 (Gate Name + Face Camera + Subtitle) ── */}
                <div className="flex flex-col w-full mb-2">
                    {/* Top Row: GATEPASS title (Left) + Desktop Instructions / Mobile Badges (Right) */}
                    <div className="flex items-center justify-between w-full">
                        <div className="flex items-center gap-2 sm:gap-3">
                            {onClose && (
                                <button
                                    onClick={onClose}
                                    className="md:hidden p-1.5 bg-blue-500/10 border border-blue-500/30 rounded-lg text-blue-400 active:scale-90 transition-all shrink-0"
                                    title="Back to Dashboard"
                                >
                                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M15 19l-7-7 7-7" />
                                    </svg>
                                </button>
                            )}
                            <h1 className="text-xl sm:text-2xl md:text-3xl font-extrabold bg-gradient-to-br from-[#00ff88] to-[#00cc6a] bg-clip-text text-transparent tracking-wider sm:tracking-widest m-0 leading-tight">
                                GATEPASS
                            </h1>
                        </div>

                        {/* Mobile: Top Right Mode Badge & Logout */}
                        <div className="flex flex-col items-end sm:hidden shrink-0">
                            <div className="flex items-center gap-1.5">
                                <button
                                    onClick={() => setShowAiSyncModal(true)}
                                    className="inline-flex items-center justify-center h-5 px-1.5 bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 rounded-[5px] gap-1 font-bold text-[8px] tracking-wider uppercase leading-none transition-all hover:bg-emerald-500/20 active:scale-95 shadow-sm cursor-pointer"
                                    title="Sync AI Models & Biometrics"
                                >
                                    <span>⚡ Sync</span>
                                </button>
                                <span className={`inline-flex items-center justify-center h-5 px-2 rounded-[5px] text-[8.5px] font-bold border tracking-wider uppercase leading-none ${
                                    scannerMode === "camera"
                                        ? "bg-purple-500/10 border-purple-500/30 text-purple-400"
                                        : "bg-blue-500/10 border-blue-500/30 text-blue-400"
                                }`}>
                                    {scannerMode === "camera" ? "📸 FACE" : "📱 QR"}
                                </span>
                                <button
                                    onClick={handleLogout}
                                    className="inline-flex items-center justify-center h-5 px-2 bg-[rgba(255,68,68,0.1)] border border-[rgba(255,68,68,0.25)] text-[#ff6b6b] rounded-[5px] gap-1 font-bold text-[8.5px] tracking-wider uppercase leading-none transition-all hover:bg-[rgba(255,68,68,0.2)] active:scale-95 shadow-sm"
                                    title="Logout"
                                >
                                    <span>Logout</span>
                                    <span className="text-[10px]">🚪</span>
                                </button>
                            </div>
                            <p className="text-[7px] text-[rgba(255,255,255,0.45)] tracking-wider uppercase m-0 mt-0.5 leading-none pr-0.5">
                                Campus Outing
                            </p>
                        </div>

                        {/* Desktop: Instructions bar (Aligned horizontally with GATEPASS height) */}
                        <div className="hidden sm:flex items-center gap-2 px-3 h-8 md:h-[34px] bg-[rgba(0,255,136,0.07)] rounded-xl border border-[rgba(0,255,136,0.3)] shadow-[0_0_12px_rgba(0,255,136,0.08)] flex-shrink-0">
                            {scannerMode === "camera" ? (
                                <>
                                    <div className="flex items-center gap-1.5 text-[11px] md:text-xs font-semibold text-white">
                                        <span className="text-sm">🚶</span>
                                        <span>Face Camera</span>
                                    </div>
                                    <div className="text-[#00ff88] font-black text-xs">→</div>
                                    <div className="flex items-center gap-1.5 text-[11px] md:text-xs font-semibold text-white">
                                        <span className="text-sm">👤</span>
                                        <span>Match Face</span>
                                    </div>
                                    <div className="text-[#00ff88] font-black text-xs">→</div>
                                    <div className="flex items-center gap-1.5 text-[11px] md:text-xs font-semibold text-white">
                                        <span className="text-base">✅</span>
                                        <span>Auto Pass</span>
                                    </div>
                                </>
                            ) : (
                                <>
                                    <div className="flex items-center gap-1.5 text-[11px] md:text-xs font-semibold text-white">
                                        <span className="text-sm">📱</span>
                                        <span>Open App</span>
                                    </div>
                                    <div className="text-[#00ff88] font-black text-xs">→</div>
                                    <div className="flex items-center gap-1.5 text-[11px] md:text-xs font-semibold text-white">
                                        <span className="text-sm">📸</span>
                                        <span>Scan QR</span>
                                    </div>
                                    <div className="text-[#00ff88] font-black text-xs">→</div>
                                    <div className="flex items-center gap-1.5 text-[11px] md:text-xs font-semibold text-white">
                                        <span className="text-base">✅</span>
                                        <span>Done</span>
                                    </div>
                                </>
                            )}
                        </div>
                    </div>

                    {/* Desktop Subtitle Row: under GATEPASS on a single line */}
                    <div className="hidden sm:flex items-center gap-2 mt-1.5 whitespace-nowrap overflow-x-auto no-scrollbar">
                        <span className="inline-block px-2.5 py-0.5 bg-[rgba(0,255,136,0.1)] border border-[rgba(0,255,136,0.3)] rounded-md text-[9px] md:text-[11px] text-[#00ff88] font-bold whitespace-nowrap shrink-0">
                            📍 {gateName}
                        </span>
                        <span className={`inline-block px-2.5 py-0.5 rounded-md text-[9px] md:text-[11px] font-bold border whitespace-nowrap shrink-0 ${
                            scannerMode === "camera"
                                ? "bg-purple-500/10 border-purple-500/30 text-purple-400"
                                : "bg-blue-500/10 border-blue-500/30 text-blue-400"
                        }`}>
                            {scannerMode === "camera" ? "📸 FACE CAMERA" : "📱 QR CODE"}
                        </span>
                        <span
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-slate-800/80 border border-slate-700/80 text-[8.5px] md:text-[10px] font-mono text-cyan-300 font-bold tracking-normal whitespace-nowrap shrink-0 shadow-xs"
                            title={
                                !mounted
                                    ? "Detecting terminal identity..."
                                    : terminalComputerName
                                        ? `Windows PC: ${terminalComputerName} • Motherboard Hardware UUID: ${terminalDeviceId}`
                                        : `Browser Session ID (Open via Desktop App for Motherboard UUID): ${terminalDeviceId}`
                            }
                        >
                            <span>🖥️</span>
                            <span className="text-slate-400 font-semibold">
                                {!mounted ? "ID:" : terminalComputerName ? "UUID:" : "BROWSER:"}
                            </span>
                            <span>{mounted ? terminalDeviceId : "..."}</span>
                        </span>
                    </div>

                    {/* Mobile: Full-width clean single-line Campus Gate Pill right under GATEPASS */}
                    <div className="flex sm:hidden items-center gap-1.5 mt-1.5 w-full overflow-hidden">
                        <span className="inline-block px-2 py-0.5 bg-[rgba(0,255,136,0.1)] border border-[rgba(0,255,136,0.3)] rounded-md text-[8px] text-[#00ff88] font-bold truncate max-w-full">
                            📍 {gateName}
                        </span>
                        <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 bg-slate-800/80 border border-slate-700/80 rounded-md text-[7.5px] font-mono text-cyan-300 font-bold truncate">
                            <span>🖥️</span>
                            <span>
                                {!mounted
                                    ? "ID: ..."
                                    : terminalComputerName
                                        ? `UUID: ${terminalDeviceId}`
                                        : `BROWSER: ${terminalDeviceId}`}
                            </span>
                        </span>
                    </div>
                </div>

                {/* ── Timer | Time | Date — single centered row ── */}
                <div className="flex flex-col items-center gap-4 w-full">
                    <div className="flex items-center justify-center gap-3 md:gap-4 w-full px-2">
                        {/* Timer: Displayed & running ONLY in QR Code Mode. In Face Cam Mode, timer is stopped & hidden */}
                        {scannerMode === "qr" && (
                            <>
                                <div className="scale-75 md:scale-100 origin-center shrink-0">
                                    <RectangleTimer timeLeft={timeLeft} maxTime={qrSeconds} />
                                </div>
                                <div className="w-px h-8 md:h-12 bg-[rgba(255,255,255,0.2)] shrink-0" />
                            </>
                        )}

                        {/* Time & Date Container */}
                        <div className="flex flex-col items-center md:flex-row md:items-center md:gap-4 shrink-0">
                            <p className="text-xl md:text-3xl font-bold text-white tabular-nums m-0 leading-tight whitespace-nowrap">
                                {mounted ? formatTime(currentTime) : "--:--:-- --"}
                            </p>

                            {/* Divider - Desktop Only */}
                            <div className="hidden md:block w-px h-12 bg-[rgba(255,255,255,0.2)]" />

                            <p className="text-sm md:text-3xl md:font-bold text-[rgba(255,255,255,0.5)] md:text-white m-0 leading-tight whitespace-nowrap">
                                {mounted ? formatDate(currentTime) : "Loading..."}
                            </p>
                        </div>
                    </div>

                    <div className="w-full h-px bg-gradient-to-r from-transparent via-[rgba(0,255,136,0.2)] to-transparent" />
                </div>

                {/* QR Code or Live Camera Scanner */}
                <div className="flex-1 flex flex-col items-center justify-center w-full py-2 md:py-4 min-h-0">
                    <div
                        className={`transition-all duration-500 ${
                            scannerMode === 'camera'
                                ? (isFullscreen
                                    ? 'w-[min(75vw,65vh,580px)] md:w-[min(42vw,75vh,620px)]'
                                    : 'w-[min(82vw,55vh,380px)] md:w-[min(38vw,68vh,530px)]')
                                : 'p-3 bg-white rounded-[24px] md:rounded-[28px] border-[6px] md:border-[8px] border-[#00ff88] shadow-[0_0_60px_rgba(0,255,136,0.15)] md:shadow-[0_0_100px_rgba(0,255,136,0.25)] flex items-center justify-center overflow-hidden ' + (isFullscreen ? 'w-[min(75vw,65vh,580px)] md:w-[min(42vw,70vh,580px)]' : 'w-[min(82vw,55vh,380px)] md:w-[min(32vw,58vh,430px)]')
                        }`}
                        style={{ aspectRatio: '1/1' }}
                    >
                        {scannerMode === 'camera' ? (
                            <GateCameraScanner 
                                isFullscreen={isFullscreen} 
                                standbyMinutes={standbyMinutes} 
                                cooldownMinutes={cooldownMinutes}
                                onPassProcessed={(student, action) => {
                                    applyOptimisticGateUpdate(student, action);
                                }}
                                onPassRollback={() => {
                                    fetchLiveData(false);
                                }}
                            />
                        ) : qrData ? (
                            <QRCodeCanvas data={qrData} size={isFullscreen ? 580 : 450} />
                        ) : (
                            <div className="w-full h-full flex flex-col items-center justify-center gap-4 text-[rgba(255,255,255,0.5)] text-base">
                                <div className="w-10 h-10 border-[3px] border-[rgba(0,255,136,0.2)] border-t-[#00ff88] rounded-full animate-spin"></div>
                                <p className="text-gray-400 font-medium">Wait...</p>
                            </div>
                        )}
                    </div>
                </div>

                {/* Error display */}
                {error && (
                    <div className="absolute bottom-5 left-1/2 -translate-x-1/2 px-5 py-2.5 bg-[rgba(255,68,68,0.2)] border border-[rgba(255,68,68,0.4)] rounded-lg text-[#ff6b6b] text-sm">
                        ⚠️ {error}
                    </div>
                )}
            </div>

            {/* =================== RIGHT PANEL: LIVE OUTING HISTORY =================== */}
            <div className="w-full md:w-[58%] flex flex-col p-2 sm:p-3 md:px-2.5 md:py-4 bg-gradient-to-b from-[#0d1117] to-[#0a0e14] min-h-[500px] md:h-full md:overflow-hidden overflow-visible">
                {/* Summary Cards */}
                <div className="flex flex-row justify-between items-center gap-1 sm:gap-4 mb-2 min-w-0">
                    <h2 className="font-bold text-white m-0 flex items-center gap-1 sm:gap-2 min-w-0">
                        <span className="p-0.5 sm:p-2 bg-[rgba(59,130,246,0.1)] rounded-[4px] sm:rounded-lg text-blue-400 text-[10px] sm:text-base leading-none shrink-0">📊</span>
                        <span className="text-[11px] sm:text-sm md:text-base leading-tight whitespace-nowrap truncate">Live Campus Status</span>
                    </h2>
                    <div className="flex items-center gap-1 sm:gap-2 shrink-0">
                        <button
                            onClick={() => {
                                resetManualSearch();
                                setIsManualModalOpen(true);
                            }}
                            className="bg-[rgba(59,130,246,0.1)] border border-[rgba(59,130,246,0.2)] text-[#60a5fa] px-1.5 sm:px-3 py-0.5 sm:py-1.5 rounded-[4px] sm:rounded-xl flex items-center gap-0.5 sm:gap-1.5 font-bold leading-none transition-all hover:bg-[rgba(59,130,246,0.2)] active:scale-95 whitespace-nowrap"
                            title="Manual ID Entry"
                        >
                            <span className="text-[7.5px] sm:text-[10px] uppercase tracking-tight sm:tracking-wider">Manual Entry</span>
                            <span className="text-[10px] sm:text-sm leading-none">⌨️</span>
                        </button>
                        {onClose && (
                            <button
                                onClick={onClose}
                                className="hidden md:flex bg-[rgba(59,130,246,0.1)] border border-[rgba(59,130,246,0.3)] text-[#60a5fa] px-4 py-1.5 rounded-xl items-center gap-2 font-black transition-all hover:bg-[rgba(59,130,246,0.2)] active:scale-95 shadow-[0_0_15px_rgba(59,130,246,0.15)] group"
                            >
                                <span className="text-sm transition-transform group-hover:-translate-x-1">🔙</span>
                                <span className="text-[10px] uppercase tracking-wider">Back Dashboard</span>
                            </button>
                        )}
                        <button
                            onClick={() => setShowAiSyncModal(true)}
                            className="bg-[rgba(16,185,129,0.15)] border border-[rgba(16,185,129,0.35)] text-[#34d399] hover:bg-[rgba(16,185,129,0.25)] px-1.5 sm:px-3 py-0.5 sm:py-1.5 rounded-[4px] sm:rounded-xl flex items-center gap-0.5 sm:gap-1.5 font-bold leading-none transition-all active:scale-95 shadow-sm cursor-pointer whitespace-nowrap"
                            title="Sync AI Models & Student Biometrics to this PC"
                        >
                            <span className="text-[10px] sm:text-sm leading-none">⚡</span>
                            <span className="text-[7.5px] sm:text-[10px] uppercase tracking-tight sm:tracking-wider font-extrabold">Sync AI & Data</span>
                        </button>
                        <button
                            onClick={handleLogout}
                            className="hidden sm:flex bg-[rgba(255,68,68,0.1)] border border-[rgba(255,68,68,0.2)] text-[#ff6b6b] px-3 py-1.5 rounded-xl items-center gap-1.5 font-bold transition-all hover:bg-[rgba(255,68,68,0.2)] active:scale-95"
                            title="Logout"
                        >
                            <span className="text-[10px] uppercase tracking-wider">Logout</span>
                            <span className="text-sm">🚪</span>
                        </button>
                        <button
                            onClick={toggleFullscreen}
                            className="bg-[rgba(255,255,255,0.05)] border border-[rgba(255,255,255,0.1)] text-white w-6 h-6 sm:w-9 sm:h-9 rounded-[4px] sm:rounded-xl flex items-center justify-center text-[10px] sm:text-base shrink-0 transition-all hover:bg-[rgba(255,255,255,0.1)] active:scale-95"
                        >
                            {isFullscreen ? "⊡" : "⊞"}
                        </button>
                    </div>
                </div>

                {liveData && (
                    <div className="mb-2">
                        {!isManualModalOpen ? (
                            <div className="grid grid-cols-2 lg:flex lg:flex-row gap-2 md:gap-3 animate-in fade-in slide-in-from-top-2 duration-300">
                                <div className="py-1.5 px-3 bg-[rgba(255,255,255,0.04)] rounded-2xl border border-[rgba(255,255,255,0.08)] text-center flex flex-col justify-center lg:flex-1">
                                    <div className="text-xl mb-0.5">👥</div>
                                    <div className="text-2xl font-extrabold text-white tabular-nums leading-tight">{liveData.summary.totalStudents}</div>
                                    <div className="text-[10px] text-[rgba(255,255,255,0.4)] uppercase tracking-widest">Total</div>
                                </div>
                                <div className="py-1.5 px-3 bg-[rgba(0,255,136,0.05)] rounded-2xl border border-[rgba(0,255,136,0.2)] text-center flex flex-col justify-center lg:flex-1">
                                    <div className="text-xl mb-0.5">🏠</div>
                                    <div className="text-2xl font-extrabold text-[#00ff88] tabular-nums leading-tight">{liveData.summary.studentsIn}</div>
                                    <div className="text-[10px] text-[rgba(255,255,255,0.4)] uppercase tracking-widest">In Campus</div>
                                </div>
                                <div className="py-1 px-2.5 bg-[rgba(255,107,107,0.06)] rounded-2xl border border-[rgba(255,107,107,0.25)] flex flex-col justify-between lg:flex-1 relative overflow-hidden">
                                    {/* Row 1: OUTSIDE */}
                                    <div className="flex items-center justify-between border-b border-[rgba(255,107,107,0.2)] pb-0.5">
                                        <span className="text-[10px] sm:text-[11px] font-black uppercase tracking-wider text-[#ff6b6b]">
                                            OUTSIDE
                                        </span>
                                        <span className="text-base sm:text-xl font-black text-[#ff6b6b] tabular-nums leading-none">
                                            {liveData.summary.studentsOut}
                                        </span>
                                    </div>

                                    {/* Row 2: GATE-PASS */}
                                    <div className="flex items-center justify-between border-b border-[rgba(255,107,107,0.12)] pb-0.5">
                                        <span className="text-[9px] sm:text-[10px] font-bold uppercase tracking-wider text-slate-200">
                                            GATE-PASS
                                        </span>
                                        <span className="text-sm sm:text-lg font-black text-white tabular-nums leading-none">
                                            {liveData.summary.gatePassCount || 0}
                                        </span>
                                    </div>

                                    {/* Row 3: HOME-LEAVE */}
                                    <div className="flex items-center justify-between border-b border-[rgba(255,107,107,0.12)] pb-0.5">
                                        <span className="text-[9px] sm:text-[10px] font-bold uppercase tracking-wider text-slate-200">
                                            HOME-LEAVE
                                        </span>
                                        <span className="text-sm sm:text-lg font-black text-white tabular-nums leading-none">
                                            {liveData.summary.leaveCount || 0}
                                        </span>
                                    </div>

                                    {/* Row 4: SHORT-LEAVE */}
                                    <div className="flex items-center justify-between">
                                        <span className="text-[9px] sm:text-[10px] font-black uppercase tracking-wider text-amber-300">
                                            SHORT-LEAVE
                                        </span>
                                        <span className="text-sm sm:text-lg font-black text-amber-300 tabular-nums leading-none">
                                            {liveData.summary.shortLeaveCount || 0}
                                        </span>
                                    </div>
                                </div>
                                <div
                                    onClick={() => router.push('/getpass/history')}
                                    className="py-1.5 px-3 bg-[rgba(59,130,246,0.05)] rounded-2xl border border-[rgba(59,130,246,0.2)] text-center cursor-pointer hover:bg-[rgba(59,130,246,0.1)] transition-all group active:scale-95 flex flex-col justify-center lg:flex-1"
                                >
                                    <div className="text-xl mb-0.5 group-hover:scale-110 transition-transform">📜</div>
                                    <div className="text-2xl font-extrabold text-[#3b82f6] tabular-nums group-hover:text-[#60a5fa] transition-colors flex items-center justify-center gap-1 leading-tight">
                                        GO
                                        <span className="text-sm font-black">→</span>
                                    </div>
                                    <div className="text-[10px] text-[rgba(255,255,255,0.4)] uppercase tracking-widest group-hover:text-[rgba(255,255,255,0.8)] transition-colors">History</div>
                                </div>
                            </div>
                        ) : (
                            <div className="bg-[rgba(59,130,246,0.05)] border border-[rgba(59,130,246,0.3)] rounded-2xl sm:rounded-[24px] p-3 sm:p-4 md:p-6 animate-in zoom-in-95 duration-300 relative shadow-[0_0_30px_rgba(59,130,246,0.1)]">
                                <div className="flex items-center justify-between mb-3 sm:mb-4">
                                    <div className="flex items-center gap-2">
                                        <span className="text-lg sm:text-xl">🔑</span>
                                        <div className="flex flex-col">
                                            <span className="text-xs sm:text-sm font-black text-white uppercase tracking-wider">
                                                {showProfileCard ? "Verify Profile" : "Manual Entry"}
                                            </span>
                                            <span className="text-[9px] sm:text-[10px] text-gray-400 font-medium tracking-tight whitespace-nowrap">
                                                {showProfileCard ? "Verify student details below" : "Enter Name, Registration or ERP ID"}
                                            </span>
                                        </div>
                                    </div>
                                    <button
                                        onClick={() => {
                                            resetManualSearch();
                                            setIsManualModalOpen(false);
                                        }}
                                        className="text-gray-500 hover:text-white transition-colors text-lg sm:text-xl p-1"
                                    >
                                        ✕
                                    </button>
                                </div>

                                {!showProfileCard ? (
                                    <form onSubmit={handleManualSearch} className="relative animate-in slide-in-from-bottom-2 duration-300">
                                        <div className="flex flex-row items-center gap-1.5 sm:gap-2">
                                            <input
                                                ref={manualInputRef}
                                                type="text"
                                                placeholder="Name, Reg or ERP ID..."
                                                value={manualSearchId}
                                                onChange={e => {
                                                    const val = e.target.value;
                                                    setManualSearchId(val);
                                                    setManualError("");
                                                    const trimmed = val.trim();
                                                    if (trimmed.length >= 2 && !isManualQueryInvalid(trimmed) && localRosterRef.current.length > 0) {
                                                        setLocalSuggestions(searchLocalStudents(localRosterRef.current, trimmed, 6).map(enrichStudentWithLiveStatus));
                                                    } else {
                                                        setLocalSuggestions([]);
                                                    }
                                                }}
                                                className="flex-1 min-w-0 bg-[#0a0f18] border border-white/10 rounded-xl sm:rounded-2xl px-3 sm:px-5 py-2 sm:py-3.5 text-xs sm:text-base font-bold text-white placeholder:text-white/20 focus:outline-none focus:border-blue-500 transition-all tracking-wide"
                                                disabled={isProcessingManual}
                                                autoComplete="off"
                                            />
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    resetManualSearch();
                                                    setIsManualModalOpen(false);
                                                }}
                                                className="px-2.5 sm:px-4 py-2 sm:py-3.5 bg-white/5 text-white text-[11px] sm:text-xs font-bold rounded-xl hover:bg-white/10 transition-all active:scale-95 shrink-0"
                                            >
                                                Cancel
                                            </button>
                                            <button
                                                type="submit"
                                                disabled={isProcessingManual || !manualSearchId.trim()}
                                                className="px-3 sm:px-5 py-2 sm:py-3.5 bg-blue-600 hover:bg-blue-700 text-white text-[11px] sm:text-xs font-black rounded-xl transition-all active:scale-95 disabled:opacity-50 whitespace-nowrap shrink-0"
                                            >
                                                {isProcessingManual ? "Searching..." : "FIND STUDENT"}
                                            </button>
                                        </div>

                                        {localSuggestions.length > 0 && (
                                            <div className="mt-2 flex flex-wrap items-center gap-1.5">
                                                <span className="text-[9px] sm:text-[10px] font-bold uppercase tracking-wider text-emerald-400/80 mr-0.5">
                                                    Instant ({localSuggestions.length}):
                                                </span>
                                                {localSuggestions.map((st: any) => (
                                                    <button
                                                        key={st._id || st.id || st.registrationId}
                                                        type="button"
                                                        onClick={() => openStudentProfileInstant(st, localSuggestions)}
                                                        className="px-2 py-1 rounded-lg text-[9.5px] sm:text-[11px] font-bold bg-white/5 hover:bg-blue-600/30 border border-white/10 hover:border-blue-400 text-gray-200 hover:text-white transition-all cursor-pointer flex items-center gap-1.5"
                                                    >
                                                        <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${st.studentStatus === "out" ? "bg-[#ff6b6b]" : "bg-[#00ff88]"}`} />
                                                        <span>{st.name}</span>
                                                        {st.registrationId ? <span className="text-blue-400 text-[9px]">{st.registrationId}</span> : null}
                                                    </button>
                                                ))}
                                            </div>
                                        )}

                                        {manualError && (
                                            <div className="mt-2 text-red-400 text-xs font-bold text-center animate-shake">
                                                ⚠️ {manualError}
                                            </div>
                                        )}

                                        {manualSuccess && (
                                            <div className="mt-2 text-green-400 text-xs font-bold text-center">
                                                ✅ {manualSuccess}
                                            </div>
                                        )}
                                    </form>
                                ) : (
                                    <div className="animate-in zoom-in-95 duration-200">
                                        <div className="flex flex-row items-center justify-between gap-2 sm:gap-4 bg-white/5 p-2 sm:p-3 md:p-4 rounded-xl sm:rounded-2xl border border-white/10 mb-2 sm:mb-4 shadow-inner">
                                            {/* Left: Student Image + Details */}
                                            <div className="flex items-center gap-2 sm:gap-3 md:gap-4 min-w-0 flex-1">
                                                <div className="w-10 h-10 sm:w-12 sm:h-12 md:w-16 md:h-16 rounded-lg sm:rounded-xl overflow-hidden bg-white/10 flex-shrink-0 border border-white/20">
                                                    {foundStudent.profilePicture ? (
                                                        <img src={foundStudent.profilePicture} alt="" className="w-full h-full object-cover" />
                                                    ) : (
                                                        <div className="w-full h-full flex items-center justify-center text-sm sm:text-lg md:text-2xl bg-blue-500/10 text-blue-400 font-bold">
                                                            {foundStudent.name?.charAt(0)}
                                                        </div>
                                                    )}
                                                </div>
                                                <div className="min-w-0">
                                                    <h4 className="ui-section-title font-black text-white m-0 truncate">{foundStudent.name}</h4>
                                                    <p className="text-[9.5px] sm:text-xs text-blue-400 font-bold m-0 mt-0.5 tracking-wider">{foundStudent.registrationId}</p>
                                                    <div className="flex items-center gap-1 sm:gap-1.5 mt-0.5 sm:mt-1">
                                                        <span className={`w-1.5 h-1.5 sm:w-2 sm:h-2 rounded-full ${foundStudent.studentStatus === 'out' ? 'bg-[#ff6b6b]' : 'bg-[#00ff88]'}`} />
                                                        <span className={`text-[8px] sm:text-[10px] font-black uppercase tracking-wider ${foundStudent.studentStatus === 'out' ? 'text-[#ff6b6b]' : 'text-[#00ff88]'}`}>
                                                            {foundStudent.studentStatus === 'out' ? 'Currently Outside' : 'Inside Campus'}
                                                        </span>
                                                    </div>
                                                </div>
                                            </div>

                                            {/* Right: Back & Check-In/Out Action Tabs */}
                                            {!manualSuccess && (
                                                <div className="flex items-center gap-1 sm:gap-2 shrink-0">
                                                    <button
                                                        onClick={resetManualSearch}
                                                        className="px-2.5 sm:px-3.5 py-1.5 sm:py-2.5 bg-white/5 text-white text-[9.5px] sm:text-xs font-bold rounded-lg sm:rounded-xl hover:bg-white/10 transition-all active:scale-95 shrink-0"
                                                        disabled={isProcessingManual}
                                                    >
                                                        Back
                                                    </button>
                                                    <button
                                                        onClick={handleFinalToggle}
                                                        disabled={isProcessingManual}
                                                        className={`px-2.5 sm:px-4 py-1.5 sm:py-2.5 ${foundStudent.studentStatus === 'out' ? 'bg-green-600 hover:bg-green-700' : 'bg-red-600 hover:bg-red-700'} text-white text-[9.5px] sm:text-xs font-black rounded-lg sm:rounded-xl transition-all active:scale-95 disabled:opacity-50 flex items-center justify-center gap-1 shrink-0 whitespace-nowrap shadow-md`}
                                                    >
                                                        {isProcessingManual ? (
                                                            <div className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                                                        ) : (
                                                            <>
                                                                <span>{foundStudent.studentStatus === 'out' ? 'MARK CHECK-IN' : 'MARK CHECK-OUT'}</span>
                                                                <span className="text-xs sm:text-sm">{foundStudent.studentStatus === 'out' ? '🏠' : '🚶'}</span>
                                                            </>
                                                        )}
                                                    </button>
                                                </div>
                                            )}
                                        </div>

                                        {manualMatches.length > 1 && !manualSuccess && (
                                            <div className="mb-2 sm:mb-3 flex flex-wrap items-center gap-1.5">
                                                <span className="text-[9px] sm:text-[10px] font-bold uppercase tracking-wider text-gray-400 mr-1">
                                                    Matches ({manualMatches.length}):
                                                </span>
                                                {manualMatches.map((m: any) => {
                                                    const mKey = m._id || m.id || m.registrationId;
                                                    const selectedKey = foundStudent?._id || foundStudent?.id || foundStudent?.registrationId;
                                                    const isSelected = mKey === selectedKey;
                                                    return (
                                                        <button
                                                            key={mKey}
                                                            type="button"
                                                            onClick={() => {
                                                                setFoundStudent(m);
                                                                setManualError("");
                                                            }}
                                                            className={`px-2 py-1 rounded-lg text-[9.5px] sm:text-[11px] font-bold border transition-all cursor-pointer ${
                                                                isSelected
                                                                    ? "bg-blue-600/30 border-blue-400 text-white"
                                                                    : "bg-white/5 border-white/10 text-gray-300 hover:bg-white/10"
                                                            }`}
                                                        >
                                                            {m.name} {m.registrationId ? `(${m.registrationId})` : ""}
                                                        </button>
                                                    );
                                                })}
                                            </div>
                                        )}

                                        {manualError && (
                                            <div className="mb-2 text-red-400 text-xs font-bold text-center">
                                                ⚠️ {manualError}
                                            </div>
                                        )}

                                        {manualSuccess && (
                                            <div className="mb-2 text-green-400 text-xs font-bold text-center">
                                                ✅ {manualSuccess}
                                            </div>
                                        )}
                                    </div>
                                )}
                            </div>
                        )}
                    </div>
                )}


                {/* Side-by-Side Lists Container */}
                <div className="flex-1 flex flex-col md:flex-row gap-2.5 md:gap-3 min-h-0 overflow-hidden">
                    {/* LEFT COLUMN: Currently Outside */}
                    <div className="flex-1 flex flex-col min-h-0">
                        <div className="mb-2">
                            <h3 className="text-sm font-semibold text-[rgba(255,255,255,0.9)] m-0 flex items-center gap-2">
                                🔴 Outside ({liveData?.summary?.studentsOut || 0})
                            </h3>
                        </div>

                        <div className="flex-1 overflow-y-auto border-0 md:border md:border-[rgba(255,255,255,0.05)] rounded-none md:rounded-xl p-0 md:p-1 bg-transparent md:bg-[#0a0a1a]/30 custom-scrollbar">
                            {liveData?.currentlyOut && liveData.currentlyOut.length > 0 ? (
                                <div className="flex flex-col gap-1.5">
                                    {liveData.currentlyOut.map((record, index) => {
                                        const targetId = record.studentId || (record as any).student_id || record._id || record.id;
                                        return (
                                            <div key={record._id || (record as any).id || `out-${record.studentId || index}`} style={{ contentVisibility: "auto", containIntrinsicSize: "52px" }} className="flex justify-between items-center py-2 px-2.5 sm:px-3 bg-[#161b2e] rounded-xl border border-[#ff6b6b15] transition-all hover:border-[#ff6b6b30] group w-full">
                                                <div className="flex items-center gap-2.5 min-w-0 flex-1">
                                                    <StudentGateAvatar
                                                        record={record}
                                                        onClick={() => handleStudentClick(targetId, record)}
                                                        fallbackGradient="from-[#ff6b6b] to-[#ee5253]"
                                                    />
                                                    <div className="min-w-0 flex-1">
                                                        <div className="flex items-center gap-1.5 min-w-0">
                                                            <h4
                                                                onClick={() => handleStudentClick(targetId, record)}
                                                                className="text-[12px] sm:text-[13px] font-bold text-white m-0 cursor-pointer hover:text-[#ff6b6b] transition-colors leading-tight truncate tracking-wide flex-1 min-w-0"
                                                            >
                                                                {record.studentName}
                                                            </h4>
                                                            {(() => {
                                                                const recTypeLower = String(record.type || '').toLowerCase();
                                                                const isShortLeave = recTypeLower.includes('short') || recTypeLower === 'sleave';
                                                                const isLeaveRecord = isShortLeave || recTypeLower.includes('leave') || recTypeLower === 'hleave';
                                                                const expReturn = record.expectedReturnDate || (record as any).toDateTime || (record as any).expectedReturnIstDate || (record as any).leaveTo;
                                                                const isOverdue = record.isOverdue !== undefined
                                                                    ? Boolean(record.isOverdue)
                                                                    : (isLeaveRecord && (
                                                                        expReturn ? new Date(expReturn).getTime() < Date.now() : (record.currentDurationMinutes || 0) > (6 * 24 * 60)
                                                                    ));

                                                                return (
                                                                    <div className="flex items-center gap-1 shrink-0">
                                                                        {isLeaveRecord && isOverdue && (
                                                                            <span className="relative flex h-2 w-2 mr-0.5 items-center justify-center" title="Overdue Student (Scheduled Return Passed)">
                                                                                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-80"></span>
                                                                                <span className="relative inline-flex rounded-full h-2 w-2 bg-red-500 shadow-[0_0_8px_#ef4444] animate-rapid-blink"></span>
                                                                            </span>
                                                                        )}
                                                                        <span className={`px-1.5 py-0.5 rounded-[4px] text-[7.5px] font-black uppercase tracking-tight sm:tracking-wider leading-none border transition-all flex items-center gap-0.5 sm:gap-1 shrink-0 ${
                                                                            isOverdue
                                                                                ? "bg-red-500/20 text-red-400 border-red-500/40"
                                                                                : isShortLeave
                                                                                    ? "bg-amber-500/25 text-amber-300 border-amber-400/40"
                                                                                    : isLeaveRecord
                                                                                        ? "bg-amber-500/20 text-amber-400 border-amber-500/30"
                                                                                        : "bg-blue-500/20 text-blue-400 border-blue-500/30"
                                                                            }`}>
                                                                            <span className="text-[10px] leading-none">{isShortLeave ? "⏱️" : isLeaveRecord ? "🏠" : "🎫"}</span>
                                                                            <span>{isShortLeave ? "SHORT-LEAVE" : isLeaveRecord ? "HOME-LEAVE" : "GATE-PASS"}</span>
                                                                        </span>
                                                                    </div>
                                                                );
                                                            })()}
                                                        </div>
                                                        <p 
                                                            className="text-[8px] text-slate-100 font-bold tracking-tight uppercase m-0 mt-0.5 truncate"
                                                            title={formatStudentSubtitle(record)}
                                                        >
                                                            {formatStudentSubtitle(record)}
                                                        </p>
                                                    </div>
                                                </div>
                                                <div className="flex flex-col items-end shrink-0 pl-2">
                                                    <span className="text-[12px] font-black text-[#ff6b6b] tabular-nums tracking-tighter">
                                                        {record.currentDurationText || formatDuration(record.currentDurationMinutes || 0)}
                                                    </span>
                                                    <span className="text-[8px] text-[rgba(255,255,255,0.25)] font-bold uppercase tracking-widest">
                                                        {formatISTTimeAMPM(record.checkOutISTTime, record.checkOutTime)}
                                                    </span>
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            ) : (
                                <div className="flex flex-col items-center justify-center h-full gap-2 py-6">
                                    <span className="text-3xl">✅</span>
                                    <p className="text-[11px] text-[rgba(255,255,255,0.3)] font-bold uppercase tracking-widest text-center px-4">All students are in campus</p>
                                </div>
                            )}
                        </div>
                    </div>

                    {/* RIGHT COLUMN: Recent Returns */}
                    <div className="flex-1 flex flex-col min-h-0">
                        <div className="mb-2">
                            <h3 className="text-sm font-semibold text-[rgba(255,255,255,0.9)] m-0 flex items-center gap-2">
                                🟢 Returns Today
                            </h3>
                        </div>

                        <div className="flex-1 overflow-y-auto border-0 md:border md:border-[rgba(255,255,255,0.05)] rounded-none md:rounded-xl p-0 md:p-1 bg-transparent md:bg-[#0a0a1a]/30 custom-scrollbar">
                            {liveData?.recentActivity && liveData.recentActivity.length > 0 ? (
                                <div className="flex flex-col gap-1.5">
                                    {liveData.recentActivity.map((record, index) => {
                                        const targetId = record.studentId || (record as any).student_id || record._id || record.id;
                                        return (
                                            <div key={record._id || (record as any).id || `recent-${record.studentId || index}`} style={{ contentVisibility: "auto", containIntrinsicSize: "52px" }} className="flex justify-between items-center py-2 px-2.5 sm:px-3 bg-[#161b2e] rounded-xl border border-[#00ff8815] transition-all hover:border-[#00ff8830] group w-full">
                                                <div className="flex items-center gap-2.5 min-w-0 flex-1">
                                                    <StudentGateAvatar
                                                        record={record}
                                                        onClick={() => handleStudentClick(targetId, record)}
                                                        fallbackGradient="from-[#00ff88] to-[#00cc6a]"
                                                    />
                                                    <div className="min-w-0 flex-1">
                                                        <h4
                                                            onClick={() => handleStudentClick(targetId, record)}
                                                            className="text-[12px] sm:text-[13px] font-bold text-white m-0 cursor-pointer hover:text-[#00ff88] transition-colors leading-tight truncate tracking-wide flex-1 min-w-0"
                                                        >
                                                            {record.studentName}
                                                        </h4>
                                                        <p 
                                                            className="text-[8px] text-slate-100 font-bold tracking-tight uppercase m-0 mt-0.5 truncate"
                                                            title={formatStudentSubtitle(record)}
                                                        >
                                                            {formatStudentSubtitle(record)}
                                                        </p>
                                                    </div>
                                                </div>
                                                <div className="flex flex-col items-end shrink-0 pl-2">
                                                    <span className="text-[12px] font-black text-[#00ff88] tabular-nums tracking-tighter">
                                                        {getCompletedOutingDuration(record)}
                                                    </span>
                                                    <span className="text-[8px] text-[rgba(255,255,255,0.25)] font-bold uppercase tracking-widest">
                                                        {formatISTTimeAMPM(record.checkInISTTime || record.checkOutISTTime, record.checkInTime || record.checkOutTime)}
                                                    </span>
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            ) : (
                                <div className="flex flex-col items-center justify-center h-full gap-2 py-6">
                                    <span className="text-3xl">📭</span>
                                    <p className="text-[11px] text-[rgba(255,255,255,0.3)] font-bold uppercase tracking-widest">No returns yet</p>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </div>

            {/* Student Profile Modal */}
            {isProfileModalOpen && (
                <div
                    className="fixed inset-0 z-[100] flex items-center justify-center p-0 sm:p-4 bg-black/90 backdrop-blur-xl animate-in fade-in transition-all cursor-pointer"
                    onClick={() => setIsProfileModalOpen(false)}
                >
                    <div
                        className="bg-white rounded-none sm:rounded-3xl w-full h-full sm:h-auto max-w-5xl max-h-none sm:max-h-[95vh] overflow-y-auto shadow-[0_0_100px_rgba(0,0,0,0.5)] flex flex-col relative animate-in zoom-in-95 cursor-default text-gray-900 no-scrollbar"
                        onClick={(e) => e.stopPropagation()}
                    >
                        {isLoadingProfile ? (
                            <div className="h-full sm:h-[400px] flex flex-col items-center justify-center gap-4 p-8">
                                <div className="w-12 h-12 border-4 border-gray-100 border-t-blue-600 rounded-full animate-spin" />
                                <p className="font-bold text-gray-400 uppercase tracking-widest text-[10px]">Searching Profile...</p>
                            </div>
                        ) : profileError ? (
                            <div className="h-full sm:h-[400px] flex flex-col items-center justify-center gap-4 p-8 text-center">
                                <span className="text-5xl">⚠️</span>
                                <p className="font-bold text-red-500 text-sm">Failed to Load Profile</p>
                                <p className="text-gray-400 text-xs max-w-xs">{profileError}</p>
                                <button
                                    onClick={() => selectedStudentId && fetchStudentProfile(selectedStudentId)}
                                    className="mt-2 px-5 py-2 bg-blue-600 text-white text-xs font-bold rounded-xl hover:bg-blue-700 transition-all"
                                >
                                    Try Again
                                </button>
                            </div>
                        ) : selectedStudent ? (
                            <div className="flex flex-col min-h-full sm:min-h-0">
                                {/* Header Banner */}
                                <div className="h-12 sm:h-14 bg-gradient-to-br from-blue-700 via-blue-800 to-indigo-950 shrink-0 relative">
                                    <div className="absolute inset-0 opacity-20 bg-[radial-gradient(circle_at_top_right,_var(--tw-gradient-stops))] from-white/20 via-transparent to-transparent" />
                                    <button
                                        onClick={() => setIsProfileModalOpen(false)}
                                        className="absolute top-2.5 sm:top-4 right-3 sm:right-4 w-8 h-8 sm:w-10 sm:h-10 rounded-xl bg-white/10 hover:bg-white/20 backdrop-blur-md flex items-center justify-center text-white transition-all z-[110] border border-white/10"
                                    >
                                        <span className="text-base sm:text-xl">✕</span>
                                    </button>
                                </div>

                                {/* Profile Section — Mobile: LEFT info | RIGHT photo */}
                                <div className="px-4 sm:px-10 pb-3 sm:pb-8 flex flex-row sm:flex-row items-start sm:items-end gap-4 sm:gap-10 relative">

                                    {/* LEFT: All text info */}
                                    <div className="flex-1 order-1 sm:order-2 pt-3 sm:pt-0 text-left">
                                        {/* Name + Status */}
                                        <div className="flex flex-col sm:flex-row items-start sm:items-baseline gap-1 sm:gap-4 mb-2 sm:mb-4">
                                            <h2 className="text-base sm:text-5xl font-black text-gray-900 tracking-tight leading-tight uppercase">{selectedStudent.name}</h2>
                                            <span className={`px-2.5 py-0.5 sm:px-4 sm:py-1 rounded-full text-[8px] sm:text-[10px] font-black uppercase tracking-widest shadow-sm ${selectedStudent.studentStatus === 'out' ? 'bg-red-500 text-white shadow-red-200' : 'bg-green-500 text-white shadow-green-200'}`}>
                                                {selectedStudent.studentStatus === 'out' ? 'Outside' : 'Inside Campus'}
                                            </span>
                                        </div>

                                        {/* Registration ID + Hostel & Room + Recent History in 1 Row (Mobile & Desktop) */}
                                        <div className="flex flex-wrap sm:flex-nowrap items-center gap-2 sm:gap-3 lg:gap-4 mt-1 sm:mt-2">
                                            <div className="flex flex-col items-start group shrink-0">
                                                <p className="text-[7.5px] sm:text-[9px] font-black text-gray-400 uppercase tracking-widest group-hover:text-blue-500 transition-colors">Registration ID</p>
                                                <p className="text-blue-600 font-extrabold text-[10px] sm:text-base md:text-lg lg:text-xl tracking-tight">{selectedStudent.registrationId || "N/A"}</p>
                                            </div>

                                            <div className="w-[1px] h-6 sm:h-8 bg-slate-200 shrink-0" />

                                            <div className="flex flex-col items-start group shrink-0">
                                                <p className="text-[7.5px] sm:text-[9px] font-black text-gray-400 uppercase tracking-widest group-hover:text-blue-500 transition-colors">Hostel & Room</p>
                                                <p className="text-gray-900 font-extrabold text-[10px] sm:text-base md:text-lg lg:text-xl tracking-tight">{formatHostelDisplay(selectedStudent.hostelName)} • {selectedStudent.roomNumber}</p>
                                            </div>

                                            <div className="w-[1px] h-6 sm:h-8 bg-slate-200 shrink-0" />

                                            {/* Recent History — Side-by-Side OUT and IN/EXPECTED Timestamps */}
                                            {(() => {
                                                const rawType = String((lastOuting as any)?.type || (lastOuting as any)?.requestType || selectedStudent?.outingType || selectedStudent?.requestType || '').toLowerCase();
                                                const isShortLeave = rawType.includes('short') || rawType === 'sleave';
                                                const isHomeLeave = !isShortLeave && (rawType.includes('leave') || rawType === 'hleave');
                                                const isAnyLeave = isShortLeave || isHomeLeave;
                                                
                                                // ⚡ Realtime Campus Status: Check if student is actively outside
                                                const isCurrentlyOut = selectedStudent?.studentStatus === 'out' || (liveData?.currentlyOut || []).some((item: any) => {
                                                    const sId = item.studentId || item.student_id || item._id || item.id;
                                                    return String(sId) === String(selectedStudent?._id || selectedStudent?.id);
                                                });
                                                const isReturned = !isCurrentlyOut;

                                                const fromDateVal = selectedStudent?.leaveFrom || (lastOuting as any)?.fromDateTime || lastOuting?.checkOutISTDate || lastOuting?.checkOutTime;
                                                const fromTimeVal = selectedStudent?.leaveFrom || (lastOuting as any)?.fromDateTime || lastOuting?.checkOutISTTime || lastOuting?.checkOutTime;

                                                let expectedReturnVal = selectedStudent?.leaveTo || (lastOuting as any)?.toDateTime || (lastOuting as any)?.expectedReturnDate || (lastOuting as any)?.expectedReturnIstDate;
                                                if (isAnyLeave && !expectedReturnVal && fromDateVal) {
                                                    try {
                                                        const fromDateObj = new Date(fromDateVal);
                                                        if (!isNaN(fromDateObj.getTime())) {
                                                            expectedReturnVal = new Date(fromDateObj.getTime() + (isShortLeave ? 4 * 60 * 60 * 1000 : 6 * 24 * 60 * 60 * 1000)).toISOString();
                                                        }
                                                    } catch (e) {}
                                                }
                                                const expectedReturnTimeVal = (lastOuting as any)?.expectedReturnIstTime || expectedReturnVal;

                                                const isOverdue = isCurrentlyOut && isAnyLeave && expectedReturnVal && new Date(expectedReturnVal).getTime() < Date.now();

                                                return (
                                                    <div className="flex flex-col items-start px-2 py-1 sm:px-2.5 sm:py-1.5 bg-slate-50/90 rounded-lg sm:rounded-xl border border-slate-200/80 shrink-0 shadow-sm">
                                                        <div className="flex items-center justify-between w-full gap-1.5 mb-0.5">
                                                            <p className="text-[6.5px] sm:text-[8px] font-black uppercase tracking-widest">
                                                                {isShortLeave ? (
                                                                    <span className="text-amber-600 font-black">⏱️ Short-Leave</span>
                                                                ) : isHomeLeave ? (
                                                                    <span className="text-gray-500 font-black">🏠 Home-Leave</span>
                                                                ) : (
                                                                    <span className="text-gray-500 font-black">Recent Outing</span>
                                                                )}
                                                            </p>
                                                            {isAnyLeave && isCurrentlyOut && (
                                                                <span className={`text-[6px] sm:text-[7.5px] font-black px-1.5 py-0.2 rounded uppercase tracking-wider ${
                                                                    isOverdue 
                                                                        ? "bg-red-100 text-red-700 border border-red-200 animate-pulse" 
                                                                        : isShortLeave
                                                                            ? "bg-amber-100 text-amber-800 border border-amber-300"
                                                                            : "bg-blue-100 text-blue-700 border border-blue-200"
                                                                }`}>
                                                                    {isOverdue ? "🚨 OVERDUE" : "ON LEAVE"}
                                                                </span>
                                                            )}
                                                        </div>

                                                        {lastOuting ? (
                                                            <div className="flex items-center gap-1 sm:gap-2">
                                                                {/* OUT / LEAVE FROM TIMESTAMP */}
                                                                <div className="flex flex-col px-1.5 py-0.5 sm:px-2 sm:py-1 bg-red-50/90 rounded-md sm:rounded-lg border border-red-100 min-w-[68px] sm:min-w-[80px]">
                                                                    <span className="text-[6.5px] sm:text-[7.5px] font-black text-red-500 uppercase tracking-tight">
                                                                        {isAnyLeave ? "LEAVE FROM 🚪" : "OUT 🚪"}
                                                                    </span>
                                                                    <span className="text-red-700 font-extrabold text-[8px] sm:text-[10px] md:text-[11px] leading-tight">
                                                                        {formatDateDDMMYYYY(fromDateVal)}
                                                                    </span>
                                                                    <span className="text-red-600 font-bold text-[7px] sm:text-[8.5px] md:text-[9px] tabular-nums">
                                                                        {formatISTTimeAMPM(lastOuting.checkOutISTTime, fromTimeVal)}
                                                                    </span>
                                                                </div>

                                                                {/* IN TIMESTAMP (IF RETURNED) */}
                                                                {isReturned ? (
                                                                    <div className="flex flex-col px-1.5 py-0.5 sm:px-2 sm:py-1 bg-green-50/90 rounded-md sm:rounded-lg border border-green-100 min-w-[68px] sm:min-w-[80px]">
                                                                        <span className="text-[6.5px] sm:text-[7.5px] font-black text-green-600 uppercase tracking-tight">
                                                                            {isShortLeave ? "RETURNED IN ⏱️" : isHomeLeave ? "RETURNED IN 🏠" : "IN 🏠"}
                                                                        </span>
                                                                        <span className="text-green-700 font-extrabold text-[8px] sm:text-[10px] md:text-[11px] leading-tight">
                                                                            {formatDateDDMMYYYY(lastOuting.checkInISTDate || lastOuting.checkInTime || lastOuting.checkOutISTDate || lastOuting.checkOutTime)}
                                                                        </span>
                                                                        <span className="text-green-600 font-bold text-[7px] sm:text-[8.5px] md:text-[9px] tabular-nums">
                                                                            {formatISTTimeAMPM(lastOuting.checkInISTTime || lastOuting.checkOutISTTime, lastOuting.checkInTime || lastOuting.checkOutTime)}
                                                                        </span>
                                                                    </div>
                                                                ) : isAnyLeave ? (
                                                                    /* EXPECTED COMING DATE (IF ON LEAVE) */
                                                                    <div className={`flex flex-col px-1.5 py-0.5 sm:px-2 sm:py-1 rounded-md sm:rounded-lg border min-w-[68px] sm:min-w-[80px] ${isOverdue ? "bg-red-50/90 border-red-200" : isShortLeave ? "bg-amber-50/90 border-amber-200" : "bg-blue-50/90 border-blue-200"}`}>
                                                                        <span className={`text-[6.5px] sm:text-[7.5px] font-black uppercase tracking-tight ${isOverdue ? "text-red-600" : isShortLeave ? "text-amber-700" : "text-blue-600"}`}>
                                                                            {isShortLeave ? "COMING ⏱️" : "COMING 🏠"}
                                                                        </span>
                                                                        <span className={`font-extrabold text-[8px] sm:text-[10px] md:text-[11px] leading-tight ${isOverdue ? "text-red-700" : isShortLeave ? "text-amber-900" : "text-blue-900"}`}>
                                                                            {expectedReturnVal ? formatDateDDMMYYYY(expectedReturnVal) : "Pending Return"}
                                                                        </span>
                                                                        <span className={`font-bold text-[7px] sm:text-[8.5px] md:text-[9px] tabular-nums ${isOverdue ? "text-red-600" : isShortLeave ? "text-amber-700" : "text-blue-600"}`}>
                                                                            {expectedReturnVal ? formatISTTimeAMPM((lastOuting as any).expectedReturnIstTime, expectedReturnTimeVal) : "On Leave"}
                                                                        </span>
                                                                    </div>
                                                                ) : (
                                                                    /* FALLBACK STATUS BOX (REGULAR GATE-PASS) */
                                                                    <div className="flex flex-col px-1.5 py-0.5 sm:px-2 sm:py-1 bg-amber-50 rounded-md sm:rounded-lg border border-amber-200 min-w-[68px] sm:min-w-[80px] justify-center">
                                                                        <span className="text-[6.5px] sm:text-[7.5px] font-black text-amber-600 uppercase tracking-tight">STATUS</span>
                                                                        <span className="text-amber-700 font-extrabold text-[8.5px] sm:text-[10.5px]">
                                                                            🔴 Outside
                                                                        </span>
                                                                    </div>
                                                                )}
                                                            </div>
                                                        ) : (
                                                            <p className="text-[8px] sm:text-xs text-gray-400 font-semibold italic">No gate pass history yet</p>
                                                        )}
                                                    </div>
                                                );
                                            })()}
                                        </div>

                                    </div>

                                    {/* RIGHT: Profile Picture */}
                                    <div className="order-2 sm:order-1 shrink-0 mt-3 sm:-mt-8 z-10">
                                        <div className="w-24 h-24 sm:w-48 sm:h-48 rounded-2xl sm:rounded-[2rem] ring-[3px] ring-blue-500 shadow-[0_10px_30px_rgba(0,0,0,0.15)] sm:shadow-[0_20px_50px_rgba(0,0,0,0.2)] overflow-hidden">
                                            <FastAvatar
                                                src={selectedStudent.profilePicture || selectedStudent.photo}
                                                name={selectedStudent.name}
                                                className="w-full h-full rounded-2xl sm:rounded-[2rem]"
                                                sizeClass="text-3xl sm:text-7xl"
                                            />
                                        </div>
                                    </div>
                                </div>

                                {/* Info Cards Grid — 2 cols on mobile */}
                                <div className="flex-1 px-4 sm:px-10 pb-6 sm:pb-8 grid grid-cols-2 lg:grid-cols-3 gap-2.5 sm:gap-x-12 sm:gap-y-8 bg-gray-50/50 pt-4 sm:pt-8 border-t border-gray-100">
                                    {(() => {
                                        const rawType = String((lastOuting as any)?.type || (lastOuting as any)?.requestType || selectedStudent?.outingType || selectedStudent?.requestType || '').toLowerCase();
                                        const isShortLeave = rawType.includes('short') || rawType === 'sleave';
                                        const isHomeLeave = !isShortLeave && (rawType.includes('leave') || rawType === 'hleave');
                                        const isAnyLeave = isShortLeave || isHomeLeave;
                                        
                                        // ⚡ Realtime Campus Status: Check if student is actively outside
                                        const isCurrentlyOut = selectedStudent?.studentStatus === 'out' || (liveData?.currentlyOut || []).some((item: any) => {
                                            const sId = item.studentId || item.student_id || item._id || item.id;
                                            return String(sId) === String(selectedStudent?._id || selectedStudent?.id);
                                        });

                                        const leaveReasonVal = selectedStudent?.leaveReason || (lastOuting as any)?.reason || (selectedStudent as any)?.dynamicFields?.leaveReason;
                                        const showLeaveReason = isAnyLeave && isCurrentlyOut && !!leaveReasonVal;

                                        return [
                                            { label: "College Name", value: selectedStudent.collegeName || "N/A", icon: "🎓" },
                                            { label: "ERP ID", value: selectedStudent.erpInformation || "N/A", icon: "🆔", valueClass: "text-blue-600" },
                                            { label: "Branch", value: selectedStudent.branch || "N/A", icon: "📚" },
                                            { label: "Year & Sem", value: `${selectedStudent.year || "N/A"} • ${selectedStudent.semester || "N/A"}`, icon: "📅" },
                                            { label: "Mobile", value: selectedStudent.phoneNumber || "N/A", icon: "📞" },
                                            { label: "Email", value: selectedStudent.email || "N/A", icon: <span className="text-[#FBBC05]">📧</span> },
                                            { label: "Father Name", value: selectedStudent.fatherName || "N/A", icon: "👨‍👦" },
                                            { label: "Father Mobile", value: selectedStudent.fatherNumber || "N/A", icon: "📱" },
                                            { label: "Mother Name", value: selectedStudent.motherName || "N/A", icon: "👩‍👦" },
                                            { label: "Mother Mobile", value: selectedStudent.motherNumber || "N/A", icon: "📱" },
                                            { label: "Permanent Address", value: `${selectedStudent.permanentAddress || "N/A"}${selectedStudent.homeState ? `, ${selectedStudent.homeState}` : ""}`, icon: "🏠", fullWidth: true },
                                            ...(showLeaveReason ? [{ label: isShortLeave ? "Short Leave Reason" : "Leave Reason", value: leaveReasonVal, icon: isShortLeave ? "⏱️" : "📝", fullWidth: true, valueClass: "text-amber-800 font-bold" }] : []),
                                        ];
                                    })().map((item: any, idx) => (
                                        <div key={idx} className={`flex gap-2 sm:gap-4 items-start bg-white p-2.5 sm:p-0 sm:bg-transparent rounded-xl sm:rounded-none border border-gray-100 sm:border-0 shadow-sm sm:shadow-none ${item.fullWidth ? 'col-span-2 lg:col-span-3' : ''}`}>
                                            <div className="w-7 h-7 sm:w-10 sm:h-10 rounded-lg sm:rounded-xl bg-gray-50 sm:bg-white shadow-sm flex items-center justify-center text-sm sm:text-lg shrink-0 border border-gray-100">{item.icon}</div>
                                            <div className="min-w-0 flex-1">
                                                <p className="text-[8px] sm:text-[9px] font-black text-gray-400 uppercase tracking-widest mb-0.5">{item.label}</p>
                                                <p className={`text-[10px] sm:text-sm font-black m-0 break-words ${item.fullWidth ? '' : 'line-clamp-2'} ${item.valueClass || 'text-gray-900'}`}>
                                                    {item.value !== "N/A" && (item.label.toLowerCase().includes("mobile") || item.label.toLowerCase().includes("phone")) ? (
                                                        <a href={`tel:${item.value}`} className="hover:text-blue-600 transition-colors">
                                                            {item.value}
                                                        </a>
                                                    ) : item.value !== "N/A" && item.label.toLowerCase().includes("email") ? (
                                                        <a href={`mailto:${item.value}`} className="hover:text-blue-600 transition-colors">
                                                            {item.value}
                                                        </a>
                                                    ) : (
                                                        item.value
                                                    )}
                                                </p>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        ) : (
                            <div className="h-[300px] flex flex-col items-center justify-center p-8 text-center">
                                <span className="text-4xl mb-4">🔍</span>
                                <h3 className="ui-page-title font-bold text-gray-800">Profile Not Found</h3>
                                <p className="text-gray-500 text-sm mt-1">Could not retrieve detailed information for this student ID.</p>
                                <button
                                    onClick={() => setIsProfileModalOpen(false)}
                                    className="mt-6 px-6 py-2 bg-gray-100 hover:bg-gray-200 rounded-xl font-bold text-xs"
                                >
                                    Close Window
                                </button>
                            </div>
                        )}
                    </div>
                </div>
            )}




            {/* ⚡ Campus Offline AI & Biometric Sync Modal */}
            <AiModelSyncModal 
                isOpen={showAiSyncModal} 
                onClose={() => setShowAiSyncModal(false)} 
            />

            <style jsx global>{`
                @keyframes continuousBlink {
                    0%, 100% {
                        opacity: 1;
                        transform: scale(1);
                    }
                    50% {
                        opacity: 0;
                        transform: scale(0.6);
                    }
                }
                .animate-rapid-blink {
                    animation: continuousBlink 0.6s ease-in-out infinite;
                }
                input[type="date"]::-webkit-calendar-picker-indicator {
                    filter: invert(1);
                    opacity: 0.5;
                    cursor: pointer;
                }
            `}</style>
        </div>
    );
}
