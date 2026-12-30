import path from "path";
import { createCanvas, loadImage } from "canvas";

let ortModule: any = null;
function getOrt() {
  if (!ortModule) {
    const mod = require("onnxruntime-node");
    ortModule = mod.InferenceSession ? mod : mod.default || mod;
  }
  return ortModule;
}

const ARCFACE_REF_PTS: ReadonlyArray<[number, number]> = [
  [38.2946, 51.6963],
  [73.5318, 51.5014],
  [56.0252, 71.7366],
  [41.5493, 92.3655],
  [70.7299, 92.2041],
];
const REF_CX = ARCFACE_REF_PTS.reduce((s, p) => s + p[0], 0) / 5;
const REF_CY = ARCFACE_REF_PTS.reduce((s, p) => s + p[1], 0) / 5;

interface GlobalArcFaceState {
  session: any;
  loadingPromise: Promise<any> | null;
  lastUsedAt: number;
  cleanupTimer?: any;
}

const g = globalThis as unknown as { __serverArcFace?: GlobalArcFaceState };
if (!g.__serverArcFace) {
  g.__serverArcFace = { session: null, loadingPromise: null, lastUsedAt: 0 };
}

function scheduleCleanup() {
  const state = g.__serverArcFace!;
  if (state.cleanupTimer) clearTimeout(state.cleanupTimer);
  const THIRTY_MINUTES = 30 * 60 * 1000;
  state.cleanupTimer = setTimeout(() => {
    if (state.session) {
      Promise.resolve(state.session.release?.()).catch(() => {});
      state.session = null;
      state.loadingPromise = null;
      state.lastUsedAt = 0;
      state.cleanupTimer = null;
    }
  }, THIRTY_MINUTES);
  if (typeof state.cleanupTimer?.unref === "function") {
    state.cleanupTimer.unref();
  }
}

async function getSession() {
  const state = g.__serverArcFace!;
  if (state.session) return state.session;
  if (state.loadingPromise) return state.loadingPromise;

  state.loadingPromise = (async () => {
    const modelPath = path.join(process.cwd(), "public", "models", "w600k_mbf.onnx");
    const sess = await getOrt().InferenceSession.create(modelPath, {
      intraOpNumThreads: 2,
    });
    state.session = sess;
    console.log("[Server ArcFace] w600k_mbf.onnx (512-D) loaded into memory.");
    return sess;
  })();

  try {
    return await state.loadingPromise;
  } catch (err) {
    state.loadingPromise = null;
    throw err;
  }
}

function solveSimilarity5pt(srcPts: Array<[number, number]>) {
  let scx = 0, scy = 0;
  for (let i = 0; i < 5; i++) {
    scx += srcPts[i][0];
    scy += srcPts[i][1];
  }
  scx /= 5;
  scy /= 5;

  let denom = 0;
  let sumDot = 0;
  let sumCross = 0;
  for (let i = 0; i < 5; i++) {
    const sx = srcPts[i][0] - scx;
    const sy = srcPts[i][1] - scy;
    const dx = ARCFACE_REF_PTS[i][0] - REF_CX;
    const dy = ARCFACE_REF_PTS[i][1] - REF_CY;
    denom += sx * sx + sy * sy;
    sumDot += sx * dx + sy * dy;
    sumCross += sx * dy - sy * dx;
  }
  if (denom < 1e-6) return null;
  const a = sumDot / denom;
  const b = sumCross / denom;
  return {
    a,
    b,
    tx: REF_CX - (a * scx - b * scy),
    ty: REF_CY - (b * scx + a * scy),
  };
}

function isValidFivePoints(raw: any): raw is Array<[number, number]> {
  return (
    Array.isArray(raw) &&
    raw.length === 5 &&
    raw.every(
      (pt: any) =>
        Array.isArray(pt) &&
        pt.length === 2 &&
        typeof pt[0] === "number" &&
        typeof pt[1] === "number" &&
        Number.isFinite(pt[0]) &&
        Number.isFinite(pt[1])
    )
  );
}

/**
 * Computes cosine similarity between two L2-normalized 512-D ArcFace vectors.
 */
export function cosineSimilarity512Server(a: number[] | Float32Array, b: number[] | Float32Array): number {
  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < 512; i++) {
    const x = Number(a[i]);
    const y = Number(b[i]);
    dot += x * y;
    normA += x * x;
    normB += y * y;
  }
  const denom = Math.sqrt(normA * normB);
  return denom > 1e-12 ? dot / denom : -1;
}

/**
 * Calibrated 1:1 ArcFace score for student self-attendance:
 * - cos >= 0.42 -> 90% - 100% (high-confidence genuine match)
 * - 0.40 <= cos < 0.42 -> 85% - 89% (genuine match under tough lighting)
 * - 0.34 <= cos < 0.40 -> 60% - 84% (uncertain / rejected)
 * - cos < 0.34 -> 0% - 59% (mismatch / rejected)
 */
export function calculateArcFace1to1Score(cos: number): number {
  if (cos >= 0.42) {
    return Math.round(90 + Math.min(1, (cos - 0.42) / 0.35) * 10);
  }
  if (cos >= 0.40) {
    return Math.round(85 + ((cos - 0.40) / 0.02) * 4);
  }
  if (cos >= 0.34) {
    return Math.round(60 + ((cos - 0.34) / 0.06) * 24);
  }
  return Math.max(0, Math.round(Math.max(0, cos / 0.34) * 59));
}

/**
 * Way 2 1:1 Server-Side Verification for student self-attendance:
 * - Extracts 512-D ArcFace directly from the live selfie photo on Railway (tamper-proof, 0 MB phone download).
 * - Returns null if student has no 512-D vector or keypoints are absent so caller falls back cleanly to 128-D.
 */
export async function verifyArcFace512MatchServer(
  liveImage: string,
  referenceDescriptor512: any,
  fivePoints: any,
  srcCanvasDims?: { width: number; height: number } | null,
  minCosine: number = 0.40
): Promise<{ isMatch: boolean; matchScore: number; cosine: number; distance: number } | null> {
  if (!Array.isArray(referenceDescriptor512) || referenceDescriptor512.length !== 512) return null;
  if (!isValidFivePoints(fivePoints)) return null;

  const live512 = await extractArcFace512Server(liveImage, fivePoints, srcCanvasDims);
  if (!live512 || live512.length !== 512) return null;

  const cos = cosineSimilarity512Server(live512, referenceDescriptor512);
  const matchScore = calculateArcFace1to1Score(cos);
  return {
    isMatch: cos >= minCosine && matchScore >= 85,
    matchScore,
    cosine: Number(cos.toFixed(4)),
    distance: Number((1 - cos).toFixed(4)),
  };
}

/**
 * Extracts an L2-normalized 512-D ArcFace MobileFaceNet embedding on Railway server
 * using pre-detected 5-point landmarks from the client (0 extra detection cost, <25 ms).
 * Never throws: returns null on any error so enrollment/retake stays 100% reliable.
 */
export async function extractArcFace512Server(
  imageDataOrUrl: string,
  fivePoints: any,
  srcCanvasDims?: { width: number; height: number } | null
): Promise<number[] | null> {
  if (!imageDataOrUrl || typeof imageDataOrUrl !== "string") return null;
  if (!isValidFivePoints(fivePoints)) return null;

  let srcCanvas: any = null;
  let alignCanvas: any = null;
  let inputTensor: any = null;
  let outputs: Record<string, any> | null = null;

  try {
    const state = g.__serverArcFace!;
    state.lastUsedAt = Date.now();
    const session = await getSession();
    scheduleCleanup();

    let imgBuf: Buffer;
    if (imageDataOrUrl.startsWith("data:")) {
      const idx = imageDataOrUrl.indexOf(",");
      if (idx === -1) return null;
      imgBuf = Buffer.from(imageDataOrUrl.slice(idx + 1), "base64");
    } else if (imageDataOrUrl.startsWith("http://") || imageDataOrUrl.startsWith("https://")) {
      const res = await fetch(imageDataOrUrl, { signal: AbortSignal.timeout(15000) });
      if (!res.ok) return null;
      imgBuf = Buffer.from(await res.arrayBuffer());
    } else {
      return null;
    }

    const img = await loadImage(imgBuf);
    if (!img.width || !img.height) return null;

    // Rescale 5 keypoints if client ran detection on a normalized canvas (e.g. max 640px)
    const sx = srcCanvasDims?.width && srcCanvasDims.width > 0 ? img.width / srcCanvasDims.width : 1;
    const sy = srcCanvasDims?.height && srcCanvasDims.height > 0 ? img.height / srcCanvasDims.height : 1;
    const scaledPts: Array<[number, number]> = fivePoints.map(([x, y]) => [x * sx, y * sy]);

    const xf = solveSimilarity5pt(scaledPts);
    if (!xf) return null;

    srcCanvas = createCanvas(img.width, img.height);
    const srcCtx = srcCanvas.getContext("2d");
    srcCtx.drawImage(img, 0, 0);

    alignCanvas = createCanvas(112, 112);
    const alignCtx = alignCanvas.getContext("2d");
    alignCtx.setTransform(xf.a, xf.b, -xf.b, xf.a, xf.tx, xf.ty);
    alignCtx.drawImage(srcCanvas, 0, 0);
    alignCtx.setTransform(1, 0, 0, 1, 0, 0);

    const rgba = alignCtx.getImageData(0, 0, 112, 112).data;
    const floatArr = new Float32Array(1 * 3 * 112 * 112);
    const hw = 112 * 112;
    const inv = 1 / 127.5;
    for (let i = 0; i < hw; i++) {
      const p = i * 4;
      floatArr[i] = (rgba[p] - 127.5) * inv;
      floatArr[hw + i] = (rgba[p + 1] - 127.5) * inv;
      floatArr[2 * hw + i] = (rgba[p + 2] - 127.5) * inv;
    }

    const ort = getOrt();
    inputTensor = new ort.Tensor("float32", floatArr, [1, 3, 112, 112]);
    outputs = await session.run({ [session.inputNames[0]]: inputTensor });
    const raw = outputs![session.outputNames[0]].data as Float32Array;
    if (!raw || raw.length !== 512) return null;

    let normSq = 0;
    for (let i = 0; i < 512; i++) {
      if (!Number.isFinite(raw[i])) return null;
      normSq += raw[i] * raw[i];
    }
    const norm = Math.sqrt(normSq);
    if (norm < 1e-12) return null;

    const vec512: number[] = new Array(512);
    for (let i = 0; i < 512; i++) {
      vec512[i] = Number((raw[i] / norm).toFixed(7));
    }
    return vec512;
  } catch (err: any) {
    console.warn("[Server ArcFace] Extraction skipped:", err?.message || err);
    return null;
  } finally {
    try {
      inputTensor?.dispose?.();
      if (outputs) {
        for (const k of Object.keys(outputs)) outputs[k]?.dispose?.();
      }
      if (srcCanvas) { srcCanvas.width = 0; srcCanvas.height = 0; }
      if (alignCanvas) { alignCanvas.width = 0; alignCanvas.height = 0; }
    } catch {}
  }
}
