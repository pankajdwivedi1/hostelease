"use client";

/**
 * Local Real-Face Anti-Spoofing (PAD) & Fast 1:N Descriptor Matching
 * Runs 100% on the local device in browser memory with zero server round-trips.
 */

import { detectMobileScreenDisplay, loadScannerFaceModels } from "@/lib/faceMatching";
import { checkLivenessClient, ClientLivenessResult, initClientMiniFASNet } from "@/lib/clientMiniFASNet";
import { pickBestGateVoice, warmupGateVoices } from "@/lib/gatepassAudio";
import { getClientTenantKey, loadBiometricGalleryWithSync } from "@/lib/localFaceGallery";
import { getActiveTenantSlug } from "@/lib/adminConstants";

export interface LocalFacePadResult {
  isReal: boolean;
  reason?: string;
  liveness?: ClientLivenessResult;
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
  box: { x: number; y: number; width: number; height: number }
): Promise<LocalFacePadResult> {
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
  const liveness = await checkLivenessClient(video, box, vw, vh);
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
    loadScannerFaceModels(isDesktop).catch(() => false);
    initClientMiniFASNet().catch(() => false);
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
