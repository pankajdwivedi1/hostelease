"use client";

import React from "react";
import { getAdminNavTabs, prefetchTabChunk } from "./AdminNavTabsBar";

const prefetchAllStudentsChunk = () => {
  import("./AdminAllStudentsView").catch(() => {});
};

const TAB_ICONS: Record<string, string> = {
  permissions: "📝",
  attendance: "✅",
  rooms: "🛏️",
  add_student: "➕",
  messaging: "📢",
  view_as: "👁️",
  wifi_sync: "📡",
  alerts: "🚨",
  gatepass: "🚪",
  payments: "💳",
  settings: "⚙️",
};

interface AdminDesktopSidebarProps {
  title?: string;
  dashboardTitle: string;
  lastUpdated?: Date | null;
  studentsLoading?: boolean;
  students?: any[];
  filteredStudents?: any[];
  dashboardStats?: any;
  currentTab: string;
  setCurrentTab: (tab: any) => void;
  showAllStudents: boolean;
  setShowAllStudents: (v: boolean) => void;
  fetchStudents?: (silent?: boolean) => Promise<any> | void;
  isWarden?: boolean;
  canAddStudent?: boolean;
  impersonateConfig?: any;
  bankFormData?: any;
  showViewAsDropdown?: boolean;
  setShowViewAsDropdown?: React.Dispatch<React.SetStateAction<boolean>>;
  setShowGatepassOverlay?: (v: boolean) => void;
  fetchAttendanceLogs?: () => void | Promise<any>;
  handleToggleNotification?: () => void;
  isTogglingNotification?: boolean;
  isNotificationEnabled?: boolean;
  showSetupWizard?: boolean;
  setShowSetupWizard?: (v: boolean) => void;
  guideDismissed?: boolean;
  setGuideDismissed?: (v: boolean) => void;
  handleLogout?: () => void;
}

export default function AdminDesktopSidebar({
  title,
  dashboardTitle,
  lastUpdated,
  studentsLoading = false,
  students = [],
  filteredStudents = [],
  dashboardStats = {},
  currentTab,
  setCurrentTab,
  showAllStudents,
  setShowAllStudents,
  fetchStudents = () => {},
  isWarden,
  canAddStudent,
  impersonateConfig,
  bankFormData = {},
  showViewAsDropdown = false,
  setShowViewAsDropdown = () => {},
  setShowGatepassOverlay = () => {},
  fetchAttendanceLogs = () => {},
  handleToggleNotification = () => {},
  isTogglingNotification = false,
  isNotificationEnabled = false,
  showSetupWizard = false,
  setShowSetupWizard = () => {},
  guideDismissed = false,
  setGuideDismissed = () => {},
  handleLogout = () => {},
}: AdminDesktopSidebarProps) {
  const navTabsList = getAdminNavTabs({
    title,
    isWarden,
    canAddStudent,
    impersonateConfig,
    bankFormData,
  });

  const displayCount = students.length > 0 ? filteredStudents.length : (dashboardStats.totalStudents || 0);
  const roleLabel = dashboardTitle.includes("Dashboard")
    ? dashboardTitle.replace(" Dashboard", "")
    : dashboardTitle;

  const renderNavItem = (tabId: string, label: string) => {
    const isActive = !showAllStudents && currentTab === tabId;

    return (
      <button
        key={tabId}
        type="button"
        onMouseEnter={() => prefetchTabChunk(tabId)}
        onFocus={() => prefetchTabChunk(tabId)}
        onClick={() => {
          if (tabId === "view_as") {
            setShowAllStudents(false);
            setShowViewAsDropdown((prev) => !prev);
          } else if (tabId === "gatepass") {
            setShowAllStudents(false);
            setShowGatepassOverlay(true);
          } else {
            setShowAllStudents(false);
            setCurrentTab(tabId);
            if (tabId === "attendance") fetchAttendanceLogs();
          }
        }}
        className={`w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg text-[11px] font-bold transition-all text-left cursor-pointer ${
          isActive
            ? "bg-white text-blue-700 shadow-sm border border-blue-100"
            : tabId === "view_as" && !showAllStudents && showViewAsDropdown
            ? "bg-white text-indigo-700 shadow-sm border border-indigo-100"
            : tabId === "gatepass"
            ? "text-blue-700 hover:bg-white/80"
            : "text-slate-600 hover:bg-white/80 hover:text-slate-900"
        }`}
      >
        <span className="flex items-center gap-2 min-w-0">
          <span className="text-xs leading-none shrink-0">{TAB_ICONS[tabId] || "•"}</span>
          <span className="truncate">{label}</span>
        </span>
        {tabId === "gatepass" && (
          <span className="w-2 h-2 rounded-full bg-blue-500 animate-pulse shrink-0" />
        )}
        {tabId === "view_as" && (
          <svg
            className={`w-3.5 h-3.5 shrink-0 transition-transform ${
              showViewAsDropdown ? "rotate-180" : ""
            }`}
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M19 9l-7 7-7-7" />
          </svg>
        )}
      </button>
    );
  };

  return (
    <aside className="hidden lg:flex lg:flex-col lg:w-52 xl:w-56 lg:shrink-0 lg:sticky lg:top-0 lg:h-screen bg-slate-50/95 border-r border-slate-200/80 px-2.5 py-3.5 justify-between select-none z-20">
      {/* Top Role Header & Notification Status */}
      <div className="space-y-2.5 shrink-0">
        <div className="bg-white rounded-xl border border-slate-200/70 p-2.5 shadow-xs">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <h1 className="text-xs font-black text-slate-900 tracking-tight truncate">
                {roleLabel}
              </h1>
              {dashboardTitle.includes("Dashboard") && (
                <p className="text-[10px] font-bold text-slate-500 -mt-0.5">Dashboard</p>
              )}
            </div>
            <button
              type="button"
              onClick={handleToggleNotification}
              disabled={isTogglingNotification}
              title={isNotificationEnabled ? "Notifications are ON (Click to Stop)" : "Notifications are OFF (Click to Start)"}
              className={`inline-flex items-center justify-center w-6 h-6 rounded-full border transition-all cursor-pointer shrink-0 ${
                isNotificationEnabled
                  ? "bg-amber-100/90 border-amber-300 shadow-[0_0_8px_rgba(245,158,11,0.35)]"
                  : "bg-slate-100 border-slate-200 text-slate-400 grayscale opacity-60 hover:opacity-100"
              }`}
            >
              {isTogglingNotification ? (
                <span className="w-2.5 h-2.5 border-2 border-amber-600/30 border-t-amber-600 rounded-full animate-spin" />
              ) : (
                <span className="text-[11px] leading-none">🔔</span>
              )}
            </button>
          </div>

          <div className="mt-2 pt-1.5 border-t border-slate-100 flex items-center justify-between gap-2">
            {studentsLoading ? (
              <span className="h-3 w-3 animate-spin rounded-full border-2 border-gray-300 border-t-blue-600" />
            ) : (
              <span className="text-[11px] font-bold text-slate-700">{displayCount} Students</span>
            )}
            {lastUpdated && (
              <span className="text-[9px] text-slate-400 font-bold uppercase tracking-wider">
                {lastUpdated.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
              </span>
            )}
          </div>
        </div>

        {/* Prominent All Students Navigation Item */}
        <button
          type="button"
          onMouseEnter={prefetchAllStudentsChunk}
          onFocus={prefetchAllStudentsChunk}
          onClick={() => {
            setShowAllStudents(true);
            if (students.length === 0) fetchStudents(true);
          }}
          className={`w-full flex items-center justify-between gap-1.5 px-2.5 py-2 rounded-xl text-[11px] font-extrabold uppercase tracking-tight transition-all cursor-pointer shadow-xs ${
            showAllStudents
              ? "bg-blue-600 text-white shadow-blue-200"
              : "bg-blue-50 text-blue-700 border border-blue-200/80 hover:bg-blue-600 hover:text-white"
          }`}
        >
          <span className="flex items-center gap-1.5">
            <span className="text-xs leading-none">👥</span>
            <span>All Students</span>
          </span>
          <span
            className={`text-[9.5px] font-black px-1.5 py-0.5 rounded-md ${
              showAllStudents ? "bg-white/20 text-white" : "bg-blue-100 text-blue-700"
            }`}
          >
            {displayCount}
          </span>
        </button>
      </div>

      {/* Scrollable Navigation Tabs */}
      <nav className="flex-1 overflow-y-auto py-2 my-1 space-y-0.5 pr-0.5">
        <p className="px-2.5 pb-1 text-[9px] font-black uppercase tracking-widest text-slate-400">
          Navigation
        </p>
        {navTabsList.map((t) => renderNavItem(t.id, t.label))}
      </nav>

      {/* Bottom Sticky Footer Actions */}
      <div className="pt-2.5 border-t border-slate-200/80 space-y-1.5 shrink-0">
        {title === "Super Admin Dashboard" && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setShowSetupWizard(!showSetupWizard);
              if (!guideDismissed) {
                localStorage.setItem("hosteleaze_setup_dismissed", "true");
                setGuideDismissed(true);
              }
            }}
            className={`w-full h-8 px-2.5 rounded-lg border border-solid ${
              !guideDismissed
                ? "border-blue-400 bg-blue-100 animate-pulse shadow-[0_0_12px_rgba(59,130,246,0.35)]"
                : "border-blue-200/80 bg-blue-50"
            } text-blue-700 text-[9.5px] font-black uppercase tracking-tight active:scale-95 transition-all flex items-center justify-center gap-1.5 hover:bg-blue-100 cursor-pointer`}
          >
            <span>📋</span>
            <span>Setup Guide</span>
          </button>
        )}

        <button
          type="button"
          onClick={handleLogout}
          className="w-full h-8 px-2.5 rounded-lg border border-slate-200 bg-white text-slate-800 text-[9.5px] font-black uppercase tracking-tight shadow-xs active:scale-95 transition-all flex items-center justify-center gap-1.5 hover:bg-rose-50 hover:text-rose-700 hover:border-rose-200 cursor-pointer"
        >
          <span>LOGOUT</span>
          <svg className="w-3.5 h-3.5 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
          </svg>
        </button>
      </div>
    </aside>
  );
}
