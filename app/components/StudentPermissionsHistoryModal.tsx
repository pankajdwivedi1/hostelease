"use client";

import React from "react";
import { resolveConsentVideoSrc } from "@/lib/parentConsentVideo";
import { formatDateDDMMYYYY, formatDateTimeDDMMYYYY } from "@/lib/dateFormat";

interface StudentPermissionsHistoryModalProps {
  isOpen: boolean;
  onClose: () => void;
  studentProfile: any;
  activeHistoryTab: "permissions" | "calendar";
  setActiveHistoryTab: React.Dispatch<React.SetStateAction<"permissions" | "calendar">>;
  calendarMonth: Date;
  setCalendarMonth: React.Dispatch<React.SetStateAction<Date>>;
  selectedCalendarDay: Date | null;
  setSelectedCalendarDay: React.Dispatch<React.SetStateAction<Date | null>>;
  selectedStudentHistoryDate: Date | null;
  setSelectedStudentHistoryDate: React.Dispatch<React.SetStateAction<Date | null>>;
  studentHistoryCalendarMonth: Date;
  setStudentHistoryCalendarMonth: React.Dispatch<React.SetStateAction<Date>>;
  isLoadingStudentHistory: boolean;
  isUpdatingParentStatus: boolean;
  loadingGatePasses: boolean;
  attendanceHistory: any[];
  attendanceWindow: any;
  gatePasses: any[];
  permissions: any[];
  studentGatePasses: any[];
  studentHomeLeaves: any[];
  studentPermissionsList: any[];
  setActiveConsentVideoUrl: (url: string | null) => void;
  prefetchVideo: (url: string) => Promise<void> | void;
  handleParentApproval: (permId: string, status: "allowed" | "rejected") => Promise<void> | void;
  handleCalendarTouchStart: (e: React.TouchEvent) => void;
  handleCalendarTouchMove: (e: React.TouchEvent) => void;
  handleCalendarTouchEnd: () => void;
  getDayOutingStatus: (date: Date) => any;
  getDaysInMonth: (month: Date) => any[];
  getOverlappingGatePasses: (gp: any) => any[];
  getPermDurationStr: (perm: any) => string;
  getStudentHistoryDateKey: (d: any) => string | null;
  getStudentHistoryRecordDateKey: (r: any) => string | null;
  getStudentHistoryRecordsForDate: (d: any) => any[];
  formatGateDisplayName: (name: string) => string;
  monthNames: string[];
  visibleStudentAttendanceHistory: any[];
  visibleStudentGatePasses: any[];
  visibleStudentHomeLeaves: any[];
  visibleStudentPermissionsList: any[];
  activeStudentHistoryRecords: any[];
  selectedStudentHistoryDateKey: string | null;
  studentHistoryMarkerClass: string;
  isParentView?: boolean;
  selectStudentHistoryTab?: (tab: any) => void;
  studentHistoryTab?: string;
  attendanceAutoSelectionRef?: React.MutableRefObject<any>;
  isParentAttendanceCalendar?: boolean;
  prefetchedVideoUrls?: Record<string, string>;
}

export default function StudentPermissionsHistoryModal({
  isOpen,
  onClose,
  studentProfile,
  activeHistoryTab,
  setActiveHistoryTab,
  calendarMonth,
  setCalendarMonth,
  selectedCalendarDay,
  setSelectedCalendarDay,
  selectedStudentHistoryDate,
  setSelectedStudentHistoryDate,
  studentHistoryCalendarMonth,
  setStudentHistoryCalendarMonth,
  isLoadingStudentHistory,
  isUpdatingParentStatus,
  loadingGatePasses,
  attendanceHistory,
  attendanceWindow,
  gatePasses,
  permissions,
  studentGatePasses,
  studentHomeLeaves,
  studentPermissionsList,
  setActiveConsentVideoUrl,
  prefetchVideo,
  handleParentApproval,
  handleCalendarTouchStart,
  handleCalendarTouchMove,
  handleCalendarTouchEnd,
  getDayOutingStatus,
  getDaysInMonth,
  getOverlappingGatePasses,
  getPermDurationStr,
  getStudentHistoryDateKey,
  getStudentHistoryRecordDateKey,
  getStudentHistoryRecordsForDate,
  formatGateDisplayName,
  monthNames,
  visibleStudentAttendanceHistory,
  visibleStudentGatePasses,
  visibleStudentHomeLeaves,
  visibleStudentPermissionsList,
  activeStudentHistoryRecords,
  selectedStudentHistoryDateKey,
  studentHistoryMarkerClass,
  isParentView = false,
  selectStudentHistoryTab = () => {},
  studentHistoryTab = "permissions",
  attendanceAutoSelectionRef = { current: null },
  isParentAttendanceCalendar = false,
  prefetchedVideoUrls = {},
}: StudentPermissionsHistoryModalProps) {
  if (!isOpen) return null;

  return (
                                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-in fade-in">
                                    <div className="bg-white rounded-2xl w-full max-w-2xl max-h-[85vh] overflow-hidden shadow-2xl flex flex-col">
                                        <div className="p-4 border-b flex items-center justify-between bg-gray-50">
                                            <h2 className="text-sm sm:text-lg font-bold text-gray-900">Outing & Permission History & Hostel Attendance</h2>
                                            <button
                                                onClick={onClose}
                                                className="p-2 hover:bg-gray-200 rounded-full transition-colors"
                                            >
                                                <svg className="w-5 h-5 text-gray-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                                </svg>
                                            </button>
                                        </div>

                                        {/* Tab Selector */}
                                        {!isParentView && (
                                            <div className="flex border-b border-gray-100 bg-gray-50/50">
                                                <button
                                                    onClick={() => setActiveHistoryTab('calendar')}
                                                    className={`flex-1 py-2 sm:py-3 text-[10px] sm:text-xs font-black uppercase tracking-wider transition-colors border-b-2 flex items-center justify-center gap-2 ${activeHistoryTab === 'calendar' ? 'border-blue-600 text-blue-600' : 'border-transparent text-gray-500 hover:text-gray-900'}`}
                                                >
                                                    <span>📅</span> Outing Calendar
                                                </button>
                                                <button
                                                    onClick={() => setActiveHistoryTab('permissions')}
                                                    className={`flex-1 py-2 sm:py-3 text-[10px] sm:text-xs font-black uppercase tracking-wider transition-colors border-b-2 flex items-center justify-center gap-2 ${activeHistoryTab === 'permissions' ? 'border-blue-600 text-blue-600' : 'border-transparent text-gray-500 hover:text-gray-900'}`}
                                                >
                                                    <span>📜</span> Permission Logs
                                                </button>
                                            </div>
                                        )}

                                        <div className="overflow-y-auto flex-1 flex flex-col">
                                            {activeHistoryTab === 'calendar' && !isParentView ? (
                                                <div 
                                                    className="flex-1 flex flex-col"
                                                    onTouchStart={handleCalendarTouchStart}
                                                    onTouchMove={handleCalendarTouchMove}
                                                    onTouchEnd={handleCalendarTouchEnd}
                                                >
                                                    <div className="flex items-center justify-between gap-3 bg-[#080d19] px-3 pt-2 pb-1 text-white sm:px-5 sm:pt-4 sm:pb-3">
                                                        <h3 className="text-[9px] sm:text-sm font-black uppercase tracking-wider">Your Outing History</h3>
                                                        <span className="shrink-0 rounded-full border border-slate-700 bg-slate-900 px-2 py-1 text-[8px] sm:px-2.5 sm:text-[10px] font-bold text-slate-200">
                                                            {gatePasses.length} Total Passes
                                                        </span>
                                                    </div>
                                                    {/* Calendar Navigation */}
                                                    <div className="flex items-center justify-between gap-1 border-b border-slate-800 bg-[#080d19] px-2 py-1 sm:gap-2 sm:px-5 sm:py-3">
                                                        <button
                                                            onClick={() => setCalendarMonth(new Date(calendarMonth.getFullYear(), calendarMonth.getMonth() - 1, 1))}
                                                            aria-label="Previous month"
                                                            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-slate-700 bg-slate-800 text-slate-200 transition-colors hover:bg-slate-700 sm:h-9 sm:w-9"
                                                        >
                                                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M15 19l-7-7 7-7" />
                                                            </svg>
                                                        </button>
                                                        <div className="flex items-center justify-center gap-1 sm:flex-1 sm:gap-2">
                                                            <select
                                                                aria-label="Calendar month"
                                                                value={calendarMonth.getMonth()}
                                                                onChange={(event) => setCalendarMonth(new Date(calendarMonth.getFullYear(), Number(event.target.value), 1))}
                                                                className="h-7 w-[92px] min-w-0 rounded-lg border border-slate-700 bg-slate-800 px-1.5 text-[9px] font-black uppercase text-white outline-none focus:border-blue-500 sm:h-9 sm:w-auto sm:max-w-[150px] sm:px-3 sm:text-xs"
                                                            >
                                                                {monthNames.map((month, index) => <option key={month} value={index}>{month}</option>)}
                                                            </select>
                                                            <select
                                                                aria-label="Calendar year"
                                                                value={calendarMonth.getFullYear()}
                                                                onChange={(event) => setCalendarMonth(new Date(Number(event.target.value), calendarMonth.getMonth(), 1))}
                                                                className="h-7 w-[64px] rounded-lg border border-slate-700 bg-slate-800 px-1 text-[9px] font-black text-white outline-none focus:border-blue-500 sm:h-9 sm:w-[88px] sm:px-2 sm:text-xs"
                                                            >
                                                                {Array.from({ length: 11 }, (_, index) => new Date().getFullYear() - 5 + index).map(year => (
                                                                    <option key={year} value={year}>{year}</option>
                                                                ))}
                                                            </select>
                                                        </div>
                                                        <button
                                                            onClick={() => setCalendarMonth(new Date(calendarMonth.getFullYear(), calendarMonth.getMonth() + 1, 1))}
                                                            aria-label="Next month"
                                                            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-slate-700 bg-slate-800 text-slate-200 transition-colors hover:bg-slate-700 sm:h-9 sm:w-9"
                                                        >
                                                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M9 5l7 7-7 7" />
                                                            </svg>
                                                        </button>
                                                        <button
                                                            onClick={() => {
                                                                const today = new Date();
                                                                setCalendarMonth(new Date(today.getFullYear(), today.getMonth(), 1));
                                                                setSelectedCalendarDay(today);
                                                            }}
                                                            className="h-7 shrink-0 rounded-lg border border-blue-500/60 bg-blue-500/10 px-2 text-[8px] font-black uppercase tracking-wide text-blue-300 transition-colors hover:bg-blue-500/20 sm:h-9 sm:px-3 sm:text-[10px]"
                                                        >
                                                            Today
                                                        </button>
                                                    </div>

                                                    {/* Legend */}
                                                    <div className="border-b border-slate-800 bg-[#0d1424] px-3 py-2 sm:px-4 sm:py-2.5 text-slate-200 space-y-1.5 sm:space-y-2">
                                                        {/* Outing Tile Header */}
                                                        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[8px] sm:gap-x-4 sm:gap-y-1.5 sm:text-[10px] font-bold tracking-wide">
                                                            <span className="rounded border border-slate-600 bg-slate-800 px-1 py-0.5 text-[8px] tracking-wide text-slate-200 shrink-0 sm:px-1.5 sm:tracking-widest">OUTING</span>
                                                            <div className="flex items-center gap-1 text-slate-200 sm:gap-1.5">
                                                                <span className="w-5 sm:w-6 h-1 rounded-[1px] bg-emerald-500 shrink-0"></span>
                                                                <span>Inside Campus</span>
                                                            </div>
                                                            <div className="flex items-center gap-1 text-slate-200 sm:gap-1.5">
                                                                <span className="w-5 sm:w-6 h-1 rounded-[1px] bg-amber-500 shrink-0"></span>
                                                                <span>Partial Outing</span>
                                                            </div>
                                                            <div className="flex items-center gap-1 text-slate-200 sm:gap-1.5">
                                                                <span className="w-5 sm:w-6 h-1 rounded-[1px] bg-rose-600 shrink-0"></span>
                                                                <span>Completely Out</span>
                                                            </div>
                                                        </div>
                                                        {/* Daily Attendance Dot */}
                                                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[8px] sm:gap-x-4 sm:gap-y-1.5 sm:text-[10px] font-bold tracking-wide">
                                                            <span className="rounded border border-slate-600 bg-slate-800 px-1 py-0.5 text-[8px] tracking-wide text-slate-200 shrink-0 sm:px-1.5 sm:tracking-widest">NIGHT ATTENDANCE</span>
                                                            <div className="flex items-center gap-1.5 text-slate-200">
                                                                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 shrink-0"></span>
                                                                <span>Present</span>
                                                            </div>
                                                            <div className="flex items-center gap-1.5 text-slate-200">
                                                                <span className="w-2.5 h-2.5 rounded-full bg-rose-500 shrink-0"></span>
                                                                <span>Absent</span>
                                                            </div>
                                                        </div>
                                                    </div>

                                                    {loadingGatePasses && gatePasses.length === 0 ? (
                                                        <div className="flex-1 flex flex-col items-center justify-center py-20 gap-3">
                                                            <div className="w-10 h-10 border-4 border-gray-100 border-t-blue-500 rounded-full animate-spin"></div>
                                                            <p className="text-[10px] text-gray-400 font-black uppercase tracking-widest">Loading Outing Logs...</p>
                                                        </div>
                                                    ) : (
                                                        <div className="flex-1 bg-[#0d1424]">
                                                            {/* Weekday headers */}
                                                            <div className="grid grid-cols-7 gap-1 px-3 pt-2 pb-1 text-center text-[8px] sm:text-[10px] font-black text-slate-400 uppercase tracking-wider sm:px-5 sm:pt-3">
                                                                {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map(day => (
                                                                    <div key={day} className="py-1">{day}</div>
                                                                ))}
                                                            </div>

                                                            {/* Calendar cells */}
                                                            <div className="grid grid-cols-7 gap-1.5 px-3 pb-3 pt-2 sm:gap-2 sm:px-5 sm:pb-5">
                                                                {getDaysInMonth(calendarMonth).map((cell, idx) => {
                                                                    if (!cell.date) return <div key={idx} className="aspect-square" />;

                                                                    const isSelected = selectedCalendarDay &&
                                                                        cell.date.getDate() === selectedCalendarDay.getDate() &&
                                                                        cell.date.getMonth() === selectedCalendarDay.getMonth() &&
                                                                        cell.date.getFullYear() === selectedCalendarDay.getFullYear();

                                                                    const isToday = (() => {
                                                                        const today = new Date();
                                                                        return cell.date.getDate() === today.getDate() &&
                                                                            cell.date.getMonth() === today.getMonth() &&
                                                                            cell.date.getFullYear() === today.getFullYear();
                                                                    })();

                                                                    if (!cell.isCurrentMonth) {
                                                                        return (
                                                                            <div
                                                                                key={idx}
                                                                                className="h-5 sm:h-9 flex items-center justify-center rounded border border-slate-700 bg-slate-900/40 text-[9px] sm:text-xs text-slate-600 font-bold select-none cursor-not-allowed"
                                                                            >
                                                                                {cell.date.getDate()}
                                                                            </div>
                                                                        );
                                                                    }

                                                                    const isFuture = (() => {
                                                                        const today = new Date();
                                                                        today.setHours(23, 59, 59, 999);
                                                                        return cell.date.getTime() > today.getTime();
                                                                    })();

                                                                    const joiningDateObj = studentProfile?.joiningDate ? new Date(studentProfile.joiningDate) : null;
                                                                    const isBeforeJoining = joiningDateObj && cell.date < new Date(new Date(joiningDateObj).setHours(0,0,0,0));
                                                                    const isJoiningDate = joiningDateObj && cell.date.getTime() === new Date(new Date(joiningDateObj).setHours(0,0,0,0)).getTime();
 
                                                                    const isOutsideSubscription = (() => {
                                                                        if (!studentProfile?.tenantSubscription) return false;
                                                                        
                                                                        // Check start date (createdAt)
                                                                        if (studentProfile.tenantSubscription.createdAt) {
                                                                            const start = new Date(studentProfile.tenantSubscription.createdAt);
                                                                            if (new Date(cell.date).setHours(0,0,0,0) < new Date(start).setHours(0,0,0,0)) {
                                                                                return true;
                                                                            }
                                                                        }
                                                                        
                                                                        // Check end date (subscriptionEndDate)
                                                                        if (studentProfile.tenantSubscription.endDate) {
                                                                            const end = new Date(studentProfile.tenantSubscription.endDate);
                                                                            if (new Date(cell.date).setHours(0,0,0,0) > new Date(end).setHours(23,59,59,999)) {
                                                                                return true;
                                                                            }
                                                                        }
                                                                        
                                                                        return false;
                                                                    })();

                                                                    const status = (isFuture || isBeforeJoining || isOutsideSubscription) ? null : getDayOutingStatus(cell.date);
                                                                    const outingMarkerClass = isJoiningDate ? "bg-blue-500" :
                                                                        (isFuture || isBeforeJoining || isOutsideSubscription) ? "bg-slate-700" :
                                                                        status === 'red' ? "bg-rose-500" :
                                                                        status === 'orange' ? "bg-amber-400" : "bg-emerald-500";
 
                                                                    const dateStr = cell.date.toLocaleDateString("en-IN", { timeZone: "Asia/Kolkata", year: "numeric", month: "2-digit", day: "2-digit" }).split('/').reverse().join('-');
                                                                    const attendanceRecord = attendanceHistory.find((r: any) => r.date === dateStr);
                                                                    const isPastWindow = (() => {
                                                                        const now = new Date();
                                                                        const istTimeStr = now.toLocaleTimeString("en-GB", { timeZone: "Asia/Kolkata", hour12: false });
                                                                        const istTime = istTimeStr.substring(0, 5);
                                                                        return (istTime > attendanceWindow.end) || (now.getHours() >= 0 && now.getHours() < 6);
                                                                    })();
                                                                    const attendanceStatus = attendanceRecord 
                                                                        ? 'Present' 
                                                                        : (isBeforeJoining || isFuture || isOutsideSubscription 
                                                                            ? 'No Record' 
                                                                            : (isToday && !isPastWindow ? 'Pending' : 'Absent'));
 
                                                                    return (
                                                                        <button
                                                                            key={idx}
                                                                            onClick={() => setSelectedCalendarDay(cell.date)}
                                                                            className={`h-5 sm:h-9 flex flex-col items-center justify-center overflow-hidden rounded border border-slate-600 bg-slate-800 text-xs text-slate-100 transition-colors relative ${isSelected ? 'border-blue-400 ring-2 ring-blue-500 z-10 bg-slate-700' : 'hover:border-slate-500 hover:bg-slate-700'}`}
                                                                        >
                                                                            <span className={`absolute inset-x-0 top-0 h-1 ${outingMarkerClass}`} />
                                                                            {/* Date in the top right corner */}
                                                                            <span className="absolute top-2 right-2 text-[8px] sm:text-[10px] font-black leading-none">{cell.date.getDate()}</span>
                                                                            
                                                                            {isJoiningDate && (
                                                                                    <span className="absolute top-2 left-1.5 text-[6px] text-blue-200 font-black leading-tight uppercase text-left">
                                                                                    Hostel<br/>Joined
                                                                                </span>
                                                                            )}
                                                                            
                                                                            {attendanceStatus === 'Present' && (
                                                                                <span className="absolute top-[9px] right-6 h-1.5 w-1.5 rounded-full bg-emerald-400 shadow-sm" title="Attendance: Present" />
                                                                            )}
                                                                            {attendanceStatus === 'Absent' && (
                                                                                <span className="absolute top-[9px] right-6 h-1.5 w-1.5 rounded-full bg-rose-400 shadow-sm animate-pulse" title="Attendance: Absent" />
                                                                            )}
                                                                            {isToday && (
                                                                                <span className="w-1.5 h-1.5 rounded-full absolute top-2 left-2 bg-blue-300 ring-1 ring-slate-900" />
                                                                            )}
                                                                        </button>
                                                                    );
                                                                })}
                                                            </div>
                                                            {selectedCalendarDay && (
                                                                <div className="border-t border-slate-800 px-4 py-2 text-right text-[10px] font-bold text-slate-300 sm:px-5">
                                                                    Selected: {formatDateDDMMYYYY(selectedCalendarDay)}
                                                                </div>
                                                            )}
 
                                                            {/* Selected Day Details */}
                                                            {selectedCalendarDay && (
                                                                <div className="px-3 pb-3 pt-2 border-t border-gray-100 bg-gray-50/50 sm:px-6 sm:pb-6 sm:pt-4">
                                                                    <h4 className="text-[9px] sm:text-[11px] font-black text-gray-400 uppercase tracking-widest mb-2 sm:mb-3 flex items-center gap-1.5">
                                                                        <span>📋</span> Details • {formatDateDDMMYYYY(selectedCalendarDay)}
                                                                    </h4>
                                                                    {(() => {
                                                                        const today = new Date();
                                                                        today.setHours(23, 59, 59, 999);
                                                                        const isFuture = selectedCalendarDay.getTime() > today.getTime();
                                                                        
                                                                        const joiningDateObj = studentProfile?.joiningDate ? new Date(studentProfile.joiningDate) : null;
                                                                        const isBeforeJoining = joiningDateObj && selectedCalendarDay < new Date(new Date(joiningDateObj).setHours(0,0,0,0));
                                                                        const isJoiningDate = joiningDateObj && selectedCalendarDay.getTime() === new Date(new Date(joiningDateObj).setHours(0,0,0,0)).getTime();
 
                                                                        const isOutsideSubscription = (() => {
                                                                            if (!studentProfile?.tenantSubscription) return false;
                                                                            if (studentProfile.tenantSubscription.createdAt) {
                                                                                const start = new Date(studentProfile.tenantSubscription.createdAt);
                                                                                if (new Date(selectedCalendarDay).setHours(0,0,0,0) < new Date(start).setHours(0,0,0,0)) {
                                                                                    return true;
                                                                                }
                                                                            }
                                                                            if (studentProfile.tenantSubscription.endDate) {
                                                                                const end = new Date(studentProfile.tenantSubscription.endDate);
                                                                                if (new Date(selectedCalendarDay).setHours(0,0,0,0) > new Date(end).setHours(23,59,59,999)) {
                                                                                    return true;
                                                                                }
                                                                            }
                                                                            return false;
                                                                        })();

                                                                        const dateStr = selectedCalendarDay.toLocaleDateString("en-IN", { timeZone: "Asia/Kolkata", year: "numeric", month: "2-digit", day: "2-digit" }).split('/').reverse().join('-');
                                                                        const attendanceRecord = attendanceHistory.find((r: any) => r.date === dateStr);
                                                                        const isToday = (() => {
                                                                            const today = new Date();
                                                                            return selectedCalendarDay.getDate() === today.getDate() &&
                                                                                selectedCalendarDay.getMonth() === today.getMonth() &&
                                                                                selectedCalendarDay.getFullYear() === today.getFullYear();
                                                                        })();
                                                                        const isPastWindow = (() => {
                                                                            const now = new Date();
                                                                            const istTimeStr = now.toLocaleTimeString("en-GB", { timeZone: "Asia/Kolkata", hour12: false });
                                                                            const istTime = istTimeStr.substring(0, 5);
                                                                            return (istTime > attendanceWindow.end) || (now.getHours() >= 0 && now.getHours() < 6);
                                                                        })();
                                                                        const attendanceStatus = attendanceRecord 
                                                                            ? 'Present' 
                                                                            : (isBeforeJoining || isFuture || isOutsideSubscription 
                                                                                ? 'No Record' 
                                                                                : (isToday && !isPastWindow ? 'Pending' : 'Absent'));
 
                                                                        if (isFuture) {
                                                                            return (
                                                                                <div className="rounded-xl border border-gray-200 bg-gray-50/50 p-3 sm:p-4 text-center">
                                                                                    <p className="text-gray-500 text-[10px] sm:text-xs font-bold flex items-center justify-center gap-1.5">
                                                                                        <span>⏳</span> Logs not available for future dates.
                                                                                    </p>
                                                                                </div>
                                                                            );
                                                                        }
                                                                        if (isOutsideSubscription) {
                                                                            return (
                                                                                <div className="rounded-xl border border-gray-200 bg-gray-50/50 p-3 sm:p-4 text-center">
                                                                                    <p className="text-gray-500 text-[10px] sm:text-xs font-bold flex items-center justify-center gap-1.5">
                                                                                        <span>🛇</span> Subscription not active on this date.
                                                                                    </p>
                                                                                </div>
                                                                            );
                                                                        }
                                                                        if (isBeforeJoining) {
                                                                            return (
                                                                                <div className="rounded-xl border border-gray-200 bg-gray-50/50 p-3 sm:p-4 text-center">
                                                                                    <p className="text-gray-500 text-[10px] sm:text-xs font-bold flex items-center justify-center gap-1.5">
                                                                                        <span>🛇</span> Not joined hostel yet.
                                                                                    </p>
                                                                                </div>
                                                                            );
                                                                        }

                                                                        const dayPasses = getOverlappingGatePasses(selectedCalendarDay);
                                                                        return (
                                                                            <div className="space-y-2 sm:space-y-3">
                                                                                {/* Attendance Details */}
                                                                                <div className="bg-white rounded-xl border border-gray-200/60 p-2 sm:p-3 shadow-sm flex items-center justify-between">
                                                                                    <span className="text-[8px] sm:text-xs font-black uppercase tracking-widest text-gray-500 flex items-center gap-1.5">
                                                                                        <svg className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-indigo-400" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z" /></svg>
                                                                                        Night Attendance
                                                                                    </span>
                                                                                    <span className={`px-1.5 sm:px-2 py-0.5 rounded-full text-[8px] sm:text-[9px] font-black uppercase tracking-wider border ${
                                                                                        attendanceStatus === 'Present' ? 'bg-green-50 text-green-700 border-green-200' :
                                                                                        attendanceStatus === 'Absent' ? 'bg-red-50 text-red-700 border-red-200' :
                                                                                        attendanceStatus === 'Pending' ? 'bg-yellow-50 text-yellow-700 border-yellow-200' :
                                                                                        'bg-gray-100 text-gray-500 border-gray-200'
                                                                                    }`}>
                                                                                        {attendanceStatus === 'Present' ? `✅ Present (${attendanceRecord?.time})` : 
                                                                                         attendanceStatus === 'Absent' ? '❌ Absent' : 
                                                                                         attendanceStatus === 'Pending' ? `🕒 Pending (${attendanceWindow.start} - ${attendanceWindow.end})` : 
                                                                                         '➖ No Record'}
                                                                                    </span>
                                                                                </div>

                                                                                {dayPasses.length === 0 ? (
                                                                                    <div className="rounded-xl border border-emerald-100 bg-emerald-50/40 p-2 sm:p-4 text-center">
                                                                                        <p className="text-emerald-700 text-[10px] sm:text-xs font-bold flex items-center justify-center gap-1.5">
                                                                                            <span>✅</span> Stayed inside campus for the whole day.
                                                                                        </p>
                                                                                    </div>
                                                                                ) : (
                                                                                    <>
                                                                                        {dayPasses.map((pass: any) => {
                                                                                            const passTypeLower = String(pass.type || pass.requestType || '').toLowerCase();
                                                                                            const isPassShortLeave = passTypeLower.includes('short') || passTypeLower === 'sleave';
                                                                                            const isPassHomeLeave = !isPassShortLeave && (passTypeLower.includes('leave') || passTypeLower === 'hleave');

                                                                                            return (
                                                                                            <div key={pass._id} className="bg-white rounded-xl border border-gray-200/60 p-2.5 sm:p-3.5 shadow-sm space-y-2 sm:space-y-2.5">
                                                                                                <div className="flex justify-between items-center">
                                                                                                    <span className={`px-2 sm:px-2.5 py-0.5 rounded-full text-[8px] sm:text-[9px] font-black uppercase tracking-wider ${
                                                                                                        isPassShortLeave
                                                                                                            ? 'bg-amber-100 text-amber-800 border border-amber-300'
                                                                                                            : isPassHomeLeave
                                                                                                            ? 'bg-blue-100 text-blue-700 border border-blue-200'
                                                                                                            : 'bg-purple-100 text-purple-700 border border-purple-200'
                                                                                                    }`}>
                                                                                                        {isPassShortLeave ? '⏱️ Short Leave' : isPassHomeLeave ? '🏠 Home Leave' : '🚶 Short Outing'}
                                                                                                    </span>
                                                                                                    <span className={`px-2 sm:px-2.5 py-0.5 rounded-full text-[8px] sm:text-[9px] font-black uppercase tracking-wider ${pass.status === 'out' ? 'bg-rose-100 text-rose-700 border border-rose-200' : 'bg-emerald-100 text-emerald-700 border border-emerald-200'}`}>
                                                                                                        {pass.status === 'out' ? 'Still Outside' : 'Returned'}
                                                                                                    </span>
                                                                                                </div>
                                                                                                
                                                                                                {/* Row 1 & 2: Full horizontal row matching Screenshot 2 */}
                                                                                                <div className="space-y-1 text-[10px] sm:space-y-1.5 sm:pt-1 sm:text-xs">
                                                                                                    <div className="flex items-center text-gray-900 font-extrabold text-[9px] sm:text-[11px] md:text-xs">
                                                                                                        <span className="w-[70px] sm:w-[85px] uppercase tracking-tight shrink-0">CHECK OUT</span>
                                                                                                        <span className="text-gray-300 font-normal px-1 sm:px-2 shrink-0">|</span>
                                                                                                        <span className="text-center flex-1 tabular-nums">{pass.checkOutISTTime}</span>
                                                                                                        <span className="text-gray-300 font-normal px-1 sm:px-2 shrink-0">|</span>
                                                                                                        <span className="text-right flex-1 tabular-nums">{pass.checkOutISTDate}</span>
                                                                                                    </div>
                                                                                                    <div className="flex items-center text-gray-900 font-extrabold text-[9px] sm:text-[11px] md:text-xs">
                                                                                                        <span className="w-[70px] sm:w-[85px] uppercase tracking-tight shrink-0">CHECK IN</span>
                                                                                                        <span className="text-gray-300 font-normal px-1 sm:px-2 shrink-0">|</span>
                                                                                                        {pass.status === 'in' || pass.status === 'auto-resolved' ? (
                                                                                                            <>
                                                                                                                <span className="text-center flex-1 tabular-nums">{pass.checkInISTTime}</span>
                                                                                                                <span className="text-gray-300 font-normal px-1 sm:px-2 shrink-0">|</span>
                                                                                                                <span className="text-right flex-1 tabular-nums">{pass.checkInISTDate}</span>
                                                                                                            </>
                                                                                                        ) : (
                                                                                                            <span className="flex-1 text-center text-rose-500 font-extrabold uppercase tracking-widest text-[10px] animate-pulse">
                                                                                                                Outside Campus
                                                                                                            </span>
                                                                                                        )}
                                                                                                    </div>
                                                                                                </div>

                                                                                                {/* Row 3: Centered Total Duration */}
                                                                                                {pass.durationMinutes !== undefined && pass.durationMinutes !== null && (
                                                                                                    <div className="text-center text-[9px] sm:text-[10.5px] md:text-[11px] text-gray-900 font-extrabold uppercase tracking-wider pt-1.5 border-t border-gray-100">
                                                                                                        TOTAL DURATION: {(() => {
                                                                                                            const minutes = pass.durationMinutes;
                                                                                                            if (minutes >= 1440) {
                                                                                                                const days = Math.floor(minutes / 1440);
                                                                                                                const hrs = Math.floor((minutes % 1440) / 60);
                                                                                                                const mins = minutes % 60;
                                                                                                                return `${days}D ${hrs}H ${mins}M`;
                                                                                                            }
                                                                                                            const h = Math.floor(minutes / 60);
                                                                                                            const mins = minutes % 60;
                                                                                                            return h > 0 ? `${h}H ${mins}M` : `${mins}M`;
                                                                                                        })()}
                                                                                                    </div>
                                                                                                )}
                                                                                            </div>
                                                                                            );
                                                                                        })}
                                                                                    </>
                                                                                )}
                                                                            </div>
                                                                        );
                                                                    })()}
                                                                </div>
                                                            )}
                                                        </div>
                                                    )}
                                                </div>
                                            ) : (
                                                <div className="flex-1 flex flex-col min-h-0 bg-slate-50/50">
                                                    {/* 3 Sub-Tabs Segmented Bar */}
                                                    <div className={`${isParentView ? "p-1.5 gap-0.5 sm:p-3 sm:gap-2" : "p-2.5 gap-1.5 sm:p-3 sm:gap-2"} bg-slate-100/70 border-b border-slate-200/80 flex`}>
                                                        <button
                                                            type="button"
                                                            onClick={() => selectStudentHistoryTab("permissions")}
                                                            className={`flex-1 py-1.5 sm:py-2 px-0.5 sm:px-2 rounded-lg text-[8px] sm:text-xs font-black transition-all flex items-center justify-center gap-0.5 sm:gap-1 cursor-pointer whitespace-nowrap overflow-hidden ${
                                                                studentHistoryTab === "permissions"
                                                                    ? "bg-white text-blue-700 shadow-xs border border-blue-100"
                                                                    : "text-slate-500 hover:text-slate-800 hover:bg-white/60"
                                                            }`}
                                                        >
                                                            <span className="shrink-0 text-[9px] sm:text-sm">📋</span>
                                                            <span className="whitespace-nowrap tracking-normal">PERMISSION</span>
                                                            <span className={`text-[7px] sm:text-[10px] px-1 sm:px-1.5 py-0.2 rounded-full font-black shrink-0 ${
                                                                studentHistoryTab === "permissions" ? "bg-blue-100 text-blue-800" : "bg-slate-200 text-slate-600"
                                                            }`}>
                                                                {studentPermissionsList.length}
                                                            </span>
                                                        </button>

                                                        <button
                                                            type="button"
                                                            onClick={() => selectStudentHistoryTab("home_leave")}
                                                            className={`flex-1 py-1.5 sm:py-2 px-0.5 sm:px-2 rounded-lg text-[8px] sm:text-xs font-black transition-all flex items-center justify-center gap-0.5 sm:gap-1 cursor-pointer whitespace-nowrap overflow-hidden ${
                                                                studentHistoryTab === "home_leave"
                                                                    ? "bg-white text-amber-700 shadow-xs border border-amber-100"
                                                                    : "text-slate-500 hover:text-slate-800 hover:bg-white/60"
                                                            }`}
                                                        >
                                                            <span className="shrink-0 text-[9px] sm:text-sm">🏠</span>
                                                            <span className="whitespace-nowrap tracking-tight">HOME-LEAVE</span>
                                                            <span className={`text-[7px] sm:text-[9px] px-1 py-0.2 rounded-full font-black shrink-0 ${
                                                                studentHistoryTab === "home_leave" ? "bg-amber-100 text-amber-800" : "bg-slate-200 text-slate-600"
                                                            }`}>
                                                                {studentHomeLeaves.length}
                                                            </span>
                                                        </button>

                                                        <button
                                                            type="button"
                                                            onClick={() => selectStudentHistoryTab("gate_pass")}
                                                            className={`flex-1 py-1.5 sm:py-2 px-0.5 sm:px-2 rounded-lg text-[8px] sm:text-xs font-black transition-all flex items-center justify-center gap-0.5 sm:gap-1 cursor-pointer whitespace-nowrap overflow-hidden ${
                                                                studentHistoryTab === "gate_pass"
                                                                    ? "bg-white text-indigo-700 shadow-xs border border-indigo-100"
                                                                    : "text-slate-500 hover:text-slate-800 hover:bg-white/60"
                                                            }`}
                                                        >
                                                            <span className="shrink-0 text-[9px] sm:text-sm">🎫</span>
                                                            <span className="whitespace-nowrap tracking-tight">GATE-PASS</span>
                                                            <span className={`text-[7px] sm:text-[9px] px-1 py-0.2 rounded-full font-black shrink-0 ${
                                                                studentHistoryTab === "gate_pass" ? "bg-indigo-100 text-indigo-800" : "bg-slate-200 text-slate-600"
                                                            }`}>
                                                                {studentGatePasses.length}
                                                            </span>
                                                        </button>
                                                        {isParentView && (
                                                            <button
                                                                type="button"
                                                                onClick={() => selectStudentHistoryTab("attendance")}
                                                                className={`flex-1 py-1.5 sm:py-2 px-0.5 sm:px-2 rounded-lg text-[8px] sm:text-xs font-black transition-all flex items-center justify-center gap-0.5 sm:gap-1 cursor-pointer whitespace-nowrap overflow-hidden ${
                                                                    studentHistoryTab === "attendance"
                                                                        ? "bg-white text-emerald-700 shadow-xs border border-emerald-100"
                                                                        : "text-slate-500 hover:text-slate-800 hover:bg-white/60"
                                                                }`}
                                                            >
                                                                <span className="shrink-0 text-[9px] sm:text-sm">🌙</span>
                                                                <span className="whitespace-nowrap tracking-tight">ATTENDANCE</span>
                                                                <span className={`text-[7px] sm:text-[9px] px-1 py-0.2 rounded-full font-black shrink-0 ${
                                                                    studentHistoryTab === "attendance" ? "bg-emerald-100 text-emerald-800" : "bg-slate-200 text-slate-600"
                                                                }`}>
                                                                    {attendanceHistory.length}
                                                                </span>
                                                            </button>
                                                        )}
                                                    </div>

                                                    <div className={`mx-3 mt-2 overflow-hidden rounded-lg border sm:mx-4 ${isParentView ? "border-slate-200 bg-white text-slate-800" : "border-slate-800 bg-[#0d1424] text-white"}`}>
                                                        <div className={`flex items-center justify-between gap-2 px-3 py-2 ${isParentView ? "bg-slate-50 text-slate-800" : "bg-[#080d19] text-white"}`}>
                                                            <span className="text-[9px] sm:text-xs font-black uppercase tracking-wide">{isParentView ? "Student History" : "Permission History"}</span>
                                                            <span className={`text-[8px] sm:text-[10px] font-bold ${isParentView ? "text-slate-500" : "text-slate-300"}`}>{activeStudentHistoryRecords.length} Total Logs</span>
                                                        </div>
                                                        <div className={`flex items-center justify-between gap-1 border-y px-2 py-1 ${isParentView ? "border-slate-200 bg-slate-50" : "border-slate-800 bg-[#080d19]"}`}>
                                                            <button
                                                                type="button"
                                                                aria-label="Previous month"
                                                                onClick={() => {
                                                                    attendanceAutoSelectionRef.current = true;
                                                                    setStudentHistoryCalendarMonth(new Date(studentHistoryCalendarMonth.getFullYear(), studentHistoryCalendarMonth.getMonth() - 1, 1));
                                                                    setSelectedStudentHistoryDate(null);
                                                                }}
                                                                className={`flex h-7 w-7 shrink-0 items-center justify-center rounded border ${isParentView ? "border-slate-200 bg-white text-slate-700" : "border-slate-700 bg-slate-800 text-slate-200"}`}
                                                            >
                                                                <span aria-hidden="true">‹</span>
                                                            </button>
                                                            <div className="flex items-center justify-center gap-1 sm:flex-1 sm:gap-2">
                                                                <select
                                                                    aria-label="History calendar month"
                                                                    value={studentHistoryCalendarMonth.getMonth()}
                                                                    onChange={event => {
                                                                        attendanceAutoSelectionRef.current = true;
                                                                        setStudentHistoryCalendarMonth(new Date(studentHistoryCalendarMonth.getFullYear(), Number(event.target.value), 1));
                                                                        setSelectedStudentHistoryDate(null);
                                                                    }}
                                                                    className={`h-7 w-[92px] rounded border px-1 font-black uppercase text-[9px] sm:h-9 sm:w-auto sm:max-w-[150px] sm:px-3 sm:text-xs ${isParentView ? "border-slate-200 bg-white text-slate-700" : "border-slate-700 bg-slate-800 text-white"}`}
                                                                >
                                                                    {monthNames.map((month, index) => <option key={month} value={index}>{month}</option>)}
                                                                </select>
                                                                <select
                                                                    aria-label="History calendar year"
                                                                    value={studentHistoryCalendarMonth.getFullYear()}
                                                                    onChange={event => {
                                                                        attendanceAutoSelectionRef.current = true;
                                                                        setStudentHistoryCalendarMonth(new Date(Number(event.target.value), studentHistoryCalendarMonth.getMonth(), 1));
                                                                        setSelectedStudentHistoryDate(null);
                                                                    }}
                                                                    className={`h-7 w-[64px] rounded border px-1 font-black text-[9px] sm:h-9 sm:w-[88px] sm:px-2 sm:text-xs ${isParentView ? "border-slate-200 bg-white text-slate-700" : "border-slate-700 bg-slate-800 text-white"}`}
                                                                >
                                                                    {Array.from({ length: 11 }, (_, index) => new Date().getFullYear() - 5 + index).map(year => (
                                                                        <option key={year} value={year}>{year}</option>
                                                                    ))}
                                                                </select>
                                                            </div>
                                                            <button
                                                                type="button"
                                                                aria-label="Next month"
                                                                onClick={() => {
                                                                    attendanceAutoSelectionRef.current = true;
                                                                    setStudentHistoryCalendarMonth(new Date(studentHistoryCalendarMonth.getFullYear(), studentHistoryCalendarMonth.getMonth() + 1, 1));
                                                                    setSelectedStudentHistoryDate(null);
                                                                }}
                                                                className={`flex h-7 w-7 shrink-0 items-center justify-center rounded border ${isParentView ? "border-slate-200 bg-white text-slate-700" : "border-slate-700 bg-slate-800 text-slate-200"}`}
                                                            >
                                                                <span aria-hidden="true">›</span>
                                                            </button>
                                                            <button
                                                                type="button"
                                                                onClick={() => {
                                                                    const today = new Date();
                                                                    attendanceAutoSelectionRef.current = true;
                                                                    setStudentHistoryCalendarMonth(new Date(today.getFullYear(), today.getMonth(), 1));
                                                                    setSelectedStudentHistoryDate(today);
                                                                }}
                                                                className={`h-7 shrink-0 rounded border px-2 font-black uppercase text-[8px] sm:h-9 sm:px-3 sm:text-[10px] ${isParentView ? "border-blue-200 bg-blue-50 text-blue-700" : "border-blue-500/60 bg-blue-500/10 text-blue-300"}`}
                                                            >
                                                                Today
                                                            </button>
                                                        </div>
                                                        <div className={`flex flex-wrap items-center gap-x-3 gap-y-1 px-2 py-1.5 text-[7px] sm:gap-x-4 sm:px-3 sm:text-[9px] ${isParentView ? "text-slate-600" : "text-slate-200"}`}>
                                                            {isParentAttendanceCalendar ? (
                                                                <>
                                                                    <span className="flex items-center gap-1"><i className="h-2 w-2 rounded-full bg-emerald-500" />Present</span>
                                                                    <span className="flex items-center gap-1"><i className="h-2 w-2 rounded-full bg-rose-500" />Absent</span>
                                                                    <span className="flex items-center gap-1"><i className="h-2 w-2 rounded-full bg-amber-400" />On Leave</span>
                                                                    <span className="flex items-center gap-1"><i className="h-2 w-2 rounded-full bg-blue-500" />Selected</span>
                                                                </>
                                                            ) : (
                                                                <>
                                                                    <span className="flex items-center gap-1"><i className="h-2 w-2 rounded-full bg-blue-500" />Permission</span>
                                                                    <span className="flex items-center gap-1"><i className="h-2 w-2 rounded-full bg-amber-400" />Home Leave</span>
                                                                    <span className="flex items-center gap-1"><i className="h-2 w-2 rounded-full bg-emerald-500" />Gate Pass</span>
                                                                </>
                                                            )}
                                                        </div>
                                                        <div className={`grid grid-cols-7 gap-1 px-2 pb-1 text-center text-[7px] font-black uppercase sm:px-3 sm:text-[9px] ${isParentView ? "text-slate-500" : "text-slate-400"}`}>
                                                            {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map(day => <span key={day}>{day}</span>)}
                                                        </div>
                                                        <div className="grid grid-cols-7 gap-1 px-2 pb-2 sm:px-3">
                                                            {getDaysInMonth(studentHistoryCalendarMonth).map((cell, index) => {
                                                                if (!cell.date) return <div key={index} className="h-6 sm:h-9" />;
                                                                const dateKey = getStudentHistoryDateKey(cell.date);
                                                                const cellRecords = cell.isCurrentMonth ? getStudentHistoryRecordsForDate(cell.date) : [];
                                                                const hasHistory = cellRecords.length > 0;
                                                                const hasPresentAttendance = cellRecords.some(record => String(record.status || "present").toLowerCase() === "present");
                                                                const hasAbsentAttendance = cellRecords.some(record => String(record.status || "").toLowerCase() === "absent");
                                                                const isSelected = !!selectedStudentHistoryDateKey && selectedStudentHistoryDateKey === dateKey;
                                                                if (!cell.isCurrentMonth) {
                                                                    return <div key={index} className={`h-6 sm:h-9 rounded border text-center text-[8px] leading-6 sm:text-[10px] sm:leading-9 ${isParentView ? "border-transparent text-slate-300" : "border-slate-800/60 text-slate-600"}`}>{cell.date.getDate()}</div>;
                                                                }
                                                                return (
                                                                    <button
                                                                        key={index}
                                                                        type="button"
                                                                        onClick={() => {
                                                                            attendanceAutoSelectionRef.current = true;
                                                                            setSelectedStudentHistoryDate(isSelected ? null : cell.date);
                                                                        }}
                                                                        aria-pressed={isSelected}
                                                                        className={`relative h-6 sm:h-9 rounded border text-[8px] font-bold sm:text-[10px] ${isParentView
                                                                            ? isSelected
                                                                                ? "border-indigo-500 bg-indigo-600 text-white ring-1 ring-indigo-500"
                                                                                : isParentAttendanceCalendar && hasPresentAttendance
                                                                                    ? "border-emerald-300 bg-emerald-50 text-emerald-950"
                                                                                    : isParentAttendanceCalendar && hasAbsentAttendance
                                                                                        ? "border-rose-300 bg-rose-50 text-rose-950"
                                                                                        : hasHistory
                                                                                            ? "border-slate-200 bg-slate-50 text-slate-800 hover:bg-slate-100"
                                                                                            : "border-transparent bg-slate-50 text-slate-600 hover:bg-slate-100"
                                                                            : isSelected
                                                                                ? "border-blue-400 bg-slate-700 text-slate-100 ring-1 ring-blue-500"
                                                                                : "border-slate-700 bg-slate-800 text-slate-100 hover:bg-slate-700"}`}
                                                                    >
                                                                        {hasHistory && !isParentAttendanceCalendar && <span className={`absolute inset-x-0 top-0 h-1 ${studentHistoryMarkerClass}`} />}
                                                                        <span className="absolute right-1 top-1">{cell.date.getDate()}</span>
                                                                        {hasHistory && (
                                                                            <span className={`absolute bottom-1 left-1/2 h-1.5 w-1.5 -translate-x-1/2 rounded-full ${isParentAttendanceCalendar
                                                                                ? isSelected ? "bg-white" : hasPresentAttendance ? "bg-emerald-600" : "bg-rose-600"
                                                                                : studentHistoryMarkerClass
                                                                            }`} />
                                                                        )}
                                                                    </button>
                                                                );
                                                            })}
                                                        </div>
                                                        <div className={`flex flex-wrap items-center justify-between gap-1 border-t px-2 py-1 text-[8px] sm:px-3 sm:text-[10px] ${isParentView ? "border-slate-200 text-slate-500" : "border-slate-800 text-slate-300"}`}>
                                                            <span>{selectedStudentHistoryDate ? `Selected: ${formatDateDDMMYYYY(selectedStudentHistoryDate)}` : studentHistoryTab === "permissions" ? "All dates" : "Latest record"}</span>
                                                            {isParentAttendanceCalendar && <span className="text-[7px] sm:text-[9px]">Click any date above to view details below.</span>}
                                                            {selectedStudentHistoryDate && (
                                                                <button
                                                                    type="button"
                                                                    onClick={() => {
                                                                        const records = studentHistoryTab === "home_leave" ? studentHomeLeaves : studentHistoryTab === "gate_pass" ? studentGatePasses : studentHistoryTab === "attendance" ? attendanceHistory : [];
                                                                        const latestDateKey = records.map(getStudentHistoryRecordDateKey).filter((dateKey): dateKey is string => !!dateKey).sort((left, right) => right.localeCompare(left))[0] || null;
                                                                        if (latestDateKey && studentHistoryTab !== "permissions") {
                                                                            const [year, month, day] = latestDateKey.split("-").map(Number);
                                                                            const latestDate = new Date(year, month - 1, day);
                                                                            attendanceAutoSelectionRef.current = true;
                                                                            setSelectedStudentHistoryDate(latestDate);
                                                                            setStudentHistoryCalendarMonth(new Date(year, month - 1, 1));
                                                                        } else {
                                                                            setSelectedStudentHistoryDate(null);
                                                                        }
                                                                    }}
                                                                    className="font-bold text-blue-300 hover:text-blue-200"
                                                                >
                                                                    {studentHistoryTab === "permissions" ? "Show all" : "Latest"}
                                                                </button>
                                                            )}
                                                        </div>
                                                    </div>

                                                    <div className="p-3 sm:p-4 space-y-3 overflow-y-auto flex-1">
                                                        {isLoadingStudentHistory && studentPermissionsList.length === 0 && studentHomeLeaves.length === 0 && studentGatePasses.length === 0 ? (
                                                            <div className="space-y-3 py-2">
                                                                <div className="animate-pulse flex flex-col gap-2 p-3.5 bg-slate-50 rounded-2xl border border-slate-100">
                                                                    <div className="h-3.5 bg-slate-200 rounded w-1/3"></div>
                                                                    <div className="h-3 bg-slate-200 rounded w-2/3"></div>
                                                                    <div className="h-7 bg-slate-100 rounded w-full mt-1"></div>
                                                                </div>
                                                                <div className="animate-pulse flex flex-col gap-2 p-3.5 bg-slate-50 rounded-2xl border border-slate-100">
                                                                    <div className="h-3.5 bg-slate-200 rounded w-1/4"></div>
                                                                    <div className="h-3 bg-slate-200 rounded w-1/2"></div>
                                                                    <div className="h-7 bg-slate-100 rounded w-full mt-1"></div>
                                                                </div>
                                                            </div>
                                                        ) : (
                                                            <>
                                                                {/* TAB 1: PERMISSION HISTORY */}
                                                                {studentHistoryTab === "permissions" && (
                                                                    <div className="space-y-3">
                                                                        {visibleStudentPermissionsList.length === 0 ? (
                                                                            <div className="p-6 text-center bg-slate-50/70 border border-dashed border-slate-200 rounded-2xl">
                                                                                <span className="text-2xl block mb-1.5">📋</span>
                                                                                <p className="text-xs font-bold text-slate-700">{selectedStudentHistoryDate ? "No Permission logs for this date" : "No Permission records found"}</p>
                                                                                <p className="text-[11px] text-slate-400 mt-0.5">{selectedStudentHistoryDate ? "Select another date or show all dates." : "You have not submitted any permissions yet."}</p>
                                                                            </div>
                                                                        ) : (
                                                                            visibleStudentPermissionsList.map((permission, idx) => {
                                                                                const isAllowed = permission.status === "allowed" || permission.status === "accepted" || permission.status === "approved" || permission.deanStatus === "allowed" || permission.deanStatus === "approved";
                                                                                const isRejected = permission.status === "rejected" || permission.deanStatus === "rejected" || permission.wardenStatus === "rejected";
                                                                                const isCancelled = permission.status === "cancelled";
                                                                                const isPermExpired = permission.toDateTime ? (new Date(permission.toDateTime).getTime() < Date.now()) : false;
                                                                                const isExpired = permission.status === "expired" || (!isAllowed && !isCancelled && !isRejected && isPermExpired);
                                                                                const isPending = !isAllowed && !isRejected && !isCancelled && !isExpired;

                                                                                const fromFormatted = permission.fromDateTime
                                                                                    ? formatDateTimeDDMMYYYY(permission.fromDateTime)
                                                                                    : "N/A";
                                                                                const toFormatted = permission.toDateTime
                                                                                    ? formatDateTimeDDMMYYYY(permission.toDateTime)
                                                                                    : "N/A";

                                                                                const consentVideo = permission.parentConsentUrl || permission.consentVideoUrl || permission.videoUrl || permission.parentVideoUrl;

                                                                                return (
                                                                                    <div
                                                                                        key={permission.id || permission._id || idx}
                                                                                        className="rounded-xl p-3 sm:p-3.5 border border-slate-200/80 bg-white hover:border-slate-300 transition-all shadow-2xs"
                                                                                    >
                                                                                        <div className="flex justify-between items-start mb-2 gap-2">
                                                                                            <div className="space-y-0.5">
                                                                                                <p className={`${isParentView ? "text-[11px]" : "text-xs"} sm:text-[13px] font-black text-[#2D5A9E] leading-tight`}>
                                                                                                    {fromFormatted}
                                                                                                </p>
                                                                                                <p className={`${isParentView ? "text-[11px]" : "text-xs"} sm:text-[13px] font-black text-[#2D5A9E] leading-tight`}>
                                                                                                    To {toFormatted}
                                                                                                </p>
                                                                                                {(() => {
                                                                                                    const dur = getPermDurationStr(permission);
                                                                                                    if (!dur) return null;
                                                                                                    return (
                                                                                                        <span className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-blue-50 text-blue-700 border border-blue-200/80 ${isParentView ? "text-[7.5px]" : "text-[8.5px]"} font-bold mt-0.5`}>
                                                                                                            <span className="text-slate-500 font-semibold">Duration:</span>
                                                                                                            <span className="font-extrabold text-blue-700">{dur}</span>
                                                                                                        </span>
                                                                                                    );
                                                                                                })()}
                                                                                            </div>

                                                                                            <div className="flex items-center gap-1.5 shrink-0">
                                                                                                {consentVideo && (
                                                                                                    <button
                                                                                                        onMouseEnter={() => prefetchVideo(consentVideo)}
                                                                                                        onClick={(e) => {
                                                                                                            e.preventDefault();
                                                                                                            setActiveConsentVideoUrl(
                                                                                                                resolveConsentVideoSrc(
                                                                                                                    consentVideo,
                                                                                                                    prefetchedVideoUrls
                                                                                                                )
                                                                                                            );
                                                                                                        }}
                                                                                                        className="text-[9px] font-black text-indigo-600 bg-indigo-50 border border-indigo-200 px-2 py-0.5 rounded-md hover:bg-indigo-100 transition-all flex items-center gap-1 cursor-pointer"
                                                                                                        title="Play Parent Consent Video"
                                                                                                    >
                                                                                                        🎥 Parent Video
                                                                                                    </button>
                                                                                                )}

                                                                                                {isAllowed ? (
                                                                                                    <div className="px-2 py-0.5 rounded-md text-[9px] font-black bg-green-100 text-green-700 border border-green-200">
                                                                                                        Approved
                                                                                                    </div>
                                                                                                ) : isRejected ? (
                                                                                                    <div className="px-2 py-0.5 rounded-md text-[9px] font-black bg-red-100 text-red-700 border border-red-200">
                                                                                                        Rejected
                                                                                                    </div>
                                                                                                ) : isCancelled ? (
                                                                                                    <div className="px-2 py-0.5 rounded-md text-[9px] font-black bg-slate-100 text-slate-600 border border-slate-300">
                                                                                                        Cancelled
                                                                                                    </div>
                                                                                                ) : isExpired ? (
                                                                                                    <div className="px-2 py-0.5 rounded-md text-[9px] font-black bg-rose-50 text-rose-700 border border-rose-200">
                                                                                                        Expired
                                                                                                    </div>
                                                                                                ) : (
                                                                                                    <div className="px-2 py-0.5 rounded-md text-[9px] font-black bg-yellow-100 text-yellow-800 border border-yellow-200">
                                                                                                        Pending
                                                                                                    </div>
                                                                                                )}
                                                                                            </div>
                                                                                        </div>

                                                                                        <p className={`${isParentView ? "text-[11px]" : "text-xs"} text-slate-800 leading-relaxed font-medium bg-slate-50/60 p-2 rounded-lg border border-slate-100`}>
                                                                                            {permission.reason || "No reason specified"}
                                                                                        </p>

                                                                                        <div className={`mt-1.5 pt-1.5 border-t border-slate-100 flex flex-wrap items-center justify-between gap-1.5 sm:text-[10px] text-slate-600 font-bold ${isParentView ? "text-[8.5px]" : "text-[9.5px]"}`}>
                                                                                            <div className="flex flex-wrap gap-1.5 items-center">
                                                                                                {/* 1. Parent Consent Badge (Before Warden) */}
                                                                                                {consentVideo ? (
                                                                                                    <button
                                                                                                        type="button"
                                                                                                        onMouseEnter={() => prefetchVideo(consentVideo)}
                                                                                                        onClick={(e) => {
                                                                                                            e.preventDefault();
                                                                                                            setActiveConsentVideoUrl(
                                                                                                                resolveConsentVideoSrc(
                                                                                                                    consentVideo,
                                                                                                                    prefetchedVideoUrls
                                                                                                                )
                                                                                                            );
                                                                                                        }}
                                                                                                        className="px-2 py-0.5 rounded-md bg-green-50 text-green-700 border border-green-200 hover:bg-green-100 transition-all inline-flex items-center gap-1 cursor-pointer text-[9.5px] sm:text-[10px] font-bold"
                                                                                                        title="Click to play Parent Consent Video"
                                                                                                    >
                                                                                                        Parent: <strong className="text-green-700 font-extrabold">Agree</strong>
                                                                                                        <span className="text-green-600 text-[10.5px]">🎥</span>
                                                                                                    </button>
                                                                                                ) : (
                                                                                                    <span className="px-2 py-0.5 rounded-md bg-slate-100 border border-slate-200/70 inline-flex items-center gap-1 text-[9.5px] sm:text-[10px] font-bold text-slate-600">
                                                                                                        Parent: <strong className={`font-extrabold ${permission.parentStatus === 'allowed' ? 'text-green-600' : permission.parentStatus === 'rejected' ? 'text-red-600' : 'text-amber-600'}`}>
                                                                                                            {(permission.parentStatus === 'allowed' ? 'Agree' : permission.parentStatus === 'rejected' ? 'Rejected' : 'Pending')}
                                                                                                        </strong>
                                                                                                        <span className="text-red-500 text-[10.5px]" title="Parent consent video not uploaded">
                                                                                                            🎥
                                                                                                        </span>
                                                                                                    </span>
                                                                                                )}

                                                                                                {/* 2. Warden Badge */}
                                                                                                <span className="px-2 py-0.5 rounded-md bg-slate-100 border border-slate-200/70 inline-flex items-center gap-1 text-[9.5px] sm:text-[10px] font-bold text-slate-600">
                                                                                                    Warden: <strong className={`font-extrabold ${(permission.wardenStatus === 'allowed' || permission.wardenStatus === 'approved') ? 'text-green-600' : permission.wardenStatus === 'rejected' ? 'text-red-600' : 'text-amber-600'}`}>
                                                                                                        {(permission.wardenStatus === 'allowed' || permission.wardenStatus === 'approved' ? 'Approved' : permission.wardenStatus === 'rejected' ? 'Rejected' : 'Pending')}
                                                                                                    </strong>
                                                                                                </span>

                                                                                                {/* 3. Dean Badge */}
                                                                                                <span className="px-2 py-0.5 rounded-md bg-slate-100 border border-slate-200/70 inline-flex items-center gap-1 text-[9.5px] sm:text-[10px] font-bold text-slate-600">
                                                                                                    Dean: <strong className={`font-extrabold ${(permission.deanStatus === 'allowed' || permission.deanStatus === 'approved') ? 'text-green-600' : permission.deanStatus === 'rejected' ? 'text-red-600' : 'text-amber-600'}`}>
                                                                                                        {(permission.deanStatus === 'allowed' || permission.deanStatus === 'approved' ? 'Allowed' : permission.deanStatus === 'rejected' ? 'Rejected' : 'Pending')}
                                                                                                    </strong>
                                                                                                </span>
                                                                                            </div>

                                                                                            {/* Parent Quick Action in Parent View */}
                                                                                            {isParentView && permission.status === 'pending' && (
                                                                                                <div className="flex items-center gap-1 bg-white p-0.5 rounded-md border border-gray-100">
                                                                                                    <button
                                                                                                        onClick={() => handleParentApproval(permission._id, "allowed")}
                                                                                                        disabled={isUpdatingParentStatus}
                                                                                                        className={`px-2 py-0.5 rounded text-[8px] font-black uppercase tracking-wider transition-all ${permission.parentStatus === "allowed" ? "bg-green-600 text-white" : "bg-green-50 text-green-700 border border-green-200 hover:bg-green-100"} cursor-pointer disabled:opacity-50`}
                                                                                                    >
                                                                                                        Approve
                                                                                                    </button>
                                                                                                    <button
                                                                                                        onClick={() => handleParentApproval(permission._id, "rejected")}
                                                                                                        disabled={isUpdatingParentStatus}
                                                                                                        className={`px-2 py-0.5 rounded text-[8px] font-black uppercase tracking-wider transition-all ${permission.parentStatus === "rejected" ? "bg-red-600 text-white" : "bg-red-50 text-red-700 border border-red-200 hover:bg-red-100"} cursor-pointer disabled:opacity-50`}
                                                                                                    >
                                                                                                        Reject
                                                                                                    </button>
                                                                                                </div>
                                                                                            )}
                                                                                        </div>
                                                                                    </div>
                                                                                );
                                                                            })
                                                                        )}
                                                                    </div>
                                                                )}

                                                                {/* TAB 2: HOME-LEAVE HISTORY */}
                                                                {studentHistoryTab === "home_leave" && (
                                                                    <div className="space-y-3">
                                                                        {visibleStudentHomeLeaves.length === 0 ? (
                                                                            <div className="p-6 text-center bg-slate-50/70 border border-dashed border-slate-200 rounded-2xl">
                                                                                <span className="text-2xl block mb-1.5">🏠</span>
                                                                                <p className="text-xs font-bold text-slate-700">{selectedStudentHistoryDate ? "No Home-Leave logs for this date" : "No Home-Leave records found"}</p>
                                                                                <p className="text-[11px] text-slate-400 mt-0.5">{selectedStudentHistoryDate ? "Select another date or show all dates." : "You have not requested or taken any home leaves yet."}</p>
                                                                            </div>
                                                                        ) : (
                                                                            visibleStudentHomeLeaves.map((item, idx) => {
                                                                                const isGatePassOuting = item.source === 'gate_pass';
                                                                                const isCurrentlyOut = item.status === 'out';
                                                                                const isAllowed = item.status === 'allowed' || item.status === 'approved' || item.deanStatus === 'allowed' || item.deanStatus === 'approved';
                                                                                const isRejected = item.status === 'rejected' || item.deanStatus === 'rejected' || item.wardenStatus === 'rejected';
                                                                                const isCancelled = item.status === 'cancelled';
                                                                                const isLeaveExpired = item.toDateTime ? (new Date(item.toDateTime).getTime() < Date.now()) : false;
                                                                                const isExpired = item.status === 'expired' || (!isAllowed && !isCancelled && !isRejected && isLeaveExpired);
                                                                                const isPending = !isAllowed && !isRejected && !isCancelled && !isExpired;

                                                                                const fromRawDate = item.checkOutTime || item.fromDateTime || item.createdAt;
                                                                                const toRawDate = item.checkInTime || item.toDateTime;
                                                                                
                                                                                const formattedOutDate = item.checkOutIstDate || (fromRawDate ? formatDateDDMMYYYY(fromRawDate) : "N/A");
                                                                                const formattedOutTime = item.checkOutIstTime || (fromRawDate ? new Date(fromRawDate).toLocaleTimeString("en-IN", { timeZone: "Asia/Kolkata", hour: "2-digit", minute: "2-digit", hour12: true }) : "");
                                                                                
                                                                                const formattedInDate = item.checkInIstDate || (toRawDate ? formatDateDDMMYYYY(toRawDate) : (isCurrentlyOut ? "Pending Return" : "Completed"));
                                                                                const formattedInTime = item.checkInIstTime || (toRawDate ? new Date(toRawDate).toLocaleTimeString("en-IN", { timeZone: "Asia/Kolkata", hour: "2-digit", minute: "2-digit", hour12: true }) : "");

                                                                                let leaveDuration = "—";
                                                                                if (fromRawDate && toRawDate) {
                                                                                    const diffMs = new Date(toRawDate).getTime() - new Date(fromRawDate).getTime();
                                                                                    if (diffMs > 0) {
                                                                                        const days = Math.floor(diffMs / (1000 * 60 * 60 * 24));
                                                                                        const hours = Math.floor((diffMs % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
                                                                                        leaveDuration = days > 0 ? `${days}d ${hours > 0 ? `${hours}h` : ''}` : `${hours} hrs`;
                                                                                    }
                                                                                } else if (isCurrentlyOut && fromRawDate) {
                                                                                    const diffMs = Date.now() - new Date(fromRawDate).getTime();
                                                                                    const days = Math.floor(diffMs / (1000 * 60 * 60 * 24));
                                                                                    leaveDuration = days > 0 ? `${days}d (Out)` : `Active Out`;
                                                                                }

                                                                                const itemConsentVideo = item.parentConsentUrl || item.consentVideoUrl || item.videoUrl || item.parentVideoUrl;

                                                                                return (
                                                                                    <div
                                                                                        key={item.id || idx}
                                                                                        className={`rounded-xl p-3 sm:p-3.5 border transition-all shadow-2xs ${
                                                                                            isCurrentlyOut
                                                                                                ? 'bg-amber-50/50 border-amber-200/80'
                                                                                                : 'bg-white border-slate-200/80 hover:border-slate-300'
                                                                                        }`}
                                                                                    >
                                                                                        <div className="flex items-center gap-1 sm:gap-1.5 mb-2 overflow-x-auto no-scrollbar flex-nowrap py-0.5">
                                                                                            <span className={`font-black tracking-wider px-1.5 sm:px-2 py-0.5 rounded-md bg-blue-50 text-blue-700 border border-blue-200/60 whitespace-nowrap shrink-0 ${isParentView ? "text-[7.5px]" : "text-[8px] sm:text-[9px]"}`}>
                                                                                                {isGatePassOuting ? '🚪 Gate Leave Log' : '📝 Official Leave Pass'}
                                                                                            </span>
                                                                                            <span className={`font-bold text-slate-700 bg-slate-100 px-1.5 sm:px-2 py-0.5 rounded-md border border-slate-200 flex items-center gap-0.5 sm:gap-1 whitespace-nowrap shrink-0 ${isParentView ? "text-[8px]" : "text-[8.5px] sm:text-[9.5px]"}`}>
                                                                                                📅 {formattedOutDate}
                                                                                            </span>

                                                                                            {itemConsentVideo && (
                                                                                                <button
                                                                                                    onMouseEnter={() => prefetchVideo(itemConsentVideo)}
                                                                                                    onClick={(e) => {
                                                                                                        e.preventDefault();
                                                                                                        setActiveConsentVideoUrl(
                                                                                                            resolveConsentVideoSrc(
                                                                                                                itemConsentVideo,
                                                                                                                prefetchedVideoUrls
                                                                                                            )
                                                                                                        );
                                                                                                    }}
                                                                                                    className="text-[8px] sm:text-[9px] font-black text-indigo-600 bg-indigo-50 border border-indigo-200 px-1.5 sm:px-2 py-0.5 rounded-md hover:bg-indigo-100 transition-all flex items-center gap-0.5 sm:gap-1 cursor-pointer whitespace-nowrap shrink-0"
                                                                                                    title="Play Parent Consent Video"
                                                                                                >
                                                                                                    🎥 Parent Video
                                                                                                </button>
                                                                                            )}

                                                                                            <div className="shrink-0 whitespace-nowrap ml-auto sm:ml-0">
                                                                                                {isCurrentlyOut ? (
                                                                                                    <div className={`px-1.5 sm:px-2 py-0.5 rounded-md ${isParentView ? "text-[7.5px]" : "text-[8px] sm:text-[9px]"} font-black bg-amber-100 text-amber-800 border border-amber-300 flex items-center gap-1 animate-pulse`}>
                                                                                                        <span className="w-1.5 h-1.5 rounded-full bg-amber-600"></span>
                                                                                                        Currently At Home
                                                                                                    </div>
                                                                                                ) : isAllowed ? (
                                                                                                    <div className={`px-1.5 sm:px-2 py-0.5 rounded-md ${isParentView ? "text-[7.5px]" : "text-[8px] sm:text-[9px]"} font-black bg-green-100 text-green-700 border border-green-200`}>
                                                                                                        Approved
                                                                                                    </div>
                                                                                                ) : isRejected ? (
                                                                                                    <div className={`px-1.5 sm:px-2 py-0.5 rounded-md ${isParentView ? "text-[7.5px]" : "text-[8px] sm:text-[9px]"} font-black bg-red-100 text-red-700 border border-red-200`}>
                                                                                                        Rejected
                                                                                                    </div>
                                                                                                ) : isCancelled ? (
                                                                                                    <div className={`px-1.5 sm:px-2 py-0.5 rounded-md ${isParentView ? "text-[7.5px]" : "text-[8px] sm:text-[9px]"} font-black bg-slate-100 text-slate-600 border border-slate-300`}>
                                                                                                        Cancelled
                                                                                                    </div>
                                                                                                ) : isExpired ? (
                                                                                                    <div className={`px-1.5 sm:px-2 py-0.5 rounded-md ${isParentView ? "text-[7.5px]" : "text-[8px] sm:text-[9px]"} font-black bg-rose-50 text-rose-700 border border-rose-200`}>
                                                                                                        Expired
                                                                                                    </div>
                                                                                                ) : isPending ? (
                                                                                                    <div className={`px-1.5 sm:px-2 py-0.5 rounded-md ${isParentView ? "text-[7.5px]" : "text-[8px] sm:text-[9px]"} font-black bg-yellow-100 text-yellow-800 border border-yellow-200`}>
                                                                                                        Pending
                                                                                                    </div>
                                                                                                ) : (
                                                                                                    <div className={`px-1.5 sm:px-2 py-0.5 rounded-md ${isParentView ? "text-[7.5px]" : "text-[8px] sm:text-[9px]"} font-black bg-slate-100 text-slate-700 border border-slate-200`}>
                                                                                                        Completed
                                                                                                    </div>
                                                                                                )}
                                                                                            </div>
                                                                                        </div>

                                                                                        <div className={`grid grid-cols-3 gap-2 bg-slate-50/80 p-2 sm:p-2.5 rounded-lg border border-slate-100 mb-2 items-center ${isParentView ? "text-[10px]" : "text-[11px]"}`}>
                                                                                            <div className="text-left">
                                                                                                <p className="text-[9px] font-bold text-slate-400 leading-tight">
                                                                                                    {item.hasGateMovement ? (
                                                                                                        <>
                                                                                                            Gate Out <span className="font-extrabold text-indigo-700">({formatGateDisplayName(item.gateName)})</span>
                                                                                                        </>
                                                                                                    ) : (
                                                                                                        "Leave From"
                                                                                                    )}
                                                                                                </p>
                                                                                                <p className="font-extrabold text-slate-800 mt-0.5 leading-tight text-[11px] sm:text-xs">
                                                                                                    {formattedOutDate}
                                                                                                </p>
                                                                                                {formattedOutTime && (
                                                                                                    <p className={`font-semibold text-blue-700 ${isParentView ? "text-[9px]" : "text-[10px]"}`}>
                                                                                                        {formattedOutTime}
                                                                                                    </p>
                                                                                                )}
                                                                                            </div>

                                                                                            <div className="text-center flex flex-col items-center justify-center">
                                                                                                <p className="text-[9px] font-bold text-slate-400 leading-tight">
                                                                                                    {item.hasGateMovement ? (
                                                                                                        <>
                                                                                                            Gate In {(item.checkInTime || item.checkInIstTime || !isCurrentlyOut) && (
                                                                                                                <span className="font-extrabold text-emerald-700">({formatGateDisplayName(item.inGateName || item.gateName)})</span>
                                                                                                            )}
                                                                                                        </>
                                                                                                    ) : (
                                                                                                        "Return (In)"
                                                                                                    )}
                                                                                                </p>
                                                                                                <p className={`font-extrabold mt-0.5 leading-tight text-[11px] sm:text-xs ${isCurrentlyOut ? 'text-amber-700 italic' : 'text-slate-800'}`}>
                                                                                                    {formattedInDate}
                                                                                                </p>
                                                                                            </div>

                                                                                            <div className="text-right flex flex-col items-end justify-center">
                                                                                                <p className="text-[9px] font-bold text-slate-400 leading-tight">Duration</p>
                                                                                                <p className={`font-black text-indigo-700 bg-indigo-50/80 px-2 py-0.5 rounded border border-indigo-100 inline-block mt-0.5 ${isParentView ? "text-[9px]" : "text-[10px]"} sm:text-[11px]`}>
                                                                                                    {leaveDuration}
                                                                                                </p>
                                                                                            </div>
                                                                                        </div>

                                                                                        <div className={`${isParentView ? "text-[10px]" : "text-[11px]"} text-slate-700 bg-slate-50/50 p-2 rounded-lg border border-slate-100/80`}>
                                                                                            <span className="font-bold text-slate-900">Reason: </span>
                                                                                            <span>{item.reason || "Home Leave"}</span>
                                                                                            {item.destination && (
                                                                                                <span className={`block mt-0.5 ${isParentView ? "text-[9px]" : "text-[10px]"} text-slate-500 font-medium`}>
                                                                                                    📍 Destination: {item.destination}
                                                                                                </span>
                                                                                            )}
                                                                                        </div>

                                                                                        <div className="mt-1.5 pt-1.5 border-t border-slate-100 flex flex-wrap items-center gap-1.5 text-[9.5px] sm:text-[10px] text-slate-600 font-bold">
                                                                                            {/* 1. Parent Consent Badge */}
                                                                                            {itemConsentVideo ? (
                                                                                                <button
                                                                                                    type="button"
                                                                                                    onMouseEnter={() => prefetchVideo(itemConsentVideo)}
                                                                                                    onClick={(e) => {
                                                                                                        e.preventDefault();
                                                                                                        setActiveConsentVideoUrl(
                                                                                                            resolveConsentVideoSrc(
                                                                                                                itemConsentVideo,
                                                                                                                prefetchedVideoUrls
                                                                                                            )
                                                                                                        );
                                                                                                    }}
                                                                                                    className="px-2 py-0.5 rounded-md bg-green-50 text-green-700 border border-green-200 hover:bg-green-100 transition-all inline-flex items-center gap-1 cursor-pointer text-[9.5px] sm:text-[10px] font-bold"
                                                                                                    title="Click to play Parent Consent Video"
                                                                                                >
                                                                                                    Parent: <strong className="text-green-700 font-extrabold">Agree</strong>
                                                                                                    <span className="text-green-600 text-[10.5px]">🎥</span>
                                                                                                </button>
                                                                                            ) : (
                                                                                                <span className="px-2 py-0.5 rounded-md bg-slate-100 border border-slate-200/70 inline-flex items-center gap-1 text-[9.5px] sm:text-[10px] font-bold text-slate-600">
                                                                                                    Parent: <strong className={`font-extrabold ${item.parentStatus === 'allowed' ? 'text-green-600' : item.parentStatus === 'rejected' ? 'text-red-600' : 'text-amber-600'}`}>
                                                                                                        {(item.parentStatus === 'allowed' ? 'Agree' : item.parentStatus === 'rejected' ? 'Rejected' : 'Pending')}
                                                                                                    </strong>
                                                                                                    <span className="text-red-500 text-[10.5px]" title="Parent consent video not uploaded">
                                                                                                        🎥
                                                                                                    </span>
                                                                                                </span>
                                                                                            )}

                                                                                            {/* 2. Warden Badge */}
                                                                                            <span className="px-2 py-0.5 rounded-md bg-slate-100 border border-slate-200/70 inline-flex items-center gap-1 text-[9.5px] sm:text-[10px] font-bold text-slate-600">
                                                                                                Warden: <strong className={`font-extrabold ${(item.wardenStatus === 'allowed' || item.wardenStatus === 'approved') ? 'text-green-600' : item.wardenStatus === 'rejected' ? 'text-red-600' : 'text-amber-600'}`}>
                                                                                                    {(item.wardenStatus === 'allowed' || item.wardenStatus === 'approved' ? 'Approved' : item.wardenStatus === 'rejected' ? 'Rejected' : 'Pending')}
                                                                                                </strong>
                                                                                            </span>

                                                                                            {/* 3. Dean Badge */}
                                                                                            <span className="px-2 py-0.5 rounded-md bg-slate-100 border border-slate-200/70 inline-flex items-center gap-1 text-[9.5px] sm:text-[10px] font-bold text-slate-600">
                                                                                                Dean: <strong className={`font-extrabold ${(item.deanStatus === 'allowed' || item.deanStatus === 'approved') ? 'text-green-600' : item.deanStatus === 'rejected' ? 'text-red-600' : 'text-amber-600'}`}>
                                                                                                    {(item.deanStatus === 'allowed' || item.deanStatus === 'approved' ? 'Allowed' : item.deanStatus === 'rejected' ? 'Rejected' : 'Pending')}
                                                                                                </strong>
                                                                                            </span>
                                                                                        </div>
                                                                                    </div>
                                                                                );
                                                                            })
                                                                        )}
                                                                    </div>
                                                                )}

                                                                {/* TAB 3: GATE-PASS HISTORY */}
                                                                {studentHistoryTab === "gate_pass" && (
                                                                    <div className="space-y-3">
                                                                        {visibleStudentGatePasses.length === 0 ? (
                                                                            <div className="p-6 text-center bg-slate-50/70 border border-dashed border-slate-200 rounded-2xl">
                                                                                <span className="text-2xl block mb-1.5">🎫</span>
                                                                                <p className="text-xs font-bold text-slate-700">{selectedStudentHistoryDate ? "No Gate-Pass logs for this date" : "No Gate-Pass history found"}</p>
                                                                                <p className="text-[11px] text-slate-400 mt-0.5">{selectedStudentHistoryDate ? "Select another date or show all dates." : "You have not recorded any campus outings or gate passes yet."}</p>
                                                                            </div>
                                                                        ) : (
                                                                            visibleStudentGatePasses.map((pass, idx) => {
                                                                                const isCurrentlyOut = pass.status === 'out';
                                                                                
                                                                                const rawOutDate = pass.checkOutTime || pass.fromDateTime || pass.createdAt;
                                                                                const rawInDate = pass.checkInTime || pass.toDateTime;

                                                                                const formattedDate = pass.checkOutIstDate || (rawOutDate ? formatDateDDMMYYYY(rawOutDate) : "N/A");
                                                                                const formattedOutTime = pass.checkOutIstTime || (rawOutDate ? new Date(rawOutDate).toLocaleTimeString("en-IN", { timeZone: "Asia/Kolkata", hour: "2-digit", minute: "2-digit", hour12: true }) : "N/A");
                                                                                const formattedInTime = isCurrentlyOut ? "Not Returned" : (pass.checkInIstTime || (rawInDate ? new Date(rawInDate).toLocaleTimeString("en-IN", { timeZone: "Asia/Kolkata", hour: "2-digit", minute: "2-digit", hour12: true }) : "Completed"));

                                                                                let durationDisplay = "—";
                                                                                if (pass.durationMinutes && pass.durationMinutes > 0) {
                                                                                    const hrs = Math.floor(pass.durationMinutes / 60);
                                                                                    const mins = pass.durationMinutes % 60;
                                                                                    durationDisplay = hrs > 0 ? `${hrs}h ${mins > 0 ? `${mins}m` : ''}` : `${mins} mins`;
                                                                                } else if (rawOutDate) {
                                                                                    const outMs = new Date(rawOutDate).getTime();
                                                                                    const inMs = rawInDate ? new Date(rawInDate).getTime() : (isCurrentlyOut ? Date.now() : 0);
                                                                                    if (inMs > outMs) {
                                                                                        const totalMins = Math.floor((inMs - outMs) / (1000 * 60));
                                                                                        const hrs = Math.floor(totalMins / 60);
                                                                                        const mins = totalMins % 60;
                                                                                        durationDisplay = hrs > 0 ? `${hrs}h ${mins > 0 ? `${mins}m` : ''}` : `${totalMins} mins`;
                                                                                    }
                                                                                }
                                                                                if (isCurrentlyOut && durationDisplay === "—") {
                                                                                    durationDisplay = "Active Now";
                                                                                }

                                                                                return (
                                                                                    <div
                                                                                        key={pass.id || idx}
                                                                                        className={`rounded-xl p-3 sm:p-3.5 border transition-all shadow-2xs ${
                                                                                            isCurrentlyOut
                                                                                                ? 'bg-rose-50/50 border-rose-200/90 shadow-rose-100/50'
                                                                                                : 'bg-white border-slate-200/80 hover:border-slate-300'
                                                                                        }`}
                                                                                    >
                                                                                        <div className="flex flex-wrap items-center justify-between gap-1.5 mb-2">
                                                                                            <div className="flex items-center flex-wrap gap-1.5">
                                                                                                <span className={`${isParentView ? "text-[8px]" : "text-[9px]"} font-bold tracking-wider px-2 py-0.5 rounded-md border ${
                                                                                                    isCurrentlyOut ? 'bg-rose-100/80 text-rose-800 border-rose-200' : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                                                                                }`}>
                                                                                                    🚪 {pass.gateName ? pass.gateName.replace(/_/g, ' ').replace(/\b\w/g, (c: string) => c.toUpperCase()) : 'Main Gate'}
                                                                                                </span>
                                                                                                <span className={`${isParentView ? "text-[9px]" : "text-[10px]"} font-bold text-slate-700 bg-slate-100 px-2 py-0.5 rounded-md border border-slate-200 flex items-center gap-1`}>
                                                                                                    📅 {formattedDate}
                                                                                                </span>
                                                                                            </div>

                                                                                            <div className="flex items-center gap-1.5 shrink-0">
                                                                                                {isCurrentlyOut ? (
                                                                                                    <div className={`px-2 py-0.5 rounded-md ${isParentView ? "text-[8px]" : "text-[9px]"} font-black bg-rose-100 text-rose-700 border border-rose-200 flex items-center gap-1 animate-pulse`}>
                                                                                                        <span className="w-1.5 h-1.5 rounded-full bg-rose-600"></span>
                                                                                                        Currently Out
                                                                                                    </div>
                                                                                                ) : (
                                                                                                    <div className={`px-2 py-0.5 rounded-md ${isParentView ? "text-[8px]" : "text-[9px]"} font-black bg-emerald-100 text-emerald-800 border border-emerald-200`}>
                                                                                                        ✓ Returned (In)
                                                                                                    </div>
                                                                                                )}
                                                                                            </div>
                                                                                        </div>

                                                                                        <div className={`grid grid-cols-3 gap-1.5 sm:gap-2 bg-slate-50/80 p-2 sm:p-2.5 rounded-lg border border-slate-100 mb-2 ${isParentView ? "text-[10px]" : "text-[11px]"}`}>
                                                                                            <div>
                                                                                                <p className={`font-bold text-slate-400 ${isParentView ? "text-[8px]" : "text-[9px]"} leading-tight`}>
                                                                                                    Check Out <span className="font-extrabold text-indigo-700">({formatGateDisplayName(pass.gateName)})</span>
                                                                                                </p>
                                                                                                <p className={`font-extrabold text-slate-800 mt-0.5 ${isParentView ? "text-[11px]" : "text-xs"} sm:text-[13px] leading-tight`}>
                                                                                                    {formattedOutTime}
                                                                                                </p>
                                                                                                <p className={`text-slate-400 font-medium ${isParentView ? "text-[8px]" : "text-[9px]"}`}>
                                                                                                    {formattedDate}
                                                                                                </p>
                                                                                            </div>

                                                                                            <div>
                                                                                                <p className={`font-bold text-slate-400 ${isParentView ? "text-[8px]" : "text-[9px]"} leading-tight`}>
                                                                                                    Check In {!isCurrentlyOut && (
                                                                                                        <span className="font-extrabold text-emerald-700">({formatGateDisplayName(pass.inGateName || pass.gateName)})</span>
                                                                                                    )}
                                                                                                </p>
                                                                                                <p className={`font-extrabold mt-0.5 ${isParentView ? "text-[11px]" : "text-xs"} sm:text-[13px] leading-tight ${isCurrentlyOut ? 'text-rose-600 italic font-bold' : 'text-slate-800'}`}>
                                                                                                    {formattedInTime}
                                                                                                </p>
                                                                                                <p className={`text-slate-400 font-medium ${isParentView ? "text-[8px]" : "text-[9px]"}`}>
                                                                                                    {isCurrentlyOut ? "Pending Return" : formattedDate}
                                                                                                </p>
                                                                                            </div>

                                                                                            <div>
                                                                                                <p className={`font-bold text-slate-400 ${isParentView ? "text-[8px]" : "text-[9px]"}`}>Duration</p>
                                                                                                <p className={`font-black text-indigo-700 bg-indigo-50/80 px-1.5 py-0.5 rounded border border-indigo-100 inline-block mt-0.5 ${isParentView ? "text-[9px]" : "text-[10px]"} sm:text-xs`}>
                                                                                                    ⏱️ {durationDisplay}
                                                                                                </p>
                                                                                            </div>
                                                                                        </div>

                                                                                        <p className={`${isParentView ? "text-[10px]" : "text-[11px]"} text-slate-600 font-medium`}>
                                                                                            <span className="font-bold text-slate-800">Purpose: </span>{pass.reason || "Campus Outing"}
                                                                                        </p>
                                                                                    </div>
                                                                                );
                                                                            })
                                                                        )}
                                                                    </div>
                                                                )}
                                                                {isParentView && studentHistoryTab === "attendance" && (
                                                                    <div className="space-y-3">
                                                                        {visibleStudentAttendanceHistory.length > 0 ? (
                                                                            visibleStudentAttendanceHistory.map((record, index) => {
                                                                                const isPresent = String(record.status || "present").toLowerCase() === "present";
                                                                                const recordDate = record.date ? formatDateDDMMYYYY(record.date) : "N/A";
                                                                                return (
                                                                                    <div key={record.id || `${recordDate}-${index}`} className="rounded-xl border border-slate-200 bg-white p-3 shadow-2xs">
                                                                                        <div className="flex items-center justify-between gap-2">
                                                                                            <span className={`flex items-center gap-1.5 sm:text-xs font-black uppercase tracking-wide text-slate-700 ${isParentView ? "text-[9px]" : "text-[10px]"}`}>
                                                                                                <span>🌙</span> Night Attendance
                                                                                            </span>
                                                                                            <span className={`rounded-md border px-2 py-0.5 ${isParentView ? "text-[8px]" : "text-[9px]"} font-black uppercase ${isPresent ? "border-emerald-200 bg-emerald-50 text-emerald-700" : "border-rose-200 bg-rose-50 text-rose-700"}`}>
                                                                                                {isPresent ? "Present" : record.status}
                                                                                            </span>
                                                                                        </div>
                                                                                        <div className={`mt-2 grid grid-cols-2 gap-2 rounded-lg border border-slate-100 bg-slate-50 p-2 sm:text-xs ${isParentView ? "text-[9px]" : "text-[10px]"}`}>
                                                                                            <div>
                                                                                                <p className={`sm:text-[9px] font-bold uppercase text-slate-400 ${isParentView ? "text-[7px]" : "text-[8px]"}`}>Date</p>
                                                                                                <p className="font-extrabold text-slate-800">{recordDate}</p>
                                                                                            </div>
                                                                                            <div>
                                                                                                <p className={`sm:text-[9px] font-bold uppercase text-slate-400 ${isParentView ? "text-[7px]" : "text-[8px]"}`}>Marked At</p>
                                                                                                <p className="font-extrabold text-slate-800">{record.time || "N/A"}</p>
                                                                                            </div>
                                                                                        </div>
                                                                                    </div>
                                                                                );
                                                                            })
                                                                        ) : (
                                                                            <div className="rounded-xl border border-dashed border-slate-200 bg-white p-4 text-center">
                                                                                <span className="mb-1 block text-xl">🌙</span>
                                                                                <p className={`${isParentView ? "text-[11px]" : "text-xs"} font-bold text-slate-700`}>
                                                                                    {selectedStudentHistoryDate ? `No attendance record for ${formatDateDDMMYYYY(selectedStudentHistoryDate)}` : "No attendance records found"}
                                                                                </p>
                                                                                <p className={`mt-0.5 ${isParentView ? "text-[9px]" : "text-[10px]"} text-slate-400`}>
                                                                                    {selectedStudentHistoryDate ? "No night attendance entry was recorded on this date." : "Night attendance history is not available yet."}
                                                                                </p>
                                                                            </div>
                                                                        )}
                                                                    </div>
                                                                )}
                                                            </>
                                                        )}
                                                    </div>
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                </div>
  );
}
