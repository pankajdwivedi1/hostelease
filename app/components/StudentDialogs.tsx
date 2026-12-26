"use client";

import React from "react";
import { formatDateDDMMYYYY } from "@/lib/dateFormat";
import { generateUndertakingPDF } from "@/lib/undertakingPdfGenerator";
import {
  clampShortLeaveToInput,
  getMaxShortLeaveToInput,
  isShortLeaveType,
  validateShortLeaveDuration,
} from "@/lib/leaveRules";

const formatDate = (dateString?: string | null) => {
  if (!dateString) return "N/A";
  return formatDateDDMMYYYY(dateString);
};

// 1. StudentDeviceRegistrationModal
export interface StudentDeviceRegistrationModalProps {
  isOpen: boolean;
  isRegisteringDevice?: boolean;
  handleRegisterDevice?: () => void;
  handleLogout?: () => void;
  studentProfile?: any;
}

export function StudentDeviceRegistrationModal({
  isOpen,
  isRegisteringDevice,
  handleRegisterDevice,
  handleLogout,
  studentProfile,
}: StudentDeviceRegistrationModalProps) {
  if (!isOpen) return null;
  return (
                    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in">
                        <div className="bg-white rounded-3xl w-full max-w-md overflow-hidden shadow-2xl flex flex-col p-8 text-center space-y-6">
                            <div className={`w-20 h-20 ${studentProfile?.deviceId ? 'bg-amber-100' : 'bg-blue-100'} rounded-full flex items-center justify-center mx-auto text-3xl`}>
                                {studentProfile?.deviceId ? '⚠️' : '📱'}
                            </div>
                            <div className="space-y-2">
                                <h2 className="ui-page-title font-bold text-gray-900">
                                    {studentProfile?.deviceId ? 'Multiple Device Detected' : 'Device Verification Required'}
                                </h2>
                                <p className="text-gray-600">
                                    {studentProfile?.deviceId
                                        ? "Your account is already registered with another device. For security reasons, you can only use one device at a time."
                                        : "To ensure security and prevent unauthorized check-ins, you must register this device with your account. This is a one-time mandatory step."}
                                </p>
                            </div>

                            {studentProfile?.deviceId ? (
                                <div className="bg-amber-50 p-4 rounded-xl text-xs text-amber-700 font-bold border border-amber-100">
                                    Please contact the Administrator to reset your device link if you have a new phone or have lost your previous device.
                                </div>
                            ) : (
                                <div className="bg-blue-50 p-4 rounded-xl text-xs text-blue-700 font-medium font-outfit">
                                    Note: Once registered, your check-ins and permissions will be locked to this specific device.
                                </div>
                            )}

                            {!studentProfile?.deviceId && (
                                <>
                                    <button
                                        onClick={handleRegisterDevice}
                                        disabled={isRegisteringDevice}
                                        className={`w-full h-14 rounded-2xl bg-blue-600 text-white font-bold text-lg shadow-lg shadow-blue-200 transition-all active:scale-95 ${isRegisteringDevice ? "opacity-75 cursor-not-allowed" : "hover:bg-blue-700 hover:shadow-xl"
                                            }`}
                                    >
                                        {isRegisteringDevice ? (
                                            <div className="flex items-center justify-center gap-2">
                                                <span className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                                                Registering...
                                            </div>
                                        ) : (
                                            "Register This Device Now"
                                        )}
                                    </button>
                                    <button
                                        onClick={handleLogout}
                                        className="w-full h-14 rounded-2xl bg-gray-100 text-gray-900 font-bold text-lg hover:bg-gray-200 transition-all active:scale-95 mt-3"
                                    >
                                        Logout
                                    </button>
                                </>
                            )}

                            {studentProfile?.deviceId && (
                                <div className="space-y-3">
                                    <button
                                        onClick={handleRegisterDevice}
                                        disabled={isRegisteringDevice}
                                        className={`w-full h-14 rounded-2xl bg-blue-600 text-white font-bold text-lg shadow-lg shadow-blue-200 transition-all active:scale-95 ${isRegisteringDevice ? "opacity-75 cursor-not-allowed" : "hover:bg-blue-700 hover:shadow-xl"}`}
                                    >
                                        {isRegisteringDevice ? (
                                            <div className="flex items-center justify-center gap-2">
                                                <span className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                                                Verifying...
                                            </div>
                                        ) : (
                                            "Verify & Link This Device"
                                        )}
                                    </button>
                                    <button
                                        onClick={handleLogout}
                                        className="w-full h-14 rounded-2xl bg-gray-100 text-gray-900 font-bold text-lg hover:bg-gray-200 transition-all active:scale-95"
                                    >
                                        Logout
                                    </button>
                                </div>
                            )}
                        </div>
                    </div>
  );
}

// 2. StudentNotificationModal
export interface StudentNotificationModalProps {
  isOpen: boolean;
  currentNotification: any;
  isAcknowledging?: boolean;
  handleAcknowledge?: (id: string) => Promise<void> | void;
  checkFieldEnforcement?: (profile?: any) => Promise<void> | void;
}

export function StudentNotificationModal({
  isOpen,
  currentNotification,
  isAcknowledging,
  handleAcknowledge,
  checkFieldEnforcement,
}: StudentNotificationModalProps) {
  if (!isOpen || !currentNotification) return null;
  return (
                    <div className="fixed inset-0 z-[110] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in">
                        <div className={`bg-white rounded-3xl w-full max-w-sm overflow-hidden shadow-2xl flex flex-col p-6 space-y-4 border-b-4 ${currentNotification.priority === 'critical' ? 'border-red-600' : currentNotification.priority === 'urgent' ? 'border-orange-500' : 'border-blue-600'}`}>
                            <div className="flex items-center justify-between">
                                <div className={`px-2 py-0.5 rounded-md text-[10px] font-black uppercase tracking-widest ${currentNotification.priority === 'critical' ? 'bg-red-100 text-red-600' : currentNotification.priority === 'urgent' ? 'bg-orange-100 text-orange-600' : 'bg-blue-100 text-blue-600'}`}>
                                    Message from Dean
                                </div>
                                <span className="text-[10px] text-gray-400">{formatDateDDMMYYYY(currentNotification.createdAt)}</span>
                            </div>
                            {currentNotification.image && (
                                <div className="w-full rounded-2xl overflow-hidden border border-gray-100 shadow-sm">
                                    <img src={currentNotification.image} alt="Notification" className="w-full h-auto object-contain max-h-[300px]" />
                                </div>
                            )}
                            <p className="text-gray-800 font-medium leading-relaxed">
                                {currentNotification.message}
                            </p>
                            <button
                                onClick={async () => {
                                    await handleAcknowledge(currentNotification._id);
                                    checkFieldEnforcement();
                                }}
                                disabled={isAcknowledging}
                                className={`w-full h-12 rounded-xl text-white font-bold transition-all active:scale-95 ${currentNotification.priority === 'critical' ? 'bg-red-600 hover:bg-red-700' : currentNotification.priority === 'urgent' ? 'bg-orange-600 hover:bg-orange-700' : 'bg-blue-600 hover:bg-blue-700'} disabled:opacity-50`}
                            >
                                {isAcknowledging ? 'Acknowledging...' : (
                                    currentNotification.message?.includes('Action Required')
                                        ? 'Fill Required Fields Now →'
                                        : 'I have Read & Acknowledged'
                                )}
                            </button>
                        </div>
                    </div>
  );
}

// 3. StudentPaymentModal
export interface StudentPaymentModalProps {
  isOpen: boolean;
  onClose: () => void;
  bankSettings: any;
  paymentForm: any;
  setPaymentForm: React.Dispatch<React.SetStateAction<any>>;
  paymentMethod: string;
  setPaymentMethod: React.Dispatch<React.SetStateAction<any>>;
  isSubmittingPayment?: boolean;
  handlePaymentSubmit?: (e: React.FormEvent) => void;
  paymentHistory?: any[];
  tenantLogo?: string;
}

export function StudentPaymentModal({
  isOpen,
  onClose,
  bankSettings,
  paymentForm,
  setPaymentForm,
  paymentMethod,
  setPaymentMethod,
  isSubmittingPayment,
  handlePaymentSubmit,
  paymentHistory,
  tenantLogo,
}: StudentPaymentModalProps) {
  if (!isOpen) return null;
  return (
                    <div className="fixed inset-0 z-[120] flex items-center justify-center p-4 bg-black/60 backdrop-blur-md animate-in fade-in">
                        <div className="bg-white rounded-3xl w-full max-w-lg max-h-[90vh] overflow-hidden shadow-2xl flex flex-col">
                            <div className="p-6 border-b flex items-center justify-between bg-gray-50">
                                <div>
                                    <h2 className="ui-page-title font-bold text-gray-900">Hostel Fee Payment</h2>
                                    <p className="text-xs font-medium text-gray-500">Secure Direct Transfer Portal</p>
                                </div>
                                <button
                                    onClick={() => onClose()}
                                    className="p-2 hover:bg-gray-200 rounded-full transition-colors"
                                    title="Close"
                                >
                                    <svg className="w-5 h-5 text-gray-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                    </svg>
                                </button>
                            </div>

                            <div className="overflow-y-auto p-6 space-y-6">
                                {/* Payment Method Selector */}
                                <div className="flex p-1 bg-gray-100 rounded-2xl">
                                    <button
                                        onClick={() => setPaymentMethod("upi")}
                                        className={`flex-1 py-2.5 rounded-xl text-xs font-black uppercase tracking-tight transition-all ${paymentMethod === "upi" ? "bg-white text-blue-600 shadow-sm" : "text-gray-500 hover:text-gray-700"}`}
                                    >
                                        Pay via App (UPI)
                                    </button>
                                    <button
                                        onClick={() => setPaymentMethod("qr")}
                                        className={`flex-1 py-2.5 rounded-xl text-xs font-black uppercase tracking-tight transition-all ${paymentMethod === "qr" ? "bg-white text-blue-600 shadow-sm" : "text-gray-500 hover:text-gray-700"}`}
                                    >
                                        Show QR Code
                                    </button>
                                </div>

                                {paymentMethod === "qr" ? (
                                    /* QR Code Display */
                                    <div className="flex flex-col items-center justify-center p-4 md:p-8 bg-white rounded-[40px] border-2 border-dashed border-gray-100 animate-in zoom-in-95 duration-300">
                                        {bankSettings?.bank?.qrImage ? (
                                            <div className="relative group perspective-1000">
                                                <div className="absolute -inset-10 bg-blue-100/40 rounded-full blur-3xl group-hover:bg-blue-200/40 transition-all duration-700 animate-pulse"></div>
                                                <img
                                                    src={bankSettings.bank.qrImage}
                                                    alt="Payment QR"
                                                    className="relative w-72 h-72 md:w-[400px] md:h-[400px] object-contain bg-white p-2 rounded-2xl shadow-[0_20px_50px_rgba(0,0,0,0.1)] transition-transform duration-500 group-hover:scale-[1.02]"
                                                />
                                            </div>
                                        ) : (
                                            <div className="w-72 h-72 md:w-[400px] md:h-[400px] bg-gray-50 rounded-3xl flex flex-col items-center justify-center text-center p-10 text-gray-400">
                                                <svg className="w-16 h-16 mb-4 opacity-20" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M12 4v1m6 11h.01M9 20h6a2 2 0 002-2V6a2 2 0 00-2-2H9a2 2 0 00-2 2v12a2 2 0 002 2zM9 16h6" /></svg>
                                                <p className="text-sm font-black uppercase tracking-widest leading-tight opacity-40">No QR image provided</p>
                                            </div>
                                        )}
                                        <div className="mt-10 text-center">
                                            <p className="text-[11px] font-black text-blue-600 uppercase tracking-[0.2em] mb-2">Selected Amount to Pay</p>
                                            <p className="text-4xl md:text-5xl font-black text-gray-900 leading-none tracking-tighter">₹{paymentForm.amount || "0"}</p>
                                        </div>
                                    </div>
                                ) : (
                                    /* Bank Details Card + UPI Button */
                                    <>
                                        <div className="bg-gradient-to-br from-blue-600 to-indigo-700 rounded-3xl p-6 text-white shadow-xl relative overflow-hidden animate-in slide-in-from-left-4 duration-300">
                                            <div className="relative z-10 space-y-5">
                                                <div className="flex justify-between items-start">
                                                    <div>
                                                        <p className="text-[10px] uppercase tracking-widest font-black opacity-80 mb-1">Official Bank Account</p>
                                                        <h3 className="ui-section-title font-black leading-tight">{bankSettings?.bank?.accountName || "UNIVERSITY HOSTEL ACCOUNT"}</h3>
                                                        <p className="text-[11px] font-bold opacity-70 mt-0.5">{bankSettings?.bank?.bankName || "National Bank of University"}</p>
                                                    </div>
                                                    <div className="w-12 h-12 bg-white/20 backdrop-blur-md rounded-xl flex items-center justify-center border border-white/20">
                                                        <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 24 24"><path d="M11.5 12c0 2.485-2.015 4.5-4.5 4.5S2.5 14.485 2.5 12 4.515 7.5 7 7.5s4.5 2.015 4.5 4.5zM12.5 12c0-2.485 2.015-4.5 4.5-4.5s4.5 2.015 4.5 4.5-2.015 4.5-4.5 4.5-4.5-2.015-4.5-4.5z" opacity=".5" /></svg>
                                                    </div>
                                                </div>
                                                <div className="grid grid-cols-2 gap-x-6 gap-y-4 pt-2">
                                                    <div>
                                                        <p className="text-[10px] uppercase opacity-70 font-black tracking-widest">Account Number</p>
                                                        <p className="text-sm font-mono font-black tracking-widest pt-0.5">{bankSettings?.bank?.accountNumber || "XXXXXXXXXXXX"}</p>
                                                    </div>
                                                    <div>
                                                        <p className="text-[10px] uppercase opacity-70 font-black tracking-widest">IFSC Code</p>
                                                        <p className="text-sm font-mono font-black tracking-widest pt-0.5">{bankSettings?.bank?.ifscCode || "XXXX000XXXX"}</p>
                                                    </div>
                                                    <div className="col-span-2">
                                                        <div className="flex items-center justify-between">
                                                            <p className="text-[10px] uppercase opacity-70 font-black tracking-widest">UPI ID</p>
                                                            <span className="text-[10px] font-black text-blue-300 uppercase">One-tap Copy Available</span>
                                                        </div>
                                                        <button
                                                            onClick={() => {
                                                                navigator.clipboard.writeText(bankSettings?.bank?.upiId || "");
                                                                alert("UPI ID Copied!");
                                                            }}
                                                            className="w-full mt-1.5 p-3 rounded-2xl bg-white/10 border border-white/10 text-left flex items-center justify-between group hover:bg-white/20 transition-all"
                                                        >
                                                            <span className="font-black text-xs">{bankSettings?.bank?.upiId || "university@upi"}</span>
                                                            <svg className="w-4 h-4 opacity-50 group-hover:opacity-100 transition-opacity" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M8 7v8a2 2 0 002 2h6M8 7V5a2 2 0 012-2h4.586a1 1 0 01.707.293l4.414 4.414a1 1 0 01.293.707V7m-4 4h8m-4-4v8" /></svg>
                                                        </button>
                                                    </div>
                                                </div>
                                            </div>
                                            {/* Decorative Card Design Elements */}
                                            <div className="absolute top-0 right-0 w-32 h-32 bg-white/5 rounded-full -mr-16 -mt-16 blur-2xl"></div>
                                            <div className="absolute bottom-0 left-0 w-32 h-32 bg-indigo-500/20 rounded-full -ml-16 -mb-16 blur-2xl"></div>
                                        </div>

                                        <div className="space-y-3">
                                            <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest text-center">Fastest Mobile Option</p>
                                            <a
                                                href={`upi://pay?pa=${bankSettings?.bank?.upiId || ""}&pn=${encodeURIComponent(bankSettings?.bank?.accountName || "University")}&cu=INR`}
                                                className="w-full h-16 bg-[#0070E0] text-white rounded-3xl flex items-center justify-center gap-4 shadow-xl shadow-blue-200 hover:bg-[#005bb5] transition-all active:scale-[0.98] group"
                                            >
                                                <div className="w-10 h-10 bg-white rounded-2xl flex items-center justify-center flex-shrink-0">
                                                    <svg className="w-6 h-6 text-[#0070E0]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M13 10V3L4 14h7v7l9-11h-7z" />
                                                    </svg>
                                                </div>
                                                <div className="flex flex-col items-start leading-tight">
                                                    <span className="text-lg font-black tracking-tight">PAY NOW VIA UPI</span>
                                                    <span className="text-[9px] font-bold opacity-80 uppercase tracking-widest">Auto-opens GPay, PhonePe, etc.</span>
                                                </div>
                                                <svg className="w-5 h-5 ml-1 animate-pulse" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M14 5l7 7m0 0l-7 7m7-7H3" />
                                                </svg>
                                            </a>
                                        </div>
                                    </>
                                )}

                                {/* Instructions Section */}
                                <div className="bg-orange-50/50 p-4 rounded-2xl border border-orange-100 flex gap-4">
                                    <div className="w-8 h-8 bg-orange-100 rounded-xl flex items-center justify-center text-orange-600 flex-shrink-0">
                                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                                    </div>
                                    <p className="text-[11px] text-orange-900 leading-relaxed font-medium">
                                        <strong className="block text-xs font-black uppercase tracking-tight mb-0.5">Payment Instruction:</strong>
                                        {bankSettings?.instructions || "Pay the fee exactly using any UPI app and submit your 12-digit UTR number here."}
                                    </p>
                                </div>

                                {/* Submission Form */}
                                <div className="space-y-4 pt-2 border-t border-dashed border-gray-100">
                                    <div className="bg-blue-50/50 p-4 rounded-2xl border border-blue-100 space-y-3">
                                        <label className="block text-[10px] font-black text-blue-600 uppercase tracking-[0.2em] text-center">Enter Amount to Pay (Editable)</label>
                                        <div className="relative">
                                            <span className="absolute left-4 top-1/2 -translate-y-1/2 text-2xl font-black text-gray-400">₹</span>
                                            <input
                                                type="number"
                                                value={paymentForm.amount}
                                                onChange={(e) => setPaymentForm(prev => ({ ...prev, amount: e.target.value }))}
                                                className="w-full h-16 pl-10 pr-4 rounded-2xl border-2 border-blue-200 bg-white text-3xl font-black text-gray-900 transition-all focus:ring-4 focus:ring-blue-500/10 focus:border-blue-500 text-center"
                                                placeholder="0.00"
                                            />
                                        </div>
                                        <p className="text-[9px] text-blue-500 font-bold text-center uppercase tracking-widest leading-tight">Installments Allowed: You can change this amount</p>
                                    </div>

                                    <h3 className="text-sm font-bold text-gray-800 uppercase tracking-wider pt-2">Complete Verification</h3>
                                    <div className="grid grid-cols-2 gap-4">
                                        <div className="col-span-2">
                                            <label className="block text-[10px] font-black text-gray-500 uppercase tracking-widest mb-1">Transaction (UTR) Number</label>
                                            <input
                                                type="text"
                                                placeholder="12 digit number from GPay/PhonePe"
                                                value={paymentForm.utrNumber}
                                                onChange={(e) => setPaymentForm(prev => ({ ...prev, utrNumber: e.target.value.replace(/\D/g, '').slice(0, 12) }))}
                                                className="w-full h-12 px-4 rounded-xl border border-gray-200 bg-gray-50 font-bold text-gray-800 transition-all focus:ring-4 focus:ring-blue-500/10 focus:border-blue-500 focus:bg-white"
                                            />
                                        </div>
                                        <div className="col-span-2">
                                            <label className="block text-[10px] font-black text-gray-500 uppercase tracking-widest mb-1">Payment App Used</label>
                                            <select
                                                value={paymentForm.paymentSource}
                                                onChange={(e) => setPaymentForm(prev => ({ ...prev, paymentSource: e.target.value }))}
                                                className="w-full h-12 px-4 rounded-xl border border-gray-200 bg-gray-50 font-bold text-gray-800 transition-all focus:ring-4 focus:ring-blue-500/10 focus:border-blue-500 focus:bg-white"
                                            >
                                                <option value="GPay">Google Pay</option>
                                                <option value="PhonePe">PhonePe</option>
                                                <option value="Paytm">Paytm</option>
                                                <option value="NetBanking">Net Banking</option>
                                                <option value="Other">Other UPI</option>
                                            </select>
                                        </div>
                                    </div>

                                    <button
                                        onClick={handlePaymentSubmit}
                                        disabled={isSubmittingPayment || paymentForm.utrNumber.length < 8}
                                        className="w-full h-14 bg-blue-600 text-white rounded-2xl font-black text-lg shadow-xl shadow-blue-200 hover:bg-blue-700 transition-all active:scale-95 disabled:opacity-50 flex items-center justify-center gap-2"
                                    >
                                        {isSubmittingPayment ? (
                                            <>
                                                <div className="w-5 h-5 border-3 border-white/30 border-t-white rounded-full animate-spin" />
                                                Submitting...
                                            </>
                                        ) : (
                                            "Confirm & Submit Claim"
                                        )}
                                    </button>
                                </div>

                                {/* History List */}
                                {paymentHistory.length > 0 && (
                                    <div className="space-y-3 pt-6 border-t">
                                        <h3 className="text-sm font-bold text-gray-800 uppercase tracking-wider">Previous Submissions</h3>
                                        <div className="space-y-2">
                                            {paymentHistory.map((p) => (
                                                <div key={p._id} className="p-3 rounded-xl border border-gray-100 bg-gray-50/50 flex items-center justify-between">
                                                    <div>
                                                        <p className="text-xs font-bold text-gray-900">UTR: {p.utrNumber}</p>
                                                        <p className="text-[10px] text-gray-500">{formatDateDDMMYYYY(p.createdAt)}</p>
                                                    </div>
                                                    <div className="text-right">
                                                        <p className="text-xs font-bold text-gray-900">₹{p.amount}</p>
                                                        <span className={`text-[9px] font-black uppercase px-2 py-0.5 rounded ${p.status === 'verified' ? 'bg-green-100 text-green-700' : p.status === 'rejected' ? 'bg-red-100 text-red-700' : 'bg-yellow-100 text-yellow-700'}`}>
                                                            {p.status}
                                                        </span>
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
  );
}

// 4. StudentEditLeaveModal
export interface StudentEditLeaveModalProps {
  modalData: any;
  onClose: () => void;
  setStudentEditLeaveModalData: React.Dispatch<React.SetStateAction<any>>;
  isSavingStudentEditLeave?: boolean;
  handleSaveStudentEditLeave?: () => Promise<void> | void;
}

export function StudentEditLeaveModal({
  modalData,
  onClose,
  setStudentEditLeaveModalData,
  isSavingStudentEditLeave,
  handleSaveStudentEditLeave,
}: StudentEditLeaveModalProps) {
  if (!modalData) return null;
  const studentEditLeaveModalData = modalData;
  const isShortLeave = isShortLeaveType(studentEditLeaveModalData.requestType);
  const shortLeaveCheck = isShortLeave && studentEditLeaveModalData.fromDateTime && studentEditLeaveModalData.toDateTime
    ? validateShortLeaveDuration(
        studentEditLeaveModalData.fromDateTime,
        studentEditLeaveModalData.toDateTime,
        studentEditLeaveModalData.requestType
      )
    : { valid: true };
  return (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm animate-in fade-in duration-200 font-outfit">
                    <div className="bg-white w-full max-w-md rounded-3xl p-5 sm:p-6 shadow-2xl relative animate-in zoom-in-95 duration-200 border border-slate-100 space-y-4">
                        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                            <div className="flex items-center gap-2.5">
                                <div className="p-2 bg-blue-50 rounded-xl text-blue-600 text-lg font-bold">
                                    ✏️
                                </div>
                                <div>
                                    <h3 className="text-base font-black text-slate-800">Edit Leave Application</h3>
                                    <p className="text-xs font-bold text-slate-400">Modify your pending leave dates before approval</p>
                                </div>
                            </div>
                            <button
                                onClick={() => setStudentEditLeaveModalData(null)}
                                className="w-8 h-8 flex items-center justify-center rounded-full bg-slate-100 text-slate-400 hover:bg-slate-200 hover:text-slate-600 transition-colors"
                            >
                                ✕
                            </button>
                        </div>

                        <div className="space-y-3">
                            <div>
                                <label className="block text-xs font-black uppercase tracking-wider text-slate-500 mb-1">Departure Date & Time</label>
                                <input
                                    type="datetime-local"
                                    value={studentEditLeaveModalData.fromDateTime}
                                    onChange={(e) => {
                                        const nextFrom = e.target.value;
                                        setStudentEditLeaveModalData((prev: any) => prev ? {
                                            ...prev,
                                            fromDateTime: nextFrom,
                                            ...(isShortLeave ? { toDateTime: clampShortLeaveToInput(nextFrom, prev.toDateTime) } : {})
                                        } : null);
                                    }}
                                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
                                />
                            </div>

                            <div>
                                <div className="flex items-center justify-between mb-1">
                                    <label className="block text-xs font-black uppercase tracking-wider text-slate-500">Expected Return Date & Time</label>
                                    {isShortLeave && (
                                        <span className="text-[10px] font-black text-amber-600 bg-amber-50 border border-amber-200 px-1.5 py-0.5 rounded-full">
                                            Max 6 hrs
                                        </span>
                                    )}
                                </div>
                                <input
                                    type="datetime-local"
                                    value={studentEditLeaveModalData.toDateTime}
                                    min={studentEditLeaveModalData.fromDateTime || undefined}
                                    max={isShortLeave && studentEditLeaveModalData.fromDateTime ? getMaxShortLeaveToInput(studentEditLeaveModalData.fromDateTime) : undefined}
                                    onChange={(e) => setStudentEditLeaveModalData((prev: any) => prev ? { ...prev, toDateTime: e.target.value } : null)}
                                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
                                />
                            </div>
                            {isShortLeave && (
                                <p className={`text-[11px] font-bold px-2.5 py-1.5 rounded-xl border ${
                                    !shortLeaveCheck.valid
                                        ? "bg-red-50 text-red-700 border-red-200"
                                        : "bg-amber-50 text-amber-700 border-amber-200"
                                }`}>
                                    {!shortLeaveCheck.valid ? `⚠️ ${shortLeaveCheck.error}` : "⏱️ Short Leave cannot exceed 6 hours."}
                                </p>
                            )}

                            <div>
                                <label className="block text-xs font-black uppercase tracking-wider text-slate-500 mb-1">Reason for Leave</label>
                                <textarea
                                    rows={2}
                                    value={studentEditLeaveModalData.reason}
                                    onChange={(e) => setStudentEditLeaveModalData(prev => prev ? { ...prev, reason: e.target.value } : null)}
                                    placeholder="Enter your updated reason..."
                                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
                                />
                            </div>
                        </div>

                        <div className="flex items-center gap-2 pt-2">
                            <button
                                type="button"
                                onClick={() => setStudentEditLeaveModalData(null)}
                                className="flex-1 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-xl text-xs font-black uppercase tracking-wider transition-colors"
                            >
                                Cancel
                            </button>
                            <button
                                type="button"
                                disabled={isSavingStudentEditLeave}
                                onClick={handleSaveStudentEditLeave}
                                className="flex-1 py-2.5 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white rounded-xl text-xs font-black uppercase tracking-wider transition-all shadow-md active:scale-95 flex items-center justify-center gap-1.5"
                            >
                                {isSavingStudentEditLeave ? "Saving..." : "Update Application"}
                            </button>
                        </div>
                    </div>
                </div>
  );
}

// 5. StudentUndertakingModal
export interface StudentUndertakingModalProps {
  isOpen: boolean;
  onClose: () => void;
  studentProfile: any;
  displayHostelId?: string;
  wardenContactInfo?: any;
  wardenContactPhone?: string;
  deanContactInfo?: any;
  deanContactPhone?: string;
  getFormattedUndertaking?: () => string;
  tenantLogo?: string;
  tenantName?: string;
  customUndertakingText?: string;
}

export function StudentUndertakingModal({
  isOpen,
  onClose,
  studentProfile,
  displayHostelId,
  wardenContactInfo,
  wardenContactPhone,
  deanContactInfo,
  deanContactPhone,
  getFormattedUndertaking,
  tenantLogo,
  tenantName,
  customUndertakingText,
}: StudentUndertakingModalProps) {
  if (!isOpen) return null;
  return (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200 font-outfit">
                    <div className="bg-white w-full max-w-2xl max-h-[90vh] rounded-3xl shadow-2xl flex flex-col overflow-hidden border border-slate-100 animate-in zoom-in-95 duration-200">
                        {/* Header */}
                        <div className="p-4 sm:p-5 border-b border-slate-100 bg-gradient-to-r from-slate-50 via-amber-50/30 to-blue-50/30 flex items-center justify-between">
                            <div className="flex items-center gap-3">
                                {tenantLogo ? (
                                    <img
                                        src={tenantLogo}
                                        alt="College Logo"
                                        className="w-10 h-10 rounded-2xl object-contain bg-white p-1 border border-amber-200/80 shadow-xs shrink-0"
                                    />
                                ) : (
                                    <div className="w-10 h-10 rounded-2xl bg-amber-100 text-amber-700 flex items-center justify-center text-xl shadow-xs border border-amber-200/80 shrink-0">
                                        📜
                                    </div>
                                )}
                                <div>
                                    <div className="flex items-center gap-2">
                                        <h3 className="ui-page-title font-black text-slate-800 tracking-tight">Hostel Undertaking</h3>
                                        <span className="text-[9px] font-black uppercase tracking-wider bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-full border border-emerald-200">
                                            Digitally Signed
                                        </span>
                                    </div>
                                    <p className="text-[11px] font-bold text-slate-400">Official rules, regulations & signed declaration from onboarding</p>
                                </div>
                            </div>
                            <button
                                type="button"
                                onClick={() => onClose()}
                                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 hover:text-slate-800 flex items-center justify-center transition-colors font-bold text-sm"
                            >
                                ✕
                            </button>
                        </div>

                        {/* Scrollable Body */}
                        <div className="overflow-y-auto p-4 sm:p-6 space-y-4 text-xs sm:text-sm text-slate-700 leading-relaxed">
                            {/* Official Stamp Banner - Fully Mobile Responsive */}
                            <div className="bg-amber-50/70 border border-amber-200/80 rounded-2xl p-3 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-3">
                                <div className="flex items-start sm:items-center gap-2.5 min-w-0">
                                    <span className="text-xl sm:text-2xl shrink-0 mt-0.5 sm:mt-0">🛡️</span>
                                    <div className="min-w-0 flex-1">
                                        <p className="text-xs sm:text-xs font-black text-amber-900 uppercase tracking-wide leading-tight">
                                            Digitally Verified & Legally Binding
                                        </p>
                                        <p className="text-[10px] sm:text-[11px] text-amber-700 font-medium leading-snug mt-1">
                                            Accepted with timestamp, IP & digital signature during admission onboarding.
                                        </p>
                                    </div>
                                </div>
                                <div className="flex justify-end sm:justify-start shrink-0 pt-0.5 sm:pt-0">
                                    <span className="inline-block px-2.5 py-1 bg-white/95 border border-amber-300 rounded-lg text-[10px] sm:text-[11px] font-black text-amber-800 uppercase tracking-wider shadow-xs">
                                        {displayHostelId ? displayHostelId.replace(/^Hosteleaze\s+/i, "") : "ID-PENDING"}
                                    </span>
                                </div>
                            </div>

                            {/* Undertaking Agreement Text */}
                            <div 
                                className="bg-slate-50/80 border border-slate-200/70 rounded-2xl p-4 sm:p-5 whitespace-pre-wrap font-sans text-xs sm:text-[13px] text-slate-800 select-text text-justify"
                                style={{ textAlign: 'justify', textJustify: 'inter-word', hyphens: 'auto', lineHeight: '1.65' }}
                            >
                                {getFormattedUndertaking()}
                            </div>

                            {/* Direct Action Contacts */}
                            <div className="bg-blue-50/60 border border-blue-100 rounded-2xl p-3 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                                <div>
                                    <p className="text-[11px] font-black text-blue-900 uppercase tracking-wider">Hostel Administration & Grievances</p>
                                    <p className="text-[10px] text-blue-700">Need clarification? Contact hostel authorities directly.</p>
                                </div>
                                <div className="flex items-center gap-2 shrink-0">
                                    {wardenContactPhone && (
                                        <a
                                            href={`tel:${wardenContactPhone}`}
                                            title={`Call ${wardenContactInfo.name} (${wardenContactPhone})`}
                                            className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-black uppercase tracking-wider transition-all flex items-center gap-1 shadow-xs"
                                        >
                                            <span>📞</span> Warden ({wardenContactInfo.name.split(' ')[0]})
                                        </a>
                                    )}
                                    {deanContactPhone && (
                                        <a
                                            href={`tel:${deanContactPhone}`}
                                            title={`Call ${deanContactInfo?.name || "Dean"} (${deanContactPhone})`}
                                            className="px-3 py-1.5 bg-slate-800 hover:bg-slate-900 text-white rounded-xl text-xs font-black uppercase tracking-wider transition-all flex items-center gap-1 shadow-xs"
                                        >
                                            <span>📞</span> Dean
                                        </a>
                                    )}
                                </div>
                            </div>
                        </div>

                        {/* Footer */}
                        <div className="p-3 sm:p-4 border-t border-slate-100 bg-slate-50/50 flex items-center justify-between gap-2">
                            <button
                                type="button"
                                onClick={() => {
                                    generateUndertakingPDF({
                                        studentProfile,
                                        wardenContactInfo,
                                        deanContactInfo,
                                        hosteleazeId: displayHostelId,
                                        tenantLogo,
                                        tenantName,
                                        customUndertakingText,
                                    });
                                }}
                                className="px-3.5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-black uppercase tracking-wider transition-all flex items-center gap-1.5 shadow-md active:scale-95"
                            >
                                <span>🖨️</span> Print / Save 1-Page PDF
                            </button>
                            <button
                                type="button"
                                onClick={() => onClose()}
                                className="px-6 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-black uppercase tracking-wider transition-all shadow-md active:scale-95"
                            >
                                Close
                            </button>
                        </div>
                    </div>
                </div>
  );
}
