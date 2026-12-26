"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { detectWardenFaceFast, loadScannerFaceModels } from "@/lib/faceMatching";
import { initClientMiniFASNet } from "@/lib/clientMiniFASNet";
import {
  averageAndNormalize512,
  calculateArcFaceScore,
  cosineSimilarity512,
  extractArcFace512,
  initClientArcFace,
  isClientArcFaceReady,
  normalizeDescriptor512,
} from "@/lib/clientArcFace";
import { getClientTenantKey, loadBiometricGalleryWithSync } from "@/lib/localFaceGallery";
import { getActiveTenantSlug } from "@/lib/adminConstants";
import {
  fastEuclideanDistance,
  normalizeDescriptorVector,
  resetClientLivenessBuffer,
  speakReverifyLoudly,
  speakThankYouLoudly,
  unlockSpeechAudio,
  verifyLocalRealFace,
} from "@/lib/attendanceCameraPad";

interface LocalGalleryEntry {
  id: string;
  name: string;
  registrationId: string;
  erpId: string;
  hostelName: string;
  roomNumber: string;
  studentStatus: string;
  descriptor: Float32Array;
}

interface AttendanceCameraScannerProps {
  students: any[];
  presentStudentIds: string[];
  isWarden: boolean;
  authorizedHostels: string[];
  selectedHostelFilter?: string | null;
  getHostelCategory: (name: string) => string | null;
  userType?: string | null;
  onCameraAttendanceRecorded: (record: any, isNewToday: boolean) => void;
  onClose: () => void;
}

const MIN_MATCH_PERCENT = 88;
const MAX_ACCEPTED_DISTANCE_128 = 0.37; // Exact Euclidean floor matching ~88% (rejects even close relatives like d=0.374)
const BORDERLINE_MARGIN_DISTANCE = 0.25; // Enforce #1 vs #2 separation for all matches below ~93%
const MIN_BORDERLINE_GAP = 0.045;
const EMBED_128_SMOOTH_FRAMES = 3; // Average recent live 128-D vectors to cancel dim-webcam grain & noise

/**
 * Averages up to 3 steady live 128-D vectors to stabilize dim-room webcam variance.
 * Real faces converge down to d ~ 0.26-0.34 (90%-95%) while strangers stay high.
 */
function averageDescriptor128(vectors: Float32Array[]): Float32Array | null {
  if (!vectors.length) return null;
  const out = new Float32Array(128);
  let count = 0;
  for (let v = 0; v < vectors.length; v++) {
    const vec = vectors[v];
    if (!vec || vec.length !== 128) continue;
    for (let i = 0; i < 128; i++) out[i] += vec[i];
    count++;
  }
  if (count === 0) return null;
  const inv = 1 / count;
  for (let i = 0; i < 128; i++) out[i] *= inv;
  return out;
}

/**
 * Calibrated 128-D Warden Camera score curve (grounded in real campus DB distances):
 * - Genuine self: d <= 0.35 -> 90%-100%, 0.35..0.37 -> 88%-90% (PASS)
 * - Unregistered / close look-alike: 0.37..0.45 -> 60%-87% (REJECTED)
 * - Unrelated strangers (d >= 0.45, typical DB #1 unrelated ~ 0.49+): <= 60% (REJECTED)
 */
function calculateWardenScore128(distance: number): number {
  let score: number;
  if (distance <= 0.25) {
    score = 100 - (distance / 0.25) * 4; // 0.00 -> 100%, 0.25 -> 96%
  } else if (distance <= 0.35) {
    score = 95 - ((distance - 0.25) / 0.10) * 5; // 0.25 -> 95%, 0.35 -> 90%
  } else if (distance <= MAX_ACCEPTED_DISTANCE_128) {
    score = 90 - ((distance - 0.35) / (MAX_ACCEPTED_DISTANCE_128 - 0.35)) * 2; // 0.35 -> 90%, 0.37 -> 88%
  } else if (distance <= 0.45) {
    score = 87 - ((distance - MAX_ACCEPTED_DISTANCE_128) / (0.45 - MAX_ACCEPTED_DISTANCE_128)) * 27; // 0.37 -> 87%, 0.45 -> 60%
  } else if (distance <= 0.58) {
    score = 60 - ((distance - 0.45) / 0.13) * 35; // 0.45 -> 60%, 0.49 -> 49%, 0.58 -> 25%
  } else {
    score = Math.max(0, 25 - ((distance - 0.58) / 0.20) * 25); // drops cleanly to 0%
  }
  return Math.round(Math.max(0, Math.min(100, score)));
}
const ARCFACE_MIN_COSINE = 0.42; // >= 90% calibrated ArcFace w600k_mbf match
const ARCFACE_MARGIN_GAP = 0.08; // Required #1 - #2 cosine gap to prevent look-alike mismatch at 2,000+ scale
const ARCFACE_HIGH_CONF_COSINE = 0.58; // Unambiguous match threshold
const ARCFACE_SMOOTH_FRAMES = 3;
const TRACK_INTERVAL_MS = 80;
const MATCH_INTERVAL_MS = 240;
const REPEAT_COOLDOWN_MS = 2000;
const WARDEN_LIVENESS_SESSION = "warden-camera";

interface BoxRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

interface TightRatio {
  rx: number;
  ry: number;
  rw: number;
  rh: number;
}

const DEFAULT_TIGHT_RATIO: TightRatio = {
  rx: 0.16,
  ry: 0.10,
  rw: 0.68,
  rh: 0.76,
};

function computeTightFaceRect(
  rawBox: BoxRect,
  landmarks?: any,
  cachedRatio?: TightRatio | null
): { rect: BoxRect; ratio: TightRatio } {
  const positions: Array<{ x: number; y: number }> | undefined = landmarks?.positions;
  if (Array.isArray(positions) && positions.length >= 27 && rawBox.width > 0 && rawBox.height > 0) {
    // 68-point landmarks: jaw contour 0..16 (chin = 8), eyebrows 17..26
    let minX = Infinity;
    let maxX = -Infinity;
    for (let i = 0; i <= 16; i++) {
      const pt = positions[i];
      if (!pt) continue;
      if (pt.x < minX) minX = pt.x;
      if (pt.x > maxX) maxX = pt.x;
    }
    let minBrowY = Infinity;
    for (let i = 17; i <= 26; i++) {
      const pt = positions[i];
      if (pt && pt.y < minBrowY) minBrowY = pt.y;
    }
    const chinY = positions[8]?.y ?? rawBox.y + rawBox.height * 0.88;

    if (Number.isFinite(minX) && Number.isFinite(maxX) && Number.isFinite(minBrowY) && maxX > minX && chinY > minBrowY) {
      const faceW = maxX - minX;
      const lowerFaceH = chinY - minBrowY;
      const x = minX - faceW * 0.02;
      const width = faceW * 1.04;
      const y = minBrowY - lowerFaceH * 0.28;
      const height = chinY + lowerFaceH * 0.04 - y;

      const ratio: TightRatio = {
        rx: (x - rawBox.x) / rawBox.width,
        ry: (y - rawBox.y) / rawBox.height,
        rw: width / rawBox.width,
        rh: height / rawBox.height,
      };
      return { rect: { x, y, width, height }, ratio };
    }
  }

  const r = cachedRatio || DEFAULT_TIGHT_RATIO;
  return {
    rect: {
      x: rawBox.x + rawBox.width * r.rx,
      y: rawBox.y + rawBox.height * r.ry,
      width: rawBox.width * r.rw,
      height: rawBox.height * r.rh,
    },
    ratio: r,
  };
}

export default function AttendanceCameraScanner({
  students = [],
  presentStudentIds = [],
  isWarden,
  authorizedHostels = [],
  selectedHostelFilter,
  getHostelCategory,
  userType,
  onCameraAttendanceRecorded,
  onClose,
}: AttendanceCameraScannerProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const overlayCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const loopTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isMountedRef = useRef(true);
  const isProcessingFrameRef = useRef(false);

  const [facingMode, setFacingMode] = useState<"user" | "environment">("user");
  const [cameraRetryKey, setCameraRetryKey] = useState(0);
  const [modelsReady, setModelsReady] = useState(false);
  const [arcFaceReady, setArcFaceReady] = useState(false);
  const [cameraReady, setCameraReady] = useState(false);
  const [cameraError, setCameraError] = useState<string>("");
  const [statusTone, setStatusTone] = useState<"idle" | "scanning" | "matched" | "already" | "spoof">("idle");
  const [statusMessage, setStatusMessage] = useState<string>("Initializing camera & face models...");
  const [galleryStudents, setGalleryStudents] = useState<any[]>([]);
  const [lastMatchedBadge, setLastMatchedBadge] = useState<{ name: string; room: string; pct: number } | null>(null);

  const markedTodayIdsRef = useRef<Set<string>>(new Set());
  const cooldownMapRef = useRef<Map<string, number>>(new Map());
  const consecutiveMatchRef = useRef<{ studentId: string; count: number; lastCenter: { x: number; y: number } } | null>(null);
  const arcEmbedBufferRef = useRef<Array<{ vec: Float32Array; ts: number }>>([]);
  const embed128BufferRef = useRef<Array<{ vec: Float32Array; ts: number }>>([]);
  const targetBoxRef = useRef<BoxRect | null>(null);
  const smoothBoxRef = useRef<BoxRect | null>(null);
  const boxColorRef = useRef<string>("#2563eb");
  const tightRatioRef = useRef<TightRatio>(DEFAULT_TIGHT_RATIO);
  const lastFullMatchAtRef = useRef<number>(0);

  const isDesktopDevice = useMemo(
    () =>
      typeof navigator !== "undefined" &&
      !/Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent),
    []
  );

  // Sync presentStudentIds into fast ref (also clears removed IDs if unmarked)
  useEffect(() => {
    markedTodayIdsRef.current = new Set(
      presentStudentIds.map((id) => String(id)).filter(Boolean)
    );
  }, [presentStudentIds]);

  // 1. Load local biometric gallery from IndexedDB + background sync (scoped to active tenant)
  useEffect(() => {
    isMountedRef.current = true;
    const tenantKey = getActiveTenantSlug() || getClientTenantKey();
    loadBiometricGalleryWithSync((loaded) => {
      if (isMountedRef.current && Array.isArray(loaded)) {
        setGalleryStudents(loaded);
      }
    }, tenantKey);

    return () => {
      isMountedRef.current = false;
    };
  }, []);

  // 2. Build local Float32Array descriptor indexes in memory (512-D ArcFace primary + 128-D seamless fallback)
  const galleryIndexes = useMemo(() => {
    const mergedMap = new Map<string, any>();

    for (const st of galleryStudents) {
      const id = String(st?.id || st?._id || "").trim();
      if (id) mergedMap.set(id, st);
    }
    for (const st of students) {
      const id = String(st?.id || st?._id || "").trim();
      if (!id) continue;
      const existing = mergedMap.get(id);
      mergedMap.set(id, {
        ...(existing || {}),
        ...st,
        faceDescriptor: st?.faceDescriptor || existing?.faceDescriptor,
        faceDescriptor512: st?.faceDescriptor512 || existing?.faceDescriptor512,
      });
    }

    const activeHostelFilter = (selectedHostelFilter || "").trim().toLowerCase();
    const index128: LocalGalleryEntry[] = [];
    const index512: LocalGalleryEntry[] = [];
    const only128: LocalGalleryEntry[] = [];
    const totalIds = new Set<string>();

    mergedMap.forEach((st, id) => {
      if (String(st?.studentStatus || "in").toLowerCase() !== "in") return;

      const rawHostel = st?.hostelName || "";
      const categoryHostel = (getHostelCategory(rawHostel) || rawHostel).trim().toLowerCase();

      if (isWarden && authorizedHostels.length > 0) {
        const isAllowed = authorizedHostels.some((h) => h && categoryHostel === h.trim().toLowerCase());
        if (!isAllowed) return;
      }

      if (activeHostelFilter && activeHostelFilter !== "all" && categoryHostel !== activeHostelFilter) {
        return;
      }

      const base = {
        id,
        name: String(st?.name || "Student").trim(),
        registrationId: String(st?.registrationId || "").trim(),
        erpId: String(st?.erpInformation || st?.erpId || "").trim(),
        hostelName: String(rawHostel || "Hostel").trim(),
        roomNumber: String(st?.roomNumber || "N/A").trim(),
        studentStatus: String(st?.studentStatus || "in"),
      };

      const vec512 = normalizeDescriptor512(st?.faceDescriptor512);
      const vec128 = normalizeDescriptorVector(st?.faceDescriptor);

      if (vec512) {
        index512.push({ ...base, descriptor: vec512 });
        totalIds.add(id);
      }
      if (vec128) {
        const entry128 = { ...base, descriptor: vec128 };
        index128.push(entry128);
        if (!vec512) only128.push(entry128);
        totalIds.add(id);
      }
    });

    return {
      index128,
      index512,
      only128,
      totalCount: totalIds.size,
      allHave512: index512.length > 0 && only128.length === 0,
    };
  }, [galleryStudents, students, isWarden, authorizedHostels, selectedHostelFilter, getHostelCategory]);

  const indexRef = useRef<LocalGalleryEntry[]>(galleryIndexes.index128);
  indexRef.current = galleryIndexes.index128;
  const arcIndexRef = useRef<LocalGalleryEntry[]>(galleryIndexes.index512);
  arcIndexRef.current = galleryIndexes.index512;
  const only128Ref = useRef<LocalGalleryEntry[]>(galleryIndexes.only128);
  only128Ref.current = galleryIndexes.only128;
  const allHave512Ref = useRef<boolean>(galleryIndexes.allHave512);
  allHave512Ref.current = galleryIndexes.allHave512;
  const arcFaceReadyRef = useRef<boolean>(arcFaceReady);
  arcFaceReadyRef.current = arcFaceReady;

  // 2b. Lazily warm ArcFace MobileFaceNet (w600k_mbf.onnx, 12.99 MB) ONLY AFTER camera preview is live
  //     AND at least one student has a 512-D embedding (0 bytes downloaded if not needed).
  useEffect(() => {
    if (!cameraReady || !modelsReady || galleryIndexes.index512.length === 0) return;
    if (isClientArcFaceReady()) {
      setArcFaceReady(true);
      return;
    }
    let alive = true;
    const timer = setTimeout(() => {
      initClientArcFace()
        .then((ok) => {
          if (alive && ok) setArcFaceReady(true);
        })
        .catch(() => {});
    }, 150);
    return () => {
      alive = false;
      clearTimeout(timer);
    };
  }, [cameraReady, modelsReady, galleryIndexes.index512.length]);

  // 3. Load lightweight face-api models + warm dual-scale MiniFASNet WASM ONLY AFTER first live camera frame renders
  //    so getUserMedia() and video painting get 100% of the main thread (eliminates cold-open lag & black screen).
  useEffect(() => {
    if (!cameraReady || modelsReady) return;
    let active = true;
    unlockSpeechAudio();

    const timer = setTimeout(() => {
      if (!active) return;

      // Load TinyFace + full 68-point landmarks + 128D recognition only (skips 5.36 MB SSD MobileNet download).
      loadScannerFaceModels(isDesktopDevice, { skipSsdPreload: true })
        .then((faceOk) => {
          if (!active) return;
          if (faceOk) {
            setModelsReady(true);
          } else {
            setCameraError("Could not load local face detection models. Please refresh and try again.");
          }
        })
        .catch(() => {
          if (active) setCameraError("Failed to initialize local face models.");
        });

      // Warm up MiniFASNetV2 (@2.7x) + MiniFASNetV1SE (@4.0x) WASM slightly after face models begin
      // so the first few live video frames stay silky smooth; falls back to /api/biometrics/verify-live if blocked.
      setTimeout(() => {
        if (!active) return;
        initClientMiniFASNet({ dualScale: true }).catch(() => false);
      }, 120);
    }, 60);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [cameraReady, modelsReady, isDesktopDevice]);

  // Keep status banner synced until both camera stream and local models are ready
  useEffect(() => {
    if (cameraError) return;
    if (!modelsReady && !cameraReady) {
      setStatusTone("idle");
      setStatusMessage("Initializing camera & face models...");
    } else if (!cameraReady) {
      setStatusTone("idle");
      setStatusMessage("Initializing camera...");
    } else if (!modelsReady) {
      setStatusTone("idle");
      setStatusMessage("Initializing local face & liveness models...");
    } else {
      setStatusTone("scanning");
      setStatusMessage("Ready — ask student to stand in front of camera");
    }
  }, [modelsReady, cameraReady, cameraError]);

  // 4. Start & switch local device camera stream
  const stopCameraStream = useCallback(() => {
    if (loopTimerRef.current) {
      clearTimeout(loopTimerRef.current);
      loopTimerRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => {
        try {
          t.stop();
        } catch {}
      });
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    let rvfcId: number | null = null;
    let fallbackTimer: ReturnType<typeof setTimeout> | null = null;

    const markReadyOnce = () => {
      if (cancelled) return;
      if (fallbackTimer) {
        clearTimeout(fallbackTimer);
        fallbackTimer = null;
      }
      setCameraReady(true);
    };

    const waitForFirstRealFrame = (videoEl: HTMLVideoElement) => {
      const anyVideo = videoEl as HTMLVideoElement & {
        requestVideoFrameCallback?: (cb: () => void) => number;
        cancelVideoFrameCallback?: (id: number) => void;
      };

      const checkReady = () => {
        if (cancelled) return;
        if (videoEl.videoWidth > 0 && videoEl.readyState >= 2) {
          markReadyOnce();
          return;
        }
        fallbackTimer = setTimeout(checkReady, 40);
      };

      if (typeof anyVideo.requestVideoFrameCallback === "function") {
        rvfcId = anyVideo.requestVideoFrameCallback(() => {
          if (videoEl.videoWidth > 0) {
            markReadyOnce();
          } else {
            checkReady();
          }
        });
        // Safety cap in case a quirky WebView never invokes rVFC
        fallbackTimer = setTimeout(checkReady, 600);
      } else {
        checkReady();
      }
    };

    const startCamera = async () => {
      setCameraReady(false);
      stopCameraStream();
      setCameraError("");

      if (typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia) {
        setCameraError("Camera access is not supported on this browser or requires HTTPS.");
        return;
      }

      try {
        let stream: MediaStream;
        try {
          stream = await navigator.mediaDevices.getUserMedia({
            video: {
              facingMode,
              width: { ideal: 640 },
              height: { ideal: 480 },
            },
            audio: false,
          });
        } catch (constraintErr: any) {
          // External USB webcams on desktops can reject facingMode/resolution constraints
          if (
            constraintErr?.name === "NotAllowedError" ||
            constraintErr?.name === "PermissionDeniedError" ||
            constraintErr?.name === "NotReadableError"
          ) {
            throw constraintErr;
          }
          stream = await navigator.mediaDevices.getUserMedia({
            video: true,
            audio: false,
          });
        }

        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }

        streamRef.current = stream;
        const videoEl = videoRef.current;
        if (videoEl) {
          videoEl.srcObject = stream;
          videoEl.muted = true;
          videoEl.setAttribute("playsinline", "true");
          await videoEl.play().catch(() => {});
          if (!cancelled) {
            waitForFirstRealFrame(videoEl);
          }
        }
      } catch (err: any) {
        if (!cancelled) {
          const name = err?.name || "";
          if (name === "NotAllowedError" || name === "PermissionDeniedError") {
            setCameraError("Camera permission denied. Please allow camera access in browser/app settings and tap Retry.");
          } else if (name === "NotReadableError" || name === "TrackStartError") {
            setCameraError("Camera is currently in use by another app. Close the other app and tap Retry.");
          } else if (name === "NotFoundError" || name === "DevicesNotFoundError") {
            setCameraError("No camera found on this device. Please connect a webcam or switch device.");
          } else {
            setCameraError(err?.message || "Could not start camera. Please check permissions and tap Retry.");
          }
        }
      }
    };

    startCamera();

    return () => {
      cancelled = true;
      if (fallbackTimer) clearTimeout(fallbackTimer);
      const anyVideo = videoRef.current as (HTMLVideoElement & { cancelVideoFrameCallback?: (id: number) => void }) | null;
      if (rvfcId !== null && anyVideo && typeof anyVideo.cancelVideoFrameCallback === "function") {
        try {
          anyVideo.cancelVideoFrameCallback(rvfcId);
        } catch {}
      }
      stopCameraStream();
    };
  }, [facingMode, cameraRetryKey, stopCameraStream]);

  // Smooth 60fps real-time face box renderer aligned to object-cover video coordinates
  useEffect(() => {
    let rafId = 0;

    const renderFrame = () => {
      const canvas = overlayCanvasRef.current;
      const video = videoRef.current;
      if (canvas && video) {
        const cw = canvas.clientWidth || 0;
        const ch = canvas.clientHeight || 0;
        const vw = video.videoWidth || 0;
        const vh = video.videoHeight || 0;

        if (cw > 0 && ch > 0) {
          if (canvas.width !== cw || canvas.height !== ch) {
            canvas.width = cw;
            canvas.height = ch;
          }
          const ctx = canvas.getContext("2d");
          if (ctx) {
            ctx.clearRect(0, 0, cw, ch);
            const target = targetBoxRef.current;
            if (!target) {
              smoothBoxRef.current = null;
            } else if (vw > 0 && vh > 0) {
              const prev = smoothBoxRef.current;
              const alpha = 0.45;
              const lerped: BoxRect = prev
                ? {
                    x: prev.x + (target.x - prev.x) * alpha,
                    y: prev.y + (target.y - prev.y) * alpha,
                    width: prev.width + (target.width - prev.width) * alpha,
                    height: prev.height + (target.height - prev.height) * alpha,
                  }
                : { ...target };
              smoothBoxRef.current = lerped;

              // Map video-space box cleanly to object-cover canvas-space
              const scale = Math.max(cw / vw, ch / vh);
              const offsetX = (cw - vw * scale) / 2;
              const offsetY = (ch - vh * scale) / 2;

              const dx = lerped.x * scale + offsetX;
              const dy = lerped.y * scale + offsetY;
              const dw = lerped.width * scale;
              const dh = lerped.height * scale;

              ctx.strokeStyle = boxColorRef.current;
              ctx.lineWidth = 1.5;
              const r = Math.min(12, dw * 0.12, dh * 0.12);
              ctx.beginPath();
              ctx.moveTo(dx + r, dy);
              ctx.lineTo(dx + dw - r, dy);
              ctx.quadraticCurveTo(dx + dw, dy, dx + dw, dy + r);
              ctx.lineTo(dx + dw, dy + dh - r);
              ctx.quadraticCurveTo(dx + dw, dy + dh, dx + dw - r, dy + dh);
              ctx.lineTo(dx + r, dy + dh);
              ctx.quadraticCurveTo(dx, dy + dh, dx, dy + dh - r);
              ctx.lineTo(dx, dy + r);
              ctx.quadraticCurveTo(dx, dy, dx + r, dy);
              ctx.closePath();
              ctx.stroke();
            }
          }
        }
      }
      rafId = window.requestAnimationFrame(renderFrame);
    };

    rafId = window.requestAnimationFrame(renderFrame);
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, []);

  const updateLiveFaceOverlay = useCallback((box: BoxRect | null, color: string) => {
    targetBoxRef.current = box;
    boxColorRef.current = color;
  }, []);

  // Persist match to server asynchronously while Entry Logs UI updates at 0ms
  const persistMatchedAttendance = useCallback(
    async (entry: LocalGalleryEntry, matchPct: number, bestDistance: number) => {
      const now = new Date();
      const istTime = now.toLocaleTimeString("en-IN", { timeZone: "Asia/Kolkata", hour12: false });
      const istDate = now
        .toLocaleDateString("en-IN", { timeZone: "Asia/Kolkata", day: "2-digit", month: "2-digit", year: "numeric" })
        .split("/")
        .join("-");
      const todayIso = now
        .toLocaleDateString("en-IN", { timeZone: "Asia/Kolkata", year: "numeric", month: "2-digit", day: "2-digit" })
        .split("/")
        .reverse()
        .join("-");

      const tempId =
        typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
          ? crypto.randomUUID()
          : `cam-${entry.id}-${Date.now()}`;
      const markedByLabel = userType === "warden" ? "Warden Camera" : "Admin Camera";

      const optimisticRecord = {
        _id: tempId,
        id: tempId,
        studentId: entry.id,
        name: entry.name,
        erpId: entry.erpId,
        erpInformation: entry.erpId,
        hostelName: entry.hostelName,
        roomNumber: entry.roomNumber,
        date: todayIso,
        istDate,
        istTime,
        timestamp: now.toISOString(),
        status: "present",
        location: { lat: 0, lng: 0, accuracy: 0 },
        faceMatchPercentage: matchPct,
        faceScore: Number(bestDistance.toFixed(4)),
        faceMatchStatus: "verified",
        verificationMethod: "warden-camera",
        verifiedBy: "warden-camera",
        deviceId: "warden-camera",
        markedBy: markedByLabel,
        needsReview: false,
      };

      onCameraAttendanceRecorded(optimisticRecord, true);

      try {
        const tenantSlug = getActiveTenantSlug();
        const res = await fetch(`/api/admin/attendance?tenant=${encodeURIComponent(tenantSlug)}`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify({
            action: "cameraMatch",
            id: tempId,
            studentId: entry.id,
            faceMatchPercentage: matchPct,
            faceScore: bestDistance,
            markedBy: markedByLabel,
          }),
        });
        const data = await res.json().catch(() => null);
        if (!res.ok || !data?.success) {
          throw new Error(data?.error || `Failed to save attendance (${res.status})`);
        }
        if (data.record) {
          onCameraAttendanceRecorded({ ...data.record, _replaceTempId: tempId }, false);
        }
      } catch (err: any) {
        console.error("Camera attendance server save failed:", err);
        markedTodayIdsRef.current.delete(entry.id);
        cooldownMapRef.current.delete(entry.id);
        onCameraAttendanceRecorded({ _revertTempId: tempId, studentId: entry.id }, false);
        setStatusTone("spoof");
        setStatusMessage(err?.message || "Could not save attendance to server. Please retry.");
      }
    },
    [onCameraAttendanceRecorded, userType]
  );

  // 5. Real-time local box tracking + real-face PAD + 1:N Euclidean matching loop
  useEffect(() => {
    if (!modelsReady || cameraError) return;
    let active = true;

    const runStep = async () => {
      if (!active) return;

      const video = videoRef.current;
      if (
        !video ||
        video.readyState < 2 ||
        video.videoWidth === 0 ||
        video.videoHeight === 0 ||
        isProcessingFrameRef.current
      ) {
        loopTimerRef.current = setTimeout(runStep, TRACK_INTERVAL_MS);
        return;
      }

      isProcessingFrameRef.current = true;
      try {
        const now = Date.now();
        const shouldRunFullMatch =
          now - lastFullMatchAtRef.current >= MATCH_INTERVAL_MS || !targetBoxRef.current;

        // Only compute legacy 128-D descriptor when ArcFace 512-D isn't active or some students aren't backfilled yet
        const use512Active = arcFaceReadyRef.current && arcIndexRef.current.length > 0;
        const need128Descriptor = shouldRunFullMatch && (!use512Active || !allHave512Ref.current);

        // Single lightweight pass (eliminates desktop 6-pass SSD cascade & lag on both Android & desktop)
        const result = await detectWardenFaceFast(video, need128Descriptor);
        if (!active) return;

        if (!result || !result.detection?.box) {
          consecutiveMatchRef.current = null;
          arcEmbedBufferRef.current = [];
          embed128BufferRef.current = [];
          resetClientLivenessBuffer(WARDEN_LIVENESS_SESSION);
          updateLiveFaceOverlay(null, "#2563eb");
          setStatusTone("scanning");
          setStatusMessage(
            indexRef.current.length === 0 && arcIndexRef.current.length === 0
              ? "No enrolled student faces loaded for this campus"
              : "Looking for a face in front of camera..."
          );
          return;
        }

        const rawBox = result.detection.box;
        const { rect: tightBox, ratio } = computeTightFaceRect(
          rawBox,
          result.landmarks,
          tightRatioRef.current
        );
        if (result.landmarks) {
          tightRatioRef.current = ratio;
        }

        if (result.multipleFacesDetected) {
          consecutiveMatchRef.current = null;
          arcEmbedBufferRef.current = [];
          embed128BufferRef.current = [];
          resetClientLivenessBuffer(WARDEN_LIVENESS_SESSION);
          updateLiveFaceOverlay(tightBox, "#ef4444");
          setStatusTone("spoof");
          setStatusMessage("Multiple faces detected — please scan one student at a time");
          return;
        }

        const vw = video.videoWidth;
        const vh = video.videoHeight;

        // Ignore tiny distant faces
        if (rawBox.width / vw < 0.12 || rawBox.height / vh < 0.12) {
          consecutiveMatchRef.current = null;
          updateLiveFaceOverlay(tightBox, "#2563eb");
          setStatusTone("scanning");
          setStatusMessage("Please move closer to the camera");
          return;
        }

        // Fast tracking tick only updates the tight live moving face frame
        if (!shouldRunFullMatch) {
          updateLiveFaceOverlay(tightBox, boxColorRef.current);
          return;
        }

        lastFullMatchAtRef.current = now;

        // Anti-spoof: 68-pt anatomy + bezel + glare/Moiré + dual-scale MiniFASNet (V2 + V1SE) with 4-frame smoothing & fail-closed
        const padResult = await verifyLocalRealFace(video, rawBox, {
          checkAnatomy: true,
          landmarks: result.landmarks,
          livenessOptions: {
            dualScale: true,
            smoothFrames: 4,
            strictThresholds: true,
            failClosed: true,
            sessionKey: WARDEN_LIVENESS_SESSION,
          },
        });
        if (!active) return;

        if (!padResult.isReal) {
          consecutiveMatchRef.current = null;
          arcEmbedBufferRef.current = [];
          embed128BufferRef.current = [];
          updateLiveFaceOverlay(tightBox, "#ef4444");
          setStatusTone("spoof");
          setStatusMessage(padResult.reason || "Real face required — screen/photo blocked");
          return;
        }

        // Local 1:N biometric matching in browser RAM (< 2 ms for 2,000 students)
        let bestEntry: LocalGalleryEntry | null = null;
        let bestDistance = Infinity;
        let matchPct = 0;
        let requiredFrames = 2;

        if (use512Active && result.landmarks) {
          const live512 = await extractArcFace512(video, result.landmarks);
          if (!active) return;

          if (live512) {
            const bufNow = Date.now();
            const buf = arcEmbedBufferRef.current;
            if (buf.length > 0 && bufNow - buf[buf.length - 1].ts > 1600) {
              buf.length = 0;
            }
            buf.push({ vec: live512, ts: bufNow });
            if (buf.length > ARCFACE_SMOOTH_FRAMES) buf.shift();

            const queryVec = averageAndNormalize512(buf.map((item) => item.vec)) || live512;
            const gallery512 = arcIndexRef.current;
            let bestCos = -1;
            let secondBestCos = -1;
            let candidate512: LocalGalleryEntry | null = null;

            for (let i = 0; i < gallery512.length; i++) {
              const cos = cosineSimilarity512(queryVec, gallery512[i].descriptor);
              if (cos > bestCos) {
                secondBestCos = bestCos;
                bestCos = cos;
                candidate512 = gallery512[i];
              } else if (cos > secondBestCos) {
                secondBestCos = cos;
              }
            }

            const score512 = candidate512 ? calculateArcFaceScore(bestCos) : 0;
            const marginOk =
              gallery512.length <= 1 ||
              bestCos >= ARCFACE_HIGH_CONF_COSINE ||
              bestCos - secondBestCos >= ARCFACE_MARGIN_GAP;

            if (candidate512 && bestCos >= ARCFACE_MIN_COSINE && score512 >= 90 && marginOk) {
              bestEntry = candidate512;
              bestDistance = Number((1 - bestCos).toFixed(4));
              matchPct = score512;
              requiredFrames = bestCos >= 0.50 ? 2 : 3;
            } else if (allHave512Ref.current) {
              consecutiveMatchRef.current = null;
              updateLiveFaceOverlay(tightBox, "#2563eb");
              setStatusTone("scanning");
              setStatusMessage(
                !marginOk && bestCos >= ARCFACE_MIN_COSINE
                  ? "Verifying identity — please move closer to camera"
                  : `Face not recognized (${score512}% < 90%)`
              );
              return;
            }
          }
        }

        // Seamless 128-D fallback for students who don't have faceDescriptor512 yet (or while ArcFace warms up)
        if (!bestEntry) {
          const rawLiveVec = normalizeDescriptorVector(result.descriptor);
          const gallery = use512Active ? only128Ref.current : indexRef.current;
          if (!rawLiveVec || gallery.length === 0) {
            consecutiveMatchRef.current = null;
            updateLiveFaceOverlay(tightBox, "#2563eb");
            setStatusTone("scanning");
            setStatusMessage("Face not recognized — please look straight at camera");
            return;
          }

          // Smooth up to 3 steady live 128-D vectors to eliminate dim-webcam jitter
          const bufNow128 = Date.now();
          const buf128 = embed128BufferRef.current;
          if (buf128.length > 0 && bufNow128 - buf128[buf128.length - 1].ts > 1600) {
            buf128.length = 0;
          }
          buf128.push({ vec: rawLiveVec, ts: bufNow128 });
          if (buf128.length > EMBED_128_SMOOTH_FRAMES) buf128.shift();
          const liveVec = averageDescriptor128(buf128.map((item) => item.vec)) || rawLiveVec;

          let secondBestDistance = Infinity;
          for (let i = 0; i < gallery.length; i++) {
            const dist = fastEuclideanDistance(liveVec, gallery[i].descriptor);
            if (dist < bestDistance) {
              secondBestDistance = bestDistance;
              bestDistance = dist;
              bestEntry = gallery[i];
            } else if (dist < secondBestDistance) {
              secondBestDistance = dist;
            }
          }

          // Log exact best/runner-up for transparent live calibration
          if (bestEntry) {
            console.debug(
              `[WardenCam 128-D] #1=${bestEntry.name} d=${bestDistance.toFixed(4)} (${calculateWardenScore128(bestDistance)}%) | #2 d=${Number.isFinite(secondBestDistance) ? secondBestDistance.toFixed(4) : "n/a"} | frames=${buf128.length}`
            );
          }

          matchPct = bestEntry ? calculateWardenScore128(bestDistance) : 0;

          if (!bestEntry || bestDistance > MAX_ACCEPTED_DISTANCE_128 || matchPct < MIN_MATCH_PERCENT) {
            consecutiveMatchRef.current = null;
            updateLiveFaceOverlay(tightBox, "#2563eb");
            setStatusTone("scanning");
            setStatusMessage(`Face not recognized (${matchPct}% < ${MIN_MATCH_PERCENT}%)`);
            return;
          }

          // Borderline ambiguity guard: reject close ties below ~93%
          if (
            gallery.length > 1 &&
            bestDistance > BORDERLINE_MARGIN_DISTANCE &&
            secondBestDistance - bestDistance < MIN_BORDERLINE_GAP
          ) {
            consecutiveMatchRef.current = null;
            updateLiveFaceOverlay(tightBox, "#2563eb");
            setStatusTone("scanning");
            setStatusMessage("Verifying identity — please move closer to camera");
            return;
          }

          requiredFrames = matchPct >= 91 ? 2 : 3;
        }

        // Passive steady-frame check (2-3 consecutive consistent frames, zero active gestures)
        const centerX = (tightBox.x + tightBox.width / 2) / vw;
        const centerY = (tightBox.y + tightBox.height / 2) / vh;
        const prev = consecutiveMatchRef.current;

        if (
          prev &&
          prev.studentId === bestEntry.id &&
          Math.abs(prev.lastCenter.x - centerX) < 0.12 &&
          Math.abs(prev.lastCenter.y - centerY) < 0.12
        ) {
          consecutiveMatchRef.current = {
            studentId: bestEntry.id,
            count: prev.count + 1,
            lastCenter: { x: centerX, y: centerY },
          };
        } else {
          consecutiveMatchRef.current = {
            studentId: bestEntry.id,
            count: 1,
            lastCenter: { x: centerX, y: centerY },
          };
          updateLiveFaceOverlay(tightBox, "#2563eb");
          setStatusTone("scanning");
          setStatusMessage(`Verifying real face... (${matchPct}%)`);
          return;
        }

        if ((consecutiveMatchRef.current?.count || 0) < requiredFrames) {
          updateLiveFaceOverlay(tightBox, "#2563eb");
          setStatusTone("scanning");
          setStatusMessage(`Verifying identity... (${matchPct}%)`);
          return;
        }

        // Matched >= 88% + Real Face Confirmed!
        updateLiveFaceOverlay(tightBox, "#10b981");

        const nowMs = Date.now();
        const lastMarkedAt = cooldownMapRef.current.get(bestEntry.id) || 0;
        if (nowMs - lastMarkedAt < REPEAT_COOLDOWN_MS) {
          return;
        }
        cooldownMapRef.current.set(bestEntry.id, nowMs);

        if (markedTodayIdsRef.current.has(bestEntry.id)) {
          speakReverifyLoudly();
          setStatusTone("already");
          setStatusMessage(`Already marked today: ${bestEntry.name}`);
          setLastMatchedBadge({ name: bestEntry.name, room: bestEntry.roomNumber, pct: matchPct });
          return;
        }

        // Immediate attendance marking:
        // 1) Mark locally so duplicates never fire
        // 2) Speak ONLY "Thank you" loudly
        // 3) Immediately display in Entry logs (today) + save to DB in background
        markedTodayIdsRef.current.add(bestEntry.id);
        speakThankYouLoudly();
        setStatusTone("matched");
        setStatusMessage(`Marked present: ${bestEntry.name} (${matchPct}%)`);
        setLastMatchedBadge({ name: bestEntry.name, room: bestEntry.roomNumber, pct: matchPct });

        await persistMatchedAttendance(bestEntry, matchPct, bestDistance);
      } catch (err) {
        console.warn("Camera scan iteration error:", err);
      } finally {
        isProcessingFrameRef.current = false;
        if (active) {
          loopTimerRef.current = setTimeout(runStep, TRACK_INTERVAL_MS);
        }
      }
    };

    loopTimerRef.current = setTimeout(runStep, TRACK_INTERVAL_MS);
    return () => {
      active = false;
      arcEmbedBufferRef.current = [];
      embed128BufferRef.current = [];
      resetClientLivenessBuffer(WARDEN_LIVENESS_SESSION);
      if (loopTimerRef.current) {
        clearTimeout(loopTimerRef.current);
        loopTimerRef.current = null;
      }
    };
  }, [modelsReady, cameraError, isDesktopDevice, updateLiveFaceOverlay, persistMatchedAttendance]);

  const badgeColors: Record<typeof statusTone, string> = {
    idle: "bg-slate-100 text-slate-700 border-slate-200",
    scanning: "bg-blue-50 text-blue-700 border-blue-200",
    matched: "bg-emerald-50 text-emerald-700 border-emerald-200",
    already: "bg-indigo-50 text-indigo-700 border-indigo-200",
    spoof: "bg-red-50 text-red-700 border-red-200",
  };

  return (
    <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
      {/* Header */}
      <div className="px-3 sm:px-4 py-2.5 bg-slate-50 border-b border-gray-200 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <span className="inline-flex h-2.5 w-2.5 rounded-full bg-emerald-500 animate-pulse shrink-0" />
          <span className="text-xs sm:text-sm font-bold text-gray-900 truncate">
            Face attendance
          </span>
          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200 whitespace-nowrap">
            {galleryIndexes.totalCount} faces cached
          </span>
          {arcFaceReady && galleryIndexes.index512.length > 0 && (
            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 whitespace-nowrap">
              512-D
            </span>
          )}
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setFacingMode((m) => (m === "user" ? "environment" : "user"))}
            title="Flip camera"
            className="px-2.5 py-1 bg-white hover:bg-gray-100 text-gray-700 border border-gray-300 rounded-lg text-[10px] sm:text-xs font-bold transition-colors cursor-pointer"
          >
            {facingMode === "user" ? "Front" : "Back"}
          </button>
          <button
            type="button"
            onClick={onClose}
            className="px-2.5 py-1 bg-red-50 hover:bg-red-100 text-red-600 border border-red-200 rounded-lg text-[10px] sm:text-xs font-bold transition-colors cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>

      {/* Live Camera Preview */}
      <div className="p-3 sm:p-4 space-y-2.5">
        {cameraError ? (
          <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-semibold text-center space-y-2.5">
            <p>{cameraError}</p>
            <button
              type="button"
              onClick={() => setCameraRetryKey((k) => k + 1)}
              className="px-3.5 py-1.5 bg-red-600 hover:bg-red-700 text-white rounded-lg text-xs font-bold transition-colors cursor-pointer"
            >
              Retry Camera
            </button>
          </div>
        ) : (
          <div className="relative mx-auto w-full max-w-md aspect-[4/3] bg-slate-100 rounded-xl overflow-hidden border border-gray-200">
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              onLoadedData={() => {
                if (videoRef.current && videoRef.current.videoWidth > 0 && videoRef.current.readyState >= 2) {
                  setCameraReady(true);
                }
              }}
              onPlaying={() => {
                if (videoRef.current && videoRef.current.videoWidth > 0 && videoRef.current.readyState >= 2) {
                  setCameraReady(true);
                }
              }}
              className={`w-full h-full object-cover transition-opacity duration-150 ${
                cameraReady ? "opacity-100" : "opacity-0"
              } ${facingMode === "user" ? "scale-x-[-1]" : ""}`}
            />
            {!cameraReady && (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-2.5 bg-gradient-to-b from-slate-50 to-slate-100 text-slate-700 px-4 text-center pointer-events-none">
                <div className="h-8 w-8 rounded-full border-[3px] border-slate-300 border-t-blue-600 animate-spin" />
                <p className="text-xs sm:text-sm font-semibold tracking-tight text-slate-800">
                  Opening camera...
                </p>
                <p className="text-[11px] text-slate-500">
                  Starting live video preview
                </p>
              </div>
            )}
            <canvas
              ref={overlayCanvasRef}
              className={`absolute inset-0 w-full h-full pointer-events-none ${facingMode === "user" ? "scale-x-[-1]" : ""}`}
            />

            {lastMatchedBadge && (statusTone === "matched" || statusTone === "already") && (
              <div className="absolute top-2.5 right-2.5 bg-emerald-600/90 backdrop-blur-sm text-white px-2.5 py-1.5 rounded-xl shadow-md text-right max-w-[78%] pointer-events-none">
                <p className="text-[11px] sm:text-xs font-black truncate leading-tight">
                  {lastMatchedBadge.name}
                </p>
                <p className="text-[9.5px] sm:text-[10px] font-semibold opacity-95 leading-tight mt-0.5">
                  Room {lastMatchedBadge.room}
                </p>
              </div>
            )}
          </div>
        )}

        {/* Live status strip */}
        <div className={`px-3 py-2 rounded-xl border text-[11px] sm:text-xs font-bold text-center ${badgeColors[statusTone]}`}>
          {statusMessage}
        </div>
      </div>
    </div>
  );
}
