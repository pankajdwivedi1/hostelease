"use client";

import React from "react";
import { useRouter } from "next/navigation";
import { formatDateDDMMYYYY } from "@/lib/dateFormat";
import { showToast } from "@/lib/toast";
import * as faceMatching from "@/lib/faceMatching";
import { getStudentCampusStatusDisplay } from "@/lib/studentDashboardHelpers";
import {
  clampShortLeaveToInput,
  getMaxShortLeaveToInput,
  validateShortLeaveDuration,
} from "@/lib/leaveRules";

const HOME_LEAVE_REASONS = [
  "Going Home / Visiting Family",
  "Festival Celebration / Holidays",
  "Family Function / Marriage Ceremony",
  "Medical Treatment / Health Issue",
  "Academic / Competitive Examination",
  "Internship / Job Interview / Placement Drive",
  "Educational Seminar / Workshop / College Event",
  "Urgent Family Emergency",
  "Semester Break / Vacation Leave",
  "Government Document / Official Work",
  "Other (Please Specify)"
];

const SHORT_LEAVE_REASONS = [
  "Market / Personal Shopping",
  "Doctor / Clinic / Medical Checkup",
  "Library / Study Material / Books",
  "Coaching / Class / Project Work",
  "Bank / ATM / Official Document Work",
  "Family Meet (Local)",
  "Emergency / Urgent Work",
  "Other (Please Specify)"
];

export interface StudentAttendanceActionSectionProps {
  gridColsClass: string;
  studentProfile: any;
  isCurrentHomeLeave: boolean;
  activePerm?: any;
  isAtHostel: boolean;
  isParentView?: boolean;
  attendanceWindow: any;
  attendanceDisplay: any;
  isAttendanceMarked: boolean;
  isOverdue: boolean;
  bankSettings: any;
  paymentHistory?: any[];
  setShowFeeDetailsModal: (val: boolean) => void;
  setShowPaymentModal: (val: boolean) => void;
  setShowPermissionsHistory: (val: boolean) => void;
  isMarkingAttendance: boolean;
  attendanceStep: string;
  attendanceRetryCount: number;
  attendanceFailedReason: string;
  setAttendanceFailedReason: (val: string) => void;
  setAttendanceStep: (val: any) => void;
  setIsMarkingAttendance: (val: boolean) => void;
  setHighlightLocation: (val: boolean) => void;
  handleMarkAttendance: (retryCount?: number) => void;
  hasActiveLeave: boolean;
  latestPermission: any;
  showRequestForm: boolean;
  setShowRequestForm: (val: boolean) => void;
  setRequestType: (val: any) => void;
  setLeaveReasonCategory: (val: string) => void;
  setCustomLeaveReason: (val: string) => void;
  setReason: (val: string) => void;
  setFromDateTime: (val: string) => void;
  setToDateTime: (val: string) => void;
  handleRequestPermission: (type: string) => void;
  isOnCampusWifi: boolean;
  fetchStudentHistoryData: () => Promise<void> | void;
  highlightLocation?: boolean;
  getAccurateLocation?: (mode?: string) => Promise<any> | void;
  isLocationChecking?: boolean;
  startCamera?: () => void;
  requestType?: string;
  fromDateTime?: string;
  toDateTime?: string;
  leaveReasonCategory?: string;
  customLeaveReason?: string;
  reason?: string;
  submitting?: boolean;
}

export default function StudentAttendanceActionSection({
  gridColsClass,
  studentProfile,
  isCurrentHomeLeave,
  activePerm,
  isAtHostel,
  isParentView,
  attendanceWindow,
  attendanceDisplay,
  isAttendanceMarked,
  isOverdue,
  bankSettings,
  paymentHistory = [],
  setShowFeeDetailsModal,
  setShowPaymentModal,
  setShowPermissionsHistory,
  isMarkingAttendance,
  attendanceStep,
  attendanceRetryCount,
  attendanceFailedReason,
  setAttendanceFailedReason,
  setAttendanceStep,
  setIsMarkingAttendance,
  setHighlightLocation,
  handleMarkAttendance,
  hasActiveLeave,
  latestPermission,
  showRequestForm,
  setShowRequestForm,
  setRequestType,
  setLeaveReasonCategory,
  setCustomLeaveReason,
  setReason,
  setFromDateTime,
  setToDateTime,
  handleRequestPermission,
  isOnCampusWifi,
  fetchStudentHistoryData,
  highlightLocation = false,
  getAccurateLocation = () => {},
  isLocationChecking = false,
  startCamera = () => {},
  requestType = "gatepass",
  fromDateTime = "",
  toDateTime = "",
  leaveReasonCategory = "",
  customLeaveReason = "",
  reason = "",
  submitting = false,
}: StudentAttendanceActionSectionProps) {
  const router = useRouter();
  const [isLeaveReasonOpen, setIsLeaveReasonOpen] = React.useState(false);
  const campusStatus = getStudentCampusStatusDisplay(studentProfile, latestPermission);
  return (
    <>
                            {/* Mobile / Tablet Quick Info & Action Rows (moved to left vertical sidebar on lg: laptop/desktop) */}
                            <div className="lg:hidden">
                            {/* Quick Info Grid */}
                            <div className={`grid grid-cols-2 ${gridColsClass} gap-2 sm:gap-3 mb-2`} style={{ fontFamily: 'var(--font-lora), Cambria' }}>
                                <div className={`h-11.5 sm:h-12 px-2.5 sm:px-3 rounded-xl border-2 shadow-sm flex flex-col justify-center overflow-hidden min-w-0 ${campusStatus.cardClass}`}>
                                    <span className={`block text-[7.5px] font-black uppercase tracking-[0.2em] leading-none mb-1 truncate ${campusStatus.labelClass}`}>Current Status</span>
                                    <div className="flex items-center gap-1.5 min-w-0">
                                        <div className={`w-2.5 h-2.5 rounded-full shrink-0 ${campusStatus.dotClass}`} />
                                        <p className={`text-[9.5px] md:text-[11px] font-black uppercase tracking-tight truncate ${campusStatus.textClass}`}>{campusStatus.statusText}</p>
                                    </div>
                                </div>
                                <div className="h-11.5 sm:h-12 bg-gradient-to-br from-sky-50 via-blue-50 to-indigo-50 px-2.5 sm:px-3 rounded-xl border-2 border-sky-200 shadow-sm flex flex-col justify-center overflow-hidden min-w-0">
                                    <span className="block text-[7.5px] font-black uppercase tracking-[0.2em] leading-none mb-1 text-sky-800 truncate">Hostel & Room</span>
                                    <p className="text-[9.5px] md:text-[11px] font-black text-slate-900 uppercase tracking-tight truncate">{studentProfile.hostelName}<span className="text-blue-700 font-black ml-1">#{studentProfile.roomNumber}</span></p>
                                </div>
                                {!isParentView && (
                                    <div className={`h-11.5 sm:h-12 px-2.5 sm:px-3 rounded-xl border-2 shadow-sm flex items-center justify-between gap-1 transition-all duration-500 overflow-hidden min-w-0 ${highlightLocation ? 'bg-amber-100 border-amber-400 ring-4 ring-amber-300 shadow-xl scale-[1.02]' : isAtHostel ? 'bg-gradient-to-br from-teal-50 via-emerald-50 to-teal-100 border-teal-200 text-teal-950' : 'bg-gradient-to-br from-rose-50 via-pink-50 to-rose-100 border-rose-200 text-rose-950'}`}>
                                        <div className="flex flex-col overflow-hidden min-w-0">
                                            <span className={`block text-[7.5px] font-black uppercase tracking-[0.2em] leading-none mb-1 truncate ${highlightLocation ? 'text-amber-800 animate-pulse' : isAtHostel ? 'text-teal-800' : 'text-rose-800'}`}>Location Lock</span>
                                            <p className={`text-[9.5px] md:text-[11px] font-black uppercase tracking-tight truncate ${isAtHostel ? 'text-teal-950' : 'text-rose-950'}`}>{isAtHostel ? '📍 Verified' : '❌ Not Verified'}</p>
                                        </div>
                                        <button
                                            onClick={() => {
                                                setHighlightLocation(false);
                                                getAccurateLocation();
                                            }}
                                            disabled={isLocationChecking}
                                            className={`p-1.5 rounded-lg transition-all ${isAtHostel ? 'bg-emerald-200/60 text-emerald-800' : 'bg-rose-200/60 text-rose-800 hover:bg-rose-200'} ${highlightLocation ? 'animate-bounce' : ''}`}
                                            title="Refresh Location"
                                        >
                                            {isLocationChecking ? (
                                                <div className="w-4 h-4 border-2 border-blue-600/30 border-t-blue-600 rounded-full animate-spin" />
                                            ) : (
                                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                                                </svg>
                                            )}
                                        </button>
                                    </div>
                                )}

                                <div className="h-11.5 sm:h-12 bg-gradient-to-br from-purple-50 via-indigo-50 to-blue-50 px-2.5 sm:px-3 rounded-xl border-2 border-purple-200 shadow-sm flex items-center justify-between gap-1 overflow-hidden min-w-0">
                                    <div className="flex flex-col overflow-hidden min-w-0">
                                        <span className="block text-[7.5px] font-black uppercase tracking-[0.2em] leading-none mb-1 text-purple-800 truncate">Daily Attendance</span>
                                        <p className={`text-[9.5px] md:text-[11px] font-black uppercase tracking-tight truncate ${isParentView ? attendanceDisplay.textColor : 'text-purple-950'}`}>
                                            {isParentView ? (
                                                attendanceDisplay.text
                                            ) : (
                                                isAttendanceMarked ? '✅ Saved' : `🕒 ${attendanceWindow.start} - ${attendanceWindow.end}`
                                            )}
                                        </p>
                                    </div>
                                    {isParentView ? (
                                        <div className={`p-1.5 rounded-lg ${attendanceDisplay.iconBg}`} title={attendanceDisplay.text}>
                                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d={attendanceDisplay.iconPath} />
                                            </svg>
                                        </div>
                                    ) : (
                                        <button
                                            onMouseEnter={() => faceMatching.loadFaceApiModels(true).catch(() => {})}
                                            onTouchStart={() => faceMatching.loadFaceApiModels(false).catch(() => {})}
                                            onClick={() => handleMarkAttendance(0)}
                                            disabled={isAttendanceMarked}
                                            className={`p-1.5 rounded-lg transition-colors ${
                                                isAttendanceMarked 
                                                ? 'bg-green-100 text-green-600' 
                                                : 'bg-indigo-50 text-indigo-600 hover:bg-indigo-100 active:bg-indigo-200'
                                            }`}
                                        >
                                            {isAttendanceMarked ? (
                                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                                                </svg>
                                            ) : (
                                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" />
                                                </svg>
                                            )}
                                        </button>
                                    )}
                                </div>

                                {isParentView && (
                                    <button
                                        onMouseEnter={() => fetchStudentHistoryData()}
                                        onTouchStart={() => fetchStudentHistoryData()}
                                        onClick={() => setShowPermissionsHistory(true)}
                                        className="h-11.5 sm:h-12 bg-white px-2.5 sm:px-3 rounded-xl border border-gray-100 shadow-sm flex items-center justify-between gap-1 overflow-hidden min-w-0 hover:bg-gray-50 transition-all cursor-pointer text-left"
                                    >
                                        <div className="flex flex-col overflow-hidden min-w-0">
                                            <span className="block text-[7.5px] font-black uppercase tracking-[0.2em] leading-none mb-1 text-gray-400 opacity-70 truncate">Permissions & History</span>
                                            <p className="text-[9px] md:text-[10.5px] font-black uppercase tracking-tight text-gray-700 truncate">🚪 Outing & Attendance</p>
                                        </div>
                                        <div className="p-1 rounded-lg bg-gray-50 text-gray-500 shrink-0">
                                            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                                            </svg>
                                        </div>
                                    </button>
                                )}


                                {!isParentView && bankSettings?.isPaymentEnabled && (
                                    <div className="bg-white p-2 md:p-2.5 rounded-2xl border border-gray-100 shadow-sm flex items-center justify-between gap-1 transition-all hover:border-blue-200 group col-span-2 lg:col-span-1">

                                        <div className="flex-1">
                                            <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1">Fee Payment</p>
                                            <p className={`text-[12px] font-bold ${paymentHistory.some(p => p.status === 'verified') ? 'text-green-600' : 'text-orange-500'}`}>
                                                {paymentHistory.some(p => p.status === 'verified') ? '✅ Paid' :
                                                    paymentHistory.some(p => p.status === 'pending') ? '⏳ Verifying' : '🔴 Unpaid'}
                                            </p>
                                        </div>
                                        <button
                                            onClick={() => setShowPaymentModal(true)}
                                            className={`p-2 rounded-lg transition-all active:scale-95 flex items-center gap-2 ${paymentHistory.some(p => p.status === 'verified') ? 'bg-green-50 text-green-600' : 'bg-blue-600 text-white shadow-lg shadow-blue-100'}`}
                                            title="Payment Details"
                                        >
                                            <span className="text-[10px] font-black uppercase tracking-tight px-1">{paymentHistory.some(p => p.status === 'verified') ? 'View' : 'Pay'}</span>
                                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                {paymentHistory.some(p => p.status === 'verified') ? (
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                                                ) : (
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M13 10V3L4 14h7v7l9-11h-7z" />
                                                )}
                                            </svg>
                                        </button>
                                    </div>
                                )}
                            </div>

                            {/* Action Buttons Row */}
                            {!isParentView && (
                                <div className="grid grid-cols-2 gap-2 sm:gap-3 mb-2 sm:mb-4">
                                    <button
                                        onClick={() => router.push("/getpass/scan")}
                                        className="w-full h-11.5 sm:h-12 rounded-xl bg-gradient-to-r from-indigo-50 via-blue-50 to-indigo-100 border-2 border-indigo-200 text-indigo-950 font-black hover:border-indigo-400 transition-all flex flex-row items-center justify-start gap-2.5 group px-3 text-left shadow-sm"
                                    >
                                        <div className="w-8 h-8 shrink-0 bg-indigo-200/60 rounded-lg flex items-center justify-center group-hover:scale-110 transition-transform">
                                            <svg className="w-4 h-4 text-indigo-700" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 4v1m6 11h2m-6 0h-2v4m0-11v3m0 0h.01M12 12h4.01M16 20h4M4 12h4m12 0h.01M5 8h2a1 1 0 001-1V5a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1zm12 0h2a1 1 0 001-1V5a1 1 0 00-1-1h-2a1 1 0 00-1 1v2a1 1 0 001 1zM5 20h2a1 1 0 001-1v-2a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1z" />
                                            </svg>
                                        </div>
                                        <div className="flex flex-col overflow-hidden min-w-0">
                                            <span className="block text-[8px] font-black uppercase tracking-[0.2em] leading-none mb-1 text-indigo-800 truncate">Gatepass</span>
                                            <span className="text-[10px] md:text-xs font-black text-indigo-950 uppercase tracking-tight block truncate">Scan QR code</span>
                                        </div>
                                    </button>

                                    {/* ⚡ SECONDARY ACTION: Go to Leave */}
                                    {studentProfile?.studentStatus !== "out" && (
                                        <button
                                            onClick={() => {
                                                if (hasActiveLeave) {
                                                    showToast("⚠️ You already have an active leave request. Use 'Edit Leave' or 'Cancel Leave' on your card below.", "info");
                                                    return;
                                                }
                                                if (!isAtHostel && !isParentView) {
                                                    setHighlightLocation(true);
                                                    // Scroll to top to show the location card
                                                    window.scrollTo({ top: 0, behavior: 'smooth' });
                                                    alert("📍 Location Verification Required\n\nPlease verify your location first by clicking the location icon at the top of your dashboard.");
                                                    return;
                                                }
                                                setRequestType("leave");
                                                setShowRequestForm(true);
                                            }}
                                            className={`w-full h-11.5 sm:h-12 rounded-xl font-black border-2 transition-all flex flex-row items-center justify-start gap-2.5 group px-3 text-left shadow-sm ${
                                                hasActiveLeave
                                                    ? "bg-gradient-to-r from-slate-50 via-gray-50 to-slate-100 border-slate-200 text-slate-500 cursor-pointer"
                                                    : (isAtHostel || isParentView)
                                                        ? "bg-gradient-to-r from-amber-50 via-orange-50 to-amber-100 border-amber-300 text-amber-950 hover:border-amber-400"
                                                        : "bg-gradient-to-r from-slate-50 via-gray-100 to-slate-50 border-slate-300 text-slate-800 hover:border-slate-400"
                                                }`}
                                        >
                                            <div className={`w-8 h-8 shrink-0 rounded-lg flex items-center justify-center transition-all ${
                                                hasActiveLeave
                                                    ? "bg-slate-200/80 text-slate-600"
                                                    : (isAtHostel || isParentView)
                                                        ? "bg-amber-200/60 text-amber-800 group-hover:scale-110"
                                                        : "bg-slate-200/80 text-slate-700"
                                            }`}>
                                                {hasActiveLeave ? (
                                                    <span className="text-sm">⏳</span>
                                                ) : (
                                                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
                                                    </svg>
                                                )}
                                            </div>
                                            <div className="flex flex-col overflow-hidden min-w-0">
                                                <span className={`block text-[8px] font-black uppercase tracking-[0.2em] leading-none mb-1 truncate ${
                                                    hasActiveLeave ? "text-slate-500" : (isAtHostel || isParentView) ? "text-amber-800" : "text-slate-600"
                                                }`}>
                                                    {hasActiveLeave ? "Active Leave" : "Leave Request"}
                                                </span>
                                                <span className={`text-[10px] md:text-xs font-black uppercase tracking-tight block truncate ${
                                                    hasActiveLeave ? "text-slate-700 font-bold" : (isAtHostel || isParentView) ? "text-amber-950" : "text-slate-800"
                                                }`}>
                                                    {hasActiveLeave ? "Pending / In Progress" : (isAtHostel || isParentView) ? "Go to Home" : "Locked"}
                                                </span>
                                            </div>
                                        </button>
                                    )}
                                </div>
                            )}

                            {!isParentView && (
                                <div className="grid grid-cols-2 gap-2 sm:gap-3 mb-3 sm:mb-6">
                                    <button
                                        onMouseEnter={() => fetchStudentHistoryData()}
                                        onTouchStart={() => fetchStudentHistoryData()}
                                        onClick={() => setShowPermissionsHistory(true)}
                                        className="w-full h-11.5 sm:h-12 rounded-xl bg-gradient-to-r from-teal-50 via-emerald-50 to-teal-100 border-2 border-teal-200 text-teal-950 font-black text-[9.5px] md:text-[11px] uppercase tracking-widest hover:border-teal-400 transition-all flex items-center justify-center gap-1.5 shadow-sm"
                                    >
                                        <span>🚪</span> <span className="truncate text-teal-950 font-black">Outing & Attendance</span>
                                    </button>

                                    {/* 📶 Always-Visible Campus WiFi Status Card (Right side of Outing & Attendance) */}
                                    <div className={`w-full h-11.5 sm:h-12 rounded-xl border-2 transition-all duration-500 flex items-center justify-between px-2.5 sm:px-3 text-left shadow-sm ${
                                        highlightLocation
                                            ? 'bg-amber-100 border-amber-400 ring-4 ring-amber-300 shadow-xl scale-[1.02] animate-pulse'
                                            : isOnCampusWifi
                                                ? 'bg-emerald-50/90 border-emerald-300 text-emerald-950'
                                                : 'bg-amber-50/90 border-amber-300 text-amber-950'
                                    }`}>
                                        {/* Left Side: Icon + Title (Mobile: Compact CAMPUS/WIFI, Desktop: Full Guidance Text) */}
                                        <div className="flex items-center gap-1.5 sm:gap-2 min-w-0 pr-1">
                                            <span className="text-sm sm:text-base shrink-0">📶</span>
                                            {/* Mobile View: Visible ONLY CAMPUS on top line, WIFI on bottom line */}
                                            <div className="flex flex-col min-w-0 justify-center sm:hidden">
                                                <span className="block text-[8px] font-black uppercase tracking-wider leading-tight">
                                                    CAMPUS
                                                </span>
                                                <span className="block text-[8px] font-black uppercase tracking-wider leading-tight">
                                                    WIFI
                                                </span>
                                            </div>
                                            {/* Desktop View: Full Title + Guidance text re-implemented in the yellow area */}
                                            <div className="hidden sm:flex flex-col min-w-0">
                                                <span className="block text-[7.5px] sm:text-[8.5px] font-black uppercase tracking-wider leading-none mb-0.5 opacity-70 truncate">
                                                    Campus WiFi
                                                </span>
                                                <p className={`text-[8px] sm:text-[9.5px] font-semibold leading-tight line-clamp-1 md:line-clamp-2 ${
                                                    isOnCampusWifi ? 'text-emerald-800' : 'text-amber-800'
                                                }`}>
                                                    {isOnCampusWifi
                                                        ? 'Connected to hostel WiFi for smooth attendance.'
                                                        : 'Connect to your hostel WiFi for smooth attendance without GPS errors.'
                                                    }
                                                </p>
                                            </div>
                                        </div>

                                        {/* Right Side: OFFLINE/ONLINE Badge + CONNECTED / NOT CONNECTED underneath */}
                                        <div className="shrink-0 flex flex-col items-end justify-center pl-1 border-l border-amber-200/60 sm:pl-2">
                                            <div className="flex items-center gap-1">
                                                <span className={`inline-block w-2 h-2 sm:w-2.5 sm:h-2.5 rounded-full ${
                                                    isOnCampusWifi
                                                        ? 'bg-emerald-500 animate-pulse shadow-sm shadow-emerald-500/50'
                                                        : 'bg-red-500 animate-pulse shadow-sm shadow-red-500/50'
                                                }`} />
                                                <span className={`text-[7.5px] sm:text-[9px] font-black uppercase tracking-widest px-1.5 py-0.5 rounded-md ${
                                                    isOnCampusWifi
                                                        ? 'bg-emerald-200/80 text-emerald-950 border border-emerald-300'
                                                        : 'bg-red-100 text-red-700 border border-red-200'
                                                }`}>
                                                    {isOnCampusWifi ? 'ONLINE' : 'OFFLINE'}
                                                </span>
                                            </div>
                                            <span className={`text-[7px] sm:text-[8px] font-black uppercase tracking-tight mt-0.5 ${
                                                isOnCampusWifi ? 'text-emerald-700' : 'text-red-600'
                                            }`}>
                                                {isOnCampusWifi ? 'CONNECTED' : 'NOT CONNECTED'}
                                            </span>
                                        </div>
                                    </div>

                                    {bankSettings?.isPaymentEnabled && (
                                        <button
                                            onClick={() => setShowFeeDetailsModal(true)}
                                            className="w-full h-12 rounded-xl bg-gray-50 border border-gray-200 text-gray-500 font-bold text-[9px] md:text-[11px] uppercase tracking-widest hover:bg-gray-100 transition-all flex items-center justify-center gap-1.5 text-center leading-tight col-span-2"
                                        >
                                            <span>💳</span> <span className="truncate">View Fee Details</span>
                                        </button>
                                    )}
                                </div>
                            )}
                            </div>

                            {/* ⭐ PROGRESS INDICATORS - Visible on all viewports when marking attendance */}
                            {isMarkingAttendance && attendanceStep === 'failed' && (
                                <div className="mb-3 bg-gradient-to-br from-red-50 via-rose-50 to-pink-50 p-4 rounded-2xl border-2 border-red-200 shadow-md animate-in fade-in duration-300">
                                    <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
                                        <div className="flex items-center gap-3">
                                            <div className="w-10 h-10 rounded-full bg-red-100 border border-red-200 flex items-center justify-center text-xl shrink-0">
                                                ❌
                                            </div>
                                            <div>
                                                <h4 className="text-sm font-black text-red-900 leading-tight">
                                                    Attendance Failed: {attendanceFailedReason.includes('Mobile') || attendanceFailedReason.includes('Screen') ? 'Mobile Screen Detected' : 'Identity Mismatch'}
                                                </h4>
                                                <p className="text-xs text-red-600 font-medium mt-0.5">
                                                    {attendanceFailedReason || "Please present your real physical face directly to the camera."}
                                                </p>
                                                <p className="text-xs text-amber-700 font-semibold mt-1">
                                                    💡 Having trouble? Please look straight into the camera in good lighting or contact your Hostel Warden.
                                                </p>
                                            </div>
                                        </div>
                                        <div className="flex flex-col sm:flex-row gap-2 shrink-0">
                                            <button
                                                onClick={() => {
                                                    setAttendanceStep('idle');
                                                    setIsMarkingAttendance(false);
                                                    setAttendanceFailedReason('');
                                                    startCamera();
                                                }}
                                                className="px-5 py-2.5 bg-red-600 hover:bg-red-700 active:scale-95 text-white font-bold text-xs rounded-xl shadow transition-all flex items-center gap-1.5"
                                            >
                                                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                                                </svg>
                                                TRY AGAIN
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            )}

                            {isMarkingAttendance && attendanceStep !== 'idle' && attendanceStep !== 'failed' && (
                                <div className="mb-3 bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50 p-3 rounded-2xl border-2 border-blue-200 shadow-lg">
                                    <div className="flex items-center gap-3">
                                        <div className="flex-1 space-y-2">
                                            <div className={`flex items-center gap-2 text-xs font-bold transition-all ${attendanceStep === 'gps' ? 'text-blue-700 animate-pulse' : attendanceStep === 'accuracy' || attendanceStep === 'saving' || attendanceStep === 'done' ? 'text-green-600' : 'text-gray-400'}`}>
                                                {attendanceStep === 'gps' ? (
                                                    <div className="w-4 h-4 border-2 border-blue-600/30 border-t-blue-600 rounded-full animate-spin" />
                                                ) : (
                                                    <span className="text-base">{(['accuracy', 'saving', 'done'].includes(attendanceStep)) ? '✅' : '🛰️'}</span>
                                                )}
                                                <span>{(['accuracy', 'saving', 'done'].includes(attendanceStep)) ? 'GPS Verified' : 'Verifying GPS location...'}</span>
                                            </div>

                                            {(['accuracy', 'saving', 'done'].includes(attendanceStep)) && (
                                                <div className={`flex items-center gap-2 text-xs font-bold transition-all ${attendanceStep === 'accuracy' ? 'text-blue-700 animate-pulse' : attendanceStep === 'saving' || attendanceStep === 'done' ? 'text-green-600' : 'text-gray-400'}`}>
                                                    {attendanceStep === 'accuracy' ? (
                                                        <div className="w-4 h-4 border-2 border-blue-600/30 border-t-blue-600 rounded-full animate-spin" />
                                                    ) : (
                                                        <span className="text-base">{(['saving', 'done'].includes(attendanceStep)) ? '✅' : '📍'}</span>
                                                    )}
                                                    <span>{(['saving', 'done'].includes(attendanceStep)) ? 'Accuracy Confirmed' : 'Checking location accuracy...'}</span>
                                                </div>
                                            )}

                                            {(['saving', 'done'].includes(attendanceStep)) && (
                                                <div className={`flex items-center gap-2 text-xs font-bold transition-all ${attendanceStep === 'saving' ? 'text-blue-700 animate-pulse' : attendanceStep === 'done' ? 'text-green-600' : 'text-gray-400'}`}>
                                                    {attendanceStep === 'saving' ? (
                                                        <div className="w-4 h-4 border-2 border-blue-600/30 border-t-blue-600 rounded-full animate-spin" />
                                                    ) : (
                                                        <span className="text-base">{attendanceStep === 'done' ? '✅' : '💾'}</span>
                                                    )}
                                                    <span>{attendanceStep === 'done' ? 'Attendance marked successfully!' : 'Marking attendance...'}</span>
                                                </div>
                                            )}

                                            {attendanceStep === 'error' && (
                                                <div className="flex items-center gap-2 text-xs font-bold text-red-600">
                                                    <span className="text-base">❌</span>
                                                    <span>Retrying... (Attempt {attendanceRetryCount + 1}/3)</span>
                                                </div>
                                            )}
                                        </div>

                                        <div className="w-20 h-20 relative">
                                            <svg className="w-full h-full transform -rotate-90">
                                                <circle cx="40" cy="40" r="35" stroke="#e5e7eb" strokeWidth="6" fill="none" />
                                                <circle
                                                    cx="40"
                                                    cy="40"
                                                    r="35"
                                                    stroke={attendanceStep === 'error' ? '#ef4444' : attendanceStep === 'done' ? '#10b981' : '#3b82f6'}
                                                    strokeWidth="6"
                                                    fill="none"
                                                    strokeDasharray="220"
                                                    strokeDashoffset={220 - (220 * (attendanceStep === 'gps' ? 0.33 : attendanceStep === 'accuracy' ? 0.66 : attendanceStep === 'saving' || attendanceStep === 'done' ? 1 : 0))}
                                                    className="transition-all duration-500"
                                                />
                                            </svg>
                                            <div className="absolute inset-0 flex items-center justify-center">
                                                <span className="text-sm font-black text-gray-700">
                                                    {attendanceStep === 'gps' ? '33%' : attendanceStep === 'accuracy' ? '66%' : attendanceStep === 'saving' || attendanceStep === 'done' ? '100%' : '0%'}
                                                </span>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            )}

                            {showRequestForm && (
                                <div className="p-3.5 sm:p-5 md:p-6 rounded-2xl sm:rounded-3xl border border-blue-100 bg-gradient-to-br from-white to-blue-50/30 shadow-xl shadow-blue-100/50 space-y-3 sm:space-y-4 md:space-y-6 mb-3 sm:mb-6 animate-in slide-in-from-top-4 duration-300">
                                    <div className="flex flex-row items-center justify-between gap-1.5 sm:gap-2 mb-1 sm:mb-2">
                                        <h3 className="text-[10px] sm:text-xs md:text-sm font-bold text-gray-900 tracking-tight truncate">
                                            {requestType === 'short_leave' ? '⏱️ New short leave request' : requestType === 'leave' ? '🏠 New home leave request' : '🚶‍♂️ New gatepass request'}
                                        </h3>
                                        <div className="inline-flex items-center gap-1 sm:gap-0 sm:p-1 sm:bg-slate-100 sm:rounded-xl sm:border sm:border-slate-200 shrink-0">
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    setRequestType("leave");
                                                    setLeaveReasonCategory("");
                                                    setReason("");
                                                    setIsLeaveReasonOpen(false);
                                                }}
                                                className={`px-2 py-0.5 sm:px-3 sm:py-1 text-[9px] sm:text-xs font-bold sm:font-black rounded-lg transition-all flex items-center gap-1 sm:gap-1.5 whitespace-nowrap ${
                                                    requestType === "leave"
                                                        ? "bg-white text-blue-700 shadow-sm border border-blue-200/60"
                                                        : "text-slate-600 hover:text-slate-900"
                                                }`}
                                            >
                                                <span>🏠</span>
                                                <span>Home Leave</span>
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    setRequestType("short_leave");
                                                    setLeaveReasonCategory("");
                                                    setReason("");
                                                    setToDateTime(clampShortLeaveToInput(fromDateTime, toDateTime));
                                                    setIsLeaveReasonOpen(false);
                                                }}
                                                className={`px-2 py-0.5 sm:px-3 sm:py-1 text-[9px] sm:text-xs font-bold sm:font-black rounded-lg transition-all flex items-center gap-1 sm:gap-1.5 whitespace-nowrap ${
                                                    requestType === "short_leave"
                                                        ? "bg-amber-500 text-white shadow-sm"
                                                        : "text-slate-600 hover:text-slate-900"
                                                }`}
                                            >
                                                <span>⏱️</span>
                                                <span>Short Leave</span>
                                            </button>
                                        </div>
                                    </div>

                                    <div className="grid grid-cols-2 gap-2 md:gap-4">
                                        <div>
                                            <label className="block text-[8px] sm:text-[9px] md:text-[10px] font-bold text-gray-500 tracking-normal mb-1 sm:mb-1.5 px-1">
                                                From date & time
                                            </label>
                                            <input
                                                type="datetime-local"
                                                value={fromDateTime}
                                                onChange={(e) => {
                                                    const nextFrom = e.target.value;
                                                    setFromDateTime(nextFrom);
                                                    if (requestType === "short_leave") {
                                                        setToDateTime(clampShortLeaveToInput(nextFrom, toDateTime));
                                                    }
                                                }}
                                                className="w-full h-9 sm:h-10 md:h-12 px-2.5 md:px-4 rounded-xl border border-gray-200 bg-white text-[10px] sm:text-xs md:text-sm text-gray-800 font-bold focus:ring-4 focus:ring-blue-500/10 focus:border-blue-500 transition-all outline-none tracking-tighter sm:tracking-normal"
                                            />
                                        </div>
                                        <div>
                                            <label className="flex items-center justify-between text-[8px] sm:text-[9px] md:text-[10px] font-bold text-gray-500 tracking-normal mb-1 sm:mb-1.5 px-1">
                                                <span>To date & time</span>
                                                {requestType === "short_leave" && (
                                                    <span className="text-[8px] sm:text-[9px] font-bold text-amber-600 bg-amber-50 border border-amber-200 px-1.5 py-0.5 rounded-full">
                                                        Max 6 hrs
                                                    </span>
                                                )}
                                            </label>
                                            <input
                                                type="datetime-local"
                                                value={toDateTime}
                                                min={fromDateTime || undefined}
                                                max={requestType === "short_leave" && fromDateTime ? getMaxShortLeaveToInput(fromDateTime) : undefined}
                                                onChange={(e) => setToDateTime(e.target.value)}
                                                className="w-full h-9 sm:h-10 md:h-12 px-2.5 md:px-4 rounded-xl border border-gray-200 bg-white text-[10px] sm:text-xs md:text-sm text-gray-800 font-bold focus:ring-4 focus:ring-blue-500/10 focus:border-blue-500 transition-all outline-none tracking-tighter sm:tracking-normal"
                                            />
                                        </div>
                                    </div>
                                    {requestType === "short_leave" && fromDateTime && toDateTime && (() => {
                                        const check = validateShortLeaveDuration(fromDateTime, toDateTime, requestType);
                                        if (check.valid) return null;
                                        return (
                                            <p className="text-[10px] sm:text-xs font-bold px-2.5 py-1.5 rounded-xl border bg-red-50 text-red-700 border-red-200">
                                                {`⚠️ ${check.error}`}
                                            </p>
                                        );
                                    })()}

                                    {(requestType === 'leave' || requestType === 'short_leave') ? (
                                        <div className="space-y-2.5 sm:space-y-3">
                                            <div className="relative flex flex-row sm:flex-col items-end sm:items-stretch gap-1.5 sm:gap-3">
                                                <div className="flex-1 min-w-0">
                                                    <label className="block text-[8px] sm:text-[9px] md:text-[10px] font-bold text-gray-500 tracking-normal mb-1 sm:mb-1.5 px-1">
                                                        {requestType === 'short_leave' ? 'Reason for short leave' : 'Reason for home leave'}
                                                    </label>
                                                    <div>
                                                        <button
                                                            type="button"
                                                            onClick={() => setIsLeaveReasonOpen((prev) => !prev)}
                                                            aria-haspopup="listbox"
                                                            aria-expanded={isLeaveReasonOpen}
                                                            className="w-full h-9 sm:h-10 md:h-12 px-2 sm:px-3 md:px-4 rounded-xl border border-gray-200 bg-white text-[10px] sm:text-xs md:text-sm text-gray-800 font-bold focus:ring-4 focus:ring-blue-500/10 focus:border-blue-500 transition-all outline-none cursor-pointer flex items-center justify-between gap-1.5 text-left font-sans"
                                                        >
                                                            <span className={`truncate ${leaveReasonCategory ? "text-gray-800" : "text-gray-500"}`}>
                                                                {leaveReasonCategory || `-- Select Reason for ${requestType === 'short_leave' ? 'Short Leave' : 'Leave'} --`}
                                                            </span>
                                                            <svg
                                                                className={`w-3.5 h-3.5 sm:w-4 sm:h-4 text-gray-400 shrink-0 transition-transform duration-200 ${isLeaveReasonOpen ? "rotate-180 text-blue-500" : ""}`}
                                                                fill="none"
                                                                stroke="currentColor"
                                                                viewBox="0 0 24 24"
                                                            >
                                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M19 9l-7 7-7-7" />
                                                            </svg>
                                                        </button>

                                                        {isLeaveReasonOpen && (
                                                            <>
                                                                <div
                                                                    className="fixed inset-0 z-30"
                                                                    onClick={() => setIsLeaveReasonOpen(false)}
                                                                />
                                                                <div
                                                                    role="listbox"
                                                                    className="absolute left-0 right-0 top-full mt-1 z-40 max-h-64 overflow-y-auto bg-white border border-gray-200 rounded-xl shadow-xl py-1 divide-y divide-gray-100 font-sans animate-in fade-in zoom-in-95 duration-150"
                                                                >
                                                                    <button
                                                                        type="button"
                                                                        role="option"
                                                                        aria-selected={leaveReasonCategory === ""}
                                                                        onClick={() => {
                                                                            setLeaveReasonCategory("");
                                                                            setReason("");
                                                                            setIsLeaveReasonOpen(false);
                                                                        }}
                                                                        className={`w-full flex items-center justify-between gap-2 px-2.5 sm:px-3.5 py-2 text-left text-[10.5px] sm:text-xs leading-tight whitespace-nowrap transition-colors ${
                                                                            leaveReasonCategory === ""
                                                                                ? "bg-blue-50 text-blue-700 font-bold"
                                                                                : "text-gray-500 font-semibold hover:bg-gray-50 active:bg-blue-50"
                                                                        }`}
                                                                    >
                                                                        <span className="truncate">
                                                                            -- Select Reason for {requestType === 'short_leave' ? 'Short Leave' : 'Leave'} --
                                                                        </span>
                                                                        {leaveReasonCategory === "" && (
                                                                            <svg className="w-3.5 h-3.5 text-blue-600 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.75} d="M5 13l4 4L19 7" />
                                                                            </svg>
                                                                        )}
                                                                    </button>
                                                                    {(requestType === 'short_leave' ? SHORT_LEAVE_REASONS : HOME_LEAVE_REASONS).map((r, i) => {
                                                                        const isSelected = leaveReasonCategory === r;
                                                                        return (
                                                                            <button
                                                                                key={i}
                                                                                type="button"
                                                                                role="option"
                                                                                aria-selected={isSelected}
                                                                                onClick={() => {
                                                                                    setLeaveReasonCategory(r);
                                                                                    if (r === "Other (Please Specify)") {
                                                                                        setReason(customLeaveReason);
                                                                                    } else {
                                                                                        setReason(r);
                                                                                    }
                                                                                    setIsLeaveReasonOpen(false);
                                                                                }}
                                                                                className={`w-full flex items-center justify-between gap-2 px-2.5 sm:px-3.5 py-2 text-left text-[10.5px] sm:text-xs leading-tight whitespace-nowrap transition-colors ${
                                                                                    isSelected
                                                                                        ? "bg-blue-50 text-blue-700 font-bold"
                                                                                        : "text-gray-700 font-semibold hover:bg-gray-50 active:bg-blue-50"
                                                                                }`}
                                                                            >
                                                                                <span className="truncate">{r}</span>
                                                                                {isSelected && (
                                                                                    <svg className="w-3.5 h-3.5 text-blue-600 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.75} d="M5 13l4 4L19 7" />
                                                                                    </svg>
                                                                                )}
                                                                            </button>
                                                                        );
                                                                    })}
                                                                </div>
                                                            </>
                                                        )}
                                                    </div>
                                                </div>

                                                <div className="flex items-center gap-1.5 sm:gap-3 shrink-0 sm:w-full">
                                                    <button
                                                        onClick={() => handleRequestPermission(requestType)}
                                                        disabled={submitting}
                                                        className="px-2.5 sm:px-4 sm:flex-1 h-9 sm:h-10 md:h-11 rounded-xl bg-blue-600 text-white font-bold text-[9.5px] sm:text-[11px] md:text-xs tracking-normal whitespace-nowrap shadow-md sm:shadow-lg shadow-blue-200 hover:bg-blue-700 active:scale-[0.98] transition-all disabled:opacity-50"
                                                    >
                                                        {submitting ? "Processing..." : requestType === 'short_leave' ? 'Request short leave' : 'Request home leave'}
                                                    </button>
                                                    <button
                                                        onClick={() => {
                                                            setShowRequestForm(false);
                                                            setFromDateTime("");
                                                            setToDateTime("");
                                                            setReason("");
                                                            setLeaveReasonCategory("");
                                                            setCustomLeaveReason("");
                                                            setIsLeaveReasonOpen(false);
                                                        }}
                                                        className="w-9 sm:w-auto sm:px-5 md:px-6 h-9 sm:h-10 md:h-11 rounded-xl border border-gray-200 bg-white text-gray-500 font-black text-[10px] sm:text-xs md:text-sm uppercase tracking-widest hover:bg-gray-50 active:scale-[0.98] transition-all flex items-center justify-center shrink-0"
                                                    >
                                                        ✕
                                                    </button>
                                                </div>
                                            </div>

                                            {leaveReasonCategory === "Other (Please Specify)" && (
                                                <div className="animate-in fade-in slide-in-from-top-2 duration-200">
                                                    <label className="block text-[8.5px] sm:text-[9.5px] md:text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1 px-1">
                                                        Please specify your reason
                                                    </label>
                                                    <textarea
                                                        value={customLeaveReason}
                                                        onChange={(e) => {
                                                            const val = e.target.value;
                                                            const wordCount = val.trim() === '' ? 0 : val.trim().split(/\s+/).length;
                                                            if (wordCount <= 100) {
                                                                setCustomLeaveReason(val);
                                                                setReason(val);
                                                            }
                                                        }}
                                                        placeholder={requestType === 'short_leave' ? "Mention purpose (market, doctor, coaching, etc.)" : "Mention if going to home, village, etc."}
                                                        rows={2}
                                                        className="w-full px-2.5 md:px-4 py-2 sm:py-3 rounded-xl border border-gray-200 bg-white text-[10px] sm:text-xs md:text-sm text-gray-800 font-bold placeholder:text-gray-300 focus:ring-4 focus:ring-blue-500/10 focus:border-blue-500 transition-all outline-none resize-none tracking-tighter sm:tracking-normal"
                                                    />
                                                    <p className="text-right text-[9px] sm:text-[10px] text-gray-400 font-bold mt-0.5 uppercase tracking-tighter">
                                                        {(customLeaveReason.trim() === '' ? 0 : customLeaveReason.trim().split(/\s+/).length)}/100 WORDS
                                                    </p>
                                                </div>
                                            )}
                                        </div>
                                    ) : (
                                        <div className="space-y-2.5 sm:space-y-3">
                                            <div>
                                                <label className="block text-[8.5px] sm:text-[9.5px] md:text-[11px] font-black text-gray-400 uppercase tracking-widest mb-1 sm:mb-2 px-1">
                                                    Reason for Short Outing
                                                </label>
                                                <textarea
                                                    value={reason}
                                                    onChange={(e) => {
                                                        const val = e.target.value;
                                                        const wordCount = val.trim() === '' ? 0 : val.trim().split(/\s+/).length;
                                                        if (wordCount <= 100) {
                                                            setReason(val);
                                                        }
                                                    }}
                                                    placeholder="Local market, hospital, etc."
                                                    rows={2}
                                                    className="w-full px-2.5 md:px-4 py-2 sm:py-3 rounded-xl border border-gray-200 bg-white text-[10px] sm:text-xs md:text-sm text-gray-800 font-bold placeholder:text-gray-300 focus:ring-4 focus:ring-blue-500/10 focus:border-blue-500 transition-all outline-none resize-none tracking-tighter sm:tracking-normal"
                                                />
                                                <p className="text-right text-[9px] sm:text-[10px] text-gray-400 font-bold mt-0.5 uppercase tracking-tighter">{(reason.trim() === '' ? 0 : reason.trim().split(/\s+/).length)}/100 WORDS</p>
                                            </div>
                                            <div className="flex gap-2 md:gap-3 pt-1 sm:pt-2">
                                                <button
                                                    onClick={() => handleRequestPermission(requestType)}
                                                    disabled={submitting}
                                                    className="flex-1 h-9 sm:h-10 md:h-11 rounded-xl bg-blue-600 text-white font-bold text-[9px] sm:text-[11px] md:text-xs tracking-normal shadow-md sm:shadow-lg shadow-blue-200 hover:bg-blue-700 active:scale-[0.98] transition-all disabled:opacity-50"
                                                >
                                                    {submitting ? "Processing..." : 'Request outing'}
                                                </button>
                                                <button
                                                    onClick={() => {
                                                        setShowRequestForm(false);
                                                        setFromDateTime("");
                                                        setToDateTime("");
                                                        setReason("");
                                                        setLeaveReasonCategory("");
                                                        setCustomLeaveReason("");
                                                    }}
                                                    className="px-3.5 sm:px-5 md:px-6 h-9 sm:h-10 md:h-11 rounded-xl border border-gray-200 bg-white text-gray-500 font-black text-[10px] sm:text-xs md:text-sm uppercase tracking-widest hover:bg-gray-50 active:scale-[0.98] transition-all"
                                                >
                                                    ✕
                                                </button>
                                            </div>
                                        </div>
                                    )}
                                </div>
                            )}
    </>
  );
}
