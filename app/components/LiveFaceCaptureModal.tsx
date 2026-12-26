"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import * as faceMatching from "@/lib/faceMatching";
import { showToast } from "@/lib/toast";
import { saveBiometricDescriptor } from "@/lib/biometricVault";

interface LiveFaceCaptureModalProps {
    isOpen: boolean;
    studentId: string;
    registrationId?: string;
    email?: string;
    firebaseUID?: string;
    studentName: string;
    onSuccess: (updatedStudent: any) => void;
}

// Global AI model warmup tracker (matching Onboarding structure)
let globalIsAIWarmedUp = false;
let warmupPromise: Promise<void> | null = null;

const loadAIModels = async () => {
    if (globalIsAIWarmedUp) return;
    if (warmupPromise) return warmupPromise;

    warmupPromise = (async () => {
        try {
            console.log("⚡ [AI LOADING] Starting SSD model load for Face Retake...");
            await faceMatching.loadFaceApiModels(true);
            globalIsAIWarmedUp = true;
            console.log("⚡ [AI LOADING] SSD models loaded successfully for Face Retake!");
        } catch (e) {
            console.error("⚡ [AI LOADING] Failed to load models:", e);
        } finally {
            warmupPromise = null;
        }
    })();
    return warmupPromise;
};

export default function LiveFaceCaptureModal({
    isOpen,
    studentId,
    registrationId,
    email,
    firebaseUID,
    studentName,
    onSuccess
}: LiveFaceCaptureModalProps) {
    const videoRef = useRef<HTMLVideoElement | null>(null);
    const canvasRef = useRef<HTMLCanvasElement | null>(null);
    const cameraFrameRef = useRef<HTMLDivElement | null>(null);
    const streamRef = useRef<MediaStream | null>(null);

    const [isCameraActive, setIsCameraActive] = useState(false);
    const [isConnectingCamera, setIsConnectingCamera] = useState(false);
    const [cameraError, setCameraError] = useState<string | null>(null);
    const [capturedImage, setCapturedImage] = useState<string | null>(null);
    const [isProcessing, setIsProcessing] = useState(false);
    const [isSaving, setIsSaving] = useState(false);
    const [processingStep, setProcessingStep] = useState<string>("Photo captured! Initializing AI...");
    const [showShutterFlash, setShowShutterFlash] = useState(false);
    const [faceError, setFaceError] = useState<string | null>(null);
    const [isFaceInFrame, setIsFaceInFrame] = useState(false);

    const stopCamera = useCallback(() => {
        if (streamRef.current) {
            streamRef.current.getTracks().forEach(track => {
                try {
                    track.stop();
                } catch (e) {}
            });
            streamRef.current = null;
        }
        if (videoRef.current) {
            videoRef.current.srcObject = null;
        }
        setIsCameraActive(false);
        setIsConnectingCamera(false);
        setIsFaceInFrame(false);
    }, []);

    const startCamera = useCallback(async () => {
        try {
            setCameraError(null);
            setFaceError(null);
            setCapturedImage(null);
            setIsConnectingCamera(true);

            if (!navigator?.mediaDevices?.getUserMedia) {
                throw new Error("Camera access is not supported in this browser. Please open in Google Chrome or Safari.");
            }

            // Yield briefly to let React render connecting state
            await new Promise(resolve => setTimeout(resolve, 100));

            // Stop any existing stream
            if (streamRef.current) {
                streamRef.current.getTracks().forEach(track => {
                    try { track.stop(); } catch (e) {}
                });
                streamRef.current = null;
            }

            // 1. Adaptive hardware fallback matching Student Onboarding
            let stream: MediaStream | null = null;
            try {
                stream = await navigator.mediaDevices.getUserMedia({
                    video: { facingMode: "user", width: { ideal: 1280 }, height: { ideal: 720 } },
                    audio: false
                });
            } catch (e) {
                // Fallback for budget phones or older mobile WebViews
                stream = await navigator.mediaDevices.getUserMedia({
                    video: { facingMode: "user" },
                    audio: false
                });
            }

            streamRef.current = stream;

            if (videoRef.current) {
                videoRef.current.srcObject = stream;
                videoRef.current.muted = true;
                videoRef.current.setAttribute("playsinline", "true");
                videoRef.current.setAttribute("autoplay", "true");

                try {
                    await videoRef.current.play();
                } catch (playErr) {
                    console.warn("Video play error:", playErr);
                }
                setIsCameraActive(true);
            }

            setIsConnectingCamera(false);

            // Pre-load AI models in the background without blocking camera stream (matching Onboarding)
            loadAIModels().catch(console.error);

        } catch (err: any) {
            console.error("Camera access error:", err);
            setIsConnectingCamera(false);
            setIsCameraActive(false);
            if (err.name === "NotAllowedError" || err.name === "PermissionDeniedError") {
                setCameraError("Camera permission was denied. Please tap the 🔒 lock icon in your browser address bar, set Camera to 'Allow', and tap Retry.");
            } else if (err.name === "NotFoundError" || err.name === "DevicesNotFoundError") {
                setCameraError("No camera found on this device. Please connect a webcam or use a mobile device.");
            } else {
                setCameraError(err.message || "Failed to access camera. Please check camera permissions.");
            }
        }
    }, []);

    // Start camera automatically on open
    useEffect(() => {
        if (!isOpen) {
            stopCamera();
            return;
        }

        startCamera();

        return () => {
            stopCamera();
        };
    }, [isOpen, startCamera, stopCamera]);

    // Live Face Guard with Concurrency Lock (Matching Onboarding structure)
    useEffect(() => {
        let interval: NodeJS.Timeout;

        if (isCameraActive && videoRef.current && !capturedImage) {
            let isDetecting = false; // Prevent overlapping heavy AI inferences on mobile

            interval = setInterval(async () => {
                if (isDetecting) return; // Wait for current detection before starting a new one
                if (videoRef.current && videoRef.current.readyState === 4) {
                    isDetecting = true;
                    try {
                        const res = await faceMatching.detectFace(videoRef.current, false, false);
                        if (!res) {
                            setIsFaceInFrame(false);
                            return;
                        }
                        setIsFaceInFrame(true);
                    } catch (e) {
                        // ignore interval errors
                    } finally {
                        isDetecting = false; // Release lock
                    }
                }
            }, 250);
        }

        return () => {
            if (interval) clearInterval(interval);
        };
    }, [isCameraActive, capturedImage]);

    // Background Face Vector Processing (Exact Onboarding Architecture)
    const processFaceInBackground = async (dataUrl: string) => {
        try {
            setIsProcessing(true);
            setFaceError(null);
            setProcessingStep("Step 1/3: Analyzing face & sharpness...");

            // 1. Yield to let React render the scanning feedback state
            await new Promise(resolve => setTimeout(resolve, 60));

            // 2. Load static image into memory to bypass DOM canvas lifecycle limitations on mobile
            const img = await faceMatching.loadImage(dataUrl);

            // 3. Downscale the image while preserving aspect ratio (optimal 520px for high-speed neural net inference on mobile)
            const maxDim = 520;
            let aiWidth = img.width;
            let aiHeight = img.height;
            if (aiWidth > maxDim || aiHeight > maxDim) {
                if (aiWidth > aiHeight) {
                    aiHeight = Math.round((aiHeight / aiWidth) * maxDim);
                    aiWidth = maxDim;
                } else {
                    aiWidth = Math.round((aiWidth / aiHeight) * maxDim);
                    aiHeight = maxDim;
                }
            }

            const aiCanvas = document.createElement("canvas");
            aiCanvas.width = aiWidth;
            aiCanvas.height = aiHeight;
            const ctx = aiCanvas.getContext("2d");
            if (ctx) {
                ctx.drawImage(img, 0, 0, aiWidth, aiHeight);
            } else {
                throw new Error("Could not initialize canvas for face scanning");
            }

            // Ensure SSD models are loaded
            await loadAIModels();
            await new Promise(resolve => setTimeout(resolve, 50)); // Yield to event loop

            // 🛡️ 1. Photo Quality & Screen Recapture Check
            const quality = faceMatching.assessPhotoQuality(aiCanvas);
            if (quality.isPhotoOfPhoto) {
                setFaceError(quality.reason || "Photo of a screen or reprint detected. Please take a live direct selfie.");
                setIsProcessing(false);
                return;
            }

            // 🛡️ 2. Multi-tier SSD Face Vector Extraction
            setProcessingStep("Step 1/3: Extracting 128-D biometric vector...");
            let descriptor = await faceMatching.detectFace(aiCanvas, true, true);
            if (!descriptor || !descriptor.descriptor) {
                descriptor = await faceMatching.detectFace(img, true, true);
            }
            await new Promise(resolve => setTimeout(resolve, 50)); // Yield to event loop

            if (!descriptor || !descriptor.descriptor) {
                if (quality.isBlurry) {
                    setFaceError(quality.reason || `Photo too blurry (Sharpness: ${quality.sharpnessScore}%). Please hold steady in good lighting.`);
                } else {
                    setFaceError("No clear face detected. Please ensure your face is well lit and look directly at the camera.");
                }
                setIsProcessing(false);
                return;
            }

            if (descriptor.multipleFacesDetected) {
                setFaceError("Multiple faces detected! Please ensure ONLY YOU are in the frame.");
                setIsProcessing(false);
                return;
            }

            // 🛡️ 3. Strict Facial Landmark Sharpness & Lens Fog / Smudge Gatekeeper
            const featureQuality = faceMatching.assessFacialLandmarkSharpness(
                aiCanvas,
                descriptor.landmarks,
                descriptor.detection?.box
            );

            if (featureQuality.isPhotoOfPhoto) {
                setFaceError(featureQuality.reason || "Photo of a screen or reprint detected. Please take a live direct selfie.");
                setIsProcessing(false);
                return;
            }

            if (featureQuality.isSideFace) {
                setFaceError(featureQuality.reason || "Side face / turned head detected. Please look straight at the camera so both sides of your face are fully visible.");
                setIsProcessing(false);
                return;
            }

            if (featureQuality.isFoggy) {
                setFaceError(featureQuality.reason || "Camera lens appears smudged or foggy. Please wipe your camera lens with a clean cloth.");
                setIsProcessing(false);
                return;
            }

            if (featureQuality.isBlurry) {
                setFaceError(featureQuality.reason || `Photo is too blurry (Sharpness: ${featureQuality.sharpnessScore}%). Eyebrows, eyelids, and lips must be sharp.`);
                setIsProcessing(false);
                return;
            }

            // 🛡️ 3.1 Background & Ambient Lighting Gatekeeper (Rejects dark room / pitch-black background)
            if (descriptor.detection?.box) {
                const bgQuality = faceMatching.assessBackgroundLighting(aiCanvas, descriptor.detection.box);
                if (bgQuality.isDarkBackground) {
                    setFaceError(bgQuality.reason || "Dark or black background detected! Please turn on room lights and stand in front of a bright or well-lit wall to retake your photo.");
                    setIsProcessing(false);
                    return;
                }
            }

            // 🛡️ 4. Anti-Spoof Screen Verification (Client Heuristics)
            if (descriptor.detection?.box) {
                const spoofCheck = faceMatching.detectMobileScreenDisplay(aiCanvas, descriptor.detection.box);
                if (spoofCheck.isSpoof) {
                    setFaceError(spoofCheck.reason || "Mobile screen spoof detected. Please present your real physical face.");
                    setIsProcessing(false);
                    return;
                }
            }

            if (!descriptor.descriptor || descriptor.descriptor.length !== 128) {
                setFaceError("Failed to extract full 128-D biometric vector. Please retake photo.");
                setIsProcessing(false);
                return;
            }

            // 🛡️ 5. BANK-GRADE LIVE SERVER NEURAL ANTI-SPOOFING (MiniFASNetV2 ONNX Runtime)
            setProcessingStep("Step 2/3: Verifying live physical skin...");
            try {
                const liveRes = await fetch("/api/biometrics/verify-live", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                        image: dataUrl,
                        box: descriptor.detection?.box,
                        descriptor: Array.from(descriptor.descriptor)
                    })
                });

                if (liveRes.ok) {
                    const liveData = await liveRes.json();
                    if (liveData.isSpoof) {
                        setFaceError(liveData.message || liveData.reason || "Fraud Prevented: Mobile Phone Screen or Photo Spoof Detected! Please present your real physical face directly.");
                        setIsProcessing(false);
                        return;
                    }
                }
            } catch (liveErr) {
                console.warn("⚠️ Live server liveness check warning:", liveErr);
            }

            const descriptorArray: number[] = Array.from(descriptor.descriptor as Float32Array | number[]);
            let fivePoints: Array<[number, number]> | undefined;
            let fivePointsDims: { width: number; height: number } | undefined;
            try {
                const { extractFivePointsFrom68 } = await import("@/lib/clientArcFace");
                const pts = extractFivePointsFrom68(descriptor.landmarks);
                if (pts) {
                    fivePoints = pts;
                    fivePointsDims = { width: aiCanvas.width, height: aiCanvas.height };
                }
            } catch {}

            // 4. Save to server
            setIsProcessing(false);
            setIsSaving(true);
            setProcessingStep("Step 3/3: Saving profile & unlocking dashboard...");
            const saveRes = await fetch("/api/student/retake-photo", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    studentId,
                    registrationId,
                    email,
                    firebaseUID,
                    profilePicture: dataUrl,
                    faceDescriptor: descriptorArray,
                    ...(fivePoints ? { faceFivePoints: fivePoints, faceFivePointsDims: fivePointsDims } : {}),
                })
            });

            const data = await saveRes.json();

            if (!saveRes.ok || !data.success) {
                throw new Error(data.error || "Failed to save photo to server");
            }

            // 🔒 Synchronize with local device Biometric Vault
            const savedStudent = data.student || {};
            const regId = savedStudent.registrationId || studentId;
            if (regId) {
                saveBiometricDescriptor({
                    registrationId: regId,
                    studentId: savedStudent._id || studentId,
                    email: savedStudent.email || "",
                    descriptor: descriptorArray
                }).catch(console.warn);
            }

            showToast("🎉 Face verification successful! Profile updated.", "success");

            // Instant unlock & notify parent
            setTimeout(() => {
                onSuccess(data.student);
            }, 600);

        } catch (err: any) {
            console.error("Capture & Save error:", err);
            setFaceError(err.message || "Failed to process face. Please try again.");
        } finally {
            setIsProcessing(false);
            setIsSaving(false);
        }
    };

    // Instant Photo Capture (5ms reaction time matching Onboarding)
    const handleCapture = async () => {
        if (!videoRef.current || isProcessing || isSaving) return;

        // ⚡ Haptic feedback on supported mobile devices
        try {
            if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
                navigator.vibrate([40, 30, 40]);
            }
        } catch (_) {}

        // ⚡ Immediate visual camera flash feedback (150ms)
        setShowShutterFlash(true);
        setTimeout(() => setShowShutterFlash(false), 160);

        const video = videoRef.current;
        const srcW = video.videoWidth || 640;
        const srcH = video.videoHeight || 480;
        const srcAspect = srcW / srcH;

        // Match the captured photo 1:1 with the visible object-cover mobile frame
        const frameEl = cameraFrameRef.current;
        const targetAspect =
            frameEl && frameEl.clientWidth > 0 && frameEl.clientHeight > 0
                ? frameEl.clientWidth / frameEl.clientHeight
                : 1;

        let cropX = 0;
        let cropY = 0;
        let cropW = srcW;
        let cropH = srcH;

        if (srcAspect > targetAspect) {
            // Video is wider than frame -> trim left/right evenly
            cropW = Math.round(srcH * targetAspect);
            cropX = Math.round((srcW - cropW) / 2);
        } else if (srcAspect < targetAspect) {
            // Video is taller than frame (e.g. mobile portrait 9:16) -> trim top/bottom evenly
            cropH = Math.round(srcW / targetAspect);
            cropY = Math.round((srcH - cropH) / 2);
        }

        const canvas = document.createElement("canvas");
        canvas.width = cropW;
        canvas.height = cropH;

        const context = canvas.getContext("2d");
        if (context) {
            context.drawImage(video, cropX, cropY, cropW, cropH, 0, 0, cropW, cropH);

            // 1. Instant snapshot
            const dataUrl = canvas.toDataURL("image/jpeg", 0.90);
            setCapturedImage(dataUrl);
            setFaceError(null);
            stopCamera();

            // 2. Process face descriptor in the background without freezing mobile UI
            processFaceInBackground(dataUrl);
        }
    };

    const handleRetry = () => {
        setCapturedImage(null);
        setFaceError(null);
        startCamera();
    };

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 z-[150] flex items-start sm:items-center justify-center p-3 pt-[calc(0.75rem+env(safe-area-inset-top))] sm:p-4 bg-slate-950/95 backdrop-blur-2xl animate-in fade-in duration-300">
            <div className="bg-white rounded-3xl w-full max-w-[380px] sm:max-w-md max-h-[calc(100dvh-1.5rem)] overflow-y-auto shadow-2xl border border-white/20 flex flex-col">
                
                {/* Header */}
                <div className="px-4 py-3 text-center bg-gradient-to-b from-indigo-50/80 to-white border-b border-slate-100">
                    <p className="text-xs text-slate-500 font-semibold">
                        Hello <span className="text-indigo-600 font-bold">{studentName}</span>, please take a live selfie with a plain background to enable instant camera attendance.
                    </p>
                </div>

                {/* Body / Camera Frame */}
                <div className="p-4 sm:p-5 flex flex-col items-center gap-3.5 sm:gap-4">
                    {cameraError ? (
                        <div className="w-full py-10 px-4 bg-rose-50 border-2 border-rose-100 rounded-2xl text-center space-y-3">
                            <div className="w-10 h-10 bg-rose-100 text-rose-600 rounded-full flex items-center justify-center mx-auto">
                                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                                </svg>
                            </div>
                            <p className="text-xs font-bold text-rose-800">{cameraError}</p>
                            <button
                                onClick={startCamera}
                                className="px-5 py-2.5 bg-rose-600 text-white rounded-xl text-xs font-black uppercase tracking-wider hover:bg-rose-700 transition-all shadow-md active:scale-95 cursor-pointer"
                            >
                                🔄 Grant Permission & Retry
                            </button>
                        </div>
                    ) : (
                        <div ref={cameraFrameRef} className="relative w-full aspect-square max-w-[320px] bg-slate-950 rounded-2xl overflow-hidden shadow-inner border-2 border-slate-200 flex items-center justify-center">
                            {!capturedImage ? (
                                <>
                                    <video
                                        ref={videoRef}
                                        autoPlay
                                        playsInline
                                        muted
                                        onLoadedMetadata={() => {
                                            videoRef.current?.play().catch(() => {});
                                            setIsCameraActive(true);
                                        }}
                                        className="w-full h-full object-cover scale-x-[-1]"
                                    />

                                    {/* Loading / Connecting Overlay */}
                                    {(!isCameraActive || isConnectingCamera) && (
                                        <div className="absolute inset-0 bg-slate-950 flex flex-col items-center justify-center gap-3 z-10">
                                            <div className="w-10 h-10 border-3 border-indigo-500 border-t-transparent rounded-full animate-spin"></div>
                                            <p className="text-xs font-bold text-slate-300 uppercase tracking-wider animate-pulse">
                                                Starting AI Camera...
                                            </p>
                                        </div>
                                    )}

                                    {/* Live Face Guard Guide Box */}
                                    {isCameraActive && (
                                        <div className={`absolute inset-4 pointer-events-none border-2 rounded-2xl transition-all duration-300 flex items-center justify-center ${
                                            isFaceInFrame 
                                                ? "border-emerald-400 bg-emerald-500/10 shadow-[0_0_20px_rgba(52,211,153,0.4)]" 
                                                : "border-dashed border-white/30"
                                        }`}>
                                            <div className="absolute top-2.5">
                                                <span className={`px-2.5 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider backdrop-blur-md shadow flex items-center gap-1.5 ${
                                                    isFaceInFrame 
                                                        ? "bg-emerald-600 text-white" 
                                                        : "bg-slate-900/80 text-white/80"
                                                }`}>
                                                    <span className={`w-1.5 h-1.5 rounded-full ${isFaceInFrame ? "bg-white animate-ping" : "bg-amber-400"}`} />
                                                    {isFaceInFrame ? "Face Aligned & Ready" : "Position Face in Frame"}
                                                </span>
                                            </div>
                                        </div>
                                    )}
                                </>
                            ) : (
                                <div className="relative w-full h-full">
                                    <img
                                        src={capturedImage}
                                        alt="Captured Selfie"
                                        className="w-full h-full object-cover"
                                    />

                                    {/* Camera Shutter Flash Effect */}
                                    {showShutterFlash && (
                                        <div className="absolute inset-0 bg-white z-30 pointer-events-none animate-out fade-out duration-150" />
                                    )}

                                    {/* Processing Overlay with Clear Dynamic Stage Spinner */}
                                    {isProcessing && (
                                        <div className="absolute inset-0 bg-slate-950/85 backdrop-blur-md flex flex-col items-center justify-center p-6 gap-3 z-20 animate-in fade-in">
                                            <div className="relative">
                                                <div className="w-12 h-12 border-3 border-emerald-400 border-t-transparent rounded-full animate-spin"></div>
                                                <div className="absolute inset-0 flex items-center justify-center text-xs font-black text-emerald-400">⚡</div>
                                            </div>
                                            <div className="text-center space-y-1">
                                                <p className="text-[10px] leading-snug font-black text-white uppercase tracking-wider">
                                                    {processingStep}
                                                </p>
                                                <p className="text-[10px] font-bold text-slate-400">
                                                    Photo captured! Generating biometric descriptor...
                                                </p>
                                            </div>
                                            <div className="w-44 bg-slate-800 rounded-full h-1.5 overflow-hidden mt-1">
                                                <div className="bg-gradient-to-r from-emerald-500 to-indigo-500 h-full w-2/3 animate-pulse rounded-full"></div>
                                            </div>
                                        </div>
                                    )}

                                    {/* Saving State Overlay */}
                                    {isSaving && (
                                        <div className="absolute inset-0 bg-slate-950/85 backdrop-blur-md flex flex-col items-center justify-center p-6 gap-3 z-20 animate-in fade-in">
                                            <div className="relative">
                                                <div className="w-12 h-12 border-3 border-indigo-400 border-t-transparent rounded-full animate-spin"></div>
                                                <div className="absolute inset-0 flex items-center justify-center text-xs font-black text-indigo-400">☁️</div>
                                            </div>
                                            <div className="text-center space-y-1">
                                                <p className="text-[10px] leading-snug font-black text-white uppercase tracking-wider">
                                                    {processingStep}
                                                </p>
                                                <p className="text-[10px] font-bold text-slate-400">
                                                    Saving profile to cloud & unlocking...
                                                </p>
                                            </div>
                                            <div className="w-44 bg-slate-800 rounded-full h-1.5 overflow-hidden mt-1">
                                                <div className="bg-gradient-to-r from-indigo-500 to-emerald-500 h-full w-full animate-pulse rounded-full"></div>
                                            </div>
                                        </div>
                                    )}

                                    {/* Success Badge */}
                                    {!isProcessing && !isSaving && !faceError && (
                                        <>
                                            <div className="absolute top-3 right-3">
                                                <span className="px-2.5 py-1 bg-emerald-600 text-white rounded-full text-[9px] font-black uppercase tracking-wider shadow">
                                                    ✓ 128-D Vector Ready
                                                </span>
                                            </div>
                                            <div className="absolute bottom-3 inset-x-3 bg-emerald-950/90 backdrop-blur-md border border-emerald-400/40 rounded-xl p-2.5 text-center">
                                                <p className="text-xs font-black text-emerald-300 uppercase tracking-wider animate-pulse">
                                                    🎉 Face Verified! Unlocking Dashboard...
                                                </p>
                                            </div>
                                        </>
                                    )}
                                </div>
                            )}
                        </div>
                    )}

                    {/* Face Processing Error Feedback */}
                    {faceError && (
                        <div className="w-full max-w-[320px] p-3.5 bg-rose-50 border border-rose-200 rounded-2xl text-center space-y-2">
                            <p className="text-xs text-rose-700 font-bold uppercase">⚠️ {faceError}</p>
                            <button
                                onClick={handleRetry}
                                className="px-4 py-1.5 bg-rose-600 text-white text-xs font-black uppercase tracking-wider rounded-xl hover:bg-rose-700 transition-all shadow-sm active:scale-95 cursor-pointer"
                            >
                                🔄 Retake Photo
                            </button>
                        </div>
                    )}

                    {/* Requirements Checklist */}
                    <div className="w-full max-w-[320px] bg-slate-50 border border-slate-100 rounded-xl p-2.5 flex items-center justify-around text-[10px] font-bold text-slate-600">
                        <span className="flex items-center gap-1">
                            <span className="text-emerald-500 font-black">✓</span> Plain Background
                        </span>
                        <span className="flex items-center gap-1">
                            <span className="text-emerald-500 font-black">✓</span> Good Lighting
                        </span>
                        <span className="flex items-center gap-1">
                            <span className="text-emerald-500 font-black">✓</span> Single Face
                        </span>
                    </div>

                    {/* Action Button */}
                    <div className="w-full max-w-[320px] pt-1">
                        {!capturedImage ? (
                            <button
                                onClick={handleCapture}
                                disabled={!isCameraActive || isConnectingCamera}
                                className="w-full py-3.5 bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-700 hover:to-violet-700 text-white rounded-2xl text-xs font-black uppercase tracking-wider shadow-lg shadow-indigo-500/25 active:scale-95 transition-all flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
                            >
                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" />
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 13a3 3 0 11-6 0 3 3 0 016 0z" />
                                </svg>
                                <span>Capture Live Selfie</span>
                            </button>
                        ) : (isProcessing || isSaving) ? (
                            <div className="w-full px-3 py-3 bg-indigo-50 border border-indigo-200 text-indigo-700 rounded-2xl text-[10px] leading-tight font-black uppercase tracking-wide shadow-sm flex items-center justify-center gap-2 text-center">
                                <div className="w-3.5 h-3.5 shrink-0 border-2 border-indigo-600 border-t-transparent rounded-full animate-spin"></div>
                                <span>{processingStep}</span>
                            </div>
                        ) : faceError ? (
                            <button
                                onClick={handleRetry}
                                className="w-full py-3.5 bg-slate-900 hover:bg-slate-800 text-white rounded-2xl text-xs font-black uppercase tracking-wider shadow-lg active:scale-95 transition-all flex items-center justify-center gap-2 cursor-pointer"
                            >
                                🔄 Tap to Retake
                            </button>
                        ) : null}
                    </div>
                </div>
            </div>
            <canvas ref={canvasRef} className="hidden" />
        </div>
    );
}
