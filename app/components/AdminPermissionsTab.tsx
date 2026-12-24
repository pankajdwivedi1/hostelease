"use client";

import React from "react";
import { showToast } from "@/lib/toast";
import { resolveConsentVideoSrc } from "@/lib/parentConsentVideo";

interface AdminPermissionsTabProps {
  currentTab: string;
  filter: any;
  setFilter: React.Dispatch<React.SetStateAction<any>>;
  hostelFilter: string;
  setHostelFilter: React.Dispatch<React.SetStateAction<string>>;
  permissionDateFrom: string;
  setPermissionDateFrom: React.Dispatch<React.SetStateAction<string>>;
  permissionDateTo: string;
  setPermissionDateTo: React.Dispatch<React.SetStateAction<string>>;
  appliedPermissionDateFrom: string;
  setAppliedPermissionDateFrom: React.Dispatch<React.SetStateAction<string>>;
  appliedPermissionDateTo: string;
  setAppliedPermissionDateTo: React.Dispatch<React.SetStateAction<string>>;
  searchQuery: string;
  setSearchQuery: React.Dispatch<React.SetStateAction<string>>;
  permissionPage: number;
  setPermissionPage: React.Dispatch<React.SetStateAction<number>>;
  selectedPermissionIds: string[];
  setSelectedPermissionIds: React.Dispatch<React.SetStateAction<string[]>>;
  permissions: any[];
  students: any[];
  hostels: any[];
  isWarden: boolean;
  isPermissionsLoading: boolean;
  isLoadingAllPermissions: boolean;
  isShowingAllPermissions: boolean;
  allowBulkPermissionManagement: boolean;
  isDeletingPermissions: boolean;
  isHidingPermissions: boolean;
  loading: boolean;
  filteredPermissions: any[];
  pagedPermissions: any[];
  permissionPageCount: number;
  permissionPageStart: number;
  permissionPageEnd: number;
  permissionResultCount: number;
  permissionPageSize: number;
  pendingPermissionsCount?: number | null;
  fetchPermissions: (statusArg?: string, forceRefresh?: boolean, fetchAll?: boolean, targetHostel?: string, targetOffset?: number) => Promise<boolean> | void;
  fetchStudents: (refresh?: boolean) => Promise<void> | void;
  handleBulkDeletePermissions: () => Promise<void> | void;
  handleBulkHidePermissions: (hide: boolean) => Promise<void> | void;
  handleStatusChange: (id: string, newStatus: "allowed" | "rejected", targetRole?: "warden" | "dean") => Promise<void> | void;
  handleManualToggle: (studentId: string, currentStatus: "in" | "out", requestType?: string, customReason?: string) => Promise<void> | void;
  handleProfileClick: (s: any) => void;
  openEditLeaveModal: (perm: any) => void;
  setActiveConsentVideoUrl: (url: string | null) => void;
  formatToDDMMYYYY: (d: any, time?: boolean) => string;
  formatDateDDMMYYYY: (d: any) => string;
  getInitials: (name: string) => string;
  prefetchVideo: (url: string) => Promise<void> | void;
  prefetchedVideoUrls: Record<string, string>;
  userType?: string | null;
}

export default function AdminPermissionsTab({
  currentTab,
  filter,
  setFilter,
  hostelFilter,
  setHostelFilter,
  permissionDateFrom,
  setPermissionDateFrom,
  permissionDateTo,
  setPermissionDateTo,
  appliedPermissionDateFrom,
  setAppliedPermissionDateFrom,
  appliedPermissionDateTo,
  setAppliedPermissionDateTo,
  searchQuery,
  setSearchQuery,
  permissionPage,
  setPermissionPage,
  selectedPermissionIds,
  setSelectedPermissionIds,
  permissions,
  students,
  hostels,
  isWarden,
  isPermissionsLoading,
  isLoadingAllPermissions,
  isShowingAllPermissions,
  allowBulkPermissionManagement,
  isDeletingPermissions,
  isHidingPermissions,
  loading,
  filteredPermissions,
  pagedPermissions,
  permissionPageCount,
  permissionPageStart,
  permissionPageEnd,
  permissionResultCount,
  permissionPageSize,
  pendingPermissionsCount,
  fetchPermissions,
  fetchStudents,
  handleBulkDeletePermissions,
  handleBulkHidePermissions,
  handleStatusChange,
  handleManualToggle,
  handleProfileClick,
  openEditLeaveModal,
  setActiveConsentVideoUrl,
  formatToDDMMYYYY,
  formatDateDDMMYYYY,
  getInitials,
  prefetchVideo,
  prefetchedVideoUrls,
  userType,
}: AdminPermissionsTabProps) {
  return (
              <div className={currentTab === 'permissions' ? 'block space-y-2 md:space-y-6' : 'hidden'}>

                <div className="flex flex-col md:flex-row md:items-center justify-between gap-2 md:gap-4">

                    <div className="flex bg-[#F3F4F6] p-1 rounded-xl w-full max-w-sm md:max-w-md lg:max-w-xl">

                      <button

                        onClick={() => {

                          setFilter("all");

                          fetchPermissions("all", true, !!searchQuery.trim() || !!appliedPermissionDateFrom || !!appliedPermissionDateTo);

                        }}

                        className={`flex-1 px-2 md:px-4 py-1.5 md:py-2 rounded-lg text-[11px] md:text-sm font-medium transition-colors ${filter === "all" ? "bg-blue-600 text-background" : "bg-filler text-foreground hover:bg-[#E8E8E6]"}`}

                      >

                        All

                      </button>

                      <button

                        onClick={() => {

                          setFilter("pending");

                          fetchPermissions("pending", true, !!searchQuery.trim() || !!appliedPermissionDateFrom || !!appliedPermissionDateTo);

                        }}

                        className={`flex-1 px-2 md:px-4 py-1.5 md:py-2 rounded-lg text-[11px] md:text-sm font-medium whitespace-nowrap transition-colors ${filter === "pending" ? "bg-blue-600 text-background" : "bg-filler text-foreground hover:bg-[#E8E8E6]"}`}

                      >

                        Pending{typeof pendingPermissionsCount === "number" ? ` (${pendingPermissionsCount})` : ""}

                      </button>

                      <button

                        onClick={() => {

                          setFilter("allowed");

                          fetchPermissions("allowed", true, !!searchQuery.trim() || !!appliedPermissionDateFrom || !!appliedPermissionDateTo);

                        }}

                        className={`flex-1 px-2 md:px-4 py-1.5 md:py-2 rounded-lg text-[11px] md:text-sm font-medium transition-colors ${filter === "allowed" ? "bg-blue-600 text-background" : "bg-filler text-foreground hover:bg-[#E8E8E6]"}`}

                      >

                        Accepted

                      </button>

                      <button

                        onClick={() => {

                          setFilter("rejected");

                          fetchPermissions("rejected", true, !!searchQuery.trim() || !!appliedPermissionDateFrom || !!appliedPermissionDateTo);

                        }}

                        className={`flex-1 px-2 md:px-4 py-1.5 md:py-2 rounded-lg text-[11px] md:text-sm font-medium transition-colors ${filter === "rejected" ? "bg-blue-600 text-background" : "bg-filler text-foreground hover:bg-[#E8E8E6]"}`}

                      >

                        Rejected

                      </button>

                      {allowBulkPermissionManagement && (

                        <button

                          onClick={() => {

                            setFilter("hidden");

                            fetchPermissions("hidden", true, !!searchQuery.trim() || !!appliedPermissionDateFrom || !!appliedPermissionDateTo);

                          }}

                          className={`flex-1 px-2 md:px-4 py-1.5 md:py-2 rounded-lg text-[11px] md:text-sm font-medium transition-colors ${filter === "hidden" ? "bg-slate-800 text-white font-bold" : "bg-filler text-foreground hover:bg-[#E8E8E6]"}`}

                        >

                          👁️ Hidden

                        </button>

                      )}

                    </div>



                    {allowBulkPermissionManagement && filteredPermissions.length > 0 && (

                      <label className="flex items-center gap-2 px-3 py-1.5 bg-blue-50 hover:bg-blue-100 rounded-lg cursor-pointer text-xs font-bold text-blue-700 transition-colors border border-blue-200 shrink-0">

                        <input

                          type="checkbox"

                          checked={selectedPermissionIds.length > 0 && selectedPermissionIds.length === filteredPermissions.length}

                          onChange={(e) => {

                            if (e.target.checked) {

                              setSelectedPermissionIds(filteredPermissions.map(p => p._id));

                            } else {

                              setSelectedPermissionIds([]);

                            }

                          }}

                          className="w-4 h-4 text-blue-600 rounded focus:ring-blue-500 cursor-pointer"

                        />

                        <span>Select All ({filteredPermissions.length})</span>

                      </label>

                    )}



                    <div className="flex items-center gap-2 flex-1 max-w-sm md:max-w-md lg:max-w-none w-full">

                      <select

                        name="admin_hostel_filter_dropdown"

                        autoComplete="off"

                        data-form-type="other"

                        value={hostelFilter}

                        onChange={(e) => {

                          setHostelFilter(e.target.value);

                          fetchPermissions(filter, false, isShowingAllPermissions || !!searchQuery.trim() || !!appliedPermissionDateFrom || !!appliedPermissionDateTo, e.target.value);

                        }}

                        disabled={isWarden}

                        className={`h-8 md:h-9 px-2 md:px-3 rounded-lg border border-solid border-[#9CA3AF] bg-white text-foreground text-xs md:text-sm focus:outline-none focus:border-foreground min-w-[90px] md:min-w-[120px] ${isWarden ? 'opacity-70 cursor-not-allowed' : ''}`}

                      >

                        <option value="all">Hostel</option>

                        {hostels.map((h) => (

                          <option key={h._id || h.name} value={h.name.toUpperCase()}>{h.name.toUpperCase()}</option>

                        ))}

                      </select>



                      <div className="relative flex-1">

                        <div className="absolute left-2.5 md:left-3 top-1/2 transform -translate-y-1/2">

                          <svg className="w-3.5 h-3.5 md:w-4 md:h-4 text-secondary" fill="none" stroke="currentColor" viewBox="0 0 24 24">

                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />

                          </svg>

                        </div>

                        <input

                          type="text"

                          name="admin_student_permission_search"

                          autoComplete="off"

                          data-form-type="other"

                          data-lpignore="true"

                          placeholder="Search student..."

                          value={searchQuery}

                          onChange={(e) => {

                              setSearchQuery(e.target.value);

                              if (e.target.value.length > 0 && students.length === 0) {

                                  fetchStudents();

                              }

                          }}

                          className="w-full pl-8 md:pl-9 pr-2.5 md:pr-3 h-8 md:h-9 text-xs md:text-sm rounded-lg border border-solid border-[#9CA3AF] bg-white text-foreground placeholder:text-secondary focus:outline-none focus:border-foreground"

                        />

                      </div>

                    </div>

                  </div>



                  <div className="space-y-1.5 md:space-y-2">

                    <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] items-end gap-1.5 sm:gap-2 rounded-xl border border-slate-200 bg-white p-2 sm:p-3">

                    <label className="flex min-w-0 flex-col gap-0.5 sm:gap-1 text-[9px] sm:text-[10px] font-bold text-slate-600">

                      From date

                      <input

                        type="date"

                        value={permissionDateFrom}

                        max={permissionDateTo || undefined}

                        onClick={(event) => {

                          if (typeof event.currentTarget.showPicker === "function") event.currentTarget.showPicker();

                        }}

                        onChange={(event) => setPermissionDateFrom(event.target.value)}

                        className="h-7.5 sm:h-9 w-full min-w-0 rounded-md sm:rounded-lg border border-slate-300 px-1 text-[9px] text-slate-800 focus:border-blue-500 focus:outline-none sm:px-2 sm:text-xs"

                      />

                    </label>

                    <label className="flex min-w-0 flex-col gap-0.5 sm:gap-1 text-[9px] sm:text-[10px] font-bold text-slate-600">

                      To date

                      <input

                        type="date"

                        value={permissionDateTo}

                        min={permissionDateFrom || undefined}

                        onClick={(event) => {

                          if (typeof event.currentTarget.showPicker === "function") event.currentTarget.showPicker();

                        }}

                        onChange={(event) => setPermissionDateTo(event.target.value)}

                        className="h-7.5 sm:h-9 w-full min-w-0 rounded-md sm:rounded-lg border border-slate-300 px-1 text-[9px] text-slate-800 focus:border-blue-500 focus:outline-none sm:px-2 sm:text-xs"

                      />

                    </label>

                    <div className="ml-auto flex shrink-0 items-center gap-1 sm:gap-1.5 max-[380px]:col-span-3">

                      <button

                        type="button"

                        disabled={(!!permissionDateFrom && !!permissionDateTo && permissionDateFrom > permissionDateTo) || isLoadingAllPermissions}

                        onClick={async () => {

                          if ((permissionDateFrom || permissionDateTo || searchQuery.trim()) && !isShowingAllPermissions) {

                            const loaded = await fetchPermissions(filter, true, true);

                            if (!loaded) return;

                          }

                          setAppliedPermissionDateFrom(permissionDateFrom);

                          setAppliedPermissionDateTo(permissionDateTo);

                          setPermissionPage(0);

                        }}

                        className="h-7.5 sm:h-9 shrink-0 rounded-md sm:rounded-lg bg-blue-600 px-2 sm:px-3 text-[9px] font-bold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50 sm:text-[11px]"

                      >

                        Apply dates

                      </button>

                      <button

                        type="button"

                        disabled={!permissionDateFrom && !permissionDateTo && !appliedPermissionDateFrom && !appliedPermissionDateTo}

                        onClick={() => {

                          setPermissionDateFrom("");

                          setPermissionDateTo("");

                          setAppliedPermissionDateFrom("");

                          setAppliedPermissionDateTo("");

                          setPermissionPage(0);

                        }}

                        className="h-7.5 sm:h-9 shrink-0 rounded-md sm:rounded-lg border border-slate-300 px-1.5 sm:px-2.5 text-[9px] font-bold text-slate-600 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50 sm:text-[11px]"

                      >

                        Clear

                      </button>

                    </div>

                    {!!permissionDateFrom && !!permissionDateTo && permissionDateFrom > permissionDateTo && (

                      <p className="w-full text-[10px] font-semibold text-rose-600">From date must be on or before the To date.</p>

                    )}

                    </div>



                    {permissionPageCount > 1 && (

                      <div className="flex items-center justify-center gap-2 sm:gap-3 py-0.5 sm:py-1">

                      <button

                        type="button"

                        aria-label="Previous 5 permissions"

                        disabled={permissionPage === 0 || isPermissionsLoading || isLoadingAllPermissions}

                        onClick={async () => {

                          const nextPage = Math.max(0, permissionPage - 1);

                          if (isShowingAllPermissions) {

                            setPermissionPage(nextPage);

                          } else if (await fetchPermissions(filter, true, false, undefined, nextPage * permissionPageSize)) {

                            setPermissionPage(nextPage);

                          }

                        }}

                        className="flex h-7 w-7 sm:h-9 sm:w-9 items-center justify-center rounded-md sm:rounded-lg border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"

                      >

                        <svg className="h-3.5 w-3.5 sm:h-4 sm:w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">

                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />

                        </svg>

                      </button>

                        <span className="min-w-[95px] sm:min-w-[110px] text-center text-[10px] sm:text-xs font-semibold text-slate-600">

                          Showing {permissionPageStart}-{permissionPageEnd} of {permissionResultCount}

                        </span>

                      <button

                        type="button"

                        aria-label="Next 5 permissions"

                        disabled={permissionPage >= permissionPageCount - 1 || isPermissionsLoading || isLoadingAllPermissions}

                        onClick={async () => {

                          const nextPage = Math.min(permissionPageCount - 1, permissionPage + 1);

                          if (isShowingAllPermissions) {

                            setPermissionPage(nextPage);

                          } else if (await fetchPermissions(filter, true, false, undefined, nextPage * permissionPageSize)) {

                            setPermissionPage(nextPage);

                          }

                        }}

                        className="flex h-7 w-7 sm:h-9 sm:w-9 items-center justify-center rounded-md sm:rounded-lg border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"

                      >

                        <svg className="h-3.5 w-3.5 sm:h-4 sm:w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">

                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />

                        </svg>

                      </button>

                      </div>

                    )}

                  </div>



                  <div className="space-y-3 lg:space-y-0 lg:grid lg:grid-cols-4 lg:gap-2.5">

                    {(isPermissionsLoading && permissions.length === 0) ? (

                      <div className="lg:col-span-4 flex flex-col items-center justify-center py-12 gap-3 bg-white/40 rounded-2xl border border-gray-100 shadow-sm animate-pulse">

                        <div className="h-8 w-8 animate-spin rounded-full border-2 border-gray-300 border-t-blue-600"></div>

                        <p className="text-blue-600 font-bold text-sm">Loading permissions... Please wait</p>

                      </div>

                    ) : filteredPermissions.length === 0 ? (

                      <p className="lg:col-span-4 text-secondary text-center py-8">No permissions found</p>

                    ) : (

                      pagedPermissions.map((permission) => {

                        const student = (typeof permission.studentId === "object" && permission.studentId !== null)

                          ? permission.studentId

                          : (permission.student || (permission as any).students || (students.find(s => (s.id || (s as any)._id) === permission.studentId)) || null);

                        if (!student) return null;



                        const initials = getInitials(student.name);

                        const profilePic = student.profilePicture && student.profilePicture.trim() !== "" && student.profilePicture !== "undefined";



                        const isCancelled = permission.status === 'cancelled' || permission.wardenStatus === 'cancelled' || permission.deanStatus === 'cancelled';

                        const isApproved = permission.status === 'allowed' || permission.status === 'approved' || permission.deanStatus === 'allowed' || permission.deanStatus === 'approved';

                        const isRejected = permission.status === 'rejected' || permission.wardenStatus === 'rejected' || permission.deanStatus === 'rejected';

                        const isLeaveExpired = (permission.status === 'expired' || permission.wardenStatus === 'expired' || permission.deanStatus === 'expired') || (

                          !isApproved && !isRejected && !isCancelled && permission.toDateTime ? Date.now() > new Date(permission.toDateTime).getTime() : false

                        );



                        return (

                          <div key={permission._id} className="rounded-lg border border-solid border-[#9CA3AF] bg-filler p-2 md:p-3 lg:p-2.5">

                            <div className="flex flex-row items-start md:items-stretch gap-2 md:gap-4 lg:gap-2">

                              {allowBulkPermissionManagement && (

                                <div className="flex items-center justify-center shrink-0 pr-1.5 md:pr-2 border-r border-gray-200/60 my-auto self-center">

                                  <input

                                    type="checkbox"

                                    checked={selectedPermissionIds.includes(permission._id)}

                                    onChange={(e) => {

                                      const pId = permission._id;

                                      if (e.target.checked) {

                                        setSelectedPermissionIds(prev => [...prev, pId]);

                                      } else {

                                        setSelectedPermissionIds(prev => prev.filter(id => id !== pId));

                                      }

                                    }}

                                    className="w-4 h-4 md:w-5 md:h-5 text-blue-600 rounded border-gray-300 focus:ring-blue-500 cursor-pointer shadow-sm"

                                  />

                                </div>

                              )}

                              <div className="flex-1 min-w-0 flex flex-col md:flex-row lg:flex-col gap-2 md:gap-4 lg:gap-2 items-stretch">

                                {/* Left Side: Student Info & Approvals (Full width on desktop) */}

                                <div className="w-full md:w-[390px] lg:w-full shrink-0 flex flex-row md:flex-col gap-1 md:gap-2.5 lg:gap-2">

                                  <div className="flex flex-col flex-1 min-w-0 md:w-full">

                                    <div className="flex items-start gap-2 md:gap-3 lg:gap-2 w-full">

                                      <button

                                        onClick={() => handleProfileClick((student._id || student.id)?.toString())}

                                        className="w-10 h-10 md:w-11 md:h-11 lg:w-9 lg:h-9 rounded-md border border-blue-500 bg-foreground text-background flex items-center justify-center font-semibold text-sm flex-shrink-0 overflow-hidden cursor-pointer hover:opacity-80 transition-opacity"

                                      >

                                        {profilePic ? (

                                          <img 

                                            src={student.profilePicture} 

                                            alt={student.name} 

                                            loading="eager"

                                            decoding="async"

                                            className="w-full h-full object-cover" 

                                            onError={(e) => {

                                              e.currentTarget.style.display = 'none';

                                              if (e.currentTarget.parentElement) {

                                                e.currentTarget.parentElement.innerText = initials;

                                              }

                                            }}

                                          />

                                        ) : (

                                          initials

                                        )}

                                      </button>

                                      <div className="flex-1 min-w-0">

                                        <div className="flex items-center gap-1.5 flex-wrap">

                                          <p className="text-[10px] sm:text-[10.5px] md:text-[11px] font-semibold text-foreground uppercase tracking-tight leading-tight">{student.name}</p>

                                          {String(permission.requestType || '').toLowerCase().includes('short') ? (

                                            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-amber-50 text-amber-700 border border-amber-300 text-[7.5px] md:text-[9px] font-black uppercase tracking-wider">

                                              <span>⏱️</span> SHORT-LEAVE

                                            </span>

                                          ) : (

                                            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-purple-50 text-purple-700 border border-purple-200 text-[7.5px] md:text-[9px] font-black uppercase tracking-wider">

                                              <span>🏠</span> HOME-LEAVE

                                            </span>

                                          )}

                                        </div>

                                        <div className="flex flex-col md:flex-row lg:flex-wrap md:items-center gap-0.5 md:gap-1.5 lg:gap-x-1 lg:gap-y-0 mt-0.5 text-[8px] sm:text-[9px] md:text-[10px] lg:text-[8.5px] text-secondary font-medium md:whitespace-nowrap lg:whitespace-normal">

                                          <span className="whitespace-nowrap leading-tight">

                                            {formatToDDMMYYYY(permission.fromDateTime, true)} <span className="opacity-70">•</span> to

                                          </span>

                                          <span className="whitespace-nowrap leading-tight">

                                            {formatToDDMMYYYY(permission.toDateTime, true)}

                                          </span>

                                        </div>

                                      </div>

                                    </div>



                                    {/* Action & Duration Row - starting under the avatar with Duration on the left */}

                                    {/* Action & Duration Row */}

                                    {(() => {

                                      const fromMs = permission.fromDateTime ? new Date(permission.fromDateTime).getTime() : 0;

                                      const toMs = permission.toDateTime ? new Date(permission.toDateTime).getTime() : 0;

                                      let durationStr = "";

                                      if (fromMs && toMs && toMs > fromMs) {

                                        const diffMs = toMs - fromMs;

                                        const totalHours = Math.floor(diffMs / (1000 * 60 * 60));

                                        const days = Math.floor(totalHours / 24);

                                        const hours = totalHours % 24;

                                        if (days > 0 && hours > 0) durationStr = `${days}d ${hours}h`;

                                        else if (days > 0) durationStr = `${days}d`;

                                        else if (hours > 0) durationStr = `${hours}h`;

                                        else durationStr = `${Math.round(diffMs / 60000)}m`;

                                      }



                                      return (

                                        <div className="mt-1.5 flex items-center gap-1 flex-wrap shrink-0 md:pl-[56px] lg:pl-0">

                                          <div className="flex items-center flex-wrap gap-1 w-full max-w-full">

                                            {durationStr && (

                                              <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-blue-50/90 text-blue-800 border border-blue-200 text-[8.5px] md:text-[10px] font-bold shadow-2xs leading-tight whitespace-nowrap shrink-0">

                                                <span className="text-slate-500 font-semibold">Duration:</span>

                                                <span className="font-extrabold text-blue-700">{durationStr}</span>

                                              </span>

                                            )}

                                            {!isCancelled && !isLeaveExpired && !isApproved && (

                                              <button

                                                onClick={() => openEditLeaveModal(permission)}

                                                className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-blue-50 text-blue-700 border border-blue-200 hover:bg-blue-100 transition-colors text-[8.5px] md:text-[10px] font-bold shadow-2xs w-fit cursor-pointer leading-tight whitespace-nowrap shrink-0"

                                                title="Edit Leave Dates / Extend Return Date"

                                              >

                                                <span>✏️</span> Edit Leave

                                              </button>

                                            )}

                                            {student.studentStatus === 'out' && (

                                              <span className="md:hidden inline-flex items-center gap-1 shrink-0 whitespace-nowrap">

                                                <span className="text-[7px] font-black text-amber-600 uppercase tracking-tighter">Status</span>

                                                <button

                                                  onClick={() => handleManualToggle((student._id || student.id)?.toString(), "out")}

                                                  className="py-0.5 px-2 rounded bg-amber-500 text-white text-[7.5px] font-black uppercase tracking-wider hover:bg-amber-600 shadow-2xs transition-all active:scale-95 cursor-pointer leading-tight whitespace-nowrap"

                                                >

                                                  MARK IN

                                                </button>

                                              </span>

                                            )}

                                          </div>

                                        </div>

                                      );

                                    })()}

                                  </div>

                                  

                                  {/* Permissions Block under name */}

                                  <div className="pl-0 md:pl-[56px] lg:pl-0 shrink-0 md:w-full">

                                    <div className="flex flex-col items-start gap-1 md:gap-1.5 lg:gap-1 origin-top-left border border-gray-200 rounded-md p-1 sm:p-1.5 md:p-2 lg:p-1.5 bg-white/40 shadow-sm w-full max-w-[155px] sm:max-w-[185px] md:max-w-[255px] lg:max-w-none">

                                      {/* Row 1: PARENT */}

                                      <div className="flex items-center justify-between w-full gap-0.5 sm:gap-1">

                                        <span className="w-8 sm:w-10 md:w-12 shrink-0 inline-block text-[7.5px] sm:text-[8.5px] md:text-[10px] font-black text-secondary uppercase whitespace-nowrap tracking-tighter text-left">

                                          Parent

                                        </span>

                                        <div className="flex-1 flex items-center justify-center text-center px-0.5 min-w-0">

                                          {permission.parentConsentUrl ? (

                                            <button

                                              onMouseEnter={() => prefetchVideo(permission.parentConsentUrl!)}

                                              onClick={(e) => {

                                                e.preventDefault();

                                                setActiveConsentVideoUrl(

                                                  resolveConsentVideoSrc(

                                                    permission.parentConsentUrl!,

                                                    prefetchedVideoUrls

                                                  )

                                                );

                                              }}

                                              className="inline-flex items-center justify-center text-[6px] sm:text-[7px] md:text-[8px] font-black text-indigo-600 bg-indigo-50 border border-indigo-200 px-1 py-0.5 rounded uppercase tracking-wider hover:bg-indigo-100 transition-all gap-0.5 cursor-pointer whitespace-nowrap shadow-2xs"

                                              title="Play Consent Video"

                                            >

                                              🎥 Play Video

                                            </button>

                                          ) : permission.parentStatus === "rejected" ? (

                                            <span className="inline-flex items-center justify-center text-[6px] sm:text-[7px] md:text-[8px] font-bold text-red-600 bg-red-50 px-1 py-0.5 rounded uppercase border border-red-100 text-center tracking-wider whitespace-nowrap">

                                              Rejected

                                            </span>

                                          ) : permission.parentStatus === "allowed" ? (

                                            <span className="inline-flex items-center justify-center text-[6px] sm:text-[7px] md:text-[8px] font-bold text-green-600 bg-green-50 px-1 py-0.5 rounded uppercase border border-green-100 text-center tracking-wider whitespace-nowrap">

                                              Accepted

                                            </span>

                                          ) : (

                                            <span className="inline-flex items-center justify-center text-[6px] sm:text-[7px] md:text-[8px] font-bold text-yellow-600 bg-yellow-50 px-1 py-0.5 rounded uppercase border border-yellow-100 text-center tracking-wider whitespace-nowrap">

                                              Pending

                                            </span>

                                          )}

                                        </div>

                                        <div className="shrink-0 flex items-center gap-1 sm:gap-1.5 md:gap-2.5 lg:gap-1.5">

                                          <div className={`w-3.5 h-3.5 sm:w-4 sm:h-4 md:w-7 md:h-7 lg:w-[18px] lg:h-[18px] rounded-md lg:rounded border flex items-center justify-center transition-all bg-white shadow-2xs ${permission.parentStatus === "allowed" ? "border-green-300 !bg-green-50 text-green-600 shadow-sm" : "border-gray-200 text-gray-400"} cursor-default`}>

                                            <svg className="w-2 h-2 sm:w-2.5 sm:h-2.5 md:w-4 md:h-4 lg:w-2.5 lg:h-2.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" /></svg>

                                          </div>

                                          <div className={`w-3.5 h-3.5 sm:w-4 sm:h-4 md:w-7 md:h-7 lg:w-[18px] lg:h-[18px] rounded-md lg:rounded border flex items-center justify-center transition-all bg-white shadow-2xs ${permission.parentStatus === "rejected" ? "border-red-500 !bg-red-50 text-red-600 shadow-sm" : "border-gray-200 text-gray-400"} cursor-default`}>

                                            <svg className="w-2 h-2 sm:w-2.5 sm:h-2.5 md:w-4 md:h-4 lg:w-2.5 lg:h-2.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M6 18L18 6M6 6l12 12" /></svg>

                                          </div>

                                        </div>

                                      </div>



                                      {/* Row 2: WARDEN */}

                                      <div className="flex items-center justify-between w-full mt-0.5 lg:mt-0 gap-0.5 sm:gap-1">

                                        <span className="w-8 sm:w-10 md:w-12 shrink-0 inline-block text-[7.5px] sm:text-[8.5px] md:text-[10px] font-black text-secondary uppercase whitespace-nowrap tracking-tighter text-left">

                                          Warden

                                        </span>

                                        <div className="flex-1 flex items-center justify-center text-center px-0.5 min-w-0">

                                          {isCancelled ? (

                                            <span className="inline-flex items-center justify-center text-[6px] sm:text-[7px] md:text-[8px] font-bold text-slate-600 bg-slate-100 px-1 py-0.5 rounded uppercase tracking-wider border border-slate-200 text-center whitespace-nowrap">

                                              Cancelled

                                            </span>

                                          ) : isLeaveExpired ? (

                                            <span className="inline-flex items-center justify-center text-[6px] sm:text-[7px] md:text-[8px] font-bold text-rose-600 bg-rose-50 px-1 py-0.5 rounded uppercase tracking-wider border border-rose-200 text-center whitespace-nowrap">

                                              Expired

                                            </span>

                                          ) : permission.wardenStatus === "rejected" ? (

                                            <span className="inline-flex items-center justify-center text-[6px] sm:text-[7px] md:text-[8px] font-bold text-red-600 bg-red-50 px-1 py-0.5 rounded uppercase tracking-wider border border-red-100 text-center whitespace-nowrap">

                                              Rejected

                                            </span>

                                          ) : permission.wardenStatus === "allowed" ? (

                                            <span className="inline-flex items-center justify-center text-[6px] sm:text-[7px] md:text-[8px] font-bold text-green-600 bg-green-50 px-1 py-0.5 rounded uppercase tracking-wider border border-green-100 text-center whitespace-nowrap">

                                              Accepted

                                            </span>

                                          ) : (

                                            <span className="inline-flex items-center justify-center text-[6px] sm:text-[7px] md:text-[8px] font-bold text-yellow-600 bg-yellow-50 px-1 py-0.5 rounded uppercase tracking-wider border border-yellow-100 text-center whitespace-nowrap">

                                              Pending

                                            </span>

                                          )}

                                        </div>

                                        <div className="shrink-0 flex items-center gap-1 sm:gap-1.5 md:gap-2.5 lg:gap-1.5">

                                          <button

                                            onClick={() => {

                                              if (isCancelled) return showToast("Cannot modify: Leave has been cancelled by the student.", "error");

                                              if (isLeaveExpired) return showToast("Cannot modify: Leave end date has already passed.", "error");

                                              if (userType === "warden" || userType === "admin" || userType === "superadmin") handleStatusChange(permission._id, "allowed", "warden");

                                            }}

                                            disabled={(userType !== "warden" && userType !== "admin" && userType !== "superadmin") || isLeaveExpired || isCancelled}

                                            className={`w-3.5 h-3.5 sm:w-4 sm:h-4 md:w-7 md:h-7 lg:w-[18px] lg:h-[18px] rounded-md lg:rounded border flex items-center justify-center transition-all bg-white shadow-2xs ${permission.wardenStatus === "allowed" ? "border-green-300 !bg-green-50 text-green-600 shadow-sm" : "border-gray-200 text-gray-400 hover:border-green-300 hover:bg-green-50/50"} ${(userType !== "warden" && userType !== "admin" && userType !== "superadmin") || isLeaveExpired || isCancelled ? "cursor-not-allowed opacity-50" : "cursor-pointer"}`}

                                          >

                                            <svg className="w-2 h-2 sm:w-2.5 sm:h-2.5 md:w-4 md:h-4 lg:w-2.5 lg:h-2.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" /></svg>

                                          </button>

                                          <button

                                            onClick={() => {

                                              if (isCancelled) return showToast("Cannot modify: Leave has been cancelled by the student.", "error");

                                              if (isLeaveExpired) return showToast("Cannot modify: Leave end date has already passed.", "error");

                                              if (userType === "warden" || userType === "admin" || userType === "superadmin") handleStatusChange(permission._id, "rejected", "warden");

                                            }}

                                            disabled={(userType !== "warden" && userType !== "admin" && userType !== "superadmin") || isLeaveExpired || isCancelled}

                                            className={`w-3.5 h-3.5 sm:w-4 sm:h-4 md:w-7 md:h-7 lg:w-[18px] lg:h-[18px] rounded-md lg:rounded border flex items-center justify-center transition-all bg-white shadow-2xs ${permission.wardenStatus === "rejected" ? "border-red-500 !bg-red-50 text-red-600 shadow-sm" : "border-gray-200 text-gray-400 hover:border-red-300 hover:bg-red-50/50"} ${(userType !== "warden" && userType !== "admin" && userType !== "superadmin") || isLeaveExpired || isCancelled ? "cursor-not-allowed opacity-50" : "cursor-pointer"}`}

                                          >

                                            <svg className="w-2 h-2 sm:w-2.5 sm:h-2.5 md:w-4 md:h-4 lg:w-2.5 lg:h-2.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M6 18L18 6M6 6l12 12" /></svg>

                                          </button>

                                        </div>

                                      </div>



                                      {/* Row 3: DEAN */}

                                      <div className="flex items-center justify-between w-full mt-0.5 lg:mt-0 gap-0.5 sm:gap-1">

                                        <span className="w-8 sm:w-10 md:w-12 shrink-0 inline-block text-[7.5px] sm:text-[8.5px] md:text-[10px] font-black text-secondary uppercase whitespace-nowrap tracking-tighter text-left">

                                          Dean

                                        </span>

                                        <div className="flex-1 flex items-center justify-center text-center px-0.5 min-w-0">

                                          {isCancelled ? (

                                            <span className="inline-flex items-center justify-center text-[6px] sm:text-[7px] md:text-[8px] font-bold text-slate-600 bg-slate-100 px-1 py-0.5 rounded uppercase tracking-wider border border-slate-200 text-center whitespace-nowrap">

                                              Cancelled

                                            </span>

                                          ) : isLeaveExpired ? (

                                            <span className="inline-flex items-center justify-center text-[6px] sm:text-[7px] md:text-[8px] font-bold text-rose-600 bg-rose-50 px-1 py-0.5 rounded uppercase tracking-wider border border-rose-200 text-center whitespace-nowrap">

                                              Expired

                                            </span>

                                          ) : permission.deanStatus === "rejected" ? (

                                            <span className="inline-flex items-center justify-center text-[6px] sm:text-[7px] md:text-[8px] font-bold text-red-600 bg-red-50 px-1 py-0.5 rounded uppercase tracking-wider border border-red-100 text-center whitespace-nowrap">

                                              Rejected

                                            </span>

                                          ) : permission.deanStatus === "allowed" ? (

                                            <span className="inline-flex items-center justify-center text-[6px] sm:text-[7px] md:text-[8px] font-bold text-green-600 bg-green-50 px-1 py-0.5 rounded uppercase tracking-wider border border-green-100 text-center whitespace-nowrap">

                                              Accepted

                                            </span>

                                          ) : (

                                            <span className="inline-flex items-center justify-center text-[6px] sm:text-[7px] md:text-[8px] font-bold text-yellow-600 bg-yellow-50 px-1 py-0.5 rounded uppercase tracking-wider border border-yellow-100 text-center whitespace-nowrap">

                                              Pending

                                            </span>

                                          )}

                                        </div>

                                        <div className="shrink-0 flex items-center gap-1 sm:gap-1.5 md:gap-2.5 lg:gap-1.5">

                                          <button

                                            onClick={() => {

                                              if (isCancelled) return showToast("Cannot modify: Leave has been cancelled by the student.", "error");

                                              if (isLeaveExpired) return showToast("Cannot modify: Leave end date has already passed.", "error");

                                              if (userType === "admin" || userType === "superadmin" || userType === "dean") handleStatusChange(permission._id, "allowed", "dean");

                                            }}

                                            disabled={(userType !== "admin" && userType !== "superadmin" && userType !== "dean") || isLeaveExpired || isCancelled}

                                            className={`w-3.5 h-3.5 sm:w-4 sm:h-4 md:w-7 md:h-7 lg:w-[18px] lg:h-[18px] rounded-md lg:rounded border flex items-center justify-center transition-all bg-white shadow-2xs ${permission.deanStatus === "allowed" ? "border-green-600 !bg-green-500 text-white shadow-md scale-105" : "border-gray-200 text-gray-400 hover:border-green-300 hover:bg-green-50/50"} ${((userType !== "admin" && userType !== "superadmin" && userType !== "dean") || isLeaveExpired || isCancelled) ? "cursor-not-allowed opacity-50" : "cursor-pointer"}`}

                                          >

                                            <svg className="w-2 h-2 sm:w-2.5 sm:h-2.5 md:w-4 md:h-4 lg:w-2.5 lg:h-2.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" /></svg>

                                          </button>

                                          <button

                                            onClick={() => {

                                              if (isCancelled) return showToast("Cannot modify: Leave has been cancelled by the student.", "error");

                                              if (isLeaveExpired) return showToast("Cannot modify: Leave end date has already passed.", "error");

                                              if (userType === "admin" || userType === "superadmin" || userType === "dean") handleStatusChange(permission._id, "rejected", "dean");

                                            }}

                                            disabled={(userType !== "admin" && userType !== "superadmin" && userType !== "dean") || isLeaveExpired || isCancelled}

                                            className={`w-3.5 h-3.5 sm:w-4 sm:h-4 md:w-7 md:h-7 lg:w-[18px] lg:h-[18px] rounded-md lg:rounded border flex items-center justify-center transition-all bg-white shadow-2xs ${permission.deanStatus === "rejected" ? "border-red-500 !bg-red-50 text-red-600 shadow-sm" : "border-gray-200 text-gray-400 hover:border-red-300 hover:bg-red-50/50"} ${((userType !== "admin" && userType !== "superadmin" && userType !== "dean") || isLeaveExpired || isCancelled) ? "cursor-not-allowed opacity-50" : "cursor-pointer"}`}

                                          >

                                            <svg className="w-2 h-2 sm:w-2.5 sm:h-2.5 md:w-4 md:h-4 lg:w-2.5 lg:h-2.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M6 18L18 6M6 6l12 12" /></svg>

                                          </button>

                                        </div>

                                      </div>

                                      

                                      {/* Manual Campus Toggle for Wardens */}

                                      {student.studentStatus === 'out' && (

                                        <div className="hidden md:flex items-center gap-1.5 md:gap-2 w-full mt-0.5 md:mt-1 pt-0.5 md:pt-1 border-t border-gray-100">

                                          <span className="text-[7px] md:text-[10px] font-black text-amber-600 uppercase whitespace-nowrap tracking-tighter w-auto md:w-12 text-left">Status</span>

                                          <button

                                            onClick={() => handleManualToggle((student._id || student.id)?.toString(), "out")}

                                            className="flex-1 py-0.5 md:py-1.5 px-1.5 md:px-2 rounded md:rounded-lg bg-amber-500 text-white text-[7px] md:text-[9px] font-black uppercase tracking-wider md:tracking-widest hover:bg-amber-600 shadow-2xs md:shadow-sm transition-all active:scale-95 cursor-pointer leading-tight"

                                          >

                                            MARK IN

                                          </button>

                                        </div>

                                      )}

                                    </div>

                                  </div>

                                </div>



                                {/* Vertical Separator (tablet only; stacked on mobile & desktop) */}

                                <div className="hidden md:block lg:hidden w-[1px] md:w-[2px] bg-blue-500/20 my-1 rounded-full"></div>



                                {/* Reason Message & Applied On (below approvals on desktop) */}

                                <div className="flex-1 min-w-0 flex flex-col justify-center lg:justify-end">

                                  <div className="bg-white/40 p-2 md:p-3 lg:p-2 rounded-lg border border-gray-100 h-full lg:h-auto flex flex-wrap lg:flex-col items-center lg:items-stretch justify-between gap-2 lg:gap-1.5">

                                    <p className="text-[10px] md:text-xs lg:text-[10px] text-foreground/90 font-medium leading-relaxed italic text-justify lg:text-left break-words">

                                      "{permission.reason}"

                                    </p>

                                    {permission.createdAt && (

                                      <span className="ml-auto lg:ml-0 lg:self-end lg:mt-0 inline-flex items-center max-w-full shrink-0 px-2 lg:px-1.5 py-0.5 rounded-md border border-dotted border-blue-500 bg-blue-50/70 text-[8.5px] md:text-[10px] lg:text-[8.5px] font-bold text-blue-700 whitespace-nowrap animate-pulse">

                                        Applied on: {formatToDDMMYYYY(permission.createdAt, true).replace(", ", " @ ")}

                                      </span>

                                    )}

                                  </div>

                                </div>

                              </div>

                            </div>

                          </div>

                        );

                      })

                    )}

                  </div>



                  {permissionPageCount > 1 && (

                    <div className="flex items-center justify-center gap-3 py-1">

                      <button

                        type="button"

                        aria-label="Previous 5 permissions"

                        disabled={permissionPage === 0 || isPermissionsLoading || isLoadingAllPermissions}

                        onClick={async () => {

                          const nextPage = Math.max(0, permissionPage - 1);

                          if (isShowingAllPermissions) {

                            setPermissionPage(nextPage);

                          } else if (await fetchPermissions(filter, true, false, undefined, nextPage * permissionPageSize)) {

                            setPermissionPage(nextPage);

                          }

                        }}

                        className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"

                      >

                        <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">

                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />

                        </svg>

                      </button>

                      <span className="min-w-[110px] text-center text-xs font-semibold text-slate-600">

                        Showing {permissionPageStart}-{permissionPageEnd} of {permissionResultCount}

                      </span>

                      <button

                        type="button"

                        aria-label="Next 5 permissions"

                        disabled={permissionPage >= permissionPageCount - 1 || isPermissionsLoading || isLoadingAllPermissions}

                        onClick={async () => {

                          const nextPage = Math.min(permissionPageCount - 1, permissionPage + 1);

                          if (isShowingAllPermissions) {

                            setPermissionPage(nextPage);

                          } else if (await fetchPermissions(filter, true, false, undefined, nextPage * permissionPageSize)) {

                            setPermissionPage(nextPage);

                          }

                        }}

                        className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"

                      >

                        <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">

                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />

                        </svg>

                      </button>

                    </div>

                  )}



                  {allowBulkPermissionManagement && selectedPermissionIds.length > 0 && (

                    <div className="fixed bottom-4 sm:bottom-6 left-1/2 -translate-x-1/2 z-50 bg-slate-900/95 text-white px-3 py-2 sm:px-5 sm:py-3 rounded-2xl shadow-2xl border border-slate-700/60 backdrop-blur-md flex items-center justify-between sm:justify-start gap-1.5 sm:gap-4 w-[92vw] max-w-lg animate-in slide-in-from-bottom duration-300">

                      <div className="flex items-center gap-1.5 sm:gap-2 font-bold text-[11px] sm:text-sm text-slate-200 shrink-0">

                        <span className="w-5 h-5 sm:w-6 sm:h-6 rounded-full bg-blue-600 text-white flex items-center justify-center text-[10px] sm:text-xs font-black">

                          {selectedPermissionIds.length}

                        </span>

                        <span className="hidden xs:inline">Selected</span>

                      </div>

                      <div className="h-4 sm:h-6 w-[1px] bg-slate-700 shrink-0"></div>

                      <div className="flex items-center gap-1.5 sm:gap-2 flex-1 justify-end sm:justify-start">

                        {filter === 'hidden' ? (

                          <button

                            onClick={() => handleBulkHidePermissions(false)}

                            disabled={isHidingPermissions}

                            className="px-2.5 py-1.5 sm:px-3.5 sm:py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-[10px] sm:text-xs font-bold transition-all flex items-center gap-1 border border-emerald-500 active:scale-95 disabled:opacity-50 whitespace-nowrap shadow-md"

                          >

                            <span>👁️</span> <span className="hidden sm:inline">Unhide Selected</span><span className="sm:hidden">Unhide</span>

                          </button>

                        ) : (

                          <button

                            onClick={() => handleBulkHidePermissions(true)}

                            disabled={isHidingPermissions}

                            className="px-2.5 py-1.5 sm:px-3.5 sm:py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-100 rounded-xl text-[10px] sm:text-xs font-bold transition-all flex items-center gap-1 border border-slate-700 active:scale-95 disabled:opacity-50 whitespace-nowrap"

                          >

                            <span>👁️</span> <span className="hidden sm:inline">Hide from Dashboard</span><span className="sm:hidden">Hide</span>

                          </button>

                        )}

                        <button

                          onClick={handleBulkDeletePermissions}

                          disabled={isDeletingPermissions}

                          className="px-2.5 py-1.5 sm:px-3.5 sm:py-1.5 bg-red-600 hover:bg-red-500 text-white rounded-xl text-[10px] sm:text-xs font-bold transition-all flex items-center gap-1 shadow-md shadow-red-900/30 active:scale-95 disabled:opacity-50 whitespace-nowrap"

                        >

                          <span>🗑️</span> <span className="hidden sm:inline">Delete Selected</span><span className="sm:hidden">Delete</span>

                        </button>

                        <button

                          onClick={() => setSelectedPermissionIds([])}

                          className="p-1 sm:p-1.5 text-slate-400 hover:text-white rounded-lg transition-colors ml-0.5 shrink-0"

                          title="Cancel Selection"

                        >

                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>

                        </button>

                      </div>

                    </div>

                  )}

              </div>
  );
}
