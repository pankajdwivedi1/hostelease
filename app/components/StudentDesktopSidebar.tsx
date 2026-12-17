"use client";

import React from "react";
import { useRouter } from "next/navigation";
import { showToast } from "@/lib/toast";
import * as faceMatching from "@/lib/faceMatching";
import { getStudentCampusStatusDisplay } from "@/lib/studentDashboardHelpers";

export interface StudentDesktopSidebarProps {
  studentProfile: any;
  latestPermission: any;
  isParentView?: boolean;
  isAtHostel: boolean;
  highlightLocation?: boolean;
  setHighlightLocation: (val: boolean) => void;
  getAccurateLocation?: (mode?: string) => Promise<any> | void;
  isLocationChecking?: boolean;
  attendanceWindow: any;
  attendanceDisplay: any;
  isAttendanceMarked: boolean;
  handleMarkAttendance: (retryCount?: number) => void;
  hasActiveLeave: boolean;
  setRequestType: (val: any) => void;
  setShowRequestForm: (val: boolean) => void;
  fetchStudentHistoryData: () => Promise<void> | void;
  setShowPermissionsHistory: (val: boolean) => void;
  isOnCampusWifi: boolean;
  bankSettings: any;
  paymentHistory?: any[];
  setShowPaymentModal: (val: boolean) => void;
  setShowFeeDetailsModal: (val: boolean) => void;
}

export default function StudentDesktopSidebar({
  studentProfile,
  latestPermission,
  isParentView = false,
  isAtHostel,
  highlightLocation = false,
  setHighlightLocation,
  getAccurateLocation = () => {},
  isLocationChecking = false,
  attendanceWindow,
  attendanceDisplay,
  isAttendanceMarked,
  handleMarkAttendance,
  hasActiveLeave,
  setRequestType,
  setShowRequestForm,
  fetchStudentHistoryData,
  setShowPermissionsHistory,
  isOnCampusWifi,
  bankSettings,
  paymentHistory = [],
  setShowPaymentModal,
  setShowFeeDetailsModal,
}: StudentDesktopSidebarProps) {
  const router = useRouter();
  const campusStatus = getStudentCampusStatusDisplay(studentProfile, latestPermission);
  const isPaid = paymentHistory.some((p) => p.status === "verified");
  const isPendingPay = paymentHistory.some((p) => p.status === "pending");

  return (
    <aside
      className="hidden lg:flex lg:flex-col lg:w-64 xl:w-72 lg:shrink-0 lg:sticky lg:top-0 lg:h-screen bg-slate-50/95 border-r border-slate-200/80 px-3 py-4 select-none z-20"
      style={{ fontFamily: "var(--font-lora), Cambria" }}
    >
      <div className="flex-1 overflow-y-auto space-y-2.5 pr-0.5">
        <p className="px-1 text-[9px] font-black uppercase tracking-[0.22em] text-slate-400">
          Quick Status &amp; Actions
        </p>

        {/* 1. Current Status */}
        <div
          className={`px-3 py-2.5 rounded-xl border-2 shadow-sm flex flex-col justify-center overflow-hidden ${campusStatus.cardClass}`}
        >
          <span
            className={`block text-[7.5px] font-black uppercase tracking-[0.2em] leading-none mb-1 truncate ${campusStatus.labelClass}`}
          >
            Current Status
          </span>
          <div className="flex items-center gap-1.5 min-w-0">
            <div className={`w-2.5 h-2.5 rounded-full shrink-0 ${campusStatus.dotClass}`} />
            <p className={`text-[11px] font-black uppercase tracking-tight truncate ${campusStatus.textClass}`}>
              {campusStatus.statusText}
            </p>
          </div>
        </div>

        {/* 2. Hostel & Room */}
        <div className="bg-gradient-to-br from-sky-50 via-blue-50 to-indigo-50 px-3 py-2.5 rounded-xl border-2 border-sky-200 shadow-sm flex flex-col justify-center overflow-hidden">
          <span className="block text-[7.5px] font-black uppercase tracking-[0.2em] leading-none mb-1 text-sky-800 truncate">
            Hostel &amp; Room
          </span>
          <p className="text-[11px] font-black text-slate-900 uppercase tracking-tight truncate">
            {studentProfile.hostelName}
            <span className="text-blue-700 font-black ml-1">#{studentProfile.roomNumber}</span>
          </p>
        </div>

        {/* 3. Location Lock */}
        {!isParentView && (
          <div
            className={`px-3 py-2.5 rounded-xl border-2 shadow-sm flex items-center justify-between gap-2 transition-all duration-500 overflow-hidden ${
              highlightLocation
                ? "bg-amber-100 border-amber-400 ring-4 ring-amber-300 shadow-xl"
                : isAtHostel
                ? "bg-gradient-to-br from-teal-50 via-emerald-50 to-teal-100 border-teal-200 text-teal-950"
                : "bg-gradient-to-br from-rose-50 via-pink-50 to-rose-100 border-rose-200 text-rose-950"
            }`}
          >
            <div className="flex flex-col overflow-hidden min-w-0">
              <span
                className={`block text-[7.5px] font-black uppercase tracking-[0.2em] leading-none mb-1 truncate ${
                  highlightLocation ? "text-amber-800 animate-pulse" : isAtHostel ? "text-teal-800" : "text-rose-800"
                }`}
              >
                Location Lock
              </span>
              <p className={`text-[11px] font-black uppercase tracking-tight truncate ${isAtHostel ? "text-teal-950" : "text-rose-950"}`}>
                {isAtHostel ? "📍 Verified" : "❌ Not Verified"}
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setHighlightLocation(false);
                getAccurateLocation();
              }}
              disabled={isLocationChecking}
              className={`p-1.5 rounded-lg transition-all shrink-0 cursor-pointer ${
                isAtHostel
                  ? "bg-emerald-200/60 text-emerald-800"
                  : "bg-rose-200/60 text-rose-800 hover:bg-rose-200"
              } ${highlightLocation ? "animate-bounce" : ""}`}
              title="Refresh Location"
            >
              {isLocationChecking ? (
                <div className="w-4 h-4 border-2 border-blue-600/30 border-t-blue-600 rounded-full animate-spin" />
              ) : (
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"
                  />
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"
                  />
                </svg>
              )}
            </button>
          </div>
        )}

        {/* 4. Daily Attendance */}
        <div className="bg-gradient-to-br from-purple-50 via-indigo-50 to-blue-50 px-3 py-2.5 rounded-xl border-2 border-purple-200 shadow-sm flex items-center justify-between gap-2 overflow-hidden">
          <div className="flex flex-col overflow-hidden min-w-0">
            <span className="block text-[7.5px] font-black uppercase tracking-[0.2em] leading-none mb-1 text-purple-800 truncate">
              Daily Attendance
            </span>
            <p className={`text-[11px] font-black uppercase tracking-tight truncate ${isParentView ? attendanceDisplay.textColor : "text-purple-950"}`}>
              {isParentView
                ? attendanceDisplay.text
                : isAttendanceMarked
                ? "✅ Saved"
                : `🕒 ${attendanceWindow.start} - ${attendanceWindow.end}`}
            </p>
          </div>
          {isParentView ? (
            <div className={`p-1.5 rounded-lg shrink-0 ${attendanceDisplay.iconBg}`} title={attendanceDisplay.text}>
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d={attendanceDisplay.iconPath} />
              </svg>
            </div>
          ) : (
            <button
              type="button"
              onMouseEnter={() => faceMatching.loadFaceApiModels(true).catch(() => {})}
              onClick={() => handleMarkAttendance(0)}
              disabled={isAttendanceMarked}
              title={isAttendanceMarked ? "Attendance Saved" : "Mark Daily Attendance"}
              className={`p-1.5 rounded-lg transition-colors shrink-0 ${
                isAttendanceMarked
                  ? "bg-green-100 text-green-600"
                  : "bg-indigo-50 text-indigo-600 hover:bg-indigo-100 active:bg-indigo-200 cursor-pointer"
              }`}
            >
              {isAttendanceMarked ? (
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
              ) : (
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4"
                  />
                </svg>
              )}
            </button>
          )}
        </div>

        {/* 5. Gatepass */}
        {!isParentView && (
          <button
            type="button"
            onClick={() => router.push("/getpass/scan")}
            className="w-full px-3 py-2.5 rounded-xl bg-gradient-to-r from-indigo-50 via-blue-50 to-indigo-100 border-2 border-indigo-200 text-indigo-950 font-black hover:border-indigo-400 transition-all flex items-center gap-2.5 group text-left shadow-sm cursor-pointer"
          >
            <div className="w-8 h-8 shrink-0 bg-indigo-200/60 rounded-lg flex items-center justify-center group-hover:scale-110 transition-transform">
              <svg className="w-4 h-4 text-indigo-700" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2.5}
                  d="M12 4v1m6 11h2m-6 0h-2v4m0-11v3m0 0h.01M12 12h4.01M16 20h4M4 12h4m12 0h.01M5 8h2a1 1 0 001-1V5a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1zm12 0h2a1 1 0 001-1V5a1 1 0 00-1-1h-2a1 1 0 00-1 1v2a1 1 0 001 1zM5 20h2a1 1 0 001-1v-2a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1z"
                />
              </svg>
            </div>
            <div className="flex flex-col overflow-hidden min-w-0">
              <span className="block text-[7.5px] font-black uppercase tracking-[0.2em] leading-none mb-1 text-indigo-800 truncate">
                Gatepass
              </span>
              <span className="text-[11px] font-black text-indigo-950 uppercase tracking-tight block truncate">
                Scan QR code
              </span>
            </div>
          </button>
        )}

        {/* 6. Leave Request */}
        {!isParentView && studentProfile?.studentStatus !== "out" && (
          <button
            type="button"
            onClick={() => {
              if (hasActiveLeave) {
                showToast(
                  "⚠️ You already have an active leave request. Use 'Edit Leave' or 'Cancel Leave' on your card.",
                  "info"
                );
                return;
              }
              if (!isAtHostel && !isParentView) {
                setHighlightLocation(true);
                window.scrollTo({ top: 0, behavior: "smooth" });
                alert(
                  "📍 Location Verification Required\n\nPlease verify your location first by clicking the location icon in the sidebar."
                );
                return;
              }
              setRequestType("leave");
              setShowRequestForm(true);
              window.scrollTo({ top: 0, behavior: "smooth" });
            }}
            className={`w-full px-3 py-2.5 rounded-xl font-black border-2 transition-all flex items-center gap-2.5 group text-left shadow-sm cursor-pointer ${
              hasActiveLeave
                ? "bg-gradient-to-r from-slate-50 via-gray-50 to-slate-100 border-slate-200 text-slate-500"
                : isAtHostel || isParentView
                ? "bg-gradient-to-r from-amber-50 via-orange-50 to-amber-100 border-amber-300 text-amber-950 hover:border-amber-400"
                : "bg-gradient-to-r from-slate-50 via-gray-100 to-slate-50 border-slate-300 text-slate-800 hover:border-slate-400"
            }`}
          >
            <div
              className={`w-8 h-8 shrink-0 rounded-lg flex items-center justify-center transition-all ${
                hasActiveLeave
                  ? "bg-slate-200/80 text-slate-600"
                  : isAtHostel || isParentView
                  ? "bg-amber-200/60 text-amber-800 group-hover:scale-110"
                  : "bg-slate-200/80 text-slate-700"
              }`}
            >
              {hasActiveLeave ? (
                <span className="text-sm">⏳</span>
              ) : (
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2.5}
                    d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6"
                  />
                </svg>
              )}
            </div>
            <div className="flex flex-col overflow-hidden min-w-0">
              <span
                className={`block text-[7.5px] font-black uppercase tracking-[0.2em] leading-none mb-1 truncate ${
                  hasActiveLeave ? "text-slate-500" : isAtHostel || isParentView ? "text-amber-800" : "text-slate-600"
                }`}
              >
                {hasActiveLeave ? "Active Leave" : "Leave Request"}
              </span>
              <span
                className={`text-[11px] font-black uppercase tracking-tight block truncate ${
                  hasActiveLeave ? "text-slate-700 font-bold" : isAtHostel || isParentView ? "text-amber-950" : "text-slate-800"
                }`}
              >
                {hasActiveLeave ? "Pending / In Progress" : isAtHostel || isParentView ? "Go to Home" : "Locked"}
              </span>
            </div>
          </button>
        )}

        {/* 7. Outing & Attendance */}
        <button
          type="button"
          onMouseEnter={() => fetchStudentHistoryData()}
          onClick={() => setShowPermissionsHistory(true)}
          className="w-full px-3 py-2.5 rounded-xl bg-gradient-to-r from-teal-50 via-emerald-50 to-teal-100 border-2 border-teal-200 text-teal-950 font-black text-[10.5px] uppercase tracking-wider hover:border-teal-400 transition-all flex items-center justify-between gap-2 shadow-sm cursor-pointer text-left"
        >
          <span className="flex items-center gap-2 min-w-0">
            <span className="shrink-0">🚪</span>
            <span className="truncate">Outing &amp; Attendance</span>
          </span>
          <svg className="w-3.5 h-3.5 shrink-0 text-teal-700" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M9 5l7 7-7 7" />
          </svg>
        </button>

        {/* 8. Campus WiFi Status */}
        {!isParentView && (
          <div
            className={`w-full px-3 py-2.5 rounded-xl border-2 transition-all duration-500 flex flex-col gap-1.5 shadow-sm ${
              highlightLocation
                ? "bg-amber-100 border-amber-400 ring-4 ring-amber-300 shadow-xl animate-pulse"
                : isOnCampusWifi
                ? "bg-emerald-50/90 border-emerald-300 text-emerald-950"
                : "bg-amber-50/90 border-amber-300 text-amber-950"
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 min-w-0">
                <span className="text-sm shrink-0">📶</span>
                <span className="text-[8px] font-black uppercase tracking-wider opacity-75 truncate">
                  Campus WiFi
                </span>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <span
                  className={`inline-block w-2 h-2 rounded-full ${
                    isOnCampusWifi
                      ? "bg-emerald-500 animate-pulse shadow-sm shadow-emerald-500/50"
                      : "bg-red-500 animate-pulse shadow-sm shadow-red-500/50"
                  }`}
                />
                <span
                  className={`text-[8px] font-black uppercase tracking-widest px-1.5 py-0.5 rounded-md ${
                    isOnCampusWifi
                      ? "bg-emerald-200/80 text-emerald-950 border border-emerald-300"
                      : "bg-red-100 text-red-700 border border-red-200"
                  }`}
                >
                  {isOnCampusWifi ? "ONLINE" : "OFFLINE"}
                </span>
              </div>
            </div>
            <p className={`text-[9.5px] font-semibold leading-snug ${isOnCampusWifi ? "text-emerald-800" : "text-amber-800"}`}>
              {isOnCampusWifi
                ? "Connected to hostel WiFi for smooth attendance."
                : "Connect to your hostel WiFi for smooth attendance without GPS errors."}
            </p>
            <span className={`text-[7.5px] font-black uppercase tracking-tight ${isOnCampusWifi ? "text-emerald-700" : "text-red-600"}`}>
              {isOnCampusWifi ? "CONNECTED" : "NOT CONNECTED"}
            </span>
          </div>
        )}

        {/* 9. Optional Fee Payment & View Fee Details */}
        {!isParentView && bankSettings?.isPaymentEnabled && (
          <div className="space-y-2 pt-1 border-t border-slate-200/70">
            <div className="bg-white px-3 py-2 rounded-xl border border-gray-200 shadow-xs flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="text-[8px] font-bold text-gray-400 uppercase tracking-widest">Fee Payment</p>
                <p className={`text-[11px] font-bold ${isPaid ? "text-green-600" : "text-orange-500"}`}>
                  {isPaid ? "✅ Paid" : isPendingPay ? "⏳ Verifying" : "🔴 Unpaid"}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowPaymentModal(true)}
                className={`px-2.5 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-tight cursor-pointer ${
                  isPaid ? "bg-green-50 text-green-600" : "bg-blue-600 text-white shadow-sm"
                }`}
              >
                {isPaid ? "View" : "Pay"}
              </button>
            </div>
            <button
              type="button"
              onClick={() => setShowFeeDetailsModal(true)}
              className="w-full py-2 px-3 rounded-xl bg-white border border-gray-200 text-gray-600 font-bold text-[10px] uppercase tracking-wider hover:bg-gray-100 transition-all flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <span>💳</span>
              <span>View Fee Details</span>
            </button>
          </div>
        )}
      </div>
    </aside>
  );
}
