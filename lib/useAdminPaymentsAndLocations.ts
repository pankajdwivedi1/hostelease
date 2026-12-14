"use client";

import React, { useState } from "react";
import * as XLSX from "xlsx";
import { showConfirm, showPrompt } from "@/lib/toast";
import { formatDateDDMMYYYY } from "@/lib/dateFormat";
import { CACHE_KEYS, getActiveTenantSlug, getTenantCacheKeys, isOgiTenantSession } from "@/lib/adminConstants";

interface UseAdminPaymentsAndLocationsProps {
  showToast: (msg: string, type?: "success" | "error" | "info" | "warning") => void;
  hostelLocations?: any[];
  setHostelLocations?: React.Dispatch<React.SetStateAction<any[]>>;
  locationForm?: any;
  setLocationForm?: React.Dispatch<React.SetStateAction<any>>;
  editingLocationIndex?: number | null;
  setEditingLocationIndex?: React.Dispatch<React.SetStateAction<number | null>>;
  setShowLocationModal?: React.Dispatch<React.SetStateAction<boolean>>;
  payments?: any[];
  setPayments?: React.Dispatch<React.SetStateAction<any[]>>;
  setPaymentsLoading?: React.Dispatch<React.SetStateAction<boolean>>;
  paymentStatusFilter?: string;
  paymentHostelFilter?: string;
  paymentStartDate?: string;
  paymentEndDate?: string;
  paymentSearch?: string;
  fetchHostelLocations?: () => Promise<any> | void;
  setBankFormData?: React.Dispatch<React.SetStateAction<any>>;
  hostels?: any[];
  setHostels?: React.Dispatch<React.SetStateAction<any[]>>;
  setHostelsConfig?: React.Dispatch<React.SetStateAction<any[]>>;
  students?: any[];
  setUpdatingHostelId?: React.Dispatch<React.SetStateAction<string | null>>;
  setIsReconciling?: React.Dispatch<React.SetStateAction<boolean>>;
  setIsUpdatingSettings?: React.Dispatch<React.SetStateAction<boolean>>;
  setMapZoom?: React.Dispatch<React.SetStateAction<number>>;
}

export function useAdminPaymentsAndLocations({
  showToast,
  hostelLocations = [],
  setHostelLocations = () => {},
  locationForm = {},
  setLocationForm = () => {},
  editingLocationIndex = null,
  setEditingLocationIndex = () => {},
  setShowLocationModal = () => {},
  setMapZoom: externalSetMapZoom,
  payments = [],
  setPayments = () => {},
  setPaymentsLoading = () => {},
  paymentStatusFilter = "all",
  paymentHostelFilter = "all",
  paymentStartDate = "",
  paymentEndDate = "",
  paymentSearch = "",
  fetchHostelLocations = async () => {},
  setBankFormData = () => {},
  hostels = [],
  setHostels = () => {},
  setHostelsConfig = () => {},
  students = [],
  setUpdatingHostelId = () => {},
  setIsReconciling = () => {},
  setIsUpdatingSettings = () => {},
}: UseAdminPaymentsAndLocationsProps) {
  const handleFixCampusSettings = () => {
    setEditingLocationIndex(null);
    setLocationForm({ name: "", lat: 0, lng: 0, radius: 100 });
    setShowLocationModal(true);
  };

  const handleEditLocation = (index: number) => {
    const loc = hostelLocations[index];
    setEditingLocationIndex(index);

    setLocationForm({
      name: loc.name || "",
      lat: loc.lat,
      lng: loc.lng,
      radius: loc.radius
    });
    setShowLocationModal(true);
  };

  const handleDeleteLocation = async (index: number) => {
    if (!await showConfirm("Are you sure you want to delete this location?")) return;

    try {
      setIsUpdatingSettings(true);

      const response = await fetch(`/api/admin/locations?index=${index}`, {
        method: "DELETE"
      });
      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.error || "Failed to delete location");
      }

      alert(`Location "${data.deletedLocation.name}" deleted successfully!`);

      await fetchHostelLocations(); // Refresh the list
    } catch (error: any) {
      console.error("Error deleting location:", error);
      alert(error.message || "Failed to delete location");
    } finally {
      setIsUpdatingSettings(false);
    }
  };

  const saveLocationsToDB = async (locations: any[]) => {
    try {
      setIsUpdatingSettings(true);

      const res = await fetch("/api/admin/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ locations })
      });

      if (!res.ok) {
        throw new Error(`Failed to save settings: ${res.status}`);
      }

      if (res.ok) {
        await fetchHostelLocations(); // Refresh immediately

        return true;
      } else {
        alert("Failed to update settings.");
        return false;
      }
    } catch (e) {
      console.error(e);
      alert("Error updating settings.");
      return false;
    } finally {
      setIsUpdatingSettings(false);
    }
  };

  const fetchAdminPayments = async () => {
    try {
      setPaymentsLoading(true);
      const targetSlug = getActiveTenantSlug();
      const res = await fetch(`/api/admin/payments?tenant=${encodeURIComponent(targetSlug)}&status=${paymentStatusFilter}&search=${paymentSearch}`);
      const data = await res.json();
      if (data.success) setPayments(data.payments);
    } catch (e) {
      console.warn("Silent fallback: Error fetching payments:", e);
    } finally {
      setPaymentsLoading(false);
    }
  };

  const fetchBankSettings = async () => {
    try {
      const targetSlug = getActiveTenantSlug();
      const userTypeHeader = (typeof window !== "undefined" ? localStorage.getItem("userType") : null) || "superadmin";
      const res = await fetch(`/api/admin/settings?tenant=${targetSlug}`, {
        headers: { "x-user-type": userTypeHeader }
      });
      if (!res.ok) return;
      const data = await res.json();

      if (data.success) {
        setBankFormData({
          accountName: data.universityBankDetails?.accountName || "",
          accountNumber: data.universityBankDetails?.accountNumber || "",
          ifscCode: data.universityBankDetails?.ifscCode || "",
          bankName: data.universityBankDetails?.bankName || "",
          upiId: data.universityBankDetails?.upiId || "",
          qrImage: data.universityBankDetails?.qrImage || "",
          feeAmount: data.hostelFeeAmount || 0,
          instructions: data.paymentInstructions || "",
          isPaymentEnabled: data.isPaymentEnabled || false
        });
      }
    } catch (e) {
      console.warn("Silent fallback: Error fetching bank settings:", e);
    }
  };

  const exportPaymentsToExcel = async () => {
    const filteredPayments = payments.filter(p => {
      if (paymentStatusFilter !== 'all' && p.status !== paymentStatusFilter) return false;
      if (paymentHostelFilter !== 'all' && p.studentId?.hostelName !== paymentHostelFilter) return false;
      if (paymentStartDate && new Date(p.createdAt) < new Date(paymentStartDate)) return false;
      if (paymentEndDate && new Date(p.createdAt) > new Date(paymentEndDate)) return false;

      if (paymentSearch) {
        const term = paymentSearch.toLowerCase();

        return p.studentId?.name?.toLowerCase().includes(term) ||

               p.studentId?.registrationId?.toLowerCase().includes(term) ||

               p.utrNumber?.toLowerCase().includes(term);
      }

      return true;
    });

    if (filteredPayments.length === 0) {
      alert("No payments to export.");
      return;
    }

    try {
      const XLSX = await import('xlsx-js-style');
      const dateText = (paymentStartDate && paymentEndDate) ? `${paymentStartDate} to ${paymentEndDate}` : 
                       (paymentStartDate ? `From ${paymentStartDate}` : 
                       (paymentEndDate ? `Until ${paymentEndDate}` : 'All Time'));
      const hostelText = paymentHostelFilter === 'all' ? 'All Hostels' : paymentHostelFilter;
      const wsData: any[][] = [];
      wsData.push(["", "", "Hostel/Mess Fee Payment Details"]);
      wsData.push([]);
      wsData.push(["", "", "", "Hostel Name:", hostelText]);
      wsData.push(["", "", "", "Date:", dateText]);
      wsData.push([]);
      const headers = ["S.N.", "Student Name", "ERP ID", "Hostel Name", "Room No.", "UTR Number", "Source", "Amount", "Date", "Status"];
      wsData.push(headers);

      filteredPayments.forEach((p, index) => {
        wsData.push([
          index + 1,

          p.studentId?.name || 'Unknown',

          p.studentId?.registrationId || 'N/A',

          p.studentId?.hostelName || 'N/A',

          p.studentId?.roomNumber || 'N/A',

          p.utrNumber || '',

          p.paymentSource || '',

          p.amount || 0,

          formatDateDDMMYYYY(p.createdAt),

          p.status
        ]);
      });
      const ws = XLSX.utils.aoa_to_sheet(wsData);

      ws["!merges"] = [
        { s: { r: 0, c: 2 }, e: { r: 0, c: 6 } } 
      ];

      const borderThin = {
        top: { style: "thin", color: { auto: 1 } },
        bottom: { style: "thin", color: { auto: 1 } },
        left: { style: "thin", color: { auto: 1 } },
        right: { style: "thin", color: { auto: 1 } }
      };

      const titleStyle = {
        font: { bold: true },
        alignment: { horizontal: "center", vertical: "center" },
        fill: { patternType: "solid", fgColor: { rgb: "FCE4D6" } },
        border: borderThin
      };

      const labelStyle = {
        fill: { patternType: "solid", fgColor: { rgb: "D9E1F2" } },
        border: borderThin
      };

      const valStyle = {
        fill: { patternType: "solid", fgColor: { rgb: "FFF2CC" } },
        border: borderThin
      };

      const headerStyle = {
        font: { bold: true },
        alignment: { horizontal: "center", vertical: "center" },
        border: borderThin
      };

      const dataStyle = {
        alignment: { horizontal: "center", vertical: "center" },
        border: borderThin
      };
      if (!ws["C1"]) ws["C1"] = { t: 's', v: "Hostel/Mess Fee Payment Details" };
      ws["C1"].s = titleStyle;

      ['D1', 'E1', 'F1', 'G1'].forEach(cell => {
        if (!ws[cell]) ws[cell] = { t: 's', v: "" };
        ws[cell].s = titleStyle;
      });
      if (ws["D3"]) ws["D3"].s = labelStyle;
      if (ws["E3"]) ws["E3"].s = valStyle;
      if (ws["D4"]) ws["D4"].s = labelStyle;
      if (ws["E4"]) ws["E4"].s = valStyle;

      for (let R = 5; R < wsData.length; ++R) { 
        for (let C = 0; C < 10; ++C) {
          const cellAddress = XLSX.utils.encode_cell({ r: R, c: C });
          if (!ws[cellAddress]) continue;

          if (R === 5) {
            ws[cellAddress].s = headerStyle;
          } else {
            ws[cellAddress].s = dataStyle;

            if (C === 5 && ws[cellAddress].v) {
                ws[cellAddress].t = 's'; 
            }
          }
        }
      }

      ws["!cols"] = [
        { wch: 6 },  
        { wch: 25 }, 
        { wch: 20 }, 
        { wch: 20 }, 
        { wch: 12 }, 
        { wch: 20 }, 
        { wch: 15 }, 
        { wch: 12 }, 
        { wch: 15 }, 
        { wch: 15 }  
      ];
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, "Payments");
      XLSX.writeFile(wb, `payments_export_${new Date().toISOString().split('T')[0]}.xlsx`);
    } catch (err) {
      console.error("Error generating excel:", err);
      alert("Failed to generate Excel file.");
    }
  };

  const handleCSVUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();

    reader.onload = async (evt) => {
      try {
        setIsReconciling(true);
        const bstr = evt.target?.result;
        const wb = XLSX.read(bstr, { type: 'binary' });
        const wsname = wb.SheetNames[0];
        const ws = wb.Sheets[wsname];
        const data: any[] = XLSX.utils.sheet_to_json(ws);
        const csvRecords = data.map(row => {
          const utrKey = Object.keys(row).find(k => k.toLowerCase().includes('utr') || k.toLowerCase().includes('transaction'));
          const amountKey = Object.keys(row).find(k => k.toLowerCase().includes('amount') || k.toLowerCase().includes('value'));

          return {
            utr: utrKey ? String(row[utrKey]).trim() : null,
            amount: amountKey ? Number(row[amountKey]) : null
          };
        }).filter(r => r.utr);

        if (csvRecords.length === 0) {
          alert("No valid UTR numbers found in CSV. Please ensure the column is named 'UTR' or 'Transaction ID'.");
          return;
        }

        const res = await fetch("/api/admin/payments", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ csvRecords })
        });
        const result = await res.json();

        if (result.success) {
          alert(result.message);
          fetchAdminPayments();
        } else {
          alert(result.error || "Reconciliation failed");
        }
      } catch (err) {
        console.error("CSV Parse Error:", err);
        alert("Error parsing CSV file");
      } finally {
        setIsReconciling(false);
        e.target.value = "";
      }
    };
    reader.readAsBinaryString(file);
  };

  const handleManualPaymentAction = async (paymentId: string, status: string) => {
    const remarks = await showPrompt(`Enter remarks for ${status}:`, status === 'verified' ? 'Manually verified by Admin' : 'Incorrect UTR details');
    if (remarks === null) return;

    try {
      const res = await fetch("/api/admin/payments", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ paymentId, status, adminRemarks: remarks })
      });
      const data = await res.json();

      if (data.success) {
        alert(data.message);
        fetchAdminPayments();
      }
    } catch (e) {
      alert("Action failed");
    }
  };

  const handleUpdateHostelMode = async (hostelId: string, mode: 'strict' | 'gps-only' | 'biometric') => {
    const previousHostel = hostels.find(h => h._id === hostelId || h.id === hostelId);
    const previousMode = previousHostel?.attendanceMode || 'strict';

    try {
      setUpdatingHostelId(hostelId);
      const hostelToUpdate = previousHostel;
      if (!hostelToUpdate) throw new Error("Hostel not found");
      const updateList = (prev: any[]) => prev.map(h => ((h._id === hostelId || h.id === hostelId) ? { ...h, attendanceMode: mode } : h));
      setHostels(updateList);
      setHostelsConfig(updateList);

      const res = await fetch('/api/admin/hostels', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...hostelToUpdate,
          id: hostelId,
          attendanceMode: mode
        })
      });
      if (!res.ok) throw new Error("Failed to update");
      const data = await res.json();

      if (data.success) {
        setHostels(updateList);
        setHostelsConfig(updateList);

        try {
          const fresh = hostels.map(h => ((h._id === hostelId || h.id === hostelId) ? { ...h, attendanceMode: mode } : h));
          localStorage.setItem(getTenantCacheKeys().HOSTELS, JSON.stringify(fresh));
        } catch (e) {}
      }
    } catch (e) {
      console.error(e);
      const revertList = (prev: any[]) => prev.map(h => ((h._id === hostelId || h.id === hostelId) ? { ...h, attendanceMode: previousMode } : h));
      setHostels(revertList);
      setHostelsConfig(revertList);
      showToast("Failed to update attendance mode. Reverted.", "error");
    } finally {
      setUpdatingHostelId(null);
    }
  };

  const handleSyncAllStudents = async (hostelName: string) => {
    if (!await showConfirm(`Are you sure you want to reset all students in '${hostelName}' to use the Hostel Default mode? \n\nThis will remove any individual overrides (like GPS Only or Biometric) set for specific students.`)) return;

    try {
      setUpdatingHostelId('syncing');

      const res = await fetch('/api/admin/hostels/reset-student-modes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ hostelName })
      });
      const data = await res.json();

      if (data.success) {
        showToast(data.message, "success");
      } else {
        throw new Error(data.error);
      }
    } catch (e) {
      console.error(e);
      alert("Failed to sync students");
    } finally {
      setUpdatingHostelId(null);
    }
  };

  const handleSaveLocation = async () => {
    if (!locationForm.name || !locationForm.lat || !locationForm.lng) {
      alert("Please fill all fields");
      return;
    }

    try {
      setIsUpdatingSettings(true);
      let response;
      const payload = {
        ...locationForm,
        name: locationForm.name.trim()
      };

      if (editingLocationIndex !== null) {
        // UPDATE existing location

        response = await fetch("/api/admin/locations", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            index: editingLocationIndex,

            ...payload
          })
        });
      } else {
        // ADD new location

        response = await fetch("/api/admin/locations", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload)
        });
      }

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.error || "Failed to save location");
      }

      alert(data.message || "Location saved successfully!");
      setShowLocationModal(false);
      setEditingLocationIndex(null);
      setLocationForm({ name: "", lat: 0, lng: 0, radius: 100 });

      await fetchHostelLocations(); // Refresh the list
    } catch (error: any) {
      console.error("Error saving location:", error);
      alert(error.message || "Failed to save location");
    } finally {
      setIsUpdatingSettings(false);
    }
  };
  const [isGettingLocation, setIsGettingLocation] = useState(false);
  const [mapZoom, setMapZoomInternal] = useState<number>(18);
  const setMapZoom = externalSetMapZoom || setMapZoomInternal;
  const fillWithCurrentLocation = () => {
    if (!navigator.geolocation) {
      alert("Geolocation is not supported by your browser.");
      return;
    }

    setIsGettingLocation(true);

    const successCallback = (position: GeolocationPosition) => {
      const { latitude, longitude } = position.coords;
      const lat = parseFloat(latitude.toFixed(6));
      const lng = parseFloat(longitude.toFixed(6));

      setLocationForm((prev: any) => ({
        ...prev,

        lat,

        lng
      }));
      setMapZoom(12);
      setIsGettingLocation(false);
    };

    const errorCallback = (error: GeolocationPositionError, isHighAccuracy: boolean) => {
      console.warn(`Location error (${isHighAccuracy ? 'High' : 'Low'} Accuracy):`, error.message);

      // If high accuracy failed, try low accuracy

      if (isHighAccuracy) {
        console.log("Falling back to low accuracy...");

        navigator.geolocation.getCurrentPosition(
          successCallback,

          (lowAccError) => errorCallback(lowAccError, false),

          {
            enableHighAccuracy: false,
            timeout: 20000,
            maximumAge: 60000 // Accept older cached positions (1 min)
          }
        );
        return;
      }

      // If both failed

      setIsGettingLocation(false);
      let errorMsg = "Could not retrieve location.";
      if (error.code === 1) errorMsg = "Location permission denied. Please enable location services.";
      else if (error.code === 2) errorMsg = "Position unavailable. Please check your GPS signal.";
      else if (error.code === 3) errorMsg = "Location request timed out. Please move to an open area and try again.";
      alert(errorMsg);
    };

    // First attempt: High Accuracy with 15s timeout

    navigator.geolocation.getCurrentPosition(
      successCallback,

      (error) => errorCallback(error, true),

      {
        enableHighAccuracy: true,
        timeout: 15000,
        maximumAge: 30000
      }
    );
  };


  return {
    isGettingLocation,
    setIsGettingLocation,
    mapZoom,
    setMapZoom,
    handleFixCampusSettings,
    handleEditLocation,
    handleDeleteLocation,
    saveLocationsToDB,
    fetchAdminPayments,
    fetchBankSettings,
    exportPaymentsToExcel,
    handleCSVUpload,
    handleManualPaymentAction,
    handleUpdateHostelMode,
    handleSyncAllStudents,
    handleSaveLocation,
    fillWithCurrentLocation,
  };
}
