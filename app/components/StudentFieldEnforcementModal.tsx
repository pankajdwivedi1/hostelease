"use client";

import React from "react";
import { isErpField, resolveCollegeAndErpPrefix, validateErpId } from "@/lib/erpValidation";
import { formatDateDDMMYYYY } from "@/lib/dateFormat";

const isDateEnforcementField = (fieldId: string) =>
  fieldId === "dob" || fieldId === "joiningDate";

const isEnforcementValueUnchanged = (fieldId: string, oldValRaw: any, newValRaw: any) => {
  const oldVal = (oldValRaw || "").toString().trim();
  if (!oldVal) return false;
  const newVal = (newValRaw || "").toString().trim();
  if (!newVal) return false;
  if (isDateEnforcementField(fieldId)) {
    const oldFmt = formatDateDDMMYYYY(oldVal) || oldVal;
    const newFmt = formatDateDDMMYYYY(newVal) || newVal;
    return newFmt.toUpperCase() === oldFmt.toUpperCase();
  }
  return newVal.toUpperCase() === oldVal.toUpperCase();
};

const isProfilePhotoField = (fieldId?: string, fieldLabel?: string) => {
  const id = String(fieldId || "").trim().toLowerCase();
  const label = String(fieldLabel || "").trim().toLowerCase();
  return id === "profilepicture" || label === "profile photo";
};

interface StudentFieldEnforcementModalProps {
  isOpen: boolean;
  enforcedMissingFields: any[];
  enforcementConfig: any;
  enforcementFormData: any;
  setEnforcementFormData: React.Dispatch<React.SetStateAction<any>>;
  formBuilderConfig: any;
  savingEnforcementFields: boolean;
  studentProfile: any;
  isGuestOrAdmin: boolean;
  collegeInfo: any;
  handleFieldEnforcementSubmit: (e: React.FormEvent) => Promise<void> | void;
  onOpenLiveFaceCapture?: () => void;
  profilePhotoVerified?: boolean;
}

export default function StudentFieldEnforcementModal({
  isOpen,
  enforcedMissingFields,
  enforcementConfig,
  enforcementFormData,
  setEnforcementFormData,
  formBuilderConfig,
  savingEnforcementFields,
  studentProfile,
  isGuestOrAdmin,
  collegeInfo,
  handleFieldEnforcementSubmit,
  onOpenLiveFaceCapture,
  profilePhotoVerified = false,
}: StudentFieldEnforcementModalProps) {
  if (!isOpen || !enforcedMissingFields || enforcedMissingFields.length === 0) return null;

  return (
                                <div className="fixed inset-0 z-[150] flex items-center justify-center p-4 bg-slate-900/95 backdrop-blur-xl animate-in fade-in zoom-in duration-300">
                                    <div className="bg-white rounded-3xl w-full max-w-md shadow-2xl overflow-hidden border border-white/20 max-h-[90vh] flex flex-col">
                                        {/* Header */}
                                        <div className={`p-6 pb-4 text-center ${enforcementConfig?.notificationPriority === 'critical'
                                            ? 'bg-gradient-to-b from-red-50 to-white'
                                            : enforcementConfig?.notificationPriority === 'urgent'
                                                ? 'bg-gradient-to-b from-orange-50 to-white'
                                                : 'bg-gradient-to-b from-blue-50 to-white'
                                            }`}>
                                            <div className={`w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-3 ${enforcementConfig?.notificationPriority === 'critical'
                                                ? 'bg-red-100 text-red-600'
                                                : enforcementConfig?.notificationPriority === 'urgent'
                                                    ? 'bg-orange-100 text-orange-600'
                                                    : 'bg-blue-100 text-blue-600'
                                                }`}>
                                                <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L4.082 16.5c-.77.833.192 2.5 1.732 2.5z" />
                                                </svg>
                                            </div>
                                            <h2 className="ui-page-title font-black text-gray-900 mb-1">
                                                {enforcementConfig?.notificationPriority === 'critical'
                                                    ? '🚨 Action Required'
                                                    : enforcementConfig?.notificationPriority === 'urgent'
                                                        ? '⚠️ Profile Update Required'
                                                        : 'Complete Your Profile'}
                                            </h2>
                                            <p className="text-gray-500 text-sm">
                                                Please fill the following {enforcedMissingFields.length} mandatory field{enforcedMissingFields.length > 1 ? 's' : ''} to continue using the app.
                                            </p>
                                            {/* Progress Bar */}
                                            <div className="mt-3 flex items-center gap-2">
                                                <div className="flex-1 h-2 bg-gray-100 rounded-full overflow-hidden">
                                                    <div
                                                        className={`h-full rounded-full transition-all duration-500 ${enforcementConfig?.notificationPriority === 'critical' ? 'bg-red-500' : enforcementConfig?.notificationPriority === 'urgent' ? 'bg-orange-500' : 'bg-blue-500'
                                                            }`}
                                                        style={{
                                                            width: `${Math.round(
                                                                (enforcedMissingFields.filter(f => enforcementFormData[f.fieldId]?.trim()).length / enforcedMissingFields.length) * 100
                                                            )}%`
                                                        }}
                                                    />
                                                </div>
                                                <span className="text-[10px] font-black text-gray-400">
                                                    {enforcedMissingFields.filter(f => enforcementFormData[f.fieldId]?.trim()).length}/{enforcedMissingFields.length}
                                                </span>
                                            </div>
                                        </div>

                                        {/* Scrollable Form Fields */}
                                        <div className="px-6 pb-6 space-y-4 overflow-y-auto flex-1">
                                            {enforcedMissingFields.map((field) => {
                                                const isPhotoField = isProfilePhotoField(field.fieldId, field.fieldLabel);
                                                const isSameAsOld = !isPhotoField && isEnforcementValueUnchanged(
                                                    field.fieldId,
                                                    field.currentValue,
                                                    enforcementFormData[field.fieldId]
                                                );

                                                return (
                                                <div key={field.fieldId}>
                                                    <label className="block text-[11px] font-black text-blue-600 uppercase tracking-widest mb-2 px-1">
                                                        {field.fieldLabel} <span className="text-red-500">*</span>
                                                    </label>

                                                    {/* Render appropriate input based on fieldId */}
                                                    {/* ⚡ CUSTOM DYNAMIC FIELDS: Try to render using Form Builder config first (Handles Floor Number, etc.) */}
                                                    {(() => {
                                                        const configField = formBuilderConfig.find(f =>
                                                            f.id?.toLowerCase().trim() === field.fieldId?.toLowerCase().trim() ||
                                                            f.label?.toLowerCase().trim() === field.fieldLabel?.toLowerCase().trim()
                                                        );

                                                        if (configField && (configField.type === 'select' || configField.type === 'dropdown' || (configField.options && configField.options.length > 0))) {
                                                            return (
                                                                <select
                                                                    value={enforcementFormData[field.fieldId] || ''}
                                                                    onChange={(e) => setEnforcementFormData(prev => ({ ...prev, [field.fieldId]: e.target.value.toUpperCase() }))}
                                                                    className="w-full h-12 px-4 rounded-xl border border-gray-200 bg-gray-50 font-bold text-gray-800 transition-all focus:ring-4 focus:ring-blue-500/10 focus:border-blue-500 focus:bg-white"
                                                                >
                                                                    <option value="">SELECT {field.fieldLabel.toUpperCase()}</option>
                                                                    {configField.options?.map((opt: string) => (
                                                                        <option key={opt} value={opt.toUpperCase()}>{opt.toUpperCase()}</option>
                                                                    ))}
                                                                </select>
                                                            );
                                                        }
                                                        return null;
                                                    })() || (field.fieldId === 'gender' ? (
                                                        <select
                                                            value={enforcementFormData[field.fieldId] || ''}
                                                            onChange={(e) => setEnforcementFormData(prev => ({ ...prev, [field.fieldId]: e.target.value.toUpperCase() }))}
                                                            className="w-full h-12 px-4 rounded-xl border border-gray-200 bg-gray-50 font-bold text-gray-800 transition-all focus:ring-4 focus:ring-blue-500/10 focus:border-blue-500 focus:bg-white"
                                                        >
                                                            <option value="">SELECT GENDER</option>
                                                            <option value="MALE">MALE</option>
                                                            <option value="FEMALE">FEMALE</option>
                                                            <option value="OTHER">OTHER</option>
                                                        </select>
                                                    ) : isPhotoField ? (
                                                        <div className="flex items-center gap-3.5 p-3 bg-white rounded-xl border border-gray-200">
                                                            {enforcementFormData[field.fieldId] ? (
                                                                <img
                                                                    src={enforcementFormData[field.fieldId]}
                                                                    alt="Verified Live Selfie"
                                                                    className="w-16 h-16 rounded-xl object-cover border-2 border-emerald-500 shadow-sm shrink-0"
                                                                />
                                                            ) : (
                                                                <div className="w-16 h-16 rounded-xl bg-indigo-50 flex flex-col items-center justify-center text-indigo-500 font-bold text-[10px] border border-dashed border-indigo-200 shrink-0 text-center px-1">
                                                                    <span>Live Selfie</span>
                                                                    <span>Required</span>
                                                                </div>
                                                            )}
                                                            <div className="flex-1 min-w-0 space-y-1.5">
                                                                <button
                                                                    type="button"
                                                                    onClick={() => onOpenLiveFaceCapture?.()}
                                                                    className={`w-full font-black text-xs py-2.5 px-4 rounded-xl text-center border transition active:scale-95 cursor-pointer flex items-center justify-center gap-1.5 ${
                                                                        profilePhotoVerified
                                                                            ? "bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border-emerald-300"
                                                                            : "bg-indigo-600 hover:bg-indigo-700 text-white border-indigo-600 shadow-sm"
                                                                    }`}
                                                                >
                                                                    <span>{profilePhotoVerified ? "✓ Verified — Retake" : "📷 Take Live Selfie"}</span>
                                                                </button>
                                                                <p className={`text-[10px] font-semibold px-0.5 ${profilePhotoVerified ? "text-emerald-600" : "text-slate-500"}`}>
                                                                    {profilePhotoVerified
                                                                        ? "Live selfie verified with anti-spoofing check."
                                                                        : "Gallery upload disabled. Live camera check required."}
                                                                </p>
                                                            </div>
                                                        </div>
                                                    ) : field.fieldId === 'category' ? (
                                                        <select
                                                            value={enforcementFormData[field.fieldId] || ''}
                                                            onChange={(e) => setEnforcementFormData(prev => ({ ...prev, [field.fieldId]: e.target.value }))}
                                                            className="w-full h-12 px-4 rounded-xl border border-gray-200 bg-gray-50 font-bold text-gray-800 transition-all focus:ring-4 focus:ring-blue-500/10 focus:border-blue-500 focus:bg-white"
                                                        >
                                                            <option value="">Select Category</option>
                                                            <option value="GENERAL">GENERAL</option>
                                                            <option value="SC">SC</option>
                                                            <option value="ST">ST</option>
                                                            <option value="OBC">OBC</option>
                                                        </select>
                                                    ) : field.fieldId === 'homeState' ? (
                                                        <select
                                                            value={enforcementFormData[field.fieldId] || ''}
                                                            onChange={(e) => setEnforcementFormData(prev => ({ ...prev, [field.fieldId]: e.target.value }))}
                                                            className="w-full h-12 px-4 rounded-xl border border-gray-200 bg-gray-50 font-bold text-gray-800 transition-all focus:ring-4 focus:ring-blue-500/10 focus:border-blue-500 focus:bg-white"
                                                        >
                                                            <option value="">SELECT STATE</option>
                                                            {["ANDHRA PRADESH", "ARUNACHAL PRADESH", "ASSAM", "BIHAR", "CHHATTISGARH", "GOA", "GUJARAT", "HARYANA", "HIMACHAL PRADESH", "JAMMU & KASHMIR", "JHARKHAND", "KARNATAKA", "KERALA", "MADHYA PRADESH", "MAHARASHTRA", "MANIPUR", "MEGHALAYA", "MIZORAM", "NAGALAND", "ODISHA", "PUNJAB", "RAJASTHAN", "SIKKIM", "TAMIL NADU", "TELANGANA", "TRIPURA", "UTTAR PRADESH", "UTTARAKHAND", "WEST BENGAL"].map(s => <option key={s} value={s}>{s}</option>)}
                                                        </select>
                                                    ) : field.fieldId === 'section' ? (
                                                        <select
                                                            value={enforcementFormData[field.fieldId] || ''}
                                                            onChange={(e) => setEnforcementFormData(prev => ({ ...prev, [field.fieldId]: e.target.value.toUpperCase() }))}
                                                            className="w-full h-12 px-4 rounded-xl border border-gray-200 bg-gray-50 font-bold text-gray-800 transition-all focus:ring-4 focus:ring-blue-500/10 focus:border-blue-500 focus:bg-white"
                                                        >
                                                            <option value="">SELECT SECTION</option>
                                                            {["A", "B", "C", "D", "E", "F"].map((opt) => (
                                                                <option key={opt} value={opt}>{opt}</option>
                                                            ))}
                                                        </select>
                                                    ) : field.fieldId === 'year' ? (
                                                        <select
                                                            value={enforcementFormData[field.fieldId] || ''}
                                                            onChange={(e) => {
                                                                const yr = e.target.value;
                                                                let sem = enforcementFormData['semester'] || '';
                                                                if (yr === '1ST YEAR') sem = '1ST SEM';
                                                                else if (yr === '2ND YEAR') sem = '3RD SEM';
                                                                else if (yr === '3RD YEAR') sem = '5TH SEM';
                                                                else if (yr === '4TH YEAR') sem = '7TH SEM';
                                                                setEnforcementFormData(prev => ({
                                                                    ...prev,
                                                                    [field.fieldId]: yr,
                                                                    ...(sem ? { semester: sem } : {})
                                                                }));
                                                            }}
                                                            className="w-full h-12 px-4 rounded-xl border border-gray-200 bg-gray-50 font-bold text-gray-800 transition-all focus:ring-4 focus:ring-blue-500/10 focus:border-blue-500 focus:bg-white"
                                                        >
                                                            <option value="">-- SELECT CURRENT YEAR --</option>
                                                            {["1ST YEAR", "2ND YEAR", "3RD YEAR", "4TH YEAR"].map((opt) => (
                                                                <option key={opt} value={opt}>{opt}</option>
                                                            ))}
                                                        </select>
                                                    ) : field.fieldId === 'semester' ? (
                                                        <select
                                                            value={enforcementFormData[field.fieldId] || ''}
                                                            onChange={(e) => {
                                                                const sem = e.target.value;
                                                                let yr = enforcementFormData['year'] || '';
                                                                if (sem === '1ST SEM') yr = '1ST YEAR';
                                                                else if (sem === '3RD SEM') yr = '2ND YEAR';
                                                                else if (sem === '5TH SEM') yr = '3RD YEAR';
                                                                else if (sem === '7TH SEM') yr = '4TH YEAR';
                                                                setEnforcementFormData(prev => ({
                                                                    ...prev,
                                                                    [field.fieldId]: sem,
                                                                    ...(yr ? { year: yr } : {})
                                                                }));
                                                            }}
                                                            className="w-full h-12 px-4 rounded-xl border border-gray-200 bg-gray-50 font-bold text-gray-800 transition-all focus:ring-4 focus:ring-blue-500/10 focus:border-blue-500 focus:bg-white"
                                                        >
                                                            <option value="">-- SELECT CURRENT SEMESTER --</option>
                                                            {["1ST SEM", "3RD SEM", "5TH SEM", "7TH SEM"].map((opt) => (
                                                                <option key={opt} value={opt}>{opt}</option>
                                                            ))}
                                                        </select>
                                                    ) : field.fieldId === 'dob' || field.fieldId === 'joiningDate' ? (
                                                        <div className="space-y-1">
                                                            <input
                                                                type="date"
                                                                value={enforcementFormData[field.fieldId] || ''}
                                                                onChange={(e) => setEnforcementFormData((prev: any) => ({ ...prev, [field.fieldId]: e.target.value }))}
                                                                className={`w-full h-12 px-4 rounded-xl border font-bold text-gray-800 transition-all focus:ring-4 ${isSameAsOld ? 'border-red-400 bg-red-50/20 focus:ring-red-100 focus:border-red-500' : 'border-gray-200 bg-gray-50 focus:ring-blue-500/10 focus:border-blue-500 focus:bg-white'}`}
                                                            />
                                                            {enforcementFormData[field.fieldId] && (
                                                                <p className="text-[10.5px] font-bold text-slate-500 px-1">
                                                                    Selected date: <span className="text-slate-800">{formatDateDDMMYYYY(enforcementFormData[field.fieldId])}</span>
                                                                </p>
                                                            )}
                                                        </div>
                                                    ) : field.fieldId === 'email' ? (
                                                        <input
                                                            type="email"
                                                            placeholder={`Enter ${field.fieldLabel}`}
                                                            value={enforcementFormData[field.fieldId] || ''}
                                                            onChange={(e) => setEnforcementFormData((prev: any) => ({ ...prev, [field.fieldId]: e.target.value.trim().toLowerCase() }))}
                                                            className={`w-full h-12 px-4 rounded-xl border font-bold text-gray-800 transition-all focus:ring-4 ${isSameAsOld ? 'border-red-400 bg-red-50/20 focus:ring-red-100 focus:border-red-500' : 'border-gray-200 bg-gray-50 focus:ring-blue-500/10 focus:border-blue-500 focus:bg-white'}`}
                                                        />
                                                    ) : field.fieldId === 'permanentAddress' || field.fieldId === 'localGuardianAddress' ? (
                                                        <textarea
                                                            rows={3}
                                                            placeholder={`Enter ${field.fieldLabel}`}
                                                            value={enforcementFormData[field.fieldId] || ''}
                                                            onChange={(e) => setEnforcementFormData((prev: any) => ({ ...prev, [field.fieldId]: e.target.value }))}
                                                            className={`w-full p-3.5 rounded-xl border font-bold text-gray-800 transition-all focus:ring-4 ${isSameAsOld ? 'border-red-400 bg-red-50/20 focus:ring-red-100 focus:border-red-500' : 'border-gray-200 bg-gray-50 focus:ring-blue-500/10 focus:border-blue-500 focus:bg-white'}`}
                                                        />
                                                    ) : field.fieldId === 'phoneNumber' || field.fieldId === 'fatherNumber' || field.fieldId === 'motherNumber' || field.fieldId === 'localGuardianPhoneNumber' ? (
                                                        <div className="space-y-1">
                                                            <input
                                                                type="tel"
                                                                placeholder={`Enter 10-digit ${field.fieldLabel}`}
                                                                value={enforcementFormData[field.fieldId] || ''}
                                                                onChange={(e) => setEnforcementFormData((prev: any) => ({ ...prev, [field.fieldId]: e.target.value.replace(/\D/g, '').slice(0, 10) }))}
                                                                maxLength={10}
                                                                className={`w-full h-12 px-4 rounded-xl border font-bold text-gray-800 transition-all focus:ring-4 ${isSameAsOld ? 'border-red-400 bg-red-50/20 focus:ring-red-100 focus:border-red-500' : 'border-gray-200 bg-gray-50 focus:ring-blue-500/10 focus:border-blue-500 focus:bg-white'}`}
                                                            />
                                                            {enforcementFormData[field.fieldId] && enforcementFormData[field.fieldId].replace(/\D/g, '').length !== 10 && (
                                                                <p className="text-[10.5px] font-bold text-red-600 px-1">⚠️ Enter a valid 10-digit mobile number</p>
                                                            )}
                                                        </div>
                                                    ) : isErpField(field.fieldId, field.fieldLabel) ? (() => {
                                                        const collegeInfo = resolveCollegeAndErpPrefix(studentProfile);
                                                        const erpVal = enforcementFormData[field.fieldId] || '';
                                                        const erpValidation = validateErpId(erpVal, studentProfile?.collegeName || collegeInfo.college);

                                                        return (
                                                            <div className="space-y-1.5">
                                                                <div className="relative">
                                                                    <input
                                                                        type="text"
                                                                        placeholder="Enter your official College ERP ID"
                                                                        value={erpVal}
                                                                        onChange={(e) => {
                                                                            const val = e.target.value.toUpperCase().replace(/\s+/g, '');
                                                                            setEnforcementFormData(prev => ({ ...prev, [field.fieldId]: val }));
                                                                        }}
                                                                        className={`w-full h-12 px-4 pr-10 rounded-xl border font-bold text-gray-800 tracking-wider transition-all focus:ring-4 ${
                                                                            erpVal && !erpValidation.isValid
                                                                                ? 'border-red-400 bg-red-50/20 focus:ring-red-100 focus:border-red-500'
                                                                                : erpVal && erpValidation.isValid
                                                                                ? 'border-emerald-400 bg-emerald-50/20 focus:ring-emerald-100 focus:border-emerald-500'
                                                                                : 'border-gray-200 bg-gray-50 focus:ring-blue-500/10 focus:border-blue-500 focus:bg-white'
                                                                        }`}
                                                                    />
                                                                    {erpVal && (
                                                                        <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-sm select-none">
                                                                            {erpValidation.isValid ? '✅' : '❌'}
                                                                        </span>
                                                                    )}
                                                                </div>

                                                                {/* Dynamic Real-time Help / Validation Badge */}
                                                                {erpVal ? (
                                                                    <div className={`flex items-start gap-1.5 text-[11px] font-bold px-1 ${erpValidation.isValid ? 'text-emerald-700' : 'text-red-600'}`}>
                                                                        <span>{erpValidation.isValid ? '✅' : '⚠️'}</span>
                                                                        <span>{erpValidation.isValid ? (collegeInfo.college ? `Valid ${collegeInfo.college} ERP ID format` : "Valid ERP ID format") : erpValidation.error}</span>
                                                                    </div>
                                                                ) : (
                                                                    <div className="flex items-start gap-1.5 text-[10.5px] font-semibold text-slate-500 px-1 leading-snug">
                                                                        <span className="text-sm shrink-0">ℹ️</span>
                                                                        <span>
                                                                            {collegeInfo.prefix ? (
                                                                                <>College: <strong className="text-slate-800">{collegeInfo.college}</strong> (Prefix: <strong className="text-blue-600">{collegeInfo.prefix}</strong>). </>
                                                                            ) : collegeInfo.college ? (
                                                                                <>College: <strong className="text-slate-800">{collegeInfo.college}</strong>. </>
                                                                            ) : null}
                                                                            Please enter your original ERP ID from your ID Card / Fee Receipt, or contact your College ERP Coordinator.
                                                                        </span>
                                                                    </div>
                                                                )}
                                                            </div>
                                                        );
                                                    })() : (
                                                        <input
                                                            type="text"
                                                            placeholder={`Enter ${field.fieldLabel}`}
                                                            value={enforcementFormData[field.fieldId] || ''}
                                                            onChange={(e) => setEnforcementFormData(prev => ({ ...prev, [field.fieldId]: e.target.value }))}
                                                            className={`w-full h-12 px-4 rounded-xl border font-bold text-gray-800 transition-all focus:ring-4 ${isSameAsOld ? 'border-red-400 bg-red-50/20 focus:ring-red-100 focus:border-red-500' : 'border-gray-200 bg-gray-50 focus:ring-blue-500/10 focus:border-blue-500 focus:bg-white'}`}
                                                        />
                                                    ))}

                                                    {/* Helper Badge: Previous Record and Real-time Dirty Check */}
                                                    {isPhotoField ? (
                                                        field.currentValue && !profilePhotoVerified ? (
                                                            <div className="mt-1.5 flex items-center justify-between gap-1 text-[10.5px] px-1">
                                                                <span className="text-slate-500 font-medium">
                                                                    Previous photo on record — fresh live selfie required
                                                                </span>
                                                            </div>
                                                        ) : null
                                                    ) : field.currentValue ? (
                                                        <div className="mt-1.5 flex flex-col sm:flex-row sm:items-center justify-between gap-1 text-[10.5px] px-1">
                                                            <span className="text-slate-500 font-medium">
                                                                Previous on record: <span className="font-bold text-slate-700 bg-slate-100 border border-slate-200 px-1.5 py-0.5 rounded">{field.currentValue}</span>
                                                            </span>
                                                            {isSameAsOld && (
                                                                <span className="text-red-600 font-bold flex items-center gap-1 animate-pulse">
                                                                    ⚠️ Update is required (new value needed)
                                                                </span>
                                                            )}
                                                        </div>
                                                    ) : null}
                                                </div>
                                            );
                                        })}

                                            {/* Submit Button */}
                                            {(() => {
                                                const phoneFieldIds = new Set(['phoneNumber', 'fatherNumber', 'motherNumber', 'localGuardianPhoneNumber']);
                                                const missingPhotoField = enforcedMissingFields.some(f => isProfilePhotoField(f.fieldId, f.fieldLabel) && !profilePhotoVerified);
                                                const hasEmptyNonPhotoFields = enforcedMissingFields.some(f =>
                                                    !isProfilePhotoField(f.fieldId, f.fieldLabel) && !enforcementFormData[f.fieldId]?.trim()
                                                );
                                                const hasEmptyFields = missingPhotoField || hasEmptyNonPhotoFields;
                                                const hasUnchangedFields = enforcedMissingFields.some(f =>
                                                    !isProfilePhotoField(f.fieldId, f.fieldLabel) &&
                                                    isEnforcementValueUnchanged(f.fieldId, f.currentValue, enforcementFormData[f.fieldId])
                                                );
                                                const hasInvalidPhone = enforcedMissingFields.some(f => {
                                                    if (!phoneFieldIds.has(f.fieldId)) return false;
                                                    const digits = (enforcementFormData[f.fieldId] || '').replace(/\D/g, '');
                                                    return digits.length !== 10;
                                                });
                                                const hasInvalidEmail = enforcedMissingFields.some(f => {
                                                    if (f.fieldId !== 'email') return false;
                                                    const val = (enforcementFormData[f.fieldId] || '').trim();
                                                    return !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val);
                                                });
                                                const isGuestOrAdminFlag = Boolean(
                                                    isGuestOrAdmin ||
                                                    studentProfile?.registrationId?.toUpperCase().startsWith("GUEST") ||
                                                    (studentProfile as any)?.role === "admin" ||
                                                    (studentProfile as any)?.isAdmin
                                                );
                                                const hasInvalidErp = !isGuestOrAdminFlag && enforcedMissingFields.some(f => {
                                                    if (isErpField(f.fieldId, f.fieldLabel)) {
                                                        const val = enforcementFormData[f.fieldId] || '';
                                                        const collegeInfo = resolveCollegeAndErpPrefix(studentProfile);
                                                        const res = validateErpId(val, studentProfile?.collegeName || collegeInfo.college);
                                                        return !res.isValid;
                                                    }
                                                    return false;
                                                });
                                                const isBlocked = savingEnforcementFields || hasEmptyFields || hasUnchangedFields || hasInvalidErp || hasInvalidPhone || hasInvalidEmail;

                                                return (
                                                    <button
                                                        type="button"
                                                        onClick={handleFieldEnforcementSubmit}
                                                        disabled={isBlocked}
                                                        className={`w-full h-14 text-white rounded-2xl font-black text-lg shadow-xl transition-all active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed disabled:active:scale-100 flex items-center justify-center gap-2 ${
                                                            hasInvalidErp || hasInvalidPhone || hasInvalidEmail
                                                                ? 'bg-rose-600 hover:bg-rose-700 shadow-rose-200'
                                                                : hasUnchangedFields
                                                                ? 'bg-amber-600 hover:bg-amber-700 shadow-amber-200'
                                                                : enforcementConfig?.notificationPriority === 'critical'
                                                                ? 'bg-red-600 hover:bg-red-700 shadow-red-200'
                                                                : enforcementConfig?.notificationPriority === 'urgent'
                                                                    ? 'bg-orange-600 hover:bg-orange-700 shadow-orange-200'
                                                                    : 'bg-blue-600 hover:bg-blue-700 shadow-blue-200'
                                                        }`}
                                                    >
                                                        {savingEnforcementFields ? (
                                                            <>
                                                                <div className="w-5 h-5 border-3 border-white/30 border-t-white rounded-full animate-spin" />
                                                                Saving...
                                                            </>
                                                        ) : hasEmptyFields ? (
                                                            <>
                                                                <span>{missingPhotoField && !hasEmptyNonPhotoFields ? "Take Live Selfie to Continue" : "Fill Required Details to Submit"}</span>
                                                            </>
                                                        ) : hasInvalidErp ? (
                                                            <>
                                                                <span>⚠️</span>
                                                                <span>Valid College ERP ID Required</span>
                                                            </>
                                                        ) : hasInvalidPhone ? (
                                                            <>
                                                                <span>⚠️</span>
                                                                <span>Valid 10-Digit Phone Required</span>
                                                            </>
                                                        ) : hasInvalidEmail ? (
                                                            <>
                                                                <span>⚠️</span>
                                                                <span>Valid Email Address Required</span>
                                                            </>
                                                        ) : hasUnchangedFields ? (
                                                            <>
                                                                <span>⚠️</span>
                                                                <span>Update Required (Enter New Value)</span>
                                                            </>
                                                        ) : (
                                                            <>
                                                                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
                                                                </svg>
                                                                Save & Continue
                                                            </>
                                                        )}
                                                    </button>
                                                );
                                            })()}
                                        </div>
                                    </div>
                                </div>
  );
}
