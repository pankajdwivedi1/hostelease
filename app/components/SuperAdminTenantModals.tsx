"use client";

import React from "react";
import { Zap, Building2, AlertCircle, Trash2, ArrowUpRight, Globe, ArrowRight, X, Loader2 } from "lucide-react";
import { formatDateTimeDDMMYYYY } from "@/lib/dateFormat";

export interface SuperAdminTenantModalsProps {
  // Add Modal Props
  showAddModal: boolean;
  setShowAddModal: (val: boolean) => void;
  registrationSuccessData: any;
  setRegistrationSuccessData: (val: any) => void;
  newTenant: any;
  setNewTenant: React.Dispatch<React.SetStateAction<any>>;
  handleCreateTenant: (e: React.FormEvent) => Promise<void> | void;
  isCreating: boolean;
  handleImpersonateAdmin: (tenant: any) => void;

  // Config / Edit Modal Props
  editingTenant: any;
  setEditingTenant: (val: any) => void;
  handleUpdateTenant: (e: React.FormEvent) => Promise<void> | void;
  isSavingTenant?: boolean;
  modalBillingType: "Verified Payment" | "Complimentary" | "Deferred Billing (On Credit)";
  setModalBillingType: React.Dispatch<React.SetStateAction<"Verified Payment" | "Complimentary" | "Deferred Billing (On Credit)">>;
  modalBillingPeriod: string;
  setModalBillingPeriod: (val: string) => void;
  modalAmount: number | string;
  setModalAmount: (val: any) => void;
  modalUtr: string;
  setModalUtr: (val: string) => void;
  modalRemarks: string;
  setModalRemarks: (val: string) => void;
  recordBillingEntry?: boolean;
  setRecordBillingEntry?: (val: any) => void;
  paymentSettings?: any;

  // Deletion Modal Props
  deletingTenant: any;
  setDeletingTenant: (val: any) => void;
  deleteConfirmText: string;
  setDeleteConfirmText: (val: string) => void;
  handleDeletePurge: () => Promise<void> | void;
  isDeleting: boolean;

  // Soft Delete Modal Props
  softDeletingTenant: any;
  setSoftDeletingTenant: (val: any) => void;
  handleSoftDelete: (id: string) => Promise<void> | void;

  // Broadcast Modal Props
  showBroadcastModal: boolean;
  setShowBroadcastModal: (val: boolean) => void;
  broadcastMessage: string;
  setBroadcastMessage: (val: string) => void;
  broadcastType: string;
  setBroadcastType: React.Dispatch<React.SetStateAction<"warning" | "info" | "alert">>;
  handleBroadcast: (e: React.FormEvent) => Promise<void> | void;
  isBroadcasting: boolean;
}

export default function SuperAdminTenantModals({
  showAddModal,
  setShowAddModal,
  registrationSuccessData,
  setRegistrationSuccessData,
  newTenant,
  setNewTenant,
  handleCreateTenant,
  isCreating,
  handleImpersonateAdmin,
  editingTenant,
  setEditingTenant,
  handleUpdateTenant,
  isSavingTenant = false,
  modalBillingType,
  setModalBillingType,
  modalBillingPeriod,
  setModalBillingPeriod,
  modalAmount,
  setModalAmount,
  modalUtr,
  setModalUtr,
  modalRemarks,
  setModalRemarks,
  recordBillingEntry = true,
  setRecordBillingEntry,
  paymentSettings,
  deletingTenant,
  setDeletingTenant,
  deleteConfirmText,
  setDeleteConfirmText,
  handleDeletePurge,
  isDeleting,
  softDeletingTenant,
  setSoftDeletingTenant,
  handleSoftDelete,
  showBroadcastModal,
  setShowBroadcastModal,
  broadcastMessage,
  setBroadcastMessage,
  broadcastType,
  setBroadcastType,
  handleBroadcast,
  isBroadcasting,
}: SuperAdminTenantModalsProps) {
  return (
    <>
            {/* Add Modal */}

            {showAddModal && (

                <div className="fixed inset-0 bg-gray-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-3 sm:p-6 transition-all animate-in fade-in">

                    <div className="bg-white w-full max-w-lg rounded-2xl sm:rounded-[48px] shadow-2xl overflow-hidden border border-white animate-in zoom-in slide-in-from-bottom-12 duration-500 max-h-[92vh] sm:max-h-[85vh] flex flex-col">

                        <div className="bg-gray-900 p-4 sm:p-10 text-white relative shrink-0">

                            <div className="absolute top-0 right-0 p-8 sm:p-12 opacity-5 scale-150">

                                <Building2 className="w-16 h-16 sm:w-24 sm:h-24" />

                            </div>

                            <h3 className="text-lg sm:text-3xl font-black uppercase tracking-tight sm:tracking-tighter">Provision New Node</h3>

                            <p className="text-blue-200/60 text-[7.5px] sm:text-[10px] font-black uppercase tracking-wider sm:tracking-widest mt-0.5">Establishing Virtual Infrastructure</p>

                            <button onClick={() => setShowAddModal(false)} className="absolute top-4 sm:top-10 right-4 sm:right-10 text-gray-400 hover:text-white transition-colors bg-white/10 h-7 w-7 sm:h-10 sm:w-10 rounded-full flex items-center justify-center hover:rotate-90">

                                <X className="w-3.5 h-3.5 sm:w-6 sm:h-6" />

                            </button>

                        </div>



                        <form onSubmit={handleCreateTenant} className="p-4 sm:p-10 space-y-4 sm:space-y-8 overflow-y-auto flex-1">

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 sm:gap-4">

                                <div className="space-y-1.5 sm:space-y-2">

                                    <label className="text-[9px] sm:text-[10px] font-black text-gray-400 uppercase tracking-wider sm:tracking-widest px-1">University Name</label>

                                    <input

                                        type="text"

                                        required

                                        value={newTenant.name}

                                        onChange={(e) => setNewTenant({ ...newTenant, name: e.target.value })}

                                        placeholder="e.g. Oxford University"

                                        className="w-full bg-slate-50 border-transparent p-3 sm:p-5 rounded-xl sm:rounded-2xl font-bold focus:ring-2 focus:ring-blue-500/20 outline-none transition-all placeholder:text-gray-300 text-xs sm:text-base"

                                    />

                                </div>

                                <div className="space-y-1.5 sm:space-y-2">

                                    <label className="text-[9px] sm:text-[10px] font-black text-gray-400 uppercase tracking-wider sm:tracking-widest px-1">Subdomain Slug</label>

                                    <div className="flex items-center relative">

                                        <input

                                            type="text"

                                            required

                                            value={newTenant.slug}

                                            onChange={(e) => setNewTenant({ ...newTenant, slug: e.target.value.toLowerCase().replace(/[^a-z0-9]/g, '') })}

                                            placeholder="oxford"

                                            className="w-full bg-slate-50 border-transparent p-3 sm:p-5 rounded-xl sm:rounded-2xl font-bold focus:ring-2 focus:ring-blue-500/20 outline-none transition-all placeholder:text-gray-300 lowercase px-3 sm:px-5 text-xs sm:text-base"

                                        />

                                        <Globe className="absolute right-3.5 sm:right-5 w-4 h-4 text-gray-300" />

                                    </div>

                                </div>

                            </div>



                            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 sm:gap-4">

                                <div className="space-y-1.5 sm:space-y-2">

                                    <label className="text-[9px] sm:text-[10px] font-black text-gray-400 uppercase tracking-wider sm:tracking-widest px-1">Global Admin Contact</label>

                                    <input

                                        type="email"

                                        required

                                        value={newTenant.adminEmail}

                                        onChange={(e) => setNewTenant({ ...newTenant, adminEmail: e.target.value })}

                                        placeholder="admin@oxford.edu"

                                        className="w-full bg-slate-50 border-transparent p-3 sm:p-5 rounded-xl sm:rounded-2xl font-bold focus:ring-2 focus:ring-blue-500/20 outline-none transition-all placeholder:text-gray-300 text-xs sm:text-base"

                                    />

                                </div>

                                <div className="space-y-1.5 sm:space-y-2">

                                    <label className="text-[9px] sm:text-[10px] font-black text-gray-400 uppercase tracking-wider sm:tracking-widest px-1">Subscription Plan</label>

                                    <select

                                        value={newTenant.subscriptionStatus}

                                        onChange={(e) => setNewTenant({ ...newTenant, subscriptionStatus: e.target.value as any })}

                                        className="w-full bg-slate-50 border-transparent p-3 sm:p-5 rounded-xl sm:rounded-2xl font-bold focus:ring-2 focus:ring-blue-500/20 outline-none transition-all text-gray-700 text-xs sm:text-base"

                                    >

                                        <option value="trial">14-Day Free Trial</option>

                                        <option value="active">Active (Paid)</option>

                                    </select>

                                </div>

                            </div>



                            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 sm:gap-4">

                                <div className="space-y-1.5 sm:space-y-2">

                                    <label className="text-[9px] sm:text-[10px] font-black text-gray-400 uppercase tracking-wider sm:tracking-widest px-1">Contact Name</label>

                                    <input

                                        type="text"

                                        required

                                        value={newTenant.contactName}

                                        onChange={(e) => setNewTenant({ ...newTenant, contactName: e.target.value })}

                                        placeholder="e.g. John Doe"

                                        className="w-full bg-slate-50 border-transparent p-3 sm:p-5 rounded-xl sm:rounded-2xl font-bold focus:ring-2 focus:ring-blue-500/20 outline-none transition-all placeholder:text-gray-300 text-xs sm:text-base"

                                    />

                                </div>

                                <div className="space-y-1.5 sm:space-y-2">

                                    <label className="text-[9px] sm:text-[10px] font-black text-gray-400 uppercase tracking-wider sm:tracking-widest px-1">Contact Phone</label>

                                    <input

                                        type="tel"

                                        required

                                        value={newTenant.contactPhone}

                                        onChange={(e) => setNewTenant({ ...newTenant, contactPhone: e.target.value })}

                                        placeholder="+91 9876543210"

                                        className="w-full bg-slate-50 border-transparent p-3 sm:p-5 rounded-xl sm:rounded-2xl font-bold focus:ring-2 focus:ring-blue-500/20 outline-none transition-all placeholder:text-gray-300 text-xs sm:text-base"

                                    />

                                </div>

                            </div>



                            <div className="grid grid-cols-2 gap-3 sm:gap-4 pt-2 sm:pt-4">

                                <button

                                    type="button"

                                    onClick={() => setShowAddModal(false)}

                                    className="p-3 sm:p-5 rounded-xl sm:rounded-2xl bg-slate-50 text-slate-500 font-black uppercase text-[10px] sm:text-xs tracking-wider sm:tracking-widest hover:bg-slate-100"

                                >

                                    Cancel

                                </button>

                                <button

                                    disabled={isCreating}

                                    className="p-3 sm:p-5 rounded-xl sm:rounded-2xl bg-blue-600 text-white font-black uppercase text-[10px] sm:text-xs tracking-wider sm:tracking-widest shadow-xl shadow-blue-500/30 active:scale-95 transition-all flex items-center justify-center gap-1.5 sm:gap-2"

                                >

                                    {isCreating ? "Deploying..." : (

                                        <>Deploy Node <ArrowRight className="w-3.5 h-3.5 sm:w-4 sm:h-4" /></>

                                    )}

                                </button>

                            </div>

                        </form>

                    </div>

                </div>

            )}



            {/* Config Modal */}

            {editingTenant && (

                <div className="fixed inset-0 bg-gray-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-3 sm:p-6 animate-in fade-in duration-300">

                    <div className="bg-white w-full max-w-lg rounded-2xl sm:rounded-[32px] shadow-2xl overflow-hidden animate-in zoom-in duration-500 border border-white max-h-[92vh] sm:max-h-[90vh] flex flex-col">

                        <div className="bg-slate-800 px-4 sm:px-6 py-3 sm:py-4 text-white flex justify-between items-center shrink-0">

                            <div>

                                <h3 className="text-base sm:text-xl font-black uppercase tracking-tight sm:tracking-tighter">Campus Profile & Configuration</h3>

                                <p className="text-slate-400 text-[8px] sm:text-[9px] font-black uppercase tracking-wider sm:tracking-widest mt-0.5">{editingTenant?.name}</p>

                            </div>

                            <X className="w-4 h-4 sm:w-5 sm:h-5 text-slate-400 hover:text-white cursor-pointer transition-colors" onClick={() => setEditingTenant(null)} />

                        </div>



                        <form onSubmit={handleUpdateTenant} className="p-3.5 sm:p-6 space-y-3 sm:space-y-4 animate-in fade-in duration-300 overflow-y-auto flex-1 [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-thumb]:bg-slate-200 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-track]:bg-transparent">

                            {/* Campus Profile & Logo Section */}

                            <div className="space-y-3 p-0 bg-transparent border-0 rounded-none sm:p-3.5 sm:bg-slate-50 sm:rounded-2xl sm:border sm:border-slate-200/50">

                                <div className="space-y-1">

                                    <label className="text-[9.5px] sm:text-[10px] font-bold text-slate-500 px-0.5 block">Campus / college name</label>

                                    <input

                                        type="text"

                                        value={editingTenant?.name || ""}

                                        onChange={(e) => editingTenant && setEditingTenant({ ...editingTenant, name: e.target.value })}

                                        placeholder="e.g. Oriental Group of Institutes (OGI)"

                                        className="w-full bg-white border border-slate-200 p-2.5 rounded-lg font-bold focus:ring-2 focus:ring-blue-500/20 outline-none text-slate-700 text-xs placeholder:text-gray-300"

                                    />

                                </div>



                                <div className="space-y-1.5 pt-1">

                                    <div className="flex items-center justify-between px-0.5">

                                        <label className="text-[9.5px] sm:text-[10px] font-bold text-slate-500">Campus logo</label>

                                        {(editingTenant?.logoUrl || editingTenant?.logo) && (

                                            <button

                                                type="button"

                                                onClick={() => editingTenant && setEditingTenant({ ...editingTenant, logoUrl: null, logo: null })}

                                                className="text-[9px] sm:text-[9.5px] font-bold text-rose-500 hover:text-rose-700 cursor-pointer"

                                            >

                                                Remove logo

                                            </button>

                                        )}

                                    </div>

                                    <div className="flex items-center gap-3 p-0 bg-transparent border-0 rounded-none sm:bg-white sm:border sm:border-slate-200 sm:p-2.5 sm:rounded-xl">

                                        <div className="w-14 h-14 rounded-lg bg-slate-100 border border-slate-200 flex items-center justify-center overflow-hidden shrink-0 shadow-inner">

                                            {editingTenant?.logoUrl || editingTenant?.logo ? (

                                                <img

                                                    src={editingTenant.logoUrl || editingTenant.logo || ""}

                                                    alt="Campus Logo"

                                                    className="w-full h-full object-contain"

                                                />

                                            ) : (

                                                <Building2 className="w-6 h-6 text-slate-300" />

                                            )}

                                        </div>

                                        <div className="flex-1 space-y-1">

                                            <label className="cursor-pointer inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-[9.5px] sm:text-[10px] font-bold transition-colors shadow-xs">

                                                <span>Upload campus logo</span>

                                                <input

                                                    type="file"

                                                    className="hidden"

                                                    accept="image/*"

                                                    onChange={(e) => {

                                                        const file = e.target.files?.[0];

                                                        if (file) {

                                                            const reader = new FileReader();

                                                            reader.onloadend = () => {

                                                                if (editingTenant) {

                                                                    setEditingTenant({

                                                                        ...editingTenant,

                                                                        logoUrl: reader.result as string,

                                                                        logo: reader.result as string

                                                                    });

                                                                }

                                                            };

                                                            reader.readAsDataURL(file);

                                                        }

                                                    }}

                                                />

                                            </label>

                                            <p className="text-[8px] text-slate-400 font-medium leading-tight">

                                                Visible on suspended portal, login screen, and campus dashboards.

                                            </p>

                                        </div>

                                    </div>

                                </div>

                            </div>

                            {editingTenant.renewalStatus === 'pending' && (

                                <div className="bg-amber-50 border border-amber-200 p-4 rounded-2xl space-y-2.5 shadow-sm animate-pulse shrink-0">

                                    <div className="flex items-center gap-2 text-amber-800">

                                        <AlertCircle className="w-4 h-4 shrink-0" />

                                        <span className="text-[10px] font-black uppercase tracking-wider">Pending Subscription Renewal</span>

                                    </div>

                                    <div className="grid grid-cols-2 gap-2 text-[11px] text-amber-950">

                                        <div className="flex justify-between items-center bg-white/60 px-2.5 py-1.5 rounded-xl border border-amber-100/50">

                                            <span className="text-[8px] font-black text-amber-700 uppercase tracking-widest">UTR:</span>

                                            <span className="font-mono font-black select-all bg-amber-100 px-1.5 py-0.5 rounded">{editingTenant.renewalUtr}</span>

                                        </div>

                                        <div className="flex justify-between items-center bg-white/60 px-2.5 py-1.5 rounded-xl border border-amber-100/50">

                                            <span className="text-[8px] font-black text-amber-700 uppercase tracking-widest">At:</span>

                                            <span className="font-extrabold text-amber-900">

                                                {editingTenant.renewalSubmittedAt ? formatDateTimeDDMMYYYY(editingTenant.renewalSubmittedAt) : "N/A"}

                                            </span>

                                        </div>

                                    </div>

                                    <p className="text-[9px] text-amber-700 leading-relaxed font-semibold bg-white/60 p-2.5 rounded-xl border border-amber-100/50">

                                        💡 To approve, update entitlement/expiration below, and save.

                                    </p>

                                </div>

                            )}



                            <div className="space-y-3 p-0 bg-transparent border-0 rounded-none sm:p-3.5 sm:bg-slate-50 sm:rounded-2xl sm:border sm:border-slate-200/50">

                                <div className="grid grid-cols-3 gap-2 sm:gap-3">

                                    <div className="space-y-1">

                                        <label className="text-[10px] font-bold text-slate-500 px-0.5 block">Subscription</label>

                                        <select

                                            value={editingTenant?.subscriptionStatus || 'trial'}

                                            onChange={(e) => editingTenant && setEditingTenant({ ...editingTenant, subscriptionStatus: e.target.value as any })}

                                            className="w-full bg-white border border-slate-200 p-2.5 rounded-lg font-bold focus:ring-2 focus:ring-blue-500/20 outline-none text-slate-700 text-xs"

                                        >

                                            <option value="active">Active (Premium)</option>

                                            <option value="trial">Trial (Restricted)</option>

                                            <option value="expired">Expired (Locked)</option>

                                        </select>

                                    </div>



                                    <div className="space-y-1">

                                        <label className="text-[10px] font-bold text-slate-500 px-0.5 block">Start date</label>

                                        <div className="relative">

                                            <input

                                                type="date"

                                                value={(() => {

                                                    if (!editingTenant?.createdAt) return "";

                                                    try {

                                                        const d = new Date(editingTenant.createdAt);

                                                        if (isNaN(d.getTime())) return "";

                                                        return d.toISOString().split('T')[0];

                                                    } catch {

                                                        return "";

                                                    }

                                                })()}

                                                onChange={(e) => {

                                                    if (editingTenant) {

                                                        const val = e.target.value;

                                                        setEditingTenant({

                                                            ...editingTenant,

                                                            createdAt: val ? new Date(val).toISOString() : editingTenant.createdAt

                                                        });

                                                    }

                                                }}

                                                className="w-full bg-white border border-slate-200 p-2.5 rounded-lg font-bold focus:ring-2 focus:ring-blue-500/20 outline-none text-slate-700 text-xs cursor-pointer"

                                            />

                                        </div>

                                    </div>



                                    <div className="space-y-1">

                                        <div className="flex items-center justify-between gap-1 px-0.5">

                                            <label className="text-[10px] font-bold text-slate-500">End date</label>

                                            {editingTenant?.subscriptionEndDate && (

                                                <button

                                                    type="button"

                                                    onClick={() => editingTenant && setEditingTenant({ ...editingTenant, subscriptionEndDate: undefined })}

                                                    className="text-[9px] font-bold text-rose-500 hover:underline cursor-pointer shrink-0"

                                                >

                                                    Clear

                                                </button>

                                            )}

                                        </div>

                                        <div className="relative">

                                            <input

                                                type="date"

                                                value={(() => {

                                                    if (!editingTenant?.subscriptionEndDate) return "";

                                                    try {

                                                        const d = new Date(editingTenant.subscriptionEndDate);

                                                        if (isNaN(d.getTime())) return "";

                                                        return d.toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });

                                                    } catch {

                                                        return "";

                                                    }

                                                })()}

                                                onChange={(e) => {

                                                    if (editingTenant) {

                                                        const val = e.target.value;

                                                        setEditingTenant({

                                                            ...editingTenant,

                                                            subscriptionEndDate: val ? `${val}T00:00:00.000Z` : undefined

                                                        });

                                                    }

                                                }}

                                                className="w-full bg-white border border-slate-200 p-2.5 rounded-lg font-bold focus:ring-2 focus:ring-blue-500/20 outline-none text-slate-700 text-xs cursor-pointer"

                                            />

                                        </div>

                                    </div>

                                </div>

                            </div>



                            {/* Campus-Wise Payment Configuration (Global Default or Negotiated Rate Override) */}

                            {(() => {

                                const cp = editingTenant.customPricing || {

                                    enabled: false,

                                    pricePerStudentPerMonth: paymentSettings?.pricePerStudentPerMonth ?? 25,

                                    discount1Month: paymentSettings?.discount1Month ?? 10,

                                    discount3Month: paymentSettings?.discount3Month ?? 20,

                                    discount6Month: paymentSettings?.discount6Month ?? 30,

                                    discount12Month: paymentSettings?.discount12Month ?? 40,

                                };

                                const isCustom = Boolean(cp.enabled);

                                const globalRate = Number(paymentSettings?.pricePerStudentPerMonth ?? 25);

                                const gD1 = Number(paymentSettings?.discount1Month ?? 10);

                                const gD3 = Number(paymentSettings?.discount3Month ?? 20);

                                const gD6 = Number(paymentSettings?.discount6Month ?? 30);

                                const gD12 = Number(paymentSettings?.discount12Month ?? 40);

                                const activeRate = isCustom ? Number(cp.pricePerStudentPerMonth ?? globalRate) : globalRate;

                                const activeD1 = isCustom ? Number(cp.discount1Month ?? gD1) : gD1;

                                const activeD12 = isCustom ? Number(cp.discount12Month ?? gD12) : gD12;

                                const sampleCount = Math.max(1, Number(editingTenant.studentCount) || Number(editingTenant.totalHostelars) || 500);

                                const sample1Mo = Math.max(1, Math.round(sampleCount * activeRate * (1 - activeD1 / 100)));

                                const sample1Yr = Math.max(1, Math.round(sampleCount * activeRate * 12 * (1 - activeD12 / 100)));



                                return (

                                    <div className={`space-y-3 p-0 bg-transparent border-0 rounded-none sm:p-3.5 sm:rounded-2xl sm:border transition-all ${isCustom ? 'sm:bg-indigo-50/40 sm:border-indigo-200' : 'sm:bg-slate-50 sm:border-slate-200/50'}`}>

                                        <div className="flex items-center justify-between gap-2">

                                            <div className="min-w-0">

                                                <label className="text-[10.5px] font-bold text-slate-700 flex items-center gap-1.5">

                                                    <span>💳</span>

                                                    <span>Payment config (campus rate)</span>

                                                </label>

                                                <p className="text-[9px] font-semibold text-slate-400 mt-0.5">

                                                    {isCustom

                                                        ? "Custom negotiated rate active for this campus only"

                                                        : `Inheriting global default (₹${globalRate}/student/mo)`}

                                                </p>

                                            </div>

                                            <label className="inline-flex items-center gap-1.5 cursor-pointer shrink-0">

                                                <span className="text-[10px] font-bold text-slate-500">

                                                    {isCustom ? "Custom" : "Global"}

                                                </span>

                                                <input

                                                    type="checkbox"

                                                    checked={isCustom}

                                                    onChange={(e) => {

                                                        const enabled = e.target.checked;

                                                        setEditingTenant({

                                                            ...editingTenant,

                                                            customPricing: {

                                                                enabled,

                                                                pricePerStudentPerMonth: cp.pricePerStudentPerMonth ?? globalRate,

                                                                discount1Month: cp.discount1Month ?? gD1,

                                                                discount3Month: cp.discount3Month ?? gD3,

                                                                discount6Month: cp.discount6Month ?? gD6,

                                                                discount12Month: cp.discount12Month ?? gD12,

                                                            },

                                                        });

                                                    }}

                                                    className="w-3.5 h-3.5 rounded text-indigo-600 focus:ring-indigo-500"

                                                />

                                            </label>

                                        </div>



                                        {isCustom ? (

                                            <div className="space-y-3 border-t border-indigo-200/60 pt-3 animate-in fade-in">

                                                <div className="space-y-1">

                                                    <label className="text-[10px] font-bold text-slate-500">

                                                        Subscription price per student per month (INR)

                                                    </label>

                                                    <div className="relative">

                                                        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-black text-slate-400">₹</span>

                                                        <input

                                                            type="number"

                                                            min={1}

                                                            value={cp.pricePerStudentPerMonth ?? globalRate}

                                                            onChange={(e) =>

                                                                setEditingTenant({

                                                                    ...editingTenant,

                                                                    customPricing: {

                                                                        ...cp,

                                                                        enabled: true,

                                                                        pricePerStudentPerMonth: e.target.value === "" ? null : Number(e.target.value),

                                                                    },

                                                                })

                                                            }

                                                            className="w-full bg-white border border-slate-200 pl-7 pr-3 py-2 rounded-lg font-black text-xs text-slate-800 focus:ring-2 focus:ring-indigo-500/20 outline-none"

                                                        />

                                                    </div>

                                                </div>



                                                <div className="grid grid-cols-4 gap-2">

                                                    {[

                                                        { key: "discount1Month", label: "1 mo %", fallback: gD1 },

                                                        { key: "discount3Month", label: "3 mo %", fallback: gD3 },

                                                        { key: "discount6Month", label: "6 mo %", fallback: gD6 },

                                                        { key: "discount12Month", label: "1 yr %", fallback: gD12 },

                                                    ].map((item) => (

                                                        <div key={item.key} className="space-y-1">

                                                            <label className="text-[9.5px] font-bold text-slate-500 block">

                                                                {item.label}

                                                            </label>

                                                            <input

                                                                type="number"

                                                                min={0}

                                                                max={100}

                                                                value={(cp as any)[item.key] ?? item.fallback}

                                                                onChange={(e) =>

                                                                    setEditingTenant({

                                                                        ...editingTenant,

                                                                        customPricing: {

                                                                            ...cp,

                                                                            enabled: true,

                                                                            [item.key]: e.target.value === "" ? null : Number(e.target.value),

                                                                        },

                                                                    })

                                                                }

                                                                className="w-full bg-white border border-slate-200 px-2 py-1.5 rounded-lg font-black text-xs text-slate-800 focus:ring-2 focus:ring-indigo-500/20 outline-none text-center"

                                                            />

                                                        </div>

                                                    ))}

                                                </div>



                                                <div className="bg-slate-900 text-white px-3 py-2 rounded-xl flex items-center justify-between text-[9px] font-bold">

                                                    <span className="text-slate-300">

                                                        Campus Calc ({sampleCount} Students @ ₹{activeRate}/mo):

                                                    </span>

                                                    <span className="text-emerald-400 font-black">

                                                        1 Mo: ₹{sample1Mo.toLocaleString("en-IN")} | 1 Yr: ₹{sample1Yr.toLocaleString("en-IN")}

                                                    </span>

                                                </div>

                                            </div>

                                        ) : (

                                            <div className="text-[9px] font-bold text-slate-500 bg-white/80 px-2.5 py-2 rounded-xl border border-slate-200/70 flex items-center justify-between gap-2 flex-wrap">

                                                <span>Global Discounts: 1M {gD1}% • 3M {gD3}% • 6M {gD6}% • 1Y {gD12}%</span>

                                                <span className="text-indigo-600 font-black">1 Yr ({sampleCount} stu): ₹{sample1Yr.toLocaleString("en-IN")}</span>

                                            </div>

                                        )}

                                    </div>

                                );

                            })()}



                            {editingTenant.subscriptionStatus === 'active' && (

                                <div className="space-y-3 p-0 bg-transparent border-0 rounded-none sm:p-3.5 sm:bg-slate-50 sm:rounded-2xl sm:border sm:border-slate-200/50">

                                    <div className="flex items-center justify-between">

                                        <label className="text-[10.5px] font-bold text-slate-600">Record billing entry</label>

                                        <input 

                                            type="checkbox"

                                            checked={recordBillingEntry}

                                            onChange={(e) => setRecordBillingEntry(e.target.checked)}

                                            className="w-3.5 h-3.5 rounded text-blue-600 focus:ring-blue-500"

                                        />

                                    </div>

                                    {recordBillingEntry && (

                                        <div className="space-y-3 border-t border-slate-200/50 pt-3 animate-in fade-in">

                                            <div className="space-y-1">

                                                <label className="text-[9px] font-black text-gray-400 uppercase tracking-widest">Billing Type</label>

                                                <select

                                                    value={modalBillingType}

                                                    onChange={(e) => {

                                                        const val = e.target.value as any;

                                                        setModalBillingType(val);

                                                        if (val !== 'Verified Payment') {

                                                            setModalAmount("0");

                                                            setModalUtr("");

                                                        } else {

                                                            const count = editingTenant.studentCount || 0;

                                                            const price = (editingTenant.customPricing?.enabled && editingTenant.customPricing?.pricePerStudentPerMonth)

                                                                ? editingTenant.customPricing.pricePerStudentPerMonth

                                                                : (paymentSettings.pricePerStudentPerMonth || 30);

                                                            setModalAmount(String(count * price * 12));

                                                            setModalUtr(editingTenant.renewalUtr || "");

                                                        }

                                                    }}

                                                    className="w-full bg-white border border-slate-200 p-2.5 rounded-lg font-bold focus:ring-2 focus:ring-blue-500/20 outline-none text-slate-700 text-xs"

                                                >

                                                    <option value="Verified Payment">Verified Payment</option>

                                                    <option value="Complimentary">Complimentary</option>

                                                    <option value="Deferred Billing (On Credit)">Deferred/On Credit</option>

                                                </select>

                                            </div>



                                            {modalBillingType === 'Verified Payment' && (

                                                <div className="grid grid-cols-2 gap-3 animate-in slide-in-from-top-1">

                                                    <div className="space-y-1">

                                                        <label className="text-[9px] font-black text-gray-400 uppercase tracking-widest">Amount Paid (₹)</label>

                                                        <input

                                                            type="number"

                                                            value={modalAmount}

                                                            onChange={(e) => setModalAmount(e.target.value)}

                                                            className="w-full bg-white border border-slate-200 p-2.5 rounded-lg font-bold focus:ring-2 focus:ring-blue-500/20 outline-none text-slate-700 text-xs"

                                                            placeholder="Amount in ₹"

                                                        />

                                                    </div>

                                                    <div className="space-y-1">

                                                        <label className="text-[9px] font-black text-gray-400 uppercase tracking-widest">UTR / Tx Number</label>

                                                        <input

                                                            type="text"

                                                            value={modalUtr}

                                                            onChange={(e) => setModalUtr(e.target.value)}

                                                            className="w-full bg-white border border-slate-200 p-2.5 rounded-lg font-mono font-bold focus:ring-2 focus:ring-blue-500/20 outline-none text-slate-700 text-xs"

                                                            placeholder="UTR Log"

                                                        />

                                                    </div>

                                                </div>

                                            )}



                                            <div className="grid grid-cols-2 gap-3">

                                                <div className="space-y-1">

                                                    <label className="text-[9px] font-black text-gray-400 uppercase tracking-widest">Billing Period</label>

                                                    <select

                                                        value={modalBillingPeriod}

                                                        onChange={(e) => setModalBillingPeriod(e.target.value)}

                                                        className="w-full bg-white border border-slate-200 p-2.5 rounded-lg font-bold focus:ring-2 focus:ring-blue-500/20 outline-none text-slate-700 text-xs"

                                                    >

                                                        <option value="1 Month">1 Month</option>

                                                        <option value="3 Months">3 Months</option>

                                                        <option value="6 Months">6 Months</option>

                                                        <option value="1 Year">1 Year</option>

                                                    </select>

                                                </div>

                                                <div className="space-y-1">

                                                    <label className="text-[9px] font-black text-gray-400 uppercase tracking-widest">Date</label>

                                                    <input

                                                        type="date"

                                                        defaultValue={new Date().toISOString().split('T')[0]}

                                                        className="w-full bg-white border border-slate-200 p-2.5 rounded-lg font-bold focus:ring-2 focus:ring-blue-500/20 outline-none text-slate-700 text-xs"

                                                    />

                                                </div>

                                            </div>



                                            <div className="space-y-1">

                                                <label className="text-[9px] font-black text-gray-400 uppercase tracking-widest">Remarks</label>

                                                <input

                                                    type="text"

                                                    value={modalRemarks}

                                                    onChange={(e) => setModalRemarks(e.target.value)}

                                                    className="w-full bg-white border border-slate-200 p-2.5 rounded-lg font-bold focus:ring-2 focus:ring-blue-500/20 outline-none text-slate-700 text-xs"

                                                    placeholder="Remarks / Notes"

                                                />

                                            </div>

                                        </div>

                                    )}

                                </div>

                            )}



                            <div className="grid grid-cols-2 gap-3">

                                <div className="space-y-1">

                                    <label className="text-[10px] font-bold text-gray-500 px-0.5 block">Contact name</label>

                                    <input

                                        type="text"

                                        value={editingTenant?.contactName || ""}

                                        onChange={(e) => editingTenant && setEditingTenant({ ...editingTenant, contactName: e.target.value })}

                                        placeholder="Name"

                                        className="w-full bg-white border border-slate-200 p-2.5 rounded-lg font-bold focus:ring-2 focus:ring-blue-500/20 outline-none text-slate-700 text-xs placeholder:text-gray-300"

                                    />

                                </div>

                                <div className="space-y-1">

                                    <label className="text-[10px] font-bold text-gray-500 px-0.5 block">Contact phone</label>

                                    <input

                                        type="tel"

                                        value={editingTenant?.contactPhone || ""}

                                        onChange={(e) => editingTenant && setEditingTenant({ ...editingTenant, contactPhone: e.target.value })}

                                        placeholder="Phone"

                                        className="w-full bg-white border border-slate-200 p-2.5 rounded-lg font-bold focus:ring-2 focus:ring-blue-500/20 outline-none text-slate-700 text-xs placeholder:text-gray-300"

                                    />

                                </div>

                            </div>



                            <div className="space-y-2 sm:space-y-2.5 pt-3 border-t border-gray-100">

                                <label className="text-[9.5px] sm:text-[10px] font-bold text-gray-500 px-0.5 block">Feature flags (premium modules)</label>

                                <div className="grid grid-cols-3 gap-1.5 sm:gap-2">

                                    <label className={`flex items-center justify-between gap-1 px-2 py-2 sm:px-3 sm:py-2.5 rounded-xl border-2 cursor-pointer transition-all ${editingTenant?.features?.smsEnabled !== false ? 'border-blue-500 bg-blue-50/50' : 'border-slate-100 bg-slate-50 hover:bg-slate-100'}`}>

                                        <span className="text-[9px] sm:text-[10px] font-bold text-slate-700 whitespace-nowrap">SMS alerts</span>

                                        <input type="checkbox" checked={editingTenant?.features?.smsEnabled !== false} onChange={(e) => editingTenant && setEditingTenant({...editingTenant, features: {...(editingTenant.features || {}), smsEnabled: e.target.checked}})} className="w-3.5 h-3.5 rounded text-blue-600 focus:ring-blue-500 shrink-0" />

                                    </label>

                                    <label className={`flex items-center justify-between gap-1 px-2 py-2 sm:px-3 sm:py-2.5 rounded-xl border-2 cursor-pointer transition-all ${editingTenant?.features?.biometricEnabled !== false ? 'border-indigo-500 bg-indigo-50/50' : 'border-slate-100 bg-slate-50 hover:bg-slate-100'}`}>

                                        <span className="text-[9px] sm:text-[10px] font-bold text-slate-700 whitespace-nowrap">Biometrics</span>

                                        <input type="checkbox" checked={editingTenant?.features?.biometricEnabled !== false} onChange={(e) => editingTenant && setEditingTenant({...editingTenant, features: {...(editingTenant.features || {}), biometricEnabled: e.target.checked}})} className="w-3.5 h-3.5 rounded text-indigo-600 focus:ring-indigo-500 shrink-0" />

                                    </label>

                                    <label className={`flex items-center justify-between gap-1 px-2 py-2 sm:px-3 sm:py-2.5 rounded-xl border-2 cursor-pointer transition-all ${editingTenant?.features?.advancedAnalytics === true ? 'border-emerald-500 bg-emerald-50/50' : 'border-slate-100 bg-slate-50 hover:bg-slate-100'}`}>

                                        <span className="text-[9px] sm:text-[10px] font-bold text-slate-700 whitespace-nowrap">Analytics+</span>

                                        <input type="checkbox" checked={editingTenant?.features?.advancedAnalytics === true} onChange={(e) => editingTenant && setEditingTenant({...editingTenant, features: {...(editingTenant.features || {}), advancedAnalytics: e.target.checked}})} className="w-3.5 h-3.5 rounded text-emerald-600 focus:ring-emerald-500 shrink-0" />

                                    </label>

                                </div>

                            </div>



                            <div className="grid grid-cols-2 gap-3">

                                <div className="space-y-1.5">

                                    <label className="text-[9.5px] sm:text-[10px] font-bold text-gray-500 px-0.5 block">Total hostelars</label>

                                    <input

                                        type="number"

                                        min="0"

                                        value={editingTenant?.totalHostelars || ""}

                                        onChange={(e) => editingTenant && setEditingTenant({ ...editingTenant, totalHostelars: Number(e.target.value) || 0 })}

                                        placeholder="e.g. 500"

                                        className="w-full bg-white border border-slate-200 p-2.5 rounded-lg font-bold focus:ring-2 focus:ring-blue-500/20 outline-none text-slate-700 text-xs placeholder:text-gray-300"

                                    />

                                </div>



                                <div className="space-y-1.5">

                                    <label className="text-[9.5px] sm:text-[10px] font-bold text-gray-500 px-0.5 flex items-center justify-between">

                                        <span>Storage quota (MB)</span>

                                    </label>

                                    <input

                                        type="number"

                                        min="10"

                                        value={editingTenant?.storageQuotaMb || 100}

                                        onChange={(e) => editingTenant && setEditingTenant({ ...editingTenant, storageQuotaMb: Number(e.target.value) || 100 })}

                                        placeholder="100"

                                        className="w-full bg-white border border-slate-200 p-2.5 rounded-lg font-bold focus:ring-2 focus:ring-blue-500/20 outline-none text-slate-700 text-xs placeholder:text-gray-300"

                                    />

                                </div>

                            </div>



                            <div className="flex gap-3 pt-3 border-t border-slate-100 shrink-0">

                                <button

                                    type="button"

                                    onClick={() => setEditingTenant(null)}

                                    className="flex-1 py-2.5 sm:py-3 rounded-xl bg-slate-50 text-slate-500 font-bold text-[11px] sm:text-xs hover:bg-slate-100 transition-colors cursor-pointer"

                                >

                                    Abort

                                </button>

                                <button

                                    type="submit"

                                    disabled={isSavingTenant}

                                    className="flex-1 py-2.5 sm:py-3 rounded-xl bg-blue-600 text-white font-bold text-[11px] sm:text-xs shadow-lg shadow-blue-500/20 active:scale-[0.98] hover:bg-blue-700 disabled:opacity-60 transition-all cursor-pointer flex items-center justify-center gap-1.5"

                                >

                                    {isSavingTenant ? (

                                        <>

                                            <Loader2 className="w-3.5 h-3.5 animate-spin" />

                                            Saving...

                                        </>

                                    ) : (

                                        "Commit sync"

                                    )}

                                </button>

                            </div>

                        </form>

                    </div>

                </div>

            )}



            {/* Registration Success (Boss Style) */}

            {registrationSuccessData && (

                <div className="fixed inset-0 bg-[#050510]/98 backdrop-blur-2xl z-[100] flex items-center justify-center p-6 animate-in fade-in duration-700">

                    <div className="bg-white w-full max-w-2xl rounded-[56px] shadow-2xl overflow-hidden border border-white/20 animate-in zoom-in slide-in-from-bottom-24 duration-700">

                        <div className="bg-emerald-500 p-14 text-white relative">

                            <div className="absolute top-0 right-0 p-16 opacity-10">

                                <Zap className="w-48 h-48 rotate-12" />

                            </div>

                            <h3 className="text-5xl font-black uppercase tracking-tighter mb-4 leading-none">Node is Online.</h3>

                            <p className="text-emerald-100/60 text-xs font-black uppercase tracking-[0.4em]">{registrationSuccessData.name} Established</p>

                        </div>



                        <div className="p-14 space-y-12">

                            <div className="flex items-center gap-6 p-8 rounded-[40px] bg-slate-50 border border-slate-100">

                                <div className="w-16 h-16 bg-white rounded-3xl shadow-xl shadow-slate-200 border border-slate-100 flex items-center justify-center">

                                    <Globe className="w-8 h-8 text-blue-500" />

                                </div>

                                <div className="flex-1">

                                    <div className="flex items-center gap-2 mb-1">

                                        <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Live Endpoint</p>

                                        {registrationSuccessData.campusCode && (

                                            <span className="px-2 py-0.5 rounded bg-slate-900 text-white font-mono font-black text-[10px] tracking-wider">

                                                {registrationSuccessData.campusCode}

                                            </span>

                                        )}

                                    </div>

                                    <p className="text-2xl font-black text-slate-900 tracking-tight lowercase">

                                        {window.location.hostname.includes("hosteleaze.com") 

                                            ? `www.hosteleaze.com?tenant=${registrationSuccessData.slug}` 

                                            : `${window.location.host}?tenant=${registrationSuccessData.slug}`}

                                    </p>

                                </div>

                                <button 

                                    onClick={() => {

                                        const hostname = window.location.hostname;

                                        let url = "";

                                        if (hostname.includes("hosteleaze.com")) {

                                            url = `https://www.hosteleaze.com?tenant=${registrationSuccessData.slug}`;

                                        } else {

                                            url = `${window.location.protocol}//${window.location.host}/?tenant=${registrationSuccessData.slug}`;

                                        }

                                        window.open(url, '_blank');

                                    }} 

                                    className="p-4 bg-white rounded-2xl shadow-sm border border-slate-200 hover:bg-slate-900 hover:text-white transition-all"

                                >

                                    <ArrowUpRight className="w-6 h-6" />

                                </button>

                            </div>



                            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">

                                <div className="p-8 rounded-[40px] bg-blue-50/50 border border-blue-100/50">

                                    <p className="text-[10px] font-black text-blue-500 uppercase tracking-widest mb-4">Master Proxy Creds</p>

                                    <div className="space-y-4">

                                        <div>

                                            <p className="text-[10px] text-blue-900/40 font-black uppercase mb-1">Login</p>

                                            <p className="text-sm font-black text-blue-900">{registrationSuccessData.adminEmail}</p>

                                        </div>

                                        <div>

                                            <p className="text-[10px] text-blue-900/40 font-black uppercase mb-1">Key</p>

                                            <code className="bg-blue-600 text-white px-3 py-1.5 rounded-xl font-black text-xs">{registrationSuccessData.defaultAdminPass}</code>

                                        </div>

                                    </div>

                                </div>



                                <div className="p-8 rounded-[40px] bg-slate-900 border border-slate-800 shadow-2xl shadow-blue-900/20">

                                    <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-6">Boss Integration</p>

                                    <button 

                                        onClick={() => handleImpersonateAdmin(registrationSuccessData.slug)} 

                                        className="w-full py-5 bg-blue-600 rounded-3xl font-black uppercase tracking-widest text-[10px] transition-all hover:bg-blue-500 active:scale-95 flex items-center justify-center gap-2"

                                    >

                                        <Zap className="w-3.5 h-3.5 fill-current" />

                                        Launch Instant Proxy

                                    </button>

                                </div>

                            </div>



                            <button

                                onClick={() => setRegistrationSuccessData(null)}

                                className="w-full py-6 bg-slate-900 text-white rounded-[32px] font-black uppercase tracking-[0.3em] text-[11px] shadow-2xl transition-all hover:bg-black active:scale-[0.98]"

                            >

                                Confirm & Terminate Sync

                            </button>

                        </div>

                    </div>

                </div>

            )}

            {/* Deletion Confirmation Modal */}

            {deletingTenant && (

                <div className="fixed inset-0 bg-red-900/20 backdrop-blur-xl z-[100] flex items-center justify-center p-3 sm:p-6 animate-in fade-in duration-300">

                    <div className="bg-white w-full max-w-lg rounded-2xl sm:rounded-[48px] shadow-2xl overflow-hidden border border-red-100 animate-in zoom-in duration-500">

                        <div className="bg-red-600 p-4 sm:p-10 text-white relative">

                            <div className="absolute top-0 right-0 p-8 sm:p-12 opacity-10">

                                <Trash2 className="w-16 h-16 sm:w-24 sm:h-24" />

                            </div>

                            <h3 className="text-xl sm:text-3xl font-black uppercase tracking-tight sm:tracking-tighter">Critical Purge</h3>

                            <p className="text-red-100/60 text-[8px] sm:text-[10px] font-black uppercase tracking-wider sm:tracking-widest mt-0.5 italic">Permanent Database Destruction</p>

                        </div>



                        <div className="p-4 sm:p-10 space-y-4 sm:space-y-8">

                            <div className="bg-red-50 border border-red-100 p-3.5 sm:p-6 rounded-xl sm:rounded-[28px] space-y-2 sm:space-y-3">

                                <div className="flex items-center gap-2 sm:gap-3 text-red-600">

                                    <AlertCircle className="w-4 h-4 sm:w-5 sm:h-5 shrink-0" />

                                    <p className="text-[10px] sm:text-xs font-black uppercase tracking-tight">Warning: Irreversible Action</p>

                                </div>

                                <p className="text-[10px] sm:text-xs text-red-800 font-medium leading-relaxed">

                                    This will permanently delete <span className="font-black underline">{deletingTenant?.name || 'this node'}</span> along with all <span className="font-black underline">{deletingTenant?.studentCount || 0} registered students</span> and every single record associated with it, including attendance history and gatepasses.

                                </p>

                            </div>



                            <div className="space-y-2 sm:space-y-4">

                                <div className="space-y-1 sm:space-y-2">

                                    <label className="text-[9px] sm:text-[10px] font-black text-slate-400 uppercase tracking-wider sm:tracking-widest px-1">

                                        Type the following to confirm (You can copy this text):

                                    </label>

                                    <div className="bg-slate-100 p-3 sm:p-4 rounded-xl sm:rounded-2xl select-all cursor-text font-black text-slate-600 text-[10px] sm:text-[11px] uppercase tracking-wider text-center border border-slate-200">

                                        DELETE {deletingTenant?.name?.toUpperCase()}

                                    </div>

                                </div>



                                <input

                                    type="text"

                                    value={deleteConfirmText}

                                    onChange={(e) => setDeleteConfirmText(e.target.value)}

                                    placeholder="Type confirmation here..."

                                    className="w-full bg-slate-50 border-slate-100 p-3.5 sm:p-5 rounded-xl sm:rounded-2xl font-black text-center focus:ring-4 focus:ring-red-500/10 focus:bg-white outline-none transition-all uppercase tracking-widest text-[10px] sm:text-xs"

                                />

                            </div>



                            <div className="flex gap-2.5 sm:gap-4">

                                <button

                                    onClick={() => {

                                        setDeletingTenant(null);

                                        setDeleteConfirmText("");

                                    }}

                                    className="flex-1 p-3 sm:p-5 rounded-xl sm:rounded-2xl bg-slate-100 text-slate-500 font-black uppercase text-[9px] sm:text-[10px] tracking-wider sm:tracking-widest hover:bg-slate-200 transition-all"

                                >

                                    Abort

                                </button>

                                <button

                                    onClick={handleDeletePurge}

                                    disabled={

                                        isDeleting || 

                                        !deletingTenant ||

                                        deleteConfirmText.trim().toUpperCase().replace(/\s+/g, ' ') !== `DELETE ${deletingTenant?.name?.toUpperCase()}`.trim().replace(/\s+/g, ' ')

                                    }

                                    className="flex-1 p-3 sm:p-5 rounded-xl sm:rounded-2xl bg-red-600 text-white font-black uppercase text-[9px] sm:text-[10px] tracking-wider sm:tracking-widest shadow-xl shadow-red-500/20 active:scale-95 disabled:opacity-30 disabled:grayscale transition-all"

                                >

                                    {isDeleting ? "Purging..." : "Confirm Purge"}

                                </button>

                            </div>

                        </div>

                    </div>

                </div>

            )}

            

            {/* Soft Delete Confirmation Modal */}

            {softDeletingTenant && (

                <div className="fixed inset-0 bg-[#7c2d12]/20 backdrop-blur-xl z-[100] flex items-center justify-center p-3 sm:p-6 animate-in fade-in duration-300">

                    <div className="bg-white w-full max-w-lg rounded-2xl sm:rounded-[48px] shadow-2xl overflow-hidden border border-amber-100 animate-in zoom-in duration-500">

                        <div className="bg-amber-500 p-4 sm:p-10 text-white relative">

                            <div className="absolute top-0 right-0 p-8 sm:p-12 opacity-10">

                                <Trash2 className="w-16 h-16 sm:w-24 sm:h-24" />

                            </div>

                            <h3 className="text-xl sm:text-3xl font-black uppercase tracking-tight sm:tracking-tighter">Deactivate Node</h3>

                            <p className="text-amber-100/60 text-[8px] sm:text-[10px] font-black uppercase tracking-wider sm:tracking-widest mt-0.5 italic">Move to Recycle Bin</p>

                        </div>



                        <div className="p-4 sm:p-10 space-y-4 sm:space-y-8">

                            <div className="bg-amber-50 border border-amber-100 p-3.5 sm:p-6 rounded-xl sm:rounded-[28px] space-y-2 sm:space-y-3">

                                <div className="flex items-center gap-2 sm:gap-3 text-amber-600">

                                    <AlertCircle className="w-4 h-4 sm:w-5 sm:h-5 shrink-0" />

                                    <p className="text-[10px] sm:text-xs font-black uppercase tracking-tight">Warning: Temporary Suspension</p>

                                </div>

                                <p className="text-[10px] sm:text-xs text-amber-850 font-medium leading-relaxed">

                                    Are you sure you want to move <span className="font-black underline">{softDeletingTenant.name}</span> to the Recycle Bin? All students and admins will lose access immediately.

                                </p>

                            </div>



                            <div className="flex gap-2.5 sm:gap-4">

                                <button

                                    onClick={() => setSoftDeletingTenant(null)}

                                    className="flex-1 p-3 sm:p-5 rounded-xl sm:rounded-2xl bg-slate-100 text-slate-500 font-black uppercase text-[9px] sm:text-[10px] tracking-wider sm:tracking-widest hover:bg-slate-200 transition-all"

                                >

                                    Cancel

                                </button>

                                <button

                                    onClick={() => {

                                        const id = softDeletingTenant._id;

                                        setSoftDeletingTenant(null);

                                        handleSoftDelete(id);

                                    }}

                                    className="flex-1 p-3 sm:p-5 rounded-xl sm:rounded-2xl bg-amber-500 text-white font-black uppercase text-[9px] sm:text-[10px] tracking-wider sm:tracking-widest shadow-xl shadow-amber-500/20 active:scale-95 transition-all"

                                >

                                    Move to Recycle Bin

                                </button>

                            </div>

                        </div>

                    </div>

                </div>

            )}



            {/* Broadcast Modal */}

            {showBroadcastModal && (

                <div className="fixed inset-0 bg-gray-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-3 sm:p-6 animate-in fade-in duration-300">

                    <div className="bg-white w-full max-w-lg rounded-2xl sm:rounded-[48px] shadow-2xl overflow-hidden border border-white animate-in zoom-in duration-500">

                        <div className="bg-indigo-600 p-4 sm:p-10 text-white relative">

                            <h3 className="text-xl sm:text-3xl font-black uppercase tracking-tight sm:tracking-tighter">Global Broadcast</h3>

                            <p className="text-indigo-200 text-[8px] sm:text-[10px] font-black uppercase tracking-wider sm:tracking-widest mt-0.5">Push Alert to All Nodes</p>

                            <button onClick={() => setShowBroadcastModal(false)} className="absolute top-4 sm:top-10 right-4 sm:right-10 text-indigo-300 hover:text-white transition-colors bg-white/10 h-7 w-7 sm:h-10 sm:w-10 rounded-full flex items-center justify-center hover:rotate-90">

                                <X className="w-4 h-4 sm:w-6 sm:h-6" />

                            </button>

                        </div>

                        <form onSubmit={handleBroadcast} className="p-4 sm:p-10 space-y-4 sm:space-y-6">

                            <div className="space-y-1.5 sm:space-y-2">

                                <label className="text-[9px] sm:text-[10px] font-black text-gray-400 uppercase tracking-wider sm:tracking-widest px-1">Broadcast Type</label>

                                <select 

                                    value={broadcastType} 

                                    onChange={(e) => setBroadcastType(e.target.value as any)}

                                    className="w-full bg-slate-50 border-transparent p-3 sm:p-5 rounded-xl sm:rounded-2xl font-bold focus:ring-2 focus:ring-indigo-500/20 outline-none appearance-none transition-all text-slate-700 text-xs sm:text-base"

                                >

                                    <option value="info">Information (Blue)</option>

                                    <option value="warning">Warning (Yellow)</option>

                                    <option value="alert">Critical Alert (Red)</option>

                                </select>

                            </div>

                            <div className="space-y-1.5 sm:space-y-2">

                                <label className="text-[9px] sm:text-[10px] font-black text-gray-400 uppercase tracking-wider sm:tracking-widest px-1">Message Content (Leave empty to clear)</label>

                                <textarea

                                    value={broadcastMessage}

                                    onChange={(e) => setBroadcastMessage(e.target.value)}

                                    placeholder="System will be undergoing maintenance..."

                                    className="w-full bg-slate-50 border-transparent p-3 sm:p-5 rounded-xl sm:rounded-2xl font-bold focus:ring-2 focus:ring-indigo-500/20 outline-none transition-all placeholder:text-gray-300 min-h-[90px] sm:min-h-[120px] text-slate-700 text-xs sm:text-base"

                                />

                            </div>

                            <button

                                type="submit"

                                disabled={isBroadcasting}

                                className="w-full p-3 sm:p-5 rounded-xl sm:rounded-2xl bg-indigo-600 text-white font-black uppercase text-[10px] sm:text-xs tracking-wider sm:tracking-widest shadow-xl shadow-indigo-500/20 active:scale-95 transition-all"

                            >

                                {isBroadcasting ? "Transmitting..." : "Send Broadcast"}

                            </button>

                        </form>

                    </div>

                </div>

            )}
    </>
  );
}
