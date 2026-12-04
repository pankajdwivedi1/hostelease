"use client";

import React from "react";
import { CACHE_KEYS } from "@/lib/adminConstants";

interface AdminMainHeaderProps {
  title?: string;
  dashboardTitle: string;
  userType?: string | null;
  tenantFormData?: any;
  lastUpdated?: Date | null;
  studentsLoading?: boolean;
  setShowAllStudents?: (v: boolean) => void;
  students?: any[];
  fetchStudents?: (silent?: boolean) => Promise<void> | void;
  handleLogout?: () => void;
  showSetupWizard?: boolean;
  setShowSetupWizard?: (v: boolean) => void;
  guideDismissed?: boolean;
  setGuideDismissed?: (v: boolean) => void;
  handleToggleNotification?: () => void;
  isTogglingNotification?: boolean;
  isNotificationEnabled?: boolean;
  filteredStudents?: any[];
  dashboardStats?: any;
  setShowSystemSettingsModal?: (v: boolean) => void;
  setShowIdentifierModal?: (v: boolean) => void;
  handleFixCampusSettings?: () => void;
  isUpdatingSettings?: boolean;
  setShowAttendanceTimeModal?: (v: boolean) => void;
  setShowHostelSettingsModal?: (v: boolean) => void;
  setShowGatepassManagementModal?: (v: boolean) => void;
  setShowDBExportModal?: (v: boolean) => void;
  isSyncingData?: boolean;
  setIsSyncingData?: (v: boolean) => void;
  fetchPermissions?: (filter?: any, silent?: boolean) => Promise<any> | void;
  fetchHostels?: (silent?: boolean) => Promise<any> | void;
  fetchAttendanceSummary?: () => Promise<any> | void;
  fetchAttendanceLogs?: () => Promise<any> | void;
  fetchAdminNotifications?: () => Promise<any> | void;
  fetchAdminPayments?: () => Promise<any> | void;
  fetchBankSettings?: () => Promise<any> | void;
  currentTab?: string;
  showToast?: (msg: string, type?: "success" | "error" | "info" | "warning") => void;
  setLastUpdated?: (date: Date) => void;
}

export default function AdminMainHeader({
  title,
  dashboardTitle,
  userType,
  tenantFormData = {},
  lastUpdated,
  studentsLoading = false,
  setShowAllStudents = () => {},
  students = [],
  fetchStudents = () => {},
  handleLogout = () => {},
  showSetupWizard = false,
  setShowSetupWizard = () => {},
  guideDismissed = false,
  setGuideDismissed = () => {},
  handleToggleNotification = () => {},
  isTogglingNotification = false,
  isNotificationEnabled = false,
  filteredStudents = [],
  dashboardStats = {},
  setShowSystemSettingsModal = () => {},
  setShowIdentifierModal = () => {},
  handleFixCampusSettings = () => {},
  isUpdatingSettings = false,
  setShowAttendanceTimeModal = () => {},
  setShowHostelSettingsModal = () => {},
  setShowGatepassManagementModal = () => {},
  setShowDBExportModal = () => {},
  isSyncingData = false,
  setIsSyncingData = () => {},
  fetchPermissions = async () => {},
  fetchHostels = async () => {},
  fetchAttendanceSummary = async () => {},
  fetchAttendanceLogs = async () => {},
  fetchAdminNotifications = async () => {},
  fetchAdminPayments = async () => {},
  fetchBankSettings = async () => {},
  currentTab = "permissions",
  showToast = () => {},
  setLastUpdated = () => {},
}: AdminMainHeaderProps) {
  return (
    <>

              {((typeof window !== "undefined" && sessionStorage.getItem("bossProxySession") === "true") || userType === "superadmin") && tenantFormData.slug && tenantFormData.slug !== 'ogi' && (
                <div className="bg-slate-900 text-white p-3 sm:p-4 rounded-xl sm:rounded-2xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-lg border border-slate-700 animate-in fade-in">

                  <div className="flex items-center gap-2.5">

                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse shrink-0"></span>

                    <div>

                      <p className="text-[10px] font-black uppercase tracking-wider text-blue-400">Boss Proxy Active</p>

                      <p className="text-xs sm:text-sm font-black text-white">
                        Connected to: <span className="text-emerald-400">{tenantFormData.name || tenantFormData.slug.toUpperCase()}</span> ({tenantFormData.slug})

                      </p>

                    </div>

                  </div>

                  <div>

                    <button
                      onClick={() => {
                        document.cookie = "tenant-slug=ogi; path=/; max-age=15552000; SameSite=Lax";

                        try {
                          sessionStorage.removeItem("bossProxySession");
                          localStorage.setItem("lastTenantSlug", "ogi");
                          localStorage.removeItem("bossImpersonatedTenant");
                        } catch (e) {}

                        window.close();

                        setTimeout(() => {
                          if (!window.closed) {
                            window.location.href = "/superadmin";
                          }
                        }, 250);
                      }}

                      className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-black uppercase tracking-wider transition-all shadow-md active:scale-95 cursor-pointer whitespace-nowrap flex items-center gap-1.5"
                    >

                      ✕ Close Window

                    </button>

                  </div>

                </div>
              )}

              <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-3 md:gap-4 w-full">

                <div className="flex justify-between items-start w-full md:w-auto shrink-0">

                  <div className="shrink-0">

                    <div className="flex items-center gap-1.5">

                      <h1 className="text-xs sm:text-sm md:text-sm font-bold text-foreground leading-snug tracking-tight whitespace-nowrap">

                        {dashboardTitle.includes("Dashboard") ? (
                          <>

                            <span className="text-gray-900 block md:hidden">
                              {dashboardTitle.replace(" Dashboard", "")} <span className="text-slate-700 font-bold">Dashboard</span>

                            </span>

                            <span className="text-gray-900 hidden md:block">

                              {dashboardTitle.replace(" Dashboard", "")}

                            </span>

                          </>
                        ) : (
                          <span>{dashboardTitle}</span>
                        )}

                      </h1>

                      {/* Notification Bell Toggle Icon (Mobile) */}

                      <button
                        onClick={handleToggleNotification}
                        disabled={isTogglingNotification}
                        title={isNotificationEnabled ? "Notifications are ON (Tap to Stop)" : "Notifications are OFF (Tap to Start)"}
                        className={`md:hidden inline-flex items-center justify-center w-5 h-5 rounded-full border border-solid transition-all active:scale-90 shadow-sm cursor-pointer shrink-0 ${
                          isNotificationEnabled

                            ? "bg-amber-100/90 border-amber-300 shadow-[0_0_6px_rgba(245,158,11,0.35)] opacity-100"

                            : "bg-gray-100/80 border-gray-200 text-gray-400 opacity-40 grayscale"
                        }`}

                      >

                        {isTogglingNotification ? (
                          <div className="w-2.5 h-2.5 border-2 border-amber-600/30 border-t-amber-600 rounded-full animate-spin" />
                        ) : (
                          <span className="text-[11px] leading-none select-none">🔔</span>
                        )}

                      </button>

                    </div>

                    {dashboardTitle.includes("Dashboard") && (
                      <div className="hidden md:block text-xs md:text-sm font-bold text-slate-700 tracking-tight -mt-0.5 mb-0.5">

                        Dashboard

                      </div>
                    )}

                    <div className="flex items-center gap-2 mt-1">

                      {studentsLoading ? (
                        <span className="h-4 w-4 animate-spin rounded-full border-2 border-gray-300 border-t-blue-600"></span>
                      ) : (
                        <div className="flex flex-col">

                          <p className="text-sm text-secondary">

                            {students.length > 0 ? filteredStudents.length : (dashboardStats.totalStudents || 0)} Students

                          </p>

                          {lastUpdated && (
                            <p className="text-[10px] text-gray-400 font-bold uppercase tracking-wider">

                              Updated: {lastUpdated.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}

                            </p>
                          )}

                        </div>
                      )}

                    </div>

                  </div>

                  <div className="flex flex-col gap-1.5 items-end md:hidden">

                    <button
                      onClick={handleLogout}
                      className="px-2 py-1 w-[76px] rounded-lg border border-solid border-gray-100 bg-white text-foreground text-[9px] font-black uppercase tracking-tight shadow-sm active:scale-95 transition-all flex items-center justify-center gap-1.5"
                    >

                      LOGOUT

                      <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">

                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />

                      </svg>

                    </button>
                    {title === "Super Admin Dashboard" && (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setShowSetupWizard(!showSetupWizard);

                          if (!guideDismissed) {
                            localStorage.setItem("hosteleaze_setup_dismissed", "true");
                            setGuideDismissed(true);
                          }
                        }}

                        className={`px-2 py-1 w-[76px] rounded-lg border border-solid ${!guideDismissed ? 'border-blue-400 bg-blue-100 animate-pulse shadow-[0_0_15px_rgba(59,130,246,0.5)]' : 'border-blue-100 bg-blue-50'} text-blue-700 text-[9px] font-black uppercase tracking-tight active:scale-95 transition-all flex items-center justify-center gap-1.5`}
                      >

                        GUIDE

                        <span className="text-[10px]">📋</span>

                      </button>
                    )}

                  </div>

                </div>

                <div className={`w-full ${title === "Super Admin Dashboard" ? "md:flex-1 md:min-w-0" : "md:w-auto"}`}>
                  {title === "Super Admin Dashboard" ? (
                    <>

                      {/* 📱 MOBILE VIEW ONLY: 3x3 Uniform Grid (9 Buttons, Preserved 100%) */}

                      <div className="grid grid-cols-3 gap-1.5 w-full md:hidden">

                        {/* 1. System Settings */}

                        <button
                          onClick={() => setShowSystemSettingsModal(true)}
                          className="w-full h-8 sm:h-9 flex items-center justify-center gap-1 px-1 bg-indigo-50 text-indigo-700 border border-indigo-200 rounded-lg text-[9px] font-bold uppercase tracking-tight hover:bg-indigo-100 transition-all whitespace-nowrap shadow-xs active:scale-95"
                        >

                          <span>🛠️</span>

                          <span className="truncate">System Settings</span>

                        </button>

                        {/* 2. Identifier */}

                        <button
                          onClick={() => setShowIdentifierModal(true)}
                          className="w-full h-8 sm:h-9 flex items-center justify-center gap-1 px-1 bg-purple-50 text-purple-700 border border-purple-200 rounded-lg text-[9px] font-bold uppercase tracking-tight hover:bg-purple-100 transition-all whitespace-nowrap shadow-xs active:scale-95"
                        >

                          <span>🔍</span>

                          <span className="truncate">Identifier</span>

                        </button>

                        {/* 3. New Location */}

                        <button
                          onClick={handleFixCampusSettings}
                          disabled={isUpdatingSettings}
                          className="w-full h-8 sm:h-9 flex items-center justify-center gap-1 px-1 bg-amber-50 text-amber-700 border border-amber-200 rounded-lg text-[9px] font-bold uppercase tracking-tight hover:bg-amber-100 transition-all disabled:opacity-50 whitespace-nowrap shadow-xs active:scale-95"
                        >

                          <span>✨</span>

                          <span className="truncate">{isUpdatingSettings ? "Updating..." : "New Location"}</span>

                        </button>

                        {/* 4. Attendance Time */}

                        <button
                          onClick={() => setShowAttendanceTimeModal(true)}
                          className="w-full h-8 sm:h-9 flex items-center justify-center gap-1 px-1 bg-green-50 text-green-700 border border-green-200 rounded-lg text-[9px] font-bold uppercase tracking-tight hover:bg-green-100 transition-all whitespace-nowrap shadow-xs active:scale-95"
                        >

                          <span>⏰</span>

                          <span className="truncate">Attendance Time</span>

                        </button>

                        {/* 5. Manage Hostels */}

                        <button
                          onClick={() => setShowHostelSettingsModal(true)}
                          className="w-full h-8 sm:h-9 flex items-center justify-center gap-1 px-1 bg-indigo-50 text-indigo-700 border border-indigo-200 rounded-lg text-[9px] font-bold uppercase tracking-tight hover:bg-indigo-100 transition-all whitespace-nowrap shadow-xs active:scale-95"
                        >

                          <span>🏢</span>

                          <span className="truncate">Manage Hostels</span>

                        </button>

                        {/* 6. Manage Gatepass */}

                        <button
                          onClick={() => setShowGatepassManagementModal(true)}
                          className="w-full h-8 sm:h-9 flex items-center justify-center gap-1 px-1 bg-purple-50 text-purple-700 border border-purple-200 rounded-lg text-[9px] font-bold uppercase tracking-tight hover:bg-purple-100 transition-all whitespace-nowrap shadow-xs active:scale-95"
                        >

                          <span>🚪</span>

                          <span className="truncate">Manage Gatepass</span>

                        </button>

                        {/* 7. Export DB */}

                        <button
                          onClick={() => setShowDBExportModal(true)}
                          className="w-full h-8 sm:h-9 flex items-center justify-center gap-1 px-1 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-lg text-[9px] font-bold uppercase tracking-tight hover:bg-emerald-100 transition-all whitespace-nowrap shadow-xs active:scale-95"
                        >

                          <span>💾</span>

                          <span className="truncate">Export DB</span>

                        </button>

                        {/* 8. Sync Data */}

                        <button
                          onClick={async () => {
                            if (isSyncingData) return;
                            setIsSyncingData(true);

                            try {
                              const results = await Promise.allSettled([
                                fetchPermissions(undefined, true),

                                fetchStudents(true),

                                fetchHostels(true),

                                fetchAttendanceSummary(),
                                (currentTab === 'attendance' || currentTab === 'rooms') ? fetchAttendanceLogs() : Promise.resolve(),
                                currentTab === 'messaging' ? fetchAdminNotifications() : Promise.resolve(),
                                currentTab === 'payments' ? Promise.all([fetchAdminPayments(), fetchBankSettings()]) : Promise.resolve()
                              ]);
                              const permRes = results[0];

                              if (permRes.status === 'fulfilled' && permRes.value === false) {
                                showToast("Sync warning: Could not refresh permissions from server.", "warning");
                              } else {
                                localStorage.removeItem(CACHE_KEYS.TIMESTAMP);
                                setLastUpdated(new Date());
                                showToast("Data synced from server!", "success");
                              }
                            } catch (err) {
                              console.error("Sync data error:", err);
                              showToast("Sync failed. Please check network connection.", "error");
                            } finally {
                              setIsSyncingData(false);
                            }
                          }}

                          disabled={isSyncingData}
                          className="w-full h-8 sm:h-9 flex items-center justify-center gap-1 px-1 bg-gray-50 text-gray-700 border border-gray-200 rounded-lg text-[9px] font-bold uppercase tracking-tight hover:bg-gray-100 transition-all whitespace-nowrap active:scale-95 disabled:opacity-60 cursor-pointer shadow-xs"
                        >

                          <span className={`text-[10px] sm:text-xs ${isSyncingData ? 'animate-spin inline-block' : 'inline-block'}`}>🔄</span>

                          <span className="truncate">{isSyncingData ? "Syncing..." : "Sync Data"}</span>

                        </button>

                        {/* 9. All Students */}

                        <button
                          onClick={() => {
                              setShowAllStudents(true);
                              if (students.length === 0) fetchStudents(true);
                          }}

                          className="w-full h-8 sm:h-9 flex items-center justify-center gap-1 px-1 rounded-lg bg-blue-600 text-white font-bold transition-colors hover:bg-blue-700 text-[9px] uppercase tracking-tight whitespace-nowrap active:scale-95 shadow-xs"
                        >

                          <span className="truncate">All Students</span>

                        </button>

                      </div>

                      {/* 💻 DESKTOP VIEW ONLY: 2 Perfectly Justified Rows (Row 1 ends flush with Row 2 Logout inside container) */}

                      <div className="hidden md:flex md:flex-col md:gap-1.5 w-full">

                        {/* Row 1 (5 items justified across available width) */}

                        <div className="flex items-center gap-1.5 w-full">

                          <button
                            onClick={() => setShowSystemSettingsModal(true)}
                            className="flex-auto min-w-0 h-8 px-1.5 lg:px-2 flex items-center justify-center gap-1 bg-indigo-50 text-indigo-700 border border-indigo-200 rounded-lg text-[9.5px] lg:text-[10px] font-bold uppercase tracking-tight hover:bg-indigo-100 transition-all whitespace-nowrap shadow-xs active:scale-95"
                          >

                            <span>🛠️</span>

                            <span className="truncate">System Settings</span>

                          </button>

                          <button
                            onClick={() => setShowIdentifierModal(true)}
                            className="flex-auto min-w-0 h-8 px-1.5 lg:px-2 flex items-center justify-center gap-1 bg-purple-50 text-purple-700 border border-purple-200 rounded-lg text-[9.5px] lg:text-[10px] font-bold uppercase tracking-tight hover:bg-purple-100 transition-all whitespace-nowrap shadow-xs active:scale-95"
                          >

                            <span>🔍</span>

                            <span className="truncate">Identifier</span>

                          </button>

                          <button
                            onClick={handleFixCampusSettings}
                            disabled={isUpdatingSettings}
                            className="flex-auto min-w-0 h-8 px-1.5 lg:px-2 flex items-center justify-center gap-1 bg-amber-50 text-amber-700 border border-amber-200 rounded-lg text-[9.5px] lg:text-[10px] font-bold uppercase tracking-tight hover:bg-amber-100 transition-all disabled:opacity-50 whitespace-nowrap shadow-xs active:scale-95"
                          >

                            <span>✨</span>

                            <span className="truncate">{isUpdatingSettings ? "Updating..." : "New Location"}</span>

                          </button>

                          <button
                            onClick={() => setShowAttendanceTimeModal(true)}
                            className="flex-auto min-w-0 h-8 px-1.5 lg:px-2 flex items-center justify-center gap-1 bg-green-50 text-green-700 border border-green-200 rounded-lg text-[9.5px] lg:text-[10px] font-bold uppercase tracking-tight hover:bg-green-100 transition-all whitespace-nowrap shadow-xs active:scale-95"
                          >

                            <span>⏰</span>

                            <span className="truncate">Attendance Time</span>

                          </button>

                          <button
                            onClick={() => setShowHostelSettingsModal(true)}
                            className="flex-auto min-w-0 h-8 px-1.5 lg:px-2 flex items-center justify-center gap-1 bg-indigo-50 text-indigo-700 border border-indigo-200 rounded-lg text-[9.5px] lg:text-[10px] font-bold uppercase tracking-tight hover:bg-indigo-100 transition-all whitespace-nowrap shadow-xs active:scale-95"
                          >

                            <span>🏢</span>

                            <span className="truncate">Manage Hostels</span>

                          </button>

                        </div>

                        {/* Row 2 (6 items justified across available width till LOGOUT) */}

                        <div className="flex items-center gap-1.5 w-full">

                          <button
                            onClick={() => setShowGatepassManagementModal(true)}
                            className="flex-auto min-w-0 h-8 px-1.5 lg:px-2 flex items-center justify-center gap-1 bg-purple-50 text-purple-700 border border-purple-200 rounded-lg text-[9.5px] lg:text-[10px] font-bold uppercase tracking-tight hover:bg-purple-100 transition-all whitespace-nowrap shadow-xs active:scale-95"
                          >

                            <span>🚪</span>

                            <span className="truncate">Manage Gatepass</span>

                          </button>

                          <button
                            onClick={() => setShowDBExportModal(true)}
                            className="flex-auto min-w-0 h-8 px-1.5 lg:px-2 flex items-center justify-center gap-1 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-lg text-[9.5px] lg:text-[10px] font-bold uppercase tracking-tight hover:bg-emerald-100 transition-all whitespace-nowrap shadow-xs active:scale-95"
                          >

                            <span>💾</span>

                            <span className="truncate">Export DB</span>

                          </button>

                          <button
                            onClick={async () => {
                              if (isSyncingData) return;
                              setIsSyncingData(true);

                              try {
                                const results = await Promise.allSettled([
                                  fetchPermissions(undefined, true),

                                  fetchStudents(true),

                                  fetchHostels(true),

                                  fetchAttendanceSummary(),
                                  (currentTab === 'attendance' || currentTab === 'rooms') ? fetchAttendanceLogs() : Promise.resolve(),
                                  currentTab === 'messaging' ? fetchAdminNotifications() : Promise.resolve(),
                                  currentTab === 'payments' ? Promise.all([fetchAdminPayments(), fetchBankSettings()]) : Promise.resolve()
                                ]);
                                const permRes = results[0];

                                if (permRes.status === 'fulfilled' && permRes.value === false) {
                                  showToast("Sync warning: Could not refresh permissions from server.", "warning");
                                } else {
                                  localStorage.removeItem(CACHE_KEYS.TIMESTAMP);
                                  setLastUpdated(new Date());
                                  showToast("Data synced from server!", "success");
                                }
                              } catch (err) {
                                console.error("Sync data error:", err);
                                showToast("Sync failed. Please check network connection.", "error");
                              } finally {
                                setIsSyncingData(false);
                              }
                            }}

                            disabled={isSyncingData}
                            className="flex-auto min-w-0 h-8 px-1.5 lg:px-2 flex items-center justify-center gap-1 bg-gray-50 text-gray-700 border border-gray-200 rounded-lg text-[9.5px] lg:text-[10px] font-bold uppercase tracking-tight hover:bg-gray-100 transition-all whitespace-nowrap active:scale-95 disabled:opacity-60 cursor-pointer shadow-xs"
                          >

                            <span className={`text-[10px] sm:text-xs ${isSyncingData ? 'animate-spin inline-block' : 'inline-block'}`}>🔄</span>

                            <span className="truncate">{isSyncingData ? "Syncing..." : "Sync Data"}</span>

                          </button>

                          <button
                            onClick={() => {
                                setShowAllStudents(true);
                                if (students.length === 0) fetchStudents(true);
                            }}

                            className="flex-auto min-w-0 h-8 px-1.5 lg:px-2 flex items-center justify-center gap-1 rounded-lg bg-blue-600 text-white font-bold transition-colors hover:bg-blue-700 text-[9.5px] lg:text-[10px] uppercase tracking-tight whitespace-nowrap active:scale-95 shadow-xs"
                          >

                            <span className="truncate">All Students</span>

                          </button>

                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              setShowSetupWizard(!showSetupWizard);

                              if (!guideDismissed) {
                                localStorage.setItem("hosteleaze_setup_dismissed", "true");
                                setGuideDismissed(true);
                              }
                            }}

                            className={`flex-auto min-w-0 h-8 px-1.5 lg:px-2 rounded-lg border border-solid ${!guideDismissed ? 'border-blue-400 bg-blue-100 animate-pulse shadow-[0_0_15px_rgba(59,130,246,0.5)]' : 'border-blue-100 bg-blue-50'} text-blue-700 text-[9.5px] lg:text-[10px] font-black uppercase tracking-tight active:scale-95 transition-all flex items-center justify-center gap-1 hover:bg-blue-100 whitespace-nowrap`}
                          >

                            <span>📋</span>

                            <span className="truncate">Setup Guide</span>

                          </button>

                          <button
                            onClick={handleLogout}
                            className="flex-auto min-w-0 h-8 px-1.5 lg:px-2 rounded-lg border border-solid border-gray-100 bg-white text-foreground text-[9.5px] lg:text-[10px] font-black uppercase tracking-tight shadow-sm active:scale-95 transition-all flex items-center justify-center gap-1 hover:bg-gray-50 whitespace-nowrap"
                          >

                            <span className="truncate">LOGOUT</span>

                            <svg className="w-3.5 h-3.5 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">

                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />

                            </svg>

                          </button>

                        </div>

                      </div>

                    </>
                  ) : (
                    <div className="flex items-center gap-2">

                      <button
                        onClick={() => {
                            setShowAllStudents(true);
                            if (students.length === 0) fetchStudents(true);
                        }}

                        className="px-4 py-2 rounded-lg bg-blue-600 text-white font-bold transition-colors hover:bg-blue-700 text-[10px] uppercase tracking-tight whitespace-nowrap active:scale-95 shadow-xs"
                      >

                        All Students

                      </button>

                      <button
                        onClick={handleLogout}
                        className="hidden md:flex px-4 py-2 rounded-lg border border-solid border-gray-100 bg-white text-foreground text-[10px] font-black uppercase tracking-tight shadow-sm active:scale-95 transition-all items-center gap-2 hover:bg-gray-50"
                      >

                        LOGOUT

                        <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">

                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />

                        </svg>

                      </button>

                    </div>
                  )}

                </div>
              </div>
    </>
  );
}
