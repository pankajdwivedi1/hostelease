"use client";

import React, { useState, startTransition } from "react";
import { showToast, showConfirm, showPrompt } from "@/lib/toast";
import { getFormTemplatesForTenant } from "@/lib/formTemplates";
import SystemSettingsAuditTab from "./SystemSettingsAuditTab";
import dynamic from "next/dynamic";
import { formatDateDDMMYYYY } from "@/lib/dateFormat";
import DeveloperTools from "./DeveloperTools";

const SuperAdminQRAuthCard = dynamic(() => import("./SuperAdminQRAuthCard"), {
  ssr: false,
  loading: () => <div className="p-4 text-xs text-gray-400">Loading QR Scanner...</div>
});

interface SystemSettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  [key: string]: any;
}

export default function SystemSettingsModal(props: SystemSettingsModalProps) {
  const {
    isOpen,
    onClose,
    title = "Super Admin Dashboard",
    showRemoveButton = false,
    formTemplates = getFormTemplatesForTenant({
      tenantSlug: typeof window !== "undefined"
        ? (new URLSearchParams(window.location.search).get("tenant") || localStorage.getItem("lastTenantSlug"))
        : null
    }),
    selectedTemplateId = "college",
    setSelectedTemplateId = () => {},
    filteredBiometricStudents = [],
    selectedBiometricSet = new Set(),
    uniqueBiometricHostels = [],
    biometricHostelCounts = {},
    biometricSemesterStats = { counts: {}, total: 0 },
    allBiometricSemesterList = [],
    activeSettingsTab,
    setActiveSettingsTab,
    allowDeanAddStudent,
    allowDeanEditProfile,
    allowDeanRemoveStudent,
    allowWardenAddStudent,
    allowWardenEditProfile,
    allowWardenRemoveStudent,
    allowBulkStudentUpdates,
    allowBulkPermissionManagement,
    enableManualAttendance,
    enableGateCameraScan,
    enableVideoVoiceCall,
    enforceUniqueEmail,
    enforceUniquePhone,
    enforceUniqueFace,
    aadhaarVerificationMode = "off",
    enforceUniqueErpId,
    prioritizeAssignedHostel,
    allowEmergencyExitWithoutCooldown,
    requireUndertaking,
    undertakingText,
    setRequireUndertaking,
    setUndertakingText,
    saveUndertakingSettings,
    qrScanCooldownMinutes,
    setQrScanCooldownMinutes,
    handleUpdateQrCooldown,
    wifiWhitelist,
    setWifiWhitelist,
    deanName = "",
    setDeanName = () => {},
    deanEmail = "",
    setDeanEmail = () => {},
    deanPhone,
    setDeanPhone,
    superAdminPhone,
    setSuperAdminPhone,
    deanNotifications,
    superAdminNotifications,
    parentNotifications,
    studentNotifications,
    handleToggleNotificationSetting,
    tenantFormData,
    setTenantFormData,
    isUpdatingTenant,
    handleUpdateTenantConfig,
    bankFormData,
    setBankFormData,
    handleUpdateBankSettings,
    formBuilderFields,
    setFormBuilderFields,
    formBuilderVersions,
    setShowTemplateModal,
    setShowVersionHistoryModal,
    handlePreviewFormBuilderHub,
    handleFormBuilderDragStart,
    handleFormBuilderDragOver,
    handleFormBuilderDrop,
    handleUpdateFormBuilder,
    activeAuditType,
    biometricAuditSearch,
    setBiometricAuditSearch,
    biometricAuditHostel,
    setBiometricAuditHostel,
    biometricAuditSemester,
    setBiometricAuditSemester,
    biometricAuditDisplayLimit,
    setBiometricAuditDisplayLimit,
    selectedBiometricStudentIds,
    setSelectedBiometricStudentIds,
    auditResults,
    isAuditing,
    handleAudit,
    handleBulkProfileLock,
    isFlaggingBiometricRetake,
    handleToggleBiometricRetake,
    password,
    newPassword,
    setNewPassword,
    showPassword,
    setShowPassword,
    isUpdatingPassword,
    handleChangePassword,
    developerPassword,
    newDeveloperPassword,
    setNewDeveloperPassword,
    showDeveloperPassword,
    setShowDeveloperPassword,
    handleToggleDeveloperSetting,
    isUpdatingSuperAdmin,
    handleUpdateSuperAdminCredentials,
    hostels,
    students,
    fetchStudents,
    subscriptionStatus,
    payments,
    loading,
    isUpdatingSettings,
    handleUpdateSettings,
    setSelectedStudent,
    setSearchQuery,
    filter,
    notificationSettings,
    overlapRadius,
  } = props;

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[100] bg-black/75 sm:bg-black/60 sm:backdrop-blur-md flex items-center justify-center p-2 sm:p-4 animate-in fade-in duration-200 transform-gpu">

            <div className="bg-white rounded-[20px] sm:rounded-[32px] w-full max-w-4xl max-h-[96vh] sm:max-h-[90vh] overflow-hidden shadow-2xl flex flex-col transition-all duration-200 scale-100 transform-gpu will-change-transform">

              {/* Modal Header */}

              <div className="p-3.5 sm:p-8 border-b border-gray-100 flex items-center justify-between bg-gray-50/50">

                <div className="flex items-center gap-2.5 sm:gap-4">

                  <span className="p-2 sm:p-3 bg-indigo-600 text-white rounded-xl sm:rounded-2xl shadow-lg shadow-indigo-100 text-base sm:text-2xl">🛠️</span>

                  <div>

                    <h2 className="ui-page-title font-black text-gray-900 uppercase tracking-tight">

                      System Settings

                    </h2>

                    <p className="text-[8.5px] sm:text-xs font-bold text-gray-400 mt-0.5 uppercase tracking-widest">Config Campuses, Rooms & Forms</p>

                  </div>

                </div>

                <button

                  onClick={() => onClose()}

                  className="w-9 h-9 sm:w-12 sm:h-12 rounded-xl sm:rounded-2xl hover:bg-white hover:shadow-xl hover:scale-110 flex items-center justify-center transition-all bg-gray-100 text-gray-500"

                >

                  <svg className="w-4 h-4 sm:w-6 sm:h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M6 18L18 6M6 6l12 12" /></svg>

                </button>

              </div>



              {/* Modal Tabs */}

              <div className="grid grid-cols-4 sm:flex sm:items-center gap-1 sm:gap-2 p-1.5 bg-slate-100/90 mx-2 sm:mx-8 mt-2.5 sm:mt-6 rounded-2xl border border-slate-200/80 select-none">

                {[

                  { id: "general", label: "General", icon: "🏛️" },

                  { id: "form", label: "Form", icon: "📝" },

                  { id: "password", label: "Pass", icon: "🔑" },

                  { id: "notification", label: "Push", icon: "🔔" },

                  { id: "system", label: "System", icon: "⚙️" },

                  { id: "audit", label: "Audit", icon: "🔍" },

                  ...(title !== "Campus Dashboard" ? [

                    { id: "superadmin", label: "Super Admin", icon: "⚡" }

                  ] : [])

                ].map((tab) => {

                  const hasSuperAdmin = title !== "Campus Dashboard";

                  let mobileSpan = "col-span-1";

                  if (!hasSuperAdmin && (tab.id === "system" || tab.id === "audit")) {

                    mobileSpan = "col-span-2";

                  } else if (hasSuperAdmin && tab.id === "superadmin") {

                    mobileSpan = "col-span-2";

                  }



                  return (

                    <button

                      key={tab.id}

                      onClick={() => {

                        startTransition(() => {

                          setActiveSettingsTab(tab.id as any);

                        });

                      }}

                      className={`${mobileSpan} sm:col-auto sm:flex-1 flex items-center justify-center gap-1 sm:gap-1.5 py-2 px-1 sm:px-2.5 rounded-xl transition-colors duration-150 transform-gpu ${

                        activeSettingsTab === tab.id

                          ? "bg-white text-indigo-600 shadow-md shadow-slate-300/50 font-black border border-slate-200/80 ring-2 ring-indigo-500/10 sm:scale-[1.01]"

                          : "text-slate-600 hover:text-slate-900 hover:bg-white/60 font-bold"

                      }`}

                    >

                      <span className="text-xs sm:text-base leading-none">{tab.icon}</span>

                      <span className="text-[9.5px] sm:text-xs font-black uppercase tracking-tight sm:tracking-wider whitespace-nowrap leading-none">

                        {tab.label}

                      </span>

                    </button>

                  );

                })}

              </div>



              {/* Modal Body */}

              <div className="flex-1 overflow-y-auto p-2.5 sm:p-6 md:p-8 custom-scrollbar overscroll-contain transform-gpu [webkit-overflow-scrolling:touch]">



                {activeSettingsTab === "general" && (

                  <div className="space-y-6">

                    <div className="bg-blue-50 border-2 border-blue-100 p-4 rounded-2xl flex items-start gap-4 mb-4">

                      <span className="text-xl sm:text-2xl">🏛️</span>

                      <p className="text-xs sm:text-sm text-blue-800 font-medium">

                        Update your university branding. This will change the name and logo shown on the login page and dashboards.

                      </p>

                    </div>



                    <div className="space-y-2 sm:space-y-4">

                      <div className="grid grid-cols-2 gap-x-2 gap-y-1.5 sm:gap-4">

                        <div className="space-y-0.5 sm:space-y-1">

                          <label className="text-[10px] sm:text-[11px] font-bold text-gray-500">University / Institute name</label>

                          <input

                            type="text"

                            value={tenantFormData.name}

                            onChange={(e) => setTenantFormData({ ...tenantFormData, name: e.target.value })}

                            className="w-full p-2 sm:p-3.5 rounded-xl sm:rounded-2xl border-2 border-gray-100 text-[10px] sm:text-sm font-bold focus:border-blue-500 outline-none transition-all"

                            placeholder="e.g. Apex University"

                          />

                        </div>

                        <div className="space-y-0.5 sm:space-y-1">

                          <label className="text-[10px] sm:text-[11px] font-bold text-gray-500">Institute address</label>

                          <input

                            type="text"

                            value={tenantFormData.address}

                            onChange={(e) => setTenantFormData({ ...tenantFormData, address: e.target.value })}

                            className="w-full p-2 sm:p-3.5 rounded-xl sm:rounded-2xl border-2 border-gray-100 text-[10px] sm:text-xs font-bold focus:border-blue-500 outline-none transition-all"

                            placeholder="e.g. University Campus, Main Road, City - 400001"

                          />

                        </div>

                        <div className="space-y-0.5 sm:space-y-1">

                          <label className="text-[10px] sm:text-[11px] font-bold text-gray-500">Official email</label>

                          <input

                            type="email"

                            value={tenantFormData.email}

                            onChange={(e) => setTenantFormData({ ...tenantFormData, email: e.target.value })}

                            className="w-full p-2 sm:p-3.5 rounded-xl sm:rounded-2xl border-2 border-gray-100 text-[10px] sm:text-xs font-bold focus:border-blue-500 outline-none transition-all"

                            placeholder="e.g. admin@university.edu"

                          />

                        </div>

                        <div className="space-y-0.5 sm:space-y-1">

                          <label className="text-[10px] sm:text-[11px] font-bold text-gray-500">Official contact</label>

                          <input

                            type="text"

                            value={tenantFormData.phone}

                            onChange={(e) => setTenantFormData({ ...tenantFormData, phone: e.target.value })}

                            className="w-full p-2 sm:p-3.5 rounded-xl sm:rounded-2xl border-2 border-gray-100 text-[10px] sm:text-xs font-bold focus:border-blue-500 outline-none transition-all"

                            placeholder="e.g. +91 9876543210"

                          />

                        </div>

                        <div className="space-y-0.5 sm:space-y-1">

                          <label className="text-[10px] sm:text-[11px] font-bold text-gray-500">Coordinator name</label>

                          <input

                            type="text"

                            value={tenantFormData.contactName}

                            onChange={(e) => setTenantFormData({ ...tenantFormData, contactName: e.target.value })}

                            className="w-full p-2 sm:p-3.5 rounded-xl sm:rounded-2xl border-2 border-gray-100 text-[10px] sm:text-xs font-bold focus:border-blue-500 outline-none transition-all"

                            placeholder="e.g. Campus Coordinator"

                          />

                        </div>

                        <div className="space-y-0.5 sm:space-y-1">

                          <label className="text-[10px] sm:text-[11px] font-bold text-gray-500">Mobile number</label>

                          <input

                            type="text"

                            value={tenantFormData.contactPhone}

                            onChange={(e) => setTenantFormData({ ...tenantFormData, contactPhone: e.target.value })}

                            className="w-full p-2 sm:p-3.5 rounded-xl sm:rounded-2xl border-2 border-gray-100 text-[10px] sm:text-xs font-bold focus:border-blue-500 outline-none transition-all"

                            placeholder="e.g. 9876543210"

                          />

                        </div>

                        <div className="space-y-0.5 sm:space-y-1 col-span-2">

                          <label className="text-[10px] sm:text-[11px] font-bold text-gray-500">Institute GSTIN (optional)</label>

                          <input

                            type="text"

                            value={tenantFormData.gstin}

                            onChange={(e) => setTenantFormData({ ...tenantFormData, gstin: e.target.value })}

                            className="w-full p-2 sm:p-3.5 rounded-xl sm:rounded-2xl border-2 border-gray-100 text-[10px] sm:text-xs font-bold focus:border-blue-500 outline-none transition-all"

                            placeholder="e.g. 23AAAAA0000A1Z5"

                          />

                        </div>

                      </div>

                      <div className="flex items-center justify-between gap-3 sm:block sm:space-y-1 pt-1 sm:pt-0">

                        <div className="text-left sm:text-center sm:mb-2">

                          <label className="text-[10px] sm:text-[11px] font-bold text-gray-500 block">University/college/campus logo</label>

                          <p className="text-[9.5px] text-gray-400 sm:hidden">Tap logo to change</p>

                        </div>

                        <div

                          className="relative group cursor-pointer shrink-0 sm:w-full"

                          onDragOver={(e) => e.preventDefault()}

                          onDrop={(e) => {

                            e.preventDefault();

                            const file = e.dataTransfer.files[0];

                            if (file && file.type.startsWith('image/')) {

                              const reader = new FileReader();

                              reader.onloadend = () => setTenantFormData({ ...tenantFormData, logo: reader.result as string });

                              reader.readAsDataURL(file);

                            }

                          }}

                          onPaste={(e) => {

                            const item = e.clipboardData.items[0];

                            if (item?.type.startsWith('image/')) {

                              const file = item.getAsFile();

                              if (file) {

                                const reader = new FileReader();

                                reader.onloadend = () => setTenantFormData({ ...tenantFormData, logo: reader.result as string });

                                reader.readAsDataURL(file);

                              }

                            }

                          }}

                        >

                          <label className="flex flex-col items-center justify-center w-14 h-14 sm:w-full sm:h-48 border-2 border-dashed border-gray-200 rounded-xl sm:rounded-2xl bg-gray-50/50 hover:bg-blue-50/30 hover:border-blue-300 transition-all group-hover:shadow-lg shadow-blue-100/50 cursor-pointer">

                            {tenantFormData.logo ? (

                              <div className="relative group/img">

                                <img src={tenantFormData.logo} alt="Logo preview" className="h-11 w-11 sm:h-40 sm:w-40 object-contain rounded-lg" />

                                <div className="absolute inset-0 bg-black/40 rounded-lg opacity-0 group-hover/img:opacity-100 flex items-center justify-center transition-opacity">

                                  <p className="text-white text-[8px] sm:text-[10px] font-bold text-center px-1">Change logo</p>

                                </div>

                              </div>

                            ) : (

                              <div className="flex flex-col items-center justify-center sm:pt-5 sm:pb-6">

                                <div className="w-8 h-8 sm:w-12 sm:h-12 bg-blue-100 text-blue-600 rounded-lg sm:rounded-xl flex items-center justify-center sm:mb-3">

                                  <svg className="w-4 h-4 sm:w-6 sm:h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" /></svg>

                                </div>

                                <p className="hidden sm:block mb-2 text-sm text-gray-700 font-bold">Click to upload or <span className="text-blue-600">Paste (Ctrl+V)</span></p>

                                <p className="hidden sm:block text-xs text-secondary italic">PNG, JPG or SVG (Transparent recommended)</p>

                              </div>

                            )}

                            <input type="file" className="hidden" accept="image/*" onChange={(e) => {

                              const file = e.target.files?.[0];

                              if (file) {

                                const reader = new FileReader();

                                reader.onloadend = () => setTenantFormData({ ...tenantFormData, logo: reader.result as string });

                                reader.readAsDataURL(file);

                              }

                            }} />

                          </label>

                        </div>

                      </div>



                      <div className="flex justify-end pt-2 sm:pt-4">

                        <button

                          onClick={handleUpdateTenantConfig}

                          disabled={isUpdatingTenant}

                          className="px-6 sm:px-8 py-2.5 sm:py-3 bg-blue-600 text-white font-bold text-xs rounded-xl hover:bg-blue-700 transition-all shadow-lg shadow-blue-200 disabled:opacity-50"

                        >

                          {isUpdatingTenant ? "Updating..." : "Save settings"}

                        </button>

                      </div>

                    </div>

                  </div>

                )}

                {activeSettingsTab === "form" && (

                  <div className="space-y-6 pb-8">

                    {/* Student Undertaking Toggle Card */}

                    <div className="bg-purple-50/50 border-2 border-purple-100 p-4 rounded-2xl flex flex-col gap-4 mb-6">

                      <div className="flex flex-col sm:flex-row items-center sm:items-start gap-4">

                        <div className="flex items-start gap-4 flex-1 w-full">

                          <span className="text-xl sm:text-2xl mt-1">📜</span>

                          <div className="flex-1">

                            <p className="text-xs sm:text-sm text-purple-900 font-black uppercase tracking-tight">Student Undertaking Requirement</p>

                            <p className="text-[10px] sm:text-xs text-purple-700/80 font-medium mt-1">

                              If enabled, students will see the undertaking agreement terms at the bottom of their onboarding form and must check the agreement box before submitting.

                            </p>

                          </div>

                        </div>

                        <div className="flex items-center gap-3 shrink-0">

                          <label className="relative inline-flex items-center cursor-pointer">

                            <input

                              type="checkbox"

                              checked={requireUndertaking}

                              onChange={(e) => {

                                const checked = e.target.checked;

                                setRequireUndertaking(checked);

                                saveUndertakingSettings(checked, undertakingText);

                              }}

                              className="sr-only peer"

                            />

                            <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-purple-600"></div>

                          </label>

                        </div>

                      </div>



                      {requireUndertaking && (

                        <div className="border-t border-purple-200/60 pt-4 space-y-2.5 animate-in slide-in-from-top-2 duration-200">

                          <label className="block text-[10px] font-black text-purple-950 uppercase tracking-widest px-1">

                            Customize Undertaking Text

                          </label>

                          <textarea

                            value={undertakingText}

                            onChange={(e) => setUndertakingText(e.target.value)}

                            onBlur={(e) => saveUndertakingSettings(requireUndertaking, e.target.value)}

                            placeholder="Enter undertaking text points..."

                            className="w-full min-h-[160px] p-4 rounded-xl border-2 border-purple-200/60 bg-white font-mono text-xs text-purple-950 focus:border-purple-600 focus:outline-none shadow-inner"

                          />

                          <p className="text-[9px] text-purple-600 font-bold uppercase tracking-wider px-1 flex flex-wrap items-center gap-1">

                            💡 Use placeholders: <code className="bg-purple-100 text-purple-800 px-1 py-0.5 rounded font-mono font-black">{`{name}`}</code>, <code className="bg-purple-100 text-purple-800 px-1 py-0.5 rounded font-mono font-black">{`{parent}`}</code>, <code className="bg-purple-100 text-purple-800 px-1 py-0.5 rounded font-mono font-black">{`{college}`}</code>, <code className="bg-purple-100 text-purple-800 px-1 py-0.5 rounded font-mono font-black">{`{email}`}</code>, <code className="bg-purple-100 text-purple-800 px-1 py-0.5 rounded font-mono font-black">{`{phone}`}</code>, <code className="bg-purple-100 text-purple-800 px-1 py-0.5 rounded font-mono font-black">{`{place}`}</code>, <code className="bg-purple-100 text-purple-800 px-1 py-0.5 rounded font-mono font-black">{`{date}`}</code>

                          </p>

                        </div>

                      )}

                    </div>



                    <div className="bg-purple-50 border-2 border-purple-100 p-4 rounded-2xl flex flex-col sm:flex-row items-center sm:items-start gap-4 mb-6">

                      <div className="flex items-start gap-4 flex-1 w-full">

                        <span className="text-xl sm:text-2xl mt-1">⚡</span>

                        <div className="flex-1">

                          <p className="text-xs sm:text-sm text-purple-800 font-bold uppercase tracking-tight">Form Builder Mode</p>

                          <p className="text-[10px] sm:text-xs text-purple-600 font-medium mt-1">

                            Customize your registration form. Add new fields or edit existing ones. Changes are instantly visible to students.

                          </p>

                        </div>

                      </div>

                      <div className="flex gap-2 w-full sm:w-auto sm:shrink-0 flex-wrap justify-end">

                        <button

                          onClick={() => { setSelectedTemplateId("college"); setShowTemplateModal(true); }}

                          className="px-4 py-2 bg-gradient-to-r from-violet-500 to-purple-600 text-white rounded-xl text-[10px] font-black uppercase tracking-widest hover:from-violet-600 hover:to-purple-700 transition-all shadow-lg shadow-purple-200 w-full sm:w-auto flex items-center gap-2"

                        >

                          <span>📋</span> Choose Template

                        </button>

                        <button

                          onClick={() => setShowVersionHistoryModal(true)}

                          className="px-4 py-2 bg-purple-50 text-purple-600 border-2 border-purple-200 rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-purple-100 transition-all w-full sm:w-auto flex items-center gap-1.5"

                        >

                          <span>⌛</span> History ({formBuilderVersions.length})

                        </button>

                        <button

                          onClick={() => {

                            const newField = {

                              id: `custom_${Date.now()}`,

                              label: "New Field",

                              type: "text",

                              required: false,

                              visible: true,

                              section: "Other"

                            };

                            handleUpdateFormBuilder([...formBuilderFields, newField]);

                          }}

                          className="px-4 py-2 bg-purple-100 text-purple-700 border-2 border-purple-200 rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-purple-200 transition-all w-full sm:w-auto"

                        >

                          + Add Field

                        </button>

                      </div>

                    </div>



                    <div className="space-y-4">

                      {formBuilderFields.length === 0 ? (

                        <div className="py-16 text-center bg-gradient-to-br from-purple-50 via-violet-50 to-indigo-50 rounded-[32px] border-2 border-dashed border-purple-200 relative overflow-hidden">

                          <div className="absolute top-4 left-6 text-5xl opacity-10 select-none">📋</div>

                          <div className="absolute bottom-4 right-6 text-5xl opacity-10 select-none">✨</div>

                          <div className="relative z-10">

                            <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-violet-500 to-purple-600 flex items-center justify-center text-2xl mx-auto mb-4 shadow-lg shadow-purple-200">

                              🏗️

                            </div>

                            <p className="text-gray-700 font-black text-base mb-1">Your registration form is empty</p>

                            <p className="text-gray-400 font-medium text-xs mb-6 max-w-xs mx-auto">Choose a ready-made template designed for your institution type. You can preview it live before applying.</p>

                            <div className="flex flex-col sm:flex-row gap-3 justify-center items-center">

                              {formTemplates.map((tpl) => (

                                <button

                                  key={tpl.id}

                                  onClick={() => { setSelectedTemplateId(tpl.id); setShowTemplateModal(true); }}

                                  className="flex items-center gap-2 px-5 py-3 rounded-2xl bg-white border-2 border-purple-100 hover:border-purple-400 hover:shadow-lg hover:shadow-purple-100 transition-all group"

                                >

                                  <span className="text-xl">{tpl.icon}</span>

                                  <div className="text-left">

                                    <p className="text-xs font-black text-gray-800 group-hover:text-purple-700 leading-tight">{tpl.name.split(" ")[0]} {tpl.name.split(" ")[1]}</p>

                                    <p className="text-[10px] text-gray-400 leading-tight">Preview & Apply</p>

                                  </div>

                                </button>

                              ))}

                            </div>

                          </div>

                        </div>

                      ) : (

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pb-8">

                          {formBuilderFields.map((field, index) => (

                            <div

                              key={field.id}

                              draggable

                              onDragStart={(e) => handleFormBuilderDragStart(e, index)}

                              onDragOver={handleFormBuilderDragOver}

                              onDrop={(e) => handleFormBuilderDrop(e, index)}

                              className="group bg-white p-3 rounded-2xl border-2 border-gray-100 hover:border-purple-300 hover:bg-purple-50/10 cursor-grab active:cursor-grabbing active:scale-[0.98] transition-all shadow-sm hover:shadow-lg relative"

                            >

                              <div className="flex gap-3 items-start">

                                {/* Drag Handle & Grip Icon */}

                                <div className="flex items-center gap-1 shrink-0 mt-2">

                                  <div className="text-gray-300 group-hover:text-purple-400 transition-colors font-bold text-xs select-none">

                                    ⋮⋮

                                  </div>

                                  <div className="flex flex-col gap-0.5">

                                    <button

                                      disabled={index === 0}

                                      type="button"

                                      onClick={() => {

                                        const updated = [...formBuilderFields];

                                        [updated[index], updated[index - 1]] = [updated[index - 1], updated[index]];

                                        handleUpdateFormBuilder(updated);

                                      }}

                                      className="p-1 hover:bg-gray-100 rounded text-gray-400 disabled:opacity-10 transition-colors"

                                    >

                                      <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 15l7-7 7 7" /></svg>

                                    </button>

                                    <button

                                      disabled={index === formBuilderFields.length - 1}

                                      type="button"

                                      onClick={() => {

                                        const updated = [...formBuilderFields];

                                        [updated[index], updated[index + 1]] = [updated[index + 1], updated[index]];

                                        handleUpdateFormBuilder(updated);

                                      }}

                                      className="p-1 hover:bg-gray-100 rounded text-gray-400 disabled:opacity-10 transition-colors"

                                    >

                                      <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M19 9l-7 7-7-7" /></svg>

                                    </button>

                                  </div>

                                </div>



                                {/* Label Editor */}

                                <div className="flex-1 min-w-0">

                                  <input

                                    type="text"

                                    value={field.label}

                                    onChange={(e) => {

                                      const updated = [...formBuilderFields];

                                      updated[index] = { ...updated[index], label: e.target.value };

                                      setFormBuilderFields(updated);

                                    }}

                                    onBlur={(e) => {

                                      // Trigger modal only on blur (finish editing)

                                      const updated = [...formBuilderFields];

                                      updated[index] = { ...updated[index], label: e.target.value };

                                      handleUpdateFormBuilder(updated);

                                    }}

                                    id={`field-label-${field.id}`}

                                    className="w-full bg-transparent border-none focus:ring-2 focus:ring-indigo-100 rounded focus:bg-white px-1 -ml-1 text-[11px] font-black text-gray-900 placeholder:text-gray-300 uppercase tracking-tight transition-all"

                                    placeholder="Enter Field Label"

                                  />

                                  <div className="flex items-center gap-1.5 mt-0.5">

                                    <span className="text-[8px] font-bold text-gray-400 uppercase tracking-widest">{field.type}</span>

                                    <span className="w-0.5 h-0.5 rounded-full bg-gray-200"></span>

                                    <span className="text-[8px] font-bold text-gray-400 uppercase tracking-widest">{field.section || "DEFAULT"}</span>

                                  </div>

                                </div>



                                {/* Configuration Toggles */}

                                <div className="flex items-center gap-1 shrink-0">

                                  <button

                                    onClick={() => {

                                      const updated = [...formBuilderFields];

                                      updated[index].visible = !updated[index].visible;

                                      handleUpdateFormBuilder(updated);

                                    }}

                                    className={`px-2 py-1 rounded-lg text-[7px] font-black uppercase tracking-widest transition-all ${field.visible

                                      ? "bg-green-500 text-white shadow-sm"

                                      : "bg-gray-100 text-gray-400"

                                      }`}

                                  >

                                    {field.visible ? "VISIBLE" : "HIDDEN"}

                                  </button>

                                  <button

                                    onClick={() => {

                                      const labelInput = document.getElementById(`field-label-${field.id}`);

                                      if (labelInput) labelInput.focus();

                                    }}

                                    title="Edit Field Label"

                                    className="p-1.5 text-gray-300 hover:text-indigo-500 transition-colors opacity-100 sm:opacity-0 sm:group-hover:opacity-100"

                                  >

                                    <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" /></svg>

                                  </button>

                                  <button

                                    onClick={() => {

                                      const updated = [...formBuilderFields];

                                      updated[index].required = !updated[index].required;

                                      handleUpdateFormBuilder(updated);

                                    }}

                                    className={`px-2 py-1 rounded-lg text-[7px] font-black uppercase tracking-widest transition-all ${field.required

                                      ? "bg-amber-500 text-white shadow-sm"

                                      : "bg-gray-100 text-gray-400"

                                      }`}

                                  >

                                    {field.required ? "REQUIRED" : "OPTIONAL"}

                                  </button>

                                  <button

                                    onClick={() => {

                                      const duplicatedField = {

                                        ...field,

                                        id: `${field.id}_copy_${Date.now()}`,

                                        label: `${field.label} (Copy)`

                                      };

                                      const updated = [...formBuilderFields];

                                      updated.splice(index + 1, 0, duplicatedField);

                                      handleUpdateFormBuilder(updated);

                                    }}

                                    title="Duplicate Field"

                                    className="p-1.5 text-gray-300 hover:text-blue-500 transition-colors opacity-100 sm:opacity-0 sm:group-hover:opacity-100"

                                  >

                                    <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M8 7v8a2 2 0 002 2h6M8 7V5a2 2 0 012-2h4.586a1 1 0 01.707.293l4.414 4.414a1 1 0 01.293.707V15a2 2 0 01-2 2h-2M8 7H6a2 2 0 00-2 2v10a2 2 0 002 2h8a2 2 0 002-2v-2" /></svg>

                                  </button>

                                  <button

                                    onClick={async () => {

                                      if (await showConfirm(`Delete field "${field.label}"?`)) {

                                        const updated = formBuilderFields.filter((_, i) => i !== index);

                                        handleUpdateFormBuilder(updated);

                                      }

                                    }}

                                    className="p-1.5 text-gray-300 hover:text-red-500 transition-colors opacity-100 sm:opacity-0 sm:group-hover:opacity-100"

                                  >

                                    <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-4v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>

                                  </button>

                                </div>

                              </div>



                              {/* Additional Settings */}

                              <div className="mt-2 pt-2 border-t border-gray-50 flex flex-wrap gap-3 items-center">

                                <div className="flex items-center gap-1.5">

                                  <label className="text-[7px] font-black text-gray-400 uppercase tracking-widest">Type:</label>

                                  <select

                                    value={field.type}

                                    onChange={(e) => {

                                      const updated = [...formBuilderFields];

                                      updated[index].type = e.target.value;

                                      handleUpdateFormBuilder(updated);

                                    }}

                                    className="text-[8px] font-bold bg-transparent border-none p-0 focus:ring-0 text-purple-600 uppercase"

                                  >

                                    <option value="text">Short Text</option>

                                    <option value="textarea">Long Text</option>

                                    <option value="select">Dropdown</option>

                                    <option value="date">Date Picker</option>

                                    <option value="tel">Phone No</option>

                                    <option value="image">Profile Photo/Image</option>

                                  </select>

                                </div>

                                <div className="flex items-center gap-1.5">

                                  <label className="text-[7px] font-black text-gray-400 uppercase tracking-widest">Section:</label>

                                  <select

                                    value={field.section || "DEFAULT"}

                                    onChange={(e) => {

                                      const updated = [...formBuilderFields];

                                      updated[index].section = e.target.value;

                                      handleUpdateFormBuilder(updated);

                                    }}

                                    className="text-[8px] font-bold bg-transparent border-none p-0 focus:ring-0 text-indigo-600 uppercase"

                                  >

                                    <option value="Personal">Personal</option>

                                    <option value="Academic">Academic</option>

                                    <option value="Guardian">Guardian</option>

                                    <option value="Address">Address</option>

                                    <option value="Other">Other</option>

                                  </select>

                                </div>

                                {field.type === "select" && (

                                  <div className="flex items-center gap-1 bg-gray-50 px-1.5 py-0.5 rounded-md">

                                    <span className="text-[7px] font-black text-gray-400 uppercase tracking-widest">Options:</span>

                                    <button

                                      onClick={async () => {

                                        const currentOptions = field.options?.join(", ") || "";

                                        const opt = await showPrompt("Enter options separated by comma:", currentOptions);

                                        if (opt !== null) {

                                          const updated = [...formBuilderFields];

                                          updated[index].options = opt.split(",").map(o => o.trim()).filter(o => o !== "");

                                          handleUpdateFormBuilder(updated);

                                        }

                                      }}

                                      className="text-[8px] font-black text-blue-600 uppercase hover:underline"

                                    >

                                      {field.options?.length || 0} EDIT

                                    </button>

                                  </div>

                                )}

                              </div>

                            </div>

                          ))}

                        </div>

                      )}



                      {formBuilderFields.length > 0 && (

                        <div className="mt-8 pt-6 border-t border-dashed border-gray-100 flex items-center justify-center opacity-0 h-0 overflow-hidden pointer-events-none">

                          {/* Hidden anchor for the footer button if needed, but we'll just remove it from here */}

                        </div>

                      )}

                    </div>

                  </div>

                )}



                {activeSettingsTab === "notification" && (

                  <div className="space-y-4 sm:space-y-6 animate-in fade-in duration-300">

                    <div className="bg-indigo-50 border-2 border-indigo-100 p-3 sm:p-4 rounded-2xl flex items-start gap-3 sm:gap-4">

                      <span className="text-lg sm:text-2xl">🔔</span>

                      <div className="flex-1">

                        <h4 className="text-xs sm:text-sm font-bold text-indigo-900">Web Push Notifications</h4>

                        <p className="text-[10px] sm:text-xs text-indigo-700 font-medium mt-0.5">Configure which instant lockscreen alerts are sent to parents, students, wardens, and deans.</p>

                      </div>

                    </div>



                    <div className="space-y-4 sm:space-y-6">

                      {/* Parent Alerts */}

                      <div className="sm:bg-gray-50/50 sm:p-4 sm:rounded-[20px] sm:border sm:border-gray-100 space-y-1.5 sm:space-y-3">

                        <h4 className="text-[9.5px] sm:text-[10px] font-bold text-slate-500 px-0.5 sm:px-1">Parent Alerts</h4>

                        <div className="grid grid-cols-2 gap-2 sm:gap-3">

                          <div className="bg-white p-2 sm:p-3.5 rounded-xl sm:rounded-2xl border sm:border-2 border-slate-100 flex items-center justify-between shadow-sm hover:border-indigo-100 transition-all gap-1.5 sm:gap-2">

                            <div className="flex-1 min-w-0 pr-1">

                              <h3 className="text-[10px] sm:text-xs font-bold text-slate-900 leading-tight line-clamp-2">Night Attendance Absentee Alert</h3>

                              <p className="hidden sm:block text-[9px] sm:text-[10px] text-slate-500 font-normal mt-0.5 leading-tight">Vibrate & sound parents when a student misses night curfew</p>

                            </div>

                            <label className="relative inline-flex items-center cursor-pointer shrink-0 scale-75 sm:scale-100 origin-right">

                              <input

                                type="checkbox"

                                checked={notificationSettings.parentNightAbsent !== false}

                                onChange={(e) => handleToggleNotificationSetting('parentNightAbsent', e.target.checked)}

                                className="sr-only peer"

                              />

                              <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-indigo-600"></div>

                            </label>

                          </div>



                          <div className="bg-white p-2 sm:p-3.5 rounded-xl sm:rounded-2xl border sm:border-2 border-slate-100 flex items-center justify-between shadow-sm hover:border-indigo-100 transition-all gap-1.5 sm:gap-2">

                            <div className="flex-1 min-w-0 pr-1">

                              <h3 className="text-[10px] sm:text-xs font-bold text-slate-900 leading-tight line-clamp-2">Gate Scan Entry/Exit Alerts</h3>

                              <p className="hidden sm:block text-[9px] sm:text-[10px] text-slate-500 font-normal mt-0.5 leading-tight">Instant push notification when student checks out or checks in at the gate</p>

                            </div>

                            <label className="relative inline-flex items-center cursor-pointer shrink-0 scale-75 sm:scale-100 origin-right">

                              <input

                                type="checkbox"

                                checked={notificationSettings.parentScanInOut !== false}

                                onChange={(e) => handleToggleNotificationSetting('parentScanInOut', e.target.checked)}

                                className="sr-only peer"

                              />

                              <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-indigo-600"></div>

                            </label>

                          </div>



                          <div className="bg-white p-2 sm:p-3.5 rounded-xl sm:rounded-2xl border sm:border-2 border-slate-100 flex items-center justify-between shadow-sm hover:border-indigo-100 transition-all gap-1.5 sm:gap-2">

                            <div className="flex-1 min-w-0 pr-1">

                              <h3 className="text-[10px] sm:text-xs font-bold text-slate-900 leading-tight line-clamp-2">Gatepass / Leave Decisions</h3>

                              <p className="hidden sm:block text-[9px] sm:text-[10px] text-slate-500 font-normal mt-0.5 leading-tight">Notify parents immediately upon approval/rejection of out-pass requests</p>

                            </div>

                            <label className="relative inline-flex items-center cursor-pointer shrink-0 scale-75 sm:scale-100 origin-right">

                              <input

                                type="checkbox"

                                checked={notificationSettings.parentLeaveApproval !== false}

                                onChange={(e) => handleToggleNotificationSetting('parentLeaveApproval', e.target.checked)}

                                className="sr-only peer"

                              />

                              <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-indigo-600"></div>

                            </label>

                          </div>



                          <div className="bg-white p-2 sm:p-3.5 rounded-xl sm:rounded-2xl border sm:border-2 border-slate-100 flex items-center justify-between shadow-sm hover:border-indigo-100 transition-all gap-1.5 sm:gap-2">

                            <div className="flex-1 min-w-0 pr-1">

                              <h3 className="text-[10px] sm:text-xs font-bold text-slate-900 leading-tight line-clamp-2">Outing Overdue Alerts</h3>

                              <p className="hidden sm:block text-[9px] sm:text-[10px] text-slate-500 font-normal mt-0.5 leading-tight">Notify parents when their ward has not returned before grace period expires</p>

                            </div>

                            <label className="relative inline-flex items-center cursor-pointer shrink-0 scale-75 sm:scale-100 origin-right">

                              <input

                                type="checkbox"

                                checked={notificationSettings.parentOutingOverdue !== false}

                                onChange={(e) => handleToggleNotificationSetting('parentOutingOverdue', e.target.checked)}

                                className="sr-only peer"

                              />

                              <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-indigo-600"></div>

                            </label>

                          </div>

                        </div>

                      </div>



                      {/* Student Alerts */}

                      <div className="sm:bg-gray-50/50 sm:p-4 sm:rounded-[20px] sm:border sm:border-gray-100 space-y-1.5 sm:space-y-3">

                        <h4 className="text-[9.5px] sm:text-[10px] font-bold text-slate-500 px-0.5 sm:px-1">Student Alerts</h4>

                        <div className="grid grid-cols-2 gap-2 sm:gap-3">

                          <div className="bg-white p-2 sm:p-3.5 rounded-xl sm:rounded-2xl border sm:border-2 border-slate-100 flex items-center justify-between shadow-sm hover:border-indigo-100 transition-all gap-1.5 sm:gap-2">

                            <div className="flex-1 min-w-0 pr-1">

                              <h3 className="text-[10px] sm:text-xs font-bold text-slate-900 leading-tight line-clamp-2">Gatepass Approval Alerts</h3>

                              <p className="hidden sm:block text-[9px] sm:text-[10px] text-slate-500 font-normal mt-0.5 leading-tight">Push updates directly to student when leave is approved/rejected</p>

                            </div>

                            <label className="relative inline-flex items-center cursor-pointer shrink-0 scale-75 sm:scale-100 origin-right">

                              <input

                                type="checkbox"

                                checked={notificationSettings.studentLeaveStatus !== false}

                                onChange={(e) => handleToggleNotificationSetting('studentLeaveStatus', e.target.checked)}

                                className="sr-only peer"

                              />

                              <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-indigo-600"></div>

                            </label>

                          </div>



                          <div className="bg-white p-2 sm:p-3.5 rounded-xl sm:rounded-2xl border sm:border-2 border-slate-100 flex items-center justify-between shadow-sm hover:border-indigo-100 transition-all gap-1.5 sm:gap-2">

                            <div className="flex-1 min-w-0 pr-1">

                              <h3 className="text-[10px] sm:text-xs font-bold text-slate-900 leading-tight line-clamp-2">Curfew Attendance Reminders</h3>

                              <p className="hidden sm:block text-[9px] sm:text-[10px] text-slate-500 font-normal mt-0.5 leading-tight">Daily background reminder to mark attendance before curfew hour closes</p>

                            </div>

                            <label className="relative inline-flex items-center cursor-pointer shrink-0 scale-75 sm:scale-100 origin-right">

                              <input

                                type="checkbox"

                                checked={notificationSettings.studentAttendanceReminder !== false}

                                onChange={(e) => handleToggleNotificationSetting('studentAttendanceReminder', e.target.checked)}

                                className="sr-only peer"

                              />

                              <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-indigo-600"></div>

                            </label>

                          </div>



                          <div className="bg-white p-2 sm:p-3.5 rounded-xl sm:rounded-2xl border sm:border-2 border-slate-100 flex items-center justify-between shadow-sm hover:border-indigo-100 transition-all gap-1.5 sm:gap-2">

                            <div className="flex-1 min-w-0 pr-1">

                              <h3 className="text-[10px] sm:text-xs font-bold text-slate-900 leading-tight line-clamp-2">Payment & Fee Verification</h3>

                              <p className="hidden sm:block text-[9px] sm:text-[10px] text-slate-500 font-normal mt-0.5 leading-tight">Instant push notification when student bill or fee payment is verified</p>

                            </div>

                            <label className="relative inline-flex items-center cursor-pointer shrink-0 scale-75 sm:scale-100 origin-right">

                              <input

                                type="checkbox"

                                checked={notificationSettings.paymentVerified !== false}

                                onChange={(e) => handleToggleNotificationSetting('paymentVerified', e.target.checked)}

                                className="sr-only peer"

                              />

                              <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-indigo-600"></div>

                            </label>

                          </div>



                          <div className="bg-white p-2 sm:p-3.5 rounded-xl sm:rounded-2xl border sm:border-2 border-slate-100 flex items-center justify-between shadow-sm hover:border-indigo-100 transition-all gap-1.5 sm:gap-2">

                            <div className="flex-1 min-w-0 pr-1">

                              <h3 className="text-[10px] sm:text-xs font-bold text-slate-900 leading-tight line-clamp-2">Parent Video Consent Required</h3>

                              <p className="hidden sm:block text-[9px] sm:text-[10px] text-slate-500 font-normal mt-0.5 leading-tight">Notify student when an applied leave is awaiting parent video upload</p>

                            </div>

                            <label className="relative inline-flex items-center cursor-pointer shrink-0 scale-75 sm:scale-100 origin-right">

                              <input

                                type="checkbox"

                                checked={notificationSettings.studentConsentRequired !== false}

                                onChange={(e) => handleToggleNotificationSetting('studentConsentRequired', e.target.checked)}

                                className="sr-only peer"

                              />

                              <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-indigo-600"></div>

                            </label>

                          </div>

                        </div>

                      </div>



                      {/* Warden Alerts */}

                      <div className="sm:bg-gray-50/50 sm:p-4 sm:rounded-[20px] sm:border sm:border-gray-100 space-y-1.5 sm:space-y-3">

                        <h4 className="text-[9.5px] sm:text-[10px] font-bold text-slate-500 px-0.5 sm:px-1">Warden Alerts</h4>

                        <div className="grid grid-cols-2 gap-2 sm:gap-3">

                          <div className="bg-white p-2 sm:p-3.5 rounded-xl sm:rounded-2xl border sm:border-2 border-slate-100 flex items-center justify-between shadow-sm hover:border-indigo-100 transition-all gap-1.5 sm:gap-2">

                            <div className="flex-1 min-w-0 pr-1">

                              <h3 className="text-[10px] sm:text-xs font-bold text-slate-900 leading-tight line-clamp-2">New Leave Request Alerts</h3>

                              <p className="hidden sm:block text-[9px] sm:text-[10px] text-slate-500 font-normal mt-0.5 leading-tight">Notify wardens instantly when a student submits a new gatepass request</p>

                            </div>

                            <label className="relative inline-flex items-center cursor-pointer shrink-0 scale-75 sm:scale-100 origin-right">

                              <input

                                type="checkbox"

                                checked={notificationSettings.wardenNewLeaveRequest !== false}

                                onChange={(e) => handleToggleNotificationSetting('wardenNewLeaveRequest', e.target.checked)}

                                className="sr-only peer"

                              />

                              <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-indigo-600"></div>

                            </label>

                          </div>



                          <div className="bg-white p-2 sm:p-3.5 rounded-xl sm:rounded-2xl border sm:border-2 border-slate-100 flex items-center justify-between shadow-sm hover:border-indigo-100 transition-all gap-1.5 sm:gap-2">

                            <div className="flex-1 min-w-0 pr-1">

                              <h3 className="text-[10px] sm:text-xs font-bold text-slate-900 leading-tight line-clamp-2">Parent Video Consent Uploads</h3>

                              <p className="hidden sm:block text-[9px] sm:text-[10px] text-slate-500 font-normal mt-0.5 leading-tight">Notify wardens when a parent uploads video approval for student leave</p>

                            </div>

                            <label className="relative inline-flex items-center cursor-pointer shrink-0 scale-75 sm:scale-100 origin-right">

                              <input

                                type="checkbox"

                                checked={notificationSettings.wardenParentConsent !== false}

                                onChange={(e) => handleToggleNotificationSetting('wardenParentConsent', e.target.checked)}

                                className="sr-only peer"

                              />

                              <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-indigo-600"></div>

                            </label>

                          </div>



                          <div className="bg-white p-2 sm:p-3.5 rounded-xl sm:rounded-2xl border sm:border-2 border-slate-100 flex items-center justify-between shadow-sm hover:border-indigo-100 transition-all gap-1.5 sm:gap-2">

                            <div className="flex-1 min-w-0 pr-1">

                              <h3 className="text-[10px] sm:text-xs font-bold text-slate-900 leading-tight line-clamp-2">Outing Overdue Alerts</h3>

                              <p className="hidden sm:block text-[9px] sm:text-[10px] text-slate-500 font-normal mt-0.5 leading-tight">Notify wardens when a student from their hostel has not returned on time</p>

                            </div>

                            <label className="relative inline-flex items-center cursor-pointer shrink-0 scale-75 sm:scale-100 origin-right">

                              <input

                                type="checkbox"

                                checked={notificationSettings.wardenOutingOverdue !== false}

                                onChange={(e) => handleToggleNotificationSetting('wardenOutingOverdue', e.target.checked)}

                                className="sr-only peer"

                              />

                              <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-indigo-600"></div>

                            </label>

                          </div>



                          <div className="bg-white p-2 sm:p-3.5 rounded-xl sm:rounded-2xl border sm:border-2 border-slate-100 flex items-center justify-between shadow-sm hover:border-indigo-100 transition-all gap-1.5 sm:gap-2">

                            <div className="flex-1 min-w-0 pr-1">

                              <h3 className="text-[10px] sm:text-xs font-bold text-slate-900 leading-tight line-clamp-2">Emergency Scan Failure Alerts</h3>

                              <p className="hidden sm:block text-[9px] sm:text-[10px] text-slate-500 font-normal mt-0.5 leading-tight">Push alert when device locks out or checks in with GPS/biometric failures</p>

                            </div>

                            <label className="relative inline-flex items-center cursor-pointer shrink-0 scale-75 sm:scale-100 origin-right">

                              <input

                                type="checkbox"

                                checked={notificationSettings.wardenScanFailure !== false}

                                onChange={(e) => handleToggleNotificationSetting('wardenScanFailure', e.target.checked)}

                                className="sr-only peer"

                              />

                              <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-indigo-600"></div>

                            </label>

                          </div>

                        </div>

                      </div>



                      {/* Dean & Admin Alerts */}

                      <div className="sm:bg-gray-50/50 sm:p-4 sm:rounded-[20px] sm:border sm:border-gray-100 space-y-1.5 sm:space-y-3">

                        <h4 className="text-[9.5px] sm:text-[10px] font-bold text-slate-500 px-0.5 sm:px-1">Dean & Super Admin Alerts</h4>

                        <div className="grid grid-cols-2 gap-2 sm:gap-3">

                          {/* Dean Leave Request */}

                          <div className="bg-white p-2 sm:p-3.5 rounded-xl sm:rounded-2xl border sm:border-2 border-slate-100 flex items-center justify-between shadow-sm hover:border-indigo-100 transition-all gap-1.5 sm:gap-2">

                            <div className="flex-1 min-w-0 pr-1">

                              <h3 className="text-[10px] sm:text-xs font-bold text-slate-900 leading-tight line-clamp-2">New Leave Request Alerts</h3>

                              <p className="hidden sm:block text-[9px] sm:text-[10px] text-slate-500 font-normal mt-0.5 leading-tight">Notify deans instantly when out-of-station or vacation leave is submitted</p>

                            </div>

                            <label className="relative inline-flex items-center cursor-pointer shrink-0 scale-75 sm:scale-100 origin-right">

                              <input

                                type="checkbox"

                                checked={notificationSettings.deanLeaveRequest !== false}

                                onChange={(e) => handleToggleNotificationSetting('deanLeaveRequest', e.target.checked)}

                                className="sr-only peer"

                              />

                              <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-indigo-600"></div>

                            </label>

                          </div>



                          {/* Dean Parent Video Upload */}

                          <div className="bg-white p-2 sm:p-3.5 rounded-xl sm:rounded-2xl border sm:border-2 border-slate-100 flex items-center justify-between shadow-sm hover:border-indigo-100 transition-all gap-1.5 sm:gap-2">

                            <div className="flex-1 min-w-0 pr-1">

                              <h3 className="text-[10px] sm:text-xs font-bold text-slate-900 leading-tight line-clamp-2">Parent Video Consent Uploads</h3>

                              <p className="hidden sm:block text-[9px] sm:text-[10px] text-slate-500 font-normal mt-0.5 leading-tight">Notify deans with direct link to watch parent consent videos</p>

                            </div>

                            <label className="relative inline-flex items-center cursor-pointer shrink-0 scale-75 sm:scale-100 origin-right">

                              <input

                                type="checkbox"

                                checked={notificationSettings.deanParentConsent !== false}

                                onChange={(e) => handleToggleNotificationSetting('deanParentConsent', e.target.checked)}

                                className="sr-only peer"

                              />

                              <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-indigo-600"></div>

                            </label>

                          </div>



                          {/* Dean Security Alert */}

                          <div className="bg-white p-2 sm:p-3.5 rounded-xl sm:rounded-2xl border sm:border-2 border-slate-100 flex items-center justify-between shadow-sm hover:border-indigo-100 transition-all gap-1.5 sm:gap-2">

                            <div className="flex-1 min-w-0 pr-1">

                              <h3 className="text-[10px] sm:text-xs font-bold text-slate-900 leading-tight line-clamp-2">High Security & Lockout Alerts</h3>

                              <p className="hidden sm:block text-[9px] sm:text-[10px] text-slate-500 font-normal mt-0.5 leading-tight">Notify deans instantly upon student device resets or locks</p>

                            </div>

                            <label className="relative inline-flex items-center cursor-pointer shrink-0 scale-75 sm:scale-100 origin-right">

                              <input

                                type="checkbox"

                                checked={notificationSettings.deanSecurityAlert !== false}

                                onChange={(e) => handleToggleNotificationSetting('deanSecurityAlert', e.target.checked)}

                                className="sr-only peer"

                              />

                              <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-indigo-600"></div>

                            </label>

                          </div>



                          {/* Dean Outing Overdue */}

                          <div className="bg-white p-2 sm:p-3.5 rounded-xl sm:rounded-2xl border sm:border-2 border-slate-100 flex items-center justify-between shadow-sm hover:border-indigo-100 transition-all gap-1.5 sm:gap-2">

                            <div className="flex-1 min-w-0 pr-1">

                              <h3 className="text-[10px] sm:text-xs font-bold text-slate-900 leading-tight line-clamp-2">Critical Outing Overdue Alerts</h3>

                              <p className="hidden sm:block text-[9px] sm:text-[10px] text-slate-500 font-normal mt-0.5 leading-tight">Notify deans when students exceed critical curfew cutoff limits</p>

                            </div>

                            <label className="relative inline-flex items-center cursor-pointer shrink-0 scale-75 sm:scale-100 origin-right">

                              <input

                                type="checkbox"

                                checked={notificationSettings.deanOutingOverdue !== false}

                                onChange={(e) => handleToggleNotificationSetting('deanOutingOverdue', e.target.checked)}

                                className="sr-only peer"

                              />

                              <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-indigo-600"></div>

                            </label>

                          </div>

                        </div>

                      </div>

                    </div>

                  </div>

                )}



                {activeSettingsTab === "system" && (

                  <div className="space-y-3.5 sm:space-y-6">

                    <div className="bg-slate-50 border border-slate-200/80 px-3 py-2 sm:px-4 sm:py-2.5 rounded-xl sm:rounded-2xl flex items-center gap-2.5 sm:gap-3">

                      <span className="text-sm sm:text-base leading-none">⚙️</span>

                      <p className="text-[9.5px] sm:text-xs text-slate-800 font-medium leading-tight">

                        Global system controls. Manage student access and payments here.

                      </p>

                    </div>



                    <div className="grid grid-cols-2 gap-2 sm:gap-4">

                      <button

                        onClick={() => handleBulkProfileLock(true)}

                        disabled={isUpdatingSettings}

                        className="flex flex-col items-center justify-center gap-1 sm:gap-1.5 p-2 sm:p-3.5 bg-red-50 text-red-700 border-2 border-red-100 rounded-xl sm:rounded-2xl hover:bg-red-100 transition-all font-bold text-[8.5px] sm:text-xs shadow-sm hover:shadow-md disabled:opacity-50 group text-center"

                      >

                        <div className="p-1.5 sm:p-2 bg-red-200/80 rounded-full text-red-700 group-hover:scale-110 transition-transform shadow-sm">

                          <svg className="w-3.5 h-3.5 sm:w-5 sm:h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" /></svg>

                        </div>

                        <span className="leading-tight">Lock All Profiles for Students</span>

                        <span className="hidden sm:block text-[8px] text-red-500/70 font-medium normal-case mt-0.5">Prevents all students from editing their profiles</span>

                      </button>

                      <button

                        onClick={() => handleBulkProfileLock(false)}

                        disabled={isUpdatingSettings}

                        className="flex flex-col items-center justify-center gap-1 sm:gap-1.5 p-2 sm:p-3.5 bg-blue-50 text-blue-700 border-2 border-blue-100 rounded-xl sm:rounded-2xl hover:bg-blue-100 transition-all font-bold text-[8.5px] sm:text-xs shadow-sm hover:shadow-md disabled:opacity-50 group text-center"

                      >

                        <div className="p-1.5 sm:p-2 bg-blue-200/80 rounded-full text-blue-700 group-hover:scale-110 transition-transform shadow-sm">

                          <svg className="w-3.5 h-3.5 sm:w-5 sm:h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M8 11V7a4 4 0 118 0m-4 8v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2z" /></svg>

                        </div>

                        <span className="leading-tight">Unlock All Profiles for Students</span>

                        <span className="hidden sm:block text-[8px] text-blue-500/70 font-medium normal-case mt-0.5">Allows students to update their details</span>

                      </button>

                    </div>



                    <div className="w-full h-0.5 bg-gray-100/50 my-2"></div>



                    {/* Developer Settings Toggles */}

                    <div className="space-y-3">

                      {/* Pair 1: Overlap Radii & Filter List (Side-by-Side on Mobile & Desktop) */}

                      <div className="grid grid-cols-2 gap-1.5 sm:gap-3">

                        {/* Slightly Overlap the Radii */}

                        <div className="bg-white p-2 sm:p-3.5 rounded-xl sm:rounded-2xl border sm:border-2 border-slate-100 flex items-center justify-between gap-1 sm:gap-2 shadow-sm hover:border-indigo-100 transition-all min-w-0">

                          <div className="flex items-center gap-1.5 sm:gap-2.5 min-w-0">

                            <div className="p-1 sm:p-2 bg-indigo-50 rounded-lg text-indigo-600 shrink-0">

                              <svg className="w-3.5 h-3.5 sm:w-5 sm:h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" /></svg>

                            </div>

                            <div className="min-w-0">

                              <h3 className="text-[9.5px] sm:text-xs font-bold text-slate-900 leading-tight line-clamp-2">Slightly Overlap Radii</h3>

                              <p className="hidden sm:block text-[8.5px] sm:text-[9.5px] text-slate-500 font-medium leading-tight truncate mt-0.5">GPS jitter (+20m offset)</p>

                            </div>

                          </div>

                          <label className="relative inline-flex items-center cursor-pointer shrink-0 scale-75 sm:scale-100 origin-right">

                            <input

                              type="checkbox"

                              checked={overlapRadius}

                              onChange={(e) => handleToggleDeveloperSetting('overlapRadius', e.target.checked)}

                              className="sr-only peer"

                            />

                            <div className="w-9 sm:w-10 h-5 sm:h-5.5 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-4 after:w-4 sm:after:h-4.5 sm:after:w-4.5 after:transition-all peer-checked:bg-indigo-600"></div>

                          </label>

                        </div>



                        {/* Filter the List */}

                        <div className="bg-white p-2 sm:p-3.5 rounded-xl sm:rounded-2xl border sm:border-2 border-slate-100 flex items-center justify-between gap-1 sm:gap-2 shadow-sm hover:border-purple-100 transition-all min-w-0">

                          <div className="flex items-center gap-1.5 sm:gap-2.5 min-w-0">

                            <div className="p-1 sm:p-2 bg-purple-50 rounded-lg text-purple-600 shrink-0">

                              <svg className="w-3.5 h-3.5 sm:w-5 sm:h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.293A1 1 0 013 6.586V4z" /></svg>

                            </div>

                            <div className="min-w-0">

                              <h3 className="text-[9.5px] sm:text-xs font-bold text-slate-900 leading-tight line-clamp-2">Filter the List</h3>

                              <p className="hidden sm:block text-[8.5px] sm:text-[9.5px] text-slate-500 font-medium leading-tight truncate mt-0.5">Prioritize assigned hostel</p>

                            </div>

                          </div>

                          <label className="relative inline-flex items-center cursor-pointer shrink-0 scale-75 sm:scale-100 origin-right">

                            <input

                              type="checkbox"

                              checked={prioritizeAssignedHostel}

                              onChange={(e) => handleToggleDeveloperSetting('prioritizeAssignedHostel', e.target.checked)}

                              className="sr-only peer"

                            />

                            <div className="w-9 sm:w-10 h-5 sm:h-5.5 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-4 after:w-4 sm:after:h-4.5 sm:after:w-4.5 after:transition-all peer-checked:bg-purple-600"></div>

                          </label>

                        </div>

                      </div>



                      {/* Manual Attendance Mode (Full Width) */}

                      <div className="bg-white p-2.5 sm:p-4 rounded-xl sm:rounded-2xl border sm:border-2 border-slate-100 flex items-center justify-between shadow-sm hover:border-green-100 transition-all gap-2">

                        <div className="flex items-center gap-2 sm:gap-3 min-w-0">

                          <div className="p-1 sm:p-2 bg-green-50 rounded-lg text-green-600 shrink-0">

                            <svg className="w-3.5 h-3.5 sm:w-5 sm:h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" /></svg>

                          </div>

                          <div className="min-w-0">

                            <h3 className="text-[10px] sm:text-sm font-bold text-slate-900 leading-tight">Manual Attendance Mode</h3>

                            <p className="hidden sm:block text-[9px] sm:text-[10px] text-slate-500 font-medium mt-0.5">Enable warden to manually mark attendance toolbar</p>

                          </div>

                        </div>

                        <label className="relative inline-flex items-center cursor-pointer shrink-0 scale-75 sm:scale-100 origin-right">

                          <input

                            type="checkbox"

                            checked={enableManualAttendance}

                            onChange={(e) => handleToggleDeveloperSetting('enableManualAttendance', e.target.checked)}

                            className="sr-only peer"

                          />

                          <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-green-600"></div>

                        </label>

                      </div>

                      {/* WiFi IP Whitelist Management */}

                      <div className="bg-white p-4 sm:p-6 rounded-2xl border-2 border-amber-100 shadow-sm hover:border-amber-200 transition-all space-y-4">

                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4">

                          <div className="flex items-center gap-3">

                            <div className="p-2 bg-amber-50 rounded-lg text-amber-600 font-bold text-sm sm:text-base">📶</div>

                            <div>

                              <h3 className="text-xs sm:text-sm font-bold text-slate-900">Campus WiFi IP Whitelist</h3>

                              <p className="hidden sm:block text-[9px] sm:text-[10px] text-slate-500 font-medium mt-0.5">Enable 100% reliable tracking via Network IP</p>

                            </div>

                          </div>

                          <div className="grid grid-cols-3 gap-1.5 sm:gap-2.5 w-full sm:w-auto items-center">

                            <button

                              onClick={async () => {

                                const bssid = await showPrompt("Enter WIFI BSSID (e.g. 64:29:43:bb:78:60):");

                                if (!bssid) return; // User cancelled

                                const name = await showPrompt("Enter Label (e.g. Campus Area WiFi):");

                                if (bssid && name) {

                                  // Save as a BSSID entry (using the bssids array format)

                                  const updated = [...wifiWhitelist, { name, bssids: [bssid.trim().toLowerCase()] }];

                                  setWifiWhitelist(updated);

                                  handleUpdateSettings({ wifiWhitelist: updated });

                                }

                              }}

                              className="px-1.5 py-2 sm:px-3.5 sm:py-2.5 bg-amber-600 text-white rounded-xl text-[9.5px] xs:text-[10.5px] sm:text-xs font-bold hover:bg-amber-700 transition-all opacity-100 cursor-pointer text-center flex items-center justify-center min-h-[38px] sm:min-h-[40px] leading-tight whitespace-nowrap shadow-sm"

                            >

                              + Add BSSID

                            </button>

                            <button

                              onClick={async () => {

                                const ipVal = await showPrompt("Enter Campus Network Public IP (e.g. 115.243.80.12):");

                                if (!ipVal) return; // User cancelled

                                const name = await showPrompt("Enter Label (e.g. College Main Router IP):");

                                if (ipVal && name) {

                                  // Save as an IP entry

                                  const updated = [...wifiWhitelist, { name, ip: ipVal.trim() }];

                                  setWifiWhitelist(updated);

                                  handleUpdateSettings({ wifiWhitelist: updated });

                                }

                              }}

                              className="px-1.5 py-2 sm:px-3.5 sm:py-2.5 bg-indigo-600 text-white rounded-xl text-[9.5px] xs:text-[10.5px] sm:text-xs font-bold hover:bg-indigo-700 transition-all opacity-100 cursor-pointer text-center flex items-center justify-center min-h-[38px] sm:min-h-[40px] leading-tight whitespace-nowrap shadow-sm"

                            >

                              + Add Campus IP

                            </button>

                            <button

                              onClick={async () => {

                                try {

                                  let currentIp = "";

                                  try {

                                    const ipRes = await fetch("https://api.ipify.org?format=json");

                                    const ipData = await ipRes.json();

                                    currentIp = ipData?.ip || "";

                                  } catch (e) {

                                    const res = await fetch("/api/check-network");

                                    const data = await res.json();

                                    currentIp = data?.ip || "";

                                  }



                                  if (currentIp) {

                                    const confirmSync = await showConfirm(`Your detected public IP is: ${currentIp}.\n\nDo you want to whitelist this IP for campus wifi access?`);

                                    if (confirmSync) {

                                      const label = await showPrompt("Enter network label:", `Synced IP (${formatDateDDMMYYYY(new Date())})`);

                                      if (label) {

                                        const updated = [...wifiWhitelist, { name: label, ip: currentIp }];

                                        setWifiWhitelist(updated);

                                        await handleUpdateSettings({ wifiWhitelist: updated });

                                        showToast(`IP whitelisted successfully: ${currentIp}`, "success");

                                      }

                                    }

                                  } else {

                                    showToast("Could not retrieve current IP address.", "error");

                                  }

                                } catch (err: any) {

                                  console.error("IP sync error:", err);

                                  showToast("IP sync failed: " + err.message, "error");

                                }

                              }}

                              className="px-1.5 py-2 sm:px-3.5 sm:py-2.5 bg-green-600 text-white rounded-xl text-[9.5px] xs:text-[10.5px] sm:text-xs font-bold hover:bg-green-700 transition-all opacity-100 cursor-pointer text-center flex items-center justify-center min-h-[38px] sm:min-h-[40px] leading-tight whitespace-nowrap shadow-sm animate-pulse"

                            >

                              ⚡ Sync Current IP

                            </button>

                          </div>

                        </div>



                        <div className="space-y-2 max-h-64 overflow-y-auto custom-scrollbar">

                          {wifiWhitelist.length === 0 ? (

                            <p className="text-[10px] text-slate-400 italic text-center py-4 font-bold">No whitelisted networks configured</p>

                          ) : (

                            wifiWhitelist.map((item, idx) => (

                              <div key={idx} className="p-2.5 sm:p-3 bg-amber-50 rounded-xl border border-amber-100 group transition-all space-y-1.5 w-full">

                                {/* Header Row with Title, Badges, and Action Buttons */}

                                <div className="flex items-center justify-between gap-1.5 border-b border-amber-200/50 pb-1.5 min-w-0">

                                  <div className="flex items-center gap-1.5 flex-wrap min-w-0 flex-1">

                                    <p className="text-[11px] font-black text-amber-900 uppercase tracking-tight">{item.hostelName || item.name}</p>

                                    <span className="px-1.5 py-0.5 bg-amber-200 text-amber-800 rounded text-[8px] font-bold shrink-0">

                                      {item.bssids ? "WIFI BSSID" : "IP NETWORK"}

                                    </span>

                                    {item.bssids && (

                                      <span className="text-[9px] font-bold text-amber-700 shrink-0">

                                        ({item.bssids?.length || 0} Configured)

                                      </span>

                                    )}

                                  </div>



                                  <div className="flex items-center gap-1 shrink-0">

                                    {(item.hostelName || item.bssids) && (

                                      <button

                                        onClick={async () => {

                                          const current = item.bssids?.join(", ") || "";

                                          const newVal = await showPrompt(`Edit BSSIDs for ${item.hostelName || item.name} (comma separated):`, current);

                                          if (newVal !== null) {

                                            const updatedBssids = newVal.split(",").map(s => s.trim()).filter(s => s !== "");

                                            const updatedWhitelist = [...wifiWhitelist];

                                            updatedWhitelist[idx] = { ...item, bssids: updatedBssids };

                                            setWifiWhitelist(updatedWhitelist);

                                            handleUpdateSettings({ wifiWhitelist: updatedWhitelist });

                                          }

                                        }}

                                        className="p-1 bg-amber-200/60 text-amber-800 hover:bg-amber-200 rounded transition-colors border border-amber-300/60"

                                        title="Edit MAC Addresses"

                                      >

                                        <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" /></svg>

                                      </button>

                                    )}

                                    <button

                                      onClick={async () => {

                                        if (await showConfirm(`Remove ${item.hostelName || item.name || 'this entry'}?`)) {

                                          const updated = wifiWhitelist.filter((_, i) => i !== idx);

                                          setWifiWhitelist(updated);

                                          handleUpdateSettings({ wifiWhitelist: updated });

                                        }

                                      }}

                                      className="p-1 text-red-500 hover:text-red-700 rounded transition-colors bg-red-100/60 border border-red-200/60"

                                      title="Remove Entry"

                                    >

                                      <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-4v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>

                                    </button>

                                  </div>

                                </div>



                                {/* Full-Width BSSIDs 2-Column Grid */}

                                <div className="w-full">

                                  {item.hostelName || item.bssids ? (

                                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-1 sm:gap-1.5 p-0 sm:p-1.5 bg-transparent sm:bg-white/60 rounded-none sm:rounded-lg border-0 sm:border sm:border-amber-200/50 w-full">

                                      {item.bssids?.map((b: string, i: number) => (

                                        <span

                                          key={i}

                                          className="text-[8px] xs:text-[8.5px] sm:text-[9.5px] font-mono font-bold bg-amber-100/90 text-amber-950 px-1 sm:px-2 py-1 rounded shadow-sm border border-amber-200/70 text-center tracking-tighter whitespace-nowrap overflow-visible"

                                        >

                                          {b?.toLowerCase()}

                                        </span>

                                      ))}

                                      {(!item.bssids || item.bssids.length === 0) && (

                                        <span className="text-[9px] text-amber-400 italic col-span-2">No MAC addresses configured</span>

                                      )}

                                    </div>

                                  ) : (

                                    <p className="text-[10px] font-bold text-amber-600 bg-white/60 px-2 py-1 rounded inline-block border border-indigo-100 border-dashed">{item.ip}</p>

                                  )}

                                </div>

                              </div>

                            ))

                          )}

                        </div>

                      </div>

                    </div>



                    <div className="w-full h-0.5 bg-gray-100 my-6"></div>



                    <div className="bg-indigo-50 border-2 border-indigo-100 p-4 rounded-2xl flex items-start gap-4 mb-4">

                      <span className="text-xl sm:text-2xl">💰</span>

                      <p className="text-xs sm:text-sm text-indigo-800 font-medium">

                        Configure university bank details and payment settings. Enable students to make payments directly.

                      </p>

                    </div>



                    {/* Global Payment Toggle */}

                    <div className="bg-white p-4 rounded-2xl border-2 border-indigo-100 flex items-center justify-between shadow-sm">

                      <div>

                        <h3 className="text-sm font-black text-indigo-900 uppercase tracking-wide">Enable Student Payments</h3>

                        <p className="text-xs text-indigo-700/80 font-medium mt-0.5">Allow students to view payment details and make transactions</p>

                      </div>

                      <label className="relative inline-flex items-center cursor-pointer">

                        <input

                          type="checkbox"

                          checked={bankFormData.isPaymentEnabled}

                          onChange={(e) => {

                            const updated = { ...bankFormData, isPaymentEnabled: e.target.checked };

                            setBankFormData(updated);

                          }}

                          className="sr-only peer"

                        />

                        <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-indigo-600"></div>

                      </label>

                    </div>



                    <div className="grid grid-cols-2 gap-2 sm:gap-3.5">

                      <div className="space-y-0.5">

                        <label className="text-[8.5px] sm:text-[10px] font-bold text-gray-500 uppercase tracking-wider">Account Name</label>

                        <input

                          type="text"

                          value={bankFormData.accountName}

                          onChange={(e) => setBankFormData({ ...bankFormData, accountName: e.target.value })}

                          className="w-full px-2.5 py-1.5 sm:p-3 rounded-lg sm:rounded-xl border border-gray-200 text-[11px] sm:text-sm font-bold focus:border-indigo-500 outline-none placeholder:text-[8.5px] sm:placeholder:text-xs placeholder:font-normal"

                          placeholder="e.g. UNIVERSITY HOSTEL ACCOUNT"

                        />

                      </div>

                      <div className="space-y-0.5">

                        <label className="text-[8.5px] sm:text-[10px] font-bold text-gray-500 uppercase tracking-wider">Account Number</label>

                        <input

                          type="text"

                          value={bankFormData.accountNumber}

                          onChange={(e) => setBankFormData({ ...bankFormData, accountNumber: e.target.value })}

                          className="w-full px-2.5 py-1.5 sm:p-3 rounded-lg sm:rounded-xl border border-gray-200 text-[11px] sm:text-sm font-bold focus:border-indigo-500 outline-none placeholder:text-[8.5px] sm:placeholder:text-xs placeholder:font-normal"

                          placeholder="000000000000"

                        />

                      </div>

                      <div className="space-y-0.5">

                        <label className="text-[8.5px] sm:text-[10px] font-bold text-gray-500 uppercase tracking-wider">IFSC Code</label>

                        <input

                          type="text"

                          value={bankFormData.ifscCode}

                          onChange={(e) => setBankFormData({ ...bankFormData, ifscCode: e.target.value })}

                          className="w-full px-2.5 py-1.5 sm:p-3 rounded-lg sm:rounded-xl border border-gray-200 text-[11px] sm:text-sm font-bold focus:border-indigo-500 outline-none placeholder:text-[8.5px] sm:placeholder:text-xs placeholder:font-normal"

                          placeholder="SYNB0000..."

                        />

                      </div>

                      <div className="space-y-0.5">

                        <label className="text-[8.5px] sm:text-[10px] font-bold text-gray-500 uppercase tracking-wider">Bank Name</label>

                        <input

                          type="text"

                          value={bankFormData.bankName}

                          onChange={(e) => setBankFormData({ ...bankFormData, bankName: e.target.value })}

                          className="w-full px-2.5 py-1.5 sm:p-3 rounded-lg sm:rounded-xl border border-gray-200 text-[11px] sm:text-sm font-bold focus:border-indigo-500 outline-none placeholder:text-[8.5px] sm:placeholder:text-xs placeholder:font-normal"

                          placeholder="Canara Bank"

                        />

                      </div>

                      <div className="space-y-0.5">

                        <label className="text-[8.5px] sm:text-[10px] font-bold text-gray-500 uppercase tracking-wider">UPI ID (Optional)</label>

                        <input

                          type="text"

                          value={bankFormData.upiId}

                          onChange={(e) => setBankFormData({ ...bankFormData, upiId: e.target.value })}

                          className="w-full px-2.5 py-1.5 sm:p-3 rounded-lg sm:rounded-xl border border-gray-200 text-[11px] sm:text-sm font-bold focus:border-indigo-500 outline-none placeholder:text-[8.5px] sm:placeholder:text-xs placeholder:font-normal"

                          placeholder="university@upi"

                        />

                      </div>

                      <div className="space-y-0.5">

                        <label className="text-[8.5px] sm:text-[10px] font-bold text-gray-500 uppercase tracking-wider">Hostel Fee (₹)</label>

                        <input

                          type="number"

                          value={bankFormData.feeAmount}

                          onChange={(e) => setBankFormData({ ...bankFormData, feeAmount: Number(e.target.value) })}

                          className="w-full px-2.5 py-1.5 sm:p-3 rounded-lg sm:rounded-xl border border-gray-200 text-[11px] sm:text-sm font-bold focus:border-indigo-500 outline-none placeholder:text-[8.5px] sm:placeholder:text-xs placeholder:font-normal"

                          placeholder="45000"

                        />

                      </div>

                    </div>



                    <div className="space-y-1">

                      <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Instructions for Students</label>

                      <textarea

                        value={bankFormData.instructions}

                        onChange={(e) => setBankFormData({ ...bankFormData, instructions: e.target.value })}

                        className="w-full p-3 rounded-xl border border-gray-200 text-sm font-bold focus:border-indigo-500 outline-none min-h-[80px]"

                        placeholder="Enter step-by-step payment instructions..."

                      />

                    </div>



                    <div className="space-y-1">

                      <label className="text-[8.5px] sm:text-[10px] font-bold text-gray-500 uppercase tracking-wider text-center block mb-1">Upload QR Image (Required for Scan & Pay)</label>

                      <div

                        className="relative group cursor-pointer"

                        onDragOver={(e) => e.preventDefault()}

                        onDrop={(e) => {

                          e.preventDefault();

                          const file = e.dataTransfer.files[0];

                          if (file && file.type.startsWith('image/')) {

                            const reader = new FileReader();

                            reader.onloadend = () => setBankFormData({ ...bankFormData, qrImage: reader.result as string });

                            reader.readAsDataURL(file);

                          }

                        }}

                        onPaste={(e) => {

                          const item = e.clipboardData.items[0];

                          if (item?.type.startsWith('image/')) {

                            const file = item.getAsFile();

                            if (file) {

                              const reader = new FileReader();

                              reader.onloadend = () => setBankFormData({ ...bankFormData, qrImage: reader.result as string });

                              reader.readAsDataURL(file);

                            }

                          }

                        }}

                      >

                        <label className="flex flex-col items-center justify-center w-full h-28 sm:h-36 border-2 border-dashed border-gray-200 rounded-xl bg-gray-50/50 hover:bg-indigo-50/30 hover:border-indigo-300 transition-all group-hover:shadow-md">

                          {bankFormData.qrImage ? (

                            <div className="relative group/img">

                              <img src={bankFormData.qrImage} alt="QR Preview" className="h-24 w-24 object-contain rounded-lg" />

                              <div className="absolute inset-0 bg-black/40 rounded-lg opacity-0 group-hover/img:opacity-100 flex items-center justify-center transition-opacity">

                                <p className="text-white text-[9px] font-bold">CHANGE IMAGE</p>

                              </div>

                            </div>

                          ) : (

                            <div className="flex flex-col items-center justify-center py-2 text-center">

                              <div className="w-8 h-8 bg-indigo-100 text-indigo-600 rounded-lg flex items-center justify-center mb-1.5 shadow-sm">

                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" /></svg>

                              </div>

                              <p className="mb-0.5 text-xs text-gray-700 font-bold">Click to upload or <span className="text-indigo-600">Paste (Ctrl+V)</span></p>

                              <p className="text-[9px] text-gray-400 italic">PNG, JPG or SVG (Max 2MB)</p>

                            </div>

                          )}

                          <input type="file" className="hidden" accept="image/*" onChange={(e) => {

                            const file = e.target.files?.[0];

                            if (file) {

                              const reader = new FileReader();

                              reader.onloadend = () => setBankFormData({ ...bankFormData, qrImage: reader.result as string });

                              reader.readAsDataURL(file);

                            }

                          }} />

                        </label>

                        {bankFormData.qrImage && (

                          <button

                            onClick={(e) => { e.preventDefault(); setBankFormData({ ...bankFormData, qrImage: "" }); }}

                            className="absolute -top-2 -right-2 w-6 h-6 bg-red-500 text-white rounded-full flex items-center justify-center shadow-lg hover:bg-red-600 transition-colors"

                          >

                            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>

                          </button>

                        )}

                      </div>

                    </div>



                    {/* Centered Update Bank Configuration Button with decreased font size */}

                    <div className="flex justify-center pt-3 sm:pt-4 w-full">

                      <button

                        onClick={handleUpdateBankSettings}

                        className="w-full sm:w-auto px-6 py-2.5 bg-indigo-600 text-white font-bold text-[10.5px] sm:text-xs uppercase tracking-wider rounded-xl hover:bg-indigo-700 transition-colors shadow-md text-center"

                      >

                        Update Bank Configuration

                      </button>

                    </div>



                    <div className="w-full h-0.5 bg-gray-100 my-6"></div>



                    {/* 🛡️ Safeguards & De-duplication settings */}

                    <div className="space-y-4">

                      <div className="bg-emerald-50 border-2 border-emerald-100 p-4 rounded-2xl flex items-start gap-4 mb-4">

                        <span className="text-xl sm:text-2xl">🛡️</span>

                        <div>

                          <h3 className="text-[10.5px] sm:text-sm text-emerald-900 font-bold leading-snug">Registration Safeguards & Deduplication</h3>

                          <p className="text-[9.5px] sm:text-xs text-emerald-800 font-medium mt-0.5">

                            Prevent duplicate registrations by enforcing strict global uniqueness checks.

                          </p>

                        </div>

                      </div>



                      <div className="space-y-3">

                        <div className="bg-white p-4 rounded-2xl border-2 border-slate-100 flex items-center justify-between shadow-sm hover:border-emerald-100 transition-all">

                          <div className="flex items-center gap-3">

                            <div className="p-2 bg-emerald-50 rounded-lg text-emerald-600">

                              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>

                            </div>

                            <div>

                              <h3 className="text-xs sm:text-sm font-bold text-slate-900">Enforce Unique ERP ID</h3>

                              <p className="text-[10px] text-slate-500 font-medium mt-0.5">Blocks registration if ERP ID is already used</p>

                            </div>

                          </div>

                          <label className="relative inline-flex items-center cursor-pointer">

                            <input

                              type="checkbox"

                              checked={enforceUniqueErpId}

                              onChange={(e) => handleToggleDeveloperSetting('enforceUniqueErpId', e.target.checked)}

                              className="sr-only peer"

                            />

                            <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-emerald-600"></div>

                          </label>

                        </div>



                        <div className="bg-white p-4 rounded-2xl border-2 border-slate-100 flex items-center justify-between shadow-sm hover:border-emerald-100 transition-all">

                          <div className="flex items-center gap-3">

                            <div className="p-2 bg-emerald-50 rounded-lg text-emerald-600">

                              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" /></svg>

                            </div>

                            <div>

                              <h3 className="text-xs sm:text-sm font-bold text-slate-900">Enforce Unique Phone</h3>

                              <p className="text-[10px] text-slate-500 font-medium mt-0.5">Ensures phone numbers are globally unique</p>

                            </div>

                          </div>

                          <label className="relative inline-flex items-center cursor-pointer">

                            <input

                              type="checkbox"

                              checked={enforceUniquePhone}

                              onChange={(e) => handleToggleDeveloperSetting('enforceUniquePhone', e.target.checked)}

                              className="sr-only peer"

                            />

                            <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-emerald-600"></div>

                          </label>

                        </div>



                        <div className="bg-white p-4 rounded-2xl border-2 border-slate-100 flex items-center justify-between shadow-sm hover:border-emerald-100 transition-all">

                          <div className="flex items-center gap-3">

                            <div className="p-2 bg-emerald-50 rounded-lg text-emerald-600">

                              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" /></svg>

                            </div>

                            <div>

                              <h3 className="text-xs sm:text-sm font-bold text-slate-900">Enforce Unique Email</h3>

                              <p className="text-[10px] text-slate-500 font-medium mt-0.5">Ensures student emails are globally unique</p>

                            </div>

                          </div>

                          <label className="relative inline-flex items-center cursor-pointer">

                            <input

                              type="checkbox"

                              checked={enforceUniqueEmail}

                              onChange={(e) => handleToggleDeveloperSetting('enforceUniqueEmail', e.target.checked)}

                              className="sr-only peer"

                            />

                            <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-emerald-600"></div>

                          </label>

                        </div>



                        <div className="bg-white p-4 rounded-2xl border-2 border-slate-100 flex items-center justify-between shadow-sm hover:border-emerald-100 transition-all">

                          <div className="flex items-center gap-3">

                            <div className="p-2 bg-emerald-50 rounded-lg text-emerald-600">

                              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14.828 14.828a4 4 0 01-5.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>

                            </div>

                            <div>

                              <h3 className="text-xs sm:text-sm font-bold text-slate-900">Enforce Unique Face Scan</h3>

                              <p className="text-[10px] text-slate-500 font-medium mt-0.5">Prevents duplicate signups using matching faces</p>

                            </div>

                          </div>

                          <label className="relative inline-flex items-center cursor-pointer">

                            <input

                              type="checkbox"

                              checked={enforceUniqueFace}

                              onChange={(e) => handleToggleDeveloperSetting('enforceUniqueFace', e.target.checked)}

                              className="sr-only peer"

                            />

                            <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-emerald-600"></div>

                          </label>

                        </div>



                        <div className="bg-white p-4 rounded-2xl border-2 border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-sm hover:border-indigo-100 transition-all">

                          <div className="flex items-center gap-3">

                            <div className="p-2 bg-indigo-50 rounded-lg text-indigo-600 shrink-0">

                              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H5a2 2 0 00-2 2v9a2 2 0 002 2h14a2 2 0 002-2V8a2 2 0 00-2-2h-5m-4 0V5a2 2 0 114 0v1m-4 0a2 2 0 104 0m-5 8a2 2 0 100-4 2 2 0 000 4zm0 0c1.306 0 2.417.835 2.83 2M9 14a3.001 3.001 0 00-2.83 2M15 11h3m-3 4h2" /></svg>

                            </div>

                            <div>

                              <h3 className="text-xs sm:text-sm font-bold text-slate-900">Aadhaar Secure QR Onboarding</h3>

                              <p className="text-[10px] text-slate-500 font-medium mt-0.5">Auto-fills &amp; locks Name, Father/C/O, DOB, Address &amp; last 4 digits during onboarding</p>

                            </div>

                          </div>

                          <div className="inline-flex rounded-xl bg-slate-100 p-1 border border-slate-200 shrink-0 self-start sm:self-auto">

                            {(["off", "optional", "required"] as const).map((modeOpt) => {
                              const isActive = (aadhaarVerificationMode || "off") === modeOpt;
                              return (
                                <button
                                  key={modeOpt}
                                  type="button"
                                  onClick={() => handleToggleDeveloperSetting("aadhaarVerificationMode", modeOpt)}
                                  className={`px-3 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-wider transition-all ${
                                    isActive
                                      ? modeOpt === "required"
                                        ? "bg-indigo-600 text-white shadow-sm"
                                        : modeOpt === "optional"
                                          ? "bg-emerald-600 text-white shadow-sm"
                                          : "bg-slate-800 text-white shadow-sm"
                                      : "text-slate-500 hover:text-slate-800"
                                  }`}
                                >
                                  {modeOpt}
                                </button>
                              );
                            })}

                          </div>

                        </div>



                        <div className="bg-white p-4 rounded-2xl border-2 border-slate-100 flex items-center justify-between shadow-sm hover:border-indigo-100 transition-all">

                          <div className="flex items-center gap-3">

                            <div className="p-2 bg-indigo-50 rounded-lg text-indigo-600">

                              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" /></svg>

                            </div>

                            <div>

                              <h3 className="text-xs sm:text-sm font-bold text-slate-900">Allow Deans to Add Students</h3>

                              <p className="text-[10px] text-slate-500 font-medium mt-0.5">Allows college deans to manually add students from their dashboard</p>

                            </div>

                          </div>

                          <label className="relative inline-flex items-center cursor-pointer">

                            <input

                              type="checkbox"

                              checked={allowDeanAddStudent}

                              onChange={(e) => handleToggleDeveloperSetting('allowDeanAddStudent', e.target.checked)}

                              className="sr-only peer"

                            />

                            <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-indigo-600"></div>

                          </label>

                        </div>



                        {/* Allow Deans to Edit Student Profiles */}

                        <div className="bg-white p-4 rounded-2xl border-2 border-slate-100 flex items-center justify-between shadow-sm hover:border-indigo-100 transition-all">

                          <div className="flex items-center gap-3">

                            <div className="p-2 bg-indigo-50 rounded-lg text-indigo-600">

                              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" /></svg>

                            </div>

                            <div>

                              <h3 className="text-xs sm:text-sm font-bold text-slate-900">Allow Deans to Edit Profiles</h3>

                              <p className="text-[10px] text-slate-500 font-medium mt-0.5">Allows college deans to edit student details from their dashboard</p>

                            </div>

                          </div>

                          <label className="relative inline-flex items-center cursor-pointer">

                            <input

                              type="checkbox"

                              checked={allowDeanEditProfile}

                              onChange={(e) => handleToggleDeveloperSetting('allowDeanEditProfile', e.target.checked)}

                              className="sr-only peer"

                            />

                            <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-indigo-600"></div>

                          </label>

                        </div>



                        {/* Allow Deans to Remove Students */}

                        <div className="bg-white p-4 rounded-2xl border-2 border-slate-100 flex items-center justify-between shadow-sm hover:border-indigo-100 transition-all">

                          <div className="flex items-center gap-3">

                            <div className="p-2 bg-indigo-50 rounded-lg text-indigo-600">

                              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>

                            </div>

                            <div>

                              <h3 className="text-xs sm:text-sm font-bold text-slate-900">Allow Deans to Remove Students</h3>

                              <p className="text-[10px] text-slate-500 font-medium mt-0.5">Allows college deans to permanently delete students from their dashboard</p>

                            </div>

                          </div>

                          <label className="relative inline-flex items-center cursor-pointer">

                            <input

                              type="checkbox"

                              checked={allowDeanRemoveStudent}

                              onChange={(e) => handleToggleDeveloperSetting('allowDeanRemoveStudent', e.target.checked)}

                              className="sr-only peer"

                            />

                            <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-indigo-600"></div>

                          </label>

                        </div>



                        {/* Allow Wardens to Add Students */}

                        <div className="bg-white p-4 rounded-2xl border-2 border-slate-100 flex items-center justify-between shadow-sm hover:border-indigo-100 transition-all">

                          <div className="flex items-center gap-3">

                            <div className="p-2 bg-indigo-50 rounded-lg text-indigo-600">

                              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M18 9v3m0 0v3m0-3h3m-3 0h-3m-2-5a4 4 0 11-8 0 4 4 0 018 0zM3 20a6 6 0 0112 0v1H3v-1z" /></svg>

                            </div>

                            <div>

                              <h3 className="text-xs sm:text-sm font-bold text-slate-900">Allow Wardens to Add Students</h3>

                              <p className="text-[10px] text-slate-500 font-medium mt-0.5">Allows hostel wardens to register/add new students to their hostel</p>

                            </div>

                          </div>

                          <label className="relative inline-flex items-center cursor-pointer">

                            <input

                              type="checkbox"

                              checked={allowWardenAddStudent}

                              onChange={(e) => handleToggleDeveloperSetting('allowWardenAddStudent', e.target.checked)}

                              className="sr-only peer"

                            />

                            <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-indigo-600"></div>

                          </label>

                        </div>



                        {/* Allow Wardens to Edit Profiles */}

                        <div className="bg-white p-4 rounded-2xl border-2 border-slate-100 flex items-center justify-between shadow-sm hover:border-indigo-100 transition-all">

                          <div className="flex items-center gap-3">

                            <div className="p-2 bg-indigo-50 rounded-lg text-indigo-600">

                              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" /></svg>

                            </div>

                            <div>

                              <h3 className="text-xs sm:text-sm font-bold text-slate-900">Allow Wardens to Edit Profiles</h3>

                              <p className="text-[10px] text-slate-500 font-medium mt-0.5">Allows hostel wardens to edit student details from their dashboard</p>

                            </div>

                          </div>

                          <label className="relative inline-flex items-center cursor-pointer">

                            <input

                              type="checkbox"

                              checked={allowWardenEditProfile}

                              onChange={(e) => handleToggleDeveloperSetting('allowWardenEditProfile', e.target.checked)}

                              className="sr-only peer"

                            />

                            <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-indigo-600"></div>

                          </label>

                        </div>



                        {/* Allow Wardens to Remove Students */}

                        <div className="bg-white p-4 rounded-2xl border-2 border-slate-100 flex items-center justify-between shadow-sm hover:border-indigo-100 transition-all">

                          <div className="flex items-center gap-3">

                            <div className="p-2 bg-indigo-50 rounded-lg text-indigo-600">

                              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>

                            </div>

                            <div>

                              <h3 className="text-xs sm:text-sm font-bold text-slate-900">Allow Wardens to Remove Students</h3>

                              <p className="text-[10px] text-slate-500 font-medium mt-0.5">Allows hostel wardens to delete students belonging to their hostel</p>

                            </div>

                          </div>

                          <label className="relative inline-flex items-center cursor-pointer">

                            <input

                              type="checkbox"

                              checked={allowWardenRemoveStudent}

                              onChange={(e) => handleToggleDeveloperSetting('allowWardenRemoveStudent', e.target.checked)}

                              className="sr-only peer"

                            />

                            <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-indigo-600"></div>

                          </label>

                        </div>



                        {/* allowBulkStudentUpdates toggle */}

                        <div className="bg-white p-4 rounded-2xl border-2 border-slate-100 flex items-center justify-between shadow-sm hover:border-indigo-100 transition-all">

                          <div className="flex items-center gap-3">

                            <div className="p-2 bg-indigo-50 rounded-lg text-indigo-600">

                              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" /></svg>

                            </div>

                            <div>

                              <h3 className="text-xs sm:text-sm font-bold text-slate-900">Allow Bulk Student Updates</h3>

                              <p className="text-[10px] text-slate-500 font-medium mt-0.5">Allows bulk student updates onboarding modal from student selection</p>

                            </div>

                          </div>

                          <label className="relative inline-flex items-center cursor-pointer">

                            <input

                              type="checkbox"

                              checked={allowBulkStudentUpdates}

                              onChange={(e) => handleToggleDeveloperSetting('allowBulkStudentUpdates', e.target.checked)}

                              className="sr-only peer"

                            />

                            <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-indigo-600"></div>

                          </label>

                        </div>



                        {/* allowBulkPermissionManagement toggle */}

                        <div className="bg-white p-4 rounded-2xl border-2 border-slate-100 flex items-center justify-between shadow-sm hover:border-indigo-100 transition-all">

                          <div className="flex items-center gap-3">

                            <div className="p-2 bg-indigo-50 rounded-lg text-indigo-600">

                              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>

                            </div>

                            <div>

                              <h3 className="text-xs sm:text-sm font-bold text-slate-900">Allow Bulk Permission Management</h3>

                              <p className="text-[10px] text-slate-500 font-medium mt-0.5">Enables bulk checkbox selection, delete, and hide controls on Leave Permission cards</p>

                            </div>

                          </div>

                          <label className="relative inline-flex items-center cursor-pointer">

                            <input

                              type="checkbox"

                              checked={allowBulkPermissionManagement}

                              onChange={(e) => handleToggleDeveloperSetting('allowBulkPermissionManagement', e.target.checked)}

                              className="sr-only peer"

                            />

                            <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-indigo-600"></div>

                          </label>

                        </div>



                        {/* Super Admin Push Notifications */}

                        <div className="bg-white p-4 rounded-2xl border-2 border-slate-100 flex items-center justify-between shadow-sm hover:border-indigo-100 transition-all">

                          <div className="flex items-center gap-3">

                            <div className="p-2 bg-amber-50 rounded-lg text-amber-600">

                              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" /></svg>

                            </div>

                            <div>

                              <h3 className="text-xs sm:text-sm font-bold text-slate-900">Enable Super Admin Notifications</h3>

                              <p className="text-[10px] text-slate-500 font-medium mt-0.5">Master toggle for high-priority alerts on Super Admin mobile devices</p>

                            </div>

                          </div>

                          <label className="relative inline-flex items-center cursor-pointer">

                            <input

                              type="checkbox"

                              checked={superAdminNotifications}

                              onChange={(e) => handleToggleDeveloperSetting('superAdminNotifications', e.target.checked)}

                              className="sr-only peer"

                            />

                            <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-indigo-600"></div>

                          </label>

                        </div>



                        {/* Dean Push Notifications */}

                        <div className="bg-white p-4 rounded-2xl border-2 border-slate-100 flex items-center justify-between shadow-sm hover:border-indigo-100 transition-all">

                          <div className="flex items-center gap-3">

                            <div className="p-2 bg-purple-50 rounded-lg text-purple-600">

                              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" /></svg>

                            </div>

                            <div>

                              <h3 className="text-xs sm:text-sm font-bold text-slate-900">Enable Dean Notifications</h3>

                              <p className="text-[10px] text-slate-500 font-medium mt-0.5">Master toggle for new leave requests and gatepass alerts sent to Deans</p>

                            </div>

                          </div>

                          <label className="relative inline-flex items-center cursor-pointer">

                            <input

                              type="checkbox"

                              checked={deanNotifications}

                              onChange={(e) => handleToggleDeveloperSetting('deanNotifications', e.target.checked)}

                              className="sr-only peer"

                            />

                            <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-indigo-600"></div>

                          </label>

                        </div>



                        {/* Parent Push Notifications */}

                        <div className="bg-white p-4 rounded-2xl border-2 border-slate-100 flex items-center justify-between shadow-sm hover:border-indigo-100 transition-all">

                          <div className="flex items-center gap-3">

                            <div className="p-2 bg-emerald-50 rounded-lg text-emerald-600">

                              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" /></svg>

                            </div>

                            <div>

                              <h3 className="text-xs sm:text-sm font-bold text-slate-900">Enable Parent Notifications</h3>

                              <p className="text-[10px] text-slate-500 font-medium mt-0.5">Master toggle for student gate scan entries/exits and night absentee alerts to parents</p>

                            </div>

                          </div>

                          <label className="relative inline-flex items-center cursor-pointer">

                            <input

                              type="checkbox"

                              checked={parentNotifications}

                              onChange={(e) => handleToggleDeveloperSetting('parentNotifications', e.target.checked)}

                              className="sr-only peer"

                            />

                            <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-indigo-600"></div>

                          </label>

                        </div>



                        {/* Global Student Push Notifications */}

                        <div className="bg-white p-4 rounded-2xl border-2 border-slate-100 flex items-center justify-between shadow-sm hover:border-indigo-100 transition-all">

                          <div className="flex items-center gap-3">

                            <div className="p-2 bg-blue-50 rounded-lg text-blue-600">

                              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 14l9-5-9-5-9 5 9 5z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 14l6.16-3.422a12.083 12.083 0 01.665 6.479A11.952 11.952 0 0012 20.055a11.952 11.952 0 00-6.824-2.998 12.078 12.078 0 01.665-6.479L12 14z" /></svg>

                            </div>

                            <div>

                              <h3 className="text-xs sm:text-sm font-bold text-slate-900">Enable Global Student Notifications</h3>

                              <p className="text-[10px] text-slate-500 font-medium mt-0.5">Master toggle for leave approvals, night attendance reminders, and broadcasts to students</p>

                            </div>

                          </div>

                          <label className="relative inline-flex items-center cursor-pointer">

                            <input

                              type="checkbox"

                              checked={studentNotifications}

                              onChange={(e) => handleToggleDeveloperSetting('studentNotifications', e.target.checked)}

                              className="sr-only peer"

                            />

                            <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-indigo-600"></div>

                          </label>

                        </div>



                        {/* Enable Video / Voice Calling Master Switch */}

                        <div className="bg-white p-4 rounded-2xl border-2 border-slate-100 flex items-center justify-between shadow-sm hover:border-indigo-100 transition-all">

                          <div className="flex items-center gap-3">

                            <div className="p-2 bg-purple-50 rounded-lg text-purple-600">

                              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">

                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />

                              </svg>

                            </div>

                            <div>

                              <h3 className="text-xs sm:text-sm font-bold text-slate-900">Enable video/voice call</h3>

                              <p className="text-[10px] text-slate-500 font-medium mt-0.5">Master toggle to show or hide the "Make Call" button on all student dashboards</p>

                            </div>

                          </div>

                          <label className="relative inline-flex items-center cursor-pointer">

                            <input

                              type="checkbox"

                              checked={enableVideoVoiceCall}

                              onChange={(e) => handleToggleDeveloperSetting('enableVideoVoiceCall', e.target.checked)}

                              className="sr-only peer"

                            />

                            <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-indigo-600"></div>

                          </label>

                        </div>

                      </div>

                    </div>

                  </div>

                )}



                {activeSettingsTab === "audit" && (
                  <SystemSettingsAuditTab
                    handleAudit={handleAudit}
                    isAuditing={isAuditing}
                    activeAuditType={activeAuditType}
                    auditResults={auditResults}
                    handleBulkProfileLock={handleBulkProfileLock}
                    isFlaggingBiometricRetake={isFlaggingBiometricRetake}
                    handleToggleBiometricRetake={handleToggleBiometricRetake}
                    biometricAuditHostel={biometricAuditHostel}
                    setBiometricAuditHostel={setBiometricAuditHostel}
                    selectedBiometricStudentIds={selectedBiometricStudentIds}
                    setSelectedBiometricStudentIds={setSelectedBiometricStudentIds}
                    biometricAuditDisplayLimit={biometricAuditDisplayLimit}
                    setBiometricAuditDisplayLimit={setBiometricAuditDisplayLimit}
                    biometricAuditSemester={biometricAuditSemester}
                    setBiometricAuditSemester={setBiometricAuditSemester}
                    biometricAuditSearch={biometricAuditSearch}
                    setBiometricAuditSearch={setBiometricAuditSearch}
                    filteredBiometricStudents={filteredBiometricStudents}
                    selectedBiometricSet={selectedBiometricSet}
                    uniqueBiometricHostels={uniqueBiometricHostels}
                    biometricHostelCounts={biometricHostelCounts}
                    biometricSemesterStats={biometricSemesterStats}
                    allBiometricSemesterList={allBiometricSemesterList}
                    formatDateDDMMYYYY={formatDateDDMMYYYY}
                    showToast={showToast}
                    showConfirm={showConfirm}
                    showPrompt={showPrompt}
                    students={students}
                    setSelectedStudent={setSelectedStudent}
                    onClose={onClose}
                    setSearchQuery={setSearchQuery}
                  />
                )}

                {activeSettingsTab === "password" && (

                  <div className="space-y-4 sm:space-y-6">

                    <div className="bg-blue-50/80 border border-blue-100 px-3 py-2 sm:px-4 sm:py-2.5 rounded-xl sm:rounded-2xl flex items-center gap-2.5 sm:gap-3">

                      <span className="text-sm sm:text-base leading-none">🔑</span>

                      <p className="text-[9.5px] sm:text-xs text-blue-800 font-medium font-sans leading-tight">

                        Configure your campus authentication keys and administrative passwords.

                      </p>

                    </div>



                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 sm:gap-5">

                      {/* 1. Dean Credentials */}

                      <div className="p-3 sm:p-5 rounded-2xl sm:rounded-3xl border-2 border-gray-100 bg-gray-50/30 flex flex-col space-y-2 sm:space-y-3">

                        <div className="flex items-baseline flex-wrap gap-1">

                          <h4 className="font-black text-gray-900 uppercase tracking-tight text-[10px] sm:text-xs whitespace-nowrap">Dean Credentials :</h4>

                          <span className="text-[9px] sm:text-[10.5px] text-gray-500 font-medium font-sans">Change the hostel dean, password & mobile</span>

                        </div>



                        <div className="flex flex-col items-stretch gap-2">

                          {/* Triple Header Labels & Triple Input Box */}

                          <div className="w-full min-w-0 space-y-1">

                            <div className="grid grid-cols-3 text-[8px] sm:text-[9.5px] font-black uppercase tracking-wider px-1 gap-1">

                              <span className="text-gray-400 truncate">Hostel Dean</span>

                              <span className="text-gray-400 text-center truncate">New Password</span>

                              <span className="text-gray-400 text-right pr-1 truncate">Mo. Number</span>

                            </div>



                            {/* Compact box divided by vertical blue separators */}

                            <div className="flex items-center bg-white px-2.5 py-1.5 sm:px-3 sm:py-2.5 rounded-xl border-2 border-gray-100 focus-within:border-purple-500 focus-within:shadow-md focus-within:shadow-purple-100 transition-all">

                              {/* Left Sub-input: Hostel Dean Name */}

                              <div className="flex-[1.15] min-w-0 pr-1">

                                <input

                                  type="text"

                                  value={deanName}

                                  onChange={(e) => setDeanName(e.target.value)}

                                  placeholder="Dean Name"

                                  className="w-full font-bold text-gray-800 text-xs sm:text-sm bg-transparent border-none outline-none focus:ring-0 p-0 placeholder:text-gray-300"

                                />

                              </div>



                              {/* Vertical divider line 1 */}

                              <div className="w-[1.5px] h-4 sm:h-5 bg-blue-500 shrink-0 mx-1.5" />



                              {/* Middle Sub-input: New Password */}

                              <div className="relative flex-1 min-w-0 px-1">

                                <input

                                  type={showPassword ? "text" : "password"}

                                  value={newPassword}

                                  onChange={(e) => setNewPassword(e.target.value)}

                                  autoComplete="new-password"

                                  className="w-full font-bold text-gray-800 text-xs sm:text-sm bg-transparent border-none outline-none focus:ring-0 p-0 pr-5"

                                  placeholder="••••••••"

                                />

                                <button

                                  type="button"

                                  onClick={() => setShowPassword(!showPassword)}

                                  className="absolute right-0 top-1/2 -translate-y-1/2 text-gray-400 hover:text-purple-600 transition-colors"

                                >

                                  {showPassword ? (

                                    <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21" /></svg>

                                  ) : (

                                    <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" /></svg>

                                  )}

                                </button>

                              </div>



                              {/* Vertical divider line 2 */}

                              <div className="w-[1.5px] h-4 sm:h-5 bg-blue-500 shrink-0 mx-1.5" />



                              {/* Right Sub-input: Mo. Number */}

                              <div className="flex-1 min-w-0 pl-1">

                                <input

                                  type="tel"

                                  maxLength={10}

                                  value={deanPhone}

                                  onChange={(e) => setDeanPhone(e.target.value.replace(/\D/g, ""))}

                                  placeholder="10-digit mobile"

                                  className="w-full font-bold text-gray-800 text-xs sm:text-sm bg-transparent border-none outline-none focus:ring-0 p-0 placeholder:text-gray-300"

                                />

                              </div>

                            </div>

                          </div>



                          {/* Dean Email Box & Update Password Button side by side */}

                          <div className="flex flex-col sm:flex-row items-stretch sm:items-end gap-2 w-full">

                            <div className="flex-1 min-w-0 space-y-1">

                              <label className="block text-[8px] sm:text-[9.5px] font-black uppercase tracking-wider text-gray-400 px-1">

                                Dean Email

                              </label>

                              <div className="flex items-center bg-white px-2.5 py-1.5 sm:px-3 sm:py-2 rounded-xl border-2 border-gray-100 focus-within:border-purple-500 focus-within:shadow-md focus-within:shadow-purple-100 transition-all">

                                <input

                                  type="email"

                                  value={deanEmail}

                                  onChange={(e) => setDeanEmail(e.target.value)}

                                  placeholder="dean@university.edu"

                                  className="w-full font-bold text-gray-800 text-xs sm:text-sm bg-transparent border-none outline-none focus:ring-0 p-0 placeholder:text-gray-300"

                                />

                              </div>

                            </div>



                            <button

                              onClick={handleChangePassword}

                              disabled={isUpdatingPassword || (!deanName?.trim() && !deanEmail?.trim() && !newPassword && !deanPhone)}

                              className="shrink-0 px-3 py-2 sm:px-4 sm:py-2.5 bg-purple-600 text-white font-black text-[9px] sm:text-[10px] uppercase tracking-wider rounded-xl hover:bg-purple-700 transition-all shadow-sm disabled:opacity-50 disabled:shadow-none whitespace-nowrap text-center"

                            >

                              {isUpdatingPassword ? "Saving..." : "Update Password"}

                            </button>

                          </div>

                        </div>

                      </div>



                      {/* 2. Super Admin Credentials */}

                      {showRemoveButton && (

                        <div className="p-3 sm:p-5 rounded-2xl sm:rounded-3xl border-2 border-gray-100 bg-gray-50/30 flex flex-col space-y-2 sm:space-y-3">

                          <div className="flex items-baseline flex-wrap gap-1">

                            <h4 className="font-black text-gray-900 uppercase tracking-tight text-[10px] sm:text-xs whitespace-nowrap">Super Admin Credentials :</h4>

                            <span className="text-[9px] sm:text-[10.5px] text-gray-500 font-medium font-sans">Change the master password & mobile</span>

                          </div>



                          <div className="flex flex-row sm:flex-col items-end sm:items-stretch gap-1.5 sm:gap-2">

                            {/* Left Column: Dual Header Labels & Dual Input Box */}

                            <div className="flex-1 sm:w-full min-w-0 space-y-1">

                              <div className="grid grid-cols-2 text-[8.5px] sm:text-[9.5px] font-black uppercase tracking-wider px-1">

                                <span className="text-gray-400">New Password</span>

                                <span className="text-gray-400 text-center">Mo. Number</span>

                              </div>



                              {/* Same compact single box divided by vertical blue separator */}

                              <div className="flex items-center bg-white px-2.5 py-1.5 sm:px-3 sm:py-2.5 rounded-xl border-2 border-gray-100 focus-within:border-red-500 focus-within:shadow-md focus-within:shadow-red-100 transition-all">

                                {/* Left Sub-input: New Password */}

                                <div className="relative flex-1 min-w-0 pr-1">

                                  <input

                                    type={showDeveloperPassword ? "text" : "password"}

                                    value={newDeveloperPassword}

                                    onChange={(e) => setNewDeveloperPassword(e.target.value)}

                                    autoComplete="new-password"

                                    className="w-full font-bold text-gray-800 text-xs sm:text-sm bg-transparent border-none outline-none focus:ring-0 p-0 pr-6"

                                    placeholder="••••••••"

                                  />

                                  <button

                                    type="button"

                                    onClick={() => setShowDeveloperPassword(!showDeveloperPassword)}

                                    className="absolute right-0 top-1/2 -translate-y-1/2 text-gray-400 hover:text-red-600 transition-colors"

                                  >

                                    {showDeveloperPassword ? (

                                      <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21" /></svg>

                                    ) : (

                                      <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" /></svg>

                                    )}

                                  </button>

                                </div>



                                {/* Vertical divider line marked with blue pen */}

                                <div className="w-[1.5px] h-4 sm:h-5 bg-blue-500 shrink-0 mx-1.5" />



                                {/* Right Sub-input: Mo. Number */}

                                <div className="flex-1 min-w-0 pl-1">

                                  <input

                                    type="tel"

                                    maxLength={10}

                                    value={superAdminPhone}

                                    onChange={(e) => setSuperAdminPhone(e.target.value.replace(/\D/g, ""))}

                                    placeholder="10-digit mobile"

                                    className="w-full font-bold text-gray-800 text-xs sm:text-sm bg-transparent border-none outline-none focus:ring-0 p-0 placeholder:text-gray-300"

                                  />

                                </div>

                              </div>

                            </div>



                            <button

                              onClick={handleUpdateSuperAdminCredentials}

                              disabled={isUpdatingSuperAdmin || (!newDeveloperPassword && !superAdminPhone)}

                              className="shrink-0 sm:w-full px-2.5 py-2 sm:px-3.5 sm:py-2.5 bg-red-600 text-white font-black text-[8px] sm:text-[10px] uppercase tracking-wider rounded-md hover:bg-red-700 transition-all shadow-sm disabled:opacity-50 disabled:shadow-none whitespace-nowrap text-center"

                            >

                              {isUpdatingSuperAdmin ? "Saving..." : "Update Password"}

                            </button>

                          </div>

                          <div className="pt-2 border-t border-gray-100 flex items-center justify-between gap-2">
                            <div className="min-w-0">
                              <div className="text-[10px] sm:text-xs font-bold text-gray-800 leading-tight">2FA Verification (QR / OTP)</div>
                              <p className="text-[9px] sm:text-[10px] text-gray-500 font-normal mt-0.5 leading-tight">
                                When OFF, valid password opens dashboard directly
                              </p>
                            </div>
                            <label className="relative inline-flex items-center cursor-pointer shrink-0 scale-90 sm:scale-100 origin-right">
                              <input
                                type="checkbox"
                                checked={notificationSettings?.requireSuperAdmin2FA !== false}
                                onChange={(e) => handleToggleNotificationSetting("requireSuperAdmin2FA", e.target.checked)}
                                className="sr-only peer"
                              />
                              <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-red-600"></div>
                            </label>
                          </div>

                        </div>

                      )}



                      {/* 3. Super Admin Mobile Security QR Scanner */}

                      {showRemoveButton && (

                        <div className="mt-2.5">

                          <SuperAdminQRAuthCard

                            tenantName={subscriptionStatus?.name || title}

                          />

                        </div>

                      )}

                    </div>

                  </div>

                )}



                {activeSettingsTab === "superadmin" && (

                  <DeveloperTools hostels={hostels} developerPassword={developerPassword} students={students} refreshStudents={fetchStudents} />

                )}





                {/* Modal Footer */}

                {activeSettingsTab === "form" && (

                  <div className="p-4 sm:p-8 border-t border-gray-100 bg-gray-50/50 flex items-center justify-end">

                    <button

                      onClick={async () => {

                        if (await showConfirm("This will overwrite your current form configuration with the standard template (including Floor Number). Are you sure?")) {

                          const DEFAULT_CONFIG = [

                            { id: "profilePicture", label: "Profile Photo", type: "image", section: "Personal", required: true, visible: true },

                            { id: "name", label: "Full Name", type: "text", section: "Personal", required: true, visible: true },

                            { id: "phoneNumber", label: "Phone Number", type: "tel", section: "Personal", required: true, visible: true },

                            { id: "dob", label: "Date of Birth", type: "date", section: "Personal", required: true, visible: true },

                            { id: "category", label: "Social Category", type: "select", section: "Personal", required: true, visible: true, options: ["GENERAL", "OBC", "SC", "ST"] },



                            { id: "erpInformation", label: "ERP ID", type: "text", section: "Academic", required: true, visible: true },

                            { id: "collegeName", label: "College Name", type: "text", section: "Academic", required: true, visible: true },

                            { id: "branch", label: "Branch", type: "select", section: "Academic", required: true, visible: true, options: ["CSE", "AIML", "DS", "IT", "EC", "EX", "ME", "CE", "AU"] },

                            { id: "year", label: "Current Year", type: "select", section: "Academic", required: true, visible: true, options: ["1ST YEAR", "2ND YEAR", "3RD YEAR", "4TH YEAR"] },

                            { id: "semester", label: "Semester", type: "select", section: "Academic", required: true, visible: true, options: ["1ST SEM", "2ND SEM", "3RD SEM", "4TH SEM", "5TH SEM", "6TH SEM", "7TH SEM", "8TH SEM"] },

                            { id: "section", label: "Section", type: "select", section: "Academic", required: true, visible: true, options: ["A", "B", "C", "D", "E"] },



                            { id: "fatherName", label: "Father's Name", type: "text", section: "Guardian", required: true, visible: true },

                            { id: "fatherNumber", label: "Father's Phone No", type: "tel", section: "Guardian", required: true, visible: true },

                            { id: "motherName", label: "Mother's Name", type: "text", section: "Guardian", required: true, visible: true },

                            { id: "motherNumber", label: "Mother's Phone No", type: "tel", section: "Guardian", required: true, visible: true },

                            { id: "localGuardianAddress", label: "Local Guardian Address", type: "textarea", section: "Guardian", required: true, visible: true },

                            { id: "localGuardianPhoneNumber", label: "Local Guardian Phone", type: "tel", section: "Guardian", required: true, visible: true },



                            { id: "homeState", label: "Home State", type: "select", section: "Address", required: true, visible: true, options: ["Andhra Pradesh", "Arunachal Pradesh", "Assam", "Bihar", "Chhattisgarh", "Goa", "Gujarat", "Haryana", "Himachal Pradesh", "Jharkhand", "Karnataka", "Kerala", "Madhya Pradesh", "Maharashtra", "Manipur", "Meghalaya", "Mizoram", "Nagaland", "Odisha", "Punjab", "Rajasthan", "Sikkim", "Tamil Nadu", "Telangana", "Tripura", "Uttar Pradesh", "Uttarakhand", "West Bengal"] },

                            { id: "joiningDate", label: "Joining Date", type: "date", section: "Other", required: true, visible: true },



                            // NEW FIELD

                            { id: "floorNumber", label: "Floor Number", type: "select", section: "Accommodation", required: true, visible: true, options: ["Ground Floor", "1st Floor", "2nd Floor", "3rd Floor", "4th Floor", "5th Floor"] }

                          ];



                          handleUpdateFormBuilder(DEFAULT_CONFIG);

                        }

                      }}

                      className="w-full sm:w-auto px-6 py-3.5 sm:py-4 bg-gray-100 text-gray-500 font-bold text-xs uppercase tracking-[0.1em] rounded-2xl hover:bg-gray-200 transition-all mr-auto"

                    >

                      ⚠ Reset to Defaults

                    </button>

                    <button

                      onClick={handlePreviewFormBuilderHub}

                      className="w-full sm:w-auto px-10 py-3.5 sm:py-4 bg-gray-900 text-white font-black text-xs uppercase tracking-[0.2em] rounded-2xl hover:bg-black transition-all shadow-xl active:scale-95"

                    >

                      SAVE FORM SETTINGS

                    </button>

                  </div>

                )}

              </div>

            </div>

          </div>
  );
}
