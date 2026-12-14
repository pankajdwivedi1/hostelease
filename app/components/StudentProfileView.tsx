"use client";

import React from "react";
import { useRouter } from "next/navigation";
import Barcode from "react-barcode";
import VideoCallButton from "@/components/video-call/VideoCallButton";
import { formatDateDDMMYYYY } from "@/lib/dateFormat";

function getInitials(name: string): string {
  if (!name) return "ST";
  return name.split(" ").map(p => p[0]).filter(Boolean).slice(0, 2).join("").toUpperCase();
}

function formatDate(date: any): string {
  if (!date || date === "N/A") return "N/A";
  const formatted = formatDateDDMMYYYY(date);
  return formatted || String(date);
}

export interface StudentProfileViewProps {
  studentProfile: any;
  tenantName?: string;
  missingRequiredFields: string[];
  setShowProfile: (val: boolean) => void;
  mobileProfileTab: string;
  setMobileProfileTab: React.Dispatch<React.SetStateAction<"academic" | "family" | "personal">>;
  formBuilderConfig?: any;
  wardenContactPhone?: string;
  wardenContactInfo?: any;
  deanContactPhone?: string;
  deanContactInfo?: any;
  setShowUndertakingModal: (val: boolean) => void;
  enableVideoVoiceCall?: boolean;
  isRegisteringDevice?: boolean;
  handleRegisterDevice?: () => void;
}

export default function StudentProfileView({
  studentProfile,
  tenantName,
  missingRequiredFields,
  setShowProfile,
  mobileProfileTab,
  setMobileProfileTab,
  formBuilderConfig,
  wardenContactPhone,
  wardenContactInfo,
  deanContactPhone,
  deanContactInfo,
  setShowUndertakingModal,
  enableVideoVoiceCall,
  isRegisteringDevice,
  handleRegisterDevice,
}: StudentProfileViewProps) {
  const router = useRouter();

  return (
                        <>
                            <div className="flex items-center gap-2.5 sm:gap-4 mb-1 sm:mb-4 pt-0">
                                <button
                                    onClick={() => {
                                        if (missingRequiredFields.length > 0) {
                                            alert("Please update your profile details (Missing: " + missingRequiredFields.join(", ") + ") before closing.");
                                            return;
                                        }
                                        setShowProfile(false);
                                    }}
                                    className={`w-7.5 h-7.5 sm:w-10 sm:h-10 rounded-full border border-solid border-[#9CA3AF] bg-white text-foreground flex items-center justify-center transition-colors hover:bg-filler flex-shrink-0 ${missingRequiredFields.length > 0 ? 'opacity-50 cursor-not-allowed' : ''}`}
                                >
                                    <svg className="w-4 h-4 sm:w-5 sm:h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                                    </svg>
                                </button>
                                <div>
                                    <h1 className="text-sm sm:text-base font-bold text-foreground">Profile</h1>
                                </div>
                            </div>

                            <div className="rounded-lg border border-solid border-[#9CA3AF] bg-filler p-1 sm:p-4 md:p-6">

                                {/* ⚡ MANDATORY UPDATE WARNING */}
                                {missingRequiredFields.length > 0 && (
                                    <div className="mb-6 bg-red-50 border-l-4 border-red-500 p-4 rounded-r-lg shadow-sm animate-pulse">
                                        <div className="flex items-start">
                                            <div className="flex-shrink-0">
                                                <svg className="h-5 w-5 text-red-500" viewBox="0 0 20 20" fill="currentColor">
                                                    <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                                                </svg>
                                            </div>
                                            <div className="ml-3">
                                                <h3 className="text-sm font-bold text-red-800 uppercase tracking-wide">Action Required</h3>
                                                <p className="text-sm text-red-700 mt-1">
                                                    You must update your profile to continue. <br />
                                                    <span className="font-bold">Missing Fields:</span> {missingRequiredFields.join(", ")}
                                                </p>
                                                <button
                                                    onClick={() => router.push('/onboarding')}
                                                    className="mt-3 px-4 py-2 bg-red-600 text-white text-xs font-bold uppercase rounded-lg shadow hover:bg-red-700 transition-colors"
                                                >
                                                    Update Profile Now &rarr;
                                                </button>
                                            </div>
                                        </div>
                                    </div>
                                )}

                                <div className="space-y-1.5 sm:space-y-4">
                                    {/* 💳 Smart Student ID Badge Header (Light Abstract Card Style) */}
                                    <div className="bg-gradient-to-r from-orange-50/80 via-amber-50/40 to-blue-50/60 border border-orange-200/80 rounded-2xl p-1.5 sm:p-4 text-slate-900 shadow-sm relative">
                                        <div className="flex items-center justify-between gap-3">
                                            <div className="flex-1 space-y-1 min-w-0">
                                                <span className="inline-block text-[8px] sm:text-[9px] font-black uppercase tracking-widest bg-orange-100/80 text-orange-800 px-2.5 py-0.5 rounded-full border border-orange-200">
                                                    Digital Hostel ID Pass
                                                </span>
                                                <h3 className="text-[10px] sm:text-xs font-black uppercase tracking-tight leading-tight text-slate-500 truncate">
                                                    {tenantName || studentProfile?.tenant?.name || studentProfile?.collegeName || "Campus Hostel"}
                                                </h3>
                                                <div className="pt-0.5">
                                                    <div className="flex items-center gap-1.5 flex-wrap">
                                                        <h2 className="text-sm sm:text-base font-black text-slate-900 leading-tight truncate">{studentProfile.name}</h2>
                                                        {studentProfile.studentStatus === 'out' ? (
                                                            String(studentProfile.outingType || '').toLowerCase().includes('leave') ? (
                                                                <span className="px-2 py-0.5 rounded text-[8px] font-black uppercase tracking-wider bg-blue-100 text-blue-800 border border-blue-200 flex items-center gap-1">
                                                                    <span>🏠</span> HOME-LEAVE
                                                                </span>
                                                            ) : (
                                                                <span className="px-2 py-0.5 rounded text-[8px] font-black uppercase tracking-wider bg-amber-100 text-amber-800 border border-amber-200 flex items-center gap-1">
                                                                    <span>🚪</span> GATE-PASS
                                                                </span>
                                                            )
                                                        ) : (
                                                            <span className="px-2 py-0.5 rounded text-[8px] font-black uppercase tracking-wider bg-emerald-100 text-emerald-700 border border-emerald-200 flex items-center gap-1">
                                                                <span>●</span> IN CAMPUS
                                                            </span>
                                                        )}
                                                    </div>
                                                    <p className="text-[9.5px] text-slate-500 font-semibold truncate mt-0.5 font-mono">
                                                        {(() => {
                                                            let em = studentProfile.email || (studentProfile as any).emailAddress || (studentProfile as any).studentEmail || (studentProfile as any).dynamicFields?.email || (studentProfile as any).dynamicFields?.emailAddress || "";
                                                            if (!em && studentProfile.dynamicFields) {
                                                                for (const [k, v] of Object.entries(studentProfile.dynamicFields)) {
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
                                            </div>

                                            {/* 🖼️ Square Border Photo on Top Right Corner */}
                                            <div className="w-14 h-16 sm:w-20 sm:h-24 rounded-xl border-2 border-white bg-slate-900 text-white flex items-center justify-center font-black text-base flex-shrink-0 overflow-hidden shadow-md ring-2 ring-orange-200/60">
                                                {studentProfile.profilePicture ? (
                                                    <img
                                                        src={studentProfile.profilePicture}
                                                        alt={studentProfile.name}
                                                        className="w-full h-full object-cover"
                                                    />
                                                ) : (
                                                    getInitials(studentProfile.name)
                                                )}
                                            </div>
                                        </div>

                                        {/* 🏢 Single Line for Hostel, Room, College & Branch (No Background Box) */}
                                        <div className="mt-1.5 sm:mt-2.5 pt-0.5 flex items-center justify-between gap-1 sm:gap-2 overflow-x-auto no-scrollbar text-slate-700">
                                            <div className="flex items-center gap-1 min-w-0">
                                                <span className="text-[8px]">🏢</span>
                                                <span className="text-[9px] sm:text-[10px] font-extrabold whitespace-nowrap text-slate-800">{studentProfile.hostelName || "Not Assigned"}</span>
                                            </div>
                                            <span className="text-slate-300 text-[9px]">|</span>
                                            <div className="flex items-center gap-1 min-w-0">
                                                <span className="text-[8px]">🚪</span>
                                                <span className="text-[9px] sm:text-[10px] font-extrabold whitespace-nowrap text-slate-800">{studentProfile.roomNumber ? `ROOM #${studentProfile.roomNumber}` : "ROOM N/A"}</span>
                                            </div>
                                            <span className="text-slate-300 text-[9px]">|</span>
                                            <div className="flex items-center gap-1 min-w-0">
                                                <span className="text-[8px]">🎓</span>
                                                <span className="text-[9px] sm:text-[10px] font-extrabold whitespace-nowrap text-slate-800">{studentProfile.collegeName || "Campus"}</span>
                                            </div>
                                            <span className="text-slate-300 text-[9px]">|</span>
                                            <div className="flex items-center gap-1 min-w-0">
                                                <span className="text-[8px]">📚</span>
                                                <span className="text-[9px] sm:text-[10px] font-extrabold whitespace-nowrap text-slate-800">
                                                    {studentProfile.branch
                                                        ? `${studentProfile.branch}${studentProfile.semester ? ` (${studentProfile.semester})` : ""}`
                                                        : (studentProfile.year || studentProfile.semester || "Student")}
                                                </span>
                                            </div>
                                        </div>

                                        {/* 🎟️ Compact Integrated Barcode Strip */}
                                        {studentProfile.registrationId && (
                                            <div className="mt-1.5 sm:mt-2.5 bg-white border border-slate-200/80 text-slate-900 rounded-xl p-1.5 sm:p-2 flex items-center justify-between gap-2 shadow-sm">
                                                <div className="flex flex-col justify-center pl-1 min-w-0">
                                                    <span className="text-[7.5px] font-black text-orange-600 uppercase tracking-widest">Registration ID</span>
                                                    <span className="text-[11px] sm:text-xs font-black text-slate-900 tracking-wider truncate">{studentProfile.registrationId}</span>
                                                </div>
                                                <div className="scale-[0.8] sm:scale-90 flex-shrink-0 flex items-center justify-end overflow-hidden max-h-[30px]">
                                                    <Barcode
                                                        value={studentProfile.registrationId}
                                                        width={1.2}
                                                        height={24}
                                                        fontSize={10}
                                                        background="transparent"
                                                        lineColor="#1e293b"
                                                        displayValue={false}
                                                    />
                                                </div>
                                            </div>
                                        )}
                                    </div>

                                    {/* 📋 Detailed Student Profile Attributes Grid */}
                                    <div className="bg-white border border-slate-200 rounded-2xl p-1.5 sm:p-4 shadow-sm space-y-1 sm:space-y-2.5">
                                        <div className="flex items-center justify-between border-b border-slate-100 pb-1 sm:pb-2">
                                            <h4 className="text-[10px] sm:text-xs font-black uppercase text-slate-500 tracking-wider flex items-center gap-1.5">
                                                📋 Official Student Record
                                            </h4>
                                            <span className="text-[9px] font-extrabold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-100">
                                                Verified
                                            </span>
                                        </div>

                                        {/* 📱 MOBILE CATEGORY TABS (Visible on mobile screens only) */}
                                        <div className="flex sm:hidden items-center bg-slate-100 p-0.5 sm:p-1 rounded-xl border border-slate-200/80 mb-1 sm:mb-2.5 gap-1">
                                            <button
                                                type="button"
                                                onClick={() => setMobileProfileTab('academic')}
                                                className={`flex-1 py-1 px-1.5 rounded-lg text-[9px] font-black uppercase tracking-wider transition-all flex items-center justify-center gap-1 ${mobileProfileTab === 'academic' ? 'bg-white text-blue-700 shadow-sm border border-slate-200' : 'text-slate-500 hover:text-slate-800'}`}
                                            >
                                                🎓 Academic
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => setMobileProfileTab('family')}
                                                className={`flex-1 py-1 px-1.5 rounded-lg text-[9px] font-black uppercase tracking-wider transition-all flex items-center justify-center gap-1 ${mobileProfileTab === 'family' ? 'bg-white text-amber-700 shadow-sm border border-slate-200' : 'text-slate-500 hover:text-slate-800'}`}
                                            >
                                                👨‍👩‍👦 Family
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => setMobileProfileTab('personal')}
                                                className={`flex-1 py-1 px-1.5 rounded-lg text-[9px] font-black uppercase tracking-wider transition-all flex items-center justify-center gap-1 ${mobileProfileTab === 'personal' ? 'bg-white text-emerald-700 shadow-sm border border-slate-200' : 'text-slate-500 hover:text-slate-800'}`}
                                            >
                                                📍 Personal
                                            </button>
                                        </div>

                                        {/* 📱 MOBILE VIEW & DESKTOP VIEW */}
                                        {(() => {
                                            const modalDefaultFields = [
                                                { id: "name", label: "FULL NAME", visible: true, type: "text" },
                                                { id: "gender", label: "GENDER", visible: true, type: "text" },
                                                { id: "phoneNumber", label: "PHONE NUMBER", visible: true, type: "tel" },
                                                { id: "dob", label: "DATE OF BIRTH", visible: true, type: "date" },
                                                { id: "category", label: "SOCIAL CATEGORY", visible: true, type: "text" },
                                                { id: "registrationId", label: "ERP ID", visible: true, type: "text" },
                                                { id: "collegeName", label: "COLLEGE NAME", visible: true, type: "text" },
                                                { id: "branch", label: "BRANCH", visible: true, type: "text" },
                                                { id: "year", label: "CURRENT YEAR", visible: true, type: "text" },
                                                { id: "semester", label: "SEMESTER", visible: true, type: "text" },
                                                { id: "section", label: "SECTION", visible: true, type: "text" },
                                                { id: "fatherName", label: "FATHER'S NAME", visible: true, type: "text" },
                                                { id: "fatherNumber", label: "FATHER'S PHONE NO", visible: true, type: "tel" },
                                                { id: "motherName", label: "MOTHER'S NAME", visible: true, type: "text" },
                                                { id: "motherNumber", label: "MOTHER'S PHONE NO", visible: true, type: "tel" },
                                                { id: "localGuardianAddress", label: "LOCAL GUARDIAN ADDRESS", visible: true, type: "text" },
                                                { id: "localGuardianPhoneNumber", label: "LOCAL GUARDIAN PHONE", visible: true, type: "tel" },
                                                { id: "homeState", label: "HOME STATE", visible: true, type: "text" },
                                                { id: "permanentAddress", label: "PERMANENT ADDRESS", visible: true, type: "text" },
                                                { id: "hostelName", label: "HOSTEL NAME", visible: true, type: "text" },
                                                { id: "floorNumber", label: "FLOOR NUMBER", visible: true, type: "text" },
                                                { id: "roomNumber", label: "ROOM NUMBER", visible: true, type: "text" },
                                                { id: "joiningDate", label: "HOSTEL JOINING DATE", visible: true, type: "date" }
                                            ];

                                            const fieldsToRenderModal = (formBuilderConfig && formBuilderConfig.length > 0)
                                                ? formBuilderConfig.filter(f => f.visible && f.type !== 'image')
                                                : modalDefaultFields;

                                            const getFieldValueModal = (field: any) => {
                                                let rawVal: any = "N/A";
                                                if (studentProfile) {
                                                    const p = studentProfile as any;
                                                    if (p[field.id] !== undefined && p[field.id] !== null && p[field.id] !== "") {
                                                        rawVal = p[field.id];
                                                    } else if (p.dynamicFields && p.dynamicFields[field.id] !== undefined && p.dynamicFields[field.id] !== null && p.dynamicFields[field.id] !== "") {
                                                        rawVal = p.dynamicFields[field.id];
                                                    } else {
                                                        const lowerId = field.id.toLowerCase();
                                                        if (lowerId.includes("name") && !lowerId.includes("father") && !lowerId.includes("mother") && !lowerId.includes("college")) {
                                                            rawVal = p.name || p.fullName || "N/A";
                                                        } else if (lowerId === "gender") {
                                                            rawVal = p.gender || "N/A";
                                                        } else if (lowerId.includes("phone") && !lowerId.includes("father") && !lowerId.includes("mother") && !lowerId.includes("guardian")) {
                                                            rawVal = p.phoneNumber || p.phone || p.studentPhone || p.mobile || "N/A";
                                                        } else if (lowerId.includes("dob") || lowerId.includes("birth")) {
                                                            rawVal = p.dob || p.dateOfBirth || "N/A";
                                                        } else if (lowerId.includes("category")) {
                                                            rawVal = p.category || p.socialCategory || "N/A";
                                                        } else if (lowerId.includes("reg") || lowerId.includes("erp")) {
                                                            rawVal = p.registrationId || p.erpId || p.erpInformation || "N/A";
                                                        } else if (lowerId.includes("college")) {
                                                            rawVal = p.collegeName || "N/A";
                                                        } else if (lowerId === "branch") {
                                                            rawVal = p.branch || "N/A";
                                                        } else if (lowerId.includes("year")) {
                                                            rawVal = p.year || p.currentYear || "N/A";
                                                        } else if (lowerId.includes("sem")) {
                                                            rawVal = p.semester || p.sem || "N/A";
                                                        } else if (lowerId === "section") {
                                                            rawVal = p.section || "N/A";
                                                        } else if (lowerId.includes("fathername") || lowerId.includes("father'sname")) {
                                                            rawVal = p.fatherName || "N/A";
                                                        } else if (lowerId.includes("fathernumber") || lowerId.includes("fatherphone") || lowerId.includes("parentphone") || lowerId.includes("father'sphone")) {
                                                            rawVal = p.fatherNumber || p.parentPhone || p.fatherPhone || p.fatherMobile || "N/A";
                                                        } else if (lowerId.includes("mothername") || lowerId.includes("mother'sname")) {
                                                            rawVal = p.motherName || "N/A";
                                                        } else if (lowerId.includes("mothernumber") || lowerId.includes("motherphone") || lowerId.includes("mother'sphone")) {
                                                            rawVal = p.motherNumber || p.motherPhone || p.motherMobile || "N/A";
                                                        } else if (lowerId.includes("localguardianaddress")) {
                                                            rawVal = p.localGuardianAddress || "N/A";
                                                        } else if (lowerId.includes("localguardianphone") || lowerId.includes("guardianphone")) {
                                                            rawVal = p.localGuardianPhoneNumber || p.localGuardianPhone || "N/A";
                                                        } else if (lowerId.includes("homestate") || lowerId.includes("state")) {
                                                            rawVal = p.homeState || "N/A";
                                                        } else if (lowerId.includes("permanentaddress") || lowerId === "address") {
                                                            rawVal = p.permanentAddress || p.address || "N/A";
                                                        } else if (lowerId.includes("hostelname")) {
                                                            rawVal = p.hostelName || "N/A";
                                                        } else if (lowerId.includes("floor")) {
                                                            rawVal = p.floorNumber || "N/A";
                                                        } else if (lowerId.includes("room")) {
                                                            rawVal = p.roomNumber || "N/A";
                                                        } else if (lowerId.includes("joining") || lowerId.includes("hosteljoiningdate")) {
                                                            rawVal = p.joiningDate || "N/A";
                                                        }
                                                    }
                                                }
                                                const value = (rawVal === undefined || rawVal === null || rawVal === "") ? "N/A" : (typeof rawVal === 'object' ? JSON.stringify(rawVal) : String(rawVal));
                                                const displayValue = (field.type === 'date' || field.id === 'joiningDate' || field.id === 'dob') ? formatDate(value) : value;
                                                return { value, displayValue };
                                            };

                                            return (
                                                <>
                                                    {/* 📱 MOBILE VIEW: Filtered by Selected Category Tab */}
                                                    <div className="grid grid-cols-6 gap-1 sm:hidden text-xs">
                                                        {fieldsToRenderModal.filter(f => {
                                                            const id = f.id.toLowerCase();
                                                            const lbl = (f.label || '').toLowerCase();
                                                            if (mobileProfileTab === 'academic') {
                                                                if (lbl.includes('hostel') || id.includes('hostel')) return false;
                                                                return (lbl.includes('name') && !lbl.includes('father') && !lbl.includes('mother') && !lbl.includes('guardian')) ||
                                                                    (id.includes('name') && !id.includes('father') && !id.includes('mother') && !id.includes('hostel')) ||
                                                                    lbl.includes('erp') || id.includes('erp') || id.includes('reg') ||
                                                                    lbl.includes('college') || id.includes('college') ||
                                                                    lbl.includes('branch') || id.includes('branch') ||
                                                                    lbl.includes('year') || id.includes('year') ||
                                                                    lbl.includes('sem') || id.includes('sem') ||
                                                                    lbl.includes('section') || id.includes('sec') ||
                                                                    (lbl.includes('joining') && !lbl.includes('hostel')) || (id.includes('joining') && !id.includes('hostel'));
                                                            } else if (mobileProfileTab === 'family') {
                                                                return lbl.includes('father') || id.includes('father') ||
                                                                    lbl.includes('mother') || id.includes('mother') ||
                                                                    lbl.includes('guardian') || id.includes('guardian');
                                                            } else {
                                                                // Personal tab: Exclude room number & hostel name on mobile since they are already shown in Digital ID Card above
                                                                const isRoom = lbl.includes('room') || id.includes('room');
                                                                if (isRoom) return false;
                                                                const isHostelName = (lbl.includes('hostel') || id.includes('hostel')) && !lbl.includes('joining') && !id.includes('joining') && !lbl.includes('floor') && !id.includes('floor');
                                                                if (isHostelName) return false;

                                                                const isPhone = (lbl.includes('phone') || id.includes('phone')) && !lbl.includes('father') && !lbl.includes('mother') && !lbl.includes('guardian');
                                                                const isAddress = (lbl.includes('address') || id.includes('address') || lbl.includes('permanent') || id.includes('permanent')) && !lbl.includes('guardian') && !id.includes('guardian');
                                                                return isPhone || isAddress ||
                                                                    lbl.includes('gender') || id.includes('gender') ||
                                                                    lbl.includes('birth') || lbl.includes('dob') || id.includes('dob') ||
                                                                    lbl.includes('category') || id.includes('category') ||
                                                                    lbl.includes('state') || id.includes('state') ||
                                                                    lbl.includes('floor') || id.includes('floor') ||
                                                                    lbl.includes('joining') || id.includes('joining');
                                                            }
                                                        }).sort((a, b) => {
                                                            if (mobileProfileTab === 'academic') {
                                                                const getAcademicRank = (f: any) => {
                                                                    const id = f.id.toLowerCase();
                                                                    const lbl = (f.label || '').toLowerCase();
                                                                    if ((lbl.includes('name') || id.includes('name')) && !lbl.includes('father') && !lbl.includes('mother')) return 1;
                                                                    if (lbl.includes('erp') || id.includes('erp') || id.includes('reg')) return 2;
                                                                    if (lbl.includes('college') || id.includes('college')) return 3;
                                                                    if (lbl.includes('branch') || id.includes('branch')) return 4;
                                                                    if (lbl.includes('year') || id.includes('year')) return 5;
                                                                    if (lbl.includes('sem') || id.includes('sem')) return 6;
                                                                    if (lbl.includes('section') || id.includes('sec')) return 7;
                                                                    return 8;
                                                                };
                                                                return getAcademicRank(a) - getAcademicRank(b);
                                                            }
                                                            if (mobileProfileTab === 'personal') {
                                                                const getPersonalRank = (f: any) => {
                                                                    const id = f.id.toLowerCase();
                                                                    const lbl = (f.label || '').toLowerCase();
                                                                    if (lbl.includes('gender') || id.includes('gender')) return 1;
                                                                    if ((lbl.includes('phone') || id.includes('phone')) && !lbl.includes('father') && !lbl.includes('mother') && !lbl.includes('guardian')) return 2;
                                                                    if (lbl.includes('birth') || lbl.includes('dob') || id.includes('dob')) return 3;
                                                                    if (lbl.includes('category') || id.includes('category')) return 4;
                                                                    if (lbl.includes('state') || id.includes('state')) return 5;
                                                                    if (lbl.includes('floor') || id.includes('floor')) return 7;
                                                                    if (lbl.includes('joining') || id.includes('joining')) return 8;
                                                                    if (lbl.includes('email') || id.includes('email')) return 90;
                                                                    if (lbl.includes('address') || lbl.includes('permanent') || id.includes('address') || id.includes('permanent')) return 99;
                                                                    return 50;
                                                                };
                                                                return getPersonalRank(a) - getPersonalRank(b);
                                                            }
                                                            if (mobileProfileTab === 'family') {
                                                                const getFamilyRank = (f: any) => {
                                                                    const fid = f.id.toLowerCase();
                                                                    const flbl = (f.label || '').toLowerCase();
                                                                    if ((flbl.includes('father') && flbl.includes('name')) || fid.includes('fathername')) return 1;
                                                                    if ((flbl.includes('father') && (flbl.includes('phone') || flbl.includes('number'))) || fid.includes('fathernumber') || fid.includes('fatherphone')) return 2;
                                                                    if ((flbl.includes('mother') && flbl.includes('name')) || fid.includes('mothername')) return 3;
                                                                    if ((flbl.includes('mother') && (flbl.includes('phone') || flbl.includes('number'))) || fid.includes('mothernumber') || fid.includes('motherphone')) return 4;
                                                                    if ((flbl.includes('guardian') && (flbl.includes('phone') || flbl.includes('number'))) || fid.includes('guardianphone') || fid.includes('guardiannumber')) return 5;
                                                                    if (flbl.includes('address') || fid.includes('address')) return 6;
                                                                    return 10;
                                                                };
                                                                return getFamilyRank(a) - getFamilyRank(b);
                                                            }
                                                            const lblA = (a.label || '').toLowerCase();
                                                            const lblB = (b.label || '').toLowerCase();
                                                            const aIsAddress = lblA.includes('address') || lblA.includes('permanent') || a.id.toLowerCase().includes('address') || a.id.toLowerCase().includes('permanent');
                                                            const bIsAddress = lblB.includes('address') || lblB.includes('permanent') || b.id.toLowerCase().includes('address') || b.id.toLowerCase().includes('permanent');
                                                            if (aIsAddress && !bIsAddress) return 1;
                                                            if (!aIsAddress && bIsAddress) return -1;
                                                            return 0;
                                                        }).map((field) => {
                                                            const { value, displayValue } = getFieldValueModal(field);
                                                            const lbl = (field.label || '').toLowerCase();
                                                            const id = field.id.toLowerCase();
                                                            const isAcademic = mobileProfileTab === 'academic';
                                                            const isFamily = mobileProfileTab === 'family';
                                                            const isPersonal = mobileProfileTab === 'personal';
                                                            const isFamilyTrio = false;
                                                            const isGuardianPhone = isFamily && (
                                                                (lbl.includes('guardian') && (lbl.includes('phone') || lbl.includes('number'))) ||
                                                                (id.includes('guardian') && (id.includes('phone') || id.includes('number')))
                                                            );
                                                            const hasExtraGuardianField = isFamily && fieldsToRenderModal.some((f: any) => {
                                                                const fid = f.id.toLowerCase();
                                                                const flbl = (f.label || '').toLowerCase();
                                                                const isGuardian = fid.includes('guardian') || flbl.includes('guardian');
                                                                const isAddr = fid.includes('address') || flbl.includes('address');
                                                                const isPh = fid.includes('phone') || fid.includes('number') || flbl.includes('phone') || flbl.includes('number');
                                                                return isGuardian && !isAddr && !isPh;
                                                            });
                                                            const isPersonalTrio = isPersonal && (
                                                                lbl.includes('gender') || id.includes('gender') ||
                                                                ((lbl.includes('phone') || id.includes('phone')) && !lbl.includes('father') && !lbl.includes('mother') && !lbl.includes('guardian')) ||
                                                                lbl.includes('birth') || lbl.includes('dob') || id.includes('dob')
                                                            );
                                                            const isTrio = isFamilyTrio || isPersonalTrio;
                                                            const isYearSemSec = isAcademic && (lbl.includes('year') || id.includes('year') || lbl.includes('sem') || id.includes('sem') || lbl.includes('section') || id.includes('sec'));
                                                            const isAddressField = lbl.includes('address') || lbl.includes('permanent') || id.includes('address') || id.includes('permanent');
                                                            const isLongField = isAddressField || String(displayValue).length > 28;
                                                            const isPhoneModal = (field.type === 'tel' || id.includes('phone') || id.includes('mobile') || (id.includes('number') && (id.includes('father') || id.includes('mother') || id.includes('guardian') || id.includes('parent') || id.includes('contact')))) && !id.includes('room') && !id.includes('floor') && !id.includes('erp') && !id.includes('reg') && value !== "N/A";
                                                            const fieldIconModal = id.includes('floor') ? '🏢 ' : id.includes('hostel') ? '🏬 ' : id.includes('state') ? '🗺️ ' : (id.includes('birth') || id.includes('dob')) ? '🎂 ' : id.includes('category') ? '🏷️ ' : (id.includes('joining') || id.includes('date')) ? '🗓️ ' : id.includes('gender') ? '👤 ' : '';

                                                            const colSpanClass = isTrio || isYearSemSec
                                                                ? "col-span-2"
                                                                : isGuardianPhone && !hasExtraGuardianField
                                                                    ? "col-span-6"
                                                                    : isLongField
                                                                        ? "col-span-6 bg-amber-50/30 border-amber-100"
                                                                        : "col-span-3";

                                                            return (
                                                                <div 
                                                                    key={field.id} 
                                                                    className={`flex flex-col bg-slate-50/80 border border-slate-100 p-1 sm:p-2 rounded-lg ${colSpanClass}`}
                                                                >
                                                                    <p className={`text-[8.5px] tracking-wider font-bold text-slate-400 uppercase mb-0.5 truncate`}>{field.label}</p>
                                                                    {isPhoneModal ? (
                                                                        <a href={`tel:${value}`} title="Click to call" className={`text-[10.5px] gap-1 font-black text-blue-600 hover:underline flex items-center whitespace-nowrap overflow-hidden`}>
                                                                            <span>📞</span> {displayValue}
                                                                        </a>
                                                                    ) : (
                                                                        <p className={`text-[10.5px] font-extrabold break-words ${field.id === 'roomNumber' || field.id === 'floorNumber' ? 'text-blue-600' : 'text-slate-800'}`}>
                                                                            {fieldIconModal}{field.id === 'roomNumber' && value !== 'N/A' && !String(value).startsWith('#') ? '#' : ''}{displayValue}
                                                                        </p>
                                                                    )}
                                                                </div>
                                                            );
                                                        })}
                                                    </div>

                                                    {/* 💻 DESKTOP/TABLET VIEW: Full 2-Column Grid */}
                                                    <div className="hidden sm:grid grid-cols-2 gap-2.5 text-xs">
                                                        {fieldsToRenderModal.map((field) => {
                                                            const { value, displayValue } = getFieldValueModal(field);
                                                            const lbl = (field.label || '').toLowerCase();
                                                            const isLongField = lbl.includes('address') || lbl.includes('permanent') || field.id.toLowerCase().includes('address') || String(displayValue).length > 25;

                                                            return (
                                                                <div 
                                                                    key={field.id} 
                                                                    className={`flex flex-col bg-slate-50/80 border border-slate-100 p-2.5 rounded-lg ${isLongField ? 'col-span-2 bg-amber-50/30 border-amber-100' : ''}`}
                                                                >
                                                                    <p className="text-[9px] font-bold text-slate-400 uppercase tracking-wider mb-0.5">{field.label}</p>
                                                                    <p className="text-slate-800 font-extrabold break-words text-xs leading-relaxed">{field.id === 'roomNumber' && value !== 'N/A' && !String(value).startsWith('#') ? '#' : ''}{displayValue}</p>
                                                                </div>
                                                            );
                                                        })}
                                                    </div>
                                                </>
                                            );
                                        })()}
                                    </div>
                                </div>
                            </div>

                            {/* 📞 QUICK CONTACTS & 📜 UNDERTAKING STRIP */}
                            <div className={`grid ${enableVideoVoiceCall ? 'grid-cols-4' : 'grid-cols-3'} gap-1.5 mt-1.5 sm:mt-3`}>
                                <a
                                    href={`tel:${wardenContactPhone}`}
                                    className="flex items-center justify-center gap-1 py-1.5 px-1 sm:py-2 sm:px-2 rounded-xl bg-blue-50/90 hover:bg-blue-100 text-blue-800 border border-blue-200/90 shadow-xs transition-all active:scale-95 group text-center"
                                    title={`Call Hostel Warden: ${wardenContactInfo.name} (${wardenContactPhone})`}
                                >
                                    <span className="text-xs sm:text-sm group-hover:scale-110 transition-transform">📞</span>
                                    <span className="text-[9.5px] sm:text-xs font-black tracking-tight truncate">Call Warden</span>
                                </a>

                                <a
                                    href={`tel:${deanContactPhone}`}
                                    className="flex items-center justify-center gap-1 py-1.5 px-1 sm:py-2 sm:px-2 rounded-xl bg-indigo-50/90 hover:bg-indigo-100 text-indigo-800 border border-indigo-200/90 shadow-xs transition-all active:scale-95 group text-center"
                                    title={`Call Hostel Dean: ${deanContactInfo.name} (${deanContactPhone})`}
                                >
                                    <span className="text-xs sm:text-sm group-hover:scale-110 transition-transform">📞</span>
                                    <span className="text-[9.5px] sm:text-xs font-black tracking-tight truncate">Call Dean</span>
                                </a>

                                <button
                                    type="button"
                                    onClick={() => setShowUndertakingModal(true)}
                                    className="flex items-center justify-center gap-1 py-1.5 px-1 sm:py-2 sm:px-2 rounded-xl bg-amber-50/90 hover:bg-amber-100 text-amber-900 border border-amber-200/90 shadow-xs transition-all active:scale-95 group text-center cursor-pointer"
                                    title="View My Undertaking Agreement"
                                >
                                    <span className="text-xs sm:text-sm group-hover:scale-110 transition-transform">📜</span>
                                    <span className="text-[9.5px] sm:text-xs font-black tracking-tight truncate">My Undertaking</span>
                                </button>

                                {enableVideoVoiceCall && (
                                    <VideoCallButton currentStudent={studentProfile} compact={true} />
                                )}
                            </div>

                            <div className="mt-1.5 sm:mt-4">
                                {studentProfile.isProfileLocked ? (
                                    <div className="w-full px-4 py-2.5 rounded-xl bg-red-50 border border-red-200 flex items-center justify-center gap-2 text-xs sm:text-sm font-semibold text-red-700">
                                        <svg className="w-4 h-4 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                                        </svg>
                                        Profile is Locked by Admin
                                    </div>
                                ) : (
                                    <div className="grid grid-cols-2 gap-2">
                                        {/* ⚡ Left: Manual Biometric Setup Button */}
                                        <button
                                            onClick={handleRegisterDevice}
                                            disabled={isRegisteringDevice}
                                            className={`w-full px-2 py-2 sm:py-2.5 rounded-xl text-[10px] sm:text-xs font-black uppercase tracking-wider transition-all active:scale-95 flex items-center justify-center gap-1.5 shadow-sm ${studentProfile.webAuthnCredentials?.length ? 'bg-green-50 text-green-700 border border-green-200' : 'bg-blue-600 text-white shadow-blue-200 hover:bg-blue-700'}`}
                                        >
                                            {isRegisteringDevice ? (
                                                <>
                                                    <span className="w-3.5 h-3.5 border-2 border-current border-t-transparent rounded-full animate-spin shrink-0" />
                                                    <span className="truncate">Processing...</span>
                                                </>
                                            ) : studentProfile.webAuthnCredentials?.length ? (
                                                <>
                                                    <svg className="w-3.5 h-3.5 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
                                                    </svg>
                                                    <span className="truncate">Biometrics Linked</span>
                                                </>
                                            ) : (
                                                <>
                                                    <svg className="w-3.5 h-3.5 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                                                    </svg>
                                                    <span className="truncate">Link Face ID</span>
                                                </>
                                            )}
                                        </button>

                                        {/* ⚡ Right: Edit Profile Button (Just right side of Link Face ID) */}
                                        <button
                                            onClick={() => router.push("/onboarding?mode=edit")}
                                            className="w-full px-2 py-2 sm:py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-[10px] sm:text-xs font-black uppercase tracking-wider transition-all active:scale-95 flex items-center justify-center gap-1.5 shadow-sm cursor-pointer"
                                        >
                                            <svg className="w-3.5 h-3.5 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
                                            </svg>
                                            <span className="truncate">Edit Profile</span>
                                        </button>
                                    </div>
                                )}
                            </div>
                        </>
  );
}
