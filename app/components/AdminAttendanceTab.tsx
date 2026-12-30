"use client";

import React from "react";
import AttendanceCameraScanner from "./AttendanceCameraScanner";
import { preloadAttendanceScannerBackground, unlockSpeechAudio } from "@/lib/attendanceCameraPad";

interface AdminAttendanceTabProps {
  currentTab: string;
  attendanceViewMode: "daily" | "history" | "camera";
  setAttendanceViewMode: React.Dispatch<React.SetStateAction<"daily" | "history" | "camera">>;
  onCameraAttendanceRecorded?: (record: any, isNewToday: boolean) => void;
  attendanceSummary: Record<string, number>;
  dashboardStats: any;
  hostelStats: Record<string, any>;
  authorizedHostels: any[];
  hostels: any[];
  isWarden: boolean;
  attendanceHostelFilter: string;
  setAttendanceHostelFilter: React.Dispatch<React.SetStateAction<string>>;
  selectedDate: string;
  setSelectedDate: React.Dispatch<React.SetStateAction<string>>;
  selectedEndDate: string;
  setSelectedEndDate: React.Dispatch<React.SetStateAction<string>>;
  attendanceTimeSettings: any;
  attendanceLogsLoading: boolean;
  filteredAttendanceLogs: any[];
  exportAttendanceToExcel: () => void;
  handleNotifyAnomalies: () => Promise<void> | void;
  isNotifyingAnomalies: boolean;
  anomalyAlerts: any[];
  showAllPresent: boolean;
  setShowAllPresent: React.Dispatch<React.SetStateAction<boolean>>;
  showAllEntryLogs: boolean;
  setShowAllEntryLogs: React.Dispatch<React.SetStateAction<boolean>>;
  showAllAbsentees: boolean;
  setShowAllAbsentees: React.Dispatch<React.SetStateAction<boolean>>;
  handleNotifyAbsentees: () => Promise<void> | void;
  isNotifyingAbsentees: boolean;
  displayedAbsentees: any[];
  studentsPresentRef: React.RefObject<HTMLDivElement | null>;
  entryLogsRef: React.RefObject<HTMLDivElement | null>;
  absenteesRef: React.RefObject<HTMLDivElement | null>;
  selectionButtonsRef: React.RefObject<HTMLDivElement | null>;
  hostelLocations: any[];
  calculateDistance: (lat1: number, lon1: number, lat2: number, lon2: number) => number;
  setReviewingLog: React.Dispatch<React.SetStateAction<any>>;
  formatDateDDMMYYYY: (d: any) => string;
  formatWardenDisplayName: (markedBy?: string, hostelName?: string, studentObj?: any) => string;
  getHostelCategory: (name: string) => string | null;
  getInitials: (name: string) => string;
  normalizeFloorName: (f: string) => string;
  handleManualToggle: (studentId: string, currentStatus: "in" | "out", requestType?: string, customReason?: string) => Promise<void> | void;
  handleUnmarkAttendance: (attendanceId: string, studentId: string) => void;
  handleCleanup: (type: "attendance" | "notifications") => Promise<void> | void;
  students: any[];
  loading: boolean;
  presentStudentIds: string[];
  presentStudentsForSelectedHostel: any[];
  filteredPresentCount: number;
  isAttendanceWindowActive: boolean;
  attendanceHistoryStudentId: string;
  setAttendanceHistoryStudentId: React.Dispatch<React.SetStateAction<string>>;
  attendanceHistoryStartDate: string;
  setAttendanceHistoryStartDate: React.Dispatch<React.SetStateAction<string>>;
  attendanceHistoryEndDate: string;
  setAttendanceHistoryEndDate: React.Dispatch<React.SetStateAction<string>>;
  attendanceHistorySearchQuery: string;
  setAttendanceHistorySearchQuery: React.Dispatch<React.SetStateAction<string>>;
  attendanceHistoryLogs: any[];
  setAttendanceHistoryLogs: React.Dispatch<React.SetStateAction<any[]>>;
  attendanceHistoryLoading: boolean;
  fetchStudentHistory: (studentId?: string) => Promise<void> | void;
  selectedAttendanceHostel: string | null;
  setSelectedAttendanceHostel: React.Dispatch<React.SetStateAction<string | null>>;
  filter: any;
  userType?: string | null;
}

export default function AdminAttendanceTab({
  currentTab,
  attendanceViewMode,
  setAttendanceViewMode,
  attendanceSummary,
  dashboardStats,
  hostelStats,
  authorizedHostels,
  hostels,
  isWarden,
  attendanceHostelFilter,
  setAttendanceHostelFilter,
  selectedDate,
  setSelectedDate,
  selectedEndDate,
  setSelectedEndDate,
  attendanceTimeSettings,
  attendanceLogsLoading,
  filteredAttendanceLogs,
  exportAttendanceToExcel,
  handleNotifyAnomalies,
  isNotifyingAnomalies,
  anomalyAlerts,
  showAllPresent,
  setShowAllPresent,
  showAllEntryLogs,
  setShowAllEntryLogs,
  showAllAbsentees,
  setShowAllAbsentees,
  handleNotifyAbsentees,
  isNotifyingAbsentees,
  displayedAbsentees,
  studentsPresentRef,
  entryLogsRef,
  absenteesRef,
  selectionButtonsRef,
  hostelLocations,
  calculateDistance,
  setReviewingLog,
  formatDateDDMMYYYY,
  formatWardenDisplayName,
  getHostelCategory,
  getInitials,
  normalizeFloorName,
  handleManualToggle,
  handleUnmarkAttendance,
  handleCleanup,
  students,
  loading,
  presentStudentIds,
  presentStudentsForSelectedHostel,
  filteredPresentCount,
  isAttendanceWindowActive,
  attendanceHistoryStudentId,
  setAttendanceHistoryStudentId,
  attendanceHistoryStartDate,
  setAttendanceHistoryStartDate,
  attendanceHistoryEndDate,
  setAttendanceHistoryEndDate,
  attendanceHistorySearchQuery,
  setAttendanceHistorySearchQuery,
  attendanceHistoryLogs,
  setAttendanceHistoryLogs,
  attendanceHistoryLoading,
  fetchStudentHistory,
  selectedAttendanceHostel,
  setSelectedAttendanceHostel,
  filter,
  userType,
  onCameraAttendanceRecorded,
}: AdminAttendanceTabProps) {
  const preloadedScannerRef = React.useRef(false);
  const immediatePreloadedRef = React.useRef(false);

  // Desktop-only: warm face models + WASM + ArcFace in background when Attendance tab opens.
  // Mobile: defer until Camera mode is explicitly clicked so scrolling & RAM stay smooth.
  React.useEffect(() => {
    if (currentTab !== "attendance") return;
    if (attendanceViewMode === "camera") {
      if (!immediatePreloadedRef.current) {
        immediatePreloadedRef.current = true;
        preloadedScannerRef.current = true;
        preloadAttendanceScannerBackground({ immediate: true });
      }
      return;
    }
    if (preloadedScannerRef.current) return;
    const isDesktop =
      typeof navigator !== "undefined" &&
      !/Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent);
    if (isDesktop) {
      preloadedScannerRef.current = true;
      preloadAttendanceScannerBackground();
    }
  }, [currentTab, attendanceViewMode]);

  const renderViewModeToggle = () => (
    <div className="bg-gray-100 p-0.5 sm:p-1 rounded-lg sm:rounded-xl inline-flex flex-wrap items-center gap-0.5 shrink-0">
      <button
        type="button"
        onClick={() => setAttendanceViewMode("daily")}
        className={`px-2 sm:px-3.5 py-1 sm:py-1.5 rounded-md sm:rounded-lg text-[9px] sm:text-xs font-bold tracking-tight transition-all whitespace-nowrap cursor-pointer ${
          attendanceViewMode === "daily" ? "bg-white text-blue-600 shadow-sm" : "text-gray-500 hover:text-gray-900"
        }`}
      >
        Daily monitor
      </button>
      <button
        type="button"
        onClick={() => setAttendanceViewMode("history")}
        className={`px-2 sm:px-3.5 py-1 sm:py-1.5 rounded-md sm:rounded-lg text-[9px] sm:text-xs font-bold tracking-tight transition-all whitespace-nowrap cursor-pointer ${
          attendanceViewMode === "history" ? "bg-white text-blue-600 shadow-sm" : "text-gray-500 hover:text-gray-900"
        }`}
      >
        Student history
      </button>
      <button
        type="button"
        onClick={() => {
          unlockSpeechAudio();
          setAttendanceViewMode("camera");
        }}
        className={`px-2 sm:px-3.5 py-1 sm:py-1.5 rounded-md sm:rounded-lg text-[9px] sm:text-xs font-bold tracking-tight transition-all whitespace-nowrap cursor-pointer inline-flex items-center gap-1 ${
          attendanceViewMode === "camera" ? "bg-white text-blue-600 shadow-sm" : "text-gray-500 hover:text-gray-900"
        }`}
      >
        <span>Camera</span>
      </button>
    </div>
  );

  return (
              <div className={currentTab === 'attendance' ? 'block space-y-6' : 'hidden'}>

                  {attendanceViewMode !== "history" ? (

                    <>

                      <div className="flex flex-wrap items-center justify-between gap-3 w-full">

                        <div className="w-full sm:w-auto">

                          <div className="flex flex-wrap items-center justify-between sm:justify-start gap-1.5 sm:gap-3 w-full">

                            <h2 className="text-xs sm:text-sm md:text-sm font-bold text-foreground leading-snug tracking-tight truncate sm:whitespace-normal">Attendance Monitoring</h2>

                            {renderViewModeToggle()}

                          </div>

                          <p className="text-[10px] sm:text-sm text-secondary mt-0.5">

                            {selectedDate === selectedEndDate

                              ? `Student entries and absentees for ${selectedDate === new Date(new Date().getTime() + (5.5 * 60 * 60 * 1000)).toISOString().split('T')[0] ? 'today' : formatDateDDMMYYYY(selectedDate)}`

                              : `Date range report: ${formatDateDDMMYYYY(selectedDate)} to ${formatDateDDMMYYYY(selectedEndDate)}`}

                          </p>

                        </div>

                        {attendanceViewMode === "daily" && (
                        <div className="flex flex-nowrap sm:flex-wrap items-center justify-between sm:justify-end gap-0 sm:gap-2 w-full sm:w-auto min-w-0 bg-blue-50 border border-blue-100 rounded-lg shadow-sm px-1 h-[26px] sm:h-auto sm:bg-transparent sm:border-0 sm:rounded-none sm:shadow-none sm:p-0">

                          <div className="flex items-center justify-center gap-0.5 sm:gap-1.5 bg-transparent sm:bg-white px-0.5 sm:p-1.5 h-full sm:h-auto rounded-none sm:rounded-xl sm:border sm:border-gray-200 sm:shadow-sm shrink-0">

                            <label className="relative flex items-center gap-0.5 sm:gap-1.5 px-0 sm:px-2 h-full sm:h-8 sm:rounded-lg sm:bg-slate-50 sm:hover:bg-blue-50 sm:border sm:border-gray-200/80 cursor-pointer transition-colors whitespace-nowrap">
                              <svg className="w-2.5 h-2.5 sm:w-3.5 sm:h-3.5 text-blue-600 shrink-0 pointer-events-none" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                              </svg>
                              <span className="text-[9px] sm:text-xs font-bold text-gray-800 leading-none tabular-nums pointer-events-none">
                                {formatDateDDMMYYYY(selectedDate)}
                              </span>
                              <input
                                type="date"
                                value={selectedDate}
                                style={{ colorScheme: "light" }}
                                onClick={(e) => {
                                  try {
                                    (e.currentTarget as HTMLInputElement & { showPicker?: () => void }).showPicker?.();
                                  } catch {}
                                }}
                                onChange={(e) => {
                                  const val = e.target.value;
                                  setSelectedDate(val);
                                  if (selectedEndDate < val) setSelectedEndDate(val);
                                }}
                                max={new Date(new Date().getTime() + (5.5 * 60 * 60 * 1000)).toISOString().split('T')[0]}
                                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                                title="Start Date"
                              />
                            </label>

                            <span className="sm:hidden h-3.5 w-px bg-blue-200 mx-1 shrink-0" aria-hidden="true" />
                            <span className="hidden sm:inline text-xs font-bold text-gray-500 px-0.5 leading-none shrink-0">to</span>

                            <label className="relative flex items-center gap-0.5 sm:gap-1.5 px-0 sm:px-2 h-full sm:h-8 sm:rounded-lg sm:bg-slate-50 sm:hover:bg-blue-50 sm:border sm:border-gray-200/80 cursor-pointer transition-colors whitespace-nowrap">
                              <svg className="w-2.5 h-2.5 sm:w-3.5 sm:h-3.5 text-blue-600 shrink-0 pointer-events-none" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                              </svg>
                              <span className="text-[9px] sm:text-xs font-bold text-gray-800 leading-none tabular-nums pointer-events-none">
                                {formatDateDDMMYYYY(selectedEndDate)}
                              </span>
                              <input
                                type="date"
                                value={selectedEndDate}
                                style={{ colorScheme: "light" }}
                                min={selectedDate}
                                max={new Date(new Date().getTime() + (5.5 * 60 * 60 * 1000)).toISOString().split('T')[0]}
                                onClick={(e) => {
                                  try {
                                    (e.currentTarget as HTMLInputElement & { showPicker?: () => void }).showPicker?.();
                                  } catch {}
                                }}
                                onChange={(e) => setSelectedEndDate(e.target.value)}
                                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                                title="End Date"
                              />
                            </label>

                          </div>

                          <div className="flex items-center justify-end sm:justify-center gap-0 sm:gap-2 flex-nowrap h-full sm:h-auto min-w-0 ml-1 sm:ml-0">

                            <span className="sm:hidden h-3.5 w-px bg-blue-200 mr-1 shrink-0" aria-hidden="true" />

                            <select

                              value={attendanceHostelFilter}

                              onChange={(e) => {

                                const val = e.target.value;

                                const normalized = val === 'all' ? 'all' : (getHostelCategory(val) || val);

                                setAttendanceHostelFilter(normalized);

                              }}

                              disabled={isWarden && authorizedHostels.length <= 1}

                              className={`bg-transparent sm:bg-blue-50 border-0 text-blue-900 px-0.5 sm:px-3 py-0 sm:py-2 rounded-none sm:rounded-xl font-bold text-[9px] sm:text-xs leading-none text-right sm:text-left focus:ring-0 focus:outline-none h-full sm:h-9 w-auto max-w-[78px] sm:max-w-none truncate ${isWarden && authorizedHostels.length <= 1 ? 'opacity-70 cursor-not-allowed' : ''}`}

                            >

                              {!isWarden && <option value="all">All Hostels</option>}

                              {Object.keys(hostelStats)

                                .filter(hName => {

                                  if (!isWarden) return true;

                                  if (authorizedHostels.length === 0) return true;

                                  const cat = (getHostelCategory(hName) || hName).toLowerCase();

                                  return authorizedHostels.some(ah => (getHostelCategory(ah) || ah).toLowerCase() === cat);

                                })

                                .map((hostelName) => {

                                  const normalizedName = getHostelCategory(hostelName) || hostelName;

                                  return (

                                    <option key={hostelName} value={normalizedName}>{normalizedName}</option>

                                  );

                                })}

                            </select>

                            <button

                              onClick={exportAttendanceToExcel}

                              className="px-1 sm:px-3 py-0 sm:py-2 text-[9px] sm:text-xs leading-none font-semibold text-blue-600 bg-transparent sm:bg-blue-50 rounded-none sm:rounded-lg hover:bg-blue-100 transition-colors flex items-center gap-0.5 sm:gap-1.5 h-full sm:h-9 whitespace-nowrap shrink-0"

                            >

                              <svg className="w-2.5 h-2.5 sm:w-3.5 sm:h-3.5 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a2 2 0 002 2h12a2 2 0 002-2v-1m-4-4l-4 4m0 0l-4-4m4 4V4" /></svg>

                              Export Excel

                            </button>

                            {(userType === "admin" || userType === "superadmin") && (

                              <button

                                onClick={() => handleCleanup("attendance")}

                                className="px-1 sm:px-3 py-0 sm:py-2 text-[9px] sm:text-xs leading-none font-semibold text-red-600 bg-transparent sm:bg-red-50 rounded-none sm:rounded-lg hover:bg-blue-100 sm:hover:bg-red-100 transition-colors h-full sm:h-9 whitespace-nowrap shrink-0"

                              >

                                Purge Logs

                              </button>

                            )}

                          </div>

                        </div>
                        )}

                      </div>

                      {attendanceViewMode === "camera" && (
                        <AttendanceCameraScanner
                          students={students}
                          presentStudentIds={presentStudentIds}
                          isWarden={isWarden}
                          authorizedHostels={authorizedHostels}
                          selectedHostelFilter={selectedAttendanceHostel || attendanceHostelFilter}
                          getHostelCategory={getHostelCategory}
                          userType={userType}
                          onCameraAttendanceRecorded={onCameraAttendanceRecorded || (() => {})}
                          onClose={() => setAttendanceViewMode("daily")}
                        />
                      )}

                      {attendanceViewMode === "daily" && (
                        <>

                      {/* ⚠️ CURFEW ANOMALY DETECTED PANEL */}

                      {isAttendanceWindowActive && anomalyAlerts.length > 0 && (() => {

                        return (

                          <div className="bg-gradient-to-r from-red-50 to-orange-50 border-2 border-red-100 rounded-2xl md:rounded-3xl p-3 md:p-6 space-y-2 md:space-y-4 shadow-sm animate-in slide-in-from-top duration-300">

                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 md:gap-3">

                              <div className="flex items-center gap-2 md:gap-3">

                                <div className="w-7 h-7 md:w-10 md:h-10 rounded-lg md:rounded-2xl bg-red-500 text-white flex items-center justify-center shrink-0 shadow-md md:shadow-lg shadow-red-200">

                                  <svg className="w-3.5 h-3.5 md:w-5 md:h-5 animate-pulse" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" /></svg>

                                </div>

                                <div>

                                  <h3 className="text-[10px] md:text-sm font-black text-red-950 uppercase tracking-wider leading-tight">

                                    ⚠️ Attendance Anomalies Detected

                                  </h3>

                                  <p className="text-[8px] md:text-[11px] text-red-700 font-medium leading-tight mt-0.5">

                                    {anomalyAlerts.length} student{anomalyAlerts.length > 1 ? 's' : ''} have been absent for 3+ consecutive days.

                                  </p>

                                </div>

                              </div>

                              {/* Desktop Alert Parents Button */}

                              <button

                                onClick={handleNotifyAnomalies}

                                disabled={isNotifyingAnomalies}

                                className="hidden sm:flex px-4 md:px-5 py-2 md:py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white font-black text-[10px] md:text-xs uppercase tracking-widest active:scale-95 transition-all shadow-md md:shadow-lg shadow-red-500/25 items-center justify-center gap-1.5 disabled:opacity-50"

                              >

                                {isNotifyingAnomalies ? (

                                  <>

                                    <div className="w-3 h-3 md:w-3.5 md:h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>

                                    <span>Notifying...</span>

                                  </>

                                ) : (

                                  <>

                                    <span>📢 Alert Parents</span>

                                  </>

                                )}

                              </button>

                            </div>



                            {/* Collapsible Details list with Mobile Alert Parents on right */}

                            <details className="group border-t border-red-200/50 pt-2 md:pt-3">

                              <summary className="list-none flex items-center justify-between gap-2 cursor-pointer select-none [&::-webkit-details-marker]:hidden">

                                <span className="text-[8.5px] md:text-[10px] font-black text-red-600 uppercase tracking-widest flex items-center gap-1 hover:text-red-800 transition-colors">

                                  <span className="transition-transform group-open:rotate-90 inline-block font-bold">▶</span>

                                  View Affected Students ({anomalyAlerts.length})

                                </span>

                                {/* Mobile Alert Parents Button (on the right of View Affected Students) */}

                                <div className="sm:hidden" onClick={(e) => e.stopPropagation()}>

                                  <button

                                    type="button"

                                    onClick={(e) => {

                                      e.stopPropagation();

                                      handleNotifyAnomalies();

                                    }}

                                    disabled={isNotifyingAnomalies}

                                    className="px-2.5 py-1 rounded-lg bg-red-600 hover:bg-red-700 text-white font-black text-[8px] uppercase tracking-wider active:scale-95 transition-all shadow-sm shadow-red-500/25 flex items-center justify-center gap-1 disabled:opacity-50 whitespace-nowrap"

                                  >

                                    {isNotifyingAnomalies ? (

                                      <>

                                        <div className="w-2.5 h-2.5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>

                                        <span>Notifying...</span>

                                      </>

                                    ) : (

                                      <>

                                        <span className="text-[9px]">📢</span>

                                        <span>Alert Parents</span>

                                      </>

                                    )}

                                  </button>

                                </div>

                              </summary>

                              <div className="mt-3 overflow-hidden rounded-2xl border border-red-150 bg-white/70 backdrop-blur divide-y divide-red-50 max-h-60 overflow-y-auto">

                                {anomalyAlerts.map((student: any) => (

                                  <div key={student.studentId} className="p-3 text-xs flex items-center justify-between gap-3 hover:bg-red-50/30 transition-colors">

                                    <div>

                                      <p className="font-extrabold text-red-950">{student.studentName}</p>

                                      <p className="text-[9px] text-gray-500 font-bold uppercase">

                                        Hostel: {student.hostelName || 'N/A'} • Room: {student.roomNumber || 'N/A'}

                                      </p>

                                    </div>

                                    <div className="text-right">

                                      <span className="inline-block px-2.5 py-0.5 rounded-full bg-red-100 text-red-700 text-[9px] font-black uppercase tracking-wider mb-1">

                                        {student.consecutiveAbsentDays} Days Absent

                                      </span>

                                      {student.parentPhone && (

                                        <p className="text-[9px] text-gray-500 font-bold">

                                          Parent: {student.parentPhone}

                                        </p>

                                      )}

                                    </div>

                                  </div>

                                ))}

                              </div>

                            </details>

                          </div>

                        );

                      })()}





                      <div className="grid grid-cols-3 gap-1.5 md:gap-4">

                        <div className="bg-filler py-1.5 px-1 md:p-2.5 rounded-lg border border-gray-100 shadow-sm text-center flex flex-col justify-center">

                          <p className="text-[8px] md:text-[9px] font-bold text-secondary uppercase tracking-tight md:tracking-wider leading-tight">Total Present</p>

                          <p className="text-xs sm:text-sm md:text-lg font-black text-blue-600 mt-0.5 md:mt-1 leading-tight">

                            {attendanceHostelFilter === 'all'

                              ? filteredPresentCount

                              : (() => {

                                // Find the count in summary using case-insensitive lookup

                                const normalizedKey = getHostelCategory(attendanceHostelFilter) || attendanceHostelFilter;

                                const entry = Object.entries(attendanceSummary).find(

                                  ([k]) => k.toLowerCase() === normalizedKey.toLowerCase()

                                );

                                return entry ? entry[1] : (attendanceSummary[attendanceHostelFilter] || 0);

                              })()}

                          </p>

                        </div>

                        <div className="bg-filler py-1.5 px-1 md:p-2.5 rounded-lg border border-gray-100 shadow-sm text-red-600 text-center flex flex-col justify-center">

                          <p className="text-[8px] md:text-[9px] font-bold uppercase tracking-tight md:tracking-wider leading-tight">Total Absentees</p>

                          <p className="text-xs sm:text-sm md:text-lg font-black mt-0.5 md:mt-1 leading-tight">

                            {(() => {

                              if (attendanceHostelFilter === 'all') {

                                return Math.max(0, dashboardStats.totalStudents - presentStudentIds.length);

                              }

                              const stats = Object.entries(hostelStats).find(([k]) => k.toLowerCase() === attendanceHostelFilter.toLowerCase())?.[1];

                              const present = (() => {

                                const normalizedKey = getHostelCategory(attendanceHostelFilter) || attendanceHostelFilter;

                                const entry = Object.entries(attendanceSummary).find(([k]) => k.toLowerCase() === normalizedKey.toLowerCase());

                                return entry ? entry[1] : (attendanceSummary[attendanceHostelFilter] || 0);

                              })();

                              return Math.max(0, (stats?.total || 0) - present);

                            })()}

                          </p>

                        </div>

                        <div className="bg-filler py-1.5 px-1 md:p-2.5 rounded-lg border border-gray-100 shadow-sm text-center flex flex-col justify-center">

                          <p className="text-[8px] md:text-[9px] font-bold text-secondary uppercase tracking-tight md:tracking-wider leading-tight">Present Ratio</p>

                          <p className="text-xs sm:text-sm md:text-lg font-black text-foreground mt-0.5 md:mt-1 leading-tight">

                            {(() => {

                              let total = 0;

                              if (attendanceHostelFilter === 'all') {

                                total = dashboardStats.totalStudents;

                              } else {

                                const stats = Object.entries(hostelStats).find(([k]) => k.toLowerCase() === attendanceHostelFilter.toLowerCase())?.[1];

                                total = stats?.total || 0;

                              }



                              const present = attendanceHostelFilter === 'all'

                                ? presentStudentIds.length

                                : (() => {

                                  const normalizedKey = getHostelCategory(attendanceHostelFilter) || attendanceHostelFilter;

                                  const entry = Object.entries(attendanceSummary).find(([k]) => k.toLowerCase() === normalizedKey.toLowerCase());

                                  return entry ? entry[1] : (attendanceSummary[attendanceHostelFilter] || 0);

                                })();



                              return total > 0 ? Math.round((present / total) * 100) : 0;

                            })()}%

                          </p>

                        </div>

                      </div>



                      {/* Hostel Breakdown */}

                      <div

                        ref={selectionButtonsRef}

                        className="grid grid-cols-3 md:grid-cols-4 gap-1.5 md:gap-3 cursor-pointer"

                        onClick={() => setSelectedAttendanceHostel(null)}

                      >

                        {Object.entries(attendanceSummary)

                          .filter(([hostel]) => {

                            // For wardens, only show their authorized hostels

                            if (isWarden && authorizedHostels.length > 0) {

                              return authorizedHostels.some(h => h === hostel || h.toLowerCase() === hostel.toLowerCase());

                            }

                            return true;

                          })

                            .map(([hostel, count]) => {

                              // ⚡ BANDWIDTH OPTIMIZATION: Use pre-calculated hostel stats

                              const hStatEntry = Object.entries(hostelStats).find(([k]) => k.toLowerCase() === hostel.toLowerCase());

                              const hStats = hStatEntry ? hStatEntry[1] : null;

                              

                              const totalInHostel = students.length > 0 

                                ? students.filter(s => {

                                    const studentHostel = (getHostelCategory(s.hostelName) || s.hostelName || "").toLowerCase().trim();

                                    const cardHostel = hostel.toLowerCase().trim();

                                    return studentHostel === cardHostel;

                                  }).length

                                : (hStats?.total || 0);

                              

                              const percentage = totalInHostel > 0 ? Math.round((count / totalInHostel) * 100) : 0;

                            const isSelected = selectedAttendanceHostel === hostel;



                            return (

                              <button

                                key={hostel}

                                onClick={(e) => {

                                  e.stopPropagation();

                                  setSelectedAttendanceHostel(isSelected ? null : hostel);

                                }}

                                className={`bg-white py-1.5 px-1 md:p-3 rounded-lg border shadow-sm transition-all text-center flex flex-col justify-center ${isSelected

                                  ? 'border-blue-500 ring-2 ring-blue-200 shadow-md'

                                  : 'border-gray-100 hover:border-blue-300 hover:shadow-md'

                                  }`}

                              >

                                <p className="text-[8px] md:text-[10px] font-bold text-secondary uppercase truncate leading-tight">{hostel}</p>

                                <p className="text-[9px] sm:text-[10px] md:text-sm font-bold text-foreground mt-0.5 md:mt-1 whitespace-nowrap leading-tight">

                                  {count}/{totalInHostel} = {percentage}%

                                </p>

                              </button>

                            );

                          })}

                      </div>



                      {/* Selected Hostel Students List */}

                      {selectedAttendanceHostel && (

                        <div ref={studentsPresentRef} className="bg-blue-50 border border-blue-200 rounded-xl p-4 mt-4">

                          <h3 className="text-sm font-bold text-blue-900 mb-3 flex items-center gap-2">

                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">

                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />

                            </svg>

                            Students Present from {selectedAttendanceHostel}

                          </h3>

                          <div className="grid grid-cols-2 md:grid-cols-4 gap-2">

                            {(showAllPresent ? presentStudentsForSelectedHostel : presentStudentsForSelectedHostel.slice(0, 8)).map((log, idx) => {

                              const sId = typeof log.studentId === 'string' ? log.studentId : (log.studentId?._id || log.studentId?.id || (log as any).student_id);

                              const matchedStudent = students.find(s => s.id === sId || s._id === sId || s.studentId === sId || (s.firebaseUID && s.firebaseUID === (log.firebaseUID || (log as any).firebaseUid)));

                              const studentName = log.name || (log as any).studentName || (typeof log.studentId === 'object' ? log.studentId?.name : null) || matchedStudent?.name || "Unknown";

                              const roomNumber = log.roomNumber || (typeof log.studentId === 'object' ? log.studentId?.roomNumber : null) || matchedStudent?.roomNumber || "";

                              const profilePic = (log as any).profilePicture || (typeof log.studentId === 'object' ? log.studentId?.profilePicture : null) || matchedStudent?.profilePicture;



                              return (

                                <div

                                  key={log.id || log._id || (typeof log.studentId === 'object' ? (log.studentId?._id || log.studentId?.id) : log.studentId) || `present-log-${idx}`}

                                  className="bg-white p-2 rounded-lg border border-blue-100 flex items-center gap-2 hover:shadow-sm transition-shadow"

                                >

                                  <div className="w-6 h-6 rounded-md bg-blue-100 text-blue-600 border-[0.5px] border-blue-600 flex items-center justify-center text-[9px] font-black flex-shrink-0 overflow-hidden">

                                    {profilePic ? (

                                      <img src={profilePic} alt={studentName} className="w-full h-full object-cover" />

                                    ) : (

                                      getInitials(studentName || "?")

                                    )}

                                  </div>

                                  <div className="min-w-0 flex-1">

                                    <p className="text-[9px] font-bold text-gray-900 truncate" title={studentName}>{studentName}</p>

                                    <p className="text-[9px] font-bold truncate">

                                      <span className="text-gray-900">{log.istTime}{roomNumber ? `, ${roomNumber}` : ''}, </span>

                                      <span className={`${(!log.location?.accuracy || log.location?.accuracy < 50) ? "text-green-600" : "text-orange-500"}`}>

                                        {log.location?.accuracy ? `${Math.round(log.location.accuracy)}m` : "0m"}

                                      </span>

                                    </p>

                                  </div>

                                </div>

                              );

                            })}

                          </div>

                          {presentStudentsForSelectedHostel.length === 0 && (

                            <p className="text-sm text-gray-500 text-center py-4 italic">No students present from this hostel</p>

                          )}

                          {presentStudentsForSelectedHostel.length > 8 && (

                            <div className="mt-4 flex justify-center">

                              <button

                                onClick={() => setShowAllPresent(!showAllPresent)}

                                className="px-4 py-2 text-sm font-semibold text-blue-600 hover:bg-blue-50 rounded-lg transition-colors flex items-center gap-2"

                              >

                                {showAllPresent ? (

                                  <>

                                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">

                                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 15l7-7 7 7" />

                                    </svg>

                                    Show Less

                                  </>

                                ) : (

                                  <>

                                    See More ({presentStudentsForSelectedHostel.length - 8} more)

                                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">

                                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />

                                    </svg>

                                  </>

                                )}

                              </button>

                            </div>

                          )}

                        </div>

                      )}

                        </>
                      )}

                      {/* Entry Logs Table */}

                      {(!selectedAttendanceHostel || attendanceViewMode === "camera") && (

                        <div ref={entryLogsRef} className="bg-white rounded-xl border border-gray-200 overflow-hidden">

                          <div className="bg-filler px-1 py-1 flex border-b border-gray-200">

                            <p className="px-4 py-2 text-xs font-bold text-secondary tracking-normal">Entry logs ({selectedDate === new Date(new Date().getTime() + (5.5 * 60 * 60 * 1000)).toISOString().split('T')[0] ? 'today' : formatDateDDMMYYYY(selectedDate)})</p>

                          </div>

                          <div className="overflow-x-hidden">

                            <table className="w-full text-left table-fixed border-collapse">

                              <thead className="bg-[#fcfcfc] text-secondary font-bold text-[8px] md:text-[9px] border-b border-gray-100">

                                <tr>

                                  <th className="px-2 md:px-4 py-3 w-[40%] md:w-[25%]">Student</th>

                                  <th className="px-2 md:px-4 py-3 w-[20%] md:w-[15%] hidden md:table-cell">ERP ID</th>

                                  <th className="px-2 md:px-4 py-3 w-[20%] md:w-[20%] hidden md:table-cell">Hostel/room</th>

                                  <th className="px-2 md:px-4 py-3 w-[20%] md:w-[12%] text-center">Time</th>

                                  <th className="px-2 md:px-4 py-3 w-[15%] md:w-[13%] text-center hidden md:table-cell">Face</th>

                                  <th className="px-2 md:px-4 py-3 w-[20%] md:w-[15%] text-right whitespace-nowrap">Dist / acc</th>

                                </tr>

                              </thead>

                              <tbody className="divide-y divide-gray-50">

                                {attendanceLogsLoading ? (

                                  <tr key="loading-entry-logs"><td colSpan={6} className="px-4 py-12 text-center text-secondary italic text-xs">Refreshing database...</td></tr>

                                ) : filteredAttendanceLogs.length === 0 ? (

                                  <tr key="empty-entry-logs"><td colSpan={6} className="px-4 py-12 text-center text-secondary italic text-xs">No entries found for {selectedDate === new Date(new Date().getTime() + (5.5 * 60 * 60 * 1000)).toISOString().split('T')[0] ? `${(() => { const [h, m] = (attendanceTimeSettings.startTime || '21:00').split(':'); const hr = parseInt(h, 10); return `${hr % 12 || 12}:${m || '00'} ${hr >= 12 ? 'PM' : 'AM'}`; })()} onwards` : formatDateDDMMYYYY(selectedDate)}.</td></tr>

                                ) : (

                                  (showAllEntryLogs ? filteredAttendanceLogs : filteredAttendanceLogs.slice(0, 10)).map((log, idx) => (

                                    <tr key={log._id || log.id || `log-${idx}-${typeof log.studentId === 'object' ? (log.studentId?._id || log.studentId?.id) : log.studentId}`} className="hover:bg-filler/50 transition-colors">

                                      <td className="px-2 md:px-4 py-1.5 md:py-2.5">

                                        <div className="flex flex-col min-w-0">

                                          <span className="font-bold text-gray-900 text-[9px] md:text-[10px] uppercase truncate tracking-tight">{log.name || log.studentId?.name || "Unknown"}</span>

                                          <div className="md:hidden flex flex-col mt-0.5">

                                            <span className="text-[8px] font-bold uppercase truncate text-gray-400">

                                              {(() => { const student = students.find(s => s.id === (typeof log.studentId === 'string' ? log.studentId : (log.studentId?._id || log.studentId?.id))); const erp = student?.erpInformation || student?.erpId || (typeof log.studentId === 'object' ? (log.studentId?.erpInformation || log.studentId?.erpId) : null) || log.erpId || log.erpInformation; return erp ? `${erp} • ` : ''; })()}{log.hostelName || log.studentId?.hostelName || "N/A"} - {log.roomNumber || log.studentId?.roomNumber || "N/A"}

                                            </span>

                                          </div>

                                        </div>

                                      </td>

                                      <td className="px-2 md:px-4 py-1.5 md:py-2.5 text-secondary text-[9px] md:text-[10px] truncate font-mono font-bold hidden md:table-cell">

                                        {(() => {

                                            const student = students.find(s => s.id === (typeof log.studentId === 'string' ? log.studentId : (log.studentId?._id || log.studentId?.id)));

                                            return student?.erpInformation || student?.erpId || (typeof log.studentId === 'object' ? (log.studentId?.erpInformation || log.studentId?.erpId) : null) || log.erpId || log.erpInformation || "N/A";

                                        })()}

                                      </td>

                                      <td className="px-2 md:px-4 py-1.5 md:py-2.5 text-secondary text-[9px] md:text-[10px] truncate hidden md:table-cell">

                                        {log.hostelName || log.studentId?.hostelName || "N/A"} - {log.roomNumber || log.studentId?.roomNumber || "N/A"}

                                      </td>

                                      <td className="px-1 md:px-4 py-1.5 md:py-2.5 text-center">

                                        <span className="inline-block px-1.5 py-0.5 bg-blue-50 text-blue-700 rounded-md font-black text-[9px] md:text-[10px] whitespace-nowrap">{log.istTime}</span>

                                      </td>

                                      <td className="px-1 md:px-4 py-1.5 md:py-2.5 text-center hidden md:table-cell">

                                        <div className="flex items-center justify-center gap-2">

                                          {typeof log.faceMatchPercentage === 'number' && log.faceMatchPercentage !== null ? (

                                            <button

                                              onClick={() => log.faceMatchStatus === 'flagged' && setReviewingLog(log)}

                                              disabled={log.faceMatchStatus !== 'flagged'}

                                              className={`px-1.5 py-0.5 rounded-md text-[9px] md:text-[10px] font-black transition-all ${log.faceMatchStatus === 'flagged'

                                                ? "bg-red-500 text-white animate-pulse cursor-pointer hover:bg-red-600 shadow-sm"

                                                : (log.faceMatchStatus === 'manual-override'

                                                  ? "bg-amber-500 text-white"

                                                  : "bg-green-100 text-green-700")

                                                }`}

                                            >

                                              {log.faceMatchPercentage}% {log.faceMatchStatus === 'flagged' && "🚩"}

                                            </button>

                                          ) : log.markedBy ? (

                                            <span className="text-[9px] text-purple-600 font-black px-1.5 py-0.5 bg-purple-50 border border-purple-200 rounded tracking-widest whitespace-nowrap">{formatWardenDisplayName(log.markedBy, log.hostelName || (typeof log.studentId === 'object' ? log.studentId?.hostelName : undefined), log.studentId)}</span>

                                          ) : (log.deviceId === 'marked-by-dean' || (log.deviceId === 'admin-override' && !isWarden)) ? (

                                            <span className="text-[9px] text-blue-600 font-black px-1.5 py-0.5 bg-blue-50 border border-blue-200 rounded tracking-widest whitespace-nowrap">DEAN</span>

                                          ) : (log.deviceId === 'marked-by-warden' || (log.deviceId === 'admin-override' && isWarden)) ? (

                                            <span className="text-[9px] text-purple-600 font-black px-1.5 py-0.5 bg-purple-50 border border-purple-200 rounded tracking-widest whitespace-nowrap">{formatWardenDisplayName(undefined, log.hostelName || (typeof log.studentId === 'object' ? log.studentId?.hostelName : undefined), log.studentId)}</span>

                                          ) : (

                                            <span className="text-[9px] text-gray-300 font-black">---</span>

                                          )}

                                          <button onClick={() => handleUnmarkAttendance(log._id, typeof log.studentId === 'string' ? log.studentId : (log.studentId?._id || log.student_id || ""))} className="w-5 h-5 flex items-center justify-center bg-red-50 text-red-500 rounded hover:bg-red-100 transition-colors" title="Unmark / Mark Absent">

                                            <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M6 18L18 6M6 6l12 12" /></svg>

                                          </button>

                                        </div>

                                      </td>

                                      <td className="px-2 md:px-4 py-1.5 md:py-2.5 text-right">

                                        <div className="flex flex-col items-end">

                                          {/* Mobile View: Face Match % and Unmark button right above GPS / WiFi */}

                                          <div className="md:hidden flex items-center justify-end gap-1 leading-none">

                                            {((typeof log.faceMatchPercentage === 'number' && log.faceMatchPercentage !== null) || log.markedBy || log.deviceId) ? (

                                              <span

                                                onClick={(e) => {

                                                  e.stopPropagation();

                                                  if (log.faceMatchStatus === 'flagged') setReviewingLog(log);

                                                }}

                                                className={`text-[8px] font-bold uppercase truncate rounded-sm w-fit ${log.faceMatchStatus === 'flagged' ? 'bg-red-50 text-red-600 animate-pulse cursor-pointer px-1' :

                                                  log.faceMatchStatus === 'manual-override' ? 'bg-amber-50 text-amber-600 px-1' : 'text-blue-500'

                                                  }`}

                                              >

                                                {typeof log.faceMatchPercentage === 'number' && log.faceMatchPercentage !== null ? `${log.faceMatchPercentage}% Match ${log.faceMatchStatus === 'flagged' ? '🚩' : ''}` : ''}

                                                {(() => {
                                                  const isCam = log.verificationMethod === 'warden-camera' || log.verifiedBy === 'warden-camera' || log.deviceId === 'warden-camera';
                                                  if (isCam) return '';
                                                  if (log.markedBy) {
                                                    return `${(typeof log.faceMatchPercentage === 'number' && log.faceMatchPercentage !== null) ? ' • ' : ''}Marked by ${formatWardenDisplayName(log.markedBy, log.hostelName || (typeof log.studentId === 'object' ? log.studentId?.hostelName : undefined), log.studentId)}`;
                                                  }
                                                  if ((typeof log.faceMatchPercentage !== 'number' || log.faceMatchPercentage === null) && (log.deviceId === 'marked-by-dean' || (log.deviceId === 'admin-override' && !isWarden))) {
                                                    return 'DEAN';
                                                  }
                                                  if ((typeof log.faceMatchPercentage !== 'number' || log.faceMatchPercentage === null) && (log.deviceId === 'marked-by-warden' || (log.deviceId === 'admin-override' && isWarden))) {
                                                    return `Marked by ${formatWardenDisplayName(undefined, log.hostelName || (typeof log.studentId === 'object' ? log.studentId?.hostelName : undefined), log.studentId)}`;
                                                  }
                                                  return '';
                                                })()}

                                              </span>

                                            ) : null}

                                            <button

                                              onClick={(e) => {

                                                e.stopPropagation();

                                                handleUnmarkAttendance(log._id, typeof log.studentId === 'string' ? log.studentId : (log.studentId?._id || log.student_id || ""));

                                              }}

                                              className="w-3.5 h-3.5 flex items-center justify-center bg-red-50 text-red-500 rounded-[3px] hover:bg-red-100 active:bg-red-200 transition-colors flex-shrink-0"

                                              title="Unmark / Mark Absent"

                                            >

                                              <svg className="w-2 h-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">

                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M6 18L18 6M6 6l12 12" />

                                              </svg>

                                            </button>

                                          </div>



                                          <div className="flex flex-col items-end mt-0.5 md:mt-0 leading-tight">
                                          {(() => {

                                            const isWardenCamera = Boolean(
                                              log.verificationMethod === 'warden-camera' ||
                                              log.verifiedBy === 'warden-camera' ||
                                              log.deviceId === 'warden-camera'
                                            );

                                            if (isWardenCamera) {

                                              return (

                                                <span className="text-[8px] md:text-[9px] font-bold text-indigo-600 font-extrabold whitespace-nowrap">

                                                  Warden Camera

                                                </span>

                                              );

                                            }

                                            const isAuthorityMarked = Boolean(

                                              log.markedBy || 

                                              log.deviceId === 'marked-by-warden' || 

                                              log.deviceId === 'marked-by-dean' || 

                                              log.deviceId === 'marked-by-admin' || 

                                              log.deviceId === 'admin-override'

                                            );

                                            if (isAuthorityMarked) {

                                              return (

                                                <span className="text-[8px] md:text-[9px] font-bold text-purple-600 font-extrabold whitespace-nowrap">

                                                  Manual Entry

                                                </span>

                                              );

                                            }



                                            const hasGpsCoords = Boolean(log.location?.lat && log.location.lat !== 0);

                                            const isExplicitGps = log.verificationMethod === 'gps' || log.verifiedBy === 'gps';



                                            if (hasGpsCoords || isExplicitGps) {

                                              const rawName = log.hostelName || log.studentId?.hostelName || "";

                                              const hostel = hostelLocations.find(l => l.name.toLowerCase() === (getHostelCategory(rawName) || rawName).toLowerCase());

                                              let distText = "";

                                              if (hostel && log.location?.lat) {

                                                const dist = calculateDistance(log.location.lat, log.location.lng, hostel.lat, hostel.lng);

                                                distText = ` • ${Math.round(dist)}m away`;

                                              }

                                              return (

                                                <span className="text-[8px] md:text-[9px] font-bold text-emerald-600 font-extrabold whitespace-nowrap">

                                                  GPS{distText}

                                                </span>

                                              );

                                            }



                                            return (

                                              <span className="text-[8px] md:text-[9px] font-bold text-emerald-600 font-extrabold whitespace-nowrap">

                                                Campus WiFi

                                              </span>

                                            );

                                          })()}
                                          </div>

                                        </div>

                                      </td>

                                    </tr>

                                  ))

                                )}

                              </tbody>

                            </table>

                          </div>

                          {!attendanceLogsLoading && filteredAttendanceLogs.length > 10 && (

                            <div className="px-4 py-3 bg-gray-50 border-t border-gray-200 flex justify-center">

                              <button

                                onClick={() => setShowAllEntryLogs(!showAllEntryLogs)}

                                className="px-4 py-2 text-sm font-semibold text-blue-600 hover:bg-blue-50 rounded-lg transition-colors flex items-center gap-2"

                              >

                                {showAllEntryLogs ? (

                                  <>

                                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">

                                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 15l7-7 7 7" />

                                    </svg>

                                    Show Less

                                  </>

                                ) : (

                                  <>

                                    See More ({filteredAttendanceLogs.length - 10} more)

                                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">

                                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />

                                    </svg>

                                  </>

                                )}

                              </button>

                            </div>

                          )}

                        </div>

                      )}



                      {/* Absentee List - Only visible during active attendance window or for past dates */}

                      {attendanceViewMode === "daily" && isAttendanceWindowActive && (

                        <div ref={absenteesRef} className="bg-transparent md:bg-red-50/30 rounded-none md:rounded-xl border-0 md:border md:border-red-100 p-0 md:p-4">

                          <h3 className="text-xs md:text-sm font-bold text-red-900 mb-3 flex items-center justify-between gap-1.5 md:gap-2">

                            <span className="flex items-center gap-1.5 md:gap-2 min-w-0">

                              <svg className="w-3.5 h-3.5 md:w-4 md:h-4 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" /></svg>

                              <span className="truncate">

                                <span className="hidden md:inline">{selectedDate === new Date(new Date().getTime() + (5.5 * 60 * 60 * 1000)).toISOString().split('T')[0] ? "Today's " : `${selectedDate} `}</span>

                                Absentee List ({displayedAbsentees.length}<span className="hidden md:inline"> students</span>)

                              </span>

                            </span>

                            {displayedAbsentees.length > 0 && (

                              <button

                                onClick={handleNotifyAbsentees}

                                disabled={isNotifyingAbsentees}

                                className="px-2 py-0.5 md:px-2.5 md:py-1 bg-red-600 hover:bg-red-700 disabled:opacity-50 text-white text-[8px] md:text-[9px] font-black uppercase tracking-wider rounded-md md:rounded-lg transition-all flex items-center gap-1 md:gap-1.5 shadow-sm active:scale-95 flex-shrink-0 whitespace-nowrap"

                              >

                                <span className="text-[9px] md:text-xs">🔔</span>

                                {isNotifyingAbsentees ? "Notifying..." : "Notify Parents"}

                              </button>

                            )}

                          </h3>

                          <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-3">

                            {(showAllAbsentees ? displayedAbsentees : displayedAbsentees.slice(0, 12)).map(s => (

                              <div key={s.id} className="bg-white p-2 sm:p-2.5 md:p-3 rounded-lg border border-red-100 flex flex-col gap-1 sm:gap-1.5 md:gap-2 shadow-sm hover:shadow-md transition-shadow">

                                <div className="flex items-start gap-1.5 sm:gap-2">

                                  <div className="w-6 h-6 rounded-md bg-red-100 text-red-600 border-[0.5px] border-blue-600 flex items-center justify-center text-[9px] font-black flex-shrink-0 self-start mt-0.5 overflow-hidden">

                                    {s.profilePicture ? (

                                      <img src={s.profilePicture} alt={s.name} className="w-full h-full object-cover" />

                                    ) : (

                                      getInitials(s.name)

                                    )}

                                  </div>

                                  <div className="min-w-0 flex-1">

                                    <p className="text-[9px] font-bold text-foreground break-words leading-tight">{s.name}</p>

                                    <p className="text-[8px] text-secondary truncate uppercase leading-tight whitespace-nowrap">{s.roomNumber} • {s.floorNumber ? normalizeFloorName(s.floorNumber) : s.hostelName}</p>

                                  </div>

                                  <a href={`tel:${s.phoneNumber}`} className="w-5 h-5 bg-green-50 text-green-600 rounded-full flex items-center justify-center hover:bg-green-100 transition-colors flex-shrink-0">

                                    <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" /></svg>

                                  </a>

                                </div>



                                {/* ⚡ NEW: Manual Campus Toggle for Absentees who are 'OUT' */}

                                {s.studentStatus === 'out' && (

                                  <button

                                    onClick={() => handleManualToggle(s.id, "out")}

                                    className="w-fit self-center py-0.5 px-2.5 rounded-md bg-amber-500 hover:bg-amber-600 text-white text-[7.5px] md:text-[8px] font-black uppercase tracking-wider transition-all flex items-center justify-center shadow-xs active:scale-95 whitespace-nowrap"

                                  >

                                    Mark IN (Campus)

                                  </button>

                                )}

                              </div>

                            ))}

                          </div>

                          {displayedAbsentees.length > 12 && (

                            <div className="mt-4 flex justify-center">

                              <button

                                onClick={() => setShowAllAbsentees(!showAllAbsentees)}

                                className="px-4 py-2 text-sm font-semibold text-red-600 hover:bg-red-50 rounded-lg transition-colors flex items-center gap-2"

                              >

                                {showAllAbsentees ? (

                                  <>

                                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">

                                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 15l7-7 7 7" />

                                    </svg>

                                    Show Less

                                  </>

                                ) : (

                                  <>

                                    See More ({displayedAbsentees.length - 12} more)

                                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">

                                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />

                                    </svg>

                                  </>

                                )}

                              </button>

                            </div>

                          )}

                        </div>

                      )}

                    </>

                  ) : (

                    /* Student History View */

                    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4">

                      {/* Header with toggle right beside it on both Mobile & Desktop */}

                      <div className="flex flex-wrap items-center justify-between gap-3 w-full">

                        <div className="w-full sm:w-auto">

                          <div className="flex flex-wrap items-center justify-between sm:justify-start gap-1.5 sm:gap-3 w-full">

                            <h2 className="text-xs sm:text-sm md:text-sm font-bold text-foreground leading-snug tracking-tight truncate sm:whitespace-normal">Attendance Monitoring</h2>

                            {renderViewModeToggle()}

                          </div>

                          <p className="text-[10px] sm:text-sm text-secondary mt-0.5">

                            Search and view complete attendance records for individual students

                          </p>

                        </div>

                      </div>



                      <div className="bg-white p-3 md:p-5 rounded-2xl border border-gray-200 shadow-sm">

                        <div className="grid grid-cols-3 md:grid-cols-12 gap-2 md:gap-4 items-end">

                          {/* Student Search */}

                          <div className="col-span-1 md:col-span-5 relative z-20">

                            <label className="block text-[8px] md:text-[10px] font-black text-gray-400 tracking-normal mb-1 md:mb-1.5 px-0.5 md:px-1 truncate">Search student</label>

                            <div className="relative">

                              <input

                                type="text"

                                placeholder="Search..."

                                value={attendanceHistorySearchQuery}

                                onChange={(e) => {

                                  setAttendanceHistorySearchQuery(e.target.value);

                                  if (e.target.value === "") setAttendanceHistoryStudentId("");

                                }}

                                className="w-full h-9 md:h-11 px-2.5 md:px-4 rounded-xl border border-gray-200 focus:ring-4 focus:ring-blue-500/10 focus:border-blue-500 font-bold text-[11px] md:text-sm placeholder:truncate"

                              />

                              {attendanceHistoryStudentId && (

                                <button

                                  onClick={() => {

                                    setAttendanceHistoryStudentId("");

                                    setAttendanceHistorySearchQuery("");

                                    setAttendanceHistoryLogs([]);

                                  }}

                                  className="absolute right-2 md:right-3 top-1/2 -translate-y-1/2 p-0.5 md:p-1 bg-gray-100 rounded-full text-gray-500 hover:bg-red-50 hover:text-red-500"

                                >

                                  <svg className="w-2.5 h-2.5 md:w-3 md:h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>

                                </button>

                              )}

                            </div>



                            {attendanceHistorySearchQuery && !attendanceHistoryStudentId && (

                              <div className="absolute top-full left-0 w-64 md:w-full mt-2 bg-white border border-gray-100 shadow-xl rounded-xl max-h-60 overflow-y-auto z-50">

                                {students

                                  .filter(s => s.name.toLowerCase().includes(attendanceHistorySearchQuery.toLowerCase()))

                                  .slice(0, 10)

                                  .map(s => (

                                    <button

                                      key={s.id}

                                      onClick={() => {

                                        setAttendanceHistoryStudentId(s.id);

                                        setAttendanceHistorySearchQuery(s.name);

                                      }}

                                      className="w-full text-left px-4 py-3 hover:bg-gray-50 border-b border-gray-50 last:border-0 flex justify-between items-center group"

                                    >

                                      <div>

                                        <p className="text-xs font-bold text-gray-800 group-hover:text-blue-600">{s.name}</p>

                                        <p className="text-[10px] text-gray-400 font-bold uppercase">{s.hostelName}</p>

                                      </div>

                                      <div className="text-[10px] bg-gray-100 px-2 py-1 rounded text-gray-500 font-bold">{s.roomNumber}</div>

                                    </button>

                                  ))}

                                {students.filter(s => s.name.toLowerCase().includes(attendanceHistorySearchQuery.toLowerCase())).length === 0 && (

                                  <div className="p-4 text-center text-xs text-gray-400 italic">No students found</div>

                                )}

                              </div>

                            )}

                          </div>



                          {/* Date Range */}

                          <div className="col-span-1 md:col-span-3">

                            <label className="block text-[8px] md:text-[10px] font-black text-gray-400 tracking-normal mb-1 md:mb-1.5 px-0.5 md:px-1 truncate">From date</label>

                            <label className="w-full h-9 md:h-11 px-2 md:px-3 rounded-xl border border-gray-200 bg-slate-50 hover:bg-blue-50/70 focus-within:border-blue-500 flex items-center gap-1.5 cursor-pointer transition-colors">
                              <svg className="w-3.5 h-3.5 md:w-4 md:h-4 text-blue-600 shrink-0 pointer-events-none" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                              </svg>
                              <input
                                type="date"
                                value={attendanceHistoryStartDate}
                                style={{ colorScheme: "light" }}
                                onClick={(e) => {
                                  try {
                                    (e.currentTarget as HTMLInputElement & { showPicker?: () => void }).showPicker?.();
                                  } catch {}
                                }}
                                onChange={e => setAttendanceHistoryStartDate(e.target.value)}
                                className="w-full h-full font-bold text-[10px] md:text-xs text-gray-800 bg-transparent outline-none cursor-pointer"
                              />
                            </label>

                          </div>

                          <div className="col-span-1 md:col-span-3">

                            <label className="block text-[8px] md:text-[10px] font-black text-gray-400 tracking-normal mb-1 md:mb-1.5 px-0.5 md:px-1 truncate">To date</label>

                            <label className="w-full h-9 md:h-11 px-2 md:px-3 rounded-xl border border-gray-200 bg-slate-50 hover:bg-blue-50/70 focus-within:border-blue-500 flex items-center gap-1.5 cursor-pointer transition-colors">
                              <svg className="w-3.5 h-3.5 md:w-4 md:h-4 text-blue-600 shrink-0 pointer-events-none" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                              </svg>
                              <input
                                type="date"
                                value={attendanceHistoryEndDate}
                                style={{ colorScheme: "light" }}
                                onClick={(e) => {
                                  try {
                                    (e.currentTarget as HTMLInputElement & { showPicker?: () => void }).showPicker?.();
                                  } catch {}
                                }}
                                onChange={e => setAttendanceHistoryEndDate(e.target.value)}
                                className="w-full h-full font-bold text-[10px] md:text-xs text-gray-800 bg-transparent outline-none cursor-pointer"
                              />
                            </label>

                          </div>



                          {/* Search Button */}

                          <div className="col-span-3 md:col-span-1">

                            <button

                              onClick={() => fetchStudentHistory()}

                              disabled={!attendanceHistoryStudentId || attendanceHistoryLoading}

                              className="w-full h-9 md:h-11 bg-blue-600 text-white rounded-xl shadow-md md:shadow-lg shadow-blue-200 hover:bg-blue-700 transition-all flex items-center justify-center disabled:opacity-50 disabled:shadow-none"

                            >

                              {attendanceHistoryLoading ? (

                                <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />

                              ) : (

                                <svg className="w-4 h-4 md:w-5 md:h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>

                              )}

                            </button>

                          </div>

                        </div>

                      </div>



                      {/* History Results */}

                      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden shadow-sm">

                        <div className="bg-gray-50/50 px-4 py-3 border-b border-gray-100 flex justify-between items-center">

                          <p className="text-xs font-black text-gray-500 tracking-normal">Attendance history</p>

                          <span className="bg-blue-100 text-blue-700 px-2 py-0.5 rounded text-[10px] font-bold">{attendanceHistoryLogs.length} Records Found</span>

                        </div>



                        <div className="overflow-x-auto">

                          <table className="w-full text-left">

                            <thead className="text-[10px] text-gray-400 font-black bg-white border-b border-dashed border-gray-200">

                              <tr>

                                <th className="px-4 py-3">Date & hostel</th>

                                <th className="px-4 py-3 text-center">Time</th>

                                <th className="px-4 py-3 hidden md:table-cell">Hostel details</th>

                                <th className="px-4 py-3 text-right">Verification</th>

                              </tr>

                            </thead>

                            <tbody className="divide-y divide-gray-50">

                              {attendanceHistoryLogs.length === 0 ? (

                                <tr key="no-attendance-history">

                                  <td colSpan={4} className="px-4 py-12 text-center text-gray-400 italic text-xs">

                                    {attendanceHistoryStudentId ? "No attendance records found for selected range" : "Select a student to view history"}

                                  </td>

                                </tr>

                              ) : (

                                attendanceHistoryLogs.map((log, idx) => (

                                  <tr key={log._id || log.id || `hist-${idx}`} className="hover:bg-blue-50/30 transition-colors">

                                    <td className="px-4 py-3">

                                      <p className="font-bold text-gray-800 text-xs">{formatDateDDMMYYYY(log.date)}</p>

                                      <div className="md:hidden flex flex-col mt-0.5">

                                        <p className="text-[9px] text-gray-400 font-bold uppercase truncate">{log.hostelName}</p>

                                        <p className="text-[9px] text-gray-400 font-medium">ROOM {log.roomNumber}</p>

                                      </div>

                                    </td>

                              <td className="px-4 py-3 text-center">

                                      <span className="inline-block px-1.5 py-0.5 bg-green-50 text-green-700 rounded-lg text-[10px] md:text-xs font-black border border-green-100 shadow-sm">

                                        {log.istTime}

                                      </span>

                                    </td>

                                    <td className="px-4 py-3 hidden md:table-cell">

                                      <p className="text-xs font-bold text-gray-700">{log.hostelName}</p>

                                      <p className="text-[10px] text-gray-400 font-medium">Room {log.roomNumber}</p>

                                    </td>

                                    <td className="px-4 py-3 text-right">

                                      <div className="flex flex-col items-end gap-1">

                                        {typeof log.faceMatchPercentage === 'number' && log.faceMatchPercentage !== null && (

                                          <span className={`text-[10px] font-black px-1.5 py-0.5 rounded ${log.faceMatchStatus === 'flagged' ? 'bg-red-100 text-red-600' : (log.faceMatchStatus === 'manual-override' ? 'bg-amber-100 text-amber-600' : 'bg-green-50 text-green-600')}`}>

                                            Face: {log.faceMatchPercentage}%

                                          </span>

                                        )}

                                        {(() => {

                                          const isAuthorityMarked = Boolean(log.markedBy || log.deviceId === 'marked-by-warden' || log.deviceId === 'marked-by-dean' || log.deviceId === 'marked-by-admin' || log.deviceId === 'admin-override');

                                          if (isAuthorityMarked) {

                                            return (

                                              <span className="text-[9px] text-purple-600 font-bold">Manual Entry</span>

                                            );

                                          }



                                          const hasGpsCoords = Boolean(log.location?.lat && log.location.lat !== 0);

                                          const isExplicitGps = log.verificationMethod === 'gps' || log.verifiedBy === 'gps';



                                          if (hasGpsCoords || isExplicitGps) {

                                            return (

                                              <span className="text-[9px] text-emerald-600 font-bold">GPS</span>

                                            );

                                          }



                                          return (

                                            <span className="text-[9px] text-emerald-600 font-bold">Campus WiFi</span>

                                          );

                                        })()}

                                        {(log.markedBy || log.deviceId === 'marked-by-warden' || log.deviceId === 'marked-by-dean' || log.deviceId === 'admin-override') && (

                                          <span className="text-[9px] text-purple-600 font-black uppercase">Manual Entry</span>

                                        )}

                                      </div>

                                    </td>

                                  </tr>

                                ))

                              )}

                            </tbody>

                          </table>

                        </div>

                      </div>

                    </div>

                  )}

              </div>
  );
}
