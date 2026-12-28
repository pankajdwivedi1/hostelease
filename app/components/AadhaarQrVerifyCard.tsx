"use client";

import React, { useEffect, useRef, useState } from "react";

export type AadhaarVerificationMode = "off" | "optional" | "required";

export interface VerifiedAadhaarStudentData {
  name: string;
  dob: string;
  dobRaw?: string;
  gender: string;
  fatherName: string;
  careOf?: string;
  permanentAddress: string;
  homeState: string;
  pincode?: string;
  district?: string;
  aadhaarLast4: string;
  mobileLast4?: string;
  qrVersion?: string;
  aadhaarPhotoUrl?: string;
}

interface AadhaarQrVerifyCardProps {
  mode: AadhaarVerificationMode;
  tenantSlug?: string;
  email?: string;
  disabled?: boolean;
  verifiedStudent: VerifiedAadhaarStudentData | null;
  manualReviewRequested: boolean;
  manualReviewReason: string;
  onVerified: (data: {
    student: VerifiedAadhaarStudentData;
    aadhaarToken: string;
    verifiedAt: string;
  }) => void;
  onRequestManualReview: (reason: string) => void;
  onCancelManualReview: () => void;
}

let zxingConfigured = false;
async function getZxingReader() {
  const mod = await import("zxing-wasm/reader");
  if (!zxingConfigured) {
    mod.prepareZXingModule({
      overrides: {
        locateFile: (path: string, prefix: string) => {
          if (path.endsWith(".wasm")) return "/wasm/zxing_reader.wasm";
          return prefix + path;
        },
      },
    });
    zxingConfigured = true;
  }
  return mod;
}

const QR_READER_OPTIONS = {
  formats: ["QRCode" as const],
  tryHarder: true,
  tryRotate: true,
  tryInvert: true,
  tryDownscale: true,
  maxNumberOfSymbols: 1,
};

export default function AadhaarQrVerifyCard({
  mode,
  tenantSlug,
  email,
  disabled = false,
  verifiedStudent,
  manualReviewRequested,
  manualReviewReason,
  onVerified,
  onRequestManualReview,
  onCancelManualReview,
}: AadhaarQrVerifyCardProps) {
  const [consent, setConsent] = useState(false);
  const [status, setStatus] = useState<"idle" | "decoding" | "verifying" | "error">("idle");
  const [message, setMessage] = useState<string>("");
  const [isScanning, setIsScanning] = useState(false);
  const [showManualForm, setShowManualForm] = useState(false);
  const [reasonDraft, setReasonDraft] = useState(manualReviewReason || "");

  const fileInputRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const busyFrameRef = useRef(false);

  const stopScanner = () => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    busyFrameRef.current = false;
    setIsScanning(false);
  };

  useEffect(() => {
    return () => stopScanner();
  }, []);

  if (mode === "off") return null;

  const submitQrText = async (qrText: string) => {
    setStatus("verifying");
    setMessage("Verifying UIDAI digital signature...");
    try {
      const endpoint = tenantSlug
        ? `/api/onboarding/aadhaar-verify?tenant=${encodeURIComponent(tenantSlug)}`
        : "/api/onboarding/aadhaar-verify";
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          qrText,
          consent: true,
          email: email || undefined,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || data.status !== "verified" || !data.student) {
        setStatus("error");
        setMessage(
          data.message || "Could not verify this QR code. Try a sharper image from your latest e-Aadhaar PDF or mAadhaar app."
        );
        if (data.status === "manual_check") {
          setShowManualForm(true);
        }
        return;
      }

      stopScanner();
      setStatus("idle");
      setMessage("");
      setShowManualForm(false);
      onVerified({
        student: data.student,
        aadhaarToken: data.aadhaarToken || "",
        verifiedAt: data.verifiedAt || new Date().toISOString(),
      });
    } catch {
      setStatus("error");
      setMessage("Network error while verifying Aadhaar QR. Please try again.");
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    if (!consent) {
      setStatus("error");
      setMessage("Please tick the consent checkbox first.");
      return;
    }

    setStatus("decoding");
    setMessage("Reading Aadhaar QR code from image...");
    try {
      const { readBarcodes } = await getZxingReader();
      const results = await readBarcodes(file, QR_READER_OPTIONS);
      const qr = results?.[0];
      if (!qr?.text) {
        setStatus("error");
        setMessage("QR code not readable. Upload a clearer, zoomed-in crop of your e-Aadhaar Secure QR code.");
        return;
      }
      await submitQrText(qr.text);
    } catch (err: any) {
      setStatus("error");
      setMessage(err?.message ? `QR scanner error: ${err.message}` : "Could not scan image. Please upload a clearer PNG/JPG photo of the QR code.");
    }
  };

  const scanCurrentVideoFrame = async (manual = false) => {
    if (busyFrameRef.current || !videoRef.current || !canvasRef.current) return false;
    const video = videoRef.current;
    if (video.readyState < 2 || !video.videoWidth || !video.videoHeight) {
      if (manual) {
        setStatus("error");
        setMessage("Camera is still starting. Please wait a second and try again.");
      }
      return false;
    }

    busyFrameRef.current = true;
    if (manual) {
      setStatus("decoding");
      setMessage("Analyzing captured frame...");
    }
    try {
      const { readBarcodes } = await getZxingReader();
      const canvas = canvasRef.current;
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      const ctx = canvas.getContext("2d");
      if (!ctx) return false;
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

      // 1. Try full frame first
      const fullImg = ctx.getImageData(0, 0, canvas.width, canvas.height);
      let results = await readBarcodes(fullImg, QR_READER_OPTIONS);
      let qr = results?.[0];

      // 2. Fallback: crop center 65% where the guide box sits (helps with small dense QRs)
      if (!qr?.text) {
        const cropSize = Math.round(Math.min(canvas.width, canvas.height) * 0.7);
        const sx = Math.round((canvas.width - cropSize) / 2);
        const sy = Math.round((canvas.height - cropSize) / 2);
        const cropImg = ctx.getImageData(sx, sy, cropSize, cropSize);
        results = await readBarcodes(cropImg, QR_READER_OPTIONS);
        qr = results?.[0];
      }

      if (qr?.text) {
        stopScanner();
        await submitQrText(qr.text);
        return true;
      }

      if (manual) {
        setStatus("error");
        setMessage("QR not readable from camera frame. Move slightly back for sharp focus, improve lighting, or use Upload QR Image from your e-Aadhaar PDF.");
      }
      return false;
    } catch (err: any) {
      if (manual) {
        setStatus("error");
        setMessage(err?.message ? `QR engine error: ${err.message}` : "QR engine failed to read frame. Try Upload QR Image.");
      }
      return false;
    } finally {
      busyFrameRef.current = false;
    }
  };

  const startScanner = async () => {
    if (!consent) {
      setStatus("error");
      setMessage("Please tick the consent checkbox first.");
      return;
    }
    setStatus("idle");
    setMessage("");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: "environment" }, width: { ideal: 1280 }, height: { ideal: 720 } },
        audio: false,
      });
      streamRef.current = stream;
      setIsScanning(true);

      // Wait briefly for <video> to attach
      setTimeout(async () => {
        try {
          if (!videoRef.current) return;
          videoRef.current.srcObject = stream;
          await videoRef.current.play().catch(() => {});
          await getZxingReader();

          timerRef.current = setInterval(() => {
            scanCurrentVideoFrame(false);
          }, 450);
        } catch (engineErr: any) {
          stopScanner();
          setStatus("error");
          setMessage(
            engineErr?.message
              ? `Could not load QR scanner engine: ${engineErr.message}`
              : "Could not load QR scanner engine. Please use Upload QR Image instead."
          );
        }
      }, 150);
    } catch {
      stopScanner();
      setStatus("error");
      setMessage("Camera permission denied or unavailable. Please upload a screenshot/photo of your Aadhaar QR instead.");
    }
  };

  if (verifiedStudent) {
    return (
      <div className="p-4 rounded-2xl bg-emerald-50 border-2 border-emerald-200 space-y-2.5 shadow-sm">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="w-7 h-7 rounded-xl bg-emerald-600 text-white flex items-center justify-center text-xs font-black">
              ✓
            </span>
            <div>
              <p className="text-[11px] font-black text-emerald-900 uppercase tracking-wider">
                Aadhaar Verified &amp; Locked
              </p>
              <p className="text-[10px] font-bold text-emerald-700">
                XXXX-XXXX-{verifiedStudent.aadhaarLast4 || "••••"}
              </p>
            </div>
          </div>
          <span className="text-[9px] font-black uppercase tracking-widest px-2 py-0.5 rounded-full bg-white text-emerald-700 border border-emerald-200">
            UIDAI Signed
          </span>
        </div>
        <div className="flex items-start justify-between gap-3 pt-2 border-t border-emerald-200/70">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-2 flex-1 min-w-0 text-[10px]">
            <div className="min-w-0">
              <p className="text-[8px] font-bold text-emerald-700 uppercase tracking-widest">Name</p>
              <p className="font-black text-emerald-950 truncate">{verifiedStudent.name || "—"}</p>
            </div>
            <div className="min-w-0">
              <p className="text-[8px] font-bold text-emerald-700 uppercase tracking-widest">DOB</p>
              <p className="font-black text-emerald-950 truncate">{verifiedStudent.dobRaw || verifiedStudent.dob || "—"}</p>
            </div>
            {verifiedStudent.fatherName && (
              <div className="min-w-0 sm:col-span-2">
                <p className="text-[8px] font-bold text-emerald-700 uppercase tracking-widest">
                  {verifiedStudent.careOf ? "Care Of / Father Name" : "Father Name"}
                </p>
                <p className="font-black text-emerald-950 truncate">{verifiedStudent.careOf || verifiedStudent.fatherName}</p>
              </div>
            )}
          </div>
          {verifiedStudent.aadhaarPhotoUrl && (
            <div className="shrink-0 flex flex-col items-center gap-0.5">
              <img
                src={verifiedStudent.aadhaarPhotoUrl}
                alt="Aadhaar photo"
                className="w-16 h-20 rounded-xl object-cover border-2 border-white shadow-md ring-1 ring-emerald-200 bg-white"
              />
              <span className="text-[7px] font-black text-emerald-700 uppercase tracking-widest">
                QR Photo
              </span>
            </div>
          )}
        </div>
        <p className="text-[9px] font-bold text-emerald-700 leading-snug">
          🔒 Verified identity fields are locked and cannot be edited by students. You can still edit mobile numbers and hostel/academic details.
        </p>
      </div>
    );
  }

  return (
    <div className={`p-4 rounded-2xl border-2 space-y-3 ${mode === "required" ? "bg-indigo-50/60 border-indigo-200" : "bg-slate-50 border-slate-200"}`}>
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-indigo-600 text-white flex items-center justify-center shrink-0">
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6a2 2 0 012-2h2a1 1 0 010 2H6v2a1 1 0 01-2 0V6zm14-2h-2a1 1 0 100 2h2v2a1 1 0 102 0V6a2 2 0 00-2-2zM4 18a2 2 0 002 2h2a1 1 0 100-2H6v-2a1 1 0 10-2 0v2zm14 2h-2a1 1 0 110-2h2v-2a1 1 0 112 0v2a2 2 0 01-2 2zM9 9h2v2H9V9zm4 0h2v2h-2V9zm-4 4h2v2H9v-2zm4 2h2v-2h-2v2z" />
            </svg>
          </div>
          <div>
            <p className="text-xs font-black text-slate-900 uppercase tracking-tight">
              Aadhaar Secure QR Verification{" "}
              {mode === "required" ? (
                <span className="text-red-500">*</span>
              ) : (
                <span className="text-[9px] font-bold text-slate-500">(Optional)</span>
              )}
            </p>
            <p className="text-[10px] text-slate-600 font-medium mt-0.5 leading-snug">
              Auto-fills &amp; locks Name, Father/C/O Name, DOB, Address &amp; last 4 digits from your UIDAI Secure QR (e-Aadhaar PDF / mAadhaar).
            </p>
          </div>
        </div>
      </div>

      {manualReviewRequested ? (
        <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 flex items-start justify-between gap-2">
          <div>
            <p className="text-[10px] font-black text-amber-900 uppercase tracking-wider">
              Warden Manual Verification Requested
            </p>
            <p className="text-[10px] text-amber-700 font-medium mt-0.5">
              {manualReviewReason || "Old Aadhaar card or unreadable QR"} — you can continue onboarding and the warden will verify your ID manually.
            </p>
          </div>
          <button
            type="button"
            disabled={disabled}
            onClick={() => onCancelManualReview()}
            className="text-[9px] font-black uppercase tracking-wider px-2 py-1 rounded-lg bg-white border border-amber-300 text-amber-800 hover:bg-amber-100 shrink-0"
          >
            Retry QR
          </button>
        </div>
      ) : (
        <>
          <label className="flex items-start gap-2 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={consent}
              disabled={disabled || status === "decoding" || status === "verifying"}
              onChange={(e) => {
                setConsent(e.target.checked);
                if (e.target.checked && message.includes("consent")) {
                  setStatus("idle");
                  setMessage("");
                }
              }}
              className="mt-0.5 h-4 w-4 rounded border-slate-300 text-indigo-600 cursor-pointer shrink-0"
            />
            <span className="text-[10px] font-bold text-slate-700 leading-snug">
              I consent to verifying my Aadhaar Secure QR for hostel onboarding. Only my basic identity details and last 4 digits are saved (full Aadhaar number is never stored).
            </span>
          </label>

          {!isScanning ? (
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                disabled={disabled || status === "decoding" || status === "verifying"}
                onClick={startScanner}
                className="h-10 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-black text-[10px] uppercase tracking-wider flex items-center justify-center gap-1.5 transition-all active:scale-95 disabled:opacity-50"
              >
                📷 Scan QR
              </button>
              <button
                type="button"
                disabled={disabled || status === "decoding" || status === "verifying"}
                onClick={() => fileInputRef.current?.click()}
                className="h-10 rounded-xl bg-white hover:bg-indigo-50 text-indigo-700 border-2 border-indigo-200 font-black text-[10px] uppercase tracking-wider flex items-center justify-center gap-1.5 transition-all active:scale-95 disabled:opacity-50"
              >
                📁 Upload QR Image
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleFileChange}
                className="hidden"
              />
            </div>
          ) : (
            <div className="space-y-2">
              <div className="relative rounded-xl overflow-hidden bg-black aspect-[4/3] border-2 border-indigo-400">
                <video ref={videoRef} autoPlay playsInline muted className="w-full h-full object-cover" />
                <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
                  <div className="w-44 h-44 border-2 border-emerald-400 rounded-xl shadow-[0_0_0_9999px_rgba(0,0,0,0.35)]" />
                </div>
                <span className="absolute bottom-2 left-1/2 -translate-x-1/2 text-[9px] font-black uppercase tracking-wider bg-black/70 text-white px-3 py-1 rounded-full">
                  Point at Aadhaar Secure QR
                </span>
              </div>
              <canvas ref={canvasRef} className="hidden" />
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={status === "decoding" || status === "verifying"}
                  onClick={() => scanCurrentVideoFrame(true)}
                  className="flex-1 h-9 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-black text-[10px] uppercase tracking-wider disabled:opacity-50"
                >
                  {status === "decoding" ? "Scanning..." : "Capture & Check"}
                </button>
                <button
                  type="button"
                  onClick={stopScanner}
                  className="px-4 h-9 rounded-xl bg-slate-200 hover:bg-slate-300 text-slate-800 font-black text-[10px] uppercase tracking-wider"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}

          {(status === "decoding" || status === "verifying") && (
            <div className="flex items-center gap-2 text-[10px] font-bold text-indigo-700">
              <div className="w-3.5 h-3.5 border-2 border-indigo-600 border-t-transparent rounded-full animate-spin shrink-0" />
              <span>{message}</span>
            </div>
          )}

          {status === "error" && message && (
            <div className="p-2.5 rounded-xl bg-red-50 border border-red-200 text-[10px] font-bold text-red-700 leading-snug">
              ⚠️ {message}
            </div>
          )}

          <p className="text-[9px] text-slate-500 font-medium leading-snug">
            Supports both newer <strong>e-Aadhaar / mAadhaar Secure QR</strong> and signed older Aadhaar QR cards (<code>QPDB</code>). For best results, upload a crisp cropped QR screenshot.
          </p>

          {mode === "required" && (
            <div className="pt-1 border-t border-indigo-200/70">
              {!showManualForm ? (
                <button
                  type="button"
                  disabled={disabled}
                  onClick={() => setShowManualForm(true)}
                  className="text-[10px] font-bold text-indigo-700 underline hover:text-indigo-900"
                >
                  Old Aadhaar card or QR not scanning? Request warden manual check
                </button>
              ) : (
                <div className="space-y-2 mt-1.5">
                  <input
                    type="text"
                    value={reasonDraft}
                    onChange={(e) => setReasonDraft(e.target.value)}
                    placeholder="Reason (e.g., old printed Aadhaar card, damaged QR)"
                    className="w-full h-9 px-3 rounded-lg border border-amber-300 bg-white text-[10px] font-bold outline-none focus:border-amber-500"
                  />
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        onRequestManualReview(reasonDraft.trim() || "Old Aadhaar card or unreadable QR");
                        setShowManualForm(false);
                      }}
                      className="flex-1 h-8 rounded-lg bg-amber-500 hover:bg-amber-600 text-white text-[10px] font-black uppercase tracking-wider"
                    >
                      Request Manual Check
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowManualForm(false)}
                      className="px-3 h-8 rounded-lg bg-slate-200 text-slate-700 text-[10px] font-bold uppercase"
                    >
                      Close
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}
