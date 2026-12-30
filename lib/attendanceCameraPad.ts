"use client";

/**
 * Local Real-Face Anti-Spoofing (PAD) & Fast 1:N Descriptor Matching
 * Runs 100% on the local device in browser memory with zero server round-trips.
 */

import { detectMobileScreenDisplay, loadScannerFaceModels } from "@/lib/faceMatching";
import {
  checkLivenessClient,
  ClientLivenessOptions,
  ClientLivenessResult,
  initClientMiniFASNet,
  resetClientLivenessBuffer,
} from "@/lib/clientMiniFASNet";
import { initClientArcFace } from "@/lib/clientArcFace";
import { pickBestGateVoice, warmupGateVoices } from "@/lib/gatepassAudio";
import { getClientTenantKey, loadBiometricGalleryWithSync } from "@/lib/localFaceGallery";
import { getActiveTenantSlug } from "@/lib/adminConstants";

export { resetClientLivenessBuffer };

export interface LocalFacePadResult {
  isReal: boolean;
  reason?: string;
  liveness?: ClientLivenessResult;
}

/**
 * Lightweight 68-point facial anatomy sanity check (0ms pure math, zero skin-tone false rejects).
 * Rejects hand-covered, occluded, inverted, or extreme-side faces before running heavy PAD/matching.
 */
export function verifyWardenFacialAnatomy(
  landmarks: any,
  box: { x: number; y: number; width: number; height: number }
): { valid: boolean; reason?: string } {
  if (!landmarks || !box) return { valid: true };
  if (box.width < 40 || box.height < 40) {
    return { valid: false, reason: "Please move closer to the camera." };
  }

  const aspect = box.width / box.height;
  if (aspect < 0.52 || aspect > 1.48) {
    return { valid: false, reason: "Please face the camera directly." };
  }

  const positions =
    landmarks.positions ||
    (typeof landmarks.getPositions === "function" ? landmarks.getPositions() : null);
  if (!Array.isArray(positions) || positions.length < 68) {
    return { valid: true };
  }

  const leftEye = {
    x: (positions[36].x + positions[39].x) / 2,
    y: (positions[36].y + positions[39].y) / 2,
  };
  const rightEye = {
    x: (positions[42].x + positions[45].x) / 2,
    y: (positions[42].y + positions[45].y) / 2,
  };
  const nose = positions[30];
  const mouth = {
    x: (positions[48].x + positions[54].x) / 2,
    y: (positions[48].y + positions[54].y) / 2,
  };

  const eyeDist = Math.hypot(rightEye.x - leftEye.x, rightEye.y - leftEye.y);
  const eyeRatio = eyeDist / box.width;
  if (eyeRatio < 0.16 || eyeRatio > 0.65) {
    return { valid: false, reason: "Please face the camera straight on." };
  }

  const eyeTilt = Math.abs(rightEye.y - leftEye.y) / Math.max(1, eyeDist);
  if (eyeTilt > 0.55) {
    return { valid: false, reason: "Please keep your head straight." };
  }

  const avgEyeY = (leftEye.y + rightEye.y) / 2;
  const eyeRelY = (avgEyeY - box.y) / box.height;
  if (eyeRelY < 0.08 || eyeRelY > 0.72) {
    return { valid: false, reason: "Face partially out of frame — align clearly." };
  }

  if (nose.y <= avgEyeY || mouth.y <= nose.y) {
    return { valid: false, reason: "Face covered or obscured — please uncover face." };
  }

  const mouthWidth = Math.abs(positions[54].x - positions[48].x);
  if (mouthWidth < 10) {
    return { valid: false, reason: "Face covered or too far — please move closer." };
  }

  return { valid: true };
}

let padCanvas: HTMLCanvasElement | null = null;
let padCtx: CanvasRenderingContext2D | null = null;

/**
 * Checks cropped face pixels for:
 * 1. Specular glass glare hotspots (phone/tablet screens)
 * 2. High-frequency Moiré lattice periodicity (LCD/OLED subpixel grids)
 */
export function detectScreenGlareAndMoire(
  video: HTMLVideoElement,
  box: { x: number; y: number; width: number; height: number }
): { isSpoof: boolean; reason?: string } {
  try {
    const vw = video.videoWidth || 0;
    const vh = video.videoHeight || 0;
    if (!vw || !vh) return { isSpoof: false };

    const bx = Math.max(0, Math.floor(box.x));
    const by = Math.max(0, Math.floor(box.y));
    const bw = Math.min(vw - bx, Math.floor(box.width));
    const bh = Math.min(vh - by, Math.floor(box.height));
    if (bw < 32 || bh < 32) return { isSpoof: false };

    if (!padCanvas) {
      padCanvas = document.createElement("canvas");
      padCanvas.width = 96;
      padCanvas.height = 96;
      padCtx = padCanvas.getContext("2d", { willReadFrequently: true });
    }
    if (!padCtx) return { isSpoof: false };

    padCtx.drawImage(video, bx, by, bw, bh, 0, 0, 96, 96);
    const pixels = padCtx.getImageData(0, 0, 96, 96).data;

    let saturatedCount = 0;
    let clipEdgeCount = 0;
    let total = 96 * 96;
    const lums = new Float32Array(total);

    for (let i = 0; i < total; i++) {
      const r = pixels[i * 4];
      const g = pixels[i * 4 + 1];
      const b = pixels[i * 4 + 2];
      const lum = 0.299 * r + 0.587 * g + 0.114 * b;
      lums[i] = lum;
      if (r >= 250 && g >= 250 && b >= 250) {
        saturatedCount++;
      }
      if (lum >= 245 && (r > 248 || g > 248 || b > 248)) {
        clipEdgeCount++;
      }
    }

    // Specular screen glare spike: sharp pure-white clipped regions > 14% of face crop
    const saturatedRatio = saturatedCount / total;
    const clipRatio = clipEdgeCount / total;
    if (saturatedRatio > 0.14 || clipRatio > 0.18) {
      return {
        isSpoof: true,
        reason: "Glass glare reflection detected — please present a real face.",
      };
    }

    // High-frequency Moiré alternating pixel lattice energy on middle 64x64 patch
    let highFreqAlt = 0;
    let smoothDiff = 0;
    for (let y = 16; y < 80; y++) {
      for (let x = 16; x < 78; x++) {
        const idx = y * 96 + x;
        const d1 = lums[idx] - lums[idx + 1];
        const d2 = lums[idx + 1] - lums[idx + 2];
        // Opposite-sign sharp alternating jumps (bright-dark-bright) indicate display pixel lattice
        if (d1 * d2 < 0 && Math.abs(d1) > 14 && Math.abs(d2) > 14) {
          highFreqAlt++;
        }
        smoothDiff += Math.abs(d1);
      }
    }
    const patchPixels = 64 * 62;
    const moireRatio = highFreqAlt / patchPixels;
    const avgGrad = smoothDiff / patchPixels;
    if (moireRatio > 0.16 && avgGrad > 11) {
      return {
        isSpoof: true,
        reason: "Digital screen pattern detected — please present a real face.",
      };
    }

    return { isSpoof: false };
  } catch {
    return { isSpoof: false };
  }
}

/**
 * Full multi-factor local Presentation Attack Detection (PAD):
 * 1. Phone border/casing detection
 * 2. Specular glare & Moiré lattice grid check
 * 3. MiniFASNetV2 ONNX neural anti-spoofing (in-browser WASM)
 */
export async function verifyLocalRealFace(
  video: HTMLVideoElement,
  box: { x: number; y: number; width: number; height: number },
  options?: {
    landmarks?: any;
    checkAnatomy?: boolean;
    livenessOptions?: ClientLivenessOptions;
  }
): Promise<LocalFacePadResult> {
  if (options?.checkAnatomy && options?.landmarks) {
    const anatomy = verifyWardenFacialAnatomy(options.landmarks, box);
    if (!anatomy.valid) {
      return { isReal: false, reason: anatomy.reason || "Please align your full face clearly." };
    }
  }

  const bezelCheck = detectMobileScreenDisplay(video, box);
  if (bezelCheck.isSpoof) {
    return { isReal: false, reason: bezelCheck.reason || "Mobile screen detected." };
  }

  const glareMoireCheck = detectScreenGlareAndMoire(video, box);
  if (glareMoireCheck.isSpoof) {
    return { isReal: false, reason: glareMoireCheck.reason };
  }

  const vw = video.videoWidth || 640;
  const vh = video.videoHeight || 480;
  const liveness = await checkLivenessClient(video, box, vw, vh, options?.livenessOptions);
  if (liveness.isSpoof || !liveness.isLive) {
    return {
      isReal: false,
      reason: liveness.reason || "Screen or printed photo rejected — real face required.",
      liveness,
    };
  }

  return { isReal: true, liveness };
}

/**
 * Computes fast squared/Euclidean distance between two 128-d float vectors in-memory.
 */
export function normalizeDescriptorVector(raw: any): Float32Array | null {
  if (!raw) return null;
  if (raw instanceof Float32Array) {
    return raw.length === 128 ? raw : null;
  }
  if (Array.isArray(raw) && raw.length === 128) {
    const out = new Float32Array(128);
    for (let i = 0; i < 128; i++) {
      const n = Number(raw[i]);
      if (!Number.isFinite(n)) return null;
      out[i] = n;
    }
    return out;
  }
  if (typeof raw === "object") {
    const keys = Object.keys(raw);
    if (keys.length === 128) {
      const out = new Float32Array(128);
      for (let i = 0; i < 128; i++) {
        const n = Number(raw[i]);
        if (!Number.isFinite(n)) return null;
        out[i] = n;
      }
      return out;
    }
  }
  return null;
}

export function fastEuclideanDistance(a: Float32Array, b: Float32Array): number {
  let sum = 0;
  for (let i = 0; i < 128; i++) {
    const d = a[i] - b[i];
    sum += d * d;
  }
  return Math.sqrt(sum);
}

let activeCameraUtterance: SpeechSynthesisUtterance | null = null;
let cameraVoiceWarmed = false;

function speakCameraPhrase(phrase: string): void {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
  try {
    const synth = window.speechSynthesis;
    if (synth.speaking || synth.pending) {
      synth.cancel();
    }
    if (synth.paused) {
      synth.resume();
    }
    const utterance = new SpeechSynthesisUtterance(phrase);
    const voice = pickBestGateVoice();
    if (voice) {
      utterance.voice = voice;
      utterance.lang = voice.lang || "en-IN";
    } else {
      utterance.lang = "en-IN";
    }
    utterance.volume = 1.0;
    utterance.rate = 1.05;
    utterance.pitch = 1.0;
    activeCameraUtterance = utterance;
    utterance.onend = () => {
      if (activeCameraUtterance === utterance) activeCameraUtterance = null;
    };
    utterance.onerror = () => {
      if (activeCameraUtterance === utterance) activeCameraUtterance = null;
    };
    synth.speak(utterance);
  } catch {
    // Ignore audio focus restrictions silently
  }
}

/**
 * Speaks strictly "Thank you" aloud via the clearest available AI/Natural voice at 0ms dispatch.
 */
export function speakThankYouLoudly(): void {
  speakCameraPhrase("Thank you");
}

/**
 * Speaks "Re-verify" continuously when an already-marked student remains in front of the camera.
 */
export function speakReverifyLoudly(): void {
  speakCameraPhrase("Re-verify");
}

/**
 * Pre-warms the highest-quality Natural/Google AI voice on camera mount so first match is crisp & instant.
 */
export function unlockSpeechAudio(): void {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
  try {
    const synth = window.speechSynthesis;
    warmupGateVoices();
    const warmWithBestVoice = () => {
      if (cameraVoiceWarmed) return;
      const voice = pickBestGateVoice();
      if (!voice) return;
      cameraVoiceWarmed = true;
      const silent = new SpeechSynthesisUtterance(" ");
      silent.voice = voice;
      silent.lang = voice.lang || "en-IN";
      silent.volume = 0;
      silent.rate = 2.0;
      synth.speak(silent);
    };
    warmWithBestVoice();
    if (!cameraVoiceWarmed && typeof synth.addEventListener === "function") {
      synth.addEventListener("voiceschanged", warmWithBestVoice, { once: true });
    }
  } catch {}
}

let backgroundWarmupDispatched = false;
let backgroundWarmupTimer: ReturnType<typeof setTimeout> | null = null;

/**
 * Warms up face detection, 68-point landmarks, 128D recognition, MiniFASNetV2 WASM,
 * and the local biometric face gallery in the background after initial dashboard data settles.
 */
export function preloadAttendanceScannerBackground(options?: { skipGallery?: boolean; immediate?: boolean }): void {
  if (typeof window === "undefined" || backgroundWarmupDispatched) return;

  const runWarmup = () => {
    if (backgroundWarmupDispatched) return;
    backgroundWarmupDispatched = true;
    backgroundWarmupTimer = null;
    const isDesktop = !/Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent);
    // Skip heavy 5.36 MB desktop SSD download for instant lag-free camera opening
    loadScannerFaceModels(isDesktop, { skipSsdPreload: true }).catch(() => false);
    initClientMiniFASNet({ dualScale: true }).catch(() => false);
    // Warm ArcFace 512-D in parallel on desktop so camera scanning starts near-instantly
    if (isDesktop) {
      initClientArcFace().catch(() => false);
    }
    if (!options?.skipGallery) {
      const tenantKey = getActiveTenantSlug() || getClientTenantKey();
      loadBiometricGalleryWithSync(() => {}, tenantKey).catch(() => {});
    }
  };

  if (options?.immediate) {
    if (backgroundWarmupTimer) {
      clearTimeout(backgroundWarmupTimer);
      backgroundWarmupTimer = null;
    }
    runWarmup();
    return;
  }

  if (backgroundWarmupTimer) return;
  // Wait until initial dashboard hydration, tab chunks, and API data finish rendering
  backgroundWarmupTimer = setTimeout(runWarmup, 3500);
}
