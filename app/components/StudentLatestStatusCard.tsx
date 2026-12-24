"use client";

import React from "react";
import { formatDateTimeDDMMYYYY } from "@/lib/dateFormat";
import { resolveConsentVideoSrc } from "@/lib/parentConsentVideo";

const formatPermDate = (item: any, isOut: boolean) => {
  if (!item) return "N/A";
  const raw = isOut
    ? (item.fromDateTime || item.from_date_time || (item.outDate ? `${item.outDate} ${item.outTime || ''}` : item.createdAt))
    : (item.toDateTime || item.to_date_time || (item.inDate ? `${item.inDate} ${item.inTime || ''}` : null));
  if (!raw) return "N/A";
  return formatDateTimeDDMMYYYY(raw) || String(raw);
};

const getPermDurationStr = (item: any) => {
  if (!item) return "";
  const outRaw = item.fromDateTime || item.from_date_time || (item.outDate ? `${item.outDate} ${item.outTime || ''}` : item.createdAt);
  const inRaw = item.toDateTime || item.to_date_time || (item.inDate ? `${item.inDate} ${item.inTime || ''}` : null);
  if (!outRaw || !inRaw) return "";
  try {
    const fromMs = new Date(outRaw).getTime();
    const toMs = new Date(inRaw).getTime();
    const diffMs = toMs - fromMs;
    if (isNaN(diffMs) || diffMs <= 0) return "";
    const totalHours = Math.round(diffMs / (1000 * 60 * 60));
    const days = Math.floor(totalHours / 24);
    const hours = totalHours % 24;
    if (days > 0 && hours > 0) return `${days}d ${hours}h`;
    if (days > 0) return `${days}d`;
    if (hours > 0) return `${hours}h`;
    return `${Math.round(diffMs / 60000)}m`;
  } catch {
    return "";
  }
};

export interface StudentLatestStatusCardProps {
  latestPermission: any;
  studentProfile: any;
  isParentView?: boolean;
  setShowPermissionsHistory: (val: boolean) => void;
  openStudentEditLeaveModal: (perm: any) => void;
  handleRemoveLeave: (id: string) => void;
  isRemovingLeave?: boolean;
  isUpdatingParentStatus?: boolean;
  handleParentApproval: (permissionId: string, status: "allowed" | "rejected") => Promise<void> | void;
  setActiveConsentVideoUrl: (url: string | null) => void;
  prefetchVideo?: (url: string) => Promise<void> | void;
  prefetchedVideoUrls?: Record<string, string>;
}

export default function StudentLatestStatusCard({
  latestPermission,
  studentProfile,
  isParentView,
  setShowPermissionsHistory,
  openStudentEditLeaveModal,
  handleRemoveLeave,
  isRemovingLeave = false,
  isUpdatingParentStatus = false,
  handleParentApproval,
  setActiveConsentVideoUrl,
  prefetchVideo = async () => {},
  prefetchedVideoUrls = {},
}: StudentLatestStatusCardProps) {
  return (
    <>
                            {/* Latest Permission Status Card */}
                            {latestPermission && (
                                (() => {
                                    // ⚡ If cancelled, disappear immediately from dashboard
                                    if (latestPermission.status === 'cancelled') return null;

                                    const toTime = new Date(latestPermission.toDateTime || latestPermission.fromDateTime || 0).getTime();
                                    const isApproved = latestPermission.status === 'allowed' || latestPermission.status === 'approved' || latestPermission.deanStatus === 'allowed' || latestPermission.deanStatus === 'approved';
                                    const isRejected = latestPermission.status === 'rejected' || latestPermission.wardenStatus === 'rejected' || latestPermission.deanStatus === 'rejected';
                                    const isCancelled = latestPermission.status === 'cancelled';
                                    const isLeaveExpired = latestPermission.status === 'expired' || (!isApproved && !isCancelled && !isRejected && toTime > 0 && toTime < Date.now());
                                    const isPending = !isApproved && !isRejected && !isCancelled && !isLeaveExpired && (latestPermission.status === 'pending' || latestPermission.wardenStatus === 'pending' || latestPermission.deanStatus === 'pending');
                                    const isOngoingOrUpcoming = isApproved && toTime >= Date.now();

                                    // ⚡ User Requirement: If approved, appears on active student dashboard only for 5 days.
                                    // After 5 days, it automatically hides from this card and remains visible inside "Outing & Permission History & Hostel Attendance"
                                    if (isApproved) {
                                        const completedTime = toTime > 0 ? toTime : new Date(latestPermission.updatedAt || latestPermission.createdAt || Date.now()).getTime();
                                        const daysPassed = (Date.now() - completedTime) / (1000 * 60 * 60 * 24);
                                        if (daysPassed > 5) return null;
                                    } else if (!isPending) {
                                        const completedTime = toTime > 0 ? toTime : new Date(latestPermission.updatedAt || latestPermission.createdAt || Date.now()).getTime();
                                        const hoursPassed = (Date.now() - completedTime) / (1000 * 60 * 60);
                                        if (hoursPassed > 24) return null;
                                    }

                                    return (
                                        <div className="bg-white p-3 rounded-2xl border border-gray-200 shadow-sm mb-4 animate-in fade-in slide-in-from-bottom-2 duration-500 font-outfit">
                                            <div className="flex items-center justify-between mb-2 border-b border-gray-100 pb-1.5 gap-1.5 flex-wrap sm:flex-nowrap">
                                                <h3 className="text-[8.5px] sm:text-[9px] font-bold text-gray-400 uppercase tracking-wider whitespace-nowrap shrink-0">Active Request</h3>
                                                <div className="flex items-center gap-1 shrink-0">
                                                    {/* ✏️ Option B: Edit Leave Button (Visible strictly before approval & before expiry) */}
                                                    {!isParentView && studentProfile?.studentStatus !== 'out' && !isCancelled && !isRejected && !isLeaveExpired && !isApproved && (
                                                        <button
                                                            type="button"
                                                            onClick={() => openStudentEditLeaveModal(latestPermission)}
                                                            className="px-1.5 py-0.5 rounded-md text-[8px] sm:text-[8.5px] font-bold bg-blue-50 text-blue-700 border border-blue-200 hover:bg-blue-100 hover:border-blue-300 transition-all flex items-center gap-0.5 cursor-pointer whitespace-nowrap"
                                                            title="Edit Leave Details (Before Approval)"
                                                        >
                                                            <span className="text-[9px]">✏️</span> Edit Leave
                                                        </button>
                                                    )}
                                                    {/* 🗑️ Option A: Remove Leave Button (Visible strictly before approval & before expiry when student is in campus) */}
                                                    {!isParentView && studentProfile?.studentStatus !== 'out' && !isLeaveExpired && !isApproved && isPending && (
                                                        <button
                                                            type="button"
                                                            disabled={isRemovingLeave}
                                                            onClick={() => handleRemoveLeave(latestPermission._id || latestPermission.id || "")}
                                                            className="px-1.5 py-0.5 rounded-md text-[8px] sm:text-[8.5px] font-bold bg-rose-50 text-rose-700 border border-rose-200 hover:bg-rose-100 hover:border-rose-300 transition-all flex items-center gap-0.5 cursor-pointer disabled:opacity-50 whitespace-nowrap"
                                                            title="Remove this unapproved leave request permanently"
                                                        >
                                                            <span className="text-[9px]">🗑️</span> {isRemovingLeave ? 'Removing...' : 'Remove Leave'}
                                                        </button>
                                                    )}
                                                    <div className={`px-1.5 py-0.5 rounded-md text-[8px] sm:text-[8.5px] font-black uppercase tracking-wider whitespace-nowrap ${
                                                        isApproved ? 'bg-green-100 text-green-700 border border-green-200' :
                                                        isRejected ? 'bg-red-100 text-red-700 border border-red-200' :
                                                        isCancelled ? 'bg-slate-100 text-slate-600 border border-slate-200' :
                                                        isLeaveExpired ? 'bg-rose-50 text-rose-700 border border-rose-200' :
                                                        'bg-yellow-100 text-yellow-800 border border-yellow-200'
                                                    }`}>
                                                        {isApproved ? 'Approved' : isRejected ? 'Rejected' : isCancelled ? 'Cancelled' : isLeaveExpired ? 'Expired' : 'Pending'}
                                                    </div>
                                                </div>
                                            </div>
                                            <div className="flex flex-col md:flex-row lg:flex-col gap-2 md:gap-4 lg:gap-2 items-stretch">
                                                {/* Left Side: Student Info & Approvals */}
                                                <div className="w-full md:w-auto lg:w-full shrink-0 flex flex-row md:flex-col items-stretch md:items-start justify-between md:justify-start gap-2">
                                                    <div className="flex flex-col justify-between gap-1.5 bg-gray-50/80 p-2 md:p-2.5 rounded-lg border border-gray-100 flex-1 md:flex-initial md:w-fit lg:w-full shrink-0">
                                                        <div className="flex items-start md:items-center gap-1.5 md:gap-2">
                                                            <div className="w-4 h-4 md:w-5 md:h-5 rounded-md bg-orange-100 text-orange-600 flex items-center justify-center shrink-0 mt-0.5 md:mt-0">
                                                                <svg className="w-3 h-3 md:w-3.5 md:h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" /></svg>
                                                            </div>
                                                            <div className="min-w-0 flex flex-col md:flex-row md:items-baseline md:gap-1 text-[8.5px] sm:text-[9.5px] md:text-[11px] leading-tight">
                                                                <span className="font-bold text-gray-500 tracking-tight whitespace-nowrap">Campus Out Time:</span>
                                                                <span className="font-extrabold text-gray-900 whitespace-nowrap mt-0.5 md:mt-0">{formatPermDate(latestPermission, true)}</span>
                                                            </div>
                                                        </div>
                                                        <div className="flex items-start md:items-center gap-1.5 md:gap-2">
                                                            <div className="w-4 h-4 md:w-5 md:h-5 rounded-md bg-green-100 text-green-600 flex items-center justify-center shrink-0 mt-0.5 md:mt-0">
                                                                <svg className="w-3 h-3 md:w-3.5 md:h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" /></svg>
                                                            </div>
                                                            <div className="min-w-0 flex flex-col md:flex-row md:items-baseline md:gap-1 text-[8.5px] sm:text-[9.5px] md:text-[11px] leading-tight">
                                                                <span className="font-bold text-gray-500 tracking-tight whitespace-nowrap">Campus In Time:</span>
                                                                <span className="font-extrabold text-gray-900 whitespace-nowrap mt-0.5 md:mt-0">{formatPermDate(latestPermission, false)}</span>
                                                            </div>
                                                        </div>
                                                        {(() => {
                                                            const durationStr = getPermDurationStr(latestPermission);
                                                            if (!durationStr) return null;
                                                            return (
                                                                <div className="flex items-center gap-1.5 md:gap-2">
                                                                    <div className="w-4 h-4 md:w-5 md:h-5 rounded-md bg-blue-100 text-blue-600 flex items-center justify-center shrink-0">
                                                                        <svg className="w-3 h-3 md:w-3.5 md:h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                                                                    </div>
                                                                    <div className="min-w-0 flex items-baseline gap-1 text-[8.5px] sm:text-[9.5px] md:text-[11px] leading-tight">
                                                                        <span className="font-bold text-gray-500 tracking-tight whitespace-nowrap">Duration:</span>
                                                                        <span className="font-black text-blue-700 whitespace-nowrap">{durationStr}</span>
                                                                    </div>
                                                                </div>
                                                            );
                                                        })()}
                                                    </div>
                                                    
                                                    {/* Permissions Block */}
                                                    <div className="w-fit min-w-[140px] sm:min-w-[160px] md:w-full shrink-0 flex flex-col">
                                                        <div className="flex flex-col items-start justify-between gap-1.5 border border-gray-100 rounded-md p-1.5 md:p-2 bg-gray-50/50 w-full h-full">
                                                            {/* Row 1: Parent */}
                                                            <div className="flex items-center justify-between w-full gap-1">
                                                                <span className="w-10 sm:w-11 md:w-12 shrink-0 inline-block text-[8px] md:text-[10px] font-black text-gray-400 uppercase tracking-widest text-left">
                                                                    Parent
                                                                </span>
                                                                <div className="flex-1 flex items-center justify-center text-center px-1 min-w-0">
                                                                    {latestPermission.requestType === 'leave' && latestPermission.parentConsentUrl ? (
                                                                        <button
                                                                            onMouseEnter={() => prefetchVideo(latestPermission.parentConsentUrl!)}
                                                                            onClick={(e) => {
                                                                                e.preventDefault();
                                                                                setActiveConsentVideoUrl(
                                                                                    resolveConsentVideoSrc(
                                                                                        latestPermission.parentConsentUrl!,
                                                                                        prefetchedVideoUrls
                                                                                    )
                                                                                );
                                                                            }}
                                                                            className="inline-flex items-center justify-center text-[6px] md:text-[8px] font-black text-green-600 bg-green-50 border border-green-200 px-1.5 py-0.5 rounded uppercase tracking-wider hover:bg-green-100 transition-all gap-0.5 cursor-pointer whitespace-nowrap"
                                                                            title="Play Consent Video"
                                                                        >
                                                                            🎥 Play Consent
                                                                        </button>
                                                                    ) : isParentView && latestPermission.requestType === 'leave' && latestPermission.status === 'pending' ? (
                                                                        <button
                                                                            onClick={() => {
                                                                                const cleanName = studentProfile?.name ? studentProfile.name.trim().replace(/\s+/g, '_') : 'Student';
                                                                                const cleanErp = studentProfile?.registrationId ? studentProfile.registrationId.trim() : '';
                                                                                const slug = cleanErp ? `${cleanName}_${cleanErp}` : cleanName;
                                                                                window.open(`/parent-consent/${slug}--${latestPermission._id}`, "_blank");
                                                                            }}
                                                                            className="inline-flex items-center justify-center text-[6px] md:text-[8px] font-black text-indigo-600 bg-indigo-50 border border-indigo-200 px-1.5 py-0.5 rounded uppercase tracking-wider hover:bg-indigo-100 transition-all gap-0.5 cursor-pointer whitespace-nowrap"
                                                                        >
                                                                            🎥 Record Video
                                                                        </button>
                                                                    ) : latestPermission.parentStatus === "rejected" ? (
                                                                        <span className="inline-flex items-center justify-center text-[7px] md:text-[8px] font-bold text-red-600 bg-red-50 px-1.5 py-0.5 rounded uppercase tracking-wider border border-red-100 text-center whitespace-nowrap">
                                                                            Rejected
                                                                        </span>
                                                                    ) : latestPermission.parentStatus === "allowed" ? (
                                                                        <span className="inline-flex items-center justify-center text-[7px] md:text-[8px] font-bold text-green-600 bg-green-50 px-1.5 py-0.5 rounded uppercase tracking-wider border border-green-100 text-center whitespace-nowrap">
                                                                            Accepted
                                                                        </span>
                                                                    ) : (
                                                                        <span className="inline-flex items-center justify-center text-[7px] md:text-[8px] font-bold text-yellow-600 bg-yellow-50 px-1.5 py-0.5 rounded uppercase tracking-wider border border-yellow-100 text-center whitespace-nowrap">
                                                                            Pending
                                                                        </span>
                                                                    )}
                                                                </div>
                                                                <div className="shrink-0 flex items-center gap-1.5 relative">
                                                                    <div className="flex items-center gap-1 md:gap-1.5 bg-white p-0.5 rounded-md border border-gray-100">
                                                                        {isParentView && latestPermission.status === 'pending' ? (
                                                                            <>
                                                                                <button
                                                                                    onClick={() => handleParentApproval(latestPermission._id, "allowed")}
                                                                                    disabled={isUpdatingParentStatus}
                                                                                    className={`w-4 h-4 md:w-6 md:h-6 rounded-md border flex items-center justify-center transition-all ${latestPermission.parentStatus === "allowed" ? "border-green-300 bg-green-50 text-green-600 shadow-sm" : "border-gray-200 text-gray-400 hover:border-green-300"} cursor-pointer disabled:opacity-50`}
                                                                                >
                                                                                    <svg className="w-2.5 h-2.5 md:w-3.5 md:h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" /></svg>
                                                                                </button>
                                                                                <button
                                                                                    onClick={() => handleParentApproval(latestPermission._id, "rejected")}
                                                                                    disabled={isUpdatingParentStatus}
                                                                                    className={`w-4 h-4 md:w-6 md:h-6 rounded-md border flex items-center justify-center transition-all ${latestPermission.parentStatus === "rejected" ? "border-red-500 bg-red-50 text-red-600 shadow-sm" : "border-gray-200 text-gray-400 hover:border-red-300"} cursor-pointer disabled:opacity-50`}
                                                                                >
                                                                                    <svg className="w-2.5 h-2.5 md:w-3.5 md:h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M6 18L18 6M6 6l12 12" /></svg>
                                                                                </button>
                                                                            </>
                                                                        ) : (
                                                                            <>
                                                                                <div className={`w-4 h-4 md:w-6 md:h-6 rounded-md border flex items-center justify-center ${latestPermission.parentStatus === "allowed" ? "border-green-300 bg-green-50 text-green-600 shadow-sm" : "border-gray-100 text-gray-300"} cursor-default`}>
                                                                                    <svg className="w-2.5 h-2.5 md:w-3.5 md:h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" /></svg>
                                                                                </div>
                                                                                <div className={`w-4 h-4 md:w-6 md:h-6 rounded-md border flex items-center justify-center ${latestPermission.parentStatus === "rejected" ? "border-red-500 bg-red-50 text-red-600 shadow-sm" : "border-gray-100 text-gray-300"} cursor-default`}>
                                                                                    <svg className="w-2.5 h-2.5 md:w-3.5 md:h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M6 18L18 6M6 6l12 12" /></svg>
                                                                                </div>
                                                                            </>
                                                                        )}
                                                                    </div>
                                                                </div>
                                                            </div>

                                                            {/* Row 2: Warden */}
                                                            <div className="flex items-center justify-between w-full gap-1">
                                                                <span className="w-10 sm:w-11 md:w-12 shrink-0 inline-block text-[8px] md:text-[10px] font-black text-gray-400 uppercase tracking-widest text-left">
                                                                    Warden
                                                                </span>
                                                                <div className="flex-1 flex items-center justify-center text-center px-1 min-w-0">
                                                                    {latestPermission.wardenStatus === "rejected" ? (
                                                                        <span className="inline-flex items-center justify-center text-[7px] md:text-[8px] font-bold text-red-600 bg-red-50 px-1.5 py-0.5 rounded uppercase tracking-wider border border-red-100 text-center whitespace-nowrap">
                                                                            Rejected
                                                                        </span>
                                                                    ) : latestPermission.wardenStatus === "allowed" ? (
                                                                        <span className="inline-flex items-center justify-center text-[7px] md:text-[8px] font-bold text-green-600 bg-green-50 px-1.5 py-0.5 rounded uppercase tracking-wider border border-green-100 text-center whitespace-nowrap">
                                                                            Accepted
                                                                        </span>
                                                                    ) : (
                                                                        <span className="inline-flex items-center justify-center text-[7px] md:text-[8px] font-bold text-yellow-600 bg-yellow-50 px-1.5 py-0.5 rounded uppercase tracking-wider border border-yellow-100 text-center whitespace-nowrap">
                                                                            Pending
                                                                        </span>
                                                                    )}
                                                                </div>
                                                                <div className="shrink-0 flex items-center gap-1.5 relative">
                                                                    <div className="flex items-center gap-1 md:gap-1.5 bg-white p-0.5 rounded-md border border-gray-100">
                                                                        <div className={`w-4 h-4 md:w-6 md:h-6 rounded-md border flex items-center justify-center ${latestPermission.wardenStatus === "allowed" ? "border-green-300 bg-green-50 text-green-600 shadow-sm" : "border-gray-100 text-gray-300"} cursor-default`}>
                                                                            <svg className="w-2.5 h-2.5 md:w-3.5 md:h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" /></svg>
                                                                        </div>
                                                                        <div className={`w-4 h-4 md:w-6 md:h-6 rounded-md border flex items-center justify-center ${latestPermission.wardenStatus === "rejected" ? "border-red-500 bg-red-50 text-red-600 shadow-sm" : "border-gray-100 text-gray-300"} cursor-default`}>
                                                                            <svg className="w-2.5 h-2.5 md:w-3.5 md:h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M6 18L18 6M6 6l12 12" /></svg>
                                                                        </div>
                                                                    </div>
                                                                </div>
                                                            </div>

                                                            {/* Row 3: Dean */}
                                                            <div className="flex items-center justify-between w-full gap-1">
                                                                <span className="w-10 sm:w-11 md:w-12 shrink-0 inline-block text-[8px] md:text-[10px] font-black text-gray-400 uppercase tracking-widest text-left">
                                                                    Dean
                                                                </span>
                                                                <div className="flex-1 flex items-center justify-center text-center px-1 min-w-0">
                                                                    {latestPermission.deanStatus === "rejected" ? (
                                                                        <span className="inline-flex items-center justify-center text-[7px] md:text-[8px] font-bold text-red-600 bg-red-50 px-1.5 py-0.5 rounded uppercase tracking-wider border border-red-100 text-center whitespace-nowrap">
                                                                            Rejected
                                                                        </span>
                                                                    ) : latestPermission.deanStatus === "allowed" ? (
                                                                        <span className="inline-flex items-center justify-center text-[7px] md:text-[8px] font-bold text-green-600 bg-green-50 px-1.5 py-0.5 rounded uppercase tracking-wider border border-green-100 text-center whitespace-nowrap">
                                                                            Accepted
                                                                        </span>
                                                                    ) : (
                                                                        <span className="inline-flex items-center justify-center text-[7px] md:text-[8px] font-bold text-yellow-600 bg-yellow-50 px-1.5 py-0.5 rounded uppercase tracking-wider border border-yellow-100 text-center whitespace-nowrap">
                                                                            Pending
                                                                        </span>
                                                                    )}
                                                                </div>
                                                                <div className="shrink-0 flex items-center gap-1.5 relative">
                                                                    <div className="flex items-center gap-1 md:gap-1.5 bg-white p-0.5 rounded-md border border-gray-100">
                                                                        <div className={`w-4 h-4 md:w-6 md:h-6 rounded-md border flex items-center justify-center ${latestPermission.deanStatus === "allowed" ? "border-green-300 bg-green-50 text-green-600 shadow-sm scale-110" : "border-gray-100 text-gray-300"} cursor-default`}>
                                                                            <svg className="w-2.5 h-2.5 md:w-3.5 md:h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" /></svg>
                                                                        </div>
                                                                        <div className={`w-4 h-4 md:w-6 md:h-6 rounded-md border flex items-center justify-center ${latestPermission.deanStatus === "rejected" ? "border-red-500 bg-red-50 text-red-600 shadow-sm" : "border-gray-100 text-gray-300"} cursor-default`}>
                                                                            <svg className="w-2.5 h-2.5 md:w-3.5 md:h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M6 18L18 6M6 6l12 12" /></svg>
                                                                        </div>
                                                                    </div>
                                                                </div>
                                                            </div>

                                                        </div>
                                                    </div>
                                                </div>

                                                {/* Vertical Separator (tablet only; stacked on mobile & desktop) */}
                                                <div className="hidden md:block lg:hidden w-[1px] md:w-[2px] bg-blue-100/50 my-1 rounded-full"></div>

                                                {/* Reason Message & WhatsApp Button (side-by-side on mobile, stacked on tablet/desktop) */}
                                                <div className="flex-1 min-w-0 flex flex-row md:flex-col items-stretch justify-between gap-1.5 md:gap-2">
                                                    <div className="flex-1 min-w-0 bg-gray-50/50 p-2 md:p-4 lg:p-2.5 rounded-lg border border-gray-100 md:h-full lg:h-auto flex items-center justify-center">
                                                        <p className="text-[8.5px] md:text-xs text-gray-600 font-medium leading-relaxed italic text-center md:text-justify">
                                                            "{latestPermission.reason}"
                                                        </p>
                                                    </div>
                                                    
                                                    {/* WhatsApp Consent Share Button for Students */}
                                                    {!isParentView && latestPermission.requestType === 'leave' && latestPermission.parentStatus !== 'allowed' && (
                                                        <button
                                                            onClick={() => {
                                                                const cleanName = studentProfile?.name ? studentProfile.name.trim().replace(/\s+/g, '_') : 'Student';
                                                                const cleanErp = studentProfile?.registrationId ? studentProfile.registrationId.trim() : '';
                                                                const slug = cleanErp ? `${cleanName}_${cleanErp}` : cleanName;
                                                                const origin = typeof window !== 'undefined' ? window.location.origin : 'https://www.hosteleaze.com';
                                                                const shareUrl = `${origin}/parent-consent/${slug}--${latestPermission._id}`;
                                                                const text = `नमस्कार पिताजी/माताजी, कृपया इस लिंक पर क्लिक करके मेरी छुट्टी (Leave) के लिए अपना सहमति वीडियो रिकॉर्ड करें:\n\n${shareUrl}`;
                                                                const phone = studentProfile.parentPhone ? (studentProfile.parentPhone.startsWith('91') ? studentProfile.parentPhone : '91' + studentProfile.parentPhone) : '';
                                                                window.open(`https://api.whatsapp.com/send?phone=${phone}&text=${encodeURIComponent(text)}`, "_blank");
                                                            }}
                                                            className="shrink-0 w-auto md:w-full px-2.5 md:px-0 py-1.5 md:py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-bold text-[9.5px] md:text-xs tracking-wide shadow-md hover:shadow-lg transition-all flex items-center justify-center gap-1 md:gap-1.5 border border-emerald-500/20 whitespace-nowrap cursor-pointer"
                                                        >
                                                            <span>💬</span> Share consent
                                                        </button>
                                                    )}
                                                </div>
                                            </div>
                                        </div>
                                    );
                                })()
                            )}
    </>
  );
}
