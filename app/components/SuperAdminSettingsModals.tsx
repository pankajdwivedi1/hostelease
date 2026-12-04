"use client";

import React from "react";
import { CreditCard, Clock, Building2, Bell, Wrench, X } from "lucide-react";

export interface SuperAdminSettingsModalsProps {
  // Maintenance Modal Props
  showMaintenanceModal: boolean;
  setShowMaintenanceModal: (val: boolean) => void;
  maintenanceConfig: any;
  setMaintenanceConfig: React.Dispatch<React.SetStateAction<any>>;
  handleSaveMaintenance: (e: React.FormEvent) => Promise<void> | void;
  isSavingMaintenance: boolean;

  // Payment Settings Modal Props
  showPaymentSettingsModal: boolean;
  setShowPaymentSettingsModal: (val: boolean) => void;
  paymentSettings: any;
  setPaymentSettings: React.Dispatch<React.SetStateAction<any>>;
  savePaymentSettings: (e: React.FormEvent) => Promise<void> | void;
  isSavingPaymentSettings: boolean;

  // Notification Settings Modal Props
  showNotificationSettingsModal: boolean;
  setShowNotificationSettingsModal: (val: boolean) => void;
  saveNotificationSettings: (e: React.FormEvent) => Promise<void> | void;
  isSavingNotificationSettings: boolean;
}

export default function SuperAdminSettingsModals({
  showMaintenanceModal,
  setShowMaintenanceModal,
  maintenanceConfig,
  setMaintenanceConfig,
  handleSaveMaintenance,
  isSavingMaintenance,
  showPaymentSettingsModal,
  setShowPaymentSettingsModal,
  paymentSettings,
  setPaymentSettings,
  savePaymentSettings,
  isSavingPaymentSettings,
  showNotificationSettingsModal,
  setShowNotificationSettingsModal,
  saveNotificationSettings,
  isSavingNotificationSettings,
}: SuperAdminSettingsModalsProps) {
  return (
    <>
            {/* Master Maintenance Modal */}

            {showMaintenanceModal && (

                <div className="fixed inset-0 bg-gray-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-3 sm:p-6 animate-in fade-in duration-300">

                    <div className="bg-white w-full max-w-lg rounded-2xl sm:rounded-[36px] shadow-2xl overflow-hidden border border-white animate-in zoom-in duration-300 flex flex-col">

                        <div className={`p-4 sm:p-8 text-white relative ${maintenanceConfig.enabled ? 'bg-gradient-to-r from-rose-600 to-amber-600' : 'bg-slate-900'}`}>

                            <div className="flex items-center gap-2.5">

                                <div className="w-10 h-10 rounded-2xl bg-white/10 flex items-center justify-center">

                                    <Wrench className="w-5 h-5 text-white" />

                                </div>

                                <div>

                                    <h3 className="text-lg sm:text-2xl font-black uppercase tracking-tight">Master Maintenance Mode</h3>

                                    <p className="text-white/70 text-[9px] sm:text-[10px] font-black uppercase tracking-widest mt-0.5">

                                        Platform-Wide Visitor Interceptor

                                    </p>

                                </div>

                            </div>

                            <button

                                type="button"

                                onClick={() => setShowMaintenanceModal(false)}

                                className="absolute top-4 sm:top-8 right-4 sm:right-8 text-white/70 hover:text-white transition-colors bg-white/10 h-7 w-7 sm:h-9 sm:w-9 rounded-full flex items-center justify-center cursor-pointer"

                            >

                                <X className="w-4 h-4" />

                            </button>

                        </div>



                        <form onSubmit={handleSaveMaintenance} className="p-4 sm:p-8 space-y-4 sm:space-y-6">

                            {/* Master Toggle */}

                            <div className="flex items-center justify-between p-4 bg-slate-50 rounded-2xl border border-slate-200">

                                <div>

                                    <p className="text-xs sm:text-sm font-black text-slate-900 uppercase tracking-tight">

                                        Enable Maintenance Mode

                                    </p>

                                    <p className="text-[10px] sm:text-xs text-slate-500 font-medium mt-0.5">

                                        When active, all visitors & students see the maintenance screen. Boss Control (/superadmin) remains always accessible.

                                    </p>

                                </div>

                                <button

                                    type="button"

                                    onClick={() => setMaintenanceConfig(prev => ({ ...prev, enabled: !prev.enabled }))}

                                    className={`w-14 h-8 rounded-full transition-colors relative cursor-pointer shrink-0 ml-4 p-1 ${

                                        maintenanceConfig.enabled ? 'bg-rose-600' : 'bg-slate-300'

                                    }`}

                                >

                                    <div className={`w-6 h-6 rounded-full bg-white shadow-md transition-transform ${

                                        maintenanceConfig.enabled ? 'translate-x-6' : 'translate-x-0'

                                    }`} />

                                </button>

                            </div>



                            {/* Custom Message Field */}

                            <div className="space-y-1.5">

                                <label className="text-[10px] font-black text-slate-500 uppercase tracking-wider px-1">

                                    Maintenance Notice / Message

                                </label>

                                <textarea

                                    value={maintenanceConfig.message}

                                    onChange={(e) => setMaintenanceConfig(prev => ({ ...prev, message: e.target.value }))}

                                    rows={3}

                                    className="w-full bg-slate-50 border border-slate-200 p-3 sm:p-4 rounded-xl font-medium focus:ring-2 focus:ring-blue-500/20 outline-none transition-all text-slate-800 text-xs sm:text-sm placeholder:text-slate-400"

                                    placeholder="e.g. We are upgrading database algorithms and platform security. All services will resume shortly."

                                />

                            </div>



                            {/* Estimated Completion Time */}

                            <div className="space-y-1.5">

                                <label className="text-[10px] font-black text-slate-500 uppercase tracking-wider px-1">

                                    Estimated Back Online Time (Optional)

                                </label>

                                <input

                                    type="text"

                                    value={maintenanceConfig.estimatedTime}

                                    onChange={(e) => setMaintenanceConfig(prev => ({ ...prev, estimatedTime: e.target.value }))}

                                    className="w-full bg-slate-50 border border-slate-200 p-3 rounded-xl font-bold focus:ring-2 focus:ring-blue-500/20 outline-none transition-all text-slate-800 text-xs sm:text-sm placeholder:text-slate-400"

                                    placeholder="e.g. 02:30 PM (or '1 hour')"

                                />

                            </div>



                            {/* Action Buttons */}

                            <div className="flex items-center gap-2 pt-2">

                                <button

                                    type="button"

                                    onClick={() => setShowMaintenanceModal(false)}

                                    className="flex-1 py-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-black text-xs uppercase tracking-wider transition-all cursor-pointer"

                                >

                                    Cancel

                                </button>

                                <button

                                    type="submit"

                                    disabled={isSavingMaintenance}

                                    className={`flex-1 py-3 rounded-xl text-white font-black text-xs uppercase tracking-wider transition-all shadow-md cursor-pointer ${

                                        maintenanceConfig.enabled

                                            ? 'bg-rose-600 hover:bg-rose-700 shadow-rose-600/30'

                                            : 'bg-blue-600 hover:bg-blue-700 shadow-blue-600/30'

                                    }`}

                                >

                                    {isSavingMaintenance ? "Deploying..." : maintenanceConfig.enabled ? "Activate Maintenance" : "Save Changes (Mode OFF)"}

                                </button>

                            </div>

                        </form>

                    </div>

                </div>

            )}



            {/* Boss Payment Settings Modal */}

            {showPaymentSettingsModal && (

                <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/70 backdrop-blur-md animate-in fade-in">

                    <div className="bg-white rounded-[24px] sm:rounded-[32px] w-full max-w-2xl max-h-[92vh] sm:max-h-[90vh] overflow-hidden shadow-2xl flex flex-col font-sans border border-slate-100">

                        {/* Header */}

                        <div className="px-4 py-3.5 sm:px-6 sm:py-4 border-b border-gray-100 flex items-center justify-between bg-gray-50/70 shrink-0">

                            <div className="flex items-center gap-3">

                                <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-600 shrink-0">

                                    <CreditCard className="w-4 h-4 sm:w-5 sm:h-5" />

                                </div>

                                <div>

                                    <h3 className="text-base sm:text-lg font-black text-gray-900 tracking-tight uppercase">Payment Configuration</h3>

                                    <p className="text-[10px] sm:text-xs text-gray-500 font-medium">Control what colleges see when they renew subscriptions</p>

                                </div>

                            </div>

                            <button onClick={() => setShowPaymentSettingsModal(false)} className="p-1.5 sm:p-2 hover:bg-gray-200 rounded-full transition-colors bg-white shadow-sm border border-gray-100">

                                <X className="w-4 h-4 sm:w-5 sm:h-5 text-gray-500" />

                            </button>

                        </div>



                        {/* Body */}

                        <div className="overflow-y-auto p-4 sm:p-6 md:p-8 flex-1 custom-scrollbar">

                            <form id="payment-settings-form" onSubmit={savePaymentSettings} className="space-y-6">

                                {/* Razorpay Toggle Section */}

                                <div className="bg-gradient-to-br from-indigo-50/60 via-indigo-50/30 to-blue-50/40 border border-indigo-100 rounded-2xl p-4 sm:p-6 relative overflow-hidden">

                                    <div className="flex items-center justify-between relative z-10 gap-3">

                                        <div>

                                            <h4 className="font-black text-indigo-900 text-xs sm:text-sm uppercase tracking-wider mb-0.5 flex items-center gap-2">

                                                <CreditCard className="w-4 h-4 text-indigo-600" /> Razorpay Integration

                                            </h4>

                                            <p className="text-[11px] sm:text-xs text-indigo-700/70 font-medium">Enable to allow colleges to pay instantly via Razorpay.</p>

                                        </div>

                                        <label className="relative inline-flex items-center cursor-pointer shrink-0">

                                            <input 

                                                type="checkbox" 

                                                className="sr-only peer"

                                                checked={paymentSettings.enableRazorpay}

                                                onChange={e => setPaymentSettings({...paymentSettings, enableRazorpay: e.target.checked})}

                                            />

                                            <div className="w-11 h-6 bg-gray-300 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-indigo-600 shadow-inner"></div>

                                        </label>

                                    </div>

                                    

                                    {paymentSettings.enableRazorpay && (

                                        <div className="mt-4 pt-4 border-t border-indigo-100/60 animate-in slide-in-from-top-2 relative z-10 space-y-4">

                                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">

                                                <div>

                                                    <label className="block text-[10px] sm:text-xs font-black text-indigo-900 uppercase tracking-widest mb-1.5">Razorpay Key ID</label>

                                                    <input

                                                        type="text"

                                                        required

                                                        value={paymentSettings.razorpayKeyId || ""}

                                                        onChange={e => setPaymentSettings({...paymentSettings, razorpayKeyId: e.target.value})}

                                                        className="w-full border-2 border-indigo-100 rounded-xl px-3.5 py-2.5 text-xs sm:text-sm focus:ring-4 focus:ring-indigo-500/20 focus:border-indigo-500 outline-none transition-all font-mono font-bold bg-white text-indigo-900"

                                                        placeholder="rzp_test_..."

                                                    />

                                                </div>

                                                <div>

                                                    <label className="block text-[10px] sm:text-xs font-black text-indigo-900 uppercase tracking-widest mb-1.5">Razorpay Key Secret</label>

                                                    <input

                                                        type="password"

                                                        required

                                                        value={paymentSettings.razorpayKeySecret || ""}

                                                        onChange={e => setPaymentSettings({...paymentSettings, razorpayKeySecret: e.target.value})}

                                                        className="w-full border-2 border-indigo-100 rounded-xl px-3.5 py-2.5 text-xs sm:text-sm focus:ring-4 focus:ring-indigo-500/20 focus:border-indigo-500 outline-none transition-all font-mono font-bold bg-white text-indigo-900"

                                                        placeholder="••••••••••••••••••••••••"

                                                    />

                                                </div>

                                            </div>

                                            <div>

                                                <label className="block text-[10px] sm:text-xs font-black text-indigo-900 uppercase tracking-widest mb-1.5">Subscription Price per Student per Month (INR)</label>

                                                <div className="relative">

                                                    <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">

                                                        <span className="text-indigo-500 font-bold text-xs sm:text-sm">₹</span>

                                                    </div>

                                                    <input

                                                        type="number"

                                                        required

                                                        min="1"

                                                        value={paymentSettings.pricePerStudentPerMonth || 30}

                                                        onChange={e => setPaymentSettings({...paymentSettings, pricePerStudentPerMonth: Number(e.target.value)})}

                                                        className="w-full border-2 border-indigo-100 rounded-xl pl-8 sm:pl-9 pr-4 py-2.5 text-xs sm:text-sm focus:ring-4 focus:ring-indigo-500/20 focus:border-indigo-500 outline-none transition-all font-black bg-white text-indigo-900"

                                                        placeholder="30"

                                                    />

                                                </div>

                                                <p className="text-[10px] text-indigo-600 mt-1.5 font-medium">This will be multiplied by the college's student count and automatically billed via Razorpay Orders.</p>

                                            </div>



                                            {/* Discount Percentages Controls */}

                                            <div className="pt-3 border-t border-indigo-100/70">

                                                <label className="block text-[10px] sm:text-xs font-black text-indigo-900 uppercase tracking-widest mb-0.5">

                                                    🏷️ Global Subscription Plan Discount Controls (%)

                                                </label>

                                                <p className="text-[10px] text-indigo-600 mb-2.5 font-medium">

                                                    Set discount percentages for each subscription duration. Changes update instantly across all campus portals.

                                                </p>



                                                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-2.5">

                                                    <div className="bg-white p-2.5 rounded-xl border border-indigo-100">

                                                        <label className="block text-[8px] sm:text-[9px] font-black text-slate-500 uppercase tracking-tight truncate mb-1">1 Month Discount</label>

                                                        <div className="relative">

                                                            <input

                                                                type="number"

                                                                min="0"

                                                                max="100"

                                                                value={paymentSettings.discount1Month ?? 0}

                                                                onChange={e => setPaymentSettings({...paymentSettings, discount1Month: Number(e.target.value)})}

                                                                className="w-full border border-slate-200 rounded-lg px-2 sm:px-2.5 py-1 text-xs font-black outline-none bg-slate-50 text-slate-900 focus:bg-white focus:border-indigo-500 pr-5"

                                                            />

                                                            <span className="absolute right-1.5 top-1 text-xs font-bold text-slate-400">%</span>

                                                        </div>

                                                    </div>



                                                    <div className="bg-white p-2.5 rounded-xl border border-indigo-100">

                                                        <label className="block text-[8px] sm:text-[9px] font-black text-slate-500 uppercase tracking-tight truncate mb-1">3 Months Discount</label>

                                                        <div className="relative">

                                                            <input

                                                                type="number"

                                                                min="0"

                                                                max="100"

                                                                value={paymentSettings.discount3Month ?? 5}

                                                                onChange={e => setPaymentSettings({...paymentSettings, discount3Month: Number(e.target.value)})}

                                                                className="w-full border border-slate-200 rounded-lg px-2 sm:px-2.5 py-1 text-xs font-black outline-none bg-slate-50 text-slate-900 focus:bg-white focus:border-indigo-500 pr-5"

                                                            />

                                                            <span className="absolute right-1.5 top-1 text-xs font-bold text-slate-400">%</span>

                                                        </div>

                                                    </div>



                                                    <div className="bg-white p-2.5 rounded-xl border border-indigo-100">

                                                        <label className="block text-[8px] sm:text-[9px] font-black text-slate-500 uppercase tracking-tight truncate mb-1">6 Months Discount</label>

                                                        <div className="relative">

                                                            <input

                                                                type="number"

                                                                min="0"

                                                                max="100"

                                                                value={paymentSettings.discount6Month ?? 10}

                                                                onChange={e => setPaymentSettings({...paymentSettings, discount6Month: Number(e.target.value)})}

                                                                className="w-full border border-slate-200 rounded-lg px-2 sm:px-2.5 py-1 text-xs font-black outline-none bg-slate-50 text-slate-900 focus:bg-white focus:border-indigo-500 pr-5"

                                                            />

                                                            <span className="absolute right-1.5 top-1 text-xs font-bold text-slate-400">%</span>

                                                        </div>

                                                    </div>



                                                    <div className="bg-white p-2.5 rounded-xl border border-indigo-100">

                                                        <label className="block text-[8px] sm:text-[9px] font-black text-slate-500 uppercase tracking-tight truncate mb-1">1 Year Discount</label>

                                                        <div className="relative">

                                                            <input

                                                                type="number"

                                                                min="0"

                                                                max="100"

                                                                value={paymentSettings.discount12Month ?? 20}

                                                                onChange={e => setPaymentSettings({...paymentSettings, discount12Month: Number(e.target.value)})}

                                                                className="w-full border border-slate-200 rounded-lg px-2 sm:px-2.5 py-1 text-xs font-black outline-none bg-slate-50 text-slate-900 focus:bg-white focus:border-indigo-500 pr-5"

                                                            />

                                                            <span className="absolute right-1.5 top-1 text-xs font-bold text-slate-400">%</span>

                                                        </div>

                                                    </div>

                                                </div>



                                                {/* Live Rate Preview Card */}

                                                <div className="mt-2.5 p-3 bg-indigo-950 text-white rounded-xl text-[10px] font-mono flex flex-col sm:flex-row items-start sm:items-center justify-between gap-1 shadow-xs">

                                                    <span className="font-sans font-bold text-indigo-200">Sample Live Calc (500 Students @ ₹{paymentSettings.pricePerStudentPerMonth || 30}/mo):</span>

                                                    <span className="font-bold text-emerald-300">

                                                        1 Mo: ₹{(500 * (paymentSettings.pricePerStudentPerMonth || 30) * 1 * (100 - (paymentSettings.discount1Month ?? 0)) / 100).toLocaleString('en-IN')} | 

                                                        1 Yr: ₹{(500 * (paymentSettings.pricePerStudentPerMonth || 30) * 12 * (100 - (paymentSettings.discount12Month ?? 20)) / 100).toLocaleString('en-IN')}

                                                    </span>

                                                </div>

                                            </div>

                                        </div>

                                    )}

                                </div>



                                {/* Direct Bank Transfer Section */}

                                <div>

                                    <div className="flex items-center gap-2 mb-3.5 border-b border-gray-100 pb-2">

                                        <Building2 className="w-4 h-4 text-blue-600" />

                                        <h4 className="font-black text-gray-900 text-xs sm:text-sm uppercase tracking-wider">Direct Bank Transfer Details</h4>

                                    </div>



                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">

                                        <div>

                                            <label className="block text-[10px] sm:text-xs font-black text-gray-500 uppercase tracking-widest mb-1.5">Bank Name</label>

                                            <input

                                                type="text"

                                                required

                                                value={paymentSettings.bankName}

                                                onChange={e => setPaymentSettings({...paymentSettings, bankName: e.target.value})}

                                                className="w-full border-2 border-gray-100 rounded-xl px-3.5 py-2.5 text-xs sm:text-sm focus:ring-4 focus:ring-blue-500/10 focus:border-blue-500 outline-none transition-all font-bold"

                                                placeholder="e.g. PNB Bank"

                                            />

                                        </div>

                                        <div>

                                            <label className="block text-[10px] sm:text-xs font-black text-gray-500 uppercase tracking-widest mb-1.5">Account Name</label>

                                            <input

                                                type="text"

                                                required

                                                value={paymentSettings.accountName}

                                                onChange={e => setPaymentSettings({...paymentSettings, accountName: e.target.value})}

                                                className="w-full border-2 border-gray-100 rounded-xl px-3.5 py-2.5 text-xs sm:text-sm focus:ring-4 focus:ring-blue-500/10 focus:border-blue-500 outline-none transition-all font-bold"

                                                placeholder="e.g. DR. PANKAJ DWIVEDI"

                                            />

                                        </div>

                                        <div>

                                            <label className="block text-[10px] sm:text-xs font-black text-gray-500 uppercase tracking-widest mb-1.5">Account Number</label>

                                            <input

                                                type="text"

                                                required

                                                value={paymentSettings.accountNumber}

                                                onChange={e => setPaymentSettings({...paymentSettings, accountNumber: e.target.value})}

                                                className="w-full border-2 border-gray-100 rounded-xl px-3.5 py-2.5 text-xs sm:text-sm focus:ring-4 focus:ring-blue-500/10 focus:border-blue-500 outline-none transition-all font-bold font-mono tracking-wider"

                                            />

                                        </div>

                                        <div>

                                            <label className="block text-[10px] sm:text-xs font-black text-gray-500 uppercase tracking-widest mb-1.5">IFSC Code</label>

                                            <input

                                                type="text"

                                                required

                                                value={paymentSettings.ifsc}

                                                onChange={e => setPaymentSettings({...paymentSettings, ifsc: e.target.value})}

                                                className="w-full border-2 border-gray-100 rounded-xl px-3.5 py-2.5 text-xs sm:text-sm focus:ring-4 focus:ring-blue-500/10 focus:border-blue-500 outline-none transition-all font-bold uppercase font-mono tracking-wider"

                                            />

                                        </div>

                                        <div>

                                            <label className="block text-[10px] sm:text-xs font-black text-gray-500 uppercase tracking-widest mb-1.5">UPI ID</label>

                                            <input

                                                type="text"

                                                required

                                                value={paymentSettings.upiId}

                                                onChange={e => setPaymentSettings({...paymentSettings, upiId: e.target.value})}

                                                className="w-full border-2 border-gray-100 rounded-xl px-3.5 py-2.5 text-xs sm:text-sm focus:ring-4 focus:ring-blue-500/10 focus:border-blue-500 outline-none transition-all font-bold text-blue-600"

                                                placeholder="username@bank"

                                            />

                                        </div>

                                        <div>

                                            <label className="block text-[10px] sm:text-xs font-black text-gray-500 uppercase tracking-widest mb-1.5">Support WhatsApp Mobile Number</label>

                                            <input

                                                type="text"

                                                required

                                                value={paymentSettings.supportWhatsappNumber || "8269418956"}

                                                onChange={e => setPaymentSettings({...paymentSettings, supportWhatsappNumber: e.target.value})}

                                                className="w-full border-2 border-emerald-100 rounded-xl px-3.5 py-2.5 text-xs sm:text-sm focus:ring-4 focus:ring-emerald-500/10 focus:border-emerald-500 outline-none transition-all font-bold text-emerald-800"

                                                placeholder="8269418956"

                                            />

                                        </div>

                                        <div className="sm:col-span-2 bg-emerald-50/70 border border-emerald-200/80 p-3.5 sm:p-4 rounded-xl">

                                            <label className="block text-[10px] sm:text-xs font-black text-emerald-950 uppercase tracking-widest mb-1 flex items-center justify-between">

                                                <span>🎁 Direct Bank Transfer Extra Cash Discount (%)</span>

                                                <span className="text-[9px] px-2 py-0.5 bg-emerald-200 text-emerald-900 rounded-full font-bold">UTR Cash Offer</span>

                                            </label>

                                            <p className="text-[10px] text-emerald-700 font-medium mb-2">

                                                Give colleges an additional instant discount percentage when paying directly to your bank account / QR code.

                                            </p>

                                            <div className="relative">

                                                <input

                                                    type="number"

                                                    step="0.1"

                                                    min="0"

                                                    max="50"

                                                    value={paymentSettings.bankTransferDiscount ?? 2.5}

                                                    onChange={e => setPaymentSettings({...paymentSettings, bankTransferDiscount: Number(e.target.value)})}

                                                    className="w-full border-2 border-emerald-200 rounded-xl px-3.5 py-2 text-xs sm:text-sm font-black outline-none bg-white text-emerald-950 focus:ring-4 focus:ring-emerald-500/20 focus:border-emerald-500 pr-8"

                                                    placeholder="2.5"

                                                />

                                                <span className="absolute right-3 top-2 text-xs sm:text-sm font-black text-emerald-600">%</span>

                                            </div>

                                        </div>

                                        <div className="sm:col-span-2">

                                            <label className="block text-[10px] sm:text-xs font-black text-gray-500 uppercase tracking-widest mb-1.5">Custom QR Code Image (Optional)</label>

                                            <div className="flex flex-col sm:flex-row sm:items-center gap-3">

                                                {paymentSettings.customQrCodeUrl && paymentSettings.customQrCodeUrl.startsWith('data:image') && (

                                                    <div className="w-16 h-16 rounded-xl border-2 border-gray-100 overflow-hidden shrink-0 shadow-sm self-start sm:self-center">

                                                        <img src={paymentSettings.customQrCodeUrl} alt="QR Preview" className="w-full h-full object-cover" />

                                                    </div>

                                                )}

                                                <div className="flex-1">

                                                    <input

                                                        type="file"

                                                        accept="image/*"

                                                        onChange={(e) => {

                                                            const file = e.target.files?.[0];

                                                            if (file) {

                                                                const reader = new FileReader();

                                                                reader.onloadend = () => {

                                                                    setPaymentSettings({ ...paymentSettings, customQrCodeUrl: reader.result as string });

                                                                };

                                                                reader.readAsDataURL(file);

                                                            }

                                                        }}

                                                        className="w-full border-2 border-gray-100 rounded-xl px-2 py-1.5 text-xs sm:text-sm focus:ring-4 focus:ring-blue-500/10 focus:border-blue-500 outline-none transition-all file:mr-3 file:py-1 file:px-3 file:rounded-lg file:border-0 file:text-[9px] sm:file:text-[10px] file:uppercase file:tracking-wider file:font-black file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100 cursor-pointer"

                                                    />

                                                    <p className="text-[9px] sm:text-[10px] text-gray-400 mt-1.5 font-medium leading-relaxed">Upload a QR code image directly from your gallery or computer. If provided, this will override the auto-generated UPI QR code.</p>

                                                </div>

                                                {paymentSettings.customQrCodeUrl && (

                                                    <button 

                                                        type="button" 

                                                        onClick={() => setPaymentSettings({ ...paymentSettings, customQrCodeUrl: "" })}

                                                        className="text-[9px] sm:text-[10px] text-red-600 hover:text-red-700 font-black uppercase tracking-widest px-3 py-2 border-2 border-red-100 hover:border-red-200 bg-red-50 hover:bg-red-100 rounded-xl transition-all self-start sm:self-center shrink-0"

                                                    >

                                                        Remove

                                                    </button>

                                                )}

                                            </div>

                                        </div>

                                    </div>

                                </div>

                            </form>

                        </div>



                        {/* Footer */}

                        <div className="p-3.5 sm:p-5 border-t border-gray-100 bg-gray-50 flex items-center justify-end gap-2 shrink-0">

                            <button

                                type="button"

                                onClick={() => setShowPaymentSettingsModal(false)}

                                className="px-4 py-2 sm:px-6 sm:py-2.5 rounded-xl border border-gray-200 text-gray-600 font-black text-[10px] sm:text-xs uppercase tracking-widest hover:bg-gray-100 transition-all"

                            >

                                Cancel

                            </button>

                            <button

                                type="submit"

                                form="payment-settings-form"

                                disabled={isSavingPaymentSettings}

                                className="px-5 py-2 sm:px-7 sm:py-2.5 rounded-xl bg-blue-600 text-white font-black text-[10px] sm:text-xs uppercase tracking-widest hover:bg-blue-700 active:scale-95 transition-all shadow-md shadow-blue-500/20 disabled:opacity-50"

                            >

                                {isSavingPaymentSettings ? 'Saving...' : 'Save Settings'}

                            </button>

                        </div>

                    </div>

                </div>

            )}



            {/* Boss Global Notification & Scheduler Rules Modal */}

            {showNotificationSettingsModal && (

                <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/70 backdrop-blur-md animate-in fade-in">

                    <div className="bg-white rounded-[24px] sm:rounded-[32px] w-full max-w-2xl max-h-[92vh] sm:max-h-[90vh] overflow-hidden shadow-2xl flex flex-col font-sans border border-slate-100">

                        {/* Header */}

                        <div className="px-4 py-3.5 sm:px-6 sm:py-4 border-b border-gray-100 flex items-center justify-between bg-amber-50/50 shrink-0">

                            <div className="flex items-center gap-3">

                                <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-600 shrink-0">

                                    <Bell className="w-4 h-4 sm:w-5 sm:h-5" />

                                </div>

                                <div>

                                    <h3 className="text-base sm:text-lg font-black text-gray-900 tracking-tight uppercase">Notification & Scheduler Rules</h3>

                                    <p className="text-[10px] sm:text-xs text-amber-800/80 font-medium">Configure global web push alerts, student notification locks, and curfew timings</p>

                                </div>

                            </div>

                            <button onClick={() => setShowNotificationSettingsModal(false)} className="p-1.5 sm:p-2 hover:bg-gray-200 rounded-full transition-colors bg-white shadow-sm border border-gray-100">

                                <X className="w-4 h-4 sm:w-5 sm:h-5 text-gray-500" />

                            </button>

                        </div>



                        {/* Body */}

                        <div className="overflow-y-auto p-4 sm:p-6 md:p-8 flex-1 custom-scrollbar">

                            <form id="notification-settings-form" onSubmit={saveNotificationSettings} className="space-y-4 sm:space-y-5">

                                {/* Master Push Toggle */}

                                <div className="bg-amber-50/50 border border-amber-200/70 rounded-2xl p-4 sm:p-5 flex items-center justify-between gap-3">

                                    <div>

                                        <p className="text-xs sm:text-sm font-black text-amber-950 uppercase tracking-wide">Master Push Notifications</p>

                                        <p className="text-[10px] sm:text-xs text-amber-800 font-medium mt-0.5">Turn ON/OFF all Web Push alerts across the entire system.</p>

                                    </div>

                                    <label className="relative inline-flex items-center cursor-pointer shrink-0">

                                        <input 

                                            type="checkbox" 

                                            className="sr-only peer"

                                            checked={paymentSettings.globalPushEnabled}

                                            onChange={e => setPaymentSettings({...paymentSettings, globalPushEnabled: e.target.checked})}

                                        />

                                        <div className="w-11 h-6 bg-gray-300 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-amber-600 shadow-inner"></div>

                                    </label>

                                </div>



                                {/* Mandatory Student Push Notification Enforcement */}

                                <div className="bg-gradient-to-r from-amber-100/70 via-orange-50/60 to-amber-50/60 border border-amber-300 rounded-2xl p-4 sm:p-5 flex items-center justify-between gap-3">

                                    <div>

                                        <div className="flex items-center gap-2">

                                            <p className="text-xs sm:text-sm font-black text-amber-950 uppercase tracking-wide">Mandatory Student Notification Lock</p>

                                            <span className="text-[8px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full bg-amber-200 text-amber-900 border border-amber-300 shrink-0">Boss Control</span>

                                        </div>

                                        <p className="text-[10px] sm:text-xs text-amber-900 font-medium mt-0.5">When enabled, students cannot use their dashboard until phone/browser notifications are switched ON.</p>

                                    </div>

                                    <label className="relative inline-flex items-center cursor-pointer shrink-0">

                                        <input 

                                            type="checkbox" 

                                            className="sr-only peer"

                                            checked={paymentSettings.enforceMandatoryPush}

                                            onChange={e => setPaymentSettings({...paymentSettings, enforceMandatoryPush: e.target.checked})}

                                        />

                                        <div className="w-11 h-6 bg-gray-300 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-amber-600 shadow-inner"></div>

                                    </label>

                                </div>



                                {paymentSettings.globalPushEnabled && (

                                    <div className="space-y-4 pt-1 animate-in fade-in">

                                        {/* Curfew Timer Configuration */}

                                        <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200 shadow-xs space-y-3.5">

                                            <p className="text-xs font-black text-slate-800 uppercase tracking-widest flex items-center gap-1.5">

                                                <Clock className="w-3.5 h-3.5 text-amber-600" /> Curfew Scheduler Timings

                                            </p>

                                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 sm:gap-3">

                                                <div>

                                                    <label className="block text-[9px] font-black text-slate-500 uppercase tracking-widest mb-1">Curfew Start</label>

                                                    <input 

                                                        type="time" 

                                                        value={paymentSettings.curfewStart}

                                                        onChange={e => setPaymentSettings({...paymentSettings, curfewStart: e.target.value})}

                                                        className="w-full h-9 border border-slate-200 rounded-lg px-2.5 py-1 text-xs font-bold outline-none bg-slate-50 focus:bg-white focus:border-amber-500 text-slate-800"

                                                    />

                                                </div>

                                                <div>

                                                    <label className="block text-[9px] font-black text-slate-500 uppercase tracking-widest mb-1">Curfew End</label>

                                                    <input 

                                                        type="time" 

                                                        value={paymentSettings.curfewEnd}

                                                        onChange={e => setPaymentSettings({...paymentSettings, curfewEnd: e.target.value})}

                                                        className="w-full h-9 border border-slate-200 rounded-lg px-2.5 py-1 text-xs font-bold outline-none bg-slate-50 focus:bg-white focus:border-amber-500 text-slate-800"

                                                    />

                                                </div>

                                                <div>

                                                    <label className="block text-[9px] font-black text-slate-500 uppercase tracking-widest mb-1">Grace Mins</label>

                                                    <input 

                                                        type="number" 

                                                        min="0"

                                                        value={paymentSettings.gracePeriodMinutes}

                                                        onChange={e => setPaymentSettings({...paymentSettings, gracePeriodMinutes: Number(e.target.value) || 0})}

                                                        className="w-full h-9 border border-slate-200 rounded-lg px-2.5 py-1 text-xs font-bold outline-none bg-slate-50 focus:bg-white focus:border-amber-500 text-slate-800"

                                                    />

                                                </div>

                                            </div>

                                            <p className="text-[10px] text-amber-800 font-medium">The system automatically calculates the alert time as <strong>Curfew End + Grace Period</strong> (e.g., {paymentSettings.curfewEnd} + {paymentSettings.gracePeriodMinutes} mins).</p>

                                        </div>



                                        {/* Sub Toggles */}

                                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 sm:gap-3">

                                            {/* Parent Curfew Absent */}

                                            <label className="flex items-center justify-between p-3 rounded-xl border border-slate-200 bg-white cursor-pointer hover:bg-amber-50/20 transition-all shadow-xs">

                                                <div>

                                                    <span className="text-[11px] font-black text-slate-800 uppercase tracking-wide block">Parent Curfew Alerts</span>

                                                    <span className="text-[9px] text-slate-500 font-medium block">Send auto push to parents at cutoff</span>

                                                </div>

                                                <input type="checkbox" checked={paymentSettings.parentCurfewAbsentEnabled} onChange={e => setPaymentSettings({...paymentSettings, parentCurfewAbsentEnabled: e.target.checked})} className="w-4 h-4 rounded text-amber-600 focus:ring-amber-500 cursor-pointer" />

                                            </label>



                                            {/* Parent Gate Scan */}

                                            <label className="flex items-center justify-between p-3 rounded-xl border border-slate-200 bg-white cursor-pointer hover:bg-amber-50/20 transition-all shadow-xs">

                                                <div>

                                                    <span className="text-[11px] font-black text-slate-800 uppercase tracking-wide block">Parent Gate Alerts</span>

                                                    <span className="text-[9px] text-slate-500 font-medium block">Notify parents on gate pass scan</span>

                                                </div>

                                                <input type="checkbox" checked={paymentSettings.parentGateScanInOutEnabled} onChange={e => setPaymentSettings({...paymentSettings, parentGateScanInOutEnabled: e.target.checked})} className="w-4 h-4 rounded text-amber-600 focus:ring-amber-500 cursor-pointer" />

                                            </label>



                                            {/* Warden Leave Request */}

                                            <label className="flex items-center justify-between p-3 rounded-xl border border-slate-200 bg-white cursor-pointer hover:bg-amber-50/20 transition-all shadow-xs">

                                                <div>

                                                    <span className="text-[11px] font-black text-slate-800 uppercase tracking-wide block">Warden Leave Alerts</span>

                                                    <span className="text-[9px] text-slate-500 font-medium block">Notify wardens on leave request</span>

                                                </div>

                                                <input type="checkbox" checked={paymentSettings.wardenLeaveRequestEnabled} onChange={e => setPaymentSettings({...paymentSettings, wardenLeaveRequestEnabled: e.target.checked})} className="w-4 h-4 rounded text-amber-600 focus:ring-amber-500 cursor-pointer" />

                                            </label>



                                            {/* Dean Leave Request */}

                                            <label className="flex items-center justify-between p-3 rounded-xl border border-slate-200 bg-white cursor-pointer hover:bg-amber-50/20 transition-all shadow-xs">

                                                <div>

                                                    <span className="text-[11px] font-black text-slate-800 uppercase tracking-wide block">Dean Leave Alerts</span>

                                                    <span className="text-[9px] text-slate-500 font-medium block">Notify deans on leave request</span>

                                                </div>

                                                <input type="checkbox" checked={paymentSettings.deanLeaveRequestEnabled} onChange={e => setPaymentSettings({...paymentSettings, deanLeaveRequestEnabled: e.target.checked})} className="w-4 h-4 rounded text-amber-600 focus:ring-amber-500 cursor-pointer" />

                                            </label>



                                            {/* Student Leave Decision */}

                                            <label className="flex items-center justify-between p-3 rounded-xl border border-slate-200 bg-white cursor-pointer hover:bg-amber-50/20 transition-all shadow-xs">

                                                <div>

                                                    <span className="text-[11px] font-black text-slate-800 uppercase tracking-wide block">Leave Decision Alerts</span>

                                                    <span className="text-[9px] text-slate-500 font-medium block">Notify students/parents when leave is decided</span>

                                                </div>

                                                <input type="checkbox" checked={paymentSettings.leaveDecisionEnabled} onChange={e => setPaymentSettings({...paymentSettings, leaveDecisionEnabled: e.target.checked})} className="w-4 h-4 rounded text-amber-600 focus:ring-amber-500 cursor-pointer" />

                                            </label>



                                            {/* Parent Consent Video Uploaded */}

                                            <label className="flex items-center justify-between p-3 rounded-xl border border-slate-200 bg-white cursor-pointer hover:bg-amber-50/20 transition-all shadow-xs">

                                                <div>

                                                    <span className="text-[11px] font-black text-slate-800 uppercase tracking-wide block">Parent Video Consent Alerts</span>

                                                    <span className="text-[9px] text-slate-500 font-medium block">Notify warden/dean on video upload</span>

                                                </div>

                                                <input type="checkbox" checked={paymentSettings.parentConsentVideoUploadedEnabled} onChange={e => setPaymentSettings({...paymentSettings, parentConsentVideoUploadedEnabled: e.target.checked})} className="w-4 h-4 rounded text-amber-600 focus:ring-amber-500 cursor-pointer" />

                                            </label>



                                            {/* Outing Overdue Alerts */}

                                            <label className="flex items-center justify-between p-3 rounded-xl border border-slate-200 bg-white cursor-pointer hover:bg-amber-50/20 transition-all shadow-xs">

                                                <div>

                                                    <span className="text-[11px] font-black text-slate-800 uppercase tracking-wide block">Outing Overdue Alerts</span>

                                                    <span className="text-[9px] text-slate-500 font-medium block">Notify when student is late returning</span>

                                                </div>

                                                <input type="checkbox" checked={paymentSettings.outingOverdueEnabled} onChange={e => setPaymentSettings({...paymentSettings, outingOverdueEnabled: e.target.checked})} className="w-4 h-4 rounded text-amber-600 focus:ring-amber-500 cursor-pointer" />

                                            </label>



                                            {/* Payment Verification Alerts */}

                                            <label className="flex items-center justify-between p-3 rounded-xl border border-slate-200 bg-white cursor-pointer hover:bg-amber-50/20 transition-all shadow-xs">

                                                <div>

                                                    <span className="text-[11px] font-black text-slate-800 uppercase tracking-wide block">Payment Verified Alerts</span>

                                                    <span className="text-[9px] text-slate-500 font-medium block">Notify student when fee is verified</span>

                                                </div>

                                                <input type="checkbox" checked={paymentSettings.paymentVerifiedEnabled} onChange={e => setPaymentSettings({...paymentSettings, paymentVerifiedEnabled: e.target.checked})} className="w-4 h-4 rounded text-amber-600 focus:ring-amber-500 cursor-pointer" />

                                            </label>

                                        </div>



                                        {/* Outing Overdue Timings */}

                                        {paymentSettings.outingOverdueEnabled && (

                                            <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200 shadow-xs space-y-3.5 animate-in slide-in-from-top-2">

                                                <p className="text-xs font-black text-slate-800 uppercase tracking-widest flex items-center gap-1.5">

                                                    <Clock className="w-3.5 h-3.5 text-amber-600" /> Outing Overdue Config

                                                </p>

                                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">

                                                    <div>

                                                        <label className="block text-[9px] font-black text-slate-500 uppercase tracking-widest mb-1">Grace Mins</label>

                                                        <input 

                                                            type="number" 

                                                            min="0"

                                                            value={paymentSettings.outingGracePeriod}

                                                            onChange={e => setPaymentSettings({...paymentSettings, outingGracePeriod: Number(e.target.value) || 0})}

                                                            className="w-full h-9 border border-slate-200 rounded-lg px-2.5 py-1 text-xs font-bold outline-none bg-slate-50 focus:bg-white focus:border-amber-500 text-slate-800"

                                                        />

                                                    </div>

                                                    <div>

                                                        <label className="block text-[9px] font-black text-slate-500 uppercase tracking-widest mb-1">Cutoff Time</label>

                                                        <input 

                                                            type="time" 

                                                            value={paymentSettings.absoluteOutingCutoff}

                                                            onChange={e => setPaymentSettings({...paymentSettings, absoluteOutingCutoff: e.target.value})}

                                                            className="w-full h-9 border border-slate-200 rounded-lg px-2.5 py-1 text-xs font-bold outline-none bg-slate-50 focus:bg-white focus:border-amber-500 text-slate-800"

                                                        />

                                                    </div>

                                                </div>

                                                <p className="text-[10px] text-amber-800 font-medium">Outing alert triggers if student is overdue by more than <strong>{paymentSettings.outingGracePeriod} mins</strong> or is out past <strong>{paymentSettings.absoluteOutingCutoff}</strong> (IST).</p>

                                            </div>

                                        )}

                                    </div>

                                )}

                            </form>

                        </div>



                        {/* Footer */}

                        <div className="p-3.5 sm:p-5 border-t border-gray-100 bg-gray-50 flex items-center justify-end gap-2 shrink-0">

                            <button

                                type="button"

                                onClick={() => setShowNotificationSettingsModal(false)}

                                className="px-4 py-2 sm:px-6 sm:py-2.5 rounded-xl border border-gray-200 text-gray-600 font-black text-[10px] sm:text-xs uppercase tracking-widest hover:bg-gray-100 transition-all"

                            >

                                Cancel

                            </button>

                            <button

                                type="submit"

                                form="notification-settings-form"

                                disabled={isSavingNotificationSettings}

                                className="px-5 py-2 sm:px-7 sm:py-2.5 rounded-xl bg-amber-600 text-white font-black text-[10px] sm:text-xs uppercase tracking-widest hover:bg-amber-700 active:scale-95 transition-all shadow-md shadow-amber-500/20 disabled:opacity-50"

                            >

                                {isSavingNotificationSettings ? 'Saving...' : 'Save Rules'}

                            </button>

                        </div>

                    </div>

                </div>

            )}
    </>
  );
}
