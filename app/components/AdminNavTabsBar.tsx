"use client";

import React from "react";

export const TAB_PREFETCHERS: Record<string, () => Promise<any>> = {
  attendance: () => import("./AdminAttendanceTab"),
  rooms: () => import("./AdminRoomsTab"),
  add_student: () => import("./AdminAddStudentTab"),
  messaging: () => import("./AdminMessagingTab"),
  wifi_sync: () => import("./AdminWifiSyncTab"),
  alerts: () => import("./DeanDisciplinaryAlertsConsole"),
  payments: () => import("./AdminPaymentsTab"),
  settings: () => Promise.all([import("./TenantSettingsView"), import("./FieldEnforcementComponent")]),
  gatepass: () => import("./GatepassView"),
};

export const prefetchTabChunk = (tabId: string) => {
  const loader = TAB_PREFETCHERS[tabId];
  if (loader) loader().catch(() => {});
};

export interface AdminNavTabItem {
  id: string;
  label: string;
}

export function getAdminNavTabs({
  title,
  isWarden,
  canAddStudent,
  impersonateConfig,
  bankFormData = {},
}: {
  title?: string;
  isWarden?: boolean;
  canAddStudent?: boolean;
  impersonateConfig?: any;
  bankFormData?: any;
}): AdminNavTabItem[] {
  return [
    { id: 'permissions', label: 'Leave Permissions' },
    { id: 'attendance', label: 'Attendance' },
    { id: 'rooms', label: 'Visual Rooms' },
    ...(canAddStudent ? [{ id: 'add_student', label: 'Add Student' }] : []),
    { id: 'messaging', label: 'Broadcast' },
    ...((title === "Super Admin Dashboard" && !impersonateConfig) ? [{ id: 'view_as', label: 'View As' }] : []),
    { id: 'wifi_sync', label: 'WiFi Network' },
    ...((title === "Super Admin Dashboard" || title === "Dean Dashboard") ? [{ id: 'alerts', label: 'Security Alerts' }] : []),
    ...((title === "Super Admin Dashboard" || title === "Dean Dashboard") ? [{ id: 'gatepass', label: 'GATEPASS' }] : []),
    ...(!isWarden && (title === "Super Admin Dashboard" || (title === "Dean Dashboard" && bankFormData.isPaymentEnabled)) ? [{ id: 'payments', label: 'Payments' }] : []),
    ...(!isWarden && (title === "Super Admin Dashboard" || title === "Dean Dashboard") ? [{ id: 'settings', label: 'Settings' }] : []),
  ];
}

interface AdminNavTabsBarProps {
  currentTab: string;
  setCurrentTab: (tab: any) => void;
  title?: string;
  isWarden?: boolean;
  canAddStudent?: boolean;
  impersonateConfig?: any;
  bankFormData?: any;
  showViewAsDropdown?: boolean;
  setShowViewAsDropdown?: React.Dispatch<React.SetStateAction<boolean>>;
  setShowGatepassOverlay?: (v: boolean) => void;
  fetchAttendanceLogs?: () => void | Promise<any>;
}

export default function AdminNavTabsBar({
  currentTab,
  setCurrentTab,
  title,
  isWarden,
  canAddStudent,
  impersonateConfig,
  bankFormData = {},
  showViewAsDropdown = false,
  setShowViewAsDropdown = () => {},
  setShowGatepassOverlay = () => {},
  fetchAttendanceLogs = () => {},
}: AdminNavTabsBarProps) {
  const navTabsList = getAdminNavTabs({
    title,
    isWarden,
    canAddStudent,
    impersonateConfig,
    bankFormData,
  });

  const halfLen = Math.ceil(navTabsList.length / 2);
  const firstRowTabs = navTabsList.slice(0, halfLen);
  const secondRowTabs = navTabsList.slice(halfLen);

  const mRow1 = [
    { id: 'permissions', label: 'Leave' },
    { id: 'attendance', label: 'Attendance' },
    { id: 'rooms', label: 'Visual Rooms' }
  ];

  const mRow2 = [
    ...(canAddStudent ? [{ id: 'add_student', label: 'Add Student' }] : []),
    { id: 'messaging', label: 'Broadcast' },
    ...((title === "Super Admin Dashboard" && !impersonateConfig) ? [{ id: 'view_as', label: 'View As' }] : []),
    { id: 'wifi_sync', label: 'WiFi Network' }
  ];

  const mRow3 = [
    ...((title === "Super Admin Dashboard" || title === "Dean Dashboard") ? [{ id: 'alerts', label: 'Security Alerts' }] : []),
    ...((title === "Super Admin Dashboard" || title === "Dean Dashboard") ? [{ id: 'gatepass', label: 'GATEPASS' }] : []),
    ...(!isWarden && (title === "Super Admin Dashboard" || (title === "Dean Dashboard" && bankFormData.isPaymentEnabled)) ? [{ id: 'payments', label: 'Payments' }] : []),
    ...(!isWarden && (title === "Super Admin Dashboard" || title === "Dean Dashboard") ? [{ id: 'settings', label: 'Settings' }] : [])
  ];

  const renderTabButton = (tab: { id: string; label: string }, isMobile: boolean) => {
    const isGatepass = tab.id === 'gatepass';
    const isViewAs = tab.id === 'view_as';
    const isActive = currentTab === tab.id;

    return (
      <button
        key={tab.id}
        onMouseEnter={() => prefetchTabChunk(tab.id)}
        onTouchStart={() => prefetchTabChunk(tab.id)}
        onFocus={() => prefetchTabChunk(tab.id)}
        onClick={() => {
          if (isGatepass) {
            setShowGatepassOverlay(true);
          } else if (isViewAs) {
            setShowViewAsDropdown(prev => !prev);
          } else {
            setCurrentTab(tab.id as any);
            if (tab.id === 'alerts') {
              fetchAttendanceLogs();
            }
          }
        }}
        className={`${
          isMobile
            ? 'w-full px-0.5 sm:px-1 py-1 text-[10px] sm:text-[11px] min-h-[28px]'
            : 'flex-auto px-2.5 lg:px-3 py-2.5 text-xs lg:text-sm'
        } font-bold transition-colors duration-100 rounded-lg whitespace-nowrap text-center touch-manipulation active:opacity-80 flex items-center justify-center gap-1 ${
          isGatepass
            ? 'text-blue-600 hover:bg-blue-50 group'
            : isViewAs
              ? showViewAsDropdown
                ? 'bg-indigo-600 text-white shadow-sm'
                : 'text-indigo-600 hover:bg-indigo-50 hover:text-indigo-700'
              : isActive
                ? 'bg-white text-blue-600 shadow-sm border border-gray-100'
                : 'text-gray-400 hover:text-gray-700'
        }`}
      >
        {isGatepass && (
          <div className="relative flex h-1.5 w-1.5 md:h-2 md:w-2 flex-shrink-0">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-blue-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-1.5 w-1.5 md:h-2 md:w-2 bg-blue-600 shadow-[0_0_8px_rgba(37,99,235,0.5)]"></span>
          </div>
        )}
        <span className={isMobile ? "truncate" : ""}>{tab.label}</span>
        {isViewAs && (
          <svg className={`w-2.5 h-2.5 transition-transform shrink-0 ${showViewAsDropdown ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M19 9l-7 7-7-7" />
          </svg>
        )}
      </button>
    );
  };

  return (
    <div className="lg:hidden bg-[#EFEFEF]/80 p-1.5 md:p-3 rounded-2xl border border-gray-200/50 shadow-sm mb-6 w-full">
      <div className="space-y-1 md:space-y-2">
        {/* 📱 MOBILE VIEW NAVIGATION TABS (EXACT 3-ROW MARKED LAYOUT) */}
        <div className="md:hidden space-y-0.5">
          <div className="grid gap-1 text-center" style={{ gridTemplateColumns: `repeat(${mRow1.length}, minmax(0, 1fr))` }}>
            {mRow1.map(t => renderTabButton(t, true))}
          </div>
          <div className="grid gap-1 text-center" style={{ gridTemplateColumns: `repeat(${mRow2.length}, minmax(0, 1fr))` }}>
            {mRow2.map(t => renderTabButton(t, true))}
          </div>
          {mRow3.length > 0 && (
            <div className="grid gap-1 text-center" style={{ gridTemplateColumns: `repeat(${mRow3.length}, minmax(0, 1fr))` }}>
              {mRow3.map(t => renderTabButton(t, true))}
            </div>
          )}
        </div>

        {/* 💻 TABLET VIEW NAVIGATION TABS (2-ROW) */}
        <div className="hidden md:flex xl:hidden flex-col gap-2">
          <div className="flex items-center gap-1.5 lg:gap-2 w-full text-center">
            {firstRowTabs.map(t => renderTabButton(t, false))}
          </div>
          <div className="flex items-center gap-1.5 lg:gap-2 w-full text-center">
            {secondRowTabs.map(t => renderTabButton(t, false))}
          </div>
        </div>

        {/* 🖥️ WIDE DESKTOP / MONITOR NAVIGATION TABS (SINGLE FULL-WIDTH ROW) */}
        <div className="hidden xl:flex items-center gap-1.5 w-full text-center">
          {navTabsList.map(t => renderTabButton(t, false))}
        </div>
      </div>
    </div>
  );
}
