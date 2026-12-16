"use client";

import React from "react";
import { getActiveTenantSlug } from "@/lib/adminConstants";

interface AdminRoomsTabProps {
  currentTab: string;
  isWarden: boolean;
  authorizedHostels: any[];
  hostels: any[];
  students: any[];
  studentsLoading: boolean;
  permissions: any[];
  presentStudentIds: string[];
  presentStudentIdsToday: Set<string>;
  activeVisualHostel: string;
  setActiveVisualHostel: React.Dispatch<React.SetStateAction<string>>;
  selectedRoom: any;
  setSelectedRoom: React.Dispatch<React.SetStateAction<any>>;
  selectedRoomStudents: any[];
  setSelectedRoomStudents: React.Dispatch<React.SetStateAction<any[]>>;
  attendanceTimeSettings: any;
  visualRoomsData: any;
  handleProfileClick: (s: string) => void;
  handleUnmarkHomeLeave: (hleave: any) => void;
  openEditLeaveModalForStudent: (student: any, hleave: any) => void;
  openHomeLeaveModal: (student: any) => void;
  getRoomStatusClass: (roommates: any[]) => any;
  getRoommateStatus: (student: any) => any;
  formatToDDMMYYYY: (d: any, time?: boolean) => string;
  showAttendanceStatusUntilMidnight: boolean;
  showFlashingBlueDot?: boolean;
}

export default function AdminRoomsTab({
  currentTab,
  isWarden,
  authorizedHostels,
  hostels,
  students,
  studentsLoading,
  permissions,
  presentStudentIds,
  presentStudentIdsToday,
  activeVisualHostel,
  setActiveVisualHostel,
  selectedRoom,
  setSelectedRoom,
  selectedRoomStudents,
  setSelectedRoomStudents,
  attendanceTimeSettings,
  visualRoomsData,
  handleProfileClick,
  handleUnmarkHomeLeave,
  openEditLeaveModalForStudent,
  openHomeLeaveModal,
  getRoomStatusClass,
  getRoommateStatus,
  formatToDDMMYYYY,
  showAttendanceStatusUntilMidnight,
  showFlashingBlueDot = false,
}: AdminRoomsTabProps) {
  return (
              <div className={currentTab === 'rooms' ? 'block space-y-2 sm:space-y-6' : 'hidden'}>

                  <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-1 sm:gap-4">

                    <div>

                      <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap">

                        <h2 className="text-xs sm:text-sm md:text-sm font-bold text-foreground tracking-tight leading-snug">Warden Visual Room Grid</h2>

                        {showAttendanceStatusUntilMidnight && (

                          <span className="flex items-center gap-1 sm:gap-1.5 px-1.5 sm:px-2 py-0.5 rounded-full bg-blue-50 text-blue-600 border border-blue-100 text-[8px] sm:text-[10px] font-bold animate-pulse shrink-0">

                            <span className="w-1 h-1 sm:w-1.5 sm:h-1.5 rounded-full bg-blue-600" />

                            Live Night Attendance

                          </span>

                        )}

                      </div>

                      <p className="text-[10px] sm:text-sm text-secondary leading-tight mt-0.5 sm:mt-1">Monitor room occupancy and roommate statuses visually</p>

                    </div>

                    {/* Hostel Filter Dropdown - Centered on Mobile, Sized like Floor Badges */}

                    <div className="w-full md:w-auto flex items-center justify-center md:justify-end gap-1.5 sm:gap-2 mt-0.5 sm:mt-0">

                      <label className="text-[9px] sm:text-xs font-bold text-slate-500 uppercase tracking-tight whitespace-nowrap">Select Hostel:</label>

                      <select

                        value={activeVisualHostel}

                        onChange={e => {

                          const val = e.target.value;

                          setActiveVisualHostel(val);

                          if (typeof window !== "undefined") {

                            localStorage.setItem(`hosteleaze_active_visual_hostel_${getActiveTenantSlug()}`, val);

                          }

                        }}

                        className="h-6 sm:h-9 px-2 sm:px-3 py-0.5 rounded sm:rounded-lg border border-slate-300 bg-white text-foreground text-[8.5px] sm:text-xs focus:outline-none focus:border-blue-500 font-bold shadow-2xs cursor-pointer"

                      >

                        {isWarden ? (

                          authorizedHostels.map(h => <option key={h} value={h.toUpperCase()}>{h.toUpperCase()}</option>)

                        ) : (

                          hostels.map(h => <option key={h.name} value={h.name.toUpperCase()}>{h.name.toUpperCase()}</option>)

                        )}

                      </select>

                    </div>

                  </div>



                  {studentsLoading && students.length === 0 ? (

                    <div className="text-center py-16 bg-slate-50/80 rounded-2xl border border-slate-200/80 space-y-3">

                      <div className="inline-block w-7 h-7 border-3 border-blue-600 border-t-transparent rounded-full animate-spin" />

                      <p className="text-xs font-bold text-slate-500 uppercase tracking-wider">

                        Loading visual rooms & students for {activeVisualHostel || "hostel"}...

                      </p>

                    </div>

                  ) : visualRoomsData.length === 0 ? (

                    <div className="text-center py-12 bg-slate-50 rounded-2xl border border-slate-100 font-bold text-slate-400">

                      {activeVisualHostel
                        ? `No rooms found for ${activeVisualHostel}. Make sure students are registered in this hostel.`
                        : 'No hostels configured yet. Click "Manage Hostels" to add one.'}

                    </div>

                  ) : (

                    <div className="space-y-8">

                      {visualRoomsData.map(({ floorName, rooms }) => {

                        const totalStudentsOnFloor = rooms.reduce((acc, r) => acc + r.roommates.length, 0);

                        const overdueStudentsOnFloor = rooms.reduce((acc, r) => acc + r.roommates.filter(s => getRoommateStatus(s) === 'overdue').length, 0);

                        const hasOverdueOnFloor = overdueStudentsOnFloor > 0;

                        return (

                          <div key={floorName} className="space-y-3">

                            <h3 className="text-xs md:text-sm font-black text-slate-500 uppercase tracking-wider border-b border-slate-100 pb-2 flex items-center gap-1.5 md:gap-2.5 flex-nowrap overflow-x-auto">

                              <span className="shrink-0 whitespace-nowrap">🏢 {floorName}</span>

                              <span className="text-[8.5px] md:text-xs bg-slate-100 text-slate-600 px-1.5 py-0.5 md:px-2.5 md:py-1 rounded md:rounded-md font-bold border border-slate-200 shrink-0 whitespace-nowrap">

                                {rooms.length} {rooms.length === 1 ? 'Room' : 'Rooms'}

                              </span>

                              <span className="text-[8.5px] md:text-xs bg-blue-50 text-blue-700 px-1.5 py-0.5 md:px-2.5 md:py-1 rounded md:rounded-md font-bold border border-blue-200 shrink-0 whitespace-nowrap">

                                {totalStudentsOnFloor} {totalStudentsOnFloor === 1 ? 'Student' : 'Students'}

                              </span>

                              {hasOverdueOnFloor && (

                                <span className="text-[8.5px] md:text-xs bg-red-50 text-red-700 border border-red-200 px-1.5 py-0.5 md:px-2.5 md:py-1 rounded md:rounded-md font-black flex items-center gap-1 md:gap-1.5 shrink-0 whitespace-nowrap animate-in fade-in shadow-2xs">

                                  <span className="w-1.5 h-1.5 md:w-2 md:h-2 rounded-full bg-red-600 animate-fast-blink shrink-0 ring-1 ring-red-400" />

                                  <span>{overdueStudentsOnFloor > 0 ? `${overdueStudentsOnFloor} ` : ''}Overdue (🚨)</span>

                                </span>

                              )}

                            </h3>



                            {/* 🏷️ Visual Floor Legend Bar */}

                            <div className="bg-slate-50/90 border border-slate-200/80 rounded-xl px-2.5 py-1.5 md:px-4 md:py-2.5 flex flex-wrap items-center justify-between gap-y-1.5 gap-x-3 text-[10px] md:text-xs text-slate-600 shadow-2xs">

                              {/* Left: Location Indicators */}

                              <div className="flex flex-wrap items-center gap-2 md:gap-4">

                                <span className="font-extrabold text-slate-400 uppercase tracking-wider text-[8.5px] md:text-[11px]">Movement:</span>

                                <div className="flex items-center gap-1.5 md:gap-2">

                                  <span className="w-2.5 h-2.5 md:w-3.5 md:h-3.5 rounded-full bg-green-500 shrink-0 shadow-2xs border border-white" />

                                  <span className="font-bold text-slate-700 text-[10px] md:text-xs">Inside (IN)</span>

                                </div>

                                <div className="flex items-center gap-1.5 md:gap-2">

                                  <span className="w-2.5 h-2.5 md:w-3.5 md:h-3.5 rounded-full bg-purple-600 shrink-0 shadow-2xs border border-white" />

                                  <span className="font-bold text-purple-700 text-[10px] md:text-xs">Home Leave</span>

                                </div>

                                <div className="flex items-center gap-1.5 md:gap-2">

                                  <span className="w-2.5 h-2.5 md:w-3.5 md:h-3.5 rounded-full bg-yellow-500 shrink-0 shadow-2xs border border-white" />

                                  <span className="font-bold text-yellow-800 text-[10px] md:text-xs">Gate-Pass</span>

                                </div>

                              </div>



                              {/* Right: Attendance Indicators - Visible from start time until midnight */}

                              {showAttendanceStatusUntilMidnight ? (

                                <div className="flex items-center gap-2 md:gap-3 border-t md:border-t-0 md:border-l border-slate-200 md:pl-3 pt-1 md:pt-0 animate-in fade-in">

                                  <span className="font-extrabold text-slate-400 uppercase tracking-wider text-[8.5px] md:text-[11px]">Attendance (Live):</span>

                                  <div className="flex items-center gap-1.5 md:gap-2">

                                    <span className="w-2.5 h-2.5 md:w-3.5 md:h-3.5 rounded-full border-2 border-blue-600 bg-blue-500 shrink-0 shadow-2xs" />

                                    <span className="font-bold text-blue-700 text-[10px] md:text-xs">Marked</span>

                                  </div>

                                  <div className="flex items-center gap-1.5 md:gap-2">

                                    <span className="w-2.5 h-2.5 md:w-3.5 md:h-3.5 rounded-full border-2 border-red-500 bg-red-50/40 shrink-0 shadow-2xs" />

                                    <span className="font-bold text-red-600 text-[10px] md:text-xs">Pending</span>

                                  </div>

                                </div>

                              ) : (

                                <div className="flex items-center gap-1.5 border-t md:border-t-0 md:border-l border-slate-200 md:pl-3 pt-1 md:pt-0 text-slate-500 text-[10px] md:text-xs">

                                  <span className="font-semibold">

                                    🌙 Attendance Window: <strong className="text-slate-700 font-bold">{attendanceTimeSettings.startTime || "21:00"} – {attendanceTimeSettings.endTime || "22:00"}</strong>

                                  </span>

                                </div>

                              )}

                            </div>



                            <div className="grid grid-cols-4 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-10 gap-1.5 md:gap-3 lg:gap-2">

                              {rooms.map(({ roomNumber, roommates }) => {

                                const style = getRoomStatusClass(roommates);

                                return (

                                  <button

                                    key={roomNumber}

                                    onClick={() => {

                                      setSelectedRoom(roomNumber);

                                      setSelectedRoomStudents(roommates);

                                    }}

                                    className={`p-1 md:p-1.5 rounded-lg border md:border-2 text-left transition-all ${style.bg} ${style.border} active:scale-95 flex items-center min-h-[36px] md:min-h-[48px] lg:min-h-[42px] shadow-sm relative overflow-hidden`}

                                  >

                                    {/* Segmented color bar indicator on top (per student status) */}

                                    <div className="absolute top-0 left-0 right-0 h-0.5 md:h-1 flex">

                                      {roommates.length > 0 ? (

                                        roommates.map((r, i) => {

                                          const rStatus = getRoommateStatus(r);

                                          const isOverdue = rStatus === 'overdue';

                                          const segColor = rStatus === 'in' ? '#10b981' : rStatus === 'hleave' ? '#9333ea' : isOverdue ? '#dc2626' : '#eab308';

                                          return (

                                            <div

                                              key={r.id || i}

                                              className={`flex-1 h-full border-r border-white/40 last:border-r-0 ${isOverdue ? 'animate-fast-blink bg-red-600 ring-1 ring-red-500 shadow-[0_0_8px_rgba(220,38,38,0.9)]' : ''}`}

                                              style={{ backgroundColor: segColor }}

                                              title={`${r.name}: ${rStatus === 'in' ? 'IN' : rStatus === 'hleave' ? 'HOME-LEAVE' : isOverdue ? '🚨 OVERDUE (NOT RETURNED)' : 'GATE-PASS'}`}

                                            />

                                          );

                                        })

                                      ) : (

                                        <div className="flex-1 h-full" style={{ backgroundColor: style.color }} />

                                      )}

                                    </div>

                                    

                                    {/* Left Side: Room number & Bed count */}

                                    <div className="flex flex-col shrink-0 pr-1.5 md:pr-2.5 lg:pr-1.5 border-r border-slate-200/80 min-w-[28px] md:min-w-[40px] lg:min-w-[30px] text-center justify-center">

                                      <span className={`text-[9px] sm:text-xs md:text-sm lg:text-xs font-black truncate leading-none ${style.text}`} title={roomNumber}>

                                        {roomNumber}

                                      </span>

                                      <span className="text-[6.5px] sm:text-[9px] md:text-[10px] lg:text-[8.5px] text-slate-400 font-extrabold tracking-tight mt-0.5 md:mt-1 leading-none uppercase">

                                        {roommates.length}BED

                                      </span>

                                    </div>



                                    {/* Right Side: Circular Avatars & Attendance Dot */}

                                    <div className="flex-1 pl-1.5 md:pl-2.5 lg:pl-1.5 flex flex-wrap items-center gap-0.5 md:gap-1 lg:gap-0.5 min-w-0">

                                      {roommates.map((r, i) => {

                                        const rStatus = getRoommateStatus(r);

                                        const isOverdue = rStatus === 'overdue';

                                        const studentIdStr = (r.id || r._id || "")?.toString();

                                        const hasMarkedAttendance = studentIdStr ? (presentStudentIdsToday.has(studentIdStr) || presentStudentIds.includes(studentIdStr)) : false;

                                        return (

                                          <div key={r.id || i} className="flex flex-col items-center gap-0.5 shrink-0 relative">

                                            <div

                                              className={`w-2.5 h-2.5 md:w-3.5 md:h-3.5 lg:w-3 lg:h-3 rounded-full flex items-center justify-center border border-white text-[5px] md:text-[7px] lg:text-[6.5px] font-black text-white shrink-0 ${

                                                rStatus === 'in' ? 'bg-green-500' :

                                                rStatus === 'hleave' ? 'bg-purple-600' :

                                                isOverdue ? 'bg-red-600 animate-fast-blink ring-2 ring-red-400 shadow-sm' : 'bg-yellow-500'

                                              }`}

                                              title={`${r.name}: ${rStatus === 'in' ? 'IN' : rStatus === 'hleave' ? '🟣 HOME-LEAVE' : isOverdue ? '🚨 OVERDUE (NOT RETURNED)' : 'GATE-PASS'}`}

                                            >

                                              {r.name.slice(0, 1).toUpperCase()}

                                            </div>

                                            {/* Attendance Indicator: Visible from start time until midnight (12:00 AM) */}

                                            {showAttendanceStatusUntilMidnight && (

                                              hasMarkedAttendance ? (

                                                <span 

                                                  className="w-2 h-2 md:w-2.5 md:h-2.5 lg:w-2 lg:h-2 rounded-full border-2 border-blue-600 bg-blue-500 shrink-0 shadow-2xs animate-pulse"

                                                  title={`${r.name}: Night Attendance Marked`}

                                                />

                                              ) : (

                                                <span 

                                                  className="w-2 h-2 md:w-2.5 md:h-2.5 lg:w-2 lg:h-2 rounded-full border-2 border-red-500 bg-red-50/40 shrink-0 shadow-2xs animate-pulse"

                                                  title={`${r.name}: Night Attendance Pending`}

                                                />

                                              )

                                            )}

                                          </div>

                                        );

                                      })}

                                    </div>

                                  </button>

                                );

                              })}

                            </div>

                          </div>

                        );

                      })}

                    </div>

                  )}



                  {/* Room Details Modal */}

                  {selectedRoom && (

                    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/40 backdrop-blur-sm animate-in fade-in duration-200">

                      <div className="bg-white w-full max-w-lg sm:max-w-2xl md:max-w-3xl rounded-3xl p-4 sm:p-7 shadow-2xl relative animate-in zoom-in-95 duration-200 border border-slate-100">

                        <button

                          onClick={() => setSelectedRoom(null)}

                          className="absolute top-4 right-4 sm:top-5 sm:right-5 w-8 h-8 flex items-center justify-center rounded-full bg-slate-100 text-slate-400 hover:bg-slate-200 hover:text-slate-600 transition-colors"

                        >

                          ✕

                        </button>



                        <div className="mb-3 sm:mb-5">

                          <h3 className="text-lg sm:text-xl font-black text-slate-800 flex items-center gap-2">

                            <span>🔑 Room {selectedRoom}</span>

                            <span className="text-xs font-bold text-slate-400 uppercase tracking-widest">({activeVisualHostel})</span>

                          </h3>

                          <p className="text-[11px] sm:text-xs text-slate-500 font-bold mt-0.5 sm:mt-1">Occupancy Details & Roommate Contact Cards</p>

                        </div>



                        {/* Overdue Room Alert Banner */}

                        {selectedRoomStudents.some(s => getRoommateStatus(s) === 'overdue') && (

                          <div className="mb-3 p-2.5 sm:p-3 bg-red-50 border-2 border-red-200 rounded-2xl flex items-center gap-2.5 animate-pulse shadow-xs">

                            <span className="text-xl sm:text-2xl shrink-0">🚨</span>

                            <div className="min-w-0 flex-1">

                              <p className="text-[11px] sm:text-xs font-black text-red-700 uppercase tracking-tight">Overdue Student Alert</p>

                              <p className="text-[9px] sm:text-[10px] text-red-600 font-bold">1 or more students in this room have not returned on their scheduled date.</p>

                            </div>

                          </div>

                        )}



                        <div className="space-y-3 max-h-[80vh] sm:max-h-none overflow-y-auto pr-0.5 no-scrollbar">

                          {selectedRoomStudents.map(student => {

                            const rStatus = getRoommateStatus(student);

                            const isOverdue = rStatus === 'overdue';

                            const studentIdStr = (student.id || student._id || "")?.toString();

                            const hasMarkedAttendance = studentIdStr ? (presentStudentIdsToday.has(studentIdStr) || presentStudentIds.includes(studentIdStr)) : false;



                            const isHomeLeave = rStatus === 'hleave' || isOverdue;



                            // Find linked permission ONLY if student is currently on Home-Leave

                            const studentPermission = isHomeLeave ? permissions.find((p: any) => {

                              const isAllowed = p.status === 'allowed' || ((p.wardenStatus === 'allowed' || p.wardenStatus === 'approved' || p.deanStatus === 'allowed' || p.deanStatus === 'approved') && p.status !== 'completed' && p.status !== 'cancelled' && p.status !== 'rejected');

                              if (!isAllowed) return false;

                              const pSid = typeof p.studentId === 'object' ? (p.studentId?._id || p.studentId?.id) : p.studentId;

                              if (pSid && studentIdStr && pSid.toString() === studentIdStr) return true;

                              if (p.registrationId && student.registrationId && p.registrationId === student.registrationId) return true;

                              if (p.name && student.name && p.name.trim().toLowerCase() === student.name.trim().toLowerCase()) return true;

                              return false;

                            }) : null;



                            const leaveFrom = isHomeLeave

                              ? (studentPermission?.fromDateTime || student.leaveFrom || student.dynamicFields?.leaveFrom || (student.checkOutIstDate ? `${student.checkOutIstDate} ${student.checkOutIstTime || ''}` : student.checkOutTime))

                              : (student.checkOutIstDate ? `${student.checkOutIstDate} ${student.checkOutIstTime || ''}` : student.checkOutTime);



                            const leaveTo = isHomeLeave

                              ? (studentPermission?.toDateTime || student.leaveTo || student.dynamicFields?.leaveTo || (student as any).toDateTime || (student as any).expectedReturnDate || (student as any).expectedReturnIstDate || null)

                              : null;



                            const leaveReason = isHomeLeave

                              ? (studentPermission?.reason || student.leaveReason || student.dynamicFields?.leaveReason || null)

                              : null;



                            return (

                              <div key={student.id || student._id || student.registrationId || student.name} className={`p-2.5 sm:p-3.5 rounded-2xl border flex flex-col gap-2 transition-all shadow-xs ${

                                isOverdue ? 'bg-red-50/70 border-red-200 hover:border-red-300' : 'bg-slate-50 border-slate-200/80 hover:border-slate-300'

                              }`}>

                                {/* Row 1: Student Identity (Left) + Leave Details Box (Right, Auto-Adjustable) */}

                                <div className="flex items-start justify-between gap-2 min-w-0 w-full">

                                  {/* Left: Avatar + Name + Reg ID + ERP ID */}

                                  <div className="flex items-center gap-2 shrink-0 min-w-0 max-w-[48%] sm:max-w-[260px]">

                                    {/* Avatar */}

                                    <div 

                                      onClick={() => handleProfileClick((student._id || student.id)?.toString())}

                                      className={`w-9 h-9 sm:w-11 sm:h-11 rounded-xl text-white flex items-center justify-center font-black text-[11px] sm:text-xs shadow-sm overflow-hidden shrink-0 border border-slate-200 cursor-pointer hover:opacity-85 transition-opacity ${

                                        isOverdue ? 'bg-gradient-to-br from-red-500 to-rose-600 ring-2 ring-red-300 animate-pulse' : 'bg-gradient-to-br from-blue-500 to-indigo-600'

                                      }`}

                                      title={`Click to view ${student.name}'s details`}

                                    >

                                      {student.profilePicture ? (

                                        <img src={student.profilePicture} alt={student.name} className="w-full h-full object-cover" />

                                      ) : (

                                        student.name.slice(0, 2).toUpperCase()

                                      )}

                                    </div>



                                    {/* Identity Info */}

                                    <div className="min-w-0 flex-1">

                                      <h4 

                                        onClick={() => handleProfileClick((student._id || student.id)?.toString())}

                                        className="font-bold text-slate-800 text-[11px] sm:text-xs leading-snug break-words cursor-pointer hover:text-blue-600 hover:underline transition-colors" 

                                        title={`Click to view ${student.name}'s details`}

                                      >

                                        <span>{student.name}</span>

                                        {showFlashingBlueDot ? (

                                          hasMarkedAttendance ? (

                                            <span className="inline-block w-2 h-2 bg-blue-600 rounded-full animate-pulse shrink-0 ml-1 align-middle shadow-xs" title="Night Attendance Marked" />

                                          ) : (

                                            <span className="inline-block w-2 h-2 bg-red-500 rounded-full animate-pulse shrink-0 ml-1 align-middle shadow-xs" title="Night Attendance Not Marked" />

                                          )

                                        ) : (

                                          hasMarkedAttendance && (

                                            <span className="inline-block w-2 h-2 bg-blue-600 rounded-full shrink-0 ml-1 align-middle shadow-xs" title="Night Attendance Marked" />

                                          )

                                        )}

                                      </h4>

                                      <p className="text-[7.5px] sm:text-[9px] font-bold text-slate-400 tracking-tight leading-tight mt-0.5 whitespace-nowrap">

                                        REG ID: {student.registrationId || "N/A"}

                                      </p>

                                      <p className="text-[7.5px] sm:text-[9px] font-bold text-slate-400 tracking-tight leading-tight mt-0.5 whitespace-nowrap">

                                        ERP ID: {student.erpInformation || "N/A"}

                                      </p>

                                    </div>

                                  </div>



                                  {/* Right: Leave Details Box (Auto-adjustable / expands smoothly to fill gap) */}

                                  {(isHomeLeave || rStatus === 'gpass') && (

                                    <div className={`flex-1 min-w-0 px-2 py-1 sm:px-3 sm:py-1.5 rounded-md text-left shadow-2xs ${

                                      isOverdue 

                                        ? 'bg-red-50/95 border border-red-300 ring-1 ring-red-200' 

                                        : isHomeLeave

                                        ? 'bg-purple-50/90 border border-purple-200/90'

                                        : 'bg-yellow-50/90 border border-yellow-200/90'

                                    }`}>

                                      <div className="flex flex-col gap-0.5 text-[8px] sm:text-[9.5px]">

                                        <div className="flex items-center gap-1 leading-tight">

                                          <span className="text-slate-500 font-bold shrink-0 text-[7.5px] sm:text-[9px]">Out:</span>

                                          <span className={`font-bold flex items-center gap-0.5 truncate ${isOverdue ? 'text-red-700' : isHomeLeave ? 'text-purple-700' : 'text-yellow-800'}`}>

                                            <span className="text-[9px]">📅</span>

                                            <span>{formatToDDMMYYYY(leaveFrom, true) || "Active"}</span>

                                          </span>

                                        </div>

                                        {isHomeLeave && leaveTo && (

                                          <div className="flex items-center gap-1 leading-tight">

                                            <span className={`${isOverdue ? 'text-red-600 font-black' : 'text-slate-500 font-bold'} shrink-0 text-[7.5px] sm:text-[9px]`}>

                                              {isOverdue ? '🚨 Overdue:' : 'Return:'}

                                            </span>

                                            <span className={`font-black truncate ${isOverdue ? 'text-red-700 underline' : isHomeLeave ? 'text-purple-700' : 'text-yellow-800'}`}>

                                              <span className="text-[9px]">📅</span>

                                              <span>{formatToDDMMYYYY(leaveTo, true)}</span>

                                            </span>

                                          </div>

                                        )}

                                        {isHomeLeave && leaveReason && (

                                          <p className="text-[7.5px] sm:text-[9px] text-slate-600 font-medium italic mt-0.5 truncate w-full" title={leaveReason}>

                                            &ldquo;{leaveReason}&rdquo;

                                          </p>

                                        )}

                                      </div>

                                    </div>

                                  )}

                                </div>



                                {/* Row 2: Status & Action Buttons (Left) + Contact Icons (Right, straight single horizontal line) */}

                                <div className="flex items-center justify-between gap-1 sm:gap-2 pt-1 border-t border-slate-100/90 flex-nowrap w-full">

                                  {/* Left: Status Badge & Action Buttons */}

                                  <div className="flex items-center gap-1 sm:gap-1.5 flex-nowrap shrink-0 min-w-0">

                                    <span className={`px-1.5 py-0.5 rounded-md text-[7px] sm:text-[7.5px] font-black uppercase tracking-wider shrink-0 ${

                                      rStatus === 'in' ? 'bg-green-100 text-green-700' :

                                      rStatus === 'hleave' ? 'bg-purple-100 text-purple-700 border border-purple-200' :

                                      isOverdue ? 'bg-red-100 text-red-700 ring-1 ring-red-300 animate-pulse' :

                                      'bg-yellow-100 text-yellow-800'

                                    }`}>

                                      {rStatus === 'in' ? '🟢 IN' :

                                       rStatus === 'hleave' ? '🟣 H-LEAVE' :

                                       isOverdue ? '🚨 OVERDUE' : '🟡 G-PASS'}

                                    </span>



                                    {/* Direct Home-Leave / Mark Returned / Convert Outing Action Button */}

                                    {rStatus === 'in' ? (

                                      <button

                                        onClick={() => openHomeLeaveModal(student)}

                                        className="px-1.5 py-0.5 rounded-md text-[7px] sm:text-[7.5px] font-black uppercase tracking-wider bg-amber-50 text-amber-700 hover:bg-amber-100 border border-amber-200 transition-all flex items-center gap-0.5 shadow-xs active:scale-95 cursor-pointer shrink-0"

                                        title="Mark Student on Home-Leave"

                                      >

                                        <span>🏠</span> Mark as HOME-LEAVE

                                      </button>

                                    ) : rStatus === 'hleave' || isOverdue ? (

                                      <button

                                        onClick={() => handleUnmarkHomeLeave(student)}

                                        className={`px-1.5 py-0.5 rounded-md text-[7px] sm:text-[7.5px] font-black uppercase tracking-wider transition-all flex items-center gap-0.5 shadow-xs active:scale-95 cursor-pointer shrink-0 ${

                                          isOverdue

                                            ? 'bg-red-600 text-white hover:bg-red-700 border border-red-700'

                                            : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-200'

                                        }`}

                                        title="Unmark Home-Leave / Mark as Returned"

                                      >

                                        <span>{isOverdue ? '✅' : '🟢'}</span> {isOverdue ? 'CHECK-IN' : 'UNMARK LEAVE'}

                                      </button>

                                    ) : (

                                      <button

                                        onClick={() => openHomeLeaveModal(student)}

                                        className="px-1.5 py-0.5 rounded-md text-[7px] sm:text-[7.5px] font-black uppercase tracking-wider bg-amber-50 text-amber-700 hover:bg-amber-100 border border-amber-200 transition-all flex items-center gap-0.5 shadow-xs active:scale-95 cursor-pointer shrink-0"

                                        title="Convert Active Gatepass Outing to Home-Leave"

                                      >

                                        <span>🏠</span> Mark as HOME-LEAVE

                                      </button>

                                    )}



                                    {/* ✏️ EDIT LEAVE Button - in single clean horizontal line */}

                                    {(isHomeLeave || studentPermission) && (

                                      <button

                                        onClick={() => openEditLeaveModalForStudent(student, studentPermission)}

                                        className="px-1.5 py-0.5 rounded-md text-[7px] sm:text-[7.5px] font-black uppercase tracking-wider bg-blue-50 text-blue-700 hover:bg-blue-100 border border-blue-200 transition-all flex items-center gap-0.5 shadow-xs active:scale-95 cursor-pointer shrink-0"

                                        title="Edit Leave Dates / Extend Return Date"

                                      >

                                        <span>✏️</span> EDIT LEAVE

                                      </button>

                                    )}

                                  </div>



                                  {/* Right: Contact Icons (Smaller, compact, straight horizontal line) */}

                                  <div className="flex items-center gap-1 shrink-0 ml-auto flex-nowrap">

                                    <a

                                      href={`tel:${student.phoneNumber}`}

                                      className="w-5 h-5 sm:w-6 sm:h-6 flex items-center justify-center bg-white border border-slate-200 text-slate-600 rounded-md hover:bg-slate-50 transition-colors shadow-2xs text-[9px] sm:text-[10px]"

                                      title="Call Student"

                                    >

                                      📞

                                    </a>

                                    {student.fatherNumber && (

                                      <a

                                        href={`tel:${student.fatherNumber}`}

                                        className="w-5 h-5 sm:w-6 sm:h-6 flex items-center justify-center bg-white border border-slate-200 text-slate-600 rounded-md hover:bg-slate-50 transition-colors shadow-2xs text-[9px] sm:text-[10px]"

                                        title={`Call Parent: ${student.fatherName || "Father"}`}

                                      >

                                        👨‍👩‍👦

                                      </a>

                                    )}

                                    <a

                                      href={`https://wa.me/${student.phoneNumber}`}

                                      target="_blank"

                                      rel="noopener noreferrer"

                                      className="w-5 h-5 sm:w-6 sm:h-6 flex items-center justify-center bg-emerald-50 border border-emerald-100 text-emerald-600 rounded-md hover:bg-emerald-100/50 transition-colors shadow-2xs text-[9px] sm:text-[10px]"

                                      title="WhatsApp Student"

                                    >

                                      💬

                                    </a>

                                  </div>

                                </div>

                              </div>

                            );

                          })}

                        </div>

                      </div>

                    </div>

                  )}

              </div>
  );
}
