"use client";

import React from "react";
import * as XLSX from "xlsx";
import { showToast, showConfirm, showPrompt } from "@/lib/toast";
import { CACHE_KEYS, getActiveTenantSlug, getTenantCacheKeys, isOgiTenantSession } from "@/lib/adminConstants";

interface UseAdminHostelAndFormSettingsProps {
  showToast: (msg: string, type?: "success" | "error" | "info" | "warning") => void;
  hostels?: any[];
  setHostels?: React.Dispatch<React.SetStateAction<any[]>>;
  hostelsConfig?: any[];
  setHostelsConfig?: React.Dispatch<React.SetStateAction<any[]>>;
  bankFormData?: any;
  setBankFormData?: React.Dispatch<React.SetStateAction<any>>;
  registrationFields?: Record<string, any>;
  setRegistrationFields?: React.Dispatch<React.SetStateAction<Record<string, any>>>;
  formBuilderFields?: any[];
  setFormBuilderFields?: React.Dispatch<React.SetStateAction<any[]>>;
  savedFormBuilderConfig?: any[];
  setSavedFormBuilderConfig?: React.Dispatch<React.SetStateAction<any[]>>;
  pendingFormBuilderChanges?: any[] | null;
  setPendingFormBuilderChanges?: React.Dispatch<React.SetStateAction<any[] | null>>;
  setShowChangePreviewModal?: React.Dispatch<React.SetStateAction<boolean>>;
  setIsSavingSystemSettings?: React.Dispatch<React.SetStateAction<boolean>>;
  setRequireUndertaking?: React.Dispatch<React.SetStateAction<boolean>>;
  setUndertakingText?: React.Dispatch<React.SetStateAction<string>>;
  setShowDBExportModal?: React.Dispatch<React.SetStateAction<boolean>>;
  setIsExportingDB?: React.Dispatch<React.SetStateAction<boolean>>;
  setIsUpdatingSettings?: React.Dispatch<React.SetStateAction<boolean>>;
  setIsAuditing?: React.Dispatch<React.SetStateAction<boolean>>;
  setActiveAuditType?: React.Dispatch<React.SetStateAction<any>>;
  setAuditResults?: React.Dispatch<React.SetStateAction<any>>;
  setIsFlaggingBiometricRetake?: React.Dispatch<React.SetStateAction<boolean>>;
  selectedBiometricStudentIds?: string[];
  setSelectedBiometricStudentIds?: React.Dispatch<React.SetStateAction<string[]>>;
  setBiometricAuditDisplayLimit?: React.Dispatch<React.SetStateAction<number>>;
  setBiometricAuditSearch?: React.Dispatch<React.SetStateAction<string>>;
  setBiometricAuditHostel?: React.Dispatch<React.SetStateAction<string>>;
  setBiometricAuditSemester?: React.Dispatch<React.SetStateAction<string>>;
  draggedColumnIndex?: number | null;
  setDraggedColumnIndex?: React.Dispatch<React.SetStateAction<number | null>>;
  students?: any[];
  fetchSystemSettings?: () => Promise<any> | void;
  fetchHostels?: (force?: boolean) => Promise<any> | void;
  fetchBankSettings?: () => Promise<any> | void;
  requireUndertaking?: boolean;
  undertakingText?: string;
}

export function useAdminHostelAndFormSettings({
  showToast,
  hostels = [],
  setHostels = () => {},
  hostelsConfig = [],
  setHostelsConfig = () => {},
  bankFormData = {},
  setBankFormData = () => {},
  registrationFields = {},
  setRegistrationFields = () => {},
  formBuilderFields = [],
  setFormBuilderFields = () => {},
  savedFormBuilderConfig = [],
  setSavedFormBuilderConfig = () => {},
  pendingFormBuilderChanges = null,
  setPendingFormBuilderChanges = () => {},
  setShowChangePreviewModal = () => {},
  setIsSavingSystemSettings = () => {},
  setRequireUndertaking = () => {},
  setUndertakingText = () => {},
  setShowDBExportModal = () => {},
  setIsExportingDB = () => {},
  setIsUpdatingSettings = () => {},
  setIsAuditing = () => {},
  setActiveAuditType = () => {},
  setAuditResults = () => {},
  setIsFlaggingBiometricRetake = () => {},
  selectedBiometricStudentIds = [],
  setSelectedBiometricStudentIds = () => {},
  setBiometricAuditDisplayLimit = () => {},
  setBiometricAuditSearch = () => {},
  setBiometricAuditHostel = () => {},
  setBiometricAuditSemester = () => {},
  fetchSystemSettings = async () => {},
  fetchHostels = async () => {},
  fetchBankSettings = async () => {},
  requireUndertaking = false,
  undertakingText = "",
  draggedColumnIndex = null,
  setDraggedColumnIndex = () => {},
  students = [],
}: UseAdminHostelAndFormSettingsProps) {
  const handleUpdateSettings = async (updateData: any): Promise<boolean> => {
    try {
      setIsUpdatingSettings(true);
      const targetSlug = getActiveTenantSlug();

      const res = await fetch(`/api/admin/settings?tenant=${encodeURIComponent(targetSlug)}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updateData)
      });
      const data = await res.json();
      if (!res.ok || !data?.success) {
        showToast("Update failed: " + (data?.error || `HTTP ${res.status}`), "error");
        return false;
      }

      if (typeof window !== "undefined") {
        try {
          const cacheKey = `cached_admin_sys_settings_${targetSlug}`;
          const cached = localStorage.getItem(cacheKey);
          if (cached) {
            const parsed = JSON.parse(cached);
            if (parsed?.data) {
              Object.assign(parsed.data, updateData);
              parsed.ts = Date.now();
              localStorage.setItem(cacheKey, JSON.stringify(parsed));
            }
          }
        } catch (_) {}
      }

      return true;
    } catch (e: any) {
      console.error("Error updating settings:", e);
      showToast("Error updating settings: " + (e?.message || "Network error"), "error");
      return false;
    } finally {
      setIsUpdatingSettings(false);
    }
  };

  const handleCreateHostel = async () => {
    const name = await showPrompt("Enter new hostel name:");
    if (!name) return;

    try {
      setIsSavingSystemSettings(true);

      const res = await fetch("/api/admin/hostels", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name })
      });
      const data = await res.json();

      if (data.success) {
        await fetchSystemSettings();
        await fetchHostels(true);
        alert("Hostel created successfully!");
      } else {
        alert(data.error || "Failed to create hostel");
      }
    } catch (error) {
      alert("Error creating hostel");
    } finally {
      setIsSavingSystemSettings(false);
    }
  };

  const handleDeleteHostelConfig = async (id: string, name: string) => {
    if (!await showConfirm(`Are you sure you want to delete ${name}? This will NOT delete students, but they will lose their hostel association.`)) return;

    try {
      setIsSavingSystemSettings(true);

      const res = await fetch(`/api/admin/hostels?id=${id}`, {
        method: "DELETE"
      });
      const data = await res.json();

      if (data.success) {
        await fetchSystemSettings();
        await fetchHostels(true);
        alert("Hostel deleted successfully!");
      }
    } catch (error) {
      alert("Failed to delete hostel");
    } finally {
      setIsSavingSystemSettings(false);
    }
  };

  const handleUpdateBankSettings = async () => {
    try {
      setIsSavingSystemSettings(true);

      const payload = {
        universityBankDetails: {
          accountName: bankFormData.accountName,
          accountNumber: bankFormData.accountNumber,
          ifscCode: bankFormData.ifscCode,
          bankName: bankFormData.bankName,
          upiId: bankFormData.upiId,
          qrImage: bankFormData.qrImage
        },
        hostelFeeAmount: bankFormData.feeAmount,
        paymentInstructions: bankFormData.instructions,
        isPaymentEnabled: bankFormData.isPaymentEnabled
      };

      const res = await fetch("/api/admin/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });
      const data = await res.json();

      if (data.success) {
        alert("Bank settings configuration updated successfully! Students can now see updated payment details.");

        // await fetchSystemSettings(); // Was this existing? Or maybe meant fetchBankSettings?

        // Let's stick to what was there or what makes sense. The original had fetchSystemSettings but usually we fetch bank settings.

        // Let's call fetchBankSettings() if it exists, or just log success.

        // Looking at context, fetchSystemSettings might not exist or might be confusing. 

        // I will check if fetchBankSettings is available. Yes it is.

        await fetchBankSettings();
      } else {
        alert(data.error || "Failed to update bank settings");
      }
    } catch (error) {
      console.error("Error updating bank settings:", error);
      alert("Error occurred while saving settings.");
    } finally {
      setIsSavingSystemSettings(false);
    }
  };

  const handleUpdateHostelConfig = async (hostel: any) => {
    try {
      setIsSavingSystemSettings(true);

      const updateFn = (prev: any[]) =>
        prev.map((h: any) => ((h._id === hostel._id || h._id === hostel.id || h.id === hostel._id || h.id === hostel.id) ? { ...h, ...hostel } : h));
      setHostels(updateFn);
      setHostelsConfig(updateFn);

      try {
        const tenantKeys = getTenantCacheKeys();
        const cached = localStorage.getItem(tenantKeys.HOSTELS);

        if (cached) {
          const parsed = JSON.parse(cached);

          if (Array.isArray(parsed)) {
            const updatedCache = parsed.map((h: any) => ((h._id === hostel._id || h._id === hostel.id || h.id === hostel._id || h.id === hostel.id) ? { ...h, ...hostel } : h));
            localStorage.setItem(tenantKeys.HOSTELS, JSON.stringify(updatedCache));
          }
        }
      } catch (cErr) {}

      const res = await fetch("/api/admin/hostels", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(hostel)
      });
      const data = await res.json();

      if (data.success) {
        await fetchSystemSettings();
        await fetchHostels(true);
      }
    } catch (error) {
      alert("Failed to update hostel");
    } finally {
      setIsSavingSystemSettings(false);
    }
  };

  const handleUpdateRegistrationFields = async (updatedFields: any) => {
    try {
      setIsSavingSystemSettings(true);

      const res = await fetch("/api/admin/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ registrationFieldsConfig: updatedFields })
      });
      const data = await res.json();

      if (data.success) {
        setRegistrationFields(updatedFields);
      }
    } catch (error) {
    } finally {
      setIsSavingSystemSettings(false);
    }
  };

  const confirmUpdateFormBuilder = async () => {
    const fieldsToSave = pendingFormBuilderChanges || formBuilderFields;
    if (!fieldsToSave) return;

    try {
      setIsSavingSystemSettings(true);

      const res = await fetch("/api/admin/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ 
          formBuilderConfig: fieldsToSave,
          registrationFieldsConfig: {
            ...registrationFields,
            requireUndertaking: requireUndertaking,
            undertakingText: undertakingText
          }
        })
      });
      const data = await res.json();

      if (data.success) {
        setFormBuilderFields(fieldsToSave);
        setSavedFormBuilderConfig(fieldsToSave);
        setShowChangePreviewModal(false);
        setPendingFormBuilderChanges(null);
        showToast("Form Settings Saved Successfully!", "success");
      } else {
        showToast(data.error || "Failed to update form settings", "error");
      }
    } catch (error: any) {
      showToast("Failed to update form settings: " + (error?.message || "Server Error"), "error");
    } finally {
      setIsSavingSystemSettings(false);
    }
  };

  const saveUndertakingSettings = async (newRequire: boolean, newText: string) => {
    try {
      const settingsRes = await fetch("/api/admin/settings", { cache: "no-store" });
      const settingsData = settingsRes.ok ? await settingsRes.json() : {};
      const currentConfig = settingsData?.registrationFieldsConfig || {};
      const updatedConfig = {
        ...currentConfig,
        requireUndertaking: newRequire,
        undertakingText: newText
      };

      const res = await fetch("/api/admin/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          registrationFieldsConfig: updatedConfig
        })
      });
      if (!res.ok) return;
      const data = await res.json();

      if (data && data.success) {
        showToast(newRequire ? "Student Undertaking Enabled & Saved!" : "Student Undertaking Disabled & Saved!", "success");
      }
    } catch (err) {
      console.warn("Failed to auto-save undertaking settings:", err);
    }
  };

  const handleUpdateFormBuilder = (updatedFields: any[]) => {
    setFormBuilderFields(updatedFields);
  };

  const handleFormBuilderDragStart = (e: React.DragEvent, index: number) => {
    e.dataTransfer.setData("text/plain", index.toString());
  };

  const handleFormBuilderDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };

  const handleFormBuilderDrop = (e: React.DragEvent, targetIndex: number) => {
    e.preventDefault();
    const sourceIndexStr = e.dataTransfer.getData("text/plain");
    if (!sourceIndexStr) return;
    const sourceIndex = parseInt(sourceIndexStr);
    if (sourceIndex === targetIndex) return;
    const updated = [...formBuilderFields];
    const [movedField] = updated.splice(sourceIndex, 1);
    updated.splice(targetIndex, 0, movedField);
    handleUpdateFormBuilder(updated);
  };

  const handlePreviewFormBuilderHub = () => {
    setPendingFormBuilderChanges(formBuilderFields);
    setShowChangePreviewModal(true);
  };

  const handleDBExport = async (format: "json" | "csv" | "xlsx") => {
    try {
      setIsExportingDB(true);
      const response = await fetch(`/api/developer/export-data?format=${format}`);
      if (!response.ok) throw new Error("Export failed");
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;

      // For CSV/XLSX, the API returns .xlsx unless we change it. Let's use the extension matching the format.

      // API returns .xlsx for 'xlsx' and 'csv' (as workbook).

      // But if format is csv, we might want zip? No, API returns XLSX logic for CSV too currently.

      // Wait, API implementation for CSV/XLSX uses XLSX.write with appropriate type in buffer.

      // So filename extension matters.

      // Let's rely on Content-Disposition header if possible, but manual download attribute is safer.

      const extension = format === 'json' ? 'json' : (format === 'csv' ? 'csv' : 'xlsx');
      a.download = `hosteleaze_db_dump_${new Date().toISOString().split('T')[0]}.${extension}`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
      setShowDBExportModal(false);
    } catch (e) {
      console.error(e);
      alert("Failed to export database");
    } finally {
      setIsExportingDB(false);
    }
  };

  const handleAudit = async (type: "duplicates-phone" | "duplicates-regid" | "duplicates-erpid" | "gibberish-names" | "biometrics") => {
    try {
      setSelectedBiometricStudentIds([]);
      setBiometricAuditHostel("ALL");
      setBiometricAuditSemester("ALL");
      setBiometricAuditSearch("");
      setBiometricAuditDisplayLimit(30);
      const typeLabel = type === 'biometrics' ? 'biometrics' : (type.includes('phone') ? 'phone' : (type.includes('regid') ? 'regid' : (type.includes('erpid') ? 'erpid' : 'gibberish')));
      setActiveAuditType(typeLabel as any);
      setIsAuditing(true);
      setAuditResults([]);

      if (type === "biometrics") {
        const tenantQuery = typeof window !== 'undefined' && window.location.search ? window.location.search : '';
        const response = await fetch(`/api/admin/face-audit${tenantQuery}`);

        if (!response.ok) {
          throw new Error(`Server returned HTTP ${response.status}`);
        }

        const data = await response.json();

        if (data.success) {
          const list = (data.students || []).map((s: any) => {
            const pic = (s.profilePicture || "").trim();
            const hasPhoto = s.hasPhoto !== undefined ? Boolean(s.hasPhoto) : Boolean(pic && pic !== "null" && pic !== "undefined" && pic !== "data:," && pic.length > 20);
            const hasVector = s.hasVector !== undefined ? Boolean(s.hasVector) : Boolean(Array.isArray(s.faceDescriptor) && s.faceDescriptor.length > 0);

            return {
              ...s,

              hasPhoto,

              hasVector
            };
          });
          setAuditResults(list);
        } else {
          alert(data.error || "Biometric audit failed");
        }
      } else {
        const tenantQuery = typeof window !== 'undefined' && window.location.search ? `&${window.location.search.replace(/^\?/, '')}` : '';
        const response = await fetch(`/api/developer/audit?type=${type}${tenantQuery}`);

        if (!response.ok) {
          throw new Error(`Server returned HTTP ${response.status}`);
        }

        const data = await response.json();

        if (data.success) {
          setAuditResults(data.data);
        } else {
          alert(data.error || "Audit failed");
        }
      }
    } catch (e: any) {
      console.error(e);
      alert("Error performing audit: " + (e?.message || "Check network / server"));
    } finally {
      setIsAuditing(false);
    }
  };

  const handleToggleBiometricRetake = async (requiresFaceRecapture: boolean, customIds?: string[]) => {
    const targetIds = customIds || selectedBiometricStudentIds;

    if (targetIds.length === 0) {
      alert("Please select at least one student.");
      return;
    }

    try {
      setIsFlaggingBiometricRetake(true);
      const tenantQuery = typeof window !== 'undefined' && window.location.search ? window.location.search : '';
      const res = await fetch(`/api/admin/face-audit${tenantQuery}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          studentIds: targetIds,

          requiresFaceRecapture
        })
      });

      if (!res.ok) {
        throw new Error(`Server returned HTTP ${res.status}`);
      }

      const data = await res.json();

      if (data.success) {
        setAuditResults((prev: any[]) => prev.map((s: any) => {
          const sid = s.id || s._id;

          if (targetIds.includes(sid)) {
            return {
              ...s,
              isFlagged: requiresFaceRecapture
            };
          }

          return s;
        }));
        setSelectedBiometricStudentIds(prev => prev.filter(id => !targetIds.includes(id)));
        alert(data.message);
      } else {
        alert("Failed: " + (data.error || "Unknown error"));
      }
    } catch (err: any) {
      alert("Error: " + err.message);
    } finally {
      setIsFlaggingBiometricRetake(false);
    }
  };

  return {
    handleUpdateSettings,
    handleCreateHostel,
    handleDeleteHostelConfig,
    handleUpdateBankSettings,
    handleUpdateHostelConfig,
    handleUpdateRegistrationFields,
    confirmUpdateFormBuilder,
    saveUndertakingSettings,
    handleUpdateFormBuilder,
    handleFormBuilderDragStart,
    handleFormBuilderDragOver,
    handleFormBuilderDrop,
    handlePreviewFormBuilderHub,
    handleDBExport,
    handleAudit,
    handleToggleBiometricRetake,
  };
}
