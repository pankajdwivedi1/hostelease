"use client";

import React from "react";
import VideoCallButton from "@/components/video-call/VideoCallButton";
import { formatDateDDMMYYYY } from "@/lib/dateFormat";

function formatDate(date: any): string {
  if (!date || date === "N/A") return "N/A";
  const formatted = formatDateDDMMYYYY(date);
  return formatted || String(date);
}

export interface StudentHomeInfoSectionProps {
  studentProfile: any;
  mobileProfileTab: string;
  setMobileProfileTab: React.Dispatch<React.SetStateAction<"academic" | "family" | "personal">>;
  formBuilderConfig?: any;
  enableVideoVoiceCall?: boolean;
  wardenContactPhone?: string;
  wardenContactInfo?: any;
  deanContactPhone?: string;
  deanContactInfo?: any;
  setShowUndertakingModal: (val: boolean) => void;
  isProfileLoading?: boolean;
}

export default function StudentHomeInfoSection({
  studentProfile,
  mobileProfileTab,
  setMobileProfileTab,
  formBuilderConfig,
  enableVideoVoiceCall,
  wardenContactPhone,
  wardenContactInfo,
  deanContactPhone,
  deanContactInfo,
  setShowUndertakingModal,
  isProfileLoading = !studentProfile,
}: StudentHomeInfoSectionProps) {
  return (
    <>
                            {/* Detailed Student Information Section */}
                            <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
                                <div className="bg-gray-50/50 px-3 sm:px-6 py-2 sm:py-4 border-b border-gray-100 flex items-center justify-between">
                                    <h2 className="text-[11px] sm:text-[12px] font-bold text-gray-800 uppercase tracking-wider">Student Profile Details</h2>
                                    <span className="text-[9px] sm:text-[10px] bg-blue-100 text-blue-700 px-2 py-0.5 rounded-md font-bold border border-blue-200">Official Record</span>
                                </div>

                                <div className="p-2 sm:p-6">
                                    {/* 📱 MOBILE CATEGORY TABS (Visible on mobile screens only) */}
                                    <div className="flex sm:hidden items-center bg-slate-100 p-0.5 sm:p-1 rounded-xl border border-slate-200/80 mb-2 sm:mb-3 gap-1">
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

                                    {(() => {
                                        const defaultFields = [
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
                                        const fieldsToRender = (formBuilderConfig && formBuilderConfig.length > 0)
                                            ? formBuilderConfig.filter(f => f.visible && f.type !== 'image')
                                            : defaultFields;

                                        const isProfileLoading = !studentProfile;

                                        const getFieldValue = (field: any) => {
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
                                                {/* 📱 MOBILE VIEW: Filtered Grid */}
                                                <div className="grid grid-cols-6 gap-1.5 sm:hidden text-xs">
                                                    {fieldsToRender.filter(f => {
                                                        const id = f.id.toLowerCase();
                                                        const lbl = (f.label || '').toLowerCase();
                                                        if (mobileProfileTab === 'academic') {
                                                            // Exclude hostel fields from academic tab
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
                                                            // Personal tab — explicitly include permanentAddress & address fields (not guardian)
                                                            // Exclude room number & hostel name on mobile since they are already prominently displayed in the top "HOSTEL & ROOM" card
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
                                                        const { value, displayValue } = getFieldValue(field);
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
                                                        const hasExtraGuardianField = isFamily && fieldsToRender.some((f: any) => {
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
                                                        const isPhone = (field.type === 'tel' || id.includes('phone') || id.includes('mobile') || (id.includes('number') && (id.includes('father') || id.includes('mother') || id.includes('guardian') || id.includes('parent') || id.includes('contact')))) && !id.includes('room') && !id.includes('floor') && !id.includes('erp') && !id.includes('reg') && value !== "N/A";
                                                        const fieldIcon = id.includes('floor') ? '🏢 ' : id.includes('hostel') ? '🏬 ' : id.includes('state') ? '🗺️ ' : (id.includes('birth') || id.includes('dob')) ? '🎂 ' : id.includes('category') ? '🏷️ ' : (id.includes('joining') || id.includes('date')) ? '🗓️ ' : id.includes('gender') ? '👤 ' : '';

                                                        const colSpanClass = isTrio || isYearSemSec
                                                            ? "col-span-2"
                                                            : isGuardianPhone && !hasExtraGuardianField
                                                                ? "col-span-6"
                                                                : isLongField
                                                                    ? "col-span-6 bg-amber-50/30 border-amber-100"
                                                                    : "col-span-3";

                                                        return (
                                                            <div key={field.id} className={`flex flex-col bg-slate-50/80 border border-slate-100 ${isTrio ? 'p-1 sm:p-2' : 'p-1.5 sm:p-2'} rounded-lg ${colSpanClass}`}>
                                                                <p className={`text-[8.5px] tracking-wider font-bold text-gray-400 uppercase mb-0.5 truncate`}>{field.label}</p>
                                                                {isProfileLoading ? (
                                                                    <div className="h-4 w-16 bg-gray-100 animate-pulse rounded mt-1"></div>
                                                                ) : isPhone ? (
                                                                    <a href={`tel:${value}`} title="Click to call" className={`text-[10.5px] gap-1 font-black text-blue-600 hover:underline flex items-center whitespace-nowrap overflow-hidden`}>
                                                                        <span>📞</span> {displayValue}
                                                                    </a>
                                                                ) : (
                                                                    <p className={`text-[10.5px] font-extrabold break-words ${field.id === 'roomNumber' || field.id === 'floorNumber' ? 'text-blue-600' : 'text-gray-900'}`}>
                                                                        {fieldIcon}{field.id === 'roomNumber' && value !== 'N/A' && !value.startsWith('#') ? '#' : ''}{displayValue}
                                                                    </p>
                                                                )}
                                                            </div>
                                                        );
                                                    })}
                                                </div>

                                                {/* 💻 DESKTOP/TABLET VIEW: Full Grid */}
                                                <div className="hidden sm:grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-x-8 gap-y-6">
                                                    {fieldsToRender.map((field) => {
                                                        const { value, displayValue } = getFieldValue(field);
                                                        const isPhoneDesktop = (field.type === 'tel' || field.id.toLowerCase().includes('phone') || field.id.toLowerCase().includes('mobile') || (field.id.toLowerCase().includes('number') && (field.id.toLowerCase().includes('father') || field.id.toLowerCase().includes('mother') || field.id.toLowerCase().includes('guardian') || field.id.toLowerCase().includes('parent') || field.id.toLowerCase().includes('contact')))) && !field.id.toLowerCase().includes('room') && !field.id.toLowerCase().includes('floor') && !field.id.toLowerCase().includes('erp') && !field.id.toLowerCase().includes('reg') && value !== "N/A";
                                                        const fieldIconDesktop = field.id.toLowerCase().includes('floor') ? '🏢 ' : field.id.toLowerCase().includes('hostel') ? '🏬 ' : field.id.toLowerCase().includes('state') ? '🗺️ ' : (field.id.toLowerCase().includes('birth') || field.id.toLowerCase().includes('dob')) ? '🎂 ' : field.id.toLowerCase().includes('category') ? '🏷️ ' : (field.id.toLowerCase().includes('joining') || field.id.toLowerCase().includes('date')) ? '🗓️ ' : field.id.toLowerCase().includes('gender') ? '👤 ' : '';

                                                        return (
                                                            <div key={field.id} className={['localGuardianAddress', 'permanentAddress', 'homeAddress'].includes(field.id) ? "md:col-span-2" : ""}>
                                                                <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1">{field.label}</p>
                                                                {isProfileLoading ? (
                                                                    <div className="h-4 w-20 bg-gray-100 animate-pulse rounded mt-1"></div>
                                                                ) : isPhoneDesktop ? (
                                                                    <a href={`tel:${value}`} title="Click to call" className="text-[12px] font-bold text-blue-600 hover:underline flex items-center gap-1">
                                                                        <span>📞</span> {value}
                                                                    </a>
                                                                ) : (
                                                                    <p className={`text-[12px] font-bold ${field.id === 'roomNumber' || field.id === 'floorNumber' ? 'text-blue-600' : 'text-gray-900'}`}>
                                                                        {fieldIconDesktop}{field.id === 'roomNumber' && value !== 'N/A' && !value.startsWith('#') ? '#' : ''}{displayValue}
                                                                    </p>
                                                                )}
                                                            </div>
                                                        );
                                                    })}
                                                </div>
                                            </>
                                        );
                                    })()}
                                </div>
                            </div>

                            {/* 📞 QUICK CONTACTS, 📜 UNDERTAKING & 📹 MAKE CALL STRIP */}
                            <div className={`grid ${enableVideoVoiceCall ? 'grid-cols-4' : 'grid-cols-3'} gap-1 sm:gap-2 mt-2 sm:mt-3`}>
                                <a
                                    href={`tel:${wardenContactPhone}`}
                                    className="flex items-center justify-center gap-0.5 sm:gap-1.5 py-1.5 sm:py-2 px-0.5 sm:px-2 rounded-lg sm:rounded-xl bg-blue-50/90 hover:bg-blue-100 text-blue-800 border border-blue-200/90 shadow-xs transition-all active:scale-95 group text-center overflow-hidden"
                                    title={`Call Hostel Warden: ${wardenContactInfo.name} (${wardenContactPhone})`}
                                >
                                    <span className="text-[10px] sm:text-sm group-hover:scale-110 transition-transform shrink-0">📞</span>
                                    <span className="text-[7.5px] min-[360px]:text-[8px] sm:text-xs font-black tracking-tighter sm:tracking-tight whitespace-nowrap">Call Warden</span>
                                </a>

                                <a
                                    href={`tel:${deanContactPhone}`}
                                    className="flex items-center justify-center gap-0.5 sm:gap-1.5 py-1.5 sm:py-2 px-0.5 sm:px-2 rounded-lg sm:rounded-xl bg-indigo-50/90 hover:bg-indigo-100 text-indigo-800 border border-indigo-200/90 shadow-xs transition-all active:scale-95 group text-center overflow-hidden"
                                    title={`Call Hostel Dean: ${deanContactInfo.name} (${deanContactPhone})`}
                                >
                                    <span className="text-[10px] sm:text-sm group-hover:scale-110 transition-transform shrink-0">📞</span>
                                    <span className="text-[7.5px] min-[360px]:text-[8px] sm:text-xs font-black tracking-tighter sm:tracking-tight whitespace-nowrap">Call Dean</span>
                                </a>

                                <button
                                    type="button"
                                    onClick={() => setShowUndertakingModal(true)}
                                    className="flex items-center justify-center gap-0.5 sm:gap-1.5 py-1.5 sm:py-2 px-0.5 sm:px-2 rounded-lg sm:rounded-xl bg-amber-50/90 hover:bg-amber-100 text-amber-900 border border-amber-200/90 shadow-xs transition-all active:scale-95 group text-center cursor-pointer overflow-hidden"
                                    title="View My Undertaking Agreement"
                                >
                                    <span className="text-[10px] sm:text-sm group-hover:scale-110 transition-transform shrink-0">📜</span>
                                    <span className="text-[7.5px] min-[360px]:text-[8px] sm:text-xs font-black tracking-tighter sm:tracking-tight whitespace-nowrap">My Undertaking</span>
                                </button>

                                {enableVideoVoiceCall && (
                                    <VideoCallButton currentStudent={studentProfile} compact={true} />
                                )}
                            </div>

    </>
  );
}
