"use client";

import React from "react";
import LiveFaceCaptureModal from "./LiveFaceCaptureModal";

export interface StudentEnforcementOverlaysProps {
  showMandatoryUpdate: boolean;
  mandatoryFormData: any;
  setMandatoryFormData: React.Dispatch<React.SetStateAction<any>>;
  updatingProfile: boolean;
  handleMandatoryUpdateSubmit: (e: React.FormEvent) => void;
  enforceMandatoryPush: boolean;
  pushPermissionStatus: string;
  isParentView?: boolean;
  isRequestingPush: boolean;
  handleEnablePushNotifications: () => void;
  handleOpenAppSettings: () => void;
  checkPushPermission: () => void;
  showLiveFaceRecaptureModal: boolean;
  setShowLiveFaceRecaptureModal: (val: boolean) => void;
  studentProfile: any;
  setStudentProfile: React.Dispatch<React.SetStateAction<any>>;
  onRecaptureSuccess?: (updatedStudent: any) => void;
}

export default function StudentEnforcementOverlays({
  showMandatoryUpdate,
  mandatoryFormData,
  setMandatoryFormData,
  updatingProfile,
  handleMandatoryUpdateSubmit,
  enforceMandatoryPush,
  pushPermissionStatus,
  isParentView,
  isRequestingPush,
  handleEnablePushNotifications,
  handleOpenAppSettings,
  checkPushPermission,
  showLiveFaceRecaptureModal,
  setShowLiveFaceRecaptureModal,
  studentProfile,
  setStudentProfile,
  onRecaptureSuccess,
}: StudentEnforcementOverlaysProps) {
  return (
    <>
                            {/* Mandatory Profile Update Overlay */}
                            {showMandatoryUpdate && (
                                <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/95 backdrop-blur-xl animate-in fade-in zoom-in duration-300">
                                    <div className="bg-white rounded-3xl w-full max-w-md shadow-2xl overflow-hidden border border-white/20">
                                        <div className="p-8 pb-6 text-center">
                                            <div className="w-16 h-16 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center mx-auto mb-4">
                                                <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                                                </svg>
                                            </div>
                                            <h2 className="ui-page-title font-black text-gray-900 mb-2">Complete Your Profile</h2>
                                            <p className="text-gray-500 text-sm">Please provide the following mandatory details to continue accessing your dashboard.</p>
                                        </div>

                                        <div className="px-8 pb-8 space-y-5">
                                            <div>
                                                <label className="block text-[11px] font-black text-blue-600 uppercase tracking-widest mb-2 px-1">Social Category</label>
                                                <select
                                                    value={mandatoryFormData.category}
                                                    onChange={(e) => setMandatoryFormData(prev => ({ ...prev, category: e.target.value }))}
                                                    className="w-full h-12 px-4 rounded-xl border border-gray-200 bg-gray-50 font-bold text-gray-800 transition-all focus:ring-4 focus:ring-blue-500/10 focus:border-blue-500 focus:bg-white"
                                                >
                                                    <option value="">Select Category</option>
                                                    <option value="GENERAL">GENERAL</option>
                                                    <option value="SC">SC</option>
                                                    <option value="ST">ST</option>
                                                    <option value="OBC">OBC</option>
                                                </select>
                                            </div>

                                            <div>
                                                <label className="block text-[11px] font-black text-blue-600 uppercase tracking-widest mb-2 px-1">Date of Birth</label>
                                                <input
                                                    type="date"
                                                    value={mandatoryFormData.dob}
                                                    onChange={(e) => setMandatoryFormData(prev => ({ ...prev, dob: e.target.value }))}
                                                    className="w-full h-12 px-4 rounded-xl border border-gray-200 bg-gray-50 font-bold text-gray-800 transition-all focus:ring-4 focus:ring-blue-500/10 focus:border-blue-500 focus:bg-white"
                                                />
                                            </div>

                                            <div>
                                                <label className="block text-[11px] font-black text-blue-600 uppercase tracking-widest mb-2 px-1">Home State</label>
                                                <select
                                                    value={mandatoryFormData.homeState}
                                                    onChange={(e) => setMandatoryFormData(prev => ({ ...prev, homeState: e.target.value }))}
                                                    className="w-full h-12 px-4 rounded-xl border border-gray-200 bg-gray-50 font-bold text-gray-800 transition-all focus:ring-4 focus:ring-blue-500/10 focus:border-blue-500 focus:bg-white"
                                                >
                                                    <option value="">SELECT STATE</option>
                                                    {["ANDHRA PRADESH", "ARUNACHAL PRADESH", "ASSAM", "BIHAR", "CHHATTISGARH", "GOA", "GUJARAT", "HARYANA", "HIMACHAL PRADESH", "JAMMU & KASHMIR", "JHARKHAND", "KARNATAKA", "KERALA", "MADHYA PRADESH", "MAHARASHTRA", "MANIPUR", "MEGHALAYA", "MIZORAM", "NAGALAND", "ODISHA", "PUNJAB", "RAJASTHAN", "SIKKIM", "TAMIL NADU", "TELANGANA", "TRIPURA", "UTTAR PRADESH", "UTTARAKHAND", "WEST BENGAL"].map(s => <option key={s} value={s}>{s}</option>)}
                                                </select>
                                            </div>

                                            <div>
                                                <label className="block text-[11px] font-black text-blue-600 uppercase tracking-widest mb-2 px-1">Section</label>
                                                <select
                                                    value={mandatoryFormData.section}
                                                    onChange={(e) => setMandatoryFormData(prev => ({ ...prev, section: e.target.value.toUpperCase() }))}
                                                    className="w-full h-12 px-4 rounded-xl border border-gray-200 bg-gray-50 font-bold text-gray-800 transition-all focus:ring-4 focus:ring-blue-500/10 focus:border-blue-500 focus:bg-white"
                                                >
                                                    <option value="">SELECT SECTION</option>
                                                    {["A", "B", "C", "D", "E", "F"].map((opt) => (
                                                        <option key={opt} value={opt}>{opt}</option>
                                                    ))}
                                                </select>
                                            </div>

                                            <button
                                                onClick={handleMandatoryUpdateSubmit}
                                                disabled={updatingProfile || !mandatoryFormData.dob || !mandatoryFormData.category || !mandatoryFormData.homeState || !mandatoryFormData.section}
                                                className="w-full h-14 bg-blue-600 text-white rounded-2xl font-black text-lg shadow-xl shadow-blue-200 hover:bg-blue-700 transition-all active:scale-95 disabled:opacity-50 disabled:active:scale-100 flex items-center justify-center gap-2"
                                            >
                                                {updatingProfile ? (
                                                    <>
                                                        <div className="w-5 h-5 border-3 border-white/30 border-t-white rounded-full animate-spin" />
                                                        Updating...
                                                    </>
                                                ) : (
                                                    "Save & Continue"
                                                )}
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            )}

                            {/* ⚡ MANDATORY PUSH NOTIFICATION ENFORCEMENT LOCK SCREEN */}
                            {enforceMandatoryPush && pushPermissionStatus !== 'granted' && pushPermissionStatus !== 'unsupported' && !isParentView && (
                                <div className="fixed inset-0 z-[125] flex items-center justify-center p-4 bg-slate-950/90 backdrop-blur-xl animate-in fade-in zoom-in duration-300">
                                    <div className="bg-white rounded-3xl w-full max-w-md shadow-2xl overflow-hidden border border-white/20 p-6 text-center space-y-4">
                                        <div className="w-20 h-20 rounded-3xl bg-gradient-to-br from-amber-500 to-orange-600 text-white flex items-center justify-center mx-auto shadow-lg shadow-orange-500/30 animate-pulse">
                                            <svg className="w-10 h-10" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
                                            </svg>
                                        </div>

                                        <div>
                                            <h2 className="ui-page-title font-black text-slate-900 tracking-tight">
                                                {pushPermissionStatus === 'denied' ? '🚫 Notifications Are Blocked' : '🔔 Mandatory Notification Access'}
                                            </h2>
                                            <p className="text-slate-500 text-xs mt-1.5 leading-relaxed font-medium">
                                                {pushPermissionStatus === 'denied'
                                                    ? 'Campus safety rules require notifications enabled on your phone for Gatepass & Curfew approvals.'
                                                    : 'To receive gatepass approvals, leave status, and curfew safety alerts, notifications must be enabled on your phone.'}
                                            </p>
                                        </div>

                                        {pushPermissionStatus === 'denied' ? (
                                            <div className="bg-amber-50/90 rounded-2xl p-4 border border-amber-200/80 text-left space-y-2">
                                                <p className="text-[11px] font-black text-amber-900 uppercase tracking-wider">How to unblock in 2 seconds:</p>
                                                <ol className="text-[11px] text-amber-950/80 font-semibold space-y-1.5 list-decimal list-inside leading-snug">
                                                    <li>Tap the <strong className="text-amber-950 font-black">🔒 Lock icon</strong> in your browser address bar above.</li>
                                                    <li>Tap <strong className="text-amber-950 font-black">Permissions</strong> ➔ Toggle <strong className="text-amber-950 font-black">Notifications</strong> to <strong className="text-green-700 font-black">"Allow"</strong>.</li>
                                                    <li>Switch back to this app (it will unlock automatically!).</li>
                                                </ol>
                                            </div>
                                        ) : (
                                            <div className="bg-blue-50 rounded-2xl p-3 border border-blue-100 text-left flex items-start gap-2.5">
                                                <span className="text-lg">🛡️</span>
                                                <p className="text-[11px] text-blue-900 font-semibold leading-relaxed">
                                                    Tap <strong>"Enable Notifications Now"</strong> below and then choose <strong>"Allow"</strong> when your browser asks.
                                                </p>
                                            </div>
                                        )}

                                        <div className="pt-2 space-y-2">
                                            {pushPermissionStatus === 'denied' ? (
                                                <>
                                                    <button
                                                        onClick={handleOpenAppSettings}
                                                        className="w-full py-3.5 px-4 rounded-2xl bg-gradient-to-r from-amber-600 to-orange-600 hover:from-amber-700 hover:to-orange-700 text-white font-black text-xs uppercase tracking-widest shadow-lg shadow-orange-500/20 active:scale-98 transition-all flex items-center justify-center gap-2"
                                                    >
                                                        <span>⚙️ Open Phone / Browser Settings</span>
                                                    </button>
                                                    <button
                                                        onClick={checkPushPermission}
                                                        className="w-full py-3 px-4 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-black text-xs uppercase tracking-wider transition-all"
                                                    >
                                                        🔄 Check Status Again
                                                    </button>
                                                </>
                                            ) : (
                                                <button
                                                    onClick={handleEnablePushNotifications}
                                                    disabled={isRequestingPush}
                                                    className="w-full py-3.5 px-4 rounded-2xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-black text-xs uppercase tracking-widest shadow-lg shadow-blue-500/25 active:scale-98 transition-all flex items-center justify-center gap-2"
                                                >
                                                    {isRequestingPush ? (
                                                        <div className="h-4 w-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                                                    ) : (
                                                        <span>🔔 Enable Notifications Now</span>
                                                    )}
                                                </button>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            )}

                            {/* ⚡ LIVE FACE RECAPTURE MODAL - Mandatory Live Selfie & Embedding Extraction */}
                            {showLiveFaceRecaptureModal && studentProfile && (
                                <LiveFaceCaptureModal
                                    isOpen={showLiveFaceRecaptureModal}
                                    studentId={studentProfile._id || (studentProfile as any).id}
                                    registrationId={studentProfile.registrationId}
                                    email={studentProfile.email}
                                    firebaseUID={studentProfile.firebaseUID}
                                    studentName={studentProfile.name}
                                    onSuccess={(updatedStudent: any) => {
                                        setShowLiveFaceRecaptureModal(false);
                                        if (updatedStudent) {
                                            setStudentProfile(prev => {
                                                const currentDyn = (prev?.dynamicFields && typeof prev.dynamicFields === 'object') ? prev.dynamicFields : {};
                                                const updatedDyn = (updatedStudent?.dynamicFields && typeof updatedStudent.dynamicFields === 'object') ? updatedStudent.dynamicFields : {};
                                                const mergedDyn = {
                                                    ...currentDyn,
                                                    ...updatedDyn,
                                                    requiresFaceRecapture: false
                                                };
                                                if (mergedDyn.dynamicFields && typeof mergedDyn.dynamicFields === 'object') {
                                                    mergedDyn.dynamicFields = {
                                                        ...mergedDyn.dynamicFields,
                                                        requiresFaceRecapture: false
                                                    };
                                                }
                                                const updated = prev ? {
                                                    ...prev,
                                                    ...updatedStudent,
                                                    profilePicture: updatedStudent.profilePicture || updatedStudent.profile_picture || prev.profilePicture,
                                                    faceDescriptor: updatedStudent.faceDescriptor || updatedStudent.face_descriptor || prev.faceDescriptor,
                                                    dynamicFields: mergedDyn
                                                } : updatedStudent;
                                                try {
                                                    localStorage.setItem("cachedStudentData", JSON.stringify(updated));
                                                } catch (e) {}
                                                return updated;
                                            });
                                        }
                                        onRecaptureSuccess?.(updatedStudent);
                                    }}
                                />
                            )}
    </>
  );
}
