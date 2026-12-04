"use client";

import React from "react";

interface SystemSettingsAuditTabProps {
  handleAudit: (type: string) => void;
  isAuditing: boolean;
  activeAuditType: string;
  auditResults: any[];
  handleBulkProfileLock?: (ids: string[]) => void;
  isFlaggingBiometricRetake?: boolean;
  handleToggleBiometricRetake?: (requiresFaceRecapture: boolean, customIds?: string[]) => Promise<void> | void;
  biometricAuditHostel: string;
  setBiometricAuditHostel: (v: string) => void;
  selectedBiometricStudentIds: string[];
  setSelectedBiometricStudentIds: React.Dispatch<React.SetStateAction<string[]>>;
  biometricAuditDisplayLimit: number;
  setBiometricAuditDisplayLimit: React.Dispatch<React.SetStateAction<number>>;
  biometricAuditSemester: string;
  setBiometricAuditSemester: (v: string) => void;
  biometricAuditSearch: string;
  setBiometricAuditSearch: (v: string) => void;
  filteredBiometricStudents?: any[];
  selectedBiometricSet?: Set<string>;
  uniqueBiometricHostels?: string[];
  biometricHostelCounts?: Record<string, number>;
  biometricSemesterStats?: { counts: Record<string, number>; total: number };
  allBiometricSemesterList?: string[];
  formatDateDDMMYYYY?: (d?: any) => string;
  showToast?: (msg: string, type?: "success" | "error" | "info" | "warning") => void;
  showConfirm?: (msg: string) => Promise<boolean>;
  showPrompt?: (msg: string, def?: string) => Promise<string | null>;
  students?: any[];
  setSelectedStudent?: (s: any) => void;
  onClose?: () => void;
  setSearchQuery?: (q: string) => void;
}

export default function SystemSettingsAuditTab({
  handleAudit,
  isAuditing,
  activeAuditType,
  auditResults = [],
  handleBulkProfileLock,
  isFlaggingBiometricRetake = false,
  handleToggleBiometricRetake,
  biometricAuditHostel,
  setBiometricAuditHostel,
  selectedBiometricStudentIds = [],
  setSelectedBiometricStudentIds,
  biometricAuditDisplayLimit,
  setBiometricAuditDisplayLimit,
  biometricAuditSemester,
  setBiometricAuditSemester,
  biometricAuditSearch,
  setBiometricAuditSearch,
  filteredBiometricStudents = [],
  selectedBiometricSet = new Set(),
  uniqueBiometricHostels = [],
  biometricHostelCounts = {},
  biometricSemesterStats = { counts: {}, total: 0 },
  allBiometricSemesterList = [],
  formatDateDDMMYYYY = (d) => String(d || ""),
  showToast = () => {},
  showConfirm = async () => true,
  showPrompt = async () => null,
  students = [],
  setSelectedStudent = () => {},
  onClose = () => {},
  setSearchQuery = () => {},
}: SystemSettingsAuditTabProps) {
  return (

                  <div className="space-y-6">

                    <div className="bg-orange-50 border-2 border-orange-100 p-4 rounded-2xl flex items-start gap-4 mb-4">

                      <span className="text-xl sm:text-2xl">🔍</span>

                      <p className="text-xs sm:text-sm text-orange-800 font-medium">

                        Analyze your student data to find duplicates, invalid entries, and keyboard-mashed names.

                      </p>

                    </div>



                    <div className="grid grid-cols-2 sm:grid-cols-5 gap-1.5 sm:gap-2.5">

                      <button

                        onClick={() => handleAudit("duplicates-phone")}

                        disabled={isAuditing}

                        className={`p-2 sm:p-3 bg-white border-2 rounded-xl sm:rounded-2xl transition-all group flex flex-col items-center text-center gap-1 sm:gap-1.5 ${activeAuditType === "phone" ? "border-indigo-500 shadow-md shadow-indigo-100" : "border-slate-100 hover:border-indigo-400 hover:shadow-md"}`}

                      >

                        <div className="w-6 h-6 sm:w-8 sm:h-8 bg-indigo-50 text-indigo-600 rounded-lg sm:rounded-xl flex items-center justify-center group-hover:scale-105 transition-transform">

                          <svg className="w-3.5 h-3.5 sm:w-4 sm:h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" /></svg>

                        </div>

                        <span className="text-[7.5px] sm:text-[9.5px] font-black uppercase tracking-tight text-slate-800 leading-tight">Duplicate Phones</span>

                      </button>



                      <button

                        onClick={() => handleAudit("duplicates-regid")}

                        disabled={isAuditing}

                        className={`p-2 sm:p-3 bg-white border-2 rounded-xl sm:rounded-2xl transition-all group flex flex-col items-center text-center gap-1 sm:gap-1.5 ${activeAuditType === "regid" ? "border-purple-500 shadow-md shadow-purple-100" : "border-slate-100 hover:border-purple-400 hover:shadow-md"}`}

                      >

                        <div className="w-6 h-6 sm:w-8 sm:h-8 bg-purple-50 text-purple-600 rounded-lg sm:rounded-xl flex items-center justify-center group-hover:scale-105 transition-transform">

                          <svg className="w-3.5 h-3.5 sm:w-4 sm:h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H5a2 2 0 00-2 2v9a2 2 0 002 2h14a2 2 0 002-2V8a2 2 0 00-2-2h-5m-4 0V5a2 2 0 012-2h2a2 2 0 012 2v1m-4 0h4m-7 6h6m-6 3h6m-6 3h6" /></svg>

                        </div>

                        <span className="text-[7.5px] sm:text-[9.5px] font-black uppercase tracking-tight text-slate-800 leading-tight">Duplicate Reg IDs</span>

                      </button>



                      <button

                        onClick={() => handleAudit("duplicates-erpid")}

                        disabled={isAuditing}

                        className={`p-2 sm:p-3 bg-white border-2 rounded-xl sm:rounded-2xl transition-all group flex flex-col items-center text-center gap-1 sm:gap-1.5 ${activeAuditType === "erpid" ? "border-emerald-500 shadow-md shadow-emerald-100" : "border-slate-100 hover:border-emerald-400 hover:shadow-md"}`}

                      >

                        <div className="w-6 h-6 sm:w-8 sm:h-8 bg-emerald-50 text-emerald-600 rounded-lg sm:rounded-xl flex items-center justify-center group-hover:scale-105 transition-transform">

                          <svg className="w-3.5 h-3.5 sm:w-4 sm:h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>

                        </div>

                        <span className="text-[7.5px] sm:text-[9.5px] font-black uppercase tracking-tight text-slate-800 leading-tight">Duplicate ERP IDs</span>

                      </button>



                      <button

                        onClick={() => handleAudit("gibberish-names")}

                        disabled={isAuditing}

                        className={`p-2 sm:p-3 bg-white border-2 rounded-xl sm:rounded-2xl transition-all group flex flex-col items-center text-center gap-1 sm:gap-1.5 ${activeAuditType === "gibberish" ? "border-orange-500 shadow-md shadow-orange-100" : "border-slate-100 hover:border-orange-400 hover:shadow-md"}`}

                      >

                        <div className="w-6 h-6 sm:w-8 sm:h-8 bg-orange-50 text-orange-600 rounded-lg sm:rounded-xl flex items-center justify-center group-hover:scale-105 transition-transform">

                          <svg className="w-3.5 h-3.5 sm:w-4 sm:h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" /></svg>

                        </div>

                        <span className="text-[7.5px] sm:text-[9.5px] font-black uppercase tracking-tight text-slate-800 leading-tight">Invalid Names</span>

                      </button>



                      <button

                        onClick={() => handleAudit("biometrics")}

                        disabled={isAuditing}

                        className={`p-2 sm:p-3 bg-white border-2 rounded-xl sm:rounded-2xl transition-all group flex flex-col items-center text-center gap-1 sm:gap-1.5 col-span-2 sm:col-span-1 ${activeAuditType === "biometrics" ? "border-pink-500 shadow-md shadow-pink-100 ring-2 ring-pink-500/10" : "border-slate-100 hover:border-pink-400 hover:shadow-md"}`}

                      >

                        <div className="w-6 h-6 sm:w-8 sm:h-8 bg-pink-50 text-pink-600 rounded-lg sm:rounded-xl flex items-center justify-center group-hover:scale-105 transition-transform">

                          <svg className="w-3.5 h-3.5 sm:w-4 sm:h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5.121 17.804A13.937 13.937 0 0112 16c2.5 0 4.847.655 6.879 1.804M15 10a3 3 0 11-6 0 3 3 0 016 0zm6 2a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>

                        </div>

                        <span className="text-[7.5px] sm:text-[9.5px] font-black uppercase tracking-tight text-slate-800 leading-tight">Biometric Audit</span>

                      </button>

                    </div>



                    {isAuditing && (

                      <div className="py-12 flex flex-col items-center justify-center gap-4">

                        <div className="w-12 h-12 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin"></div>

                        <p className="text-xs font-black text-slate-400 uppercase tracking-widest animate-pulse">Running Fast DB Check...</p>

                      </div>

                    )}



                    {/* Biometric Status Audit View (Hostel & Semester Dropdown with Enforcement Toggle) */}

                    {!isAuditing && activeAuditType === "biometrics" && (() => {

                      const allFilteredSelected = filteredBiometricStudents.length > 0 && filteredBiometricStudents.every(s => selectedBiometricSet.has(s.id || s._id));

                      const displayedStudents = filteredBiometricStudents.slice(0, biometricAuditDisplayLimit);



                      return (

                        <div className="mt-4 sm:mt-8 space-y-3 sm:space-y-4">

                          {/* Dropdowns for Hostel and Semester + Search Box */}

                          <div className="bg-slate-50 border border-slate-200 p-2.5 sm:p-4 rounded-xl sm:rounded-2xl space-y-2.5 sm:space-y-3">

                            <div className="grid grid-cols-2 gap-2 sm:gap-3">

                              {/* 1. Select Hostel Dropdown */}

                              <div className="space-y-1">

                                <label className="block text-[9.5px] sm:text-xs font-black uppercase tracking-wider text-slate-700 truncate">

                                  🏢 Select Hostel

                                </label>

                                <select

                                  name="audit_hostel_select"

                                  autoComplete="off"

                                  data-form-type="other"

                                  value={biometricAuditHostel}

                                  onChange={(e) => {

                                    setBiometricAuditHostel(e.target.value);

                                    setSelectedBiometricStudentIds([]);

                                    setBiometricAuditDisplayLimit(30);

                                  }}

                                  className="w-full bg-white border-2 border-slate-200 rounded-xl px-2 py-1.5 sm:px-3 sm:py-2 text-[10px] sm:text-xs font-bold text-slate-800 outline-none focus:border-pink-500 transition-all cursor-pointer truncate"

                                >

                                  <option value="ALL">ALL HOSTELS ({auditResults.length})</option>

                                  {uniqueBiometricHostels.map(h => {

                                    const count = biometricHostelCounts[h.toUpperCase()] || 0;

                                    return (

                                      <option key={h} value={h}>

                                        {h} ({count})

                                      </option>

                                    );

                                  })}

                                </select>

                              </div>



                              {/* 2. Select Semester Dropdown */}

                              <div className="space-y-1">

                                <label className="block text-[9.5px] sm:text-xs font-black uppercase tracking-wider text-slate-700 truncate">

                                  🎓 Select Semester

                                </label>

                                <select

                                  name="audit_semester_select"

                                  autoComplete="off"

                                  data-form-type="other"

                                  value={biometricAuditSemester}

                                  onChange={(e) => {

                                    setBiometricAuditSemester(e.target.value);

                                    setSelectedBiometricStudentIds([]);

                                    setBiometricAuditDisplayLimit(30);

                                  }}

                                  className="w-full bg-white border-2 border-slate-200 rounded-xl px-2 py-1.5 sm:px-3 sm:py-2 text-[10px] sm:text-xs font-bold text-slate-800 outline-none focus:border-pink-500 transition-all cursor-pointer truncate"

                                >

                                  <option value="ALL">ALL SEMESTERS ({biometricSemesterStats.total})</option>

                                  {allBiometricSemesterList.map(sem => {

                                    const count = biometricSemesterStats.counts[sem] || 0;

                                    const label = isNaN(Number(sem)) ? (sem.toUpperCase().startsWith("SEM") ? sem : `Semester ${sem}`) : `Semester ${sem}`;

                                    return (

                                      <option key={sem} value={sem}>

                                        {label} ({count})

                                      </option>

                                    );

                                  })}

                                </select>

                              </div>

                            </div>



                            {/* 3. Search Student Database Box */}

                            <div className="pt-0.5">

                              <label className="block text-[10px] sm:text-xs font-black uppercase tracking-wider text-slate-700 mb-1">

                                🔍 Search Student Database

                              </label>

                              <div className="relative">

                                <div className="absolute inset-y-0 left-0 pl-2.5 sm:pl-3 flex items-center pointer-events-none text-slate-400">

                                  <svg className="w-3.5 h-3.5 sm:w-4 sm:h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">

                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />

                                  </svg>

                                </div>

                                <input

                                  type="text"

                                  value={biometricAuditSearch}

                                  onChange={(e) => {

                                    setBiometricAuditSearch(e.target.value);

                                    setBiometricAuditDisplayLimit(30);

                                  }}

                                  placeholder="Search by name, Reg ID, room, phone..."

                                  autoComplete="off"

                                  data-form-type="other"

                                  data-lpignore="true"

                                  className="w-full bg-white border-2 border-slate-200 focus:border-pink-500 rounded-xl pl-8 sm:pl-9 pr-8 py-1.5 sm:py-2 text-[10px] sm:text-xs font-bold text-slate-800 placeholder-slate-400 outline-none transition-all shadow-sm"

                                />

                                {biometricAuditSearch && (

                                  <button

                                    type="button"

                                    onClick={() => {

                                      setBiometricAuditSearch("");

                                      setBiometricAuditDisplayLimit(30);

                                    }}

                                    className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-slate-600 transition-colors"

                                  >

                                    <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">

                                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M6 18L18 6M6 6l12 12" />

                                    </svg>

                                  </button>

                                )}

                              </div>

                            </div>



                            {/* Header Status & Select All Checkbox */}

                            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-200">

                              <span className="text-[10px] sm:text-xs font-bold text-slate-600">

                                Showing <strong className="text-slate-900">{displayedStudents.length}</strong> of <strong className="text-slate-900">{filteredBiometricStudents.length}</strong> Student(s)

                              </span>

                              <button

                                type="button"

                                onClick={() => {

                                  if (allFilteredSelected) {

                                    const currentFilteredIds = filteredBiometricStudents.map(s => s.id || s._id);

                                    setSelectedBiometricStudentIds(prev => prev.filter(id => !currentFilteredIds.includes(id)));

                                  } else {

                                    const currentFilteredIds = filteredBiometricStudents.map(s => s.id || s._id);

                                    setSelectedBiometricStudentIds(prev => Array.from(new Set([...prev, ...currentFilteredIds])));

                                  }

                                }}

                                className="px-2.5 py-1 sm:px-3 sm:py-1 bg-white border border-slate-300 hover:bg-slate-100 text-slate-800 rounded-lg text-[9px] sm:text-xs font-black uppercase tracking-tight transition-all"

                              >

                                {allFilteredSelected ? "Deselect All" : "Select All"}

                              </button>

                            </div>

                          </div>



                          {/* Enforcement Action Toggle Bar (Pops up when 1+ students are selected) */}

                          {selectedBiometricStudentIds.length > 0 && (

                            <div className="bg-pink-50 border-2 border-pink-200 p-2.5 sm:p-4 rounded-xl sm:rounded-2xl flex flex-wrap items-center justify-between gap-2 sm:gap-3 animate-in fade-in slide-in-from-top-2">

                              <div className="flex items-center gap-2">

                                <span className="w-2.5 h-2.5 bg-pink-600 rounded-full animate-pulse"></span>

                                <span className="text-[10px] sm:text-xs font-black text-pink-950 uppercase tracking-wider">

                                  {selectedBiometricStudentIds.length} Student(s) Selected

                                </span>

                              </div>

                              <div className="flex items-center gap-1.5 sm:gap-2">

                                <button

                                  type="button"

                                  onClick={() => handleToggleBiometricRetake(true)}

                                  disabled={isFlaggingBiometricRetake}

                                  className="px-2.5 py-1.5 sm:px-3 sm:py-2 bg-pink-600 hover:bg-pink-700 disabled:opacity-50 text-white rounded-xl text-[8.5px] sm:text-xs font-black uppercase tracking-wider shadow-md transition-all flex items-center gap-1.5"

                                >

                                  🔒 {isFlaggingBiometricRetake ? "Updating..." : "Enforce Live Face Retake"}

                                </button>

                                <button

                                  type="button"

                                  onClick={() => handleToggleBiometricRetake(false)}

                                  disabled={isFlaggingBiometricRetake}

                                  className="px-2.5 py-1.5 sm:px-3 sm:py-2 bg-white border border-slate-300 hover:bg-slate-100 disabled:opacity-50 text-slate-700 rounded-xl text-[8.5px] sm:text-xs font-black uppercase tracking-wider transition-all"

                                >

                                  ✓ Clear Enforcement

                                </button>

                              </div>

                            </div>

                          )}



                          {/* Student Biometric List with Progressive Rendering (Zero Mobile Lag!) */}

                          <div className="space-y-2 max-h-[380px] sm:max-h-[460px] overflow-y-auto overscroll-contain pr-1 custom-scrollbar">

                            {displayedStudents.map((s, sIdx) => {

                              const sid = s.id || s._id;

                              const isChecked = selectedBiometricSet.has(sid);

                              return (

                                <div

                                  key={sIdx}

                                  className={`p-2 sm:p-3 border rounded-xl sm:rounded-2xl transition-all flex items-center justify-between gap-1.5 sm:gap-3 ${isChecked ? "bg-pink-50/70 border-pink-400 shadow-sm" : "bg-white border-slate-100 hover:border-slate-300"}`}

                                >

                                  <div className="flex items-center gap-2 sm:gap-3 min-w-0 flex-1">

                                    {/* Selection Checkbox */}

                                    <input

                                      type="checkbox"

                                      checked={isChecked}

                                      onChange={(e) => {

                                        if (e.target.checked) {

                                          setSelectedBiometricStudentIds(prev => [...prev, sid]);

                                        } else {

                                          setSelectedBiometricStudentIds(prev => prev.filter(id => id !== sid));

                                        }

                                      }}

                                      className="w-3.5 h-3.5 sm:w-4 sm:h-4 rounded border-slate-300 text-pink-600 focus:ring-pink-500 cursor-pointer shrink-0"

                                    />



                                    {/* Photo Thumbnail */}

                                    <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-lg sm:rounded-xl overflow-hidden bg-slate-100 border border-slate-200 shrink-0 flex items-center justify-center">

                                      {s.profilePicture && s.profilePicture.length > 20 ? (

                                        <img src={s.profilePicture} alt={s.name} loading="lazy" decoding="async" className="w-full h-full object-cover" />

                                      ) : (

                                        <span className="text-[7px] sm:text-[8px] font-black text-slate-400">NO PIC</span>

                                      )}

                                    </div>



                                    <div className="min-w-0 flex-1">

                                      {/* Student Name: Reduced font size for mobile view only */}

                                      <p className="text-[9.5px] sm:text-xs font-black text-slate-900 uppercase truncate leading-tight">{s.name}</p>

                                      

                                      {/* Badges: Reduced font size and padding for mobile view only */}

                                      <div className="flex flex-wrap items-center gap-1 sm:gap-1.5 mt-0.5 sm:mt-1">

                                        {/* Photo Status Badge */}

                                        <span className={`px-1.5 py-0.5 sm:px-2 sm:py-0.5 rounded text-[6.5px] sm:text-[9px] font-black uppercase tracking-tight flex items-center gap-0.5 sm:gap-1 whitespace-nowrap ${s.hasPhoto ? "bg-emerald-50 text-emerald-700 border border-emerald-200" : "bg-rose-50 text-rose-700 border border-rose-200"}`}>

                                          {s.hasPhoto ? "✓ Photo Available" : "✗ No Photo"}

                                        </span>



                                        {/* Face Vector Status Badge */}

                                        <span className={`px-1.5 py-0.5 sm:px-2 sm:py-0.5 rounded text-[6.5px] sm:text-[9px] font-black uppercase tracking-tight flex items-center gap-0.5 sm:gap-1 whitespace-nowrap ${s.hasVector ? "bg-emerald-50 text-emerald-700 border border-emerald-200" : "bg-amber-50 text-amber-700 border border-amber-200"}`}>

                                          {s.hasVector ? "✓ Vector Ready" : "⚠️ Missing Vector"}

                                        </span>



                                        {s.isFlagged && (

                                          <span className="px-1.5 py-0.5 sm:px-2 sm:py-0.5 bg-purple-100 text-purple-800 border border-purple-300 rounded text-[6.5px] sm:text-[9px] font-black uppercase tracking-tight flex items-center gap-0.5 sm:gap-1 whitespace-nowrap">

                                            🔒 Enforcement Active

                                          </span>

                                        )}

                                      </div>



                                      {/* Details Subtitle: Reduced font size for mobile view only */}

                                      <p className="text-[7.5px] sm:text-[9px] font-bold text-slate-400 uppercase tracking-tight truncate mt-0.5 sm:mt-1">

                                        {s.hostelName} • ROOM {s.roomNumber || "N/A"} • {s.registrationId || s.phoneNumber}

                                      </p>

                                    </div>

                                  </div>



                                  {/* Action Buttons: Reduced font size and padding for mobile view only */}

                                  <div className="shrink-0 flex items-center gap-1 sm:gap-1.5">

                                    <button

                                      type="button"

                                      onClick={() => handleToggleBiometricRetake(!s.isFlagged, [sid])}

                                      disabled={isFlaggingBiometricRetake}

                                      className={`px-1.5 py-1 sm:px-2.5 sm:py-1.5 rounded-md sm:rounded-lg text-[7px] sm:text-[9px] font-black uppercase tracking-tight whitespace-nowrap transition-all ${s.isFlagged ? "bg-amber-50 text-amber-700 border border-amber-200 hover:bg-amber-100" : "bg-pink-50 text-pink-700 border border-pink-200 hover:bg-pink-100"}`}

                                    >

                                      {s.isFlagged ? "Unflag" : "Enforce Retake"}

                                    </button>

                                    <button

                                      type="button"

                                      onClick={() => {

                                        const student = students.find(std => std.id === sid);

                                        if (student) {

                                          setSelectedStudent(student);

                                          onClose();

                                        } else {

                                          onClose();

                                          setSearchQuery(s.name);

                                        }

                                      }}

                                      className="px-1.5 py-1 sm:px-2.5 sm:py-1.5 bg-slate-50 text-slate-700 hover:bg-slate-100 border border-slate-200 rounded-md sm:rounded-lg text-[7px] sm:text-[9px] font-black uppercase tracking-tight whitespace-nowrap transition-colors"

                                    >

                                      View

                                    </button>

                                  </div>

                                </div>

                              );

                            })}



                            {filteredBiometricStudents.length === 0 && (

                              <div className="py-8 text-center bg-slate-50 border border-slate-100 rounded-2xl">

                                <p className="text-xs font-black text-slate-700 uppercase tracking-wider">No students found matching filters!</p>

                              </div>

                            )}



                            {/* Progressive Pagination Controls */}

                            {filteredBiometricStudents.length > biometricAuditDisplayLimit && (

                              <div className="pt-2 pb-1 flex flex-col sm:flex-row items-center justify-center gap-2">

                                <button

                                  type="button"

                                  onClick={() => setBiometricAuditDisplayLimit(prev => prev + 30)}

                                  className="w-full sm:w-auto px-4 py-2 bg-pink-50 hover:bg-pink-100 text-pink-700 border border-pink-200 rounded-xl text-[9px] sm:text-xs font-black uppercase tracking-wider transition-all shadow-sm active:scale-95 flex items-center justify-center gap-1.5"

                                >

                                  <span>🔽</span> Load More (+30 Students)

                                </button>

                                <button

                                  type="button"

                                  onClick={() => setBiometricAuditDisplayLimit(filteredBiometricStudents.length)}

                                  className="w-full sm:w-auto px-3 py-2 bg-white hover:bg-slate-50 text-slate-600 border border-slate-200 rounded-xl text-[9px] sm:text-xs font-black uppercase tracking-wider transition-all active:scale-95"

                                >

                                  Show All ({filteredBiometricStudents.length})

                                </button>

                              </div>

                            )}

                          </div>

                        </div>

                      );

                    })()}



                    {!isAuditing && activeAuditType && activeAuditType !== "biometrics" && auditResults.length > 0 && (

                      <div className="mt-8 space-y-4">

                        <h4 className="text-sm font-black text-slate-900 uppercase tracking-widest px-1">Potential Issues Found ({auditResults.length})</h4>

                        <div className="space-y-3">

                          {auditResults.map((result, idx) => (

                            <div key={idx} className="bg-slate-50 border-2 border-slate-100 rounded-2xl p-4 overflow-hidden">

                              {result.students ? (

                                <div>

                                  <div className="flex items-center justify-between mb-3 border-b border-slate-200 pb-2">

                                    <span className="px-3 py-1 bg-red-100 text-red-600 rounded-full text-[10px] font-black uppercase tracking-widest">Duplicate: {result._id}</span>

                                    <span className="text-[10px] font-bold text-slate-400">{result.count} ENTRIES</span>

                                  </div>

                                  <div className="space-y-2">

                                    {result.students.map((s: any, sIdx: number) => (

                                      <div key={sIdx} className="bg-white p-3 rounded-xl border border-slate-100 flex items-center justify-between shadow-sm hover:border-indigo-200 transition-all">

                                        <div className="min-w-0">

                                          <p className="text-xs font-black text-slate-800 uppercase truncate">{s.name}</p>

                                          <p className="text-[9px] font-bold text-slate-400 uppercase tracking-tight">{s.hostel} • {s.regId || s.phone || s.id.slice(-6)} • ROOM: {s.room || 'N/A'}</p>

                                        </div>

                                        <button

                                          onClick={() => {

                                            const student = students.find(std => std.id === s.id);

                                            if (student) {

                                              setSelectedStudent(student);

                                              onClose();

                                            } else {

                                              onClose();

                                              setSearchQuery(s.name);

                                            }

                                          }}

                                          className="text-[9px] font-black text-indigo-600 uppercase hover:underline shrink-0 ml-4"

                                        >

                                          View Info

                                        </button>

                                      </div>

                                    ))}

                                  </div>

                                </div>

                              ) : (

                                <div className="flex items-center justify-between">

                                  <div className="min-w-0">

                                    <p className="text-xs font-black text-red-600 uppercase truncate">{result.name}</p>

                                    <p className="text-[9px] font-bold text-slate-400 uppercase tracking-tight">{result.hostelName} • {result.phoneNumber} • ROOM: {result.roomNumber || 'N/A'}</p>

                                  </div>

                                  <button

                                    onClick={() => {

                                      const studentId = result.id || result._id;

                                      const student = students.find(std => std.id === studentId);

                                      if (student) {

                                        setSelectedStudent(student);

                                        onClose();

                                      } else {

                                        onClose();

                                        setSearchQuery(result.name);

                                      }

                                    }}

                                    className="px-3 py-1.5 bg-indigo-50 text-indigo-600 rounded-lg text-[9px] font-black uppercase tracking-widest hover:bg-indigo-100 transition-colors"

                                  >

                                    Review Entry

                                  </button>

                                </div>

                              )}

                            </div>

                          ))}

                        </div>

                      </div>

                    )}



                    {!isAuditing && activeAuditType && activeAuditType !== "biometrics" && auditResults.length === 0 && (

                      <div className="py-12 text-center">

                        <div className="w-16 h-16 bg-green-50 text-green-500 rounded-full flex items-center justify-center mx-auto mb-4">

                          <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" /></svg>

                        </div>

                        <p className="text-sm font-black text-slate-800 uppercase tracking-widest">No issues found!</p>

                        <p className="text-xs text-slate-500 font-medium mt-1">Your data looks clean for this category.</p>

                      </div>

                    )}

                  </div>

  );
}
