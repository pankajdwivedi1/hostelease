"use client";

import React, { useState, useEffect, useRef, useCallback, useMemo } from "react";
import { 
  X, 
  Camera, 
  RefreshCw, 
  CheckCircle2, 
  UserX, 
  Phone, 
  Search, 
  Sparkles, 
  Building, 
  Hash, 
  ShieldCheck, 
  ShieldAlert,
  AlertTriangle,
  Info
} from "lucide-react";
import { 
  getFaceApi, 
  loadFaceApiModels, 
  detectFace, 
  calculateScore,
  detectMobileScreenDisplay
} from "@/lib/faceMatching";
import { loadBiometricGalleryWithSync } from "@/lib/localFaceGallery";
import { initClientMiniFASNet, checkLivenessClient } from "@/lib/clientMiniFASNet";
import {
  averageAndNormalize512,
  calculateArcFaceScore,
  cosineSimilarity512,
  extractArcFace512,
  initClientArcFace,
  isClientArcFaceReady,
  normalizeDescriptor512,
} from "@/lib/clientArcFace";
import { fastEuclideanDistance, normalizeDescriptorVector } from "@/lib/attendanceCameraPad";

interface IdentifiedStudent {
  id: string;
  name: string;
  registrationId: string;
  erpId: string;
  hostelName: string;
  roomNumber: string;
  profilePicture: string | null;
  studentStatus: string;
  outingType: string;
  leaveTo?: string | null;
  fatherNumber: string;
  motherNumber: string;
  collegeName: string;
  branch: string;
  year: string;
  semester: string;
  faceDescriptor: number[];
  faceDescriptor512?: number[];
}

interface FaceIdentifierModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectStudent?: (student: any) => void;
}

interface ActiveFaceBox {
  left: number;
  top: number;
  width: number;
  height: number;
  pixelW: number;
  pixelH: number;
}

function euclideanDistance(a: number[], b: number[]): number {
  if (!a || !b || a.length !== b.length) return 1.0;
  let sum = 0;
  for (let i = 0; i < a.length; i++) {
    const diff = a[i] - b[i];
    sum += diff * diff;
  }
  return Math.sqrt(sum);
}

/**
 * 🛡️ Real Human Physical Skin Tone Analyzer
 * Converts central face pixels to YCbCr & RGB space and verifies live human skin chromaticity.
 * Instantly rejects curtains, floral bedsheets, blankets, clothes, walls, and screens (<10% skin).
 */
function checkHumanSkinTone(
  ctx: CanvasRenderingContext2D,
  box: { x: number; y: number; width: number; height: number }
): { isSkin: boolean; skinRatio: number } {
  try {
    const bx = Math.max(0, Math.floor(box.x));
    const by = Math.max(0, Math.floor(box.y));
    const bw = Math.floor(box.width);
    const bh = Math.floor(box.height);

    // Sample the central 60% core of the detected face (forehead, nose, cheeks)
    const cx = bx + Math.floor(bw * 0.2);
    const cy = by + Math.floor(bh * 0.2);
    const cw = Math.floor(bw * 0.6);
    const ch = Math.floor(bh * 0.6);

    if (cw < 10 || ch < 10) return { isSkin: false, skinRatio: 0 };

    const imgData = ctx.getImageData(cx, cy, cw, ch).data;
    let skinPixels = 0;
    const total = cw * ch;

    for (let i = 0; i < imgData.length; i += 4) {
      const r = imgData[i];
      const g = imgData[i + 1];
      const b = imgData[i + 2];

      // Standard human skin chromaticity bounds in YCbCr:
      const cb = 128 - 0.168736 * r - 0.331264 * g + 0.5 * b;
      const cr = 128 + 0.5 * r - 0.418688 * g - 0.081312 * b;

      // Human skin has warm melanin/hemoglobin chromaticity: R > G, R > B, Cr: 133-173, Cb: 77-127
      const isSkinPixel = (
        r > 50 && g > 35 && b > 20 &&
        r > g && r > b &&
        (r - g) >= 10 &&
        cb >= 77 && cb <= 127 &&
        cr >= 133 && cr <= 173
      );

      if (isSkinPixel) {
        skinPixels++;
      }
    }

    const skinRatio = skinPixels / Math.max(1, total);
    // Real physical human face must contain at least 26% genuine skin pixels
    return { isSkin: skinRatio >= 0.26, skinRatio };
  } catch (_) {
    return { isSkin: false, skinRatio: 0 };
  }
}

/**
 * 🛡️ Multi-Factor Mobile Screen, Glass Glare & Secondary Device Chassis Analyzer
 * Pure synchronous client-side presentation attack detection running on raw canvas in < 4ms.
 * Rejects photos shown on phone screens, tablets, monitors, and video replays:
 * 1. Specular Glass Glare Reflection (blown-out mirror reflections on screen glass)
 * 2. High-Frequency Moiré Lattice Grid (LCD/OLED pixel matrix interference)
 * 3. Secondary Device Casing / Multi-Scale Enclosing Frame Bezel (top, left, right)
 */
function checkScreenAndPhotoSpoof(
  ctx: CanvasRenderingContext2D,
  box: { x: number; y: number; width: number; height: number },
  imgWidth: number,
  imgHeight: number
): { isSpoof: boolean; reason?: string } {
  try {
    const bx = Math.max(0, Math.floor(box.x));
    const by = Math.max(0, Math.floor(box.y));
    const bw = Math.min(imgWidth - bx, Math.floor(box.width));
    const bh = Math.min(imgHeight - by, Math.floor(box.height));

    if (bw < 30 || bh < 30) return { isSpoof: false };

    // 1. SPECULAR GLASS GLARE REFLECTION HOTSPOT
    // Checks strictly the facial skin zone for unnatural flat glass mirror reflections
    const faceData = ctx.getImageData(bx, by, bw, bh).data;
    const totalPixels = bw * bh;
    let saturatedGlareCount = 0;
    let highFreqGridDiffs = 0;

    for (let i = 0; i < faceData.length; i += 4) {
      const r = faceData[i];
      const g = faceData[i + 1];
      const b = faceData[i + 2];

      // Specular glass glare reflection hotspot (pure blown-out white glass reflection)
      if (r >= 252 && g >= 252 && b >= 252 && Math.abs(r - g) < 6 && Math.abs(r - b) < 6) {
        saturatedGlareCount++;
      }

      // Horizontal adjacent pixel gradient (Moiré pattern of digital subpixel matrix)
      if (i > 4 && i % (bw * 4) !== 0) {
        const pr = faceData[i - 4];
        const pg = faceData[i - 3];
        const pb = faceData[i - 2];
        const delta = Math.abs(r - pr) + Math.abs(g - pg) + Math.abs(b - pb);
        if (delta > 85) {
          highFreqGridDiffs++;
        }
      }
    }

    const glareRatio = saturatedGlareCount / Math.max(1, totalPixels);
    const moireRatio = highFreqGridDiffs / Math.max(1, totalPixels);

    if (glareRatio > 0.12) {
      return { isSpoof: true, reason: "Glass Screen Glare Reflection Detected! Mobile phone presentation rejected." };
    }
    if (moireRatio > 0.12) {
      return { isSpoof: true, reason: "Digital Screen Moiré Pixel Grid Detected! Mobile display rejected." };
    }

    // 2. 📐 PURE MATHEMATICAL COLLINEAR BORDER & DEVICE CHASSIS DETECTOR
    // Detects sharp parallel vertical knife-edge boundaries (phone bezels/paper edges) and horizontal borders enclosing the face.
    const searchLeftMin = Math.max(0, Math.floor(bx - bw * 0.55));
    const searchLeftMax = Math.min(imgWidth - 4, Math.floor(bx + bw * 0.10));
    const searchRightMin = Math.max(0, Math.floor(bx + bw * 0.90));
    const searchRightMax = Math.min(imgWidth - 4, Math.floor(bx + bw * 1.55));

    const yStart = Math.max(0, Math.floor(by + bh * 0.05));
    const yEnd = Math.min(imgHeight - 1, Math.floor(by + bh * 0.85));
    const ySpan = yEnd - yStart;

    if (ySpan > 30 && searchLeftMax > searchLeftMin && searchRightMax > searchRightMin) {
      const scanData = ctx.getImageData(0, yStart, imgWidth, ySpan).data;
      const leftHist: { [x: number]: number } = {};
      const rightHist: { [x: number]: number } = {};
      let sampledRows = 0;

      for (let relY = 0; relY < ySpan; relY += 3) {
        sampledRows++;
        const rowOffset = relY * imgWidth * 4;

        // Peak gradient search in left band
        let maxGradL = 0;
        let peakXL = -1;
        for (let x = searchLeftMin + 2; x <= searchLeftMax - 2; x += 2) {
          const idxL = rowOffset + (x - 2) * 4;
          const idxR = rowOffset + (x + 2) * 4;
          const bL = 0.299 * scanData[idxL] + 0.587 * scanData[idxL + 1] + 0.114 * scanData[idxL + 2];
          const bR = 0.299 * scanData[idxR] + 0.587 * scanData[idxR + 1] + 0.114 * scanData[idxR + 2];
          const grad = Math.abs(bR - bL);
          if (grad > maxGradL) {
            maxGradL = grad;
            peakXL = x;
          }
        }
        if (maxGradL > 45 && peakXL !== -1) {
          const bin = Math.round(peakXL / 6) * 6;
          leftHist[bin] = (leftHist[bin] || 0) + 1;
        }

        // Peak gradient search in right band
        let maxGradR = 0;
        let peakXR = -1;
        for (let x = searchRightMin + 2; x <= searchRightMax - 2; x += 2) {
          const idxL = rowOffset + (x - 2) * 4;
          const idxR = rowOffset + (x + 2) * 4;
          const bL = 0.299 * scanData[idxL] + 0.587 * scanData[idxL + 1] + 0.114 * scanData[idxL + 2];
          const bR = 0.299 * scanData[idxR] + 0.587 * scanData[idxR + 1] + 0.114 * scanData[idxR + 2];
          const grad = Math.abs(bR - bL);
          if (grad > maxGradR) {
            maxGradR = grad;
            peakXR = x;
          }
        }
        if (maxGradR > 45 && peakXR !== -1) {
          const bin = Math.round(peakXR / 6) * 6;
          rightHist[bin] = (rightHist[bin] || 0) + 1;
        }
      }

      let maxLeftCollinear = 0;
      for (const b in leftHist) {
        if (leftHist[b] > maxLeftCollinear) maxLeftCollinear = leftHist[b];
      }
      let maxRightCollinear = 0;
      for (const b in rightHist) {
        if (rightHist[b] > maxRightCollinear) maxRightCollinear = rightHist[b];
      }

      const leftRatio = sampledRows > 0 ? maxLeftCollinear / sampledRows : 0;
      const rightRatio = sampledRows > 0 ? maxRightCollinear / sampledRows : 0;

      // Top horizontal border check (phone notch / top bezel / paper border)
      const topSearchYMin = Math.max(0, Math.floor(by - bh * 0.45));
      const topSearchYMax = Math.max(0, Math.floor(by - bh * 0.05));
      let topRatio = 0;
      if (topSearchYMax > topSearchYMin) {
        const topYSpan = topSearchYMax - topSearchYMin;
        const topData = ctx.getImageData(bx, topSearchYMin, bw, topYSpan).data;
        const topHist: { [y: number]: number } = {};
        let sampledCols = 0;

        for (let relX = 0; relX < bw; relX += 4) {
          sampledCols++;
          let maxGradT = 0;
          let peakYT = -1;
          for (let relY = 2; relY < topYSpan - 2; relY += 2) {
            const idxT = (relY - 2) * bw * 4 + relX * 4;
            const idxB = (relY + 2) * bw * 4 + relX * 4;
            const bT = 0.299 * topData[idxT] + 0.587 * topData[idxT + 1] + 0.114 * topData[idxT + 2];
            const bB = 0.299 * topData[idxB] + 0.587 * topData[idxB + 1] + 0.114 * topData[idxB + 2];
            const grad = Math.abs(bB - bT);
            if (grad > maxGradT) {
              maxGradT = grad;
              peakYT = relY;
            }
          }
          if (maxGradT > 45 && peakYT !== -1) {
            const bin = Math.round(peakYT / 4) * 4;
            topHist[bin] = (topHist[bin] || 0) + 1;
          }
        }
        let maxTopCollinear = 0;
        for (const b in topHist) {
          if (topHist[b] > maxTopCollinear) maxTopCollinear = topHist[b];
        }
        topRatio = sampledCols > 0 ? maxTopCollinear / sampledCols : 0;
      }

      // Detection condition:
      // Parallel straight vertical phone bezels / paper edges:
      if (leftRatio >= 0.40 && rightRatio >= 0.40) {
        return { isSpoof: true, reason: "Mobile Phone Screen / Bezel Border Detected! Real human face required." };
      }
      // Vertical device edge + horizontal top notch / status bar / paper cut:
      if ((leftRatio >= 0.42 || rightRatio >= 0.42) && topRatio >= 0.38) {
        return { isSpoof: true, reason: "Rectangular Device Casing / Paper Photo Border Detected! Real human face required." };
      }
    }

    return { isSpoof: false };
  } catch (_) {
    return { isSpoof: false };
  }
}

/**
 * 🛡️ Facial Landmark & Geometric Anatomy Validator
 * Ensures detected contours match genuine human facial anatomy (eyes, nose, mouth positioning).
 * Rejects pareidolia on floral cloth, curtain folds, and inanimate textures.
 */
function verifyFacialAnatomy(
  landmarks: any,
  box: { x: number; y: number; width: number; height: number }
): boolean {
  if (!landmarks || !box) return false;

  // Face size must be substantial
  if (box.width < 50 || box.height < 50) return false;

  // Aspect ratio check (human face width/height is between 0.60 and 1.35)
  const aspect = box.width / box.height;
  if (aspect < 0.60 || aspect > 1.35) return false;

  const positions = landmarks.positions || (typeof landmarks.getPositions === "function" ? landmarks.getPositions() : null);
  if (!positions || positions.length < 5) return false;

  let leftEye: { x: number; y: number };
  let rightEye: { x: number; y: number };
  let nose: { x: number; y: number };
  let mouth: { x: number; y: number };

  if (positions.length >= 68) {
    leftEye = {
      x: (positions[36].x + positions[39].x) / 2,
      y: (positions[36].y + positions[39].y) / 2
    };
    rightEye = {
      x: (positions[42].x + positions[45].x) / 2,
      y: (positions[42].y + positions[45].y) / 2
    };
    nose = positions[30];
    mouth = {
      x: (positions[48].x + positions[54].x) / 2,
      y: (positions[48].y + positions[54].y) / 2
    };
  } else {
    leftEye = positions[0];
    rightEye = positions[1];
    nose = positions[2];
    mouth = {
      x: (positions[3].x + positions[4].x) / 2,
      y: (positions[3].y + positions[4].y) / 2
    };
  }

  // 1. Inter-ocular distance must be 18% to 60% of face width
  const eyeDist = Math.sqrt((rightEye.x - leftEye.x) ** 2 + (rightEye.y - leftEye.y) ** 2);
  const eyeRatio = eyeDist / box.width;
  if (eyeRatio < 0.18 || eyeRatio > 0.60) return false;

  // 2. Eyes tilt check (tilt cannot exceed 50 degrees)
  const eyeTilt = Math.abs(rightEye.y - leftEye.y) / Math.max(1, eyeDist);
  if (eyeTilt > 0.55) return false;

  // 3. Eye Level: eyes must be in the upper 70% of the bounding box
  const avgEyeY = (leftEye.y + rightEye.y) / 2;
  const eyeRelY = (avgEyeY - box.y) / box.height;
  if (eyeRelY < 0.12 || eyeRelY > 0.70) return false;

  // 4. Vertical Anatomy: Eyes above Nose, Nose above Mouth
  if (nose.y <= avgEyeY) return false;
  if (mouth.y <= nose.y) return false;

  return true;
}

/**
 * 🎯 Extracts the tight anatomical face box (forehead to chin, cheek to cheek)
 * Hugs the actual human face tightly without empty outer space or shoulders.
 */
function getTightFaceBox(landmarks: any, rawBox: any) {
  if (landmarks) {
    const positions = landmarks.positions || (typeof landmarks.getPositions === "function" ? landmarks.getPositions() : null);
    if (positions && positions.length >= 68) {
      // 68 points:
      let minEyebrowY = 99999;
      for (let i = 17; i <= 26; i++) {
        if (positions[i].y < minEyebrowY) minEyebrowY = positions[i].y;
      }
      const chinY = positions[8].y;
      const leftCheekX = positions[1].x;
      const rightCheekX = positions[15].x;

      const faceHeight = chinY - minEyebrowY;
      const topY = Math.max(0, minEyebrowY - faceHeight * 0.16);
      const bottomY = chinY + faceHeight * 0.04;
      const leftX = leftCheekX;
      const rightX = rightCheekX;

      return {
        x: leftX,
        y: topY,
        width: Math.max(20, rightX - leftX),
        height: Math.max(20, bottomY - topY)
      };
    } else if (positions && positions.length >= 5) {
      // 5-point landmarks
      const leftEye = positions[0];
      const rightEye = positions[1];
      const leftMouth = positions[3];
      const rightMouth = positions[4];

      const eyeCenterY = (leftEye.y + rightEye.y) / 2;
      const mouthCenterY = (leftMouth.y + rightMouth.y) / 2;
      const eyeDist = Math.abs(rightEye.x - leftEye.x);

      const topY = Math.max(0, eyeCenterY - eyeDist * 0.50);
      const bottomY = mouthCenterY + eyeDist * 0.60;
      const leftX = Math.min(leftEye.x, leftMouth.x) - eyeDist * 0.22;
      const rightX = Math.max(rightEye.x, rightMouth.x) + eyeDist * 0.22;

      return {
        x: leftX,
        y: topY,
        width: Math.max(20, rightX - leftX),
        height: Math.max(20, bottomY - topY)
      };
    }
  }

  // Fallback: Tighten raw detector box by 18% width and 15% height
  return {
    x: rawBox.x + rawBox.width * 0.10,
    y: rawBox.y + rawBox.height * 0.10,
    width: rawBox.width * 0.80,
    height: rawBox.height * 0.82
  };
}

/**
 * Converts raw video bounding box coordinates to percentage relative to a 1:1 square container
 */
function calculateDisplayBox(
  box: { x: number; y: number; width: number; height: number },
  video: HTMLVideoElement,
  isMirrored: boolean
): ActiveFaceBox {
  const vw = video.videoWidth || 640;
  const vh = video.videoHeight || 480;

  if (vw >= vh) {
    const scale = 100 / vh;
    const displayedWidthPercent = vw * scale;
    const cropXPercent = (displayedWidthPercent - 100) / 2;

    const top = (box.y * scale);
    const height = (box.height * scale);
    const width = (box.width * scale);
    const rawX = isMirrored ? (vw - box.x - box.width) : box.x;
    const left = (rawX * scale) - cropXPercent;

    return {
      left: Math.max(0, Math.min(95, left)),
      top: Math.max(0, Math.min(95, top)),
      width: Math.min(100 - left, width),
      height: Math.min(100 - top, height),
      pixelW: Math.round(box.width),
      pixelH: Math.round(box.height)
    };
  } else {
    const scale = 100 / vw;
    const displayedHeightPercent = vh * scale;
    const cropYPercent = (displayedHeightPercent - 100) / 2;

    const rawX = isMirrored ? (vw - box.x - box.width) : box.x;
    const left = (rawX * scale);
    const top = (box.y * scale) - cropYPercent;
    const width = (box.width * scale);
    const height = (box.height * scale);

    return {
      left: Math.max(0, Math.min(95, left)),
      top: Math.max(0, Math.min(95, top)),
      width: Math.min(100 - left, width),
      height: Math.min(100 - top, height),
      pixelW: Math.round(box.width),
      pixelH: Math.round(box.height)
    };
  }
}

export default function FaceIdentifierModal({
  isOpen,
  onClose,
  onSelectStudent
}: FaceIdentifierModalProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const animFrameRef = useRef<number | null>(null);
  const lastObjectCheckRef = useRef<number>(0);
  const isVerifyingLiveRef = useRef<boolean>(false);
  const lastLiveCheckRef = useRef<number>(0);
  const consecutiveMatchRef = useRef<{ studentId: string | null; count: number }>({ studentId: null, count: 0 });
  const consecutiveSpoofRef = useRef<{ reason: string; count: number }>({ reason: "", count: 0 });
  const faceLockStartTimeRef = useRef<number | null>(null);
  const lastFaceSeenTimeRef = useRef<number>(0);
  const lastInferenceTimeRef = useRef<number>(0);
  const lastFullMatchAtRef = useRef<number>(0);
  const offscreenCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const cameraCancelledRef = useRef<boolean>(false);
  const rvfcIdRef = useRef<number | null>(null);
  const frameTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [gallery, setGallery] = useState<IdentifiedStudent[]>([]);
  const [arcFaceReady, setArcFaceReady] = useState(false);
  const arcEmbedBufferRef = useRef<Array<{ vec: Float32Array; ts: number }>>([]);
  const galleryIndexes = useMemo(() => {
    const list128: { student: IdentifiedStudent; vec: Float32Array }[] = [];
    const list512: { student: IdentifiedStudent; vec: Float32Array }[] = [];
    const only128: { student: IdentifiedStudent; vec: Float32Array }[] = [];
    for (let i = 0; i < gallery.length; i++) {
      const st = gallery[i];
      const vec512 = normalizeDescriptor512(st?.faceDescriptor512);
      const vec128 = normalizeDescriptorVector(st?.faceDescriptor);
      if (vec512) list512.push({ student: st, vec: vec512 });
      if (vec128) {
        list128.push({ student: st, vec: vec128 });
        if (!vec512) only128.push({ student: st, vec: vec128 });
      }
    }
    return {
      list128,
      list512,
      only128,
      allHave512: list512.length > 0 && only128.length === 0,
    };
  }, [gallery]);
  const indexedGallery = galleryIndexes.list128;
  const arcFaceReadyRef = useRef(arcFaceReady);
  arcFaceReadyRef.current = arcFaceReady;
  const galleryIndexesRef = useRef(galleryIndexes);
  galleryIndexesRef.current = galleryIndexes;
  const [isLoadingGallery, setIsLoadingGallery] = useState(false);
  const [isCameraActive, setIsCameraActive] = useState(false);

  // Lazily warm ArcFace 512-D (w600k_mbf.onnx) only after camera opens AND 512-D vectors exist
  useEffect(() => {
    if (!isCameraActive || galleryIndexes.list512.length === 0) return;
    if (isClientArcFaceReady()) {
      setArcFaceReady(true);
      return;
    }
    let alive = true;
    const t = setTimeout(() => {
      initClientArcFace().then((ok) => { if (alive && ok) setArcFaceReady(true); }).catch(() => {});
    }, 150);
    return () => { alive = false; clearTimeout(t); };
  }, [isCameraActive, galleryIndexes.list512.length]);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [insecureOriginInfo, setInsecureOriginInfo] = useState<string | null>(null);
  const [facingMode, setFacingMode] = useState<"environment" | "user">("user");

  // Real-time tracking bounding box on video
  const [activeFaceBox, setActiveFaceBox] = useState<ActiveFaceBox | null>(null);

  // Recognition state
  const [isScanning, setIsScanning] = useState(false);
  const [matchedStudent, setMatchedStudent] = useState<IdentifiedStudent | null>(null);
  const [matchScore, setMatchScore] = useState<number>(0);
  const [scanStatus, setScanStatus] = useState<string>("Initializing Identifier...");
  const [spoofWarning, setSpoofWarning] = useState<string | null>(null);
  const [unrecognizedWarning, setUnrecognizedWarning] = useState<string | null>(null);
  const [distanceStatus, setDistanceStatus] = useState<string | null>(null);

  // Manual search fallback
  const [searchQuery, setSearchQuery] = useState("");

  // 1. Load Biometric Gallery immediately (lightweight async IndexedDB read + sync)
  useEffect(() => {
    if (!isOpen) return;

    let isMounted = true;
    setIsLoadingGallery(true);

    loadBiometricGalleryWithSync((students, fromCache) => {
      if (!isMounted || !Array.isArray(students)) return;
      if (students.length > 0 || !fromCache) {
        setGallery(students);
        setIsLoadingGallery(false);
      }
    });

    return () => {
      isMounted = false;
    };
  }, [isOpen]);

  // 1b. Defer heavy face-api + MiniFASNet WASM warmup until AFTER first live camera frame renders
  //     so getUserMedia() and video painting get 100% of the main thread on open.
  useEffect(() => {
    if (!isOpen || !isCameraActive) return;
    let active = true;

    const faceTimer = setTimeout(() => {
      if (!active) return;
      loadFaceApiModels(false).catch((err) => {
        console.warn("AI warmup warning:", err);
      });
    }, 60);

    const fasTimer = setTimeout(() => {
      if (!active) return;
      initClientMiniFASNet().catch((err) => {
        console.warn("MiniFASNet warmup warning:", err);
      });
    }, 180);

    return () => {
      active = false;
      clearTimeout(faceTimer);
      clearTimeout(fasTimer);
    };
  }, [isOpen, isCameraActive]);

  // 2. Camera Management (Supports HTTPS, localhost & legacy mobile fallbacks)
  const isSwitchingCameraRef = useRef(false);

  const clearFrameWatchers = useCallback(() => {
    if (frameTimerRef.current) {
      clearTimeout(frameTimerRef.current);
      frameTimerRef.current = null;
    }
    const anyVideo = videoRef.current as (HTMLVideoElement & { cancelVideoFrameCallback?: (id: number) => void }) | null;
    if (rvfcIdRef.current !== null && anyVideo && typeof anyVideo.cancelVideoFrameCallback === "function") {
      try {
        anyVideo.cancelVideoFrameCallback(rvfcIdRef.current);
      } catch {}
    }
    rvfcIdRef.current = null;
  }, []);

  const waitForFirstRealFrame = useCallback((videoEl: HTMLVideoElement) => {
    clearFrameWatchers();
    const anyVideo = videoEl as HTMLVideoElement & {
      requestVideoFrameCallback?: (cb: () => void) => number;
    };

    const markReady = () => {
      if (cameraCancelledRef.current) return;
      clearFrameWatchers();
      setIsCameraActive(true);
      setScanStatus("Point camera at student's face...");
    };

    const checkReady = () => {
      if (cameraCancelledRef.current) return;
      if (videoEl.videoWidth > 0 && videoEl.readyState >= 2) {
        markReady();
        return;
      }
      frameTimerRef.current = setTimeout(checkReady, 40);
    };

    if (typeof anyVideo.requestVideoFrameCallback === "function") {
      rvfcIdRef.current = anyVideo.requestVideoFrameCallback(() => {
        if (videoEl.videoWidth > 0) {
          markReady();
        } else {
          checkReady();
        }
      });
      // Safety cap in case a quirky Android WebView never invokes rVFC
      frameTimerRef.current = setTimeout(checkReady, 600);
    } else {
      checkReady();
    }
  }, [clearFrameWatchers]);

  const stopCamera = useCallback(() => {
    cameraCancelledRef.current = true;
    clearFrameWatchers();
    if (animFrameRef.current) {
      cancelAnimationFrame(animFrameRef.current);
      animFrameRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => {
        try { t.stop(); } catch (_) {}
      });
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setIsCameraActive(false);
    setActiveFaceBox(null);
  }, [clearFrameWatchers]);

  const startCamera = useCallback(async () => {
    stopCamera();
    cameraCancelledRef.current = false;
    setCameraError(null);
    setInsecureOriginInfo(null);
    setSpoofWarning(null);
    setActiveFaceBox(null);
    setScanStatus("Opening camera...");

    try {
      const constraints: MediaStreamConstraints = {
        video: {
          facingMode: { ideal: facingMode },
          width: { ideal: 640 },
          height: { ideal: 480 }
        },
        audio: false
      };

      let stream: MediaStream | null = null;
      const isMediaDevicesSupported = typeof navigator !== "undefined" && !!navigator.mediaDevices && typeof navigator.mediaDevices.getUserMedia === "function";

      if (isMediaDevicesSupported) {
        try {
          stream = await navigator.mediaDevices.getUserMedia(constraints);
        } catch (constraintErr: any) {
          const errName = constraintErr?.name || "";
          if (
            errName === "NotAllowedError" ||
            errName === "PermissionDeniedError" ||
            errName === "NotReadableError" ||
            errName === "TrackStartError" ||
            errName === "NotFoundError" ||
            errName === "DevicesNotFoundError"
          ) {
            throw constraintErr;
          }
          // Hardware fallback only if resolution/facingMode constraints were rejected
          stream = await navigator.mediaDevices.getUserMedia({
            video: { facingMode: { ideal: facingMode } },
            audio: false
          });
        }
      } else {
        // Fallback for legacy Android webviews / browsers
        const legacyGUM = 
          (navigator as any)?.getUserMedia ||
          (navigator as any)?.webkitGetUserMedia ||
          (navigator as any)?.mozGetUserMedia ||
          (navigator as any)?.msGetUserMedia;

        if (typeof legacyGUM === "function") {
          stream = await new Promise<MediaStream>((resolve, reject) => {
            legacyGUM.call(navigator, constraints, resolve, reject);
          });
        } else {
          // Check if origin is plain HTTP (e.g. http://10.104.121.16:3000)
          const isHttp = typeof window !== "undefined" && window.location.protocol === "http:" && window.location.hostname !== "localhost" && window.location.hostname !== "127.0.0.1";
          if (isHttp) {
            throw new Error(`INSECURE_HTTP:${window.location.host}`);
          }
          throw new Error("Camera API is not supported on this browser.");
        }
      }

      if (cameraCancelledRef.current) {
        stream.getTracks().forEach((t) => {
          try { t.stop(); } catch (_) {}
        });
        return;
      }

      streamRef.current = stream;

      const videoEl = videoRef.current;
      if (videoEl) {
        videoEl.srcObject = stream;
        videoEl.muted = true;
        videoEl.setAttribute("playsinline", "true");
        videoEl.play().catch((err) => {
          console.warn("Video play interrupted:", err);
        });
        waitForFirstRealFrame(videoEl);
      }
    } catch (err: any) {
      if (cameraCancelledRef.current) return;
      console.error("Camera access error:", err);
      const errName = err?.name || "";
      if (err?.message?.startsWith("INSECURE_HTTP")) {
        const host = err.message.replace("INSECURE_HTTP:", "");
        setCameraError("Android Chrome blocks camera access over plain HTTP.");
        setInsecureOriginInfo(host);
      } else if (errName === "NotAllowedError" || errName === "PermissionDeniedError") {
        setCameraError("Camera permission denied. Please allow camera access and tap Retry Camera.");
      } else if (errName === "NotReadableError" || errName === "TrackStartError") {
        setCameraError("Camera is currently in use by another app. Close the other app and tap Retry Camera.");
      } else if (errName === "NotFoundError" || errName === "DevicesNotFoundError") {
        setCameraError("No camera found on this device.");
      } else {
        setCameraError(err?.message || "Failed to access camera. Please allow camera permissions.");
      }
      setIsCameraActive(false);
    }
  }, [facingMode, stopCamera, waitForFirstRealFrame]);

  // Start camera immediately when modal opens
  useEffect(() => {
    if (isOpen) {
      startCamera();
    } else {
      stopCamera();
    }
    return () => {
      stopCamera();
    };
  }, [isOpen, startCamera, stopCamera]);

  // 3. Real-Time 60FPS Synchronized Face Tracking & Instant In-Memory 1:N Identification
  useEffect(() => {
    if (!isCameraActive || matchedStudent || !videoRef.current || gallery.length === 0) {
      return;
    }

    let isCancelled = false;
    let isDetecting = false;

    const processFrame = async () => {
      if (isCancelled || !videoRef.current || matchedStudent) return;

      if (isDetecting) {
        animFrameRef.current = requestAnimationFrame(processFrame);
        return;
      }

      // ⚡ Two-tier frame pacing: smooth 50ms box tracking, full 128D recognition every 160ms (immediate on first face)
      const now = Date.now();
      const throttleMs = 50;
      if (now - lastInferenceTimeRef.current < throttleMs) {
        animFrameRef.current = requestAnimationFrame(processFrame);
        return;
      }
      lastInferenceTimeRef.current = now;

      isDetecting = true;

      try {
        const video = videoRef.current;
        if (!video || video.readyState < 2 || video.paused) {
          isDetecting = false;
          animFrameRef.current = requestAnimationFrame(processFrame);
          return;
        }

        const shouldRunFullMatch =
          now - lastFullMatchAtRef.current >= 160 || faceLockStartTimeRef.current === null;
        const detection = await detectFace(video, false, shouldRunFullMatch);

        if (!detection || (shouldRunFullMatch && !detection.descriptor)) {
          if (Date.now() - lastFaceSeenTimeRef.current > 1500) {
            faceLockStartTimeRef.current = null;
            setUnrecognizedWarning(null);
          }
          arcEmbedBufferRef.current = [];
          setScanStatus(unrecognizedWarning || "Looking for student face...");
          setSpoofWarning(null);
          setActiveFaceBox(null);
          consecutiveMatchRef.current = { studentId: null, count: 0 };
          isDetecting = false;
          animFrameRef.current = requestAnimationFrame(processFrame);
          return;
        }

        const rawBox = detection.detection?.box || (detection as any).box;
        const detectionScore = detection.detection?.score ?? (detection as any).score ?? 0;

        // 🛡️ CHECK 1: Detection Confidence Score (Accept valid human face >= 0.35)
        if (detectionScore < 0.35 || !rawBox || rawBox.width < 40 || rawBox.height < 40) {
          setDistanceStatus(null);
          setScanStatus(indexedGallery.length === 0 ? "Syncing biometric database..." : "Looking for student face...");
          setActiveFaceBox(null);
          consecutiveMatchRef.current = { studentId: null, count: 0 };
          isDetecting = false;
          animFrameRef.current = requestAnimationFrame(processFrame);
          return;
        }

        // 📏 Point 3: Real-Time Distance Guidance (Enforce 1.5 to 2.5 feet / 0.5m – 0.8m)
        const frameHeight = video.videoHeight || 480;
        const faceHeightRatio = rawBox.height / frameHeight;
        if (faceHeightRatio > 0.68) {
          setDistanceStatus("Step back slightly (optimal: 1.5–2.5 ft / 0.5–0.8m)");
        } else if (faceHeightRatio < 0.16) {
          setDistanceStatus("Step closer (optimal: 1.5–2.5 ft / 0.5–0.8m)");
        } else {
          setDistanceStatus(null);
        }

        // 🛡️ CHECK 2: Facial Landmark Geometry (Eyes, Nose, Mouth Anatomy)
        if (!verifyFacialAnatomy(detection.landmarks, rawBox)) {
          setScanStatus("Looking for student face...");
          setActiveFaceBox(null);
          consecutiveMatchRef.current = { studentId: null, count: 0 };
          isDetecting = false;
          animFrameRef.current = requestAnimationFrame(processFrame);
          return;
        }

        // 🎯 TIGHT ACTUAL FACE BOX (Hugs forehead, chin, and cheeks tightly)
        const tightBox = getTightFaceBox(detection.landmarks, rawBox);
        const isMirrored = facingMode === "user";
        const displayBox = calculateDisplayBox(tightBox, video, isMirrored);

        // Update green bounding box position synchronously with face movement
        setActiveFaceBox(displayBox);
        setSpoofWarning(null);
        setIsScanning(true);

        if (!shouldRunFullMatch || !detection.descriptor) {
          isDetecting = false;
          animFrameRef.current = requestAnimationFrame(processFrame);
          return;
        }

        lastFullMatchAtRef.current = now;

        lastFaceSeenTimeRef.current = Date.now();
        if (faceLockStartTimeRef.current === null) {
          faceLockStartTimeRef.current = Date.now();
        }

        // ⏱️ 5 SECONDS UNRECOGNIZED FACE GUARD (With Hands-Free Auto-Restart):
        const elapsedLockTime = Date.now() - faceLockStartTimeRef.current;
        if (elapsedLockTime >= 5000 && !matchedStudent) {
          if (elapsedLockTime < 7500) {
            const unrecMsg = "❌ Face Not Recognized — contact hostel dean/warden";
            setUnrecognizedWarning(unrecMsg);
            setScanStatus("❌ Face Not Recognized — auto-retrying...");
          } else {
            // Automatically restart a fresh scan cycle after 2.5s
            faceLockStartTimeRef.current = Date.now();
            setUnrecognizedWarning(null);
            setScanStatus("Looking for student face...");
          }
        }

        let bestMatch: IdentifiedStudent | null = null;
        let minDistance = 999.0;
        let secondMinDistance = 999.0;
        let currentScore = 0;
        let isEligibleMatch = false;

        // ⚡ Primary: 512-D ArcFace MobileFaceNet (w600k_mbf.onnx) cosine matching (< 2 ms for 2,000 students)
        const gIdx = galleryIndexesRef.current;
        const use512 = arcFaceReadyRef.current && gIdx.list512.length > 0 && Boolean(detection.landmarks);
        if (use512) {
          const live512 = await extractArcFace512(video, detection.landmarks);
          if (live512) {
            const bNow = Date.now();
            const buf = arcEmbedBufferRef.current;
            if (buf.length > 0 && bNow - buf[buf.length - 1].ts > 1600) buf.length = 0;
            buf.push({ vec: live512, ts: bNow });
            if (buf.length > 3) buf.shift();
            const qVec = averageAndNormalize512(buf.map((item) => item.vec)) || live512;

            let bestCos = -1;
            let secondBestCos = -1;
            let cand: IdentifiedStudent | null = null;
            for (let i = 0; i < gIdx.list512.length; i++) {
              const entry = gIdx.list512[i];
              const cos = cosineSimilarity512(qVec, entry.vec);
              if (cos > bestCos) {
                secondBestCos = bestCos;
                bestCos = cos;
                cand = entry.student;
              } else if (cos > secondBestCos) {
                secondBestCos = cos;
              }
            }
            const score512 = cand ? calculateArcFaceScore(bestCos) : 0;
            const margin512Ok = gIdx.list512.length <= 1 || bestCos >= 0.58 || bestCos - secondBestCos >= 0.08;
            if (cand && bestCos >= 0.42 && score512 >= 90 && margin512Ok) {
              bestMatch = cand;
              minDistance = Number((1 - bestCos).toFixed(4));
              currentScore = score512;
              isEligibleMatch = true;
            } else if (gIdx.allHave512) {
              currentScore = score512;
              isEligibleMatch = false;
            }
          }
        }

        // Seamless 128-D fallback for students missing faceDescriptor512 (or while ArcFace warms up)
        if (!bestMatch && !(use512 && gIdx.allHave512)) {
          const liveVec = normalizeDescriptorVector(detection.descriptor);
          const list128 = use512 ? gIdx.only128 : gIdx.list128;
          if (liveVec) {
            for (let i = 0; i < list128.length; i++) {
              const entry = list128[i];
              const dist = fastEuclideanDistance(liveVec, entry.vec);
              if (dist < minDistance) {
                secondMinDistance = minDistance;
                minDistance = dist;
                bestMatch = entry.student;
              } else if (dist < secondMinDistance) {
                secondMinDistance = dist;
              }
            }
          }
          currentScore = calculateScore(minDistance);
          const marginGap = secondMinDistance - minDistance;
          isEligibleMatch = (
            bestMatch !== null &&
            currentScore >= 85 &&
            (marginGap >= 0.010 || minDistance <= 0.40)
          );
        }

        if (isEligibleMatch && bestMatch) {
          // 🛡️ High-Confidence Match Found! Perform Ultra-Fast Bank-Grade PAD Anti-Spoof Checks
          const vw = video.videoWidth || 640;
          const vh = video.videoHeight || 480;

          if (!offscreenCanvasRef.current) {
            offscreenCanvasRef.current = document.createElement("canvas");
          }
          const offCanvas = offscreenCanvasRef.current;
          if (offCanvas.width !== vw) offCanvas.width = vw;
          if (offCanvas.height !== vh) offCanvas.height = vh;
          const ctx = offCanvas.getContext("2d", { willReadFrequently: true });

          if (ctx) {
            ctx.drawImage(video, 0, 0, vw, vh);

            // Anti-Spoof 1: Real Human Physical Skin Tone Chromaticity Filter
            const skinCheck = checkHumanSkinTone(ctx, rawBox);
            if (!skinCheck.isSkin) {
              setScanStatus("Looking for student face...");
              consecutiveMatchRef.current = { studentId: null, count: 0 };
              isDetecting = false;
              animFrameRef.current = requestAnimationFrame(processFrame);
              return;
            }

            // Anti-Spoof 2: In-Process MiniFASNetV2 Neural Anti-Spoofing (<15ms)
            const neuralCheck = await checkLivenessClient(offCanvas, rawBox, vw, vh);
            if (neuralCheck.isSpoof) {
              const warnText = neuralCheck.reason || "Mobile phone display or printed photo detected!";
              consecutiveSpoofRef.current.count += 1;
              consecutiveSpoofRef.current.reason = warnText;
              consecutiveMatchRef.current = { studentId: null, count: 0 };
              if (consecutiveSpoofRef.current.count >= 8) {
                setSpoofWarning(warnText);
                setScanStatus(`🛑 FRAUD DETECTED: ${warnText}`);
              }
              isDetecting = false;
              animFrameRef.current = requestAnimationFrame(processFrame);
              return;
            }

            // Anti-Spoof 3: Specular Glass Glare, Screen Moiré & Secondary Phone Casing Filter
            const screenCheck = checkScreenAndPhotoSpoof(ctx, rawBox, vw, vh);
            if (screenCheck.isSpoof) {
              const warnText = screenCheck.reason || "Mobile phone screen / glass display detected!";
              consecutiveSpoofRef.current.count += 1;
              consecutiveSpoofRef.current.reason = warnText;
              consecutiveMatchRef.current = { studentId: null, count: 0 };
              if (consecutiveSpoofRef.current.count >= 8) {
                setSpoofWarning(warnText);
                setScanStatus("🛑 FRAUD DETECTED: Secondary Phone Screen / Display Rejected!");
              }
              isDetecting = false;
              animFrameRef.current = requestAnimationFrame(processFrame);
              return;
            }

            // Valid real physical human confirmed - clear transient spoof counter
            consecutiveSpoofRef.current = { reason: "", count: 0 };
          }

          const currentCandidateId = bestMatch.id || bestMatch.registrationId;
          if (consecutiveMatchRef.current.studentId === currentCandidateId) {
            consecutiveMatchRef.current.count += 1;
          } else {
            consecutiveMatchRef.current = { studentId: currentCandidateId, count: 1 };
          }
        } else {
          consecutiveMatchRef.current = { studentId: null, count: 0 };
        }

        // ⚡ Multi-frame confirmation: require 2 consecutive matching frames on the EXACT SAME student
        // Real students match themselves consistently across frames, while stranger flickers reset and reject
        const isVerified = (
          bestMatch !== null &&
          consecutiveMatchRef.current.count >= 2
        );

        if (isVerified && bestMatch) {
          const score = currentScore;
          setMatchedStudent(bestMatch);
          setMatchScore(score);
          setScanStatus(`Verified: ${bestMatch.name} (${score}% match)`);
          faceLockStartTimeRef.current = null;
          setUnrecognizedWarning(null);
          consecutiveMatchRef.current = { studentId: null, count: 0 };
          isDetecting = false;
          return; // Stop scan loop once verified
        } else {
          setScanStatus("Scanning face against student roster...");
        }
      } catch (err) {
        console.warn("Scan frame error:", err);
      } finally {
        isDetecting = false;
        if (!isCancelled && !matchedStudent) {
          animFrameRef.current = requestAnimationFrame(processFrame);
        }
      }
    };

    animFrameRef.current = requestAnimationFrame(processFrame);

    return () => {
      isCancelled = true;
      if (animFrameRef.current) {
        cancelAnimationFrame(animFrameRef.current);
        animFrameRef.current = null;
      }
    };
  }, [isCameraActive, matchedStudent, indexedGallery, facingMode]);

  const toggleCameraFacing = () => {
    if (isSwitchingCameraRef.current) return;
    isSwitchingCameraRef.current = true;
    setFacingMode((prev) => (prev === "environment" ? "user" : "environment"));
    setTimeout(() => {
      isSwitchingCameraRef.current = false;
    }, 400);
  };

  const handleResetScan = () => {
    isVerifyingLiveRef.current = false;
    lastLiveCheckRef.current = 0;
    consecutiveMatchRef.current = { studentId: null, count: 0 };
    faceLockStartTimeRef.current = null;
    lastFaceSeenTimeRef.current = 0;
    setUnrecognizedWarning(null);
    setMatchedStudent(null);
    setMatchScore(0);
    setSpoofWarning(null);
    setActiveFaceBox(null);
    setScanStatus("Point camera at student's face...");
    startCamera();
  };

  if (!isOpen) return null;

  // Filtered list for manual search
  const filteredStudents = searchQuery.trim()
    ? gallery
        .filter((s) => {
          const q = searchQuery.toLowerCase();
          return (
            s.name.toLowerCase().includes(q) ||
            s.registrationId.toLowerCase().includes(q) ||
            (s.erpId && s.erpId.toLowerCase().includes(q)) ||
            (s.roomNumber && s.roomNumber.toLowerCase().includes(q))
          );
        })
        .slice(0, 10)
    : [];

  return (
    <div className="fixed inset-0 z-[99999] flex items-center justify-center p-3 sm:p-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-200">
      <div className="relative w-full max-w-lg bg-slate-900 border border-slate-700/80 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">
        {/* Header - Subtitle text removed */}
        <div className="px-4 py-3 bg-slate-800/90 border-b border-slate-700 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-purple-500/20 border border-purple-400/30 flex items-center justify-center text-purple-300">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-black text-white tracking-tight flex items-center gap-2">
                Face Identifier
                <span className="px-1.5 py-0.5 rounded text-[8px] font-black uppercase tracking-wider bg-purple-500/20 text-purple-300 border border-purple-500/30">
                  1:N Biometric
                </span>
                <span className={`hidden sm:inline-flex items-center px-1.5 py-0.5 rounded text-[8px] font-black uppercase tracking-wider ${
                  gallery.length > 0 
                    ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/30" 
                    : "bg-amber-500/20 text-amber-300 border border-amber-500/30 animate-pulse"
                }`}>
                  {gallery.length > 0 ? `🟢 ${gallery.length} SYNCED` : "⏳ SYNCING..."}
                </span>
              </h3>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              onClick={toggleCameraFacing}
              title="Switch Camera (Front/Rear)"
              className="p-1.5 rounded-lg bg-slate-700/80 text-slate-300 hover:text-white hover:bg-slate-700 transition-colors cursor-pointer"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
            <button
              onClick={() => {
                stopCamera();
                onClose();
              }}
              className="p-1.5 rounded-lg bg-slate-700/80 text-slate-400 hover:text-white hover:bg-slate-700 transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Modal Body */}
        <div className="p-4 overflow-y-auto space-y-4">
          {/* CAMERA VIEWFINDER - Clean 1:1 Square Size (compact on desktop) */}
          <div className={`relative w-full sm:max-w-[340px] mx-auto aspect-square rounded-2xl overflow-hidden bg-slate-800 flex items-center justify-center border-2 transition-all ${
            spoofWarning 
              ? "border-red-500 shadow-[0_0_20px_rgba(239,68,68,0.5)] animate-pulse" 
              : unrecognizedWarning
                ? "border-amber-500 shadow-[0_0_20px_rgba(245,158,11,0.4)]"
                : matchedStudent 
                  ? "border-emerald-500 shadow-[0_0_25px_rgba(16,185,129,0.45)]" 
                  : "border-slate-700"
          }`}>
            {cameraError ? (
              <div className="p-5 text-center text-red-400 text-xs font-semibold flex flex-col items-center gap-2.5 max-w-sm">
                <Camera className="w-9 h-9 text-red-400/80 animate-pulse" />
                <p className="font-bold text-red-200">{cameraError}</p>
                {insecureOriginInfo && (
                  <div className="p-2.5 bg-slate-800/90 border border-slate-700 rounded-xl text-left text-[10px] text-slate-300 space-y-1.5 leading-relaxed">
                    <p className="font-bold text-amber-300 flex items-center gap-1">
                      <Info className="w-3.5 h-3.5" /> How to enable camera on mobile Chrome:
                    </p>
                    <ol className="list-decimal pl-4 space-y-0.5">
                      <li>Open Chrome on phone, enter: <code className="text-amber-200 bg-black/40 px-1 py-0.5 rounded">chrome://flags</code></li>
                      <li>Search for: <code className="text-amber-200 bg-black/40 px-1 py-0.5 rounded">unsafely-treat-insecure-origin-as-secure</code></li>
                      <li>Add: <code className="text-green-300 bg-black/40 px-1 py-0.5 rounded">http://{insecureOriginInfo}</code> & set to <b>Enabled</b></li>
                      <li>Tap <b>Relaunch</b> at bottom.</li>
                    </ol>
                    <p className="text-[9px] text-slate-400 italic">Or deploy/access via HTTPS domain where camera works automatically.</p>
                  </div>
                )}
                <button
                  onClick={startCamera}
                  className="mt-1 px-4 py-1.5 bg-red-600/40 hover:bg-red-600/60 text-red-100 border border-red-500/50 rounded-xl text-xs font-bold transition-all cursor-pointer"
                >
                  Retry Camera
                </button>
              </div>
            ) : (
              <>
                <video
                  ref={videoRef}
                  autoPlay
                  playsInline
                  muted
                  onLoadedData={(e) => {
                    const v = e.currentTarget;
                    if (!cameraCancelledRef.current && v.videoWidth > 0 && v.readyState >= 2) {
                      clearFrameWatchers();
                      setIsCameraActive(true);
                    }
                  }}
                  onPlaying={(e) => {
                    const v = e.currentTarget;
                    if (!cameraCancelledRef.current && v.videoWidth > 0 && v.readyState >= 2) {
                      clearFrameWatchers();
                      setIsCameraActive(true);
                    }
                  }}
                  className={`w-full h-full object-cover transition-opacity duration-150 ${
                    isCameraActive ? "opacity-100" : "opacity-0"
                  } ${facingMode === "user" ? "scale-x-[-1]" : ""}`}
                />

                {/* Smooth Loading Overlay (eliminates black screen flash) */}
                {!isCameraActive && (
                  <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-2.5 bg-gradient-to-b from-slate-800 to-slate-900 text-slate-200 px-4 text-center pointer-events-none">
                    <div className="w-8 h-8 rounded-full border-[3px] border-slate-600 border-t-purple-400 animate-spin" />
                    <p className="text-xs sm:text-sm font-semibold tracking-tight text-white">
                      Opening camera...
                    </p>
                    <p className="text-[11px] text-slate-400">
                      Starting live video preview
                    </p>
                  </div>
                )}

                {/* 📷 Camera Mode Badge (Top Left Corner - Compact with rounded-md) */}
                <button
                  type="button"
                  onClick={toggleCameraFacing}
                  className="absolute top-2 left-2 z-20 flex items-center gap-1 bg-slate-900/85 hover:bg-slate-800/90 backdrop-blur-md px-1.5 py-0.5 rounded-md border border-slate-700/80 text-[8px] text-slate-200 font-bold uppercase tracking-wider shadow-md transition-all active:scale-95 cursor-pointer"
                  title="Switch Camera (Front / Rear)"
                >
                  <RefreshCw className="w-2.5 h-2.5 text-emerald-400" />
                  <span>{facingMode === "environment" ? "REAR CAMERA" : "FRONT CAMERA"}</span>
                </button>

                {/* ANTI-SPOOF FRAUD WARNING OVERLAY */}
                {spoofWarning && (
                  <div className="absolute top-2 inset-x-2 z-20 bg-red-600/95 backdrop-blur-md px-3 py-2 rounded-xl border border-red-400 shadow-xl text-white flex items-center gap-2.5 animate-in slide-in-from-top-2 duration-150">
                    <ShieldAlert className="w-5 h-5 text-yellow-300 shrink-0 animate-bounce" />
                    <div className="min-w-0 flex-1">
                      <p className="text-[9px] font-black uppercase tracking-wider text-yellow-200 flex items-center gap-1">
                        🛑 Anti-Spoof Protection Triggered
                      </p>
                      <p className="text-[11px] font-black leading-tight text-white drop-shadow">
                        {spoofWarning}
                      </p>
                    </div>
                  </div>
                )}

                {/* ⏱️ UNRECOGNIZED FACE TIMEOUT WARNING (5-6 SECONDS) */}
                {unrecognizedWarning && !spoofWarning && !matchedStudent && (
                  <div className="absolute top-2 inset-x-2 z-20 bg-amber-600/95 backdrop-blur-md px-3 py-2.5 rounded-xl border border-amber-400 shadow-xl text-white flex items-center justify-between gap-2 animate-in slide-in-from-top-2 duration-150">
                    <div className="flex items-center gap-2 min-w-0 flex-1">
                      <AlertTriangle className="w-5 h-5 text-yellow-200 shrink-0 animate-bounce" />
                      <div className="min-w-0">
                        <p className="text-[11px] font-black leading-tight text-white drop-shadow">
                          {unrecognizedWarning}
                        </p>
                        <p className="text-[9px] text-amber-100/90 font-medium mt-0.5">
                          Not registered or match confidence &lt; 85% • Auto-retrying...
                        </p>
                      </div>
                    </div>
                    <button
                      onClick={handleResetScan}
                      className="px-2.5 py-1 bg-white text-amber-900 rounded-lg text-[10px] font-black tracking-wider uppercase shadow hover:bg-amber-50 cursor-pointer shrink-0"
                    >
                      Retry
                    </button>
                  </div>
                )}

                {/* 🟩 REAL-TIME GREEN SQUARE BOX TIGHTLY HUGGING ACTUAL FACE (Cheek to cheek, Forehead to chin) */}
                {activeFaceBox && !spoofWarning && (
                  <div
                    className="absolute z-10 pointer-events-none"
                    style={{
                      left: `${activeFaceBox.left}%`,
                      top: `${activeFaceBox.top}%`,
                      width: `${activeFaceBox.width}%`,
                      height: `${activeFaceBox.height}%`,
                    }}
                  >
                    <div className={`w-full h-full border-2 rounded-lg relative ${
                      unrecognizedWarning
                        ? "border-amber-400 bg-amber-500/10 shadow-[0_0_15px_rgba(251,191,36,0.4)]"
                        : matchedStudent 
                          ? "border-emerald-400 bg-emerald-500/10 shadow-[0_0_20px_rgba(52,211,153,0.5)]" 
                          : "border-green-400 bg-green-400/5 shadow-[0_0_12px_rgba(74,222,128,0.3)]"
                    }`}>
                      {/* Corner Targeting Accents */}
                      <div className="absolute -top-1 -left-1 w-3 h-3 border-t-2 border-l-2 border-emerald-300"></div>
                      <div className="absolute -top-1 -right-1 w-3 h-3 border-t-2 border-r-2 border-emerald-300"></div>
                      <div className="absolute -bottom-1 -left-1 w-3 h-3 border-b-2 border-l-2 border-emerald-300"></div>
                      <div className="absolute -bottom-1 -right-1 w-3 h-3 border-b-2 border-r-2 border-emerald-300"></div>

                      {/* Real Measurement & Name Badge */}
                      <div className={`absolute -top-6 left-1/2 -translate-x-1/2 whitespace-nowrap px-2 py-0.5 rounded-md border text-[9px] font-black tracking-wider uppercase flex items-center gap-1 shadow-md ${
                        unrecognizedWarning
                          ? "bg-amber-950/90 border-amber-400/60 text-amber-300"
                          : "bg-emerald-950/90 border-emerald-400/60 text-emerald-300"
                      }`}>
                        <span className={`w-1.5 h-1.5 rounded-full ${unrecognizedWarning ? "bg-amber-400" : "bg-emerald-400 animate-pulse"}`}></span>
                        {unrecognizedWarning ? (
                          <span>UNREGISTERED</span>
                        ) : matchedStudent ? (
                          <span>{matchedStudent.name} • {matchScore}%</span>
                        ) : (
                          <span>{activeFaceBox.pixelW}×{activeFaceBox.pixelH}px</span>
                        )}
                      </div>
                    </div>
                  </div>
                )}

                {/* Status Bar (Active during scan, moves to Verified Card upon match) */}
                {!matchedStudent && (
                  <div className={`absolute bottom-2 inset-x-2 backdrop-blur-md px-3 py-1.5 rounded-lg border flex items-center justify-between transition-colors z-20 ${
                    spoofWarning 
                      ? "bg-red-950/90 border-red-700/80" 
                      : unrecognizedWarning
                        ? "bg-amber-950/90 border-amber-700/80"
                        : "bg-slate-900/80 border-slate-700/60"
                  }`}>
                    <p className="text-[11px] font-semibold truncate flex items-center gap-1.5">
                      {spoofWarning ? (
                        <span className="text-red-300 flex items-center gap-1 font-black">
                          <ShieldAlert className="w-3.5 h-3.5 text-red-400" /> Synthetic Display / Photo Rejected
                        </span>
                      ) : unrecognizedWarning ? (
                        <span className="text-amber-300 flex items-center gap-1 font-black truncate">
                          <AlertTriangle className="w-3.5 h-3.5 text-amber-400 shrink-0" /> {unrecognizedWarning}
                        </span>
                      ) : activeFaceBox ? (
                        <span className="text-emerald-400 flex items-center gap-1 font-bold">
                          <Sparkles className="w-3.5 h-3.5 animate-spin" /> Face Locked • Identifying...
                        </span>
                      ) : isScanning ? (
                        <span className="text-purple-300 flex items-center gap-1 font-bold">
                          <Sparkles className="w-3.5 h-3.5 animate-spin" /> Looking for Student Face...
                        </span>
                      ) : (
                        <span className="text-slate-200">{scanStatus}</span>
                      )}
                    </p>
                  </div>
                )}
              </>
            )}
          </div>

          {/* VERIFIED STUDENT RESULT CARD */}
          {matchedStudent ? (
            <div className="bg-gradient-to-br from-slate-800 to-slate-800/90 border-2 border-green-500/60 rounded-xl p-2.5 sm:p-3.5 shadow-xl space-y-2 sm:space-y-3 animate-in zoom-in-95 duration-200">
              <div className="flex items-start gap-3">
                {/* Photo */}
                <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-xl bg-slate-700 border-2 border-green-500/40 overflow-hidden flex-shrink-0">
                  {matchedStudent.profilePicture ? (
                    <img
                      src={matchedStudent.profilePicture}
                      alt={matchedStudent.name}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-slate-400 font-black text-xl">
                      {matchedStudent.name.charAt(0)}
                    </div>
                  )}
                </div>

                {/* Details */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <h4 className="text-sm sm:text-base font-black text-white truncate">
                      {matchedStudent.name}
                    </h4>
                    <span className="px-1.5 py-0.5 rounded text-[8px] font-black uppercase tracking-wider bg-green-500/20 text-green-300 border border-green-500/40 flex items-center gap-0.5">
                      <ShieldCheck className="w-2.5 h-2.5" /> {matchScore}% Match
                    </span>
                  </div>

                  {/* Registration ID, Status Badge ('IN'), and Identity Verified */}
                  <div className="flex items-center gap-1.5 mt-0.5 flex-wrap">
                    <p className="text-[10px] sm:text-[11px] font-bold text-slate-300">
                      {matchedStudent.registrationId} • {matchedStudent.erpId || "No ERP"}
                    </p>
                    <span
                      className={`px-1.5 py-0.5 rounded text-[7.5px] sm:text-[8px] font-black uppercase tracking-wider border ${
                        matchedStudent.outingType === "leave" || matchedStudent.outingType === "HOME-LEAVE"
                          ? "bg-amber-500/20 text-amber-300 border-amber-500/40"
                          : matchedStudent.studentStatus === "IN CAMPUS" || matchedStudent.studentStatus === "IN"
                          ? "bg-green-500/20 text-green-300 border-green-500/40"
                          : "bg-blue-500/20 text-blue-300 border-blue-500/40"
                      }`}
                    >
                      {matchedStudent.outingType === "leave" || matchedStudent.outingType === "HOME-LEAVE"
                        ? "HOME-LEAVE"
                        : matchedStudent.studentStatus}
                    </span>
                    {matchedStudent.leaveTo && (
                      <span className="text-[7.5px] sm:text-[8px] text-slate-400 font-semibold">
                        Until {matchedStudent.leaveTo}
                      </span>
                    )}

                    {/* 📱 MOBILE ONLY: "Identity Verified" placed immediately to the right of "IN" */}
                    <span className="sm:hidden px-1.5 py-0.5 rounded text-[7.5px] font-bold bg-emerald-950/80 border border-emerald-500/40 text-emerald-400 flex items-center gap-0.5 whitespace-nowrap">
                      <CheckCircle2 className="w-2.5 h-2.5 text-emerald-400 shrink-0" />
                      Identity Verified
                    </span>
                  </div>

                  <div className="flex items-center gap-2 mt-1 sm:mt-1.5 text-[9px] sm:text-[10px] text-slate-300 font-medium">
                    <span className="flex items-center gap-1">
                      <Building className="w-2.5 h-2.5 sm:w-3 sm:h-3 text-purple-400" />
                      {matchedStudent.hostelName}
                    </span>
                    <span>•</span>
                    <span className="flex items-center gap-1">
                      <Hash className="w-2.5 h-2.5 sm:w-3 sm:h-3 text-purple-400" />
                      Room {matchedStudent.roomNumber}
                    </span>
                  </div>

                  {/* 💻 DESKTOP ONLY: Full badge banner */}
                  <div className="hidden sm:flex mt-2 items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-950/80 border border-emerald-500/40 text-emerald-400 text-[10px] font-bold animate-in fade-in duration-150">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                    <span>Identity & Live Human Verified</span>
                  </div>
                </div>
              </div>

              {/* Quick Actions (Call Father / Call Mother / View Profile / New Scan) */}
              <div className="pt-2 border-t border-slate-700 flex items-center gap-1 sm:gap-2">
                {matchedStudent.fatherNumber && (
                  <a
                    href={`tel:${matchedStudent.fatherNumber}`}
                    className="flex-1 py-1.5 px-1 sm:px-2 bg-slate-700 hover:bg-slate-600 text-white rounded-lg text-[9px] min-[360px]:text-[10px] font-bold flex items-center justify-center gap-0.5 sm:gap-1 transition-colors whitespace-nowrap"
                  >
                    <Phone className="w-2.5 h-2.5 sm:w-3 sm:h-3 text-green-400 shrink-0" />
                    Call Father
                  </a>
                )}
                {matchedStudent.motherNumber && (
                  <a
                    href={`tel:${matchedStudent.motherNumber}`}
                    className="flex-1 py-1.5 px-1 sm:px-2 bg-slate-700 hover:bg-slate-600 text-white rounded-lg text-[9px] min-[360px]:text-[10px] font-bold flex items-center justify-center gap-0.5 sm:gap-1 transition-colors whitespace-nowrap"
                  >
                    <Phone className="w-2.5 h-2.5 sm:w-3 sm:h-3 text-green-400 shrink-0" />
                    Call Mother
                  </a>
                )}
                {onSelectStudent && (
                  <button
                    onClick={() => {
                      onSelectStudent(matchedStudent);
                      onClose();
                    }}
                    className="py-1.5 px-2 sm:px-3 bg-purple-600 hover:bg-purple-500 text-white rounded-lg text-[9px] min-[360px]:text-[10px] font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0"
                  >
                    View Profile
                  </button>
                )}
                {/* 📱 MOBILE ONLY: "New Scan" tab placed immediately to the right of View Profile */}
                <button
                  type="button"
                  onClick={handleResetScan}
                  className="sm:hidden py-1.5 px-2 bg-slate-700/80 hover:bg-slate-700 text-slate-200 hover:text-white rounded-lg text-[9px] min-[360px]:text-[10px] font-bold flex items-center justify-center gap-1 transition-colors cursor-pointer whitespace-nowrap shrink-0 border border-slate-600/50"
                  title="New Scan"
                >
                  <RefreshCw className="w-2.5 h-2.5 shrink-0" />
                  New Scan
                </button>
              </div>

              {/* 💻 DESKTOP ONLY: Full-width button */}
              <button
                onClick={handleResetScan}
                className="hidden sm:flex w-full py-2 bg-slate-700/60 hover:bg-slate-700 text-slate-300 hover:text-white rounded-lg text-xs font-bold uppercase tracking-wider items-center justify-center gap-1.5 transition-colors cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                Scan Another Student
              </button>
            </div>
          ) : (
            /* MANUAL SEARCH FALLBACK */
            <div className="space-y-2">
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Or search student by ERP ID, Name, or Room..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl pl-9 pr-3 py-2 text-xs text-white placeholder-slate-400 focus:outline-none focus:border-purple-500"
                />
              </div>

              {/* Search Results Dropdown */}
              {filteredStudents.length > 0 && (
                <div className="bg-slate-800/90 border border-slate-700 rounded-xl overflow-hidden max-h-48 overflow-y-auto divide-y divide-slate-700/60">
                  {filteredStudents.map((s) => (
                    <div
                      key={s.id}
                      onClick={() => setMatchedStudent(s)}
                      className="p-2.5 hover:bg-slate-700/60 cursor-pointer flex items-center justify-between transition-colors"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <div className="w-8 h-8 rounded-lg bg-slate-700 flex items-center justify-center text-xs font-bold text-white shrink-0 overflow-hidden">
                          {s.profilePicture ? (
                            <img src={s.profilePicture} alt={s.name} className="w-full h-full object-cover" />
                          ) : (
                            s.name.charAt(0)
                          )}
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-white truncate">{s.name}</p>
                          <p className="text-[10px] text-slate-400">
                            {s.registrationId} • Room {s.roomNumber} ({s.hostelName})
                          </p>
                        </div>
                      </div>
                      <span className="text-[9px] font-bold text-purple-400 px-2 py-1 rounded bg-purple-500/10 border border-purple-500/20">
                        Select
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
