"use client";

import React, { useMemo } from "react";
import { getOutingBadgeMeta } from "@/lib/leaveRules";
import { getBirthdayFirstName, isBirthdayToday } from "@/lib/birthday";

interface AdminAllStudentsViewProps {
  setShowAllStudents: React.Dispatch<React.SetStateAction<boolean>>;
  setSearchQuery: React.Dispatch<React.SetStateAction<string>>;
  searchQuery: string;
  hostels: any[];
  hostelFilter: string;
  setHostelFilter: React.Dispatch<React.SetStateAction<string>>;
  floorFilter: string;
  setFloorFilter: React.Dispatch<React.SetStateAction<string>>;
  roomFilter: string;
  setRoomFilter: React.Dispatch<React.SetStateAction<string>>;
  statusFilter: string;
  setStatusFilter: React.Dispatch<React.SetStateAction<"all" | "in" | "out">>;
  collegeFilter: string;
  setCollegeFilter: React.Dispatch<React.SetStateAction<string>>;
  branchFilter: string;
  setBranchFilter: React.Dispatch<React.SetStateAction<string>>;
  semesterFilter: string;
  setSemesterFilter: React.Dispatch<React.SetStateAction<string>>;
  sectionFilter: string;
  setSectionFilter: React.Dispatch<React.SetStateAction<string>>;
  isListExpanded: boolean;
  setIsListExpanded: React.Dispatch<React.SetStateAction<boolean>>;
  selectedStudentIds: string[];
  setSelectedStudentIds: React.Dispatch<React.SetStateAction<string[]>>;
  students: any[];
  studentsLoading: boolean;
  isWarden: boolean;
  authorizedHostels: any[];
  permissions: any[];
  presentStudentIds: string[];
  allowBulkStudentUpdates: boolean;
  enableManualAttendance: boolean;
  isBulkMarking: boolean;
  filter: any;
  filteredStudents: any[];
  dropdownFilteredStudents: any[];
  statusCounts: any;
  availableFloors: string[];
  availableRooms: string[];
  totalHostelStudents: any[];
  exportToExcel: () => void;
  handleProfileClick: (s: any) => void;
  handleBulkManualToggle: (ids: string[]) => Promise<void> | void;
  handleMarkBulkAttendance: (ids: string[]) => void;
  handleUnmarkBulkAttendance: (ids: string[]) => void;
  setBulkStudentsEditList: React.Dispatch<React.SetStateAction<any[]>>;
  setShowBulkUpdateModal: React.Dispatch<React.SetStateAction<boolean>>;
  formatHostelDisplay: (name: string) => string;
  getHostelCategory: (name: string) => string | null;
  getInitials: (name: string) => string;
  normalizeFloorName: (f: string) => string;
  handleLogout: () => void;
}

export default function AdminAllStudentsView({
  setShowAllStudents,
  setSearchQuery,
  searchQuery,
  hostels,
  hostelFilter,
  setHostelFilter,
  floorFilter,
  setFloorFilter,
  roomFilter,
  setRoomFilter,
  statusFilter,
  setStatusFilter,
  collegeFilter,
  setCollegeFilter,
  branchFilter,
  setBranchFilter,
  semesterFilter,
  setSemesterFilter,
  sectionFilter,
  setSectionFilter,
  isListExpanded,
  setIsListExpanded,
  selectedStudentIds,
  setSelectedStudentIds,
  students,
  studentsLoading,
  isWarden,
  authorizedHostels,
  permissions,
  presentStudentIds,
  allowBulkStudentUpdates,
  enableManualAttendance,
  isBulkMarking,
  filter,
  filteredStudents,
  dropdownFilteredStudents,
  statusCounts,
  availableFloors,
  availableRooms,
  totalHostelStudents,
  exportToExcel,
  handleProfileClick,
  handleBulkManualToggle,
  handleMarkBulkAttendance,
  handleUnmarkBulkAttendance,
  setBulkStudentsEditList,
  setShowBulkUpdateModal,
  formatHostelDisplay,
  getHostelCategory,
  getInitials,
  normalizeFloorName,
  handleLogout,
}: AdminAllStudentsViewProps) {
  const permissionsByStudentId = useMemo(() => {
    const map = new Map<string, any[]>();
    for (const p of permissions) {
      if (!p?.studentId) continue;
      const sid = typeof p.studentId === "object" ? p.studentId._id : p.studentId;
      if (!sid) continue;
      const key = String(sid);
      const list = map.get(key);
      if (list) list.push(p);
      else map.set(key, [p]);
    }
    return map;
  }, [permissions]);

  return (
            <>

              <div className="flex items-center justify-between">

                <div className="flex items-center gap-4">

                  <button

                    onClick={() => {

                      setShowAllStudents(false);

                      setSearchQuery("");

                      setHostelFilter("all");

                      setFloorFilter("all");

                      setRoomFilter("all");

                      setStatusFilter("all");

                      setCollegeFilter("all");

                      setBranchFilter("all");

                      setSemesterFilter("all");

                      setSectionFilter("all");

                      setSelectedStudentIds([]);

                    }}

                    className="w-10 h-10 rounded-full border border-solid border-[#9CA3AF] bg-white text-foreground flex items-center justify-center transition-colors hover:bg-filler flex-shrink-0"

                  >

                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">

                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />

                    </svg>

                  </button>

                  <div>

                    <h1 className="text-xs sm:text-sm md:text-sm font-bold text-foreground tracking-tight leading-snug">All Students</h1>

                    <p className="mt-1 md:mt-2 text-sm text-secondary">View and search all students</p>

                  </div>

                </div>

                <button

                  onClick={handleLogout}

                  className="lg:hidden px-4 py-2 rounded-xl border border-solid border-gray-100 bg-white text-foreground text-[10px] font-black uppercase tracking-tight shadow-sm active:scale-95 transition-all flex items-center gap-2"

                >

                  LOGOUT

                  <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">

                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />

                  </svg>

                </button>

              </div>



              <div className="space-y-4">

                <div className="relative">

                  <div className="absolute left-3 top-1/2 transform -translate-y-1/2">

                    <svg className="w-5 h-5 text-secondary" fill="none" stroke="currentColor" viewBox="0 0 24 24">

                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />

                    </svg>

                  </div>

                  <input

                    type="text"

                    placeholder="Search anything... (name, phone, parent, district, room, etc.)"

                    value={searchQuery}

                    onChange={(e) => setSearchQuery(e.target.value)}

                    className="w-full pl-10 pr-4 py-3 rounded-lg border border-solid border-[#9CA3AF] bg-white text-foreground placeholder:text-secondary focus:outline-none focus:border-foreground"

                  />

                </div>

                <div className="grid grid-cols-3 lg:grid-cols-6 gap-2 md:gap-3">

                  <div>

                    <label className="block text-xs font-medium text-secondary mb-1.5">College Name</label>

                    <select

                      value={collegeFilter}

                      onChange={(e) => setCollegeFilter(e.target.value)}

                      className="w-full h-10 px-3 rounded-lg border border-solid border-[#9CA3AF] bg-white text-foreground text-xs focus:outline-none focus:border-foreground"

                    >

                      <option value="all">All Colleges</option>

                      {Array.from(new Set(students.map((s: any) => String(s?.collegeName || "").trim()).filter(Boolean)))
                        .sort((a, b) => a.localeCompare(b))
                        .map((collegeOpt) => (
                          <option key={collegeOpt} value={collegeOpt}>{collegeOpt}</option>
                        ))}

                    </select>

                  </div>



                  <div>

                    <label className="block text-xs font-medium text-secondary mb-1.5">Semester</label>

                    <select

                      value={semesterFilter}

                      onChange={(e) => setSemesterFilter(e.target.value)}

                      className="w-full h-10 px-3 rounded-lg border border-solid border-[#9CA3AF] bg-white text-foreground text-xs focus:outline-none focus:border-foreground"

                    >

                      <option value="all">All Semesters</option>

                      <option value="1ST SEM">1ST SEM</option>

                      <option value="2ND SEM">2ND SEM</option>

                      <option value="3RD SEM">3RD SEM</option>

                      <option value="4TH SEM">4TH SEM</option>

                      <option value="5TH SEM">5TH SEM</option>

                      <option value="6TH SEM">6TH SEM</option>

                      <option value="7TH SEM">7TH SEM</option>

                      <option value="8TH SEM">8TH SEM</option>

                    </select>

                  </div>



                  <div>

                    <label className="block text-xs font-medium text-secondary mb-1.5">Branch</label>

                    <select

                      value={branchFilter}

                      onChange={(e) => setBranchFilter(e.target.value)}

                      className="w-full h-10 px-3 rounded-lg border border-solid border-[#9CA3AF] bg-white text-foreground text-xs focus:outline-none focus:border-foreground"

                    >

                      <option value="all">All Branches</option>

                      <option value="CS">CS</option>

                      <option value="AIML">AIML</option>

                      <option value="DS">DS</option>

                      <option value="ME">ME</option>

                      <option value="CE">CE</option>

                      <option value="EC">EC</option>

                      <option value="IT">IT</option>

                      <option value="EX">EX</option>

                      <option value="MCA">MCA</option>

                      <option value="B PHARMA">B PHARMA</option>

                      <option value="D PHARMA">D PHARMA</option>

                      <option value="MBA">MBA</option>

                      <option value="MTECH">MTECH</option>

                      <option value="M PHARMA">M PHARMA</option>

                      <option value="CSBS">CSBS</option>

                      <option value="CYBER SECURITY">CYBER SECURITY</option>

                    </select>

                  </div>



                  <div>

                    <label className="block text-xs font-medium text-secondary mb-1.5">Section</label>

                    <select

                      value={sectionFilter}

                      onChange={(e) => setSectionFilter(e.target.value)}

                      className="w-full h-10 px-3 rounded-lg border border-solid border-[#9CA3AF] bg-white text-foreground text-xs focus:outline-none focus:border-foreground"

                    >

                      <option value="all">All Sections</option>

                      <option value="A">A</option>

                      <option value="B">B</option>

                      <option value="C">C</option>

                      <option value="D">D</option>

                      <option value="E">E</option>

                      <option value="F">F</option>

                    </select>

                  </div>



                  <div>

                    <label className="block text-xs font-medium text-secondary mb-1.5">Floor</label>

                    <select

                      value={floorFilter}

                      onChange={(e) => {

                        setFloorFilter(e.target.value);

                        setRoomFilter("all");

                      }}

                      className="w-full h-10 px-3 rounded-lg border border-solid border-[#9CA3AF] bg-white text-foreground text-xs focus:outline-none focus:border-foreground"

                    >

                      <option value="all">All Floors</option>

                      {availableFloors.map((floor) => (

                        <option key={floor} value={floor}>{floor}</option>

                      ))}

                    </select>

                  </div>



                  <div>

                    <label className="block text-xs font-medium text-secondary mb-1.5">Room Number</label>

                    <select

                      value={roomFilter}

                      onChange={(e) => setRoomFilter(e.target.value)}

                      className="w-full h-10 px-3 rounded-lg border border-solid border-[#9CA3AF] bg-white text-foreground text-xs focus:outline-none focus:border-foreground"

                    >

                      <option value="all">All Rooms</option>

                      {availableRooms.map((room) => (

                        <option key={room} value={room}>{room}</option>

                      ))}

                    </select>

                  </div>

                </div>



                <div className="grid grid-cols-3 sm:flex sm:flex-nowrap gap-1.5 sm:gap-3 items-stretch">

                  <button

                    onClick={() => setHostelFilter("all")}

                    className={`flex-1 sm:flex-1 min-w-[110px] px-2 py-1 rounded-lg text-[10px] sm:text-xs font-bold transition-colors flex flex-col items-center justify-center gap-0.5 min-h-[36px] ${hostelFilter === "all"

                      ? "bg-blue-600 text-background"

                      : "bg-filler text-foreground hover:bg-[#E8E8E6]"

                      }`}

                  >

                    <span className="text-center leading-[1.1]">Registered Students</span>

                    <span className="text-[10px] opacity-90">{studentsLoading ? "..." : totalHostelStudents.length}</span>

                  </button>



                  {/* Move Guest House to second position in first row */}

                  {hostels.filter(h => {

                    const name = h.name.toLowerCase();

                    const isGuest = name.includes("guest") || name.includes("ghb");

                    if (isWarden && authorizedHostels.length > 0) {

                      return isGuest && authorizedHostels.some(ah => ah === h.name || ah.toLowerCase() === h.name.toLowerCase());

                    }

                    return isGuest;

                  }).map((h) => {

                    const count = dropdownFilteredStudents.filter(s => (getHostelCategory(s.hostelName) || s.hostelName || "").toUpperCase() === h.name.toUpperCase()).length;

                    const presentCount = dropdownFilteredStudents.filter(s => (getHostelCategory(s.hostelName) || s.hostelName || "").toUpperCase() === h.name.toUpperCase() && presentStudentIds.includes(s.id)).length;

                    return (

                      <button

                        key={h._id || h.name}

                        onClick={() => setHostelFilter(h.name)}

                        className={`flex-1 sm:flex-1 min-w-[110px] px-2 py-1 rounded-lg text-[10px] sm:text-xs font-bold transition-colors flex flex-col items-center justify-center gap-0.5 min-h-[36px] ${hostelFilter === h.name

                          ? "bg-blue-600 text-background"

                          : "bg-filler text-foreground hover:bg-[#E8E8E6]"

                          }`}

                      >

                        <span className="text-center leading-tight text-[10px] sm:text-xs whitespace-nowrap">{formatHostelDisplay(h.name)}</span>

                        <div className="flex items-center gap-1.5">

                          <span className="text-[9px] opacity-75">T: {count}</span>

                          <span className="text-[9px] text-green-600 font-black bg-green-50/50 px-1 rounded">P: {presentCount}</span>

                        </div>

                      </button>

                    );

                  })}



                  {/* Render Boys, Gangotri, Gaytri in Row 2 (3 columns) */}

                  {hostels

                    .filter(h => {

                      const name = h.name.toLowerCase();

                      const isNotGuest = !name.includes("guest") && !name.includes("ghb");

                      if (isWarden && authorizedHostels.length > 0) {

                        return isNotGuest && authorizedHostels.some(ah => ah === h.name || ah.toLowerCase() === h.name.toLowerCase());

                      }

                      return isNotGuest;

                    })

                    .sort((a, b) => a.name.localeCompare(b.name))

                    .map((h) => {

                      const count = dropdownFilteredStudents.filter(s => (getHostelCategory(s.hostelName) || s.hostelName || "").toUpperCase() === h.name.toUpperCase()).length;

                      const presentCount = dropdownFilteredStudents.filter(s => (getHostelCategory(s.hostelName) || s.hostelName || "").toUpperCase() === h.name.toUpperCase() && presentStudentIds.includes(s.id)).length;



                      return (

                        <button

                          key={h._id || h.name}

                          onClick={() => setHostelFilter(h.name)}

                          className={`flex-1 sm:flex-1 min-w-[110px] px-1 sm:px-2 py-1 rounded-lg text-[10px] sm:text-xs font-bold transition-colors flex flex-col items-center justify-center gap-0.5 min-h-[36px] ${hostelFilter === h.name

                            ? "bg-blue-600 text-background"

                            : "bg-filler text-foreground hover:bg-[#E8E8E6]"

                            }`}

                        >

                          <span className="text-center leading-tight text-[10px] sm:text-xs whitespace-nowrap">{formatHostelDisplay(h.name)}</span>

                          <div className="flex items-center gap-1.5">

                            <span className="text-[9px] opacity-75">T: {count}</span>

                            <span className="text-[9px] text-green-600 font-black bg-green-50/50 px-1 rounded">P: {presentCount}</span>

                          </div>

                        </button>

                      );

                    })}



                  <button

                    onClick={exportToExcel}

                    disabled={studentsLoading}

                    className="flex-1 sm:flex-none px-2 sm:px-3 py-1 rounded-lg bg-green-600 hover:bg-green-700 active:scale-95 text-white text-[10px] sm:text-xs font-bold transition-all flex items-center justify-center gap-1 min-h-[36px] shadow-sm cursor-pointer whitespace-nowrap"

                    title="Export Excel with Column Selector"

                  >

                    <svg className="w-3.5 h-3.5 sm:w-4 sm:h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">

                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />

                    </svg>

                    <span>Export Excel</span>

                  </button>

                </div>



                <div className="grid grid-cols-3 sm:flex sm:flex-nowrap gap-1.5 sm:gap-3 items-stretch -mt-2.5 sm:mt-0">

                  <button

                    onClick={() => setStatusFilter("all")}

                    className={`w-full sm:flex-1 min-h-[54px] px-1.5 py-1.5 rounded-lg sm:rounded-xl text-[10px] sm:text-xs font-bold transition-all flex flex-col items-center justify-center gap-0.5 ${statusFilter === "all" ? "bg-blue-600 text-background" : "bg-filler text-foreground hover:bg-[#E8E8E6]"}`}

                  >

                    <span className="text-center leading-tight">Current Count</span>

                    <span className="text-[10px] sm:text-xs font-black">{studentsLoading ? "..." : statusCounts.all}</span>

                  </button>

                  <button

                    onClick={() => setStatusFilter("in")}

                    className={`w-full sm:flex-1 min-h-[54px] px-1.5 py-1.5 rounded-lg sm:rounded-xl text-[10px] sm:text-xs font-bold transition-all flex flex-col items-center justify-center gap-0.5 ${statusFilter === "in" ? "bg-blue-600 text-background" : "bg-filler text-foreground hover:bg-[#E8E8E6]"}`}

                  >

                    <span>In</span>

                    <span className="text-[10px] sm:text-xs font-black">{studentsLoading ? "..." : statusCounts.in}</span>

                  </button>

                  <button

                    onClick={() => setStatusFilter("out")}

                    className={`w-full sm:flex-1 min-h-[54px] px-2 py-1 rounded-lg sm:rounded-xl text-[10px] sm:text-xs font-bold transition-all flex flex-col justify-center ${statusFilter === "out" ? "bg-blue-600 text-white shadow-md shadow-blue-200" : "bg-filler text-foreground hover:bg-[#E8E8E6]"}`}

                  >

                    {!studentsLoading ? (

                      <div className="w-full flex flex-col justify-center gap-0.5 text-[8px] sm:text-[9px] uppercase tracking-wider font-black">

                        {/* Row 1: OUTSIDE */}

                        <div className="flex items-center justify-between border-b border-[rgba(0,0,0,0.12)] pb-0.5">

                          <span className={statusFilter === "out" ? "text-white" : "text-slate-800"}>

                            OUTSIDE

                          </span>

                          <span className={`text-[10px] sm:text-xs font-black tabular-nums ${statusFilter === "out" ? "text-white" : "text-red-600"}`}>

                            {statusCounts.out}

                          </span>

                        </div>



                        {/* Row 2: GATE-PASS */}

                        <div className="flex items-center justify-between border-b border-[rgba(0,0,0,0.08)] pb-0.5">

                          <span className={statusFilter === "out" ? "text-white opacity-95" : "text-slate-600"}>

                            GATE-PASS

                          </span>

                          <span className="text-[10px] sm:text-xs font-black tabular-nums">

                            {statusCounts.pass}

                          </span>

                        </div>



                        {/* Row 3: HOME-LEAVE */}

                        <div className="flex items-center justify-between border-b border-[rgba(0,0,0,0.08)] pb-0.5">

                          <span className={statusFilter === "out" ? "text-white opacity-95" : "text-slate-600"}>

                            HOME-LEAVE

                          </span>

                          <span className="text-[10px] sm:text-xs font-black tabular-nums">

                            {statusCounts.leave}

                          </span>

                        </div>

                        {/* Row 4: SHORT-LEAVE */}

                        <div className="flex items-center justify-between">

                          <span className={statusFilter === "out" ? "text-white opacity-95" : "text-slate-600"}>

                            SHORT-LEAVE

                          </span>

                          <span className="text-[10px] sm:text-xs font-black tabular-nums">

                            {statusCounts.shortLeave || 0}

                          </span>

                        </div>

                      </div>

                    ) : (

                      <div className="flex flex-col items-center justify-center">

                        <span className="text-[10px]">Out (...)</span>

                      </div>

                    )}

                  </button>

                </div>



                {/* 🎂 Today's Birthdays Strip (auto-hidden when 0 birthdays) */}
                {!studentsLoading && (() => {
                  const bdayList = (filteredStudents || []).filter((s) => isBirthdayToday(s?.dob));
                  if (bdayList.length === 0) return null;
                  return (
                    <div
                      className="mt-2.5 sm:mt-3 px-3 py-2 rounded-xl border border-amber-300/60 flex flex-wrap items-center gap-1.5 shadow-sm"
                      style={{ background: "linear-gradient(90deg, rgba(254,243,199,0.85), rgba(243,232,255,0.7))" }}
                    >
                      <span className="text-xs leading-none">🎂</span>
                      <span className="text-[10px] sm:text-xs font-black text-amber-900 uppercase tracking-wider">
                        Today&apos;s Birthdays ({bdayList.length}):
                      </span>
                      {bdayList.slice(0, 6).map((bs) => (
                        <button
                          key={bs.id}
                          type="button"
                          onClick={() => handleProfileClick(bs.id)}
                          className="px-2 py-0.5 rounded-full bg-white/90 text-purple-900 border border-amber-300 text-[10px] font-bold hover:bg-amber-100 transition-colors cursor-pointer"
                        >
                          {getBirthdayFirstName(bs.name)}
                        </button>
                      ))}
                      {bdayList.length > 6 && (
                        <span className="text-[10px] font-bold text-amber-800">+{bdayList.length - 6} more</span>
                      )}
                    </div>
                  );
                })()}

                {/* ⚡ NEW: Warden Bulk Attendance Actions */}

                {enableManualAttendance && !studentsLoading && filteredStudents.length > 0 && (statusFilter === 'all' || statusFilter === 'in') && (

                  <div className="mt-3 sm:mt-4 flex flex-col sm:flex-row items-center justify-between gap-2 sm:gap-3 p-2.5 sm:p-3 bg-blue-50/50 rounded-xl sm:rounded-2xl border border-blue-100">

                    <div className="flex items-center gap-1.5 sm:gap-2">

                      <input

                        type="checkbox"

                        className="w-3.5 h-3.5 sm:w-4 sm:h-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500 cursor-pointer"

                        checked={selectedStudentIds.length > 0 && filteredStudents.filter(s => s.studentStatus !== 'out').every(s => selectedStudentIds.includes(s.id))}

                        onChange={(e) => {

                          if (e.target.checked) {

                            const eligible = filteredStudents

                              .filter(s => s.studentStatus !== 'out')

                              .map(s => s.id);

                            setSelectedStudentIds(eligible);

                          } else {

                            setSelectedStudentIds([]);

                          }

                        }}

                      />

                      <span className="text-[9px] sm:text-[10px] font-bold text-blue-800 uppercase tracking-wider sm:tracking-widest">Select All</span>

                    </div>



                    <div className="flex flex-wrap items-center justify-center sm:justify-end gap-1.5 sm:gap-2 w-full sm:w-auto">

                      {(() => {

                        const toMark = selectedStudentIds.filter(id => !presentStudentIds.includes(id) && students.find(s => s.id === id)?.studentStatus !== 'out');

                        const toUnmark = selectedStudentIds.filter(id => presentStudentIds.includes(id));

                        

                        return (

                          <>

                            <button

                              disabled={isBulkMarking}

                              onClick={() => {

                                const eligible = filteredStudents

                                  .filter(s => s.studentStatus !== 'out' && !presentStudentIds.includes(s.id))

                                  .map(s => s.id);

                                if (eligible.length > 0) handleMarkBulkAttendance(eligible);

                              }}

                              className="px-2.5 py-1 sm:px-4 sm:py-1.5 bg-indigo-600 text-white rounded-lg sm:rounded-xl text-[8px] sm:text-[10px] font-bold uppercase tracking-wider sm:tracking-widest hover:bg-indigo-700 transition-all shadow-sm shadow-indigo-200 disabled:opacity-50"

                            >

                              {isBulkMarking ? "Processing..." : "Mark All Unmarked"}

                            </button>



                            {toMark.length > 0 && (

                              <button

                                disabled={isBulkMarking}

                                onClick={() => handleMarkBulkAttendance(toMark)}

                                className="px-2.5 py-1 sm:px-4 sm:py-1.5 bg-green-600 text-white rounded-lg sm:rounded-xl text-[8px] sm:text-[10px] font-bold uppercase tracking-wider sm:tracking-widest hover:bg-green-700 transition-all shadow-sm shadow-green-200 disabled:opacity-50"

                              >

                                Mark Selected ({toMark.length})

                              </button>

                            )}



                            {toUnmark.length > 0 && (

                              <button

                                disabled={isBulkMarking}

                                onClick={() => handleUnmarkBulkAttendance(toUnmark)}

                                className="px-2.5 py-1 sm:px-4 sm:py-1.5 bg-red-600 text-white rounded-lg sm:rounded-xl text-[8px] sm:text-[10px] font-bold uppercase tracking-wider sm:tracking-widest hover:bg-red-700 transition-all shadow-sm shadow-red-200 disabled:opacity-50"

                              >

                                Unmark Selected ({toUnmark.length})

                              </button>

                            )}



                            {allowBulkStudentUpdates && selectedStudentIds.length > 0 && (

                              <button

                                type="button"

                                onClick={() => {

                                  const selectedData = students

                                    .filter(s => selectedStudentIds.includes(s.id))

                                    .map(s => ({

                                      ...s,

                                      name: s.name || "",

                                      phoneNumber: s.phoneNumber || "",

                                      email: s.email || "",

                                      gender: s.gender || "",

                                      hostelName: s.hostelName || "",

                                      roomNumber: s.roomNumber || "",

                                      floorNumber: s.floorNumber || "",

                                      semester: s.semester || "",

                                      studentStatus: s.studentStatus || "in",

                                      branch: s.branch || "",

                                      year: s.year || "",

                                      section: s.section || "",

                                      category: s.category || "",

                                      dob: s.dob ? new Date(s.dob).toISOString().split('T')[0] : "",

                                      homeState: s.homeState || "",

                                      permanentAddress: s.permanentAddress || s.homePinCode || "",

                                      homePinCode: s.permanentAddress || s.homePinCode || "",

                                      fatherName: s.fatherName || "",

                                      fatherNumber: s.fatherNumber || "",

                                      motherName: s.motherName || "",

                                      motherNumber: s.motherNumber || "",

                                      localGuardianAddress: s.localGuardianAddress || "",

                                      localGuardianPhoneNumber: s.localGuardianPhoneNumber || "",

                                      collegeName: s.collegeName || "",

                                      erpId: s.erpId || s.erpInformation || "",

                                      joiningDate: s.joiningDate ? new Date(s.joiningDate).toISOString().split('T')[0] : ""

                                    }));

                                  setBulkStudentsEditList(selectedData);

                                  setShowBulkUpdateModal(true);

                                }}

                                className="px-2.5 py-1 sm:px-4 sm:py-1.5 bg-violet-600 text-white rounded-lg sm:rounded-xl text-[8px] sm:text-[10px] font-bold uppercase tracking-wider sm:tracking-widest hover:bg-violet-700 transition-all shadow-sm shadow-violet-200"

                              >

                                ✏️ Bulk Update ({selectedStudentIds.length})

                              </button>

                            )}

                          </>

                        );

                      })()}

                    </div>

                  </div>

                )}



                {/* ⚡ NEW: Bulk Campus Status Toggle for "OUT" Students */}

                {!studentsLoading && (statusFilter === 'out' || selectedStudentIds.some(id => students.find(s => s.id === id)?.studentStatus === 'out')) && (

                  <div className="mt-3 sm:mt-4 flex flex-col sm:flex-row items-center justify-between gap-2 sm:gap-3 p-2.5 sm:p-3 bg-indigo-50/50 rounded-xl sm:rounded-2xl border border-indigo-100 italic font-medium">

                    <div className="flex items-center gap-1.5 sm:gap-2">

                      <input

                        type="checkbox"

                        className="w-3.5 h-3.5 sm:w-4 sm:h-4 rounded border-gray-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer"

                        checked={selectedStudentIds.length > 0 && filteredStudents.filter(s => s.studentStatus === 'out').every(s => selectedStudentIds.includes(s.id))}

                        onChange={(e) => {

                          if (e.target.checked) {

                            const eligible = filteredStudents

                              .filter(s => s.studentStatus === 'out')

                              .map(s => s.id);

                            setSelectedStudentIds(eligible);

                          } else {

                            setSelectedStudentIds([]);

                          }

                        }}

                      />

                      <span className="text-[9px] sm:text-[10px] font-bold text-indigo-800 uppercase tracking-wider sm:tracking-widest">Select All (Out Students)</span>

                    </div>



                    <div className="flex flex-wrap items-center justify-center sm:justify-end gap-1.5 sm:gap-2 w-full sm:w-auto">

                      <button

                        disabled={isBulkMarking}

                        onClick={() => {

                          const eligible = filteredStudents

                            .filter(s => s.studentStatus === 'out')

                            .map(s => s.id);

                          if (eligible.length > 0) handleBulkManualToggle(eligible);

                        }}

                        className="px-2.5 py-1 sm:px-4 sm:py-1.5 bg-blue-600 text-white rounded-lg sm:rounded-xl text-[8px] sm:text-[10px] font-bold uppercase tracking-wider sm:tracking-widest hover:bg-blue-700 transition-all shadow-sm shadow-blue-200 disabled:opacity-50"

                      >

                        {isBulkMarking ? "Processing..." : "Mark All as IN (Campus)"}

                      </button>



                      {selectedStudentIds.length > 0 && (

                        <button

                          disabled={isBulkMarking}

                          onClick={() => handleBulkManualToggle(selectedStudentIds)}

                          className="px-2.5 py-1 sm:px-4 sm:py-1.5 bg-green-600 text-white rounded-lg sm:rounded-xl text-[8px] sm:text-[10px] font-bold uppercase tracking-wider sm:tracking-widest hover:bg-green-700 transition-all shadow-sm shadow-green-200 disabled:opacity-50"

                        >

                          Mark Selected as IN ({selectedStudentIds.length})

                        </button>

                      )}



                      {allowBulkStudentUpdates && selectedStudentIds.length > 0 && (

                        <button

                          type="button"

                          onClick={() => {

                            const selectedData = students

                              .filter(s => selectedStudentIds.includes(s.id))

                              .map(s => ({

                                ...s,

                                name: s.name || "",

                                phoneNumber: s.phoneNumber || "",

                                email: s.email || "",

                                gender: s.gender || "",

                                hostelName: s.hostelName || "",

                                roomNumber: s.roomNumber || "",

                                floorNumber: s.floorNumber || "",

                                semester: s.semester || "",

                                studentStatus: s.studentStatus || "in",

                                branch: s.branch || "",

                                year: s.year || "",

                                section: s.section || "",

                                category: s.category || "",

                                dob: s.dob ? new Date(s.dob).toISOString().split('T')[0] : "",

                                homeState: s.homeState || "",

                                permanentAddress: s.permanentAddress || s.homePinCode || "",

                                homePinCode: s.permanentAddress || s.homePinCode || "",

                                fatherName: s.fatherName || "",

                                fatherNumber: s.fatherNumber || "",

                                motherName: s.motherName || "",

                                motherNumber: s.motherNumber || "",

                                localGuardianAddress: s.localGuardianAddress || "",

                                localGuardianPhoneNumber: s.localGuardianPhoneNumber || "",

                                collegeName: s.collegeName || "",

                                erpId: s.erpId || s.erpInformation || "",

                                joiningDate: s.joiningDate ? new Date(s.joiningDate).toISOString().split('T')[0] : ""

                              }));

                            setBulkStudentsEditList(selectedData);

                            setShowBulkUpdateModal(true);

                          }}

                          className="px-2.5 py-1 sm:px-4 sm:py-1.5 bg-indigo-600 text-white rounded-lg sm:rounded-xl text-[8px] sm:text-[10px] font-bold uppercase tracking-wider sm:tracking-widest hover:bg-indigo-700 transition-all shadow-sm shadow-indigo-200"

                        >

                          ✏️ Bulk Update Selected ({selectedStudentIds.length})

                        </button>

                      )}

                    </div>

                  </div>

                )}



                <div>

                  <div className="space-y-3 lg:grid lg:grid-cols-4 lg:gap-2.5 lg:space-y-0">

                    {studentsLoading ? (

                      <div className="lg:col-span-4 flex flex-col items-center justify-center py-12 gap-3">

                        <div className="h-8 w-8 animate-spin rounded-full border-2 border-gray-300 border-t-blue-600"></div>

                        <p className="text-secondary text-sm">Loading student directory...</p>

                      </div>

                    ) : filteredStudents.length === 0 ? (

                      <p className="lg:col-span-4 text-secondary text-center py-8">No students found</p>

                    ) : (

                      <>

                        {(isListExpanded ? filteredStudents : filteredStudents.slice(0, 12)).map((student) => {

                          const studentPermissions = permissionsByStudentId.get(String(student.id)) || [];

                          return (

                            <div key={student.id} className="group/card h-full [content-visibility:auto] [contain-intrinsic-size:110px]">

                              <div

                                onClick={() => handleProfileClick(student.id)}

                                className="w-full h-full flex flex-col justify-between text-left rounded-xl border border-orange-200/80 bg-gradient-to-r from-orange-50/80 via-amber-50/40 to-blue-50/60 p-2.5 sm:p-3 lg:p-2.5 hover:shadow-md hover:border-blue-200 transition-shadow group cursor-pointer"

                              >

                                {/* Top Section: Checkbox + Avatar + Name/Email + Mobile MARK button */}

                                <div className="flex items-start gap-2.5 sm:gap-3 lg:gap-2">

                                  {/* ⚡ Selection Checkbox for Bulk Actions (Inside Card for Symmetric Padding) */}

                                  {enableManualAttendance && (

                                    <div className="pt-2.5 lg:pt-2 shrink-0" onClick={(e) => e.stopPropagation()}>

                                      <input

                                        type="checkbox"

                                        className={`w-4 h-4 lg:w-3.5 lg:h-3.5 rounded border-gray-300 ${student.studentStatus === 'out' ? 'text-indigo-600 focus:ring-indigo-500' : 'text-blue-600 focus:ring-blue-500'} cursor-pointer transition-all shrink-0`}

                                        checked={selectedStudentIds.includes(student.id)}

                                        onChange={(e) => {

                                          if (e.target.checked) {

                                            setSelectedStudentIds((prev) => [...prev, student.id]);

                                          } else {

                                            setSelectedStudentIds((prev) => prev.filter((id) => id !== student.id));

                                          }

                                        }}

                                      />

                                    </div>

                                  )}



                                  <div className="w-10 h-10 lg:w-8 lg:h-8 rounded-md bg-gray-100 text-gray-600 border border-blue-500 flex items-center justify-center font-bold text-xs lg:text-[10px] flex-shrink-0 overflow-hidden">

                                    {student.profilePicture ? (

                                      <img 

                                        src={student.profilePicture} 

                                        alt={student.name} 

                                        loading="lazy"

                                        decoding="async"

                                        className="w-full h-full object-cover" 

                                        onError={(e) => {

                                          e.currentTarget.style.display = 'none';

                                          if (e.currentTarget.parentElement) {

                                            e.currentTarget.parentElement.innerText = getInitials(student.name);

                                          }

                                        }}

                                      />

                                    ) : (

                                      getInitials(student.name)

                                    )}

                                  </div>



                                  <div className="flex-1 min-w-0">

                                    <div className="flex justify-between items-start gap-2">

                                      <div className="pr-1 min-w-0">

                                        <div className="flex items-center gap-1.5 overflow-hidden">

                                          <h3 className="text-[11px] lg:text-[10.5px] font-bold text-gray-900 leading-tight group-hover:text-blue-600 transition-colors truncate min-w-0 flex-1 lg:flex-initial">{student.name}</h3>

                                          {/* Mobile & Desktop (4-col) IN Badge: Right beside student name (OUT badges moved below action button) */}

                                          {student.studentStatus !== 'out' && (

                                            <span className="sm:hidden lg:inline-flex items-center flex-shrink-0 px-1.5 py-0.5 rounded text-[8px] font-black uppercase tracking-wider leading-none border bg-green-50 text-green-600 border-green-100">

                                              IN

                                            </span>

                                          )}

                                          {isBirthdayToday((student as any)?.dob) && (

                                            <span

                                              title="Today is this student's birthday!"

                                              className="inline-flex items-center gap-0.5 flex-shrink-0 px-1.5 py-0.5 rounded text-[8px] font-black uppercase tracking-wider leading-none border bg-amber-100 text-amber-800 border-amber-300"

                                            >

                                              🎂 B&apos;DAY

                                            </span>

                                          )}

                                        </div>

                                        <p className="text-[10px] lg:text-[9px] text-gray-500 mt-0.5 truncate">

                                           {(() => {

                                             let em = student.email || (student as any).emailAddress || (student as any).studentEmail || (student as any).dynamicFields?.email || (student as any).dynamicFields?.emailAddress || "";

                                             if (!em && student.dynamicFields) {

                                               for (const [k, v] of Object.entries(student.dynamicFields)) {

                                                 if (typeof v === 'string' && v.includes('@') && v.includes('.')) {

                                                   em = v;

                                                   break;

                                                 }

                                               }

                                             }

                                             return em;

                                           })()}

                                         </p>

                                      </div>



                                      {/* Tablet Status Badge (top-right on 640px-1023px only; desktop 4-col shows beside name) */}

                                      {(() => {

                                        if (student.studentStatus === 'out') {

                                          const badge = getOutingBadgeMeta(student.outingType);

                                          return (

                                            <span className={`hidden sm:inline-block lg:hidden flex-shrink-0 px-2 py-0.5 rounded text-[9px] font-black uppercase tracking-wider border ${badge.className}`}>

                                              {badge.desktopLabel}

                                            </span>

                                          );

                                        }

                                        return (

                                          <span className="hidden sm:inline-block lg:hidden flex-shrink-0 px-2 py-0.5 rounded text-[9px] font-black uppercase tracking-wider border bg-green-50 text-green-600 border-green-100">

                                            in

                                          </span>

                                        );

                                      })()}



                                      {/* Mobile & Desktop (4-col) Action Buttons (top-right; OUT leave/gate-pass badge sits directly below) */}

                                      <div className="flex sm:hidden lg:flex flex-col items-end flex-shrink-0 gap-1">

                                        {enableManualAttendance && !presentStudentIds.includes(student.id) && student.studentStatus !== 'out' && (

                                          <button

                                            onClick={(e) => {

                                              e.stopPropagation();

                                              handleMarkBulkAttendance([student.id]);

                                            }}

                                            className="px-1.5 py-0.5 bg-green-50 text-green-600 rounded text-[8px] font-black uppercase tracking-wider leading-none border border-green-100 hover:bg-green-600 hover:text-white transition-all shadow-sm"

                                          >

                                            Mark

                                          </button>

                                        )}



                                        {student.studentStatus === 'out' && (

                                          <button

                                            onClick={(e) => {

                                              e.stopPropagation();

                                              handleBulkManualToggle([student.id]);

                                            }}

                                            className="px-1.5 py-0.5 bg-indigo-50 text-indigo-600 rounded text-[8px] font-black uppercase tracking-wider leading-none border border-indigo-100 hover:bg-indigo-600 hover:text-white transition-all shadow-sm"

                                          >

                                            Mark IN

                                          </button>

                                        )}



                                        {presentStudentIds.includes(student.id) && (

                                          <div className="flex items-center">

                                            <span className="inline-flex items-center gap-0.5 text-[8px] font-black uppercase tracking-wider leading-none text-green-600 bg-green-50 px-1.5 py-0.5 rounded border border-green-100">

                                              <svg className="w-2 h-2 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" /></svg>

                                              Present

                                            </span>

                                          </div>

                                        )}



                                        {student.studentStatus === 'out' && (() => {

                                          const badge = getOutingBadgeMeta(student.outingType);

                                          return (

                                            <span className={`inline-flex items-center flex-shrink-0 px-1.5 py-0.5 rounded text-[8px] font-black uppercase tracking-wider leading-none border ${badge.className}`}>

                                              {badge.mobileLabel}

                                            </span>

                                          );

                                        })()}

                                      </div>

                                    </div>

                                  </div>

                                </div>



                                {/* Bottom Info Section: All 4 tabs in a single line on mobile & desktop 4-col */}

                                <div className="flex justify-between items-center gap-2 lg:gap-0 mt-2.5 pt-2.5 sm:mt-3 sm:pt-3 lg:mt-2 lg:pt-2 border-t border-gray-50">

                                  <div className="flex justify-between sm:justify-start lg:justify-between lg:flex-nowrap items-center gap-1 sm:gap-2 lg:gap-1 text-[9px] sm:text-[10px] lg:text-[8.5px] font-medium text-gray-500 overflow-x-auto no-scrollbar w-full sm:w-auto lg:w-full min-w-0 flex-1">

                                    <span className="bg-gray-50 px-1.5 py-0.5 rounded border border-gray-100 whitespace-nowrap shrink-0">

                                      {getHostelCategory(student.hostelName) || student.hostelName}

                                    </span>

                                    <span className="bg-gray-50 px-1.5 py-0.5 rounded border border-gray-100 whitespace-nowrap shrink-0">

                                      Room {student.roomNumber}

                                    </span>

                                    {student.floorNumber && (

                                      <span className="bg-gray-50 px-1.5 py-0.5 rounded border border-gray-100 whitespace-nowrap shrink-0">

                                        {normalizeFloorName(student.floorNumber)}

                                      </span>

                                    )}

                                    <a

                                      href={`tel:${student.phoneNumber}`}

                                      onClick={(e) => e.stopPropagation()}

                                      title="Click to call"

                                      className="bg-blue-50 text-blue-600 px-1.5 py-0.5 rounded border border-blue-100 hover:bg-blue-100 transition-colors whitespace-nowrap flex items-center gap-1 shrink-0"

                                    >

                                      <span>📞</span>

                                      {student.phoneNumber}

                                    </a>

                                  </div>



                                  {/* Tablet Action Buttons (shown on 640px-1023px only; desktop 4-col uses top-right) */}

                                  <div className="hidden sm:flex lg:hidden items-center shrink-0">

                                    {enableManualAttendance && !presentStudentIds.includes(student.id) && student.studentStatus !== 'out' && (

                                      <button

                                        onClick={(e) => {

                                          e.stopPropagation();

                                          handleMarkBulkAttendance([student.id]);

                                        }}

                                        className="px-3 lg:px-2 py-1 lg:py-0.5 bg-green-50 text-green-600 rounded-lg lg:rounded text-[9px] lg:text-[8px] font-black uppercase tracking-widest border border-green-100 hover:bg-green-600 hover:text-white transition-all shadow-sm"

                                      >

                                        Mark

                                      </button>

                                    )}



                                    {student.studentStatus === 'out' && (

                                      <button

                                        onClick={(e) => {

                                          e.stopPropagation();

                                          handleBulkManualToggle([student.id]);

                                        }}

                                        className="px-3 lg:px-2 py-1 lg:py-0.5 bg-indigo-50 text-indigo-600 rounded-lg lg:rounded text-[9px] lg:text-[8px] font-black uppercase tracking-widest border border-indigo-100 hover:bg-indigo-600 hover:text-white transition-all shadow-sm"

                                      >

                                        Mark IN

                                      </button>

                                    )}



                                    {presentStudentIds.includes(student.id) && (

                                      <div className="flex items-center">

                                        <span className="flex items-center gap-1 text-[9px] lg:text-[8px] font-bold text-green-600 bg-green-50 px-1.5 py-0.5 rounded border border-green-100">

                                          <svg className="w-2.5 h-2.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" /></svg>

                                          Present

                                        </span>

                                      </div>

                                    )}

                                  </div>

                                </div>

                              </div>

                            </div>

                          );

                        })}

                        {!isListExpanded && filteredStudents.length > 12 && (

                          <button

                            onClick={(e) => {

                              e.stopPropagation();

                              setIsListExpanded(true);

                            }}

                            className="lg:col-span-4 w-full py-4 mt-2 rounded-2xl border-2 border-dashed border-blue-200 bg-blue-50/50 text-blue-600 font-black text-sm hover:bg-blue-600 hover:text-white hover:border-blue-600 transition-all duration-300 flex items-center justify-center gap-2 group shadow-sm hover:shadow-blue-100"

                          >

                            <svg className="w-5 h-5 animate-bounce" fill="none" stroke="currentColor" viewBox="0 0 24 24">

                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M19 13l-7 7-7-7m14-8l-7 7-7-7" />

                            </svg>

                            SEE MORE ({filteredStudents.length - 12} MORE STUDENTS)

                          </button>

                        )}

                      </>

                    )}

                  </div>

                </div>

              </div>

            </>
  );
}
