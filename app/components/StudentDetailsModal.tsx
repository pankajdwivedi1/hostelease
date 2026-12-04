"use client";

import React from "react";
import Barcode from "react-barcode";
import { formatToDDMMYYYY, formatDateDDMMYYYY, formatDateTimeDDMMYYYY, parseFlexibleDate } from "@/lib/dateFormat";
import { resolveConsentVideoSrc, useParentConsentVideoPrefetch } from "@/lib/parentConsentVideo";
import StudentAttendanceTab from "./StudentAttendanceTab";
import StudentGatePassTab from "./StudentGatePassTab";
import StudentHomeLeaveTab from "./StudentHomeLeaveTab";

interface StudentDetailsModalProps {
  isOpen: boolean;
  onClose: () => void;
  selectedStudent: any;
  setSelectedStudent: React.Dispatch<React.SetStateAction<any>>;
  allowDeanEditProfile?: boolean;
  allowDeanRemoveStudent?: boolean;
  canWardenEditSelectedStudent?: boolean;
  canWardenRemoveSelectedStudent?: boolean;
  title?: string;
  showRemoveButton?: boolean;
  normalizeFloorName?: (floorVal: string | number | undefined, roomNum?: string) => string;
  attendanceCalendarMonth: Date;
  setAttendanceCalendarMonth: React.Dispatch<React.SetStateAction<Date>>;
  deletingStudentId: string | null;
  filter: any;
  gatePassCalendarMonth: Date;
  setGatePassCalendarMonth: React.Dispatch<React.SetStateAction<Date>>;
  gatePassViewMode: "list" | "calendar";
  setGatePassViewMode: (mode: any) => void;
  homeLeaveCalendarMonth: Date;
  setHomeLeaveCalendarMonth: React.Dispatch<React.SetStateAction<Date>>;
  homeLeaveViewMode: "list" | "calendar";
  setHomeLeaveViewMode: (mode: any) => void;
  hostelLocations: any[];
  isLoadingStudentHistory: boolean;
  isTogglingStatus: boolean;
  permissions: any;
  presentStudentIds: any;
  savedFormBuilderConfig: any;
  selectedAttendanceDate: any;
  setSelectedAttendanceDate: any;
  selectedGatePassDate: any;
  setSelectedGatePassDate: any;
  selectedHomeLeaveDate: any;
  setSelectedHomeLeaveDate: any;
  setActiveConsentVideoUrl: (url: string | null) => void;
  setEditErrors: any;
  setEditStudentForm: any;
  setShowAttendanceModeSelector: (val: boolean) => void;
  setShowDeleteConfirm: (val: boolean) => void;
  setShowEditStudentModal: (val: boolean) => void;
  setShowMonthAttendance: React.Dispatch<React.SetStateAction<boolean>>;
  setShowMonthHomeLeaves: React.Dispatch<React.SetStateAction<boolean>>;
  setShowMonthOutings: React.Dispatch<React.SetStateAction<boolean>>;
  setStudentAttendanceViewMode: any;
  setStudentHistoryTab: (tab: any) => void;
  setZoomedImage: (img: string | null) => void;
  showAttendanceModeSelector: boolean;
  showMonthAttendance: boolean;
  showMonthHomeLeaves: boolean;
  showMonthOutings: boolean;
  studentAttendanceViewMode: "list" | "calendar";
  studentAttendances: any[];
  studentGatePasses: any[];
  studentHistoryTab: string;
  studentHomeLeaves: any[];
  studentPermissionsList: any[];
  handleManualToggle: (student: any, newStatus: string) => void;
  handleResetDeviceID: (student: any) => void;
  handleToggleProfileLock: (studentId: string, currentStatus: boolean) => Promise<void> | void;
  handleUpdateAttendanceMode: (student: any, mode: string) => void;
  openEditLeaveModal: (leave: any) => void;
  formatWardenDisplayName?: any;
  getHostelCategory?: any;
  formatGateDisplayName?: any;
}

export default function StudentDetailsModal({
  isOpen,
  onClose,
  selectedStudent,
  setSelectedStudent,
  allowDeanEditProfile,
  allowDeanRemoveStudent,
  canWardenEditSelectedStudent = false,
  canWardenRemoveSelectedStudent = false,
  title = "",
  showRemoveButton = false,
  normalizeFloorName = (val: any) => String(val || ""),
  attendanceCalendarMonth,
  setAttendanceCalendarMonth,
  deletingStudentId,
  filter,
  gatePassCalendarMonth,
  setGatePassCalendarMonth,
  gatePassViewMode,
  setGatePassViewMode,
  homeLeaveCalendarMonth,
  setHomeLeaveCalendarMonth,
  homeLeaveViewMode,
  setHomeLeaveViewMode,
  hostelLocations,
  isLoadingStudentHistory,
  isTogglingStatus,
  permissions,
  presentStudentIds,
  savedFormBuilderConfig,
  selectedAttendanceDate,
  setSelectedAttendanceDate,
  selectedGatePassDate,
  setSelectedGatePassDate,
  selectedHomeLeaveDate,
  setSelectedHomeLeaveDate,
  setActiveConsentVideoUrl,
  setEditErrors,
  setEditStudentForm,
  setShowAttendanceModeSelector,
  setShowDeleteConfirm,
  setShowEditStudentModal,
  setShowMonthAttendance,
  setShowMonthHomeLeaves,
  setShowMonthOutings,
  setStudentAttendanceViewMode,
  setStudentHistoryTab,
  setZoomedImage,
  showAttendanceModeSelector,
  showMonthAttendance,
  showMonthHomeLeaves,
  showMonthOutings,
  studentAttendanceViewMode,
  studentAttendances,
  studentGatePasses,
  studentHistoryTab,
  studentHomeLeaves,
  studentPermissionsList,
  handleManualToggle,
  handleResetDeviceID,
  handleToggleProfileLock,
  handleUpdateAttendanceMode,
  openEditLeaveModal,
  formatWardenDisplayName,
  getHostelCategory,
  formatGateDisplayName,
}: StudentDetailsModalProps) {
  const { prefetchVideo, prefetchedVideoUrls } = useParentConsentVideoPrefetch([]);

  const getInitials = (name: string) => {
    return name
      .split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase()
      .slice(0, 2);
  };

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

  const formatDate = (dateString: string | undefined) => {
    if (!dateString) return "N/A";
    return formatDateDDMMYYYY(dateString);
  };

  if (!isOpen || !selectedStudent) return null;

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-end sm:items-center justify-center z-50 p-0 sm:p-4" onClick={() => setSelectedStudent(null)}>

          <div className="bg-white w-full max-w-2xl rounded-t-3xl sm:rounded-2xl max-h-[92vh] flex flex-col shadow-2xl overflow-hidden border border-gray-100 animate-in slide-in-from-bottom-5 duration-200" onClick={(e) => e.stopPropagation()}>

            

            {/* Modal Sticky Header */}

            <div className="px-4 py-3 sm:px-6 sm:py-4 border-b border-gray-100 flex items-center justify-between bg-white sticky top-0 z-20">

              <div className="flex items-center gap-2">

                <div className="w-2 h-2 rounded-full bg-blue-600"></div>

                <h2 className="text-sm sm:text-base font-bold text-gray-900">Student Details</h2>

              </div>

              <button

                onClick={() => setSelectedStudent(null)}

                className="w-8 h-8 rounded-full border border-gray-200 bg-gray-50 text-gray-500 hover:text-gray-900 flex items-center justify-center transition-all hover:bg-gray-100"

              >

                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">

                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M6 18L18 6M6 6l12 12" />

                </svg>

              </button>

            </div>



            {/* Scrollable Content Container */}

            <div className="p-4 sm:p-6 overflow-y-auto space-y-4">

              

              {/* Hero Card with Barcode Ticket in Red Box Area */}

              <div className="bg-gradient-to-br from-blue-50/70 via-slate-50 to-indigo-50/40 rounded-2xl p-3.5 sm:p-4 border border-blue-100/80 shadow-xs">

                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4">

                  

                  {/* Left Side: Avatar & Name Info */}

                  <div className="flex items-start gap-3.5 sm:gap-4 min-w-0 flex-1">

                    {/* Profile Picture */}

                    <div

                      className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl border-2 border-white shadow-md overflow-hidden flex-shrink-0 cursor-pointer relative group bg-gray-100"

                      onClick={() => selectedStudent.profilePicture && setZoomedImage(selectedStudent.profilePicture)}

                    >

                      {selectedStudent.profilePicture ? (

                        <>

                          <img

                            src={selectedStudent.profilePicture}

                            alt={selectedStudent.name}

                            className="w-full h-full object-cover"

                          />

                          <div className="absolute inset-0 bg-black/0 group-hover:bg-black/10 transition-colors flex items-center justify-center">

                            <svg className="w-5 h-5 text-white opacity-0 group-hover:opacity-100 transition-opacity drop-shadow-md" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0zM10 7v3m0 0v3m0-3h3m-3 0H7" /></svg>

                          </div>

                        </>

                      ) : (

                        <div className="w-full h-full bg-blue-100 text-blue-600 flex items-center justify-center font-bold text-lg sm:text-xl">

                          {getInitials(selectedStudent.name)}

                        </div>

                      )}

                    </div>



                    {/* Name, Status & Email */}

                    <div className="flex-1 min-w-0">

                      <div className="flex items-center gap-1.5 mb-1 flex-wrap min-w-0">

                        <h3 className="text-xs sm:text-base font-extrabold text-gray-900 leading-snug tracking-tight shrink-0 whitespace-normal sm:whitespace-nowrap" title={selectedStudent.name}>{selectedStudent.name}</h3>

                        {selectedStudent.studentStatus === 'out' ? (

                          String(selectedStudent.outingType || '').toLowerCase().includes('leave') ? (

                            <span className="shrink-0 px-2 py-0.5 rounded-md text-[9px] font-black uppercase tracking-wider bg-blue-50 text-blue-700 border border-blue-200 flex items-center gap-1 shadow-2xs">

                              <span>🏠</span>

                              <span>H-LEAVE</span>

                            </span>

                          ) : (

                            <span className="shrink-0 px-2 py-0.5 rounded-md text-[9px] font-black uppercase tracking-wider bg-amber-50 text-amber-800 border border-amber-200 flex items-center gap-1 shadow-2xs">

                              <span>🚪</span>

                              <span>G-PASS</span>

                            </span>

                          )

                        ) : (

                          <span className="shrink-0 px-2 py-0.5 rounded-md text-[9px] font-black uppercase tracking-wider bg-green-50 text-green-700 border border-green-200 flex items-center gap-1 shadow-2xs">

                            <span>●</span>

                            <span>IN</span>

                          </span>

                        )}

                        {Array.isArray(presentStudentIds) && presentStudentIds.includes(selectedStudent.id) && (

                          <span className="shrink-0 px-1.5 py-0.5 bg-green-100 text-green-700 text-[9px] font-black rounded-md border border-green-200 uppercase tracking-wide flex items-center gap-0.5">

                            <svg className="w-2.5 h-2.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" /></svg>

                            Present

                          </span>

                        )}

                        {selectedStudent.studentStatus === 'out' && (

                          <button

                            onClick={() => handleManualToggle(selectedStudent.id, "out")}

                            disabled={isTogglingStatus}

                            className="shrink-0 px-2 py-0.5 rounded-md bg-amber-500 text-white text-[9px] font-black uppercase tracking-wider hover:bg-amber-600 transition-all active:scale-95 flex items-center gap-1 shadow-2xs cursor-pointer sm:hidden"

                          >

                            <svg className="w-2.5 h-2.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M11 16l-4-4m0 0l4-4m-4 4h14m-5 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h7a3 3 0 013 3v1" /></svg>

                            Mark IN

                          </button>

                        )}

                      </div>



                      <p className="text-xs text-gray-500 font-medium truncate mb-2">{selectedStudent.email}</p>



                      {/* Profile Actions: Lock Status & Desktop Mark IN Toggle */}

                      <div className="flex flex-wrap items-center gap-2">

                        <button

                          onClick={() => handleToggleProfileLock(selectedStudent.id, !!selectedStudent.isProfileLocked)}

                          className={`px-2.5 py-1 rounded-lg text-[10px] font-black uppercase tracking-wider flex items-center gap-1.5 transition-all shadow-2xs border ${selectedStudent.isProfileLocked

                            ? "bg-amber-100 text-amber-800 border-amber-300 hover:bg-amber-200"

                            : "bg-blue-100 text-blue-800 border-blue-300 hover:bg-blue-200"

                            }`}

                        >

                          {selectedStudent.isProfileLocked ? (

                            <>

                              <svg className="w-3 h-3 text-amber-700" fill="none" stroke="currentColor" viewBox="0 0 24 24">

                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />

                              </svg>

                              Locked (Click to Unlock)

                            </>

                          ) : (

                            <>

                              <svg className="w-3 h-3 text-blue-700" fill="none" stroke="currentColor" viewBox="0 0 24 24">

                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M8 11V7a4 4 0 118 0m-4 8v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2z" />

                              </svg>

                              Unlocked (Click to Lock)

                            </>

                          )}

                        </button>



                        {selectedStudent.studentStatus === 'out' && (

                          <button

                            onClick={() => handleManualToggle(selectedStudent.id, "out")}

                            disabled={isTogglingStatus}

                            className="hidden sm:flex px-2.5 py-1 rounded-lg bg-amber-500 text-white text-[10px] font-black uppercase tracking-wider hover:bg-amber-600 transition-all active:scale-95 items-center gap-1.5 shadow-2xs cursor-pointer border border-amber-600"

                          >

                            <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M11 16l-4-4m0 0l4-4m-4 4h14m-5 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h7a3 3 0 013 3v1" /></svg>

                            Mark IN

                          </button>

                        )}

                      </div>



                      {selectedStudent.isProfileLocked && (

                        <p className={`text-[9px] text-amber-600 font-bold uppercase tracking-tight mt-1 ${selectedStudent.studentStatus === 'out' ? 'sm:hidden' : ''}`}>

                          Student cannot edit profile anymore

                        </p>

                      )}

                    </div>

                  </div>



                  {/* Right Side: Registration ID & ERP Barcode Ticket (Moved into Red Box Area) */}

                  {(selectedStudent.registrationId || selectedStudent.erpInformation) && (

                    <div className="w-full sm:w-auto sm:min-w-[230px] sm:max-w-[260px] bg-white/95 rounded-xl border border-blue-100 p-2.5 shadow-2xs">

                      <div className="grid grid-cols-2 gap-2 text-left mb-1">

                        {selectedStudent.registrationId && (

                          <div>

                            <p className="text-[8px] font-black text-blue-500 tracking-widest uppercase">Registration ID</p>

                            <p className="text-xs font-black text-blue-900 leading-tight">{selectedStudent.registrationId}</p>

                          </div>

                        )}

                        {selectedStudent.erpInformation && (

                          <div className="text-right">

                            <p className="text-[8px] font-black text-blue-500 tracking-widest uppercase">ERP ID</p>

                            <p className="text-xs font-black text-blue-900 leading-tight">{selectedStudent.erpInformation}</p>

                          </div>

                        )}

                      </div>

                      {selectedStudent.registrationId && (

                        <div className="pt-1.5 border-t border-blue-50 flex justify-center">

                          <div className="w-full max-w-[220px] overflow-hidden flex justify-center h-[26px]">

                            <Barcode

                              value={String(selectedStudent.registrationId)}

                              width={1.5}

                              height={26}

                              fontSize={9}

                              displayValue={false}

                              margin={0}

                            />

                          </div>

                        </div>

                      )}

                    </div>

                  )}



                </div>



                {/* Warden / Dean Action Buttons */}

                {(((canWardenEditSelectedStudent) || (title === "Dean Dashboard" && allowDeanEditProfile)) || 

                  ((canWardenRemoveSelectedStudent) || (title === "Dean Dashboard" && allowDeanRemoveStudent))) && (

                  <div className="mt-2.5 flex gap-2 w-full">

                    {((canWardenEditSelectedStudent) || (title === "Dean Dashboard" && allowDeanEditProfile)) && (

                      <button

                        onClick={() => {

                          const genderField = (Array.isArray(savedFormBuilderConfig) ? savedFormBuilderConfig : []).find(f => {

                            const label = String(f.label || "").toLowerCase().trim();

                            return label === 'gender' || label === 'sex';

                          });

                          

                          let initialGender = selectedStudent.gender || "";

                          if (!initialGender && selectedStudent.dynamicFields) {

                              if (genderField && selectedStudent.dynamicFields[genderField.id]) {

                                initialGender = selectedStudent.dynamicFields[genderField.id];

                              } else {

                                const keys = Object.keys(selectedStudent.dynamicFields);

                                const oldGenderKey = keys.find(k => k.startsWith('name_copy_') || k.toLowerCase().includes('gender') || k.toLowerCase().includes('sex'));

                                if (oldGenderKey) {

                                  initialGender = selectedStudent.dynamicFields[oldGenderKey];

                                }

                              }

                          }



                          setEditStudentForm({ 

                            ...selectedStudent,

                            gender: initialGender 

                          });

                          setEditErrors({});

                          setShowEditStudentModal(true);

                        }}

                        className="flex-1 py-1.5 rounded-lg border border-blue-600 text-blue-600 font-black uppercase tracking-wider hover:bg-blue-50 text-[10px] active:scale-95 transition-all flex items-center justify-center gap-1 bg-white shadow-2xs"

                      >

                        <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">

                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />

                        </svg>

                        Edit Profile

                      </button>

                    )}

                    {((canWardenRemoveSelectedStudent) || (title === "Dean Dashboard" && allowDeanRemoveStudent)) && (

                      <button

                        onClick={() => setShowDeleteConfirm(true)}

                        disabled={deletingStudentId === selectedStudent.id}

                        className="flex-1 py-1.5 rounded-lg bg-red-600 text-white font-black uppercase tracking-wider hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed text-[10px] active:scale-95 transition-all flex items-center justify-center gap-1 shadow-2xs"

                      >

                        <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">

                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />

                        </svg>

                        Remove Student

                      </button>

                    )}

                  </div>

                )}

              </div>



              {/* Balanced Details Grid (2-Column Responsive Layout) */}

              <div className="bg-slate-50/80 rounded-2xl p-3 sm:p-4 border border-slate-200/70 space-y-2.5">

                

                {/* Contact & Hostel Combined Single Card */}

                <div className="bg-white p-2.5 sm:p-3 rounded-xl border border-slate-100 shadow-2xs">

                  <div className="grid grid-cols-2 gap-2 sm:gap-3 text-sm divide-x divide-slate-100">

                    

                    {/* Column 1: Contact & Profile */}

                    <div className="space-y-1.5 min-w-0 pr-1.5 sm:pr-2">

                      <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest border-b border-slate-100 pb-1">Contact & Profile</p>

                      <div>

                        <p className="text-[10px] text-slate-400 font-bold uppercase">Phone Number</p>

                        <a href={`tel:${selectedStudent.phoneNumber}`} className="text-[10px] text-blue-600 font-bold hover:underline block truncate">

                          {selectedStudent.phoneNumber}

                        </a>

                      </div>

                      {selectedStudent.dob && (

                        <div>

                          <p className="text-[10px] text-slate-400 font-bold uppercase">Date of Birth</p>

                          <p className="text-[10px] text-slate-900 font-bold">{formatDate(selectedStudent.dob)}</p>

                        </div>

                      )}

                      {(selectedStudent.gender || selectedStudent.category) && (

                        <div className="grid grid-cols-2 gap-1 pt-0.5">

                          {selectedStudent.gender && (

                            <div>

                              <p className="text-[10px] text-slate-400 font-bold uppercase">Gender</p>

                              <p className="text-[10px] text-indigo-600 font-bold uppercase">{selectedStudent.gender}</p>

                            </div>

                          )}

                          {selectedStudent.category && (

                            <div>

                              <p className="text-[10px] text-slate-400 font-bold uppercase">Category</p>

                              <p className="text-[10px] text-blue-600 font-bold uppercase">{selectedStudent.category}</p>

                            </div>

                          )}

                        </div>

                      )}

                    </div>



                    {/* Column 2: Hostel & Room */}

                    <div className="space-y-1.5 min-w-0 pl-2 sm:pl-3">

                      <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest border-b border-slate-100 pb-1">Hostel & Room</p>

                      <div>

                        <p className="text-[10px] text-slate-400 font-bold uppercase">Hostel & Room</p>

                        <p className="text-[10px] text-slate-900 font-bold leading-tight">

                          {getHostelCategory(selectedStudent.hostelName) || selectedStudent.hostelName} <span className="text-slate-400">|</span> Room {selectedStudent.roomNumber}

                        </p>

                      </div>

                      {selectedStudent.floorNumber && (

                        <div>

                          <p className="text-[10px] text-slate-400 font-bold uppercase">Floor</p>

                          <p className="text-[10px] text-slate-900 font-bold">{normalizeFloorName(selectedStudent.floorNumber)}</p>

                        </div>

                      )}

                      {selectedStudent.joiningDate && (

                        <div>

                          <p className="text-[10px] text-slate-400 font-bold uppercase">Joined Date</p>

                          <p className="text-[10px] text-slate-700 font-bold">{formatDateDDMMYYYY(selectedStudent.joiningDate)}</p>

                        </div>

                      )}

                    </div>



                  </div>

                </div>



                {/* Academic Details */}

                {(selectedStudent.collegeName || selectedStudent.branch || selectedStudent.year) && (

                  <div className="bg-white p-2.5 sm:p-3 rounded-xl border border-slate-100 shadow-2xs">

                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1.5 border-b border-slate-100 pb-1">Academic Details</p>

                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 sm:gap-3">

                      {selectedStudent.collegeName && (

                        <div className="flex items-center gap-1.5 min-w-0">

                          <span className="text-[10px] text-slate-400 uppercase font-bold shrink-0">College</span>

                          <span className="text-[10px] text-slate-900 font-bold truncate">{selectedStudent.collegeName}</span>

                        </div>

                      )}

                      {selectedStudent.branch && (

                        <div className="flex items-center gap-1.5 min-w-0">

                          <span className="text-[10px] text-slate-400 uppercase font-bold shrink-0">Branch</span>

                          <span className="text-[10px] text-slate-900 font-bold truncate">{selectedStudent.branch}</span>

                        </div>

                      )}

                      {selectedStudent.year && (

                        <div className="flex items-center gap-1.5 min-w-0">

                          <span className="text-[10px] text-slate-400 uppercase font-bold shrink-0">Year</span>

                          <span className="text-[10px] text-slate-900 font-bold truncate">{selectedStudent.year}</span>

                        </div>

                      )}

                      {selectedStudent.semester && (

                        <div className="flex items-center gap-1.5 min-w-0">

                          <span className="text-[10px] text-slate-400 uppercase font-bold shrink-0">Sem</span>

                          <span className="text-[10px] text-slate-900 font-bold truncate">{selectedStudent.semester}</span>

                        </div>

                      )}

                      {selectedStudent.section && (

                        <div className="flex items-center gap-1.5 min-w-0">

                          <span className="text-[10px] text-slate-400 uppercase font-bold shrink-0">Section</span>

                          <span className="text-[10px] text-slate-900 font-bold truncate">{selectedStudent.section}</span>

                        </div>

                      )}

                    </div>

                  </div>

                )}



                {/* Guardian Info (Father & Mother Side-by-Side on Mobile) */}

                {(selectedStudent.fatherName || selectedStudent.motherName) && (

                  <div className="bg-white p-2.5 sm:p-3 rounded-xl border border-slate-100 shadow-2xs">

                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1.5 border-b border-slate-100 pb-1">Guardian Information</p>

                    <div className="grid grid-cols-2 gap-2 sm:gap-3">

                      {selectedStudent.fatherName && (() => {

                        const fNum = selectedStudent.fatherNumber || (selectedStudent as any).father_number || (selectedStudent.dynamicFields && (selectedStudent.dynamicFields.fatherNumber || selectedStudent.dynamicFields.fatherPhone || selectedStudent.dynamicFields.fathersPhoneNo || selectedStudent.dynamicFields.father_number));

                        return (

                          <div className="bg-slate-50/70 p-2 sm:p-2.5 rounded-lg border border-slate-100 min-w-0">

                            <p className="text-[10px] text-slate-400 uppercase font-bold">Father</p>

                            <p className="text-[10px] text-slate-900 font-bold break-words leading-tight">{selectedStudent.fatherName}</p>

                            {fNum && (

                              <a href={`tel:${fNum}`} className="text-blue-600 bg-blue-50 px-1.5 py-0.5 rounded text-[10px] font-bold inline-block hover:underline mt-0.5 break-all max-w-full">

                                {fNum}

                              </a>

                            )}

                          </div>

                        );

                      })()}

                      {selectedStudent.motherName && (() => {

                        const mNum = selectedStudent.motherNumber || (selectedStudent as any).mother_number || (selectedStudent.dynamicFields && (selectedStudent.dynamicFields.motherNumber || selectedStudent.dynamicFields.motherPhone || selectedStudent.dynamicFields.mothersPhoneNo || selectedStudent.dynamicFields.mother_number));

                        return (

                          <div className="bg-slate-50/70 p-2 sm:p-2.5 rounded-lg border border-slate-100 min-w-0">

                            <p className="text-[10px] text-slate-400 uppercase font-bold">Mother</p>

                            <p className="text-[10px] text-slate-900 font-bold break-words leading-tight">{selectedStudent.motherName}</p>

                            {mNum && (

                              <a href={`tel:${mNum}`} className="text-blue-600 bg-blue-50 px-1.5 py-0.5 rounded text-[10px] font-bold inline-block hover:underline mt-0.5 break-all max-w-full">

                                {mNum}

                              </a>

                            )}

                          </div>

                        );

                      })()}

                    </div>

                  </div>

                )}



                {/* Home State & Permanent Address */}

                {(() => {

                  const displayPermAddr = selectedStudent.permanentAddress || selectedStudent.permanent_address || selectedStudent.homePinCode || selectedStudent.address || (selectedStudent.dynamicFields && (selectedStudent.dynamicFields.permanentAddress || selectedStudent.dynamicFields.address || selectedStudent.dynamicFields.homePinCode));

                  if (!displayPermAddr && !selectedStudent.homeState) return null;

                  return (

                    <div className="bg-white p-2.5 sm:p-3 rounded-xl border border-slate-100 shadow-2xs space-y-2">

                      {selectedStudent.homeState && (

                        <div>

                          <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-0.5">Home State</p>

                          <p className="text-[10px] text-slate-900 font-bold break-words">{selectedStudent.homeState}</p>

                        </div>

                      )}

                      {displayPermAddr && (

                        <div>

                          <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-0.5">Permanent Address</p>

                          <p className="text-[10px] text-slate-800 font-bold leading-normal break-words whitespace-pre-wrap">{displayPermAddr}</p>

                        </div>

                      )}

                    </div>

                  );

                })()}



                {/* Local Guardian Details */}

                {(selectedStudent.localGuardianAddress || selectedStudent.localGuardianPhoneNumber) && (

                  <div className="bg-white p-2.5 sm:p-3 rounded-xl border border-slate-100 shadow-2xs">

                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1 border-b border-slate-100 pb-1">Local Guardian Details</p>

                    <div className="space-y-1">

                      {selectedStudent.localGuardianAddress && (

                        <p className="text-[10px] text-slate-700 font-medium leading-relaxed break-words whitespace-pre-wrap">

                          {selectedStudent.localGuardianAddress}

                        </p>

                      )}

                      {selectedStudent.localGuardianPhoneNumber && (

                        <div className="flex items-center gap-2 pt-0.5">

                          <span className="text-[10px] text-slate-400 uppercase font-bold">Phone:</span>

                          <a href={`tel:${selectedStudent.localGuardianPhoneNumber}`} className="text-blue-600 bg-blue-50 px-1.5 py-0.5 rounded text-[10px] font-bold inline-block hover:underline break-all">

                            {selectedStudent.localGuardianPhoneNumber}

                          </a>

                        </div>

                      )}

                    </div>

                  </div>

                )}



                {/* Custom Fields */}

                {(() => {

                  const standardFieldIds = new Set([

                    'name', 'email', 'phoneNumber', 'gender', 'dob', 'category', 'erpInformation',

                    'registrationId', 'collegeName', 'branch', 'year', 'semester', 'section', 'hostelName',

                    'roomNumber', 'floorNumber', 'joiningDate', 'fatherName', 'fatherNumber',

                    'motherName', 'motherNumber', 'homePinCode', 'homeState', 'permanentAddress', 'address', 'homeAddress', 'permanent_address', 'fullAddress',

                    'localGuardianAddress', 'localGuardianPhoneNumber', 'profilePicture'

                  ]);

                  const customFields = (Array.isArray(savedFormBuilderConfig) ? savedFormBuilderConfig : []).filter(f => {

                    if (!f.visible) return false;

                    if (standardFieldIds.has(f.id)) return false;

                    const labelLower = (f.label || "").toLowerCase().trim();

                    const idLower = (f.id || "").toLowerCase().trim();

                    if (labelLower === 'gender' || labelLower === 'sex') return false;

                    if (labelLower.includes('permanent address') || labelLower.includes('home address') || idLower.includes('permanentaddress') || idLower.includes('address')) return false;

                    return true;

                  });



                  const populatedCustomFields = customFields.filter(f => selectedStudent.dynamicFields?.[f.id]);

                  if (populatedCustomFields.length === 0) return null;



                  return (

                    <div className="bg-white p-2.5 sm:p-3 rounded-xl border border-slate-100 shadow-2xs">

                      <p className="text-[8px] sm:text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1.5 border-b border-slate-100 pb-1">Custom Fields</p>

                      <div className="grid grid-cols-2 gap-2 sm:gap-3">

                        {populatedCustomFields.map(f => (

                          <div key={f.id}>

                            <p className="text-[8px] sm:text-[9px] text-slate-400 uppercase font-bold">{f.label}</p>

                            <p className="text-[10px] sm:text-xs text-slate-900 font-bold uppercase break-words">{selectedStudent.dynamicFields?.[f.id]}</p>

                          </div>

                        ))}

                      </div>

                    </div>

                  );

                })()}



              </div>



              {showRemoveButton && (

                <div className="grid grid-cols-4 gap-1.5 sm:gap-2 md:gap-3 mt-4">

                  <div className="relative">

                    <button

                      onClick={() => setShowAttendanceModeSelector(!showAttendanceModeSelector)}

                      className="w-full h-full flex flex-col sm:flex-row items-center justify-center text-center gap-0.5 sm:gap-2 px-1 sm:px-4 py-2 sm:py-2 rounded-lg sm:rounded-xl border sm:border-2 border-indigo-600 text-indigo-600 font-bold transition-all hover:bg-indigo-50 text-[8px] sm:text-xs md:text-sm cursor-pointer"

                    >

                      <span className="text-sm sm:text-lg">

                        {(!selectedStudent.attendanceMode || selectedStudent.attendanceMode === 'default') ? '🛡️' :

                          selectedStudent.attendanceMode === 'gps-only' ? '📍' :

                            selectedStudent.attendanceMode === 'biometric' ? '👆' : '📸'}

                      </span>

                      <span className="leading-tight break-words font-extrabold">

                        {(!selectedStudent.attendanceMode || selectedStudent.attendanceMode === 'default') ? 'Security' :

                          selectedStudent.attendanceMode === 'gps-only' ? 'GPS Only' :

                            selectedStudent.attendanceMode === 'biometric' ? 'Biometric' : 'Strict'}

                      </span>

                    </button>

                    {showAttendanceModeSelector && (

                      <div className="absolute bottom-full left-0 mb-2 w-48 bg-white rounded-xl shadow-2xl border border-gray-100 p-1.5 z-50 flex flex-col gap-1 animate-in zoom-in-95 duration-200 origin-bottom-left">

                        <div className="text-[10px] font-black text-gray-400 uppercase tracking-widest px-2 py-1">Set Attendance Mode</div>

                        <button

                          onClick={() => handleUpdateAttendanceMode(selectedStudent.id, 'default')}

                          className={`w-full text-left px-3 py-2 rounded-lg text-xs font-bold transition-all flex items-center gap-2 ${(!selectedStudent.attendanceMode || selectedStudent.attendanceMode === 'default') ? 'bg-indigo-50 text-indigo-700' : 'hover:bg-gray-50 text-gray-600'}`}

                        >

                          <span>🛡️</span> Default (Hostel)

                        </button>

                        <button

                          onClick={() => handleUpdateAttendanceMode(selectedStudent.id, 'gps-only')}

                          className={`w-full text-left px-3 py-2 rounded-lg text-xs font-bold transition-all flex items-center gap-2 ${selectedStudent.attendanceMode === 'gps-only' ? 'bg-amber-50 text-amber-700' : 'hover:bg-gray-50 text-gray-600'}`}

                        >

                          <span>📍</span> GPS Only

                        </button>

                        <button

                          onClick={() => handleUpdateAttendanceMode(selectedStudent.id, 'biometric')}

                          className={`w-full text-left px-3 py-2 rounded-lg text-xs font-bold transition-all flex items-center gap-2 ${selectedStudent.attendanceMode === 'biometric' ? 'bg-blue-50 text-blue-700' : 'hover:bg-gray-50 text-gray-600'}`}

                        >

                          <span>👆</span> Biometric

                        </button>

                        <button

                          onClick={() => handleUpdateAttendanceMode(selectedStudent.id, 'strict')}

                          className={`w-full text-left px-3 py-2 rounded-lg text-xs font-bold transition-all flex items-center gap-2 ${selectedStudent.attendanceMode === 'strict' ? 'bg-green-50 text-green-700' : 'hover:bg-gray-50 text-gray-600'}`}

                        >

                          <span>📸</span> Camera (Strict)

                        </button>

                      </div>

                    )}

                  </div>

                  <button

                    onClick={() => handleResetDeviceID(selectedStudent.id)}

                    className="w-full h-full flex flex-col sm:flex-row items-center justify-center text-center gap-0.5 sm:gap-2 px-1 sm:px-4 py-2 sm:py-2 rounded-lg sm:rounded-xl border sm:border-2 border-amber-600 text-amber-600 font-bold transition-all hover:bg-amber-50 text-[8px] sm:text-xs md:text-sm cursor-pointer"

                  >

                    <svg className="w-3.5 h-3.5 sm:w-5 sm:h-5 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">

                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 18h.01M8 21h8a2 2 0 002-2V5a2 2 0 00-2-2H8a2 2 0 00-2 2v14a2 2 0 002 2z" />

                    </svg>

                    <span className="leading-tight break-words font-extrabold">Reset Device ID</span>

                  </button>

                  <button

                    onClick={() => {

                      // Find gender value from dynamic fields if not present on standard field

                      const genderField = savedFormBuilderConfig.find(f => {

                        const label = String(f.label || "").toLowerCase().trim();

                        return label === 'gender' || label === 'sex';

                      });

                      

                      let initialGender = selectedStudent.gender || "";

                      if (!initialGender && selectedStudent.dynamicFields) {

                        if (genderField && selectedStudent.dynamicFields[genderField.id]) {

                          initialGender = selectedStudent.dynamicFields[genderField.id];

                        } else {

                          const keys = Object.keys(selectedStudent.dynamicFields);

                          const oldGenderKey = keys.find(k => k.startsWith('name_copy_') || k.toLowerCase().includes('gender') || k.toLowerCase().includes('sex'));

                          if (oldGenderKey) {

                            initialGender = selectedStudent.dynamicFields[oldGenderKey];

                          }

                        }

                      }



                      setEditStudentForm({ 

                        ...selectedStudent,

                        gender: initialGender 

                      });

                      setEditErrors({});

                      setShowEditStudentModal(true);

                    }}

                    className="w-full h-full flex flex-col sm:flex-row items-center justify-center text-center gap-0.5 sm:gap-2 px-1 sm:px-4 py-2 sm:py-2 rounded-lg sm:rounded-xl border sm:border-2 border-blue-600 text-blue-600 font-bold transition-all hover:bg-blue-50 text-[8px] sm:text-xs md:text-sm cursor-pointer"

                  >

                    <svg className="w-3.5 h-3.5 sm:w-5 sm:h-5 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">

                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />

                    </svg>

                    <span className="leading-tight break-words font-extrabold">Edit Details</span>

                  </button>

                  <button

                    onClick={() => setShowDeleteConfirm(true)}

                    disabled={deletingStudentId === selectedStudent.id}

                    className="w-full h-full flex flex-col sm:flex-row items-center justify-center text-center gap-0.5 sm:gap-2 px-1 sm:px-4 py-2 sm:py-2 rounded-lg sm:rounded-xl bg-red-600 text-white font-bold transition-all hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed text-[8px] sm:text-xs md:text-sm shadow-md sm:shadow-lg shadow-red-100 cursor-pointer"

                  >

                    <svg className="w-3.5 h-3.5 sm:w-5 sm:h-5 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">

                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />

                    </svg>

                    <span className="leading-tight break-words font-extrabold">Remove Student</span>

                  </button>

                </div>

              )}



              <div className="mb-6 bg-slate-50 rounded-2xl p-4 border border-slate-100">

                <div className="flex items-center gap-2 mb-3">

                  <span className="text-lg">🛡️</span>

                  <h3 className="text-sm font-bold text-slate-800 uppercase tracking-tight">Secure Device Info</h3>

                </div>

                <div className="grid grid-cols-2 gap-4">

                  <div className="space-y-1">

                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Device Status</p>

                    <div className="flex items-center gap-1.5">

                      <div className={`w-2 h-2 rounded-full ${(selectedStudent.deviceId || (selectedStudent.webAuthnCredentials && selectedStudent.webAuthnCredentials.length > 0)) ? 'bg-green-500 animate-pulse' : 'bg-red-500'}`} />

                      <p className={`text-xs font-bold ${(selectedStudent.deviceId || (selectedStudent.webAuthnCredentials && selectedStudent.webAuthnCredentials.length > 0)) ? 'text-green-700' : 'text-red-700'}`}>

                        {(selectedStudent.deviceId || (selectedStudent.webAuthnCredentials && selectedStudent.webAuthnCredentials.length > 0)) ? 'Linked & Verified' : 'Not Registered'}

                      </p>

                    </div>

                  </div>

                  <div className="space-y-1">

                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Device Changes</p>

                    <p className="text-xs font-bold text-slate-700">

                      {selectedStudent.deviceResetCount || 0} Times Reset

                    </p>

                  </div>

                  <div className="col-span-2 space-y-1 pt-1 border-t border-slate-200/50">

                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Hardware ID Token</p>

                    <p className="text-[10px] font-medium text-slate-500 font-mono break-all line-clamp-1">

                      {selectedStudent.deviceId || (selectedStudent.webAuthnCredentials?.[0]?.credentialID) || 'No unique key saved in database'}

                    </p>

                  </div>



                  {selectedStudent.deviceHistory && selectedStudent.deviceHistory.length > 0 && (

                    <div className="col-span-2 space-y-2 mt-1 pt-2 border-t border-slate-200/50">

                      <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Device Log (Change History)</p>

                      <div className="max-h-32 overflow-y-auto space-y-2 pr-1 custom-scrollbar">

                        {selectedStudent.deviceHistory.map((history, idx) => (

                          <div key={idx} className="bg-white p-2 rounded-xl border border-slate-200/60 shadow-sm flex flex-col gap-1 hover:border-blue-200 transition-colors">

                            <div className="flex items-center justify-between">

                              <span className={`text-[8px] font-black px-1.5 py-0.5 rounded uppercase tracking-widest ${history.action === 'registered' ? 'bg-blue-50 text-blue-600' : 'bg-amber-50 text-amber-600'}`}>

                                {history.action === 'registered' ? 'NEW LINK' : 'RESET LOG'}

                              </span>

                              <span className="text-[8px] font-bold text-slate-400">

                                {formatDateTimeDDMMYYYY(history.timestamp)}

                              </span>

                            </div>

                            <p className="text-[9px] font-mono text-slate-600 break-all leading-tight">

                              <span className="text-slate-400 mr-1">{idx + 1}.</span> {history.deviceId}

                            </p>

                          </div>

                        ))}

                      </div>

                    </div>

                  )}

                </div>

              </div>



              <div className="pt-2 border-t border-slate-200/60">

                {/* 4-Tab Navigation Bar: Strictly within marked container with optimized font size */}

                <div className="flex bg-slate-100/90 p-1 rounded-xl gap-0.5 sm:gap-1 mb-3.5 border border-slate-200/70">

                  <button

                    type="button"

                    onClick={() => setStudentHistoryTab("permissions")}

                    className={`flex-1 py-1.5 sm:py-2 px-0.5 xs:px-1 sm:px-1.5 rounded-lg text-[8px] xs:text-[9px] sm:text-[11px] font-black transition-all flex items-center justify-center gap-0.5 xs:gap-1 cursor-pointer whitespace-nowrap overflow-hidden ${

                      studentHistoryTab === "permissions"

                        ? "bg-white text-blue-700 shadow-xs border border-blue-100"

                        : "text-slate-500 hover:text-slate-800 hover:bg-white/60"

                    }`}

                  >

                    <span className="shrink-0 text-[10px] sm:text-xs">📋</span>

                    <span className="whitespace-nowrap tracking-tight">PERMISSION</span>

                    <span className={`text-[7.5px] xs:text-[8px] sm:text-[9px] px-1 py-0.2 rounded-full font-black shrink-0 ${

                      studentHistoryTab === "permissions" ? "bg-blue-100 text-blue-800" : "bg-slate-200 text-slate-600"

                    }`}>

                      {studentPermissionsList.length}

                    </span>

                  </button>



                  <button

                    type="button"

                    onClick={() => setStudentHistoryTab("home_leave")}

                    className={`flex-1 py-1.5 sm:py-2 px-0.5 xs:px-1 sm:px-1.5 rounded-lg text-[8px] xs:text-[9px] sm:text-[11px] font-black transition-all flex items-center justify-center gap-0.5 xs:gap-1 cursor-pointer whitespace-nowrap overflow-hidden ${

                      studentHistoryTab === "home_leave"

                        ? "bg-white text-amber-700 shadow-xs border border-amber-100"

                        : "text-slate-500 hover:text-slate-800 hover:bg-white/60"

                    }`}

                  >

                    <span className="shrink-0 text-[10px] sm:text-xs">🏠</span>

                    <span className="whitespace-nowrap tracking-tight">HOME-LEAVE</span>

                    <span className={`text-[7.5px] xs:text-[8px] sm:text-[9px] px-1 py-0.2 rounded-full font-black shrink-0 ${

                      studentHistoryTab === "home_leave" ? "bg-amber-100 text-amber-800" : "bg-slate-200 text-slate-600"

                    }`}>

                      {studentHomeLeaves.length}

                    </span>

                  </button>



                  <button

                    type="button"

                    onClick={() => setStudentHistoryTab("gate_pass")}

                    className={`flex-1 py-1.5 sm:py-2 px-0.5 xs:px-1 sm:px-1.5 rounded-lg text-[8px] xs:text-[9px] sm:text-[11px] font-black transition-all flex items-center justify-center gap-0.5 xs:gap-1 cursor-pointer whitespace-nowrap overflow-hidden ${

                      studentHistoryTab === "gate_pass"

                        ? "bg-white text-indigo-700 shadow-xs border border-indigo-100"

                        : "text-slate-500 hover:text-slate-800 hover:bg-white/60"

                    }`}

                  >

                    <span className="shrink-0 text-[10px] sm:text-xs">🎫</span>

                    <span className="whitespace-nowrap tracking-tight">GATE-PASS</span>

                    <span className={`text-[7.5px] xs:text-[8px] sm:text-[9px] px-1 py-0.2 rounded-full font-black shrink-0 ${

                      studentHistoryTab === "gate_pass" ? "bg-indigo-100 text-indigo-800" : "bg-slate-200 text-slate-600"

                    }`}>

                      {studentGatePasses.length}

                    </span>

                  </button>



                  <button

                    type="button"

                    onClick={() => setStudentHistoryTab("attendance")}

                    className={`flex-1 py-1.5 sm:py-2 px-0.5 xs:px-1 sm:px-1.5 rounded-lg text-[8px] xs:text-[9px] sm:text-[11px] font-black transition-all flex items-center justify-center gap-0.5 xs:gap-1 cursor-pointer whitespace-nowrap overflow-hidden ${

                      studentHistoryTab === "attendance"

                        ? "bg-white text-emerald-700 shadow-xs border border-emerald-100"

                        : "text-slate-500 hover:text-slate-800 hover:bg-white/60"

                    }`}

                  >

                    <span className="shrink-0 text-[10px] sm:text-xs">🌙</span>

                    <span className="whitespace-nowrap tracking-tight">ATTENDANCE</span>

                    <span className={`text-[7.5px] xs:text-[8px] sm:text-[9px] px-1 py-0.2 rounded-full font-black shrink-0 ${

                      studentHistoryTab === "attendance" ? "bg-emerald-100 text-emerald-800" : "bg-slate-200 text-slate-600"

                    }`}>

                      {studentAttendances.length}

                    </span>

                  </button>

                </div>



                {/* Loading State */}

                {isLoadingStudentHistory ? (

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

                        {studentPermissionsList.length === 0 ? (

                          <div className="p-6 text-center bg-slate-50/70 border border-dashed border-slate-200 rounded-2xl">

                            <span className="text-2xl block mb-1.5">📋</span>

                            <p className="text-xs font-bold text-slate-700">No Permission records found</p>

                            <p className="text-[11px] text-slate-400 mt-0.5">This student has not submitted any permissions yet.</p>

                          </div>

                        ) : (

                          studentPermissionsList.map((permission, idx) => {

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



                            return (

                              <div

                                key={permission.id || permission._id || idx}

                                className="rounded-xl p-3 sm:p-3.5 border border-slate-200/80 bg-white hover:border-slate-300 transition-all shadow-2xs"

                              >

                                <div className="flex justify-between items-start mb-2 gap-2">

                                  <div className="space-y-0.5">

                                    <div className="flex items-center gap-1.5 mb-1">

                                      {String(permission.requestType || '').toLowerCase().includes('short') ? (

                                        <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-amber-50 text-amber-700 border border-amber-300 text-[8px] font-black uppercase tracking-wider">

                                          <span>⏱️</span> SHORT-LEAVE

                                        </span>

                                      ) : (

                                        <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-purple-50 text-purple-700 border border-purple-200 text-[8px] font-black uppercase tracking-wider">

                                          <span>🏠</span> HOME-LEAVE

                                        </span>

                                      )}

                                    </div>

                                    <p className="text-xs sm:text-[13px] font-black text-[#2D5A9E] leading-tight">

                                      {fromFormatted}

                                    </p>

                                    <p className="text-xs sm:text-[13px] font-black text-[#2D5A9E] leading-tight">

                                      To {toFormatted}

                                    </p>

                                    {(() => {

                                      const fromMs = permission.fromDateTime ? new Date(permission.fromDateTime).getTime() : 0;

                                      const toMs = permission.toDateTime ? new Date(permission.toDateTime).getTime() : 0;

                                      let durationStr = "";

                                      if (fromMs && toMs && toMs > fromMs) {

                                        const diffMs = toMs - fromMs;

                                        const totalHours = Math.floor(diffMs / (1000 * 60 * 60));

                                        const days = Math.floor(totalHours / 24);

                                        const hours = totalHours % 24;

                                        if (days > 0 && hours > 0) durationStr = `${days}d ${hours}h`;

                                        else if (days > 0) durationStr = `${days}d`;

                                        else if (hours > 0) durationStr = `${hours}h`;

                                        else durationStr = `${Math.round(diffMs / 60000)}m`;

                                      }



                                      return (

                                        <div className="pt-1 flex items-center gap-1.5 flex-nowrap shrink-0">

                                          {durationStr && (

                                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-blue-50/90 text-blue-800 border border-blue-200 text-[9px] font-bold shadow-2xs leading-tight whitespace-nowrap shrink-0">

                                              <span className="text-slate-500 font-semibold">Duration:</span>

                                              <span className="font-extrabold text-blue-700">{durationStr}</span>

                                            </span>

                                          )}



                                          <button

                                            onClick={() => openEditLeaveModal(permission)}

                                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-blue-50 text-blue-700 border border-blue-200 hover:bg-blue-100 transition-colors text-[9px] font-bold shadow-2xs w-fit cursor-pointer leading-tight whitespace-nowrap shrink-0"

                                            title="Edit Leave Dates / Extend Return Date"

                                          >

                                            <span>✏️</span> Edit Leave

                                          </button>

                                        </div>

                                      );

                                    })()}

                                  </div>



                                  <div className="flex items-center gap-1.5 shrink-0">

                                    {(permission.parentConsentUrl || (permission as any).consentVideoUrl || (permission as any).videoUrl || (permission as any).parentVideoUrl) && (

                                      <button

                                        onMouseEnter={() => prefetchVideo((permission.parentConsentUrl || (permission as any).consentVideoUrl || (permission as any).videoUrl || (permission as any).parentVideoUrl)!)}

                                        onClick={(e) => {

                                          e.preventDefault();

                                          const videoSrc = (permission.parentConsentUrl || (permission as any).consentVideoUrl || (permission as any).videoUrl || (permission as any).parentVideoUrl)!;

                                          setActiveConsentVideoUrl(

                                            resolveConsentVideoSrc(

                                              videoSrc,

                                              prefetchedVideoUrls

                                            )

                                          );

                                        }}

                                        className="text-[9px] font-black text-indigo-600 bg-indigo-50 border border-indigo-200 px-2 py-0.5 rounded-md uppercase tracking-wider hover:bg-indigo-100 transition-all flex items-center gap-1 cursor-pointer"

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



                                <p className="text-xs text-slate-800 leading-relaxed font-medium bg-slate-50/60 p-2 rounded-lg border border-slate-100">

                                  {permission.reason || "No reason specified"}

                                </p>

                                <div className="mt-1.5 pt-1.5 border-t border-slate-100 flex flex-wrap items-center gap-1.5 text-[9.5px] sm:text-[10px] text-slate-600 font-bold">

                                  {/* 1. Parent Consent Badge (Before Warden) */}

                                  {(permission.parentConsentUrl || (permission as any).consentVideoUrl || (permission as any).videoUrl || (permission as any).parentVideoUrl) ? (

                                    <button

                                      type="button"

                                      onMouseEnter={() => prefetchVideo((permission.parentConsentUrl || (permission as any).consentVideoUrl || (permission as any).videoUrl || (permission as any).parentVideoUrl)!)}

                                      onClick={(e) => {

                                        e.preventDefault();

                                        const videoSrc = (permission.parentConsentUrl || (permission as any).consentVideoUrl || (permission as any).videoUrl || (permission as any).parentVideoUrl)!;

                                        setActiveConsentVideoUrl(

                                          resolveConsentVideoSrc(

                                            videoSrc,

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

                              </div>

                            );

                          })

                        )}

                      </div>

                    )}



                    {/* TAB 2: HOME-LEAVE HISTORY WITH MONTH CALENDAR VIEW */}

                    <StudentHomeLeaveTab
                      studentHistoryTab={studentHistoryTab}
                      selectedStudent={selectedStudent}
                      studentHomeLeaves={studentHomeLeaves}
                      homeLeaveCalendarMonth={homeLeaveCalendarMonth}
                      setHomeLeaveCalendarMonth={setHomeLeaveCalendarMonth}
                      selectedHomeLeaveDate={selectedHomeLeaveDate}
                      setSelectedHomeLeaveDate={setSelectedHomeLeaveDate}
                      showMonthHomeLeaves={showMonthHomeLeaves}
                      setShowMonthHomeLeaves={setShowMonthHomeLeaves}
                      homeLeaveViewMode={homeLeaveViewMode}
                      setHomeLeaveViewMode={setHomeLeaveViewMode}
                      filter={filter}
                      setActiveConsentVideoUrl={setActiveConsentVideoUrl}
                      openEditLeaveModal={openEditLeaveModal}
                      formatGateDisplayName={formatGateDisplayName}
                      prefetchedVideoUrls={prefetchedVideoUrls}
                    />

                    <StudentGatePassTab
                      studentHistoryTab={studentHistoryTab}
                      selectedStudent={selectedStudent}
                      studentGatePasses={studentGatePasses}
                      gatePassCalendarMonth={gatePassCalendarMonth}
                      setGatePassCalendarMonth={setGatePassCalendarMonth}
                      selectedGatePassDate={selectedGatePassDate}
                      setSelectedGatePassDate={setSelectedGatePassDate}
                      showMonthOutings={showMonthOutings}
                      setShowMonthOutings={setShowMonthOutings}
                      gatePassViewMode={gatePassViewMode}
                      setGatePassViewMode={setGatePassViewMode}
                      filter={filter}
                      formatGateDisplayName={formatGateDisplayName}
                    />

                    <StudentAttendanceTab
                      studentHistoryTab={studentHistoryTab}
                      selectedStudent={selectedStudent}
                      studentAttendances={studentAttendances}
                      studentHomeLeaves={studentHomeLeaves}
                      attendanceCalendarMonth={attendanceCalendarMonth}
                      setAttendanceCalendarMonth={setAttendanceCalendarMonth}
                      selectedAttendanceDate={selectedAttendanceDate}
                      setSelectedAttendanceDate={setSelectedAttendanceDate}
                      showMonthAttendance={showMonthAttendance}
                      setShowMonthAttendance={setShowMonthAttendance}
                      studentAttendanceViewMode={studentAttendanceViewMode}
                      setStudentAttendanceViewMode={setStudentAttendanceViewMode}
                      hostelLocations={hostelLocations}
                      filter={filter}
                      formatWardenDisplayName={formatWardenDisplayName}
                      getHostelCategory={getHostelCategory}
                    />

                  </>

                )}

              </div>

            </div>

          </div>

        </div>
  );
}
