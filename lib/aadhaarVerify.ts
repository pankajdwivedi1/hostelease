import crypto from "crypto";
import fs from "fs";
import path from "path";
import zlib from "zlib";

export type AadhaarVerificationMode = "off" | "optional" | "required";

export interface VerifiedAadhaarStudent {
  name: string;
  dob: string; // Normalized YYYY-MM-DD when full date is available, otherwise raw (e.g., YYYY)
  dobRaw: string;
  gender: string; // "MALE" | "FEMALE" | "TRANSGENDER" | ""
  fatherName: string; // Cleaned from careOf (prefix stripped)
  careOf: string; // Raw careOf from UIDAI QR
  permanentAddress: string;
  homeState: string;
  pincode: string;
  district: string;
  aadhaarLast4: string;
  mobileLast4: string;
  qrVersion: string;
  aadhaarPhotoUrl?: string;
}

export interface AadhaarTokenPayload {
  v: 1;
  tenantId: string;
  email: string;
  verifiedAt: string;
  exp: number;
  student: VerifiedAadhaarStudent;
}

const SIG_LEN = 256; // RSA-2048 signature at end of decompressed Secure QR payload
const TOKEN_TTL_MS = 2 * 60 * 60 * 1000; // 2 hours to finish onboarding submission

const QR_FIELDS = [
  "contactFlag",
  "referenceId",
  "name",
  "dob",
  "gender",
  "careOf",
  "district",
  "landmark",
  "house",
  "location",
  "pincode",
  "postOffice",
  "state",
  "street",
  "subDistrict",
  "vtc",
] as const;

export const AADHAAR_LOCKED_STUDENT_FIELDS = new Set([
  "name",
  "fatherName",
  "father_name",
  "dob",
  "permanentAddress",
  "permanent_address",
  "homePinCode",
  "home_pin_code",
  "homeState",
  "home_state",
  "gender",
]);

export const AADHAAR_PROTECTED_DYNAMIC_KEYS = new Set([
  "aadhaarVerified",
  "aadhaarVerifiedAt",
  "aadhaarLast4",
  "aadhaarCareOf",
  "aadhaarPincode",
  "aadhaarDistrict",
  "aadhaarMobileLast4",
  "aadhaarQrVersion",
  "aadhaarPhotoUrl",
  "aadhaarLockedFields",
  "aadhaarManualReviewRequested",
  "aadhaarManualReviewReason",
  "aadhaarManualReviewRequestedAt",
]);

export function normalizeAadhaarMode(value: unknown): AadhaarVerificationMode {
  const clean = String(value || "").trim().toLowerCase();
  if (clean === "optional" || clean === "required") return clean;
  return "off";
}

function makeError(code: string, message?: string): Error & { code: string } {
  return Object.assign(new Error(message || code), { code });
}

function parseCertBufferToKey(buf: Buffer): crypto.KeyObject {
  const text = buf.toString("utf8");
  if (text.includes("BEGIN PUBLIC KEY") || text.includes("BEGIN RSA PUBLIC KEY")) {
    return crypto.createPublicKey(buf);
  }
  return new crypto.X509Certificate(buf).publicKey;
}

let cachedKeys: { signature: string; keys: crypto.KeyObject[] } | null = null;

/**
 * Loads UIDAI public key certificate(s) from either:
 *  1. `UIDAI_PUBLIC_CERTS_PEM` env var (for Railway secrets without files), and/or
 *  2. `certs/*.cer`, `*.crt`, `*.pem` in the project root.
 */
export function loadUidaiPublicKeys(dir = path.join(process.cwd(), "certs")): crypto.KeyObject[] {
  const envPem = (process.env.UIDAI_PUBLIC_CERTS_PEM || "").trim();
  const fileNames = fs.existsSync(dir)
    ? fs.readdirSync(dir).filter((f) => /\.(cer|crt|pem)$/i.test(f)).sort()
    : [];

  const cacheSignature = `${envPem.length}|${dir}|${fileNames.join(",")}`;
  if (cachedKeys && cachedKeys.signature === cacheSignature && cachedKeys.keys.length > 0) {
    return cachedKeys.keys;
  }

  const keys: crypto.KeyObject[] = [];

  if (envPem) {
    const blocks = envPem.match(/-----BEGIN [A-Z0-9 ]+-----[\s\S]*?-----END [A-Z0-9 ]+-----/g) || [];
    for (const block of blocks) {
      try {
        keys.push(parseCertBufferToKey(Buffer.from(block, "utf8")));
      } catch {
        // Ignore malformed block; if none succeed we throw UIDAI_CERT_MISSING below
      }
    }
  }

  for (const fileName of fileNames) {
    try {
      const buf = fs.readFileSync(path.join(dir, fileName));
      keys.push(parseCertBufferToKey(buf));
    } catch {
      // Skip unreadable file safely
    }
  }

  if (keys.length === 0) {
    throw makeError(
      "UIDAI_CERT_MISSING",
      "UIDAI public certificate is not configured on the server. Add the official .cer file to certs/ or set UIDAI_PUBLIC_CERTS_PEM."
    );
  }

  cachedKeys = { signature: cacheSignature, keys };
  return keys;
}

export function normalizeAadhaarDob(rawDob: string): string {
  const clean = String(rawDob || "").trim();
  if (!clean) return "";
  // DD-MM-YYYY or DD/MM/YYYY
  const dmy = clean.match(/^(\d{2})[-/](\d{2})[-/](\d{4})$/);
  if (dmy) {
    const [, dd, mm, yyyy] = dmy;
    return `${yyyy}-${mm}-${dd}`;
  }
  // YYYY-MM-DD
  const ymd = clean.match(/^(\d{4})[-/](\d{2})[-/](\d{2})$/);
  if (ymd) {
    const [, yyyy, mm, dd] = ymd;
    return `${yyyy}-${mm}-${dd}`;
  }
  return clean;
}

export function normalizeAadhaarGender(rawGender: string): string {
  const g = String(rawGender || "").trim().toUpperCase();
  if (g === "M" || g === "MALE") return "MALE";
  if (g === "F" || g === "FEMALE") return "FEMALE";
  if (g === "T" || g === "TRANSGENDER" || g === "O" || g === "OTHER") return "TRANSGENDER";
  return "";
}

export function cleanCareOfToFatherName(careOf: string): string {
  const clean = String(careOf || "").trim();
  if (!clean) return "";
  return clean
    .replace(/^(?:S\/O|D\/O|W\/O|C\/O|S\/o|D\/o|W\/o|C\/o)\s*[:.,-]?\s*/i, "")
    .replace(/\s+/g, " ")
    .trim()
    .toUpperCase();
}

function buildPermanentAddress(raw: Record<string, string>): string {
  const parts = [
    raw.house,
    raw.street,
    raw.landmark,
    raw.location,
    raw.vtc,
    raw.postOffice ? `PO ${raw.postOffice}` : "",
    raw.subDistrict,
    raw.district,
    raw.state,
  ]
    .map((p) => String(p || "").trim())
    .filter(Boolean);

  // Deduplicate adjacent identical segments (common in UIDAI data where vtc == district)
  const deduped: string[] = [];
  for (const part of parts) {
    const last = deduped[deduped.length - 1];
    if (last && last.toLowerCase() === part.toLowerCase()) continue;
    deduped.push(part);
  }

  let addr = deduped.join(", ");
  const pin = String(raw.pincode || "").replace(/\D/g, "");
  if (pin.length === 6 && !addr.includes(pin)) {
    addr = addr ? `${addr}, PIN: ${pin}` : `PIN: ${pin}`;
  }
  return addr.toUpperCase();
}

/**
 * Decodes XML attribute entities in UIDAI <QPDB .../> QR strings.
 */
function decodeXmlEntities(value: string): string {
  return value
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'");
}

/**
 * Verifies UIDAI's signed <QPDB .../> XML Secure QR format (common on older printed Aadhaar / PVC cards).
 * Intentionally discards embedded photo attribute `i`.
 * NEVER logs personal data.
 */
function verifyQpdbQr(
  text: string,
  keys: crypto.KeyObject[]
): { version: string; student: VerifiedAadhaarStudent; photoJp2: Buffer | null } {
  const sMatch = text.match(/\ss="([^"]+)"/);
  if (!sMatch || !sMatch[1]) {
    throw makeError("BAD_SIGNATURE", "Aadhaar QPDB QR is missing its digital signature.");
  }

  let sigBuf: Buffer;
  try {
    sigBuf = Buffer.from(sMatch[1].trim(), "base64");
  } catch {
    throw makeError("BAD_SIGNATURE", "Invalid signature encoding in Aadhaar QPDB QR.");
  }
  if (sigBuf.length !== SIG_LEN) {
    throw makeError("BAD_SIGNATURE", "Unexpected signature length in Aadhaar QPDB QR.");
  }

  // CRITICAL: Verify RSA signature BEFORE trusting or parsing any attribute.
  const sigAttrExact = sMatch[0];
  const sigIndex = text.indexOf(sigAttrExact);
  const candidatePayloads = [
    text.replace(sigAttrExact, " "),
    text.replace(sigAttrExact, ""),
    `${text.slice(0, sigIndex)} />`,
  ];

  let isValidSignature = false;
  for (const payload of candidatePayloads) {
    const payloadBuf = Buffer.from(payload, "utf8");
    for (const alg of ["RSA-SHA256", "RSA-SHA1"] as const) {
      if (keys.some((key) => {
        try {
          return crypto.verify(alg, payloadBuf, key, sigBuf);
        } catch {
          return false;
        }
      })) {
        isValidSignature = true;
        break;
      }
    }
    if (isValidSignature) break;
  }

  if (!isValidSignature) {
    throw makeError("BAD_SIGNATURE", "Aadhaar QPDB QR digital signature verification failed.");
  }

  const attrs: Record<string, string> = {};
  let photoJp2: Buffer | null = null;
  for (const m of text.matchAll(/\s(\w+)="([^"]*)"/g)) {
    if (m[1] === "s") continue; // Skip signature string
    if (m[1] === "i") {
      try {
        const decoded = Buffer.from(m[2].trim(), "base64");
        if (decoded.length > 32) photoJp2 = decoded;
      } catch {
        photoJp2 = null;
      }
      continue;
    }
    attrs[m[1]] = decodeXmlEntities(m[2]);
  }

  const rawAddress = String(attrs.a || "").replace(/\s+/g, " ").trim();
  const addrParts = rawAddress.split(",").map((p) => p.trim()).filter(Boolean);
  let careOf = "";
  let fatherName = "";
  if (addrParts.length > 0 && /^(?:S\/O|D\/O|W\/O|C\/O)\s*[:.,-]?/i.test(addrParts[0])) {
    careOf = addrParts[0];
    fatherName = cleanCareOfToFatherName(addrParts[0]);
  }

  const pinMatch = rawAddress.match(/\b(\d{6})\b/);
  const pincode = pinMatch ? pinMatch[1] : "";

  // Extract state (usually part immediately before the 6-digit pincode)
  let homeState = "";
  if (addrParts.length >= 2) {
    const last = addrParts[addrParts.length - 1];
    if (/^\d{6}$/.test(last)) {
      homeState = addrParts[addrParts.length - 2].replace(/\s*-\s*\d{6}$/, "").trim().toUpperCase();
    } else if (pincode && last.includes(pincode)) {
      homeState = last.replace(pincode, "").replace(/[-,\s]+$/, "").trim().toUpperCase();
    }
  }

  const rawUid = String(attrs.u || "").trim();
  const uidTail = rawUid.match(/(\d{4})$/);
  const aadhaarLast4 = uidTail ? uidTail[1] : rawUid.replace(/\D/g, "").slice(-4);
  const dobRaw = String(attrs.d || "").trim();
  const rawMobile = String(attrs.m || "").trim();
  const mobileLast4 = /\d{4}$/.test(rawMobile) ? rawMobile.slice(-4) : "";

  const student: VerifiedAadhaarStudent = {
    name: String(attrs.n || "").replace(/\s+/g, " ").trim().toUpperCase(),
    dob: normalizeAadhaarDob(dobRaw),
    dobRaw,
    gender: normalizeAadhaarGender(attrs.g || ""),
    fatherName,
    careOf,
    permanentAddress: rawAddress.toUpperCase(),
    homeState,
    pincode,
    district: "",
    aadhaarLast4,
    mobileLast4,
    qrVersion: "QPDB",
  };

  return { version: "QPDB", student, photoJp2 };
}

/**
 * Decodes and cryptographically verifies a UIDAI Secure QR payload.
 * Supports BOTH:
 *  1. Newer numeric BigInt+gzip Secure QR (V1/V2+)
 *  2. Signed <QPDB .../> XML Secure QR (older printed Aadhaar / PVC cards)
 * Extracts raw JPEG2000 photo bytes so callers can decode & store on Cloudflare R2.
 * NEVER logs personal data.
 */
export function verifyAadhaarQr(
  qrText: string,
  keys: crypto.KeyObject[]
): { version: string; student: VerifiedAadhaarStudent; photoJp2: Buffer | null } {
  const text = String(qrText || "").trim();

  if (text.startsWith("<QPDB ") && text.endsWith("/>")) {
    return verifyQpdbQr(text, keys);
  }

  if (!/^\d{500,12000}$/.test(text)) {
    throw makeError(
      "NOT_SECURE_QR",
      "This is not a valid UIDAI Secure QR code. Please scan or upload the QR code from a recent e-Aadhaar PDF, mAadhaar app, or PVC card."
    );
  }

  let hex = BigInt(text).toString(16);
  if (hex.length % 2) hex = "0" + hex;

  let data: Buffer;
  try {
    data = zlib.gunzipSync(Buffer.from(hex, "hex"), { maxOutputLength: 100000 });
  } catch {
    throw makeError("CORRUPT_QR", "Could not decode the QR data. Please scan a clearer image.");
  }

  if (data.length <= SIG_LEN + 20) {
    throw makeError("CORRUPT_QR", "Incomplete Aadhaar QR payload.");
  }

  // CRITICAL: Verify RSA-SHA256 signature BEFORE trusting or parsing any field.
  const signed = data.subarray(0, -SIG_LEN);
  const signature = data.subarray(-SIG_LEN);
  const isValidSignature = keys.some((key) => {
    try {
      return crypto.verify("RSA-SHA256", signed, key, signature);
    } catch {
      return false;
    }
  });

  if (!isValidSignature) {
    throw makeError("BAD_SIGNATURE", "Aadhaar QR digital signature verification failed.");
  }

  let pos = 0;
  const next = (): string => {
    const end = signed.indexOf(255, pos);
    if (end === -1) throw makeError("UNKNOWN_FORMAT", "Unsupported Aadhaar Secure QR format.");
    const value = signed.toString("latin1", pos, end);
    pos = end + 1;
    return value;
  };

  let first = next();
  const version = /^V\d+$/.test(first) ? first : "V1";
  if (version !== "V1") {
    first = next(); // Skip contactFlag byte/field on V2+
  }

  const raw: Record<string, string> = { contactFlag: first };
  for (const field of QR_FIELDS.slice(1)) {
    raw[field] = next();
  }
  const mobileLast4 = version !== "V1" ? next().replace(/\D/g, "").slice(-4) : "";

  // Remaining bytes are the embedded JPEG2000 photo (V1 appends mobile/email SHA-256 hashes after the photo)
  const trailingHashes =
    version === "V1" ? ({ "1": 32, "2": 32, "3": 64 } as Record<string, number>)[raw.contactFlag] || 0 : 0;
  const photoSlice = signed.subarray(pos, Math.max(pos, signed.length - trailingHashes));
  const photoJp2 = photoSlice.length > 32 ? Buffer.from(photoSlice) : null;

  const referenceId = String(raw.referenceId || "").trim();
  const aadhaarLast4 = referenceId.replace(/\D/g, "").slice(0, 4);
  const dobRaw = String(raw.dob || "").trim();
  const careOf = String(raw.careOf || "").trim();

  const student: VerifiedAadhaarStudent = {
    name: String(raw.name || "").replace(/\s+/g, " ").trim().toUpperCase(),
    dob: normalizeAadhaarDob(dobRaw),
    dobRaw,
    gender: normalizeAadhaarGender(raw.gender || ""),
    fatherName: cleanCareOfToFatherName(careOf),
    careOf,
    permanentAddress: buildPermanentAddress(raw),
    homeState: String(raw.state || "").trim().toUpperCase(),
    pincode: String(raw.pincode || "").replace(/\D/g, "").slice(0, 6),
    district: String(raw.district || "").trim().toUpperCase(),
    aadhaarLast4,
    mobileLast4,
    qrVersion: version,
  };

  return { version, student, photoJp2 };
}

let openJpegModulePromise: Promise<any> | null = null;

async function getOpenJpegDecoderModule(): Promise<any> {
  if (!openJpegModulePromise) {
    openJpegModulePromise = (async () => {
      const distDir = path.join(process.cwd(), "node_modules", "@cornerstonejs", "codec-openjpeg", "dist");
      const jsPath = path.join(distDir, "openjpegwasm_decode.js");
      const wasmPath = path.join(distDir, "openjpegwasm_decode.wasm");
      // Runtime require avoids bundler trying to inline the WASM binary during `next build`
      const runtimeRequire = eval("require") as NodeRequire;
      const factory = runtimeRequire(jsPath);
      const wasmBinary = fs.readFileSync(wasmPath);
      return await factory({ wasmBinary });
    })();
  }
  return openJpegModulePromise;
}

/**
 * Decodes an Aadhaar QR embedded JPEG2000 (.jp2) photo into a browser-compatible JPEG buffer.
 * Returns null gracefully if decoding fails so verification is never blocked.
 */
export async function decodeJp2ToJpeg(jp2Buffer: Buffer | null | undefined): Promise<Buffer | null> {
  if (!jp2Buffer || jp2Buffer.length < 32) return null;
  let decoder: any = null;
  try {
    const mod = await getOpenJpegDecoderModule();
    decoder = new mod.J2KDecoder();
    const encodedBuffer = decoder.getEncodedBuffer(jp2Buffer.length);
    encodedBuffer.set(jp2Buffer);
    decoder.decode();

    const frameInfo = decoder.getFrameInfo();
    const decodedBuffer = decoder.getDecodedBuffer();
    if (!frameInfo?.width || !frameInfo?.height || !frameInfo?.componentCount || !decodedBuffer?.length) {
      return null;
    }

    const runtimeRequire = eval("require") as NodeRequire;
    let sharp: any;
    try {
      sharp = runtimeRequire("sharp");
    } catch {
      sharp = runtimeRequire(path.join(process.cwd(), "node_modules", "sharp"));
    }
    return await sharp(Buffer.from(decodedBuffer), {
      raw: {
        width: frameInfo.width,
        height: frameInfo.height,
        channels: frameInfo.componentCount,
      },
    })
      .jpeg({ quality: 92 })
      .toBuffer();
  } catch (err: any) {
    console.warn("Aadhaar JP2 decode skipped:", err?.code || err?.message || "DECODE_ERROR");
    return null;
  } finally {
    if (decoder && typeof decoder.delete === "function") {
      try {
        decoder.delete();
      } catch {}
    }
  }
}

function getHmacSecret(): string {
  const secret = process.env.AUTH_SESSION_SECRET || process.env.FIREBASE_ADMIN_PRIVATE_KEY;
  if (!secret) {
    throw makeError("SERVER_SECRET_MISSING", "AUTH_SESSION_SECRET is required to sign Aadhaar verification tokens.");
  }
  return secret;
}

function signHmac(data: string): string {
  return crypto.createHmac("sha256", getHmacSecret()).update(`aadhaar-qr:${data}`).digest("base64url");
}

export function signAadhaarVerificationToken(params: {
  tenantId: string;
  email: string;
  student: VerifiedAadhaarStudent;
}): string {
  const payload: AadhaarTokenPayload = {
    v: 1,
    tenantId: String(params.tenantId || "").trim(),
    email: String(params.email || "").trim().toLowerCase(),
    verifiedAt: new Date().toISOString(),
    exp: Date.now() + TOKEN_TTL_MS,
    student: params.student,
  };
  const encoded = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
  return `${encoded}.${signHmac(encoded)}`;
}

export function verifyAadhaarVerificationToken(
  token: string | null | undefined,
  expectedTenantId?: string
): AadhaarTokenPayload | null {
  if (!token || typeof token !== "string") return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [encoded, suppliedSig] = parts;
  if (!encoded || !suppliedSig) return null;

  try {
    const expectedSig = signHmac(encoded);
    const a = Buffer.from(expectedSig);
    const b = Buffer.from(suppliedSig);
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;

    const payload = JSON.parse(Buffer.from(encoded, "base64url").toString("utf8")) as AadhaarTokenPayload;
    if (payload.v !== 1 || !payload.student || !Number.isFinite(payload.exp) || payload.exp <= Date.now()) {
      return null;
    }
    if (expectedTenantId && payload.tenantId && payload.tenantId !== expectedTenantId) {
      return null;
    }
    return payload;
  } catch {
    return null;
  }
}

export function buildVerifiedDynamicFieldsMeta(
  existingDynamicFields: any,
  student: VerifiedAadhaarStudent,
  verifiedAtIso: string
): Record<string, any> {
  const base =
    existingDynamicFields && typeof existingDynamicFields === "object" && !Array.isArray(existingDynamicFields)
      ? { ...existingDynamicFields }
      : {};

  return {
    ...base,
    aadhaarVerified: true,
    aadhaarVerifiedAt: verifiedAtIso,
    aadhaarLast4: student.aadhaarLast4,
    aadhaarCareOf: student.careOf,
    aadhaarPincode: student.pincode,
    aadhaarDistrict: student.district,
    aadhaarMobileLast4: student.mobileLast4,
    aadhaarQrVersion: student.qrVersion,
    ...(student.aadhaarPhotoUrl ? { aadhaarPhotoUrl: student.aadhaarPhotoUrl } : {}),
    aadhaarLockedFields: ["name", "fatherName", "dob", "permanentAddress", "homeState", "gender"].filter(
      (f) => Boolean((student as any)[f])
    ),
    aadhaarManualReviewRequested: false,
    aadhaarManualReviewReason: null,
  };
}

export function preserveAadhaarDynamicFields(
  incomingDynamicFields: any,
  existingDynamicFields: any
): Record<string, any> {
  const incoming =
    incomingDynamicFields && typeof incomingDynamicFields === "object" && !Array.isArray(incomingDynamicFields)
      ? { ...incomingDynamicFields }
      : {};
  const existing =
    existingDynamicFields && typeof existingDynamicFields === "object" && !Array.isArray(existingDynamicFields)
      ? existingDynamicFields
      : {};

  for (const key of AADHAAR_PROTECTED_DYNAMIC_KEYS) {
    if (existing[key] !== undefined) {
      incoming[key] = existing[key];
    } else {
      delete incoming[key];
    }
  }
  return incoming;
}
