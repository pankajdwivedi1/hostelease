"use client";

import React from "react";
import { formatToDDMMYYYY, formatDateDDMMYYYY, parseFlexibleDate } from "@/lib/dateFormat";

interface StudentAttendanceTabProps {
  studentHistoryTab: string;
  selectedStudent: any;
  studentAttendances: any[];
  studentHomeLeaves: any[];
  attendanceCalendarMonth: Date;
  setAttendanceCalendarMonth: React.Dispatch<React.SetStateAction<Date>>;
  selectedAttendanceDate: any;
  setSelectedAttendanceDate: any;
  showMonthAttendance: boolean;
  setShowMonthAttendance: React.Dispatch<React.SetStateAction<boolean>>;
  studentAttendanceViewMode: "list" | "calendar";
  setStudentAttendanceViewMode: any;
  hostelLocations: any[];
  filter: any;
  formatWardenDisplayName?: any;
  getHostelCategory?: any;
}

export default function StudentAttendanceTab({
  studentHistoryTab,
  selectedStudent,
  studentAttendances,
  studentHomeLeaves,
  attendanceCalendarMonth,
  setAttendanceCalendarMonth,
  selectedAttendanceDate,
  setSelectedAttendanceDate,
  showMonthAttendance,
  setShowMonthAttendance,
  studentAttendanceViewMode,
  setStudentAttendanceViewMode,
  hostelLocations,
  filter,
  formatWardenDisplayName,
  getHostelCategory,
}: StudentAttendanceTabProps) {
  const calculateDistance = (lat1: number, lon1: number, lat2: number, lon2: number) => {
    const R = 6371e3;
    const φ1 = (lat1 * Math.PI) / 180;
    const φ2 = (lat2 * Math.PI) / 180;
    const Δφ = ((lat2 - lat1) * Math.PI) / 180;
    const Δλ = ((lon2 - lon1) * Math.PI) / 180;
    const a = Math.sin(Δφ / 2) * Math.sin(Δφ / 2) + Math.cos(φ1) * Math.cos(φ2) * Math.sin(Δλ / 2) * Math.sin(Δλ / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
  };

  if (studentHistoryTab !== "attendance") return null;


                      // Normalize attendance date key to DD-MM-YYYY

                      const normalizeAttDateKey = (att: any): string => {

                        if (att.istDate && typeof att.istDate === 'string') {

                          const trimmed = att.istDate.trim();

                          const match = trimmed.match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{4})$/);

                          if (match) {

                            return `${match[1].padStart(2, '0')}-${match[2].padStart(2, '0')}-${match[3]}`;

                          }

                        }

                        if (att.date && typeof att.date === 'string') {

                          const dMatch = att.date.trim().match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})$/);

                          if (dMatch) {

                            return `${dMatch[3].padStart(2, '0')}-${dMatch[2].padStart(2, '0')}-${dMatch[1]}`;

                          }

                          const altMatch = att.date.trim().match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{4})$/);

                          if (altMatch) {

                            return `${altMatch[1].padStart(2, '0')}-${altMatch[2].padStart(2, '0')}-${altMatch[3]}`;

                          }

                        }

                        const rawDate = att.timestamp || att.date || att.createdAt;

                        if (rawDate) {

                          const d = parseFlexibleDate(rawDate);

                          if (d && !isNaN(d.getTime())) {

                            return formatToDDMMYYYY(d, false);

                          }

                        }

                        return "";

                      };



                      // 1. Map of Attendances by "DD-MM-YYYY"

                      const attendancesByDateMap = new Map<string, any[]>();

                      studentAttendances.forEach((att: any) => {

                        const key = normalizeAttDateKey(att);

                        if (key) {

                          if (!attendancesByDateMap.has(key)) attendancesByDateMap.set(key, []);

                          attendancesByDateMap.get(key)!.push(att);

                        }

                      });



                      // 2. Identify Latest Attendance Date

                      const latestAttDateKey = studentAttendances.length > 0 ? normalizeAttDateKey(studentAttendances[0]) : "";

                      const activeSelectedDate = selectedAttendanceDate || latestAttDateKey;



                      // 3. Calendar Month Grid Calculation

                      const calYear = attendanceCalendarMonth.getFullYear();

                      const calMonth = attendanceCalendarMonth.getMonth(); // 0 to 11

                      const daysInCalMonth = new Date(calYear, calMonth + 1, 0).getDate();

                      const firstDayWeekday = new Date(calYear, calMonth, 1).getDay(); // 0 = Sun

                      const daysInPrevCalMonth = new Date(calYear, calMonth, 0).getDate();



                      const prevMonthDays: number[] = [];

                      for (let i = firstDayWeekday - 1; i >= 0; i--) {

                        prevMonthDays.push(daysInPrevCalMonth - i);

                      }



                      let calMonthPresentCount = 0;

                      let calMonthAbsentCount = 0;

                      let calMonthLeaveCount = 0;



                      // Helper: Check if date falls in approved home leave

                      const isDateInApprovedLeave = (dKey: string) => {

                        const parts = dKey.split("-");

                        if (parts.length !== 3) return null;

                        const dayMs = new Date(parseInt(parts[2], 10), parseInt(parts[1], 10) - 1, parseInt(parts[0], 10), 21, 0, 0).getTime();

                        return studentHomeLeaves.find((leave: any) => {

                          const start = new Date(leave.fromDateTime || leave.checkOutTime || leave.createdAt).getTime();

                          const end = new Date(leave.toDateTime || leave.checkInTime || leave.expectedReturnDate || leave.approvedToDateTime).getTime();

                          if (start > 0 && end > 0) {

                            return dayMs >= (start - 12 * 3600 * 1000) && dayMs <= (end + 12 * 3600 * 1000);

                          }

                          return false;

                        });

                      };



                      const currentMonthDays: { 

                        day: number; 

                        dateKey: string; 

                        status: 'present' | 'absent' | 'leave' | 'unmarked'; 

                        records: any[];

                        leaveInfo?: any;

                      }[] = [];



                      for (let d = 1; d <= daysInCalMonth; d++) {

                        const dKey = `${String(d).padStart(2, '0')}-${String(calMonth + 1).padStart(2, '0')}-${calYear}`;

                        const dayRecords = attendancesByDateMap.get(dKey) || [];

                        const matchedLeave = isDateInApprovedLeave(dKey);



                        let status: 'present' | 'absent' | 'leave' | 'unmarked' = 'unmarked';

                        if (dayRecords.length > 0) {

                          const hasPresent = dayRecords.some((r: any) => String(r.status || '').toLowerCase() === 'present');

                          if (hasPresent) {

                            status = 'present';

                            calMonthPresentCount++;

                          } else {

                            status = 'absent';

                            calMonthAbsentCount++;

                          }

                        } else if (matchedLeave) {

                          status = 'leave';

                          calMonthLeaveCount++;

                        }



                        currentMonthDays.push({

                          day: d,

                          dateKey: dKey,

                          status,

                          records: dayRecords,

                          leaveInfo: matchedLeave

                        });

                      }



                      const totalSlots = prevMonthDays.length + currentMonthDays.length;

                      const trailingSlots = (7 - (totalSlots % 7)) % 7;

                      const nextMonthDays: number[] = [];

                      for (let d = 1; d <= trailingSlots; d++) {

                        nextMonthDays.push(d);

                      }



                      const calMonthTitle = attendanceCalendarMonth.toLocaleDateString("en-US", { month: "long", year: "numeric" });

                      const todayIST = formatDateDDMMYYYY(new Date());



                      const handleJumpToLatest = () => {

                        if (latestAttDateKey) {

                          setSelectedAttendanceDate(latestAttDateKey);

                          setShowMonthAttendance(false);

                          const parts = latestAttDateKey.split("-");

                          if (parts.length === 3) {

                            setAttendanceCalendarMonth(new Date(parseInt(parts[2], 10), parseInt(parts[1], 10) - 1, 1));

                          }

                        }

                      };



                      // Filter Records for View

                      let displayAttendances: any[] = [];

                      if (studentAttendanceViewMode === "list") {

                        displayAttendances = studentAttendances;

                      } else if (showMonthAttendance) {

                        displayAttendances = studentAttendances.filter((att: any) => {

                          const k = normalizeAttDateKey(att);

                          if (!k) return false;

                          const parts = k.split("-");

                          return parseInt(parts[1], 10) === calMonth + 1 && parseInt(parts[2], 10) === calYear;

                        });

                      } else {

                        displayAttendances = activeSelectedDate ? (attendancesByDateMap.get(activeSelectedDate) || []) : [];

                      }



                      const selectedDayInfo = currentMonthDays.find(cd => cd.dateKey === activeSelectedDate);



                      // Card item renderer for night attendance

                      const renderAttendanceCard = (att: any, idx: number) => {

                        const isPresent = String(att.status || '').toLowerCase() === 'present';

                        const rawDate = att.timestamp || att.date || att.createdAt;

                        const formattedDate = att.istDate || (rawDate ? formatDateDDMMYYYY(rawDate) : "N/A");



                        let formattedTime = att.istTime || (rawDate ? new Date(rawDate).toLocaleTimeString("en-IN", { timeZone: "Asia/Kolkata", hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: true }) : "N/A");

                        if (formattedTime && !formattedTime.toUpperCase().includes("AM") && !formattedTime.toUpperCase().includes("PM") && formattedTime.includes(":")) {

                          const parts = formattedTime.split(":");

                          let h = parseInt(parts[0], 10);

                          const m = parts[1];

                          const s = parts[2] ? parts[2].slice(0, 2) : "00";

                          const ampm = h >= 12 ? "PM" : "AM";

                          if (h === 0) h = 12;

                          else if (h > 12) h -= 12;

                          formattedTime = `${String(h).padStart(2, "0")}:${m}:${s} ${ampm}`;

                        }



                        const faceScore = att.faceMatchPercentage || (att.faceScore ? Math.round(att.faceScore * 100) : null);

                        

                        const isAuthorityMarked = Boolean(

                          att.markedBy || 

                          att.deviceId === 'marked-by-warden' || 

                          att.deviceId === 'marked-by-dean' || 

                          att.deviceId === 'marked-by-admin' || 

                          att.deviceId === 'admin-override'

                        );



                        const hasGpsCoords = Boolean(

                          (att.location?.lat && att.location.lat !== 0) || 

                          (att.location?.latitude && att.location.latitude !== 0) || 

                          (att.gps?.lat && att.gps.lat !== 0)

                        );

                        const isExplicitGps = att.verificationMethod === 'gps' || att.verifiedBy === 'gps';

                        const isGpsVerified = hasGpsCoords || isExplicitGps;



                        const isWifiVerified = !isGpsVerified && Boolean(

                          att.isWifiVerified || 

                          att.verificationMethod === 'wifi' || 

                          att.verificationMethod === 'ip' || 

                          att.verificationMethod === 'bssid' || 

                          att.verifiedBy === 'wifi' || 

                          att.verifiedBy === 'ip' || 

                          att.verifiedBy === 'bssid' || 

                          att.attendanceMode === 'wifi' ||

                          (att.wifiBSSID && String(att.wifiBSSID).toUpperCase().includes('WIFI'))

                        );



                        return (

                          <div

                            key={att.id || idx}

                            className={`rounded-xl p-3 sm:p-3.5 border transition-all shadow-2xs ${

                              isPresent ? 'bg-white border-slate-200/80 hover:border-slate-300' : 'bg-rose-50/50 border-rose-200/90'

                            }`}

                          >

                            {/* Header: Date, Method, Status */}

                            <div className="flex flex-wrap items-center justify-between gap-1.5 mb-2">

                              <div className="flex items-center flex-wrap gap-1.5">

                                <span className="text-[10px] font-bold text-slate-700 bg-slate-100 px-2 py-0.5 rounded-md border border-slate-200 flex items-center gap-1">

                                  📅 {formattedDate}

                                </span>

                                {isAuthorityMarked ? (

                                  <span className="text-[9px] font-bold px-2 py-0.5 rounded-md bg-purple-50 text-purple-700 border border-purple-200 flex items-center gap-1">

                                    👤 {att.markedBy ? `By: ${formatWardenDisplayName(att.markedBy, selectedStudent?.hostelName || att.hostelName)}` : "Manual Entry"}

                                  </span>

                                ) : isGpsVerified ? (

                                  <span className="text-[9px] font-bold px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200 flex items-center gap-1">

                                    📍 GPS Verified

                                  </span>

                                ) : isWifiVerified ? (

                                  <span className="text-[9px] font-bold px-2 py-0.5 rounded-md bg-indigo-50 text-indigo-700 border border-indigo-200 flex items-center gap-1">

                                    📶 Wi-Fi Verified

                                  </span>

                                ) : (

                                  <span className="text-[9px] font-bold px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 border border-slate-200 flex items-center gap-1">

                                    ✓ Verified

                                  </span>

                                )}

                              </div>



                              <div className="flex items-center gap-1.5 shrink-0">

                                {isPresent ? (

                                  <div className="px-2 py-0.5 rounded-md text-[9px] font-black bg-emerald-100 text-emerald-800 border border-emerald-300 flex items-center gap-1">

                                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-600"></span>

                                    ✓ Present

                                  </div>

                                ) : (

                                  <div className="px-2 py-0.5 rounded-md text-[9px] font-black bg-rose-100 text-rose-700 border border-rose-200 flex items-center gap-1">

                                    <span className="w-1.5 h-1.5 rounded-full bg-rose-600"></span>

                                    ✗ Absent

                                  </div>

                                )}

                              </div>

                            </div>



                            {/* 3-Column Info Grid */}

                            <div className="grid grid-cols-3 gap-1.5 sm:gap-2 bg-slate-50/80 p-2 sm:p-2.5 rounded-lg border border-slate-100 text-[11px] mb-2">

                              <div>

                                <p className="text-[9px] font-bold text-slate-400">Night Scan Time</p>

                                <p className="font-extrabold text-slate-800 mt-0.5 text-xs sm:text-[13px] leading-tight">

                                  {formattedTime}

                                </p>

                                <p className="text-[9px] text-slate-400 font-medium">Night Roll-call</p>

                              </div>



                              <div>

                                <p className="text-[9px] font-bold text-slate-400">Face Match Score</p>

                                <p className={`font-extrabold mt-0.5 text-xs sm:text-[13px] leading-tight ${faceScore && faceScore >= 75 ? 'text-emerald-700' : 'text-slate-800'}`}>

                                  {faceScore ? `${faceScore}% Match` : (isPresent ? 'Verified' : 'N/A')}

                                </p>

                                <p className="text-[9px] text-emerald-600 font-bold">

                                  {faceScore && faceScore >= 75 ? '✓ Live Match Passed' : (isPresent ? 'Auto-Approved' : '—')}

                                </p>

                              </div>



                              <div>

                                <p className="text-[9px] font-bold text-slate-400">Hostel & Room</p>

                                <p className="font-black text-slate-800 mt-0.5 text-[11px] sm:text-xs truncate">

                                  {att.hostelName || selectedStudent?.hostelName || "Hostel"}

                                </p>

                                <p className="text-[9px] text-slate-500 font-bold">

                                  Room: {att.roomNumber || selectedStudent?.roomNumber || "—"}

                                </p>

                              </div>

                            </div>



                            {/* Device & Location Footer */}

                            <div className="flex flex-wrap items-center justify-between text-[10px] text-slate-500 gap-1 pt-1 border-t border-slate-100">

                              <span className="font-mono text-[9px] text-slate-400 truncate max-w-[280px]" title={att.deviceId}>

                                📱 Device: {att.deviceId || "Registered Device"}

                              </span>

                              {(() => {

                                if (isGpsVerified) {

                                  const lat = att.location?.lat || att.location?.latitude || att.gps?.lat;

                                  const lng = att.location?.lng || att.location?.longitude || att.gps?.lng;

                                  const rawName = att.hostelName || selectedStudent?.hostelName || "";

                                  const hostel = hostelLocations.find(l => l.name.toLowerCase() === (getHostelCategory(rawName) || rawName).toLowerCase());

                                  let distText = "";

                                  if (hostel && lat && lng) {

                                    const dist = calculateDistance(lat, lng, hostel.lat, hostel.lng);

                                    distText = ` (${Math.round(dist)}m away)`;

                                  }

                                  return (

                                    <span className="text-emerald-700 font-bold text-[9px]">

                                      📍 GPS Geofence Verified{distText}

                                    </span>

                                  );

                                }

                                if (isWifiVerified) {

                                  return (

                                    <span className="text-indigo-700 font-bold text-[9px]">

                                      📶 Campus Wi-Fi Network

                                    </span>

                                  );

                                }

                                return null;

                              })()}

                            </div>

                          </div>

                        );

                      };



                      return (

                        <div className="space-y-3">

                          {/* View Toggle Bar (Month Calendar vs List All) */}

                          <div className="flex items-center justify-between pb-1 border-b border-slate-100">

                            <div className="inline-flex items-center bg-slate-100 p-0.5 rounded-lg border border-slate-200">

                              <button

                                type="button"

                                onClick={() => {

                                  setStudentAttendanceViewMode("calendar");

                                  setShowMonthAttendance(false);

                                }}

                                className={`px-2.5 py-1 rounded-md text-[10.5px] font-black transition-all flex items-center gap-1.5 cursor-pointer ${

                                  studentAttendanceViewMode === "calendar"

                                    ? "bg-white text-emerald-700 shadow-2xs border border-emerald-100"

                                    : "text-slate-500 hover:text-slate-800"

                                }`}

                              >

                                <span>📅</span>

                                <span>Month Calendar</span>

                              </button>

                              <button

                                type="button"

                                onClick={() => setStudentAttendanceViewMode("list")}

                                className={`px-2.5 py-1 rounded-md text-[10.5px] font-black transition-all flex items-center gap-1.5 cursor-pointer ${

                                  studentAttendanceViewMode === "list"

                                    ? "bg-white text-emerald-700 shadow-2xs border border-emerald-100"

                                    : "text-slate-500 hover:text-slate-800"

                                }`}

                              >

                                <span>📋</span>

                                <span>All Logs ({studentAttendances.length})</span>

                              </button>

                            </div>



                            {latestAttDateKey && studentAttendanceViewMode === "calendar" && (

                              <button

                                type="button"

                                onClick={handleJumpToLatest}

                                className="text-[10px] font-bold text-emerald-900 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 px-2 py-1 rounded-md transition-all cursor-pointer flex items-center gap-1"

                                title="Jump to Latest Attendance Date"

                              >

                                <span>⚡ Latest:</span>

                                <span className="font-extrabold">{latestAttDateKey}</span>

                              </button>

                            )}

                          </div>



                          {/* 1. MONTH CALENDAR VIEW */}

                          {studentAttendanceViewMode === "calendar" && (

                            <>

                              <div className="bg-gradient-to-b from-slate-50/90 to-white border border-slate-200/90 rounded-xl sm:rounded-2xl p-2 sm:p-3.5 shadow-2xs">

                                {/* Month Navigation & Attendance Summary */}

                                <div className="flex items-center justify-between gap-1 sm:gap-2 mb-2 sm:mb-2.5 flex-nowrap">

                                  <div className="flex items-center gap-0.5 sm:gap-1 shrink-0">

                                    <button

                                      type="button"

                                      onClick={() => setAttendanceCalendarMonth(prev => new Date(prev.getFullYear(), prev.getMonth() - 1, 1))}

                                      className="w-6 h-6 sm:w-7 sm:h-7 flex items-center justify-center rounded-md bg-white border border-slate-200 text-slate-700 hover:bg-slate-100 font-bold transition-all cursor-pointer shadow-2xs text-[10px] sm:text-xs"

                                      title="Previous Month"

                                    >

                                      ◀

                                    </button>

                                    <span className="text-[11px] sm:text-sm font-black text-slate-800 px-1 sm:px-2 min-w-[85px] sm:min-w-[125px] text-center select-none">

                                      {calMonthTitle}

                                    </span>

                                    <button

                                      type="button"

                                      onClick={() => setAttendanceCalendarMonth(prev => new Date(prev.getFullYear(), prev.getMonth() + 1, 1))}

                                      className="w-6 h-6 sm:w-7 sm:h-7 flex items-center justify-center rounded-md bg-white border border-slate-200 text-slate-700 hover:bg-slate-100 font-bold transition-all cursor-pointer shadow-2xs text-[10px] sm:text-xs"

                                      title="Next Month"

                                    >

                                      ▶

                                    </button>

                                  </div>



                                  {/* Attendance Summary Badges: Rectangular (rounded-md) & Side-by-side */}

                                  <div className="flex items-center gap-1 sm:gap-1.5 shrink-0 flex-nowrap">

                                    <span className="text-[8.5px] xs:text-[9px] sm:text-[10.5px] font-black px-1.5 sm:px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-800 border border-emerald-300 flex items-center gap-1 shadow-2xs whitespace-nowrap">

                                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-600"></span>

                                      {calMonthPresentCount} Present

                                    </span>

                                    {calMonthLeaveCount > 0 && (

                                      <span className="text-[8.5px] xs:text-[9px] sm:text-[10.5px] font-black px-1.5 sm:px-2 py-0.5 rounded-md bg-amber-100 text-amber-900 border border-amber-300 flex items-center gap-1 shadow-2xs whitespace-nowrap">

                                        <span className="w-1.5 h-1.5 rounded-full bg-amber-500"></span>

                                        {calMonthLeaveCount} On Leave

                                      </span>

                                    )}

                                    {calMonthAbsentCount > 0 && (

                                      <span className="text-[8.5px] xs:text-[9px] sm:text-[10.5px] font-black px-1.5 sm:px-2 py-0.5 rounded-md bg-rose-100 text-rose-800 border border-rose-300 flex items-center gap-1 shadow-2xs whitespace-nowrap">

                                        <span className="w-1.5 h-1.5 rounded-full bg-rose-600"></span>

                                        {calMonthAbsentCount} Absent

                                      </span>

                                    )}

                                  </div>

                                </div>



                                {/* Weekday Row (Sun to Sat) */}

                                <div className="grid grid-cols-7 gap-x-1 gap-y-0.5 sm:gap-1.5 text-center text-[8.5px] sm:text-[10px] font-black text-slate-400 mb-0.5 sm:mb-1">

                                  {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map(day => (

                                    <div key={day} className="py-0.5 tracking-wider uppercase">{day}</div>

                                  ))}

                                </div>



                                {/* Month Days Grid: Color-coded for Attendance Status */}

                                <div className="grid grid-cols-7 gap-x-1 gap-y-0.5 sm:gap-1.5">

                                  {prevMonthDays.map(d => (

                                    <div key={`prev-att-${d}`} className="h-6 sm:h-8.5 rounded-md sm:rounded-lg flex items-center justify-center text-[9px] sm:text-xs text-slate-300/80 font-medium select-none">

                                      {d}

                                    </div>

                                  ))}

                                  {currentMonthDays.map(({ day, dateKey, status, records }) => {

                                    const isSelected = activeSelectedDate === dateKey && !showMonthAttendance;

                                    const isToday = todayIST === dateKey;

                                    const isPresent = status === 'present';

                                    const isAbsent = status === 'absent';

                                    const isLeave = status === 'leave';



                                    return (

                                      <button

                                        key={dateKey}

                                        type="button"

                                        onClick={() => {

                                          setSelectedAttendanceDate(dateKey);

                                          setShowMonthAttendance(false);

                                        }}

                                        className={`relative h-6 sm:h-8.5 rounded-md sm:rounded-lg flex flex-col items-center justify-center transition-all cursor-pointer select-none text-[9px] sm:text-xs ${

                                          isSelected

                                            ? isPresent

                                              ? "bg-emerald-500 text-white font-black ring-2 ring-emerald-600 ring-offset-1 shadow-md scale-[1.05]"

                                              : isAbsent

                                              ? "bg-rose-500 text-white font-black ring-2 ring-rose-600 ring-offset-1 shadow-md scale-[1.05]"

                                              : isLeave

                                              ? "bg-amber-400 text-amber-950 font-black ring-2 ring-amber-600 ring-offset-1 shadow-md scale-[1.05]"

                                              : "bg-indigo-600 text-white font-black ring-2 ring-indigo-400 ring-offset-1 shadow-md scale-[1.05]"

                                            : isPresent

                                            ? "bg-emerald-50 hover:bg-emerald-100 text-emerald-950 font-bold border border-emerald-300 shadow-2xs"

                                            : isAbsent

                                            ? "bg-rose-50 hover:bg-rose-100 text-rose-950 font-bold border border-rose-300 shadow-2xs"

                                            : isLeave

                                            ? "bg-amber-100 hover:bg-amber-200 text-amber-950 font-bold border border-amber-300 shadow-2xs"

                                            : "bg-slate-50/70 text-slate-600 hover:bg-slate-100 hover:text-slate-900 border border-transparent"

                                        }`}

                                        title={

                                          isPresent ? `Present on ${dateKey}` : 

                                          isAbsent ? `Absent on ${dateKey}` : 

                                          isLeave ? `On Approved Home Leave on ${dateKey}` : 

                                          `No roll-call log on ${dateKey}`

                                        }

                                      >

                                        <span className="leading-none text-[9.5px] xs:text-[10px] sm:text-xs">{day}</span>

                                        {isPresent && (

                                          <span className="flex items-center gap-0.5 mt-0.5">

                                            <span className={`w-1 h-1 sm:w-1.5 sm:h-1.5 rounded-full ${isSelected ? "bg-white" : "bg-emerald-600"}`}></span>

                                          </span>

                                        )}

                                        {isAbsent && (

                                          <span className="flex items-center gap-0.5 mt-0.5">

                                            <span className={`w-1 h-1 sm:w-1.5 sm:h-1.5 rounded-full ${isSelected ? "bg-white" : "bg-rose-600"}`}></span>

                                          </span>

                                        )}

                                        {isLeave && (

                                          <span className="flex items-center gap-0.5 mt-0.5">

                                            <span className={`w-1 h-1 sm:w-1.5 sm:h-1.5 rounded-full ${isSelected ? "bg-amber-950" : "bg-amber-600"}`}></span>

                                          </span>

                                        )}

                                        {isToday && !isPresent && !isAbsent && !isLeave && (

                                          <span className="absolute bottom-0.5 w-1 h-1 rounded-full bg-indigo-500"></span>

                                        )}

                                      </button>

                                    );

                                  })}

                                  {nextMonthDays.map(d => (

                                    <div key={`next-att-${d}`} className="h-6 sm:h-8.5 rounded-md sm:rounded-lg flex items-center justify-center text-[9px] sm:text-xs text-slate-300/80 font-medium select-none">

                                      {d}

                                    </div>

                                  ))}

                                </div>



                                {/* Calendar Legend & Footer */}

                                <div className="flex items-center justify-between pt-2 mt-2 border-t border-slate-200/70 text-[8.5px] sm:text-[10px] text-slate-500 font-medium flex-wrap gap-1.5 sm:gap-2">

                                  <div className="flex items-center gap-2 sm:gap-2.5 flex-wrap">

                                    <span className="flex items-center gap-1">

                                      <span className="w-2 h-2 sm:w-2.5 sm:h-2.5 rounded-xs sm:rounded bg-emerald-100 border border-emerald-300"></span>

                                      <span className="font-bold text-slate-700">Present</span>

                                    </span>

                                    <span className="flex items-center gap-1">

                                      <span className="w-2 h-2 sm:w-2.5 sm:h-2.5 rounded-xs sm:rounded bg-rose-100 border border-rose-300"></span>

                                      <span className="font-bold text-slate-700">Absent</span>

                                    </span>

                                    <span className="flex items-center gap-1">

                                      <span className="w-2 h-2 sm:w-2.5 sm:h-2.5 rounded-xs sm:rounded bg-amber-100 border border-amber-300"></span>

                                      <span className="font-bold text-slate-700">On Leave</span>

                                    </span>

                                    <span className="flex items-center gap-1">

                                      <span className="w-2 h-2 sm:w-2.5 sm:h-2.5 rounded-xs sm:rounded bg-emerald-500 ring-1 sm:ring-2 ring-emerald-600"></span>

                                      <span className="font-bold text-slate-700">Selected</span>

                                    </span>

                                  </div>

                                  <span className="text-[8px] sm:text-[9.5px] text-slate-400">

                                    Click any date above to view details below

                                  </span>

                                </div>

                              </div>



                              {/* 2. ATTENDANCE CARDS BELOW CALENDAR */}

                              <div className="space-y-2.5 pt-1">

                                <div className="flex items-center justify-between px-0.5 flex-wrap gap-1.5">

                                  <div className="flex items-center gap-2">

                                    <span className="text-xs font-black text-slate-800 flex items-center gap-1.5">

                                      <span>📍 Night Attendance for</span>

                                      <span className="px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-950 border border-emerald-300 font-extrabold">

                                        📅 {showMonthAttendance ? `${calMonthTitle} (All Month)` : (activeSelectedDate || "Selected Date")}

                                      </span>

                                    </span>

                                    <span className="text-[11px] font-bold text-slate-500">

                                      ({displayAttendances.length} {displayAttendances.length === 1 ? 'record' : 'records'})

                                    </span>

                                  </div>



                                  {(calMonthPresentCount + calMonthAbsentCount) > 0 && (

                                    <button

                                      type="button"

                                      onClick={() => setShowMonthAttendance(prev => !prev)}

                                      className="text-[10.5px] font-bold text-emerald-700 hover:text-emerald-900 hover:underline cursor-pointer flex items-center gap-1"

                                    >

                                      {showMonthAttendance ? "← Show Only Selected Date" : `View all records in ${calMonthTitle} →`}

                                    </button>

                                  )}

                                </div>



                                {displayAttendances.length > 0 ? (

                                  displayAttendances.map((att: any, idx: number) => renderAttendanceCard(att, idx))

                                ) : selectedDayInfo?.status === 'leave' && selectedDayInfo.leaveInfo ? (

                                  <div className="p-3.5 bg-amber-50/70 border border-amber-200 rounded-xl shadow-2xs">

                                    <div className="flex items-center justify-between mb-1.5">

                                      <span className="text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-md bg-amber-100 text-amber-900 border border-amber-300 flex items-center gap-1">

                                        🏠 Approved Home Leave

                                      </span>

                                      <span className="text-[10px] font-bold text-amber-800">

                                        Excused Absence (Away on Leave)

                                      </span>

                                    </div>

                                    <p className="text-[11px] text-slate-700 font-medium">

                                      <strong className="text-slate-900">Reason: </strong>{selectedDayInfo.leaveInfo.reason || "Home Leave"}

                                    </p>

                                    <p className="text-[10px] text-slate-500 mt-1">

                                      Student was outside campus under official leave from {selectedDayInfo.leaveInfo.checkOutIstDate || (selectedDayInfo.leaveInfo.fromDateTime ? formatDateDDMMYYYY(selectedDayInfo.leaveInfo.fromDateTime) : 'N/A')} to {selectedDayInfo.leaveInfo.checkInIstDate || (selectedDayInfo.leaveInfo.toDateTime ? formatDateDDMMYYYY(selectedDayInfo.leaveInfo.toDateTime) : 'N/A')}.

                                    </p>

                                  </div>

                                ) : (

                                  <div className="p-6 text-center bg-slate-50/70 border border-dashed border-slate-200 rounded-2xl">

                                    <span className="text-2xl block mb-1.5">🌙</span>

                                    <p className="text-xs font-bold text-slate-700">

                                      No night attendance log for {activeSelectedDate || "this date"}

                                    </p>

                                    <p className="text-[11px] text-slate-400 mt-0.5">

                                      Click any date on the calendar above to view attendance verification details.

                                    </p>

                                    {latestAttDateKey && latestAttDateKey !== activeSelectedDate && (

                                      <button

                                        type="button"

                                        onClick={handleJumpToLatest}

                                        className="mt-3 px-3.5 py-1.5 bg-emerald-500 hover:bg-emerald-600 text-white font-black rounded-lg text-xs transition-all cursor-pointer inline-flex items-center gap-1.5 shadow-xs"

                                      >

                                        <span>⚡ Jump to Latest Attendance ({latestAttDateKey})</span>

                                      </button>

                                    )}

                                  </div>

                                )}

                              </div>

                            </>

                          )}



                          {/* 3. LIST ALL VIEW */}

                          {studentAttendanceViewMode === "list" && (

                            <div className="space-y-3">

                              <div className="flex items-center justify-between px-1">

                                <p className="text-xs font-bold text-slate-600">

                                  Showing all {studentAttendances.length} night attendance logs recorded for this student.

                                </p>

                                <button

                                  type="button"

                                  onClick={() => setStudentAttendanceViewMode("calendar")}

                                  className="text-xs font-bold text-emerald-700 hover:text-emerald-900 hover:underline cursor-pointer"

                                >

                                  ← Switch back to Month Calendar

                                </button>

                              </div>

                              {studentAttendances.length === 0 ? (

                                <div className="p-6 text-center bg-slate-50/70 border border-dashed border-slate-200 rounded-2xl">

                                  <span className="text-2xl block mb-1.5">🌙</span>

                                  <p className="text-xs font-bold text-slate-700">No Attendance records found</p>

                                  <p className="text-[11px] text-slate-400 mt-0.5">This student has not marked any night roll-call attendance yet.</p>

                                </div>

                              ) : (

                                studentAttendances.map((att: any, idx: number) => renderAttendanceCard(att, idx))

                              )}

                            </div>

                          )}

                        </div>

                      );


}
