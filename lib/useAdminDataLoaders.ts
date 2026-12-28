"use client";

import React, { useEffect, useRef } from "react";
import { auth } from "@/lib/firebase";
import { showToast, showConfirm, showPrompt } from "@/lib/toast";
import { CACHE_KEYS, CACHE_DURATION, getActiveTenantSlug, getTenantCacheKeys, isOgiTenantSession } from "@/lib/adminConstants";
import { preloadFastImagesBatch } from "@/app/components/FastAvatar";

interface UseAdminDataLoadersProps {
  [key: string]: any;
}

export function useAdminDataLoaders(props: UseAdminDataLoadersProps) {
  const {
    currentTab,
    filter,
    setFilter = () => {},
    students = [],
    setStudents = () => {},
    permissions = [],
    setPermissions = () => {},
    attendanceLogs = [],
    setAttendanceLogs = () => {},
    adminNotifications = [],
    setAdminNotifications = () => {},
    anomalyAlerts = [],
    setAnomalyAlerts = () => {},
    newMessage = {},
    setNewMessage = () => {},
    isWarden = false,
    wardenHostelName = "",
    title = "",
    authorizedHostels = [],
    isAttendanceWindowActive = false,
    showAllEntryLogs = false,
    setShowAllEntryLogs = () => {},
    showAllAbsentees = false,
    setShowAllAbsentees = () => {},
    attendanceHistoryStudentId = null,
    attendanceHistoryStartDate = "",
    attendanceHistoryEndDate = "",
    attendanceHistorySelectedHostel = "all",
    showGatepassOverlay = false,
    setShowGatepassOverlay = () => {},
    paymentStatusFilter = "all",
    paymentSearch = "",
    selectedDate = "",
    editingNotificationId = null,
    setEditingNotificationId = () => {},
    entryLogsRef = { current: null },
    absenteesRef = { current: null },
    setHostels = () => {},
    setHostelsConfig = () => {},
    setStudentsLoading = () => {},
    setIsPermissionsLoading = () => {},
    setIsLoadingAllPermissions = () => {},
    setIsShowingAllPermissions = () => {},
    setTotalPermissionsCount = () => {},
    setPendingPermissionsCount = () => {},
    setAttendanceSummary = () => {},
    setAttendanceLogsLoading = () => {},
    setAnomalyAlertsLoading = () => {},
    setAttendanceHistoryLogs = () => {},
    setAttendanceHistoryLoading = () => {},
    setSendingMessage = () => {},
    setDashboardStats = () => {},
    setHostelStats = () => {},
    setPresentStudentIds = () => {},
    presentStudentIds = [],
    setSelectedRoomStudents = () => {},
    setSelectedStudent = () => {},
    setLastUpdated = () => {},
    setShowSetupWizard = () => {},
    setIsListExpanded = () => {},
    setEnableGateCameraScan = () => {},
    setEnableManualAttendance = () => {},
    setEnableVideoVoiceCall = () => {},
    setQrScanCooldownMinutes = () => {},
    superAdminNotifications = true,
    deanNotifications = true,
    wardenNotifications = true,
    isListExpanded = false,
    showSetupWizard = false,
    hostelFilter = "all",
    attendanceHostelFilter = "all",
    fetchBankSettings = async () => {},
    fetchAttendanceTimeSettings = async () => {},
    fetchHostelLocations = async () => {},
    fetchSystemSettings = async () => {},
    allowBulkPermissionManagement = false,
    showAllStudents = false,
    studentsLoading = false,
    payments = [],
    fetchAdminPayments = async () => {},
  } = props;
  const fetchHostels = async (forceRefresh = false): Promise<boolean> => {
    try {
      const targetSlug = getActiveTenantSlug();
      const tenantKeys = getTenantCacheKeys(targetSlug);

      // 1. Initial fast display from tenant-scoped cache (prevents blank/stutter on load for every campus)
      const cached = localStorage.getItem(tenantKeys.HOSTELS);

      if (cached) {
        try {
          const parsed = JSON.parse(cached);

          if (Array.isArray(parsed) && parsed.length > 0) {
            setHostels(parsed);
            setHostelsConfig(parsed);
          }
        } catch (e) {
          localStorage.removeItem(tenantKeys.HOSTELS);
        }
      }

      const userTypeHeader = (typeof window !== "undefined" ? localStorage.getItem("userType") : null) || "superadmin";

      // 2. Query admin hostels first; only hit /api/hostels as fallback if primary request fails
      let freshHostels: any[] = [];
      let foundFresh = false;

      try {
        const adminRes = await fetch(`/api/admin/hostels?tenant=${targetSlug}`, {
          cache: "no-cache",
          headers: { "x-user-type": userTypeHeader }
        });
        if (adminRes.ok) {
          const aData = await adminRes.json();
          if (aData.success && Array.isArray(aData.hostels)) {
            freshHostels = aData.hostels;
            foundFresh = true;
          }
        }
      } catch (_) {}

      if (!foundFresh) {
        try {
          const publicRes = await fetch(`/api/hostels?tenant=${targetSlug}`, {
            cache: "no-store",
            headers: { "x-user-type": userTypeHeader }
          });
          if (publicRes.ok) {
            const pData = await publicRes.json();
            if (Array.isArray(pData.hostels)) {
              freshHostels = pData.hostels;
              foundFresh = true;
            }
          }
        } catch (_) {}
      }

      if (foundFresh) {
        setHostels(freshHostels);
        setHostelsConfig(freshHostels);

        if (freshHostels.length > 0) {
          try {
            localStorage.setItem(tenantKeys.HOSTELS, JSON.stringify(freshHostels));
          } catch (e) {
            console.warn("Failed to cache hostels");
          }
        }
        return true;
      }
      return false;
    } catch (error) {
      console.warn("Silent fallback: Error fetching hostels:", error);
      return false;
    }
  };

  useEffect(() => {
    const handleGlobalClick = () => {
      if (isListExpanded) setIsListExpanded(false);
      if (showSetupWizard) setShowSetupWizard(false);
    };
    window.addEventListener("click", handleGlobalClick);
    return () => window.removeEventListener("click", handleGlobalClick);
  }, [isListExpanded, showSetupWizard]);

  const fetchStudents = async (forceRefresh = false): Promise<boolean> => {
    try {
      let hasCache = false;
      const tenantKeys = getTenantCacheKeys();

      // 1. Immediately read from tenant-scoped cache first for instant display on every campus
      if (!forceRefresh) {
        const cached = localStorage.getItem(tenantKeys.STUDENTS);

        if (cached) {
          try {
            const parsed = JSON.parse(cached);

            if (Array.isArray(parsed) && parsed.length > 0) {
              setStudents(parsed);
              preloadFastImagesBatch(parsed.map((s: any) => s.profilePicture), 36);
              hasCache = true;
            }
          } catch (e) {
            console.warn("Error parsing student cache", e);
          }
        }

        // ⚡ STALE-WHILE-REVALIDATE: Display from cache instantly in 0ms, while fetching live server database in background
      }

      // If we don't have cache, show loading spinner. Otherwise, fetch in the background silently.

      if (!hasCache) {
        setStudentsLoading(true);
      }

      // ⚡ OPTIMIZED: Fetch lightweight data (no big images) to save bandwidth

      const userTypeHeader = (typeof window !== "undefined" ? localStorage.getItem("userType") : null) || "superadmin";
      const targetSlug = getActiveTenantSlug();
      const url = new URL("/api/students?light=true", window.location.origin);
      url.searchParams.set("tenant", targetSlug);

      let response = await fetch(url.href, {
        cache: "no-cache",
        headers: { "x-user-type": userTypeHeader },
      });
      // Retry once on transient 5xx server/DB pool errors during manual sync
      if (!response.ok && response.status >= 500 && forceRefresh) {
        await new Promise((resolve) => setTimeout(resolve, 400));
        response = await fetch(url.href, {
          cache: "no-cache",
          headers: { "x-user-type": userTypeHeader },
        });
      }
      if (!response.ok) {
        if (response.status === 401 || response.status === 403) {
          let shouldRedirectToLogin = false;
          try {
            const sessionRes = await fetch(`/api/auth/session?tenant=${encodeURIComponent(targetSlug)}`, { cache: "no-store" });
            if (sessionRes.ok) {
              const sessionData = await sessionRes.json().catch(() => null);
              const staffRoles = new Set(["admin", "dean", "warden", "superadmin"]);
              if (!sessionData?.authenticated || !staffRoles.has(sessionData?.role)) {
                shouldRedirectToLogin = true;
              }
            }
          } catch {}

          if (shouldRedirectToLogin) {
            try {
              localStorage.removeItem("userType");
              document.cookie = "userType=; path=/; max-age=0; SameSite=Lax";
            } catch {}
            showToast("Session expired — please log in again.", "error");
            const tenantSuffix = targetSlug && targetSlug !== "default" ? `&tenant=${encodeURIComponent(targetSlug)}` : "";
            window.location.replace(`/login?session=expired${tenantSuffix}`);
            return false;
          }
          showToast("Session expired or unauthorized — please log out and log in again to sync live data.", "error");
        } else if (forceRefresh) {
          showToast(`Failed to sync students (HTTP ${response.status})`, "error");
        }
        return false;
      }
      const data = await response.json();

      if (data.students) {
        const formattedStudents = data.students.map((s: any) => ({
          id: s._id,
          name: s.name,
          email: s.email,
          phoneNumber: s.phoneNumber,
          hostelName: s.hostelName,
          roomNumber: s.room_number || s.roomNumber,
          profilePicture: s.profilePicture || null,
          dob: s.dob,
          category: s.category,
          fatherName: s.fatherName,
          fatherNumber: s.fatherNumber,
          motherName: s.motherName,
          motherNumber: s.motherNumber,
          permanentAddress: s.permanentAddress || s.homePinCode,
          homePinCode: s.permanentAddress || s.homePinCode,
          erpInformation: s.erpInformation,
          joiningDate: s.joiningDate,
          branch: s.branch,
          collegeName: s.collegeName,
          year: s.year,
          semester: s.semester,
          section: s.section,
          floorNumber: s.floorNumber,
          localGuardianAddress: s.localGuardianAddress,
          localGuardianPhoneNumber: s.localGuardianPhoneNumber,
          homeState: s.homeState,
          studentStatus: s.studentStatus || "in",
          registrationId: s.registrationId,
          isProfileLocked: s.isProfileLocked || false,
          deviceId: s.deviceId,
          webAuthnCredentials: s.webAuthnCredentials || [],
          deviceResetCount: s.deviceResetCount || 0,
          deviceHistory: s.deviceHistory || [],
          attendanceMode: s.attendanceMode || "default",
          outingType: s.outingType,
          activeGatePass: s.activeGatePass || null,
          leaveFrom: s.leaveFrom || null,
          leaveTo: s.leaveTo || null,
          leaveReason: s.leaveReason || null,
          checkOutIstDate: s.checkOutIstDate || null,
          checkOutIstTime: s.checkOutIstTime || null,
          permissions: [],
          gender: s.gender || "",
          dynamicFields: s.dynamicFields || {}
        }));
        setStudents(formattedStudents);
        preloadFastImagesBatch(formattedStudents.map((s: any) => s.profilePicture), 36);
        setLastUpdated(new Date());

        try {
          localStorage.setItem(tenantKeys.STUDENTS, JSON.stringify(formattedStudents));
          localStorage.setItem(tenantKeys.TIMESTAMP, Date.now().toString());
        } catch (e) {
          console.warn("Failed to cache students", e);
        }
        return true;
      }
      return false;
    } catch (error) {
      console.warn("Silent fallback: Error fetching students:", error);
      return false;
    } finally {
      setStudentsLoading(false);
    }
  };

  const fetchPermissions = async (statusArg?: string, forceRefresh = false, fetchAll = false, targetHostel?: string, targetOffset = 0): Promise<boolean> => {
    const status = statusArg || filter;
    const activeHostelFilter = targetHostel !== undefined ? targetHostel : hostelFilter;
    const targetSlug = getActiveTenantSlug();
    const tenantKeys = getTenantCacheKeys(targetSlug);
    const pageSize = typeof window !== "undefined" && window.matchMedia("(min-width: 1024px)").matches ? 8 : 5;
    let hydratedCache = false;

    // ⚡ STALE-WHILE-REVALIDATE: Show cached initial rows at 0ms while ALWAYS fetching live DB below
    if (
      !fetchAll &&
      targetOffset === 0 &&
      status === "all" &&
      activeHostelFilter === "all" &&
      !isWarden &&
      permissions.length === 0 &&
      typeof window !== "undefined"
    ) {
      try {
        const cached = sessionStorage.getItem(tenantKeys.PERMISSIONS) || localStorage.getItem(tenantKeys.PERMISSIONS);
        const cachedTotal = localStorage.getItem(tenantKeys.PERMISSIONS_TOTAL);
        if (cached) {
          const parsed = JSON.parse(cached);
          if (Array.isArray(parsed) && parsed.length > 0) {
            setPermissions(parsed.slice(0, pageSize));
            if (cachedTotal) setTotalPermissionsCount(Number(cachedTotal) || parsed.length);
            hydratedCache = true;
          }
        }
      } catch (_) {}
    }

    if (fetchAll) {
      setIsLoadingAllPermissions(true);
    } else if (!hydratedCache) {
      setIsPermissionsLoading(true);
    }

    try {
      const limitQuery = fetchAll ? '' : `&limit=${pageSize}`;
      const offsetQuery = !fetchAll && targetOffset > 0 ? `&offset=${targetOffset}` : '';
      const excludeInactiveQuery = status === "all" ? '&excludeInactive=true' : '';
      const url = new URL(`/api/permissions?light=true&status=${status}${limitQuery}${offsetQuery}${excludeInactiveQuery}`, window.location.origin);
      url.searchParams.set("tenant", targetSlug);

      // ⚡ WARDEN FILTER: Automatically scope permissions to warden's assigned hostels

      if (isWarden) {
          if (wardenHostelName) url.searchParams.set("hostelName", wardenHostelName);

          if (authorizedHostels && authorizedHostels.length > 0) {
              url.searchParams.set("authorizedHostels", JSON.stringify(authorizedHostels));
          }
      } else if (activeHostelFilter !== "all") {
          // If Dean selects a specific hostel, fetch permissions for that hostel

          url.searchParams.set("hostelName", activeHostelFilter);
      }

      const userTypeHeader = (typeof window !== "undefined" ? localStorage.getItem("userType") : null) || (title === "Super Admin Dashboard" ? "superadmin" : "admin");
      const response = await fetch(url.toString(), {
        cache: "no-cache",
        credentials: "include",
        headers: { "x-user-type": userTypeHeader },
      });
      const data = await response.json();

      // Handle both success and error responses

      if (data.permissions !== undefined && response.ok) {
        const list = Array.isArray(data.permissions) ? data.permissions : [];
        setPermissions(list);
        setTotalPermissionsCount(data.total || list.length);
        if (typeof data.pendingCount === "number") {
          setPendingPermissionsCount(data.pendingCount);
        }
        setIsShowingAllPermissions(fetchAll);

        if (list.length > 0) {
          try {
            sessionStorage.setItem(tenantKeys.PERMISSIONS, JSON.stringify(list));
            localStorage.setItem(tenantKeys.PERMISSIONS, JSON.stringify(list));

            if (data.total) {
              localStorage.setItem(tenantKeys.PERMISSIONS_TOTAL, String(data.total));
            }
          } catch (e) {}
        }

        return true;
      } else if (!response.ok) {
        console.warn(`Permissions API returned status ${response.status}`, data);

        // 🛡️ PRESERVE EXISTING CACHE ON NETWORK/AUTH ERROR: Do not wipe UI to empty

        if (permissions.length === 0 && typeof window !== "undefined") {
          const cached = sessionStorage.getItem(tenantKeys.PERMISSIONS) || localStorage.getItem(tenantKeys.PERMISSIONS);

          if (cached) {
            try {
              const parsed = JSON.parse(cached);

              if (Array.isArray(parsed) && parsed.length > 0) {
                setPermissions(parsed);
              }
            } catch (e) {}
          }
        }

        return false;
      }

      return false;
    } catch (error) {
      console.warn("Silent fallback: Error fetching permissions:", error);
      return false;
    } finally {
      setIsPermissionsLoading(false);

      if (fetchAll) {
        setIsLoadingAllPermissions(false);
      }
    }
  };

  const fetchAttendanceSummary = async (): Promise<boolean> => {
    try {
      const targetSlug = getActiveTenantSlug();
      const userTypeHeader = (typeof window !== "undefined" ? localStorage.getItem("userType") : null) || "superadmin";
      const url = new URL(`/api/admin/attendance-summary?date=${selectedDate}`, window.location.origin);
      url.searchParams.set("tenant", targetSlug);

      // ⚡ WARDEN FILTER: Automatically scope summary stats to warden's assigned hostels

      if (isWarden) {
          if (wardenHostelName) url.searchParams.set("hostelName", wardenHostelName);

          if (authorizedHostels && authorizedHostels.length > 0) {
              url.searchParams.set("authorizedHostels", JSON.stringify(authorizedHostels));
          }
      }

      const response = await fetch(url.href, {
        headers: { "x-user-type": userTypeHeader }
      });
      if (!response.ok) return false;
      const data = await response.json();

      if (data.success) {
        setAttendanceSummary(data.summary);
        setPresentStudentIds(data.presentStudentIds);

        // ⚡ BANDWIDTH OPTIMIZATION: Populate global and hostel-specific stats

        if (data.stats) {
          setDashboardStats(data.stats);
        }

        if (data.hostelStats) {
          setHostelStats(data.hostelStats);
        }

        // ⚡ Sync Global Toggle across all dashboards (Wardens & Admins)

        if (data.enableManualAttendance !== undefined) {
          setEnableManualAttendance(data.enableManualAttendance);
        }

        setLastUpdated(new Date());
        return true;
      }
      return false;
    } catch (error: any) {
      console.warn("Silent fallback: Error fetching attendance summary:", error?.message || error);
      return false;
    }
  };

  const fetchAttendanceLogs = async () => {
    try {
      setAttendanceLogsLoading(true);
      const activeFilter = (currentTab === "rooms" || currentTab === "alerts") ? "all" : attendanceHostelFilter;

      // Fetch default attendance logs and render instantly

      const targetSlug = getActiveTenantSlug();
      const userTypeHeader = (typeof window !== "undefined" ? localStorage.getItem("userType") : null) || "superadmin";
      const logsUrl = new URL(`/api/admin/attendance?date=${selectedDate}&hostelName=${activeFilter}`, window.location.origin);
      logsUrl.searchParams.set("tenant", targetSlug);

      const logsRes = await fetch(logsUrl.href, {
        headers: { "x-user-type": userTypeHeader }
      });

      if (logsRes.ok) {
        const logsData = await logsRes.json();

        if (logsData.success) {
          setAttendanceLogs(logsData.attendance || []);
        }
      }
    } catch (error: any) {
      console.error("Error fetching detailed attendance logs:", error.message);
    } finally {
      setAttendanceLogsLoading(false);
    }

    // Fetch anomaly alerts in the background asynchronously

    fetchAnomalyAlertsInBackground();
  };

  const fetchAnomalyAlertsInBackground = async () => {
    try {
      const activeFilter = (currentTab === "rooms" || currentTab === "alerts") ? "all" : attendanceHostelFilter;
      const url = new URL('/api/admin/anomaly-alerts', window.location.origin);

      if (isWarden) {
        if (wardenHostelName) url.searchParams.set("hostelName", wardenHostelName);

        if (authorizedHostels && authorizedHostels.length > 0) {
          url.searchParams.set("authorizedHostels", JSON.stringify(authorizedHostels));
        }
      } else if (activeFilter && activeFilter !== "all") {
        url.searchParams.set("hostelName", activeFilter);
      }

      const anomalyRes = await fetch(url.href);

      if (anomalyRes.ok) {
        const anomalyData = await anomalyRes.json();

        if (anomalyData.success) {
          setAnomalyAlerts(anomalyData.alerts || []);
        }
      }
    } catch (e: any) {
      console.error("Error fetching anomaly alerts in background:", e.message);
    }
  };

  const fetchAnomalyAlerts = async () => {
    try {
      setAnomalyAlertsLoading(true);
      const activeFilter = (currentTab === "rooms" || currentTab === "alerts") ? "all" : attendanceHostelFilter;
      const url = new URL('/api/admin/anomaly-alerts', window.location.origin);

      if (isWarden) {
        if (wardenHostelName) url.searchParams.set("hostelName", wardenHostelName);

        if (authorizedHostels && authorizedHostels.length > 0) {
          url.searchParams.set("authorizedHostels", JSON.stringify(authorizedHostels));
        }
      } else if (activeFilter && activeFilter !== "all") {
        url.searchParams.set("hostelName", activeFilter);
      }

      const res = await fetch(url.href);

      if (res.ok) {
        const data = await res.json();

        if (data.success) {
          setAnomalyAlerts(data.alerts || []);
        }
      }
    } catch (e: any) {
      console.error("Error fetching anomaly alerts:", e.message);
    } finally {
      setAnomalyAlertsLoading(false);
    }
  };

  const fetchStudentHistory = async () => {
    if (!attendanceHistoryStudentId) return;

    try {
      setAttendanceHistoryLoading(true);
      const queryParams = new URLSearchParams();
      queryParams.append("studentId", attendanceHistoryStudentId);
      if (attendanceHistoryStartDate) queryParams.append("startDate", attendanceHistoryStartDate);
      if (attendanceHistoryEndDate) queryParams.append("endDate", attendanceHistoryEndDate);
      const response = await fetch(`/api/admin/attendance?${queryParams.toString()}`);
      if (!response.ok) throw new Error("Failed to fetch history");
      const data = await response.json();

      if (data.success) {
        setAttendanceHistoryLogs(data.attendance);
      }
    } catch (error) {
      console.error(error);
      showToast("Failed to fetch student history.", "error");
    } finally {
      setAttendanceHistoryLoading(false);
    }
  };

  const fetchAdminNotifications = async () => {
    try {
      const targetSlug = getActiveTenantSlug();
      const userTypeHeader = (typeof window !== "undefined" ? localStorage.getItem("userType") : null) || "superadmin";
      const response = await fetch(`/api/admin/notifications?tenant=${targetSlug}`, {
        cache: "no-store",
        headers: { "x-user-type": userTypeHeader }
      });
      if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
      const data = await response.json();

      if (data.success) {
        setAdminNotifications(data.notifications);
      }
    } catch (error: any) {
      console.warn("Silent fallback: Error fetching notifications:", error?.message || error);
    }
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];

    if (file) {
      const reader = new FileReader();

      reader.onloadend = () => {
        setNewMessage((prev: any) => ({ ...prev, image: reader.result as string }));
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSendMessage = async () => {
    if (!newMessage.message) return;

    try {
      setSendingMessage(true);
      const senderId = localStorage.getItem("firebaseUID") || localStorage.getItem("userType");

      // Calculate expiry date

      let expiresAt = null;

      if (newMessage.expiryHours !== "never") {
        expiresAt = new Date();
        expiresAt.setHours(expiresAt.getHours() + parseInt(newMessage.expiryHours));
      }

      const senderRole = isWarden ? "warden" : (title === "Super Admin Dashboard" ? "superadmin" : "dean");
      const url = "/api/admin/notifications";
      const method = editingNotificationId ? "PATCH" : "POST";
      const body = editingNotificationId

        ? { id: editingNotificationId, message: newMessage.message, priority: newMessage.priority, expiryHours: newMessage.expiryHours, senderRole }

        : { ...newMessage, senderId, senderRole, senderHostel: wardenHostelName || "", expiresAt };

      const response = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      if (!response.ok) throw new Error(`Failed to ${editingNotificationId ? 'update' : 'send'} message: ${response.status}`);
      const data = await response.json();

      if (data.success) {
        alert(editingNotificationId ? "Notification updated successfully!" : "Notification broadcasted successfully!");

        setNewMessage({
          message: "",
          targetType: "all",
          targetHostel: "",
          targetStudentId: "",
          priority: "normal",
          image: "",
          expiryHours: "24"
        });
        setEditingNotificationId(null);
        fetchAdminNotifications();
      } else {
        alert(data.error || `Failed to ${editingNotificationId ? 'update' : 'broadcast'} notification`);
      }
    } catch (error) {
      console.error("Error sending message:", error);
    } finally {
      setSendingMessage(false);
    }
  };

  const handleDeleteNotification = async (id: string) => {
    if (!id || id === 'undefined') {
      showToast("Error: Missing broadcast ID", "error");
      return;
    }

    if (!await showConfirm("Are you sure you want to delete this broadcast? This action cannot be undone.")) return;

    try {
      const roleQuery = isWarden ? "&role=warden" : "&role=admin";
      const res = await fetch(`/api/admin/notifications?id=${id}${roleQuery}`, { method: "DELETE" });
      const data = await res.json();

      if (data.success) {
        showToast("✅ Broadcast message deleted successfully!", "success");
        fetchAdminNotifications();
      } else {
        showToast(data.error || "Failed to delete notification", "error");
      }
    } catch (e: any) {
      console.error("Error deleting notification:", e);
      showToast("Error deleting notification: " + e.message, "error");
    }
  };

  const handleCleanup = async (type: "attendance" | "notifications") => {
    if (!await showConfirm(`Are you sure you want to clean up old ${type}? Note: "Clear History (30+ Days)" will only remove records created more than 30 days ago.`)) return;

    try {
      const endpoint = type === "attendance" ? "/api/admin/attendance-cleanup" : "/api/admin/notifications?action=cleanup";
      const response = await fetch(endpoint, { method: "DELETE" });
      if (!response.ok) throw new Error(`Cleanup failed: ${response.status}`);
      const data = await response.json();

      if (data.success) {
        if (data.deletedCount === 0) {
          showToast(`Cleanup finished: 0 records older than 30 days were found. To delete a recent broadcast, click its red DELETE button below.`, "warning");
        } else {
          showToast(`✅ ${type} cleanup successful! ${data.deletedCount} old records removed.`, "success");
        }

        if (type === "attendance") fetchAttendanceLogs();
        else fetchAdminNotifications();
      }
    } catch (error: any) {
      console.error(`Error cleaning up ${type}:`, error);
      showToast(`Error cleaning up ${type}: ` + error.message, "error");
    }
  };



  useEffect(() => {
    const loadData = () => {
      if (typeof window !== "undefined") {
        const urlTenant = new URLSearchParams(window.location.search).get("tenant");
        const activeSlug = getActiveTenantSlug();

        if (urlTenant) {
          const cleanUrlTenant = urlTenant.trim().toLowerCase() === "oist" ? "ogi" : urlTenant.trim().toLowerCase();
          if (cleanUrlTenant && cleanUrlTenant !== "default" && cleanUrlTenant !== "hosteleaze") {
            document.cookie = `tenant-slug=${cleanUrlTenant}; path=/; max-age=15552000; SameSite=Lax`;
            localStorage.setItem("lastTenantSlug", cleanUrlTenant);
          }
        } else if (activeSlug) {
          document.cookie = `tenant-slug=${activeSlug}; path=/; max-age=15552000; SameSite=Lax`;
          localStorage.setItem("lastTenantSlug", activeSlug);
        }
      }

      // Fetch lightweight above-the-fold data first so heavy students?light=true (1MB) never blocks UI settings/counts
      fetchSystemSettings(false);
      fetchAttendanceSummary();
      fetchHostels();
      fetchPermissions('all', true);
      fetchAdminNotifications();
      fetchStudents();
    };
    loadData();
    // Note: hostelLocations are now hydrated from settings.locations inside fetchSystemSettings(false)
    // (eliminates duplicate /api/admin/locations DB queries & HTTP slot contention on mount).
    // Add/edit/delete location actions and manual SYNC DATA still call fetchHostelLocations() directly.
  }, [title]);

  useEffect(() => {
    if (!allowBulkPermissionManagement && filter === "hidden") {
      setFilter("all");
      fetchPermissions("all", true);
    }
  }, [allowBulkPermissionManagement]);

  useEffect(() => {
    if (showAllStudents && students.length === 0 && !studentsLoading) {
      fetchStudents(true);
    }
  }, [showAllStudents, students.length, studentsLoading]);

  const lastAttendanceTabFetchRef = useRef<{ key: string; ts: number }>({ key: "", ts: 0 });

  useEffect(() => {
    // ⚡ INSTANT TAB SWITCH: Fetch attendance summary and logs only when viewing attendance or rooms,
    // skipping redundant refetches when switching back within 20s (saves bandwidth & prevents flicker).
    if (currentTab === "attendance" || currentTab === "rooms") {
      const fetchKey = `${selectedDate}|${attendanceHostelFilter}|${currentTab === "rooms" ? "all" : attendanceHostelFilter}`;
      const now = Date.now();
      if (
        lastAttendanceTabFetchRef.current.key === fetchKey &&
        now - lastAttendanceTabFetchRef.current.ts < 20_000
      ) {
        return;
      }
      lastAttendanceTabFetchRef.current = { key: fetchKey, ts: now };
      fetchAttendanceSummary();
      fetchAttendanceLogs();
    }
  }, [selectedDate, attendanceHostelFilter, currentTab]);

  useEffect(() => {
    // ⚡ INSTANT TAB SWITCH: Use in-memory cached students list for 0ms tab switching

    if (currentTab === "attendance" || currentTab === "rooms") {
      if (students.length === 0) {
        fetchStudents();
      }

      if (permissions.length === 0) {
        fetchPermissions('all');
      }
    }

    if (currentTab === 'permissions' && permissions.length === 0) {
      fetchPermissions('all');
    }

    if (currentTab === 'payments' && (!payments || payments.length === 0)) {
      fetchAdminPayments();
      fetchBankSettings();
    }
  }, [currentTab, paymentStatusFilter, paymentSearch]);

  // Load cached students list immediately on mount for zero-latency tab transitions on every campus

  useEffect(() => {
    const tenantKeys = getTenantCacheKeys();
    const cached = localStorage.getItem(tenantKeys.STUDENTS);

    if (cached) {
      try {
        const parsed = JSON.parse(cached);

        if (parsed && parsed.length > 0) {
          setStudents(parsed);
        }
      } catch (e) {
        console.warn("Failed to load cached students on mount", e);
      }
    }
  }, []);

  const liveFilterRef = useRef({
    selectedDate,
    isWarden,
    wardenHostelName,
    authorizedHostels,
    hostelFilter,
    filter,
    presentStudentIds,
    permissions,
  });
  liveFilterRef.current = {
    selectedDate,
    isWarden,
    wardenHostelName,
    authorizedHostels,
    hostelFilter,
    filter,
    presentStudentIds,
    permissions,
  };
  const seenAttendanceSseRef = useRef<Set<string>>(new Set());
  const seenPermissionSseRef = useRef<Set<string>>(new Set());
  const attendanceSummaryTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // ⚡ UNIVERSAL NATIVE REAL-TIME EVENT STREAM (Works with MongoDB, Prisma, Supabase, Postgres)

  // Automatically pushes live gatepass scan events (IN / OUT) to Warden & Dean dashboards instantly!

  useEffect(() => {
    if (typeof window === "undefined") return;
    let eventSource: EventSource | null = null;
    let reconnectTimeout: any = null;
    const connectSSE = () => {
      try {
        const activeSlug = getActiveTenantSlug();
        const sseUrl = activeSlug
          ? `/api/admin/events?tenant=${encodeURIComponent(activeSlug)}`
          : "/api/admin/events";
        eventSource = new EventSource(sseUrl);

        eventSource.addEventListener("gate_status", (event: MessageEvent) => {
          try {
            const data = JSON.parse(event.data);
            console.log("⚡ [LIVE_GATE_EVENT] Received live scan:", data);
            if (!data || !data.studentId) return;
            const targetStudentId = String(data.studentId);
            const newStatus: "in" | "out" = data.studentStatus || (data.action === "checkin" ? "in" : "out");

            setStudents((prev: any[]) => {
              const updated = prev.map((s: any) => {
                const sId = (s.id || s._id)?.toString();

                if (sId === targetStudentId) {
                  return {
                    ...s,
                    studentStatus: newStatus,
                    outingType: newStatus === "in" ? undefined : (data.outingType || s.outingType || "outing"),
                    leaveFrom: newStatus === "in" ? undefined : s.leaveFrom,
                    leaveTo: newStatus === "in" ? undefined : s.leaveTo,
                    leaveReason: newStatus === "in" ? undefined : s.leaveReason,
                    checkOutIstDate: newStatus === "in" ? undefined : s.checkOutIstDate,
                    checkOutIstTime: newStatus === "in" ? undefined : s.checkOutIstTime,
                  };
                }

                return s;
              });

              try {
                localStorage.setItem(getTenantCacheKeys().STUDENTS, JSON.stringify(updated));
              } catch (e) {}

              return updated;
            });

            // Also update selectedRoomStudents if a room modal is currently open

            setSelectedRoomStudents((prev: any[]) => prev.map((s: any) => {
              const sId = (s.id || s._id)?.toString();

              if (sId === targetStudentId) {
                return {
                  ...s,
                  studentStatus: newStatus,
                  outingType: newStatus === "in" ? undefined : (data.outingType || s.outingType || "outing"),
                  leaveFrom: newStatus === "in" ? undefined : s.leaveFrom,
                  leaveTo: newStatus === "in" ? undefined : s.leaveTo,
                  leaveReason: newStatus === "in" ? undefined : s.leaveReason,
                };
              }

              return s;
            }));

            // If the selected student profile is currently open in modal

            setSelectedStudent((prev: any) => {
              if (prev && (prev.id?.toString() === targetStudentId || (prev as any)._id?.toString() === targetStudentId)) {
                return {
                  ...prev,
                  studentStatus: newStatus,
                  outingType: newStatus === "in" ? undefined : (data.outingType || prev.outingType || "outing")
                };
              }

              return prev;
            });

            // Debounce attendance summary/counts refresh during rapid rush-hour scans
            // (individual student status is already updated above in 0ms via SSE).
            if (attendanceSummaryTimerRef.current) {
              clearTimeout(attendanceSummaryTimerRef.current);
            }
            attendanceSummaryTimerRef.current = setTimeout(() => {
              attendanceSummaryTimerRef.current = null;
              fetchAttendanceSummary();
            }, 10_000);
          } catch (err) {
            console.warn("⚠️ Failed to parse SSE gate status event:", err);
          }
        });

        // ⚡ INSTANT CAMPUS-WIDE BROADCAST LISTENER: Realtime sync across all dashboards

        eventSource.addEventListener("gate_settings", (event: MessageEvent) => {
          try {
            const data = JSON.parse(event.data);
            if (!data) return;

            // Instant live toggle update across all open dashboards without refresh

            if (data.enableVideoVoiceCall !== undefined) {
              setEnableVideoVoiceCall(data.enableVideoVoiceCall !== false);
            }

            if (data.qrScanCooldownMinutes !== undefined) {
              setQrScanCooldownMinutes(data.qrScanCooldownMinutes);
            }

            if (data.enableGateCameraScan !== undefined) {
              setEnableGateCameraScan(Boolean(data.enableGateCameraScan));
            }

            if (data.startTime && data.endTime) {
              fetchAttendanceTimeSettings();
            }

            // In-place update of 24h local cache so refresh also keeps latest

            if (typeof window !== "undefined") {
              try {
                const targetSlug = getActiveTenantSlug();
                const cacheKey = `cached_admin_sys_settings_${targetSlug}`;
                const cached = localStorage.getItem(cacheKey);

                if (cached) {
                  const parsed = JSON.parse(cached);

                  if (parsed?.data) {
                    Object.assign(parsed.data, data);
                    localStorage.setItem(cacheKey, JSON.stringify(parsed));
                  }
                }
              } catch (_) {}
            }
          } catch (err) {
            console.warn("⚠️ Failed to parse SSE gate settings event:", err);
          }
        });

        // ⚡ REAL-TIME ATTENDANCE MARKED (In-place React state update, 0 extra HTTP requests)
        eventSource.addEventListener("attendance_marked", (event: MessageEvent) => {
          try {
            const data = JSON.parse(event.data);
            if (!data || !data.studentId) return;

            const current = liveFilterRef.current;
            const todayIST = new Date().toLocaleDateString("en-IN", {
              timeZone: "Asia/Kolkata",
              year: "numeric",
              month: "2-digit",
              day: "2-digit",
            }).split("/").reverse().join("-");
            const activeDate = current.selectedDate || todayIST;
            if (data.date && activeDate && data.date !== activeDate) return;

            const targetId = String(data.studentId);
            const dedupKey = `${activeDate}_${targetId}`;
            const alreadyKnown =
              seenAttendanceSseRef.current.has(dedupKey) ||
              (Array.isArray(current.presentStudentIds) && current.presentStudentIds.includes(targetId));
            seenAttendanceSseRef.current.add(dedupKey);

            setPresentStudentIds((prev: string[]) =>
              prev.includes(targetId) ? prev : [...prev, targetId]
            );

            if (data.hostelName && !alreadyKnown) {
              setAttendanceSummary((prev: Record<string, number>) => {
                const hRaw = String(data.hostelName).trim();
                const matchedKey = Object.keys(prev).find(
                  (k) => k.toLowerCase() === hRaw.toLowerCase()
                ) || hRaw;
                return {
                  ...prev,
                  [matchedKey]: (prev[matchedKey] || 0) + 1,
                };
              });
            }

            setAttendanceLogs((prev: any[]) => {
              const exists = prev.some(
                (log: any) =>
                  String(log.studentId?._id || log.studentId?.id || log.studentId) === targetId &&
                  (!data.date || log.date === data.date)
              );
              if (exists) return prev;
              const newLog = {
                _id: `sse_${targetId}_${data.timestamp || Date.now()}`,
                studentId: targetId,
                registrationId: data.registrationId,
                name: data.name,
                hostelName: data.hostelName,
                roomNumber: data.roomNumber,
                date: data.date,
                istTime: data.istTime,
                istDate: data.istDate,
                status: data.status || "present",
                verificationMethod: data.verificationMethod,
                verifiedBy: data.verifiedBy,
                faceMatchPercentage: data.faceMatchPercentage,
                faceMatchStatus: data.faceMatchStatus,
                needsReview: Boolean(data.needsReview),
                timestamp: new Date(data.timestamp || Date.now()).toISOString(),
              };
              return [newLog, ...prev];
            });
            setLastUpdated(new Date());
          } catch (err) {
            console.warn("⚠️ Failed to parse SSE attendance_marked event:", err);
          }
        });

        // ⚡ REAL-TIME NEW LEAVE REQUEST (In-place React state update, 0 extra HTTP requests)
        eventSource.addEventListener("new_permission", (event: MessageEvent) => {
          try {
            const data = JSON.parse(event.data);
            if (!data || !data.permissionId) return;

            const current = liveFilterRef.current;
            const hostelLower = String(data.hostelName || "").trim().toLowerCase();
            if (current.isWarden) {
              const allowed = [
                ...(Array.isArray(current.authorizedHostels) ? current.authorizedHostels : []),
                ...(current.wardenHostelName ? [current.wardenHostelName] : []),
              ].map((h: string) => String(h).trim().toLowerCase()).filter(Boolean);
              if (allowed.length > 0 && hostelLower && !allowed.includes(hostelLower)) return;
            } else if (current.hostelFilter && current.hostelFilter !== "all") {
              if (hostelLower !== String(current.hostelFilter).trim().toLowerCase()) return;
            }

            const newPerm = {
              _id: data.permissionId,
              id: data.permissionId,
              studentId: {
                _id: data.studentId,
                id: data.studentId,
                name: data.studentName || "Student",
                hostelName: data.hostelName || "",
                roomNumber: data.roomNumber || "",
                registrationId: data.registrationId || "",
                profilePicture: data.profilePicture || "",
              },
              fromDateTime: data.fromDateTime,
              toDateTime: data.toDateTime,
              reason: data.reason || "",
              requestType: data.requestType || "outing",
              status: data.status || "pending",
              wardenStatus: data.wardenStatus || "pending",
              deanStatus: data.deanStatus || "pending",
              parentStatus: data.parentStatus ?? null,
              createdAt: new Date(data.timestamp || Date.now()).toISOString(),
            };

            const permIdStr = String(data.permissionId);
            const alreadyKnownPerm =
              seenPermissionSseRef.current.has(permIdStr) ||
              (Array.isArray(current.permissions) &&
                current.permissions.some((p: any) => String(p._id || p.id) === permIdStr));
            if (alreadyKnownPerm) return;
            seenPermissionSseRef.current.add(permIdStr);

            setPermissions((prev: any[]) => {
              const exists = prev.some(
                (p: any) => String(p._id || p.id) === permIdStr
              );
              if (exists) return prev;
              return [newPerm, ...prev];
            });

            setTotalPermissionsCount((c: number) => (typeof c === "number" ? c + 1 : 1));
            setPendingPermissionsCount((c: number | null) => (typeof c === "number" ? c + 1 : 1));
          } catch (err) {
            console.warn("⚠️ Failed to parse SSE new_permission event:", err);
          }
        });

        // ⚡ REAL-TIME PERMISSION DECISION SYNC ACROSS WARDEN/DEAN TABS
        eventSource.addEventListener("permission_update", (event: MessageEvent) => {
          try {
            const data = JSON.parse(event.data);
            if (!data || !data.permissionId) return;
            setPermissions((prev: any[]) =>
              prev.map((p: any) =>
                String(p._id || p.id) === String(data.permissionId)
                  ? {
                      ...p,
                      ...(data.status !== undefined ? { status: data.status } : {}),
                      ...(data.wardenStatus !== undefined ? { wardenStatus: data.wardenStatus } : {}),
                      ...(data.deanStatus !== undefined ? { deanStatus: data.deanStatus } : {}),
                      ...(data.parentStatus !== undefined ? { parentStatus: data.parentStatus } : {}),
                      ...(data.parentConsentUrl !== undefined ? { parentConsentUrl: data.parentConsentUrl } : {}),
                    }
                  : p
              )
            );
          } catch (err) {
            console.warn("⚠️ Failed to parse SSE permission_update event:", err);
          }
        });

        eventSource.onerror = () => {
          if (eventSource) {
            eventSource.close();
            eventSource = null;
          }

          // Only reconnect if the tab is currently visible

          if (typeof document !== 'undefined' && document.visibilityState === "visible") {
            clearTimeout(reconnectTimeout);
            reconnectTimeout = setTimeout(connectSSE, 5000);
          }
        };
      } catch (err) {
        console.warn("⚠️ EventSource setup failed:", err);
      }
    };
    // Defer initial SSE connection briefly so it doesn't occupy 1 of Chrome's 6 HTTP/1.1 slots during initial load
    if (typeof document === "undefined" || document.visibilityState === "visible") {
      reconnectTimeout = setTimeout(() => {
        if (typeof document === "undefined" || document.visibilityState === "visible") {
          connectSSE();
        }
      }, 1500);
    }

    // ⚡ RESILIENT AUTO-SYNC & TAB SLEEP:
    // When tab is hidden/minimized: disconnect SSE to avoid background connections.

    // Fetch one snapshot after returning to catch up on events missed while disconnected.

    let wasHidden = false;
    let lastVisibilitySummaryAt = Date.now();
    const handleVisibilityOrFocus = () => {
      if (document.visibilityState === "visible") {
        if (!eventSource) {
          connectSSE();
        }

        if (wasHidden) {
          wasHidden = false;
          if (Date.now() - lastVisibilitySummaryAt >= 60000) {
            lastVisibilitySummaryAt = Date.now();
            fetchAttendanceSummary();
          }
        }
      } else if (document.visibilityState === "hidden") {
        wasHidden = true;

        // Tab minimized or inactive: freeze connection to save requests, CPU and battery

        if (eventSource) {
          eventSource.close();
          eventSource = null;
        }

        if (reconnectTimeout) {
          clearTimeout(reconnectTimeout);
          reconnectTimeout = null;
        }
      }
    };
    window.addEventListener("focus", handleVisibilityOrFocus);
    window.addEventListener("pageshow", handleVisibilityOrFocus);
    document.addEventListener("visibilitychange", handleVisibilityOrFocus);

    return () => {
      if (eventSource) {
        eventSource.close();
      }

      clearTimeout(reconnectTimeout);
      if (attendanceSummaryTimerRef.current) {
        clearTimeout(attendanceSummaryTimerRef.current);
        attendanceSummaryTimerRef.current = null;
      }
      window.removeEventListener("focus", handleVisibilityOrFocus);
      window.removeEventListener("pageshow", handleVisibilityOrFocus);
      document.removeEventListener("visibilitychange", handleVisibilityOrFocus);
    };
  }, []);

  // Intercept Native Back Button for Gatepass Overlay

  useEffect(() => {
    const handlePopState = (e: PopStateEvent) => {
      if (showGatepassOverlay) {
        setShowGatepassOverlay(false);
      }
    };

    if (showGatepassOverlay) {
      window.history.pushState({ gatepassOpen: true }, "");
      window.addEventListener("popstate", handlePopState);
    }

    return () => {
      window.removeEventListener("popstate", handlePopState);
    };
  }, [showGatepassOverlay]);

  useEffect(() => {
    // ⚡ OPTIMIZATION: Periodic polling removed to save massive bandwidth.

    // Data is now fetched only on initial load or manual refresh.

    console.log("Dashboard loaded in bandwidth-optimized mode.");
  }, [currentTab, selectedDate, paymentStatusFilter, paymentSearch]);

  // Click outside to collapse expanded sections

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      // Collapse Entry Logs if expanded and clicked outside

      if (showAllEntryLogs && entryLogsRef.current && !entryLogsRef.current.contains(event.target as Node)) {
        setShowAllEntryLogs(false);
      }

      // Collapse Absentees if expanded and clicked outside

      if (showAllAbsentees && absenteesRef.current && !absenteesRef.current.contains(event.target as Node)) {
        setShowAllAbsentees(false);
      }
    };

    // Add event listener when any section is expanded

    if (showAllEntryLogs || showAllAbsentees) {
      document.addEventListener('mousedown', handleClickOutside);
    }

    // Cleanup

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [showAllEntryLogs, showAllAbsentees]);

  return {
    fetchHostels,
    fetchStudents,
    fetchPermissions,
    fetchAttendanceSummary,
    fetchAttendanceLogs,
    fetchAnomalyAlertsInBackground,
    fetchAnomalyAlerts,
    fetchStudentHistory,
    fetchAdminNotifications,
    handleImageUpload,
    handleSendMessage,
    handleDeleteNotification,
    handleCleanup,
  };
}
