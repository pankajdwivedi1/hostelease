"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { calculateScore, detectFace, loadScannerFaceModels } from "@/lib/faceMatching";
import { initClientMiniFASNet } from "@/lib/clientMiniFASNet";
import { getClientTenantKey, loadBiometricGalleryWithSync } from "@/lib/localFaceGallery";
import { getActiveTenantSlug } from "@/lib/adminConstants";
import {
  fastEuclideanDistance,
  normalizeDescriptorVector,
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
const BORDERLINE_MARGIN_DISTANCE = 0.30; // Enforce #1 vs #2 separation for all matches below ~91.4%
const MIN_BORDERLINE_GAP = 0.035;
const TRACK_INTERVAL_MS = 50;
const MATCH_INTERVAL_MS = 240;
const REPEAT_COOLDOWN_MS = 2000;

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
  const [modelsReady, setModelsReady] = useState(false);
  const [cameraReady, setCameraReady] = useState(false);
  const [cameraError, setCameraError] = useState<string>("");
  const [statusTone, setStatusTone] = useState<"idle" | "scanning" | "matched" | "already" | "spoof">("idle");
  const [statusMessage, setStatusMessage] = useState<string>("Initializing camera & face models...");
  const [galleryStudents, setGalleryStudents] = useState<any[]>([]);
  const [lastMatchedBadge, setLastMatchedBadge] = useState<{ name: string; room: string; pct: number } | null>(null);

  const markedTodayIdsRef = useRef<Set<string>>(new Set());
  const cooldownMapRef = useRef<Map<string, number>>(new Map());
  const consecutiveMatchRef = useRef<{ studentId: string; count: number; lastCenter: { x: number; y: number } } | null>(null);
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

  // 2. Build local Float32Array descriptor index in memory (< 1ms per scan)
  const localDescriptorIndex = useMemo<LocalGalleryEntry[]>(() => {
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
      });
    }

    const activeHostelFilter = (selectedHostelFilter || "").trim().toLowerCase();
    const index: LocalGalleryEntry[] = [];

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

      const vec = normalizeDescriptorVector(st?.faceDescriptor);
      if (!vec) return;

      index.push({
        id,
        name: String(st?.name || "Student").trim(),
        registrationId: String(st?.registrationId || "").trim(),
        erpId: String(st?.erpInformation || st?.erpId || "").trim(),
        hostelName: String(rawHostel || "Hostel").trim(),
        roomNumber: String(st?.roomNumber || "N/A").trim(),
        studentStatus: String(st?.studentStatus || "in"),
        descriptor: vec,
      });
    });

    return index;
  }, [galleryStudents, students, isWarden, authorizedHostels, selectedHostelFilter, getHostelCategory]);

  const indexRef = useRef<LocalGalleryEntry[]>(localDescriptorIndex);
  indexRef.current = localDescriptorIndex;

  // 3. Load face-api models (with desktop SSD fallback) + warm MiniFASNetV2 WASM non-blockingly
  useEffect(() => {
    let active = true;
    unlockSpeechAudio();

    // Warm up MiniFASNetV2 WASM in background; if campus firewall blocks WASM,
    // checkLivenessClient() automatically delegates to /api/biometrics/verify-live.
    initClientMiniFASNet().catch(() => false);

    // Always load full 68-point landmarks (faceLandmark68Net) for accurate 1:N gallery matching,
    // while skipping unused desktop-only SSD MobileNet weights on mobile devices.
    loadScannerFaceModels(isDesktopDevice)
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

    return () => {
      active = false;
    };
  }, [isDesktopDevice]);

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
          if (constraintErr?.name === "NotAllowedError" || constraintErr?.name === "PermissionDeniedError") {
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
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play().catch(() => {});
          if (!cancelled) {
            setCameraReady(true);
          }
        }
      } catch (err: any) {
        if (!cancelled) {
          setCameraError(err?.message || "Camera permission denied. Please allow camera access.");
        }
      }
    };

    startCamera();

    return () => {
      cancelled = true;
      stopCameraStream();
    };
  }, [facingMode, stopCameraStream]);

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

        let result = await detectFace(video, false, shouldRunFullMatch);
        if (!result && isDesktopDevice && active) {
          result = await detectFace(video, true, shouldRunFullMatch);
        }
        if (!active) return;

        if (!result || !result.detection?.box) {
          consecutiveMatchRef.current = null;
          updateLiveFaceOverlay(null, "#2563eb");
          setStatusTone("scanning");
          setStatusMessage(
            indexRef.current.length === 0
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

        // Anti-spoof: verify physical real human face locally (bezel + glare/Moiré + MiniFASNetV2 WASM)
        const padResult = await verifyLocalRealFace(video, rawBox);
        if (!active) return;

        if (!padResult.isReal) {
          consecutiveMatchRef.current = null;
          updateLiveFaceOverlay(tightBox, "#ef4444");
          setStatusTone("spoof");
          setStatusMessage(padResult.reason || "Real face required — screen/photo blocked");
          return;
        }

        // Local 1:N descriptor matching in browser RAM (< 1ms)
        const liveVec = normalizeDescriptorVector(result.descriptor);
        const gallery = indexRef.current;
        if (!liveVec || gallery.length === 0) {
          updateLiveFaceOverlay(tightBox, "#2563eb");
          return;
        }

        let bestEntry: LocalGalleryEntry | null = null;
        let bestDistance = Infinity;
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

        const matchPct = bestEntry ? calculateScore(bestDistance) : 0;

        if (!bestEntry || matchPct < MIN_MATCH_PERCENT) {
          consecutiveMatchRef.current = null;
          updateLiveFaceOverlay(tightBox, "#2563eb");
          setStatusTone("scanning");
          setStatusMessage(`Face not recognized (${matchPct}% < ${MIN_MATCH_PERCENT}%)`);
          return;
        }

        // Borderline ambiguity guard: only reject close ties when match is borderline (88–90%)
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

        // Passive steady-frame check (2 consecutive consistent frames, zero active gestures)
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

        const requiredFrames = matchPct >= 91 ? 2 : 3;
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
            {localDescriptorIndex.length} faces cached
          </span>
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
          <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-semibold text-center">
            {cameraError}
          </div>
        ) : (
          <div className="relative mx-auto w-full max-w-md aspect-[4/3] bg-slate-900 rounded-xl overflow-hidden border border-gray-200">
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              onLoadedMetadata={() => {
                if (videoRef.current && videoRef.current.videoWidth > 0) {
                  setCameraReady(true);
                }
              }}
              onLoadedData={() => {
                if (videoRef.current && videoRef.current.videoWidth > 0) {
                  setCameraReady(true);
                }
              }}
              onPlaying={() => {
                if (videoRef.current && videoRef.current.videoWidth > 0) {
                  setCameraReady(true);
                }
              }}
              className={`w-full h-full object-cover transition-opacity duration-200 ${
                cameraReady ? "opacity-100" : "opacity-0"
              } ${facingMode === "user" ? "scale-x-[-1]" : ""}`}
            />
            {!cameraReady && (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-2.5 bg-slate-900/95 text-slate-200 px-4 text-center pointer-events-none">
                <div className="h-8 w-8 rounded-full border-2 border-slate-600 border-t-blue-400 animate-spin" />
                <p className="text-xs sm:text-sm font-semibold tracking-tight">
                  Initializing camera...
                </p>
                <p className="text-[11px] text-slate-400">
                  {modelsReady ? "Starting video stream" : "Loading face & liveness models"}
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
