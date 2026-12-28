"use client";

import React, { useState, useEffect } from "react";
import { getActiveTenantSlug, isOgiTenantSession, DEFAULT_UNDERTAKING_TEXT, DEFAULT_REGISTRATION_FIELDS } from "@/lib/adminConstants";

interface UseAdminSystemSettingsProps {
  title?: string;
  hostels?: any[];
  fetchHostels?: (force?: boolean) => Promise<any>;
  showHostelSettingsModal?: boolean;
  setLeaveApprovalMethod?: React.Dispatch<React.SetStateAction<string>>;
  setHostelLocations?: React.Dispatch<React.SetStateAction<any[]>>;
  setIsLocationsLoading?: React.Dispatch<React.SetStateAction<boolean>>;
  setBankFormData?: React.Dispatch<React.SetStateAction<any>>;
  setDashboardTitle?: React.Dispatch<React.SetStateAction<string>>;
  setNotificationSettings?: React.Dispatch<React.SetStateAction<any>>;
  isUpdatingSettings: boolean;
  setIsUpdatingSettings: React.Dispatch<React.SetStateAction<boolean>>;
  showToast: (msg: string, type?: "success" | "error" | "info" | "warning") => void;
}

export function useAdminSystemSettings({
  title = "Admin Dashboard",
  hostels = [],
  fetchHostels = async () => {},
  showHostelSettingsModal = false,
  setLeaveApprovalMethod,
  setHostelLocations = () => {},
  setIsLocationsLoading = () => {},
  setBankFormData = () => {},
  setDashboardTitle = () => {},
  setNotificationSettings = () => {},
  isUpdatingSettings,
  setIsUpdatingSettings,
  showToast,
}: UseAdminSystemSettingsProps) {
  const [attendanceTimeSettings, setAttendanceTimeSettings] = useState({
    startTime: "21:00",
    endTime: "22:00"
  });
  const [showAttendanceTimeModal, setShowAttendanceTimeModal] = useState(false);
  const [isUpdatingAttendanceTime, setIsUpdatingAttendanceTime] = useState(false);
  const [showPasswordResetModal, setShowPasswordResetModal] = useState(false);
  const [isUpdatingPassword, setIsUpdatingPassword] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showDeveloperPassword, setShowDeveloperPassword] = useState(true);
  const [newPassword, setNewPassword] = useState("");
  const [deanName, setDeanName] = useState("");
  const [deanEmail, setDeanEmail] = useState("");
  const [deanPhone, setDeanPhone] = useState("");
  const [superAdminPhone, setSuperAdminPhone] = useState("");
  const [isUpdatingSuperAdmin, setIsUpdatingSuperAdmin] = useState(false);

  // System Settings - New Features
  const [showSystemSettingsModal, setShowSystemSettingsModal] = useState(false);
  const [showIdentifierModal, setShowIdentifierModal] = useState(false);
  const [isSavingSystemSettings, setIsSavingSystemSettings] = useState(false);
  const [showChangePreviewModal, setShowChangePreviewModal] = useState(false);
  const [pendingFormBuilderChanges, setPendingFormBuilderChanges] = useState<any[] | null>(null);
  const [showDBExportModal, setShowDBExportModal] = useState(false);
  const [isExportingDB, setIsExportingDB] = useState(false);
  const [hostelsConfig, setHostelsConfig] = useState<any[]>([]);
  const [registrationFields, setRegistrationFields] = useState<Record<string, any>>({});
  const [formBuilderFields, setFormBuilderFields] = useState<any[]>([]);
  const [formBuilderVersions, setFormBuilderVersions] = useState<any[]>([]);
  const [showVersionHistoryModal, setShowVersionHistoryModal] = useState(false);
  const [showTemplateModal, setShowTemplateModal] = useState(false);
  const [selectedTemplateId, setSelectedTemplateId] = useState<string>("college");
  const [requireUndertaking, setRequireUndertaking] = useState(false);
  const [undertakingText, setUndertakingText] = useState("");
  const [savedFormBuilderConfig, setSavedFormBuilderConfig] = useState<any[]>([]);
  const [activeSettingsTab, setActiveSettingsTab] = useState<"general" | "rooms" | "form" | "password" | "bank" | "system" | "audit" | "superadmin" | "subscription" | "notification">("general");
  const [tenantFormData, setTenantFormData] = useState({
    name: "",
    slug: "",
    logo: "",
    address: "",
    email: "",
    phone: "",
    gstin: "",
    contactName: "",
    contactPhone: "",
    primaryColor: "#3b82f6",
    secondaryColor: "#1e40af"
  });
  const [isUpdatingTenant, setIsUpdatingTenant] = useState(false);
  const [developerPassword, setDeveloperPassword] = useState("");
  const [newDeveloperPassword, setNewDeveloperPassword] = useState("");
  const [globalWardenPassword, setGlobalWardenPassword] = useState("");
  const [visiblePasswords, setVisiblePasswords] = useState<Set<string>>(new Set());
  const [overlapRadius, setOverlapRadius] = useState(false);
  const [prioritizeAssignedHostel, setPrioritizeAssignedHostel] = useState(false);
  const [getpassPassword, setGetpassPassword] = useState("");
  const [wifiWhitelist, setWifiWhitelist] = useState<any[]>([]);
  const [enableManualAttendance, setEnableManualAttendance] = useState(false);
  const [enforceUniqueErpId, setEnforceUniqueErpId] = useState(false);
  const [enforceUniquePhone, setEnforceUniquePhone] = useState(false);
  const [enforceUniqueEmail, setEnforceUniqueEmail] = useState(false);
  const [enforceUniqueFace, setEnforceUniqueFace] = useState(false);
  const [aadhaarVerificationMode, setAadhaarVerificationMode] = useState<"off" | "optional" | "required">("off");
  const [qrScanCooldownMinutes, setQrScanCooldownMinutes] = useState(5);
  const [allowEmergencyExitWithoutCooldown, setAllowEmergencyExitWithoutCooldown] = useState(true);
  const [enableGateCameraScan, setEnableGateCameraScan] = useState(false);
  const [allowWardenAddStudent, setAllowWardenAddStudent] = useState(false);
  const [allowDeanAddStudent, setAllowDeanAddStudent] = useState(false);
  const [allowWardenEditProfile, setAllowWardenEditProfile] = useState(false);
  const [allowDeanEditProfile, setAllowDeanEditProfile] = useState(false);
  const [allowWardenRemoveStudent, setAllowWardenRemoveStudent] = useState(false);
  const [allowDeanRemoveStudent, setAllowDeanRemoveStudent] = useState(false);
  const [allowBulkStudentUpdates, setAllowBulkStudentUpdates] = useState(false);
  const [allowBulkPermissionManagement, setAllowBulkPermissionManagement] = useState(true);
  const [superAdminNotifications, setSuperAdminNotifications] = useState(true);
  const [deanNotifications, setDeanNotifications] = useState(true);
  const [parentNotifications, setParentNotifications] = useState(true);
  const [studentNotifications, setStudentNotifications] = useState(true);
  const [enableVideoVoiceCall, setEnableVideoVoiceCall] = useState(true);

  const fetchHostelLocations = async () => {
    const targetSlug = getActiveTenantSlug();
    const locCacheKey = `cached_admin_locations_${targetSlug}`;
    const sysCacheKey = `cached_admin_sys_settings_${targetSlug}`;
    let hasCachedLocations = false;

    // ⚡ STALE-WHILE-REVALIDATE: Hydrate saved locations at 0ms when state is empty so "0 locations" never flashes
    if (typeof window !== "undefined") {
      try {
        const cachedLocs = localStorage.getItem(locCacheKey);
        if (cachedLocs) {
          const parsedLocs = JSON.parse(cachedLocs);
          if (Array.isArray(parsedLocs) && parsedLocs.length > 0) {
            setHostelLocations((prev: any[]) => (Array.isArray(prev) && prev.length > 0) ? prev : parsedLocs);
            hasCachedLocations = true;
          }
        }
        if (!hasCachedLocations) {
          const cachedSys = localStorage.getItem(sysCacheKey);
          if (cachedSys) {
            const parsedSys = JSON.parse(cachedSys);
            const fallbackLocs = parsedSys?.data?.locations;
            if (Array.isArray(fallbackLocs) && fallbackLocs.length > 0) {
              setHostelLocations((prev: any[]) => (Array.isArray(prev) && prev.length > 0) ? prev : fallbackLocs);
              hasCachedLocations = true;
            }
          }
        }
      } catch (_) {}
    }

    try {
      if (!hasCachedLocations) {
        setIsLocationsLoading(true);
      }
      const userTypeHeader = (typeof window !== "undefined" ? localStorage.getItem("userType") : null) || "superadmin";
      const response = await fetch(`/api/admin/locations?tenant=${targetSlug}`, {
        cache: "no-store",
        headers: { "x-user-type": userTypeHeader }
      });

      if (!response.ok) {
        throw new Error(`Failed to fetch locations: ${response.status} ${response.statusText}`);
      }

      const data = await response.json();

      if (data.success && Array.isArray(data.locations)) {
        setHostelLocations(data.locations);
        if (typeof window !== "undefined") {
          try {
            localStorage.setItem(locCacheKey, JSON.stringify(data.locations));
          } catch (_) {}
        }
      } else if (!hasCachedLocations) {
        setHostelLocations([]);
      }
    } catch (error) {
      console.warn("Silent fallback: Error fetching locations:", error);
      if (!hasCachedLocations) {
        setHostelLocations([]);
      }
    } finally {
      setIsLocationsLoading(false);
    }
  };

  // Fetch Attendance Time Settings

  const fetchAttendanceTimeSettings = async (forceFresh = false) => {
    try {
      const targetSlug = getActiveTenantSlug();
      const userTypeHeader = (typeof window !== "undefined" ? localStorage.getItem("userType") : null) || "superadmin";
      const cacheKey = `cached_att_time_${targetSlug}`;

      if (!forceFresh && typeof window !== "undefined") {
        try {
          const cached = localStorage.getItem(cacheKey);

          if (cached) {
            const { data, ts } = JSON.parse(cached);

            if (Date.now() - ts < 86400000 && data) {
              setAttendanceTimeSettings(data);
              return;
            }
          }
        } catch (_) {}
      }

      const response = await fetch(`/api/admin/settings?tenant=${targetSlug}`, {
        cache: "no-cache",
        headers: { "x-user-type": userTypeHeader }
      });
      if (!response.ok) return;
      const data = await response.json();

      if (data && data.success) {
        const fresh = {
          startTime: data.startTime || "21:00",
          endTime: data.endTime || "22:00"
        };
        setAttendanceTimeSettings(fresh);

        if (typeof window !== "undefined") {
          try {
            localStorage.setItem(cacheKey, JSON.stringify({ data: fresh, ts: Date.now() }));
          } catch (_) {}
        }
      }
    } catch (error) {
      console.warn("Silent fallback: Error fetching attendance settings:", error);
    }
  };

  // Update Attendance Time Settings

  const handleSaveAttendanceTime = async () => {
    if (!attendanceTimeSettings.startTime || !attendanceTimeSettings.endTime) {
      alert("Please fill both start and end times");
      return;
    }

    const newStartTime = attendanceTimeSettings.startTime;
    const newEndTime = attendanceTimeSettings.endTime;

    try {
      setIsUpdatingAttendanceTime(true);

      const response = await fetch("/api/admin/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          startTime: newStartTime,
          endTime: newEndTime
        })
      });
      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.error || "Failed to update attendance time");
      }

      const confirmedTimes = {
        startTime: data.startTime || newStartTime,
        endTime: data.endTime || newEndTime
      };

      // ⚡ Instantly update React state

      setAttendanceTimeSettings(confirmedTimes);

      // ⚡ Instantly sync and overwrite localStorage cache so it never reverts

      if (typeof window !== "undefined") {
        try {
          const targetSlug = getActiveTenantSlug();
          localStorage.setItem(`cached_att_time_${targetSlug}`, JSON.stringify({ data: confirmedTimes, ts: Date.now() }));
          localStorage.removeItem(`cached_admin_sys_settings_${targetSlug}`);
          localStorage.removeItem("cached_sys_settings_v1");
        } catch (_) {}
      }

      setShowAttendanceTimeModal(false);
      alert(`Attendance time updated successfully to ${confirmedTimes.startTime} - ${confirmedTimes.endTime}!`);
    } catch (error: any) {
      console.error("Error updating attendance time:", error);
      alert(error.message || "Failed to update attendance time");
    } finally {
      setIsUpdatingAttendanceTime(false);
    }
  };

  const handleChangePassword = async () => {
    try {
      if (newPassword && newPassword.length < 4) {
        alert("Password must be at least 4 characters.");
        return;
      }

      let clean = (deanPhone || "").replace(/\D/g, "");

      if (clean && clean.length !== 10) {
        alert("Please enter a valid 10-digit mobile number.");
        return;
      }

      const cleanDeanName = (deanName || "").trim();
      const cleanDeanEmail = (deanEmail || "").trim().toLowerCase();

      if (cleanDeanEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanDeanEmail)) {
        alert("Please enter a valid dean email address.");
        return;
      }

      if (!newPassword && !clean && !cleanDeanName && !cleanDeanEmail) {
        alert("Please enter a hostel dean name, email, password, or mobile number to update.");
        return;
      }

      setIsUpdatingPassword(true);

      const res = await fetch("/api/admin/passwords", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          newPassword: newPassword || undefined,
          deanPhone: clean || undefined,
          deanName: cleanDeanName || undefined,
          deanEmail: cleanDeanEmail || undefined,
          type: "dean"
        })
      });
      const data = await res.json();

      if (data.success) {
        alert("Dean credentials updated successfully!");
      } else {
        alert(data.error || "Failed to update credentials");
      }
    } catch (e) {
      console.error(e);
      alert("Error updating credentials");
    } finally {
      setIsUpdatingPassword(false);
    }
  };

  const handleUpdateSuperAdminCredentials = async () => {
    try {
      if (newDeveloperPassword && newDeveloperPassword.length < 6) {
        alert("Password must be at least 6 characters.");
        return;
      }

      let clean = (superAdminPhone || "").replace(/\D/g, "");

      if (clean && clean.length !== 10) {
        alert("Please enter a valid 10-digit mobile number.");
        return;
      }

      if (!newDeveloperPassword && !clean) {
        alert("Please enter a password or mobile number to update.");
        return;
      }

      setIsUpdatingSuperAdmin(true);

      const res = await fetch("/api/admin/passwords", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          newPassword: newDeveloperPassword || undefined,
          superAdminPhone: clean || undefined,
          type: "superadmin"
        })
      });
      const data = await res.json();

      if (data.success) {
        if (newDeveloperPassword) {
          setDeveloperPassword(newDeveloperPassword);
        }

        alert("Super Admin credentials updated successfully!");
      } else {
        alert(data.error || "Failed to update Super Admin credentials");
      }
    } catch (e: any) {
      console.error(e);
      alert("Error updating Super Admin credentials");
    } finally {
      setIsUpdatingSuperAdmin(false);
    }
  };

  const DEFAULT_REGISTRATION_FIELDS = {
    erpInformation: { label: "ERP ID", visible: true, required: true },
    fatherName: { label: "Father's Name", visible: true, required: true },
    fatherNumber: { label: "Father's Phone", visible: true, required: true },
    motherName: { label: "Mother's Name", visible: true, required: true },
    motherNumber: { label: "Mother's Phone", visible: true, required: true },
    homePinCode: { label: "Address & Pincode", visible: true, required: true },
    homeState: { label: "Home State", visible: true, required: true },
    branch: { label: "Branch", visible: true, required: true },
    collegeName: { label: "College Name", visible: true, required: true },
    year: { label: "Year", visible: true, required: true },
    semester: { label: "Semester", visible: true, required: true },
    section: { label: "Section", visible: true, required: true },
    localGuardianAddress: { label: "Local Guardian Address", visible: true, required: true },
    localGuardianPhoneNumber: { label: "Local Guardian Phone", visible: true, required: true },
    dob: { label: "Date of Birth", visible: true, required: true },
    category: { label: "Category", visible: true, required: true },
    joiningDate: { label: "Joining Date", visible: true, required: true },
  };

  const fetchTenantConfig = async () => {
    try {
      const targetSlug = getActiveTenantSlug();
      const userTypeHeader = (typeof window !== "undefined" ? localStorage.getItem("userType") : null) || "superadmin";
      const res = await fetch(`/api/admin/tenant?tenant=${targetSlug}`, {
        cache: "no-store",
        headers: { "x-user-type": userTypeHeader }
      });
      if (!res.ok) return;
      const data = await res.json();

      if (data.success && data.tenant) {
        const nextTenant = {
          name: data.tenant.name || "",
          slug: data.tenant.slug || "",
          logo: data.tenant.logo || "",
          address: data.tenant.address || "",
          email: data.tenant.email || "",
          phone: data.tenant.phone || "",
          gstin: data.tenant.gstin || "",
          contactName: data.tenant.contactName || "",
          contactPhone: data.tenant.contactPhone || "",
          primaryColor: data.tenant.primaryColor || "#3b82f6",
          secondaryColor: data.tenant.secondaryColor || "#1e40af"
        };
        setTenantFormData(nextTenant);
        if (typeof window !== "undefined") {
          try {
            localStorage.setItem(`cached_admin_tenant_${targetSlug}`, JSON.stringify(nextTenant));
          } catch (_) {}
        }
      }
    } catch (e) {
      console.warn("Silent fallback: Failed to fetch tenant branding config", e);
    }
  };

  const handleUpdateTenantConfig = async () => {
    try {
      setIsUpdatingTenant(true);
      const targetSlug = getActiveTenantSlug();
      const res = await fetch(`/api/admin/tenant?tenant=${targetSlug}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(tenantFormData)
      });
      if (!res.ok) return;
      const data = await res.json();

      if (data.success) {
        alert("University branding updated successfully!");

        // Update local dashboard title if it was using the university name

        if (title === "Admin Dashboard") {
          setDashboardTitle(tenantFormData.name);
        }
      } else {
        alert("Failed to update: " + data.error);
      }
    } catch (e: any) {
      alert("Error: " + e.message);
    } finally {
      setIsUpdatingTenant(false);
    }
  };

  const applySettings = (settingsData: any, isFreshFromServer = false) => {
    if (!settingsData || !settingsData.success) return;
    const config = settingsData.registrationFieldsConfig || {};
    setRequireUndertaking(!!config.requireUndertaking);
    setUndertakingText(config.undertakingText || DEFAULT_UNDERTAKING_TEXT);
    const mergedFields = { ...DEFAULT_REGISTRATION_FIELDS };

    // Merge DB config into defaults
    Object.keys(config).forEach(key => {
      if (mergedFields[key as keyof typeof DEFAULT_REGISTRATION_FIELDS]) {
        mergedFields[key as keyof typeof DEFAULT_REGISTRATION_FIELDS] = {
          ...mergedFields[key as keyof typeof DEFAULT_REGISTRATION_FIELDS],
          ...config[key]
        };
      }
    });
    setRegistrationFields(mergedFields);
    setFormBuilderFields(settingsData.formBuilderConfig || []);
    setSavedFormBuilderConfig(settingsData.formBuilderConfig || []); // ⚡ NEW: Save reference
    setFormBuilderVersions(settingsData.formBuilderVersions || []);

    if (settingsData.wardenPassword) {
      setGlobalWardenPassword(settingsData.wardenPassword);
    }

    if (settingsData.adminPassword && settingsData.adminPassword !== "••••••••") {
      setNewPassword(settingsData.adminPassword);
    }

    const dName = settingsData.deanName || settingsData.universityBankDetails?.deanName || settingsData.universityBankDetails?.contactName || "";
    if (dName) {
      setDeanName(dName);
    }

    const dEmail = settingsData.deanEmail || settingsData.universityBankDetails?.deanEmail || settingsData.universityBankDetails?.email || "";
    if (dEmail) {
      setDeanEmail(dEmail);
    }

    const phone = settingsData.deanPhone || settingsData.universityBankDetails?.deanPhone || "";
    if (phone) {
      setDeanPhone(phone);
    }

    if (settingsData.developerPassword && settingsData.developerPassword !== "••••••••") {
      setDeveloperPassword(settingsData.developerPassword);
      setNewDeveloperPassword(settingsData.developerPassword);
    }

    const sAdminPhone = settingsData.superAdminPhone || settingsData.universityBankDetails?.superAdminPhone || "";
    if (sAdminPhone) {
      setSuperAdminPhone(sAdminPhone);
    }

    if (settingsData.bankDetails) {
      setBankFormData((prev: any) => ({ ...prev, ...settingsData.bankDetails }));
    } else if (
      settingsData.universityBankDetails !== undefined ||
      settingsData.hostelFeeAmount !== undefined ||
      settingsData.paymentInstructions !== undefined ||
      settingsData.isPaymentEnabled !== undefined
    ) {
      setBankFormData((prev: any) => ({
        ...prev,
        accountName: settingsData.universityBankDetails?.accountName ?? prev?.accountName ?? "",
        accountNumber: settingsData.universityBankDetails?.accountNumber ?? prev?.accountNumber ?? "",
        ifscCode: settingsData.universityBankDetails?.ifscCode ?? prev?.ifscCode ?? "",
        bankName: settingsData.universityBankDetails?.bankName ?? prev?.bankName ?? "",
        upiId: settingsData.universityBankDetails?.upiId ?? prev?.upiId ?? "",
        qrImage: settingsData.universityBankDetails?.qrImage ?? prev?.qrImage ?? "",
        feeAmount: settingsData.hostelFeeAmount ?? prev?.feeAmount ?? 0,
        instructions: settingsData.paymentInstructions ?? prev?.instructions ?? "",
        isPaymentEnabled: settingsData.isPaymentEnabled ?? prev?.isPaymentEnabled ?? false,
      }));
    }

    if (settingsData.startTime || settingsData.endTime) {
      setAttendanceTimeSettings((prev: any) => ({
        startTime: settingsData.startTime || prev?.startTime || "21:00",
        endTime: settingsData.endTime || prev?.endTime || "22:00",
      }));
    }

    if (settingsData.overlapRadius !== undefined) setOverlapRadius(settingsData.overlapRadius);
    if (settingsData.prioritizeAssignedHostel !== undefined) setPrioritizeAssignedHostel(settingsData.prioritizeAssignedHostel);
    if (settingsData.getpassPassword) setGetpassPassword(settingsData.getpassPassword);
    if (settingsData.enableManualAttendance !== undefined) setEnableManualAttendance(settingsData.enableManualAttendance);
    if (settingsData.enforceUniqueErpId !== undefined) setEnforceUniqueErpId(settingsData.enforceUniqueErpId);
    if (settingsData.enforceUniquePhone !== undefined) setEnforceUniquePhone(settingsData.enforceUniquePhone);
    if (settingsData.enforceUniqueEmail !== undefined) setEnforceUniqueEmail(settingsData.enforceUniqueEmail);
    if (settingsData.enforceUniqueFace !== undefined) setEnforceUniqueFace(settingsData.enforceUniqueFace);
    if (settingsData.aadhaarVerificationMode !== undefined) {
      const m = String(settingsData.aadhaarVerificationMode).toLowerCase();
      setAadhaarVerificationMode(m === "optional" || m === "required" ? m : "off");
    } else if (settingsData.registrationFieldsConfig?.aadhaarVerificationMode !== undefined) {
      const m = String(settingsData.registrationFieldsConfig.aadhaarVerificationMode).toLowerCase();
      setAadhaarVerificationMode(m === "optional" || m === "required" ? m : "off");
    }
    if (settingsData.qrScanCooldownMinutes !== undefined) setQrScanCooldownMinutes(settingsData.qrScanCooldownMinutes);
    if (settingsData.allowEmergencyExitWithoutCooldown !== undefined) setAllowEmergencyExitWithoutCooldown(settingsData.allowEmergencyExitWithoutCooldown);
    if (settingsData.enableGateCameraScan !== undefined) setEnableGateCameraScan(Boolean(settingsData.enableGateCameraScan));
    if (settingsData.allowWardenAddStudent !== undefined) setAllowWardenAddStudent(settingsData.allowWardenAddStudent);
    if (settingsData.allowDeanAddStudent !== undefined) setAllowDeanAddStudent(settingsData.allowDeanAddStudent);
    if (settingsData.allowWardenEditProfile !== undefined) setAllowWardenEditProfile(settingsData.allowWardenEditProfile);
    if (settingsData.allowDeanEditProfile !== undefined) setAllowDeanEditProfile(settingsData.allowDeanEditProfile);
    if (settingsData.allowWardenRemoveStudent !== undefined) setAllowWardenRemoveStudent(settingsData.allowWardenRemoveStudent);
    if (settingsData.allowDeanRemoveStudent !== undefined) setAllowDeanRemoveStudent(settingsData.allowDeanRemoveStudent);
    if (settingsData.allowBulkStudentUpdates !== undefined) setAllowBulkStudentUpdates(settingsData.allowBulkStudentUpdates);
    if (settingsData.allowBulkPermissionManagement !== undefined) setAllowBulkPermissionManagement(settingsData.allowBulkPermissionManagement);
    if (settingsData.superAdminNotifications !== undefined) setSuperAdminNotifications(settingsData.superAdminNotifications);
    if (settingsData.deanNotifications !== undefined) setDeanNotifications(settingsData.deanNotifications);
    if (settingsData.parentNotifications !== undefined) setParentNotifications(settingsData.parentNotifications);
    if (settingsData.studentNotifications !== undefined) setStudentNotifications(settingsData.studentNotifications);
    if (settingsData.enableVideoVoiceCall !== undefined) setEnableVideoVoiceCall(settingsData.enableVideoVoiceCall !== false);
    if (settingsData.leaveApprovalMethod && setLeaveApprovalMethod) setLeaveApprovalMethod(settingsData.leaveApprovalMethod);
    if (settingsData.wifiWhitelist) setWifiWhitelist(settingsData.wifiWhitelist);
    if (settingsData.enableManualAttendance !== undefined) setEnableManualAttendance(settingsData.enableManualAttendance);

    if (settingsData.notificationSettings) {
      setNotificationSettings((prev: any) => ({ ...prev, ...settingsData.notificationSettings }));
    }

    if (Array.isArray(settingsData.locations)) {
      const liveHostels = Array.isArray(hostels) ? hostels : [];
      const enrichedLocations = settingsData.locations.map((loc: any) => {
        const locName = (loc?.name || "").toLowerCase().trim();
        const matchedHostel = liveHostels.find((h: any) => {
          const hName = (h?.name || "").toLowerCase().trim();
          return hName && (hName === locName || locName.includes(hName) || hName.includes(locName));
        });
        return {
          ...loc,
          attendanceMode: matchedHostel?.attendanceMode || loc?.attendanceMode || "strict",
        };
      });
      if (isFreshFromServer || enrichedLocations.length > 0) {
        setHostelLocations((prev: any[]) =>
          isFreshFromServer || !Array.isArray(prev) || prev.length === 0 ? enrichedLocations : prev
        );
        if (isFreshFromServer && typeof window !== "undefined") {
          try {
            const targetSlug = getActiveTenantSlug();
            localStorage.setItem(`cached_admin_locations_${targetSlug}`, JSON.stringify(enrichedLocations));
          } catch (_) {}
        }
      }
    }
  };

  const fetchSystemSettings = async (includeHostels = false) => {
    try {
      const targetSlug = getActiveTenantSlug();
      const userTypeHeader = (typeof window !== "undefined" ? localStorage.getItem("userType") : null) || "superadmin";

      // ⚡ FAST HYDRATION BEFORE NETWORK: Read cached settings & tenant branding at 0ms
      const cacheKey = `cached_admin_sys_settings_${targetSlug}`;
      const tenantCacheKey = `cached_admin_tenant_${targetSlug}`;
      let hasCachedTenant = false;
      if (typeof window !== "undefined") {
        try {
          const cached = localStorage.getItem(cacheKey);
          if (cached) {
            const { data } = JSON.parse(cached);
            if (data?.success) {
              applySettings(data, false);
            }
          }
        } catch (_) {}
        try {
          const cachedTenant = localStorage.getItem(tenantCacheKey);
          if (cachedTenant) {
            const parsedTenant = JSON.parse(cachedTenant);
            if (parsedTenant && typeof parsedTenant === "object" && parsedTenant.slug) {
              setTenantFormData((prev: any) => (prev?.slug ? prev : parsedTenant));
              hasCachedTenant = true;
            }
          }
        } catch (_) {}
      }

      // ⚡ PARALLEL LIVE FETCH: Only fetch /api/admin/tenant on mount if uncached or in boss proxy mode;
      // always refresh it when System Settings modal opens (includeHostels === true).
      const isBossProxy =
        typeof window !== "undefined" && sessionStorage.getItem("bossProxySession") === "true";
      const shouldFetchTenant = includeHostels || !hasCachedTenant || isBossProxy;

      const requests: Promise<any>[] = [
        fetch(`/api/admin/settings?tenant=${targetSlug}`, {
          cache: "no-cache",
          headers: { "x-user-type": userTypeHeader }
        }).then(async (settingsRes) => {
          if (settingsRes.ok) {
            const freshData = await settingsRes.json();
            if (freshData?.success) {
              applySettings(freshData, true);
              if (typeof window !== "undefined") {
                try {
                  localStorage.setItem(cacheKey, JSON.stringify({ data: freshData, ts: Date.now() }));
                } catch (_) {}
              }
            }
          }
        }).catch((fErr) => {
          console.warn("Silent fallback: Error refreshing admin settings:", fErr);
        }),
      ];

      if (shouldFetchTenant) {
        requests.push(fetchTenantConfig());
      }

      if (includeHostels) {
        requests.push(
          fetch(`/api/admin/hostels?tenant=${targetSlug}`, {
            cache: "no-cache",
            headers: { "x-user-type": userTypeHeader }
          }).then(async (hostelsRes) => {
            if (hostelsRes.ok) {
              const hostelsData = await hostelsRes.json();
              if (hostelsData.success && Array.isArray(hostelsData.hostels) && hostelsData.hostels.length > 0) {
                setHostelsConfig(hostelsData.hostels);
                return;
              }
            }
            if (hostels && hostels.length > 0) {
              setHostelsConfig(hostels);
            }
          }).catch((hErr) => {
            console.warn("Silent fallback: Error fetching hostels config:", hErr);
            if (hostels && hostels.length > 0) {
              setHostelsConfig(hostels);
            }
          })
        );
      }

      await Promise.allSettled(requests);
    } catch (error) {
      console.warn("Silent fallback: Error fetching system settings:", error);
    }
  };

  useEffect(() => {
    if (showSystemSettingsModal) {
      fetchSystemSettings(true);
    }

    if (showHostelSettingsModal) {
      fetchHostels(true);
    }
  }, [showSystemSettingsModal, showHostelSettingsModal]);

  const handleToggleDeveloperSetting = async (key: string, value: boolean | string) => {
    // 🚀 Optimistic UI update: 0ms instant touch feedback
    const prevValueMap: Record<string, any> = {
      aadhaarVerificationMode,
    };
    const revertValue = Object.prototype.hasOwnProperty.call(prevValueMap, key) ? prevValueMap[key] : !value;

    const setterMap: Record<string, (v: any) => void> = {
      overlapRadius: setOverlapRadius,
      prioritizeAssignedHostel: setPrioritizeAssignedHostel,
      enableManualAttendance: setEnableManualAttendance,
      enforceUniqueErpId: setEnforceUniqueErpId,
      enforceUniquePhone: setEnforceUniquePhone,
      enforceUniqueEmail: setEnforceUniqueEmail,
      enforceUniqueFace: setEnforceUniqueFace,
      aadhaarVerificationMode: setAadhaarVerificationMode,
      allowEmergencyExitWithoutCooldown: setAllowEmergencyExitWithoutCooldown,
      enableGateCameraScan: setEnableGateCameraScan,
      allowWardenAddStudent: setAllowWardenAddStudent,
      allowDeanAddStudent: setAllowDeanAddStudent,
      allowWardenEditProfile: setAllowWardenEditProfile,
      allowDeanEditProfile: setAllowDeanEditProfile,
      allowWardenRemoveStudent: setAllowWardenRemoveStudent,
      allowDeanRemoveStudent: setAllowDeanRemoveStudent,
      allowBulkStudentUpdates: setAllowBulkStudentUpdates,
      allowBulkPermissionManagement: setAllowBulkPermissionManagement,
      superAdminNotifications: setSuperAdminNotifications,
      deanNotifications: setDeanNotifications,
      parentNotifications: setParentNotifications,
      studentNotifications: setStudentNotifications,
      enableVideoVoiceCall: setEnableVideoVoiceCall,
    };
    if (setterMap[key]) setterMap[key](value);

    // ⚡ SURGICAL IN-PLACE CACHE UPDATE: Update existing 24-hour cache immediately

    if (typeof window !== "undefined") {
      try {
        const targetSlug = getActiveTenantSlug();
        const cacheKey = `cached_admin_sys_settings_${targetSlug}`;
        const cached = localStorage.getItem(cacheKey);

        if (cached) {
          const parsed = JSON.parse(cached);

          if (parsed?.data) {
            parsed.data[key] = value;
            localStorage.setItem(cacheKey, JSON.stringify(parsed));
          }
        }
      } catch (_) {}
    }

    try {
      const res = await fetch("/api/admin/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ [key]: value })
      });
      const data = await res.json();

      if (!data.success) {
        if (setterMap[key]) setterMap[key](revertValue); // Revert on failure

        // Revert in-place 24h cache on failure

        if (typeof window !== "undefined") {
          try {
            const targetSlug = getActiveTenantSlug();
            const cacheKey = `cached_admin_sys_settings_${targetSlug}`;
            const cached = localStorage.getItem(cacheKey);

            if (cached) {
              const parsed = JSON.parse(cached);

              if (parsed?.data) {
                parsed.data[key] = revertValue;
                localStorage.setItem(cacheKey, JSON.stringify(parsed));
              }
            }
          } catch (_) {}
        }

        alert("Failed to update setting: " + (data.error || "Unknown error"));
      }
    } catch (e: any) {
      console.error("Failed to update setting", e);

      if (setterMap[key]) setterMap[key](!value); // Revert on network error

      alert("Error: " + (e.message || "Network error"));
    }
  };

  const handleUpdateQrCooldown = async (val: number) => {
    try {
      setIsUpdatingSettings(true);

      const res = await fetch("/api/admin/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ qrScanCooldownMinutes: val })
      });
      const data = await res.json();

      if (data.success) {
        setQrScanCooldownMinutes(val);
        showToast(`QR Scan Cooldown set to ${val} minute(s)`, "success");
      } else {
        alert("Failed to update setting: " + (data.error || "Unknown error"));
      }
    } catch (e: any) {
      console.error("Failed to update QR scan cooldown", e);
      alert("Error: " + (e.message || "Network error"));
    } finally {
      setIsUpdatingSettings(false);
    }
  };

  return {
    attendanceTimeSettings,
    setAttendanceTimeSettings,
    showAttendanceTimeModal,
    setShowAttendanceTimeModal,
    isUpdatingAttendanceTime,
    setIsUpdatingAttendanceTime,
    showPasswordResetModal,
    setShowPasswordResetModal,
    isUpdatingPassword,
    setIsUpdatingPassword,
    showPassword,
    setShowPassword,
    showDeveloperPassword,
    setShowDeveloperPassword,
    newPassword,
    setNewPassword,
    deanName,
    setDeanName,
    deanEmail,
    setDeanEmail,
    deanPhone,
    setDeanPhone,
    superAdminPhone,
    setSuperAdminPhone,
    isUpdatingSuperAdmin,
    setIsUpdatingSuperAdmin,
    showSystemSettingsModal,
    setShowSystemSettingsModal,
    showIdentifierModal,
    setShowIdentifierModal,
    isSavingSystemSettings,
    setIsSavingSystemSettings,
    showChangePreviewModal,
    setShowChangePreviewModal,
    pendingFormBuilderChanges,
    setPendingFormBuilderChanges,
    showDBExportModal,
    setShowDBExportModal,
    isExportingDB,
    setIsExportingDB,
    hostelsConfig,
    setHostelsConfig,
    registrationFields,
    setRegistrationFields,
    formBuilderFields,
    setFormBuilderFields,
    formBuilderVersions,
    setFormBuilderVersions,
    showVersionHistoryModal,
    setShowVersionHistoryModal,
    showTemplateModal,
    setShowTemplateModal,
    selectedTemplateId,
    setSelectedTemplateId,
    requireUndertaking,
    setRequireUndertaking,
    undertakingText,
    setUndertakingText,
    savedFormBuilderConfig,
    setSavedFormBuilderConfig,
    activeSettingsTab,
    setActiveSettingsTab,
    tenantFormData,
    setTenantFormData,
    isUpdatingTenant,
    setIsUpdatingTenant,
    developerPassword,
    setDeveloperPassword,
    newDeveloperPassword,
    setNewDeveloperPassword,
    globalWardenPassword,
    setGlobalWardenPassword,
    visiblePasswords,
    setVisiblePasswords,
    overlapRadius,
    setOverlapRadius,
    prioritizeAssignedHostel,
    setPrioritizeAssignedHostel,
    getpassPassword,
    setGetpassPassword,
    wifiWhitelist,
    setWifiWhitelist,
    enableManualAttendance,
    setEnableManualAttendance,
    enforceUniqueErpId,
    setEnforceUniqueErpId,
    enforceUniquePhone,
    setEnforceUniquePhone,
    enforceUniqueEmail,
    setEnforceUniqueEmail,
    enforceUniqueFace,
    setEnforceUniqueFace,
    aadhaarVerificationMode,
    setAadhaarVerificationMode,
    qrScanCooldownMinutes,
    setQrScanCooldownMinutes,
    allowEmergencyExitWithoutCooldown,
    setAllowEmergencyExitWithoutCooldown,
    enableGateCameraScan,
    setEnableGateCameraScan,
    allowWardenAddStudent,
    setAllowWardenAddStudent,
    allowDeanAddStudent,
    setAllowDeanAddStudent,
    allowWardenEditProfile,
    setAllowWardenEditProfile,
    allowDeanEditProfile,
    setAllowDeanEditProfile,
    allowWardenRemoveStudent,
    setAllowWardenRemoveStudent,
    allowDeanRemoveStudent,
    setAllowDeanRemoveStudent,
    allowBulkStudentUpdates,
    setAllowBulkStudentUpdates,
    allowBulkPermissionManagement,
    setAllowBulkPermissionManagement,
    superAdminNotifications,
    setSuperAdminNotifications,
    deanNotifications,
    setDeanNotifications,
    parentNotifications,
    setParentNotifications,
    studentNotifications,
    setStudentNotifications,
    enableVideoVoiceCall,
    setEnableVideoVoiceCall,
    fetchHostelLocations,
    fetchAttendanceTimeSettings,
    handleSaveAttendanceTime,
    handleChangePassword,
    handleUpdateSuperAdminCredentials,
    fetchTenantConfig,
    handleUpdateTenantConfig,
    fetchSystemSettings,
    applySettings,
    handleToggleDeveloperSetting,
    handleUpdateQrCooldown,
  };
}
