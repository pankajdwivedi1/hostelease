"use client";

import React from "react";

export interface StudentFaceVerificationModalProps {
  cameraActive: boolean;
  videoRef: React.RefObject<HTMLVideoElement | null>;
  isCameraReady: boolean;
  faceDetected: boolean;
  faceBox: any;
  liveMatchScore: number;
  getFaceBoxStyle: (box: any, video: HTMLVideoElement) => React.CSSProperties;
  faceMatchStep: string;
  isWifiFallback: boolean;
  gpsAccuracy: number | null;
  setIsCameraReady: (val: boolean) => void;
  setIsMarkingAttendance: (val: boolean) => void;
  setAttendanceStep: (step: any) => void;
  stopCamera: () => void;
  isLocationChecking: boolean;
  setIsLocationChecking: (val: boolean) => void;
  studentProfile?: any;
  lockProgress?: number;
}

export default function StudentFaceVerificationModal({
  cameraActive,
  videoRef,
  isCameraReady,
  faceDetected,
  faceBox,
  liveMatchScore,
  getFaceBoxStyle,
  faceMatchStep,
  isWifiFallback,
  gpsAccuracy,
  setIsCameraReady,
  setIsMarkingAttendance,
  setAttendanceStep,
  stopCamera,
  isLocationChecking,
  setIsLocationChecking,
  studentProfile = null,
  lockProgress = 0,
}: StudentFaceVerificationModalProps) {
  return (
    <>
                            {/* Face Verification Overlay */}
                            {cameraActive && (
                                <div className="fixed inset-0 z-[120] flex items-start justify-center p-4 pt-5 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-300">
                                    <div className="bg-white rounded-3xl w-full max-w-md shadow-2xl overflow-hidden border border-white/20">
                                        <div className="px-3 pt-0 pb-2 relative">
                                            <div className="relative mt-0 aspect-[3.1/4] bg-slate-100 rounded-2xl overflow-hidden shadow-inner border-2 border-slate-100">
                                                <video
                                                    ref={videoRef}
                                                    autoPlay
                                                    playsInline
                                                    muted
                                                    onLoadedData={(e) => {
                                                        const v = e.currentTarget;
                                                        if (v.videoWidth > 0 && v.readyState >= 2) {
                                                            setIsCameraReady(true);
                                                        }
                                                    }}
                                                    onPlaying={(e) => {
                                                        const v = e.currentTarget;
                                                        if (v.videoWidth > 0 && v.readyState >= 2) {
                                                            setIsCameraReady(true);
                                                        }
                                                    }}
                                                    className={`w-full h-full object-cover scale-x-[-1] transition-opacity duration-150 ${
                                                        isCameraReady ? 'opacity-100' : 'opacity-0'
                                                    }`}
                                                />

                                                {/* ⚡ OPENING CAMERA STATUS OVERLAY (no black screen flash) */}
                                                {!isCameraReady && (
                                                    <div className="absolute inset-0 flex flex-col items-center justify-center gap-2.5 p-6 text-center pointer-events-none bg-gradient-to-b from-slate-50 to-slate-100 z-20">
                                                        <div className="w-8 h-8 rounded-full border-[3px] border-slate-300 border-t-blue-600 animate-spin" />
                                                        <p className="text-sm font-semibold text-slate-800 tracking-tight">
                                                            Opening camera...
                                                        </p>
                                                        <p className="text-[11px] text-slate-500">
                                                            Starting live video preview
                                                        </p>
                                                    </div>
                                                )}

                                                {/* Dynamic Green Square Face Tracking Box */}
                                                {faceDetected && faceBox && videoRef.current ? (
                                                    <div
                                                        className={`absolute pointer-events-none transition-all duration-150 ease-out border-2 rounded-2xl flex flex-col justify-between p-1.5 z-10 ${
                                                            liveMatchScore >= 75
                                                                ? 'border-emerald-400 bg-emerald-500/15 shadow-[0_0_25px_rgba(52,211,153,0.7)]'
                                                                : liveMatchScore > 0
                                                                ? 'border-amber-400 bg-amber-500/10 shadow-[0_0_20px_rgba(251,191,36,0.5)]'
                                                                : 'border-emerald-400 bg-emerald-500/10 shadow-[0_0_20px_rgba(52,211,153,0.5)]'
                                                        }`}
                                                        style={getFaceBoxStyle(faceBox, videoRef.current)}
                                                    >
                                                        {/* Top-left & top-right HUD corner accents */}
                                                        <div className="flex justify-between items-start w-full">
                                                            <div className={`w-3.5 h-3.5 border-t-[3px] border-l-[3px] rounded-tl -mt-1 -ml-1 ${
                                                                liveMatchScore >= 75 ? 'border-emerald-300' : liveMatchScore > 0 ? 'border-amber-300' : 'border-emerald-300'
                                                            }`} />
                                                            <div className={`w-3.5 h-3.5 border-t-[3px] border-r-[3px] rounded-tr -mt-1 -mr-1 ${
                                                                liveMatchScore >= 75 ? 'border-emerald-300' : liveMatchScore > 0 ? 'border-amber-300' : 'border-emerald-300'
                                                            }`} />
                                                        </div>
                                                        {/* Center Status Tag (Real Biometric Score - Zero Simulation) */}
                                                        <div className="self-center">
                                                            <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider backdrop-blur-md shadow flex items-center gap-1.5 transition-all duration-200 ${
                                                                liveMatchScore >= 75
                                                                    ? 'bg-emerald-600/95 text-white shadow-emerald-500/40'
                                                                    : liveMatchScore > 0
                                                                    ? 'bg-amber-600/95 text-white shadow-amber-500/40'
                                                                    : 'bg-emerald-600/90 text-white shadow-emerald-500/30'
                                                            }`}>
                                                                <span className={`w-1.5 h-1.5 rounded-full ${
                                                                    liveMatchScore >= 75 ? 'bg-white animate-pulse' : 'bg-white animate-ping'
                                                                }`} />
                                                                {liveMatchScore >= 75
                                                                    ? `Real Face Verified • ${liveMatchScore}%`
                                                                    : liveMatchScore > 0
                                                                    ? `Match: ${liveMatchScore}% (Need ≥75%)`
                                                                    : "Measuring Face Reality..."}
                                                            </span>
                                                        </div>
                                                        {/* Bottom-left & bottom-right HUD corner accents */}
                                                        <div className="flex justify-between items-end w-full">
                                                            <div className={`w-3.5 h-3.5 border-b-[3px] border-l-[3px] rounded-bl -mb-1 -ml-1 ${
                                                                liveMatchScore >= 75 ? 'border-emerald-300' : liveMatchScore > 0 ? 'border-amber-300' : 'border-emerald-300'
                                                            }`} />
                                                            <div className={`w-3.5 h-3.5 border-b-[3px] border-r-[3px] rounded-br -mb-1 -mr-1 ${
                                                                liveMatchScore >= 75 ? 'border-emerald-300' : liveMatchScore > 0 ? 'border-amber-300' : 'border-emerald-300'
                                                            }`} />
                                                        </div>
                                                    </div>
                                                ) : (
                                                    /* Full-frame scanning guide when searching for face */
                                                    <div className="absolute inset-4 pointer-events-none border-2 border-dashed border-white/20 rounded-2xl" />
                                                )}

                                                {/* Non-intrusive final submission pill (never blocks the camera view) */}
                                                {faceMatchStep === 'matching' && (
                                                    <div className="absolute top-3 left-1/2 -translate-x-1/2 z-20 pointer-events-none animate-in fade-in duration-200">
                                                        <span className="px-3.5 py-1.5 bg-emerald-600/95 backdrop-blur-md text-white rounded-full text-[11px] font-black uppercase tracking-wider shadow-lg flex items-center gap-2">
                                                            <div className="w-3 h-3 border-2 border-white border-t-transparent rounded-full animate-spin" />
                                                            Confirming Reality ({liveMatchScore}%) • Submitting...
                                                        </span>
                                                    </div>
                                                )}
                                            </div>

                                            <div className="px-1 pt-2 pb-1 text-center">
                                                <h2 className="ui-page-title font-black text-gray-900 mb-1">Face Verification</h2>
                                                <p className="text-gray-500 text-xs">Position your face clearly within the camera view.</p>
                                            </div>

                                            <div className="mt-2.5 space-y-2.5">
                                                {(faceMatchStep === 'detecting' || faceMatchStep === 'matching') && (
                                                    <div className="w-full text-center space-y-2.5">
                                                        {faceDetected ? (
                                                            <div className="space-y-2 animate-in fade-in duration-200">
                                                                <div className={`font-black text-sm flex items-center justify-center gap-2 ${
                                                                    liveMatchScore >= 75 ? 'text-emerald-600' :
                                                                    liveMatchScore > 0 ? 'text-amber-600' : 'text-blue-600'
                                                                }`}>
                                                                    <div className={`w-2.5 h-2.5 rounded-full ${
                                                                        liveMatchScore >= 75 ? 'bg-emerald-500 animate-pulse' :
                                                                        liveMatchScore > 0 ? 'bg-amber-500 animate-ping' : 'bg-blue-500 animate-ping'
                                                                    }`} />
                                                                    <span className="tracking-wide">
                                                                        {liveMatchScore >= 75
                                                                            ? `REAL FACE VERIFIED • ${liveMatchScore}%`
                                                                            : liveMatchScore > 0
                                                                            ? `IDENTITY MATCH: ${liveMatchScore}% (NEED ≥ 75%)`
                                                                            : "MEASURING LIVE FACE REALITY..."}
                                                                    </span>
                                                                </div>
                                                                <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
                                                                    <div
                                                                        className={`h-2 rounded-full transition-all duration-200 shadow-sm ${
                                                                            liveMatchScore >= 75 ? 'bg-emerald-500' :
                                                                            liveMatchScore > 0 ? 'bg-amber-500' : 'bg-blue-500'
                                                                        }`}
                                                                        style={{ width: `${Math.max(5, liveMatchScore)}%` }}
                                                                    />
                                                                </div>
                                                                <p className="text-[11px] text-gray-500 font-semibold tracking-wide">
                                                                    {liveMatchScore >= 75
                                                                        ? "✅ Authenticity Verified! Submitting attendance..."
                                                                        : liveMatchScore > 0
                                                                        ? "Hold steady in good light to match your registered face (≥ 75%)."
                                                                        : "Keep your face inside the box and look at the camera."}
                                                                </p>
                                                            </div>
                                                        ) : (
                                                            <div className="space-y-2">
                                                                <div className="text-[10px] text-gray-600 font-bold tracking-[0.18em] uppercase leading-relaxed">
                                                                    Keep your face inside the box and look at the camera
                                                                </div>
                                                                <div className="font-black text-sm flex items-center justify-center gap-2 text-blue-600">
                                                                    <div className="w-4 h-4 rounded-full border-2 border-blue-600 border-t-transparent animate-spin" />
                                                                    <span>ALIGN FACE IN FRAME (0%)...</span>
                                                                </div>
                                                                <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
                                                                    <div className="bg-blue-300 h-2 rounded-full w-0 transition-all" />
                                                                </div>
                                                            </div>
                                                        )}
                                                    </div>
                                                )}

                                                {faceMatchStep === 'success' && (
                                                    <div className="w-full py-4 bg-emerald-50 border border-emerald-200 text-emerald-900 rounded-2xl flex flex-col items-center justify-center gap-1 animate-in zoom-in duration-300 shadow-sm">
                                                        <div className="w-12 h-12 bg-emerald-500 text-white rounded-full flex items-center justify-center shadow-lg shadow-emerald-500/30 mb-1">
                                                            <svg className="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                                                            </svg>
                                                        </div>
                                                        <p className="font-black text-lg text-gray-900 leading-tight">Verified!</p>
                                                        <p className="font-bold text-sm text-emerald-700">Thank you, {studentProfile?.name || 'Student'}</p>
                                                        <span className="text-[10px] text-emerald-600 font-medium">Attendance Verified Successfully</span>
                                                    </div>
                                                )}

                                                {faceMatchStep === 'flagged' && (
                                                    <div className="w-full h-14 bg-orange-500 text-white rounded-2xl font-black text-lg flex items-center justify-center gap-2 animate-in zoom-in duration-300">
                                                        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                                                        </svg>
                                                        Flagged for Review
                                                    </div>
                                                )}

                                                <button
                                                    onClick={() => {
                                                        stopCamera();
                                                        setIsMarkingAttendance(false);
                                                        setAttendanceStep('idle');
                                                    }}
                                                    className="w-full h-12 bg-gray-50 text-gray-400 rounded-xl font-bold text-sm hover:bg-gray-100 transition-all"
                                                >
                                                    Cancel
                                                </button>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            )}

                            {/* GPS Locking Overlay */}
                            {isLocationChecking && (
                                <div className="fixed inset-0 z-[110] flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-[2px] animate-in fade-in duration-300">
                                    <div className="bg-white rounded-3xl w-full max-w-sm shadow-2xl overflow-hidden border border-gray-100 p-8 text-center">
                                        <div className="relative w-20 h-20 mx-auto mb-6">
                                            <div className="absolute inset-0 border-4 border-blue-50 rounded-full"></div>
                                            <div
                                                className="absolute inset-0 border-4 border-blue-600 rounded-full border-t-transparent animate-spin"
                                                style={{ borderRightColor: 'transparent' }}
                                            ></div>
                                            <div className="absolute inset-0 flex items-center justify-center">
                                                <svg className="w-8 h-8 text-blue-600 animate-pulse" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                                                </svg>
                                            </div>
                                        </div>

                                        <h3 className="ui-page-title font-black text-gray-900 mb-2">
                                            {isWifiFallback ? "Switching to WiFi..." : "Locking GPS..."}
                                        </h3>
                                        <p className="text-gray-500 text-sm mb-6 font-medium">
                                            {isWifiFallback ? "GPS weak. Using network-based location..." : "Connecting to satellites for high accuracy attendance"}
                                        </p>

                                        <div className="space-y-4">
                                            <div className="flex items-center justify-between px-1">
                                                <span className="text-[10px] font-black text-blue-600 uppercase tracking-widest">Accuracy</span>
                                                <span className={`text-xs font-bold ${gpsAccuracy && gpsAccuracy <= 100 ? 'text-green-600' : 'text-orange-500'}`}>
                                                    {gpsAccuracy ? `${gpsAccuracy}m` : 'Calculating...'}
                                                </span>
                                            </div>

                                            <div className="w-full h-3 bg-gray-100 rounded-full overflow-hidden">
                                                <div
                                                    className="h-full bg-blue-600 transition-all duration-500 rounded-full shadow-[0_0_10px_rgba(37,99,235,0.4)]"
                                                    style={{ width: `${lockProgress}%` }}
                                                ></div>
                                            </div>

                                            <p className="text-[11px] text-gray-400 font-bold italic animate-bounce">
                                                {isWifiFallback
                                                    ? "📶 Scanning nearby networks..."
                                                    : (gpsAccuracy && gpsAccuracy > 300
                                                        ? "📍 Move closer to a window for faster lock"
                                                        : "Please wait, filtering network signal...")}
                                            </p>
                                        </div>

                                        <button
                                            onClick={() => setIsLocationChecking(false)}
                                            className="mt-8 text-xs font-bold text-gray-400 hover:text-red-500 transition-colors"
                                        >
                                            Cancel Verification
                                        </button>
                                    </div>
                                </div>
                            )}
    </>
  );
}
