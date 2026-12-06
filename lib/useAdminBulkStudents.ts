"use client";

import React, { useState } from "react";
import * as XLSX from "xlsx";
import { showToast, showConfirm } from "@/lib/toast";
import { getActiveTenantSlug } from "@/lib/adminConstants";

interface UseAdminBulkStudentsProps {
  students: any[];
  showToast: (msg: string, type?: "success" | "error" | "info" | "warning") => void;
  fetchAttendanceLogs?: () => Promise<any> | void;
  fetchAttendanceSummary?: () => Promise<any> | void;
  fetchStudents?: (silent?: boolean) => Promise<any> | void;
  setPresentStudentIds?: React.Dispatch<React.SetStateAction<string[]>>;
  setAttendanceLogs?: React.Dispatch<React.SetStateAction<any[]>>;
  selectedDate?: string;
}

export function useAdminBulkStudents({
  students,
  showToast,
  fetchAttendanceLogs = () => {},
  fetchAttendanceSummary = () => {},
  fetchStudents = () => {},
  setPresentStudentIds = () => {},
  setAttendanceLogs = () => {},
  selectedDate = new Date().toISOString().split("T")[0],
}: UseAdminBulkStudentsProps) {
  const [selectedStudentIds, setSelectedStudentIds] = useState<string[]>([]);
  const [isBulkMarking, setIsBulkMarking] = useState(false);
  const [showMarkBulkConfirm, setShowMarkBulkConfirm] = useState(false);
  const [bulkMarkStudentIds, setBulkMarkStudentIds] = useState<string[]>([]);
  const [showUnmarkConfirm, setShowUnmarkConfirm] = useState(false);
  const [unmarkTarget, setUnmarkTarget] = useState<{ studentIds: string[]; attendanceId?: string; studentId?: string } | null>(null);
  const [showBulkUpdateModal, setShowBulkUpdateModal] = useState(false);
  const [isBulkUpdating, setIsBulkUpdating] = useState(false);
  const [bulkUpdateForm, setBulkUpdateForm] = useState<Record<string, string>>({});
  const [bulkUpdateFieldsEnabled, setBulkUpdateFieldsEnabled] = useState<Record<string, boolean>>({});
  const [bulkStudentsEditList, setBulkStudentsEditList] = useState<any[]>([]);
  const [bulkFillColumn, setBulkFillColumn] = useState("");
  const [bulkFillValue, setBulkFillValue] = useState("");

  const handleMarkBulkAttendance = (studentIds: string[]) => {
    if (!studentIds || studentIds.length === 0) return;
    setBulkMarkStudentIds(studentIds);
    setShowMarkBulkConfirm(true);
  };

  const executeMarkBulkAttendance = async (studentIds: string[]) => {
    setIsBulkMarking(true);

    try {
      const rawStoredUserName = typeof window !== 'undefined' ? (localStorage.getItem("userName") || localStorage.getItem("wardenUsername") || localStorage.getItem("userType") || "Admin") : "Admin";
      const storedUserName = (rawStoredUserName && rawStoredUserName.includes("_")) ? rawStoredUserName.split("_")[0].trim() : rawStoredUserName;
      const now = new Date();
      const istDate = now.toLocaleDateString("en-IN", { timeZone: "Asia/Kolkata", day: "2-digit", month: "2-digit", year: "numeric" }).split('/').join('-');
      const istTime = now.toLocaleTimeString("en-IN", { timeZone: "Asia/Kolkata", hour12: false });
      const today = now.toLocaleDateString("en-IN", { timeZone: "Asia/Kolkata", year: "numeric", month: "2-digit", day: "2-digit" }).split('/').reverse().join('-');
      const attendanceRecords = studentIds.map(sId => {
        const student = students.find(s => s.id === sId);

        return {
            studentId: sId,
            firebaseUID: student?.firebaseUID || "",
            name: student?.name || "",
            hostelName: student?.hostelName || "",
            roomNumber: student?.roomNumber || "",
            date: today,
            istTime: istTime,
            istDate: istDate,
            location: { lat: 0, lng: 0, accuracy: 0 },
            status: "present",
            faceMatchStatus: "manual-override",
            needsReview: false,
            isTest: false,
            timestamp: now.toISOString(),
            deviceId: `marked-by-${storedUserName}`,
            markedBy: storedUserName || `Admin`
        };
      });

      const res = await fetch("/api/admin/attendance", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ studentIds, action: "markBulkDirect", attendanceRecords }),
      });
      const data = await res.json();

      if (data.success) {
        // Update local state

        setPresentStudentIds((prev) => [...prev, ...studentIds]);

        setSelectedStudentIds([]); // Clear selection

        fetchAttendanceSummary(); // Refresh counts

        fetchAttendanceLogs(); // Refresh the detailed logs list

        alert(`Successfully marked attendance for ${data.count} students.`);
      } else {
        alert(data.error || "Failed to mark attendance");
      }
    } catch (error) {
      console.error("Bulk marking error:", error);
      alert("An error occurred while marking attendance.");
    } finally {
      setIsBulkMarking(false);
    }
  };

  const handleUnmarkBulkAttendance = (studentIds: string[]) => {
    if (!studentIds || studentIds.length === 0) return;
    setUnmarkTarget({ studentIds });
    setShowUnmarkConfirm(true);
  };

  const executeUnmarkBulkAttendance = async (studentIds: string[]) => {
    setIsBulkMarking(true);

    try {
      const res = await fetch("/api/admin/attendance", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ studentIds, action: "unmarkBulk", date: selectedDate }),
      });
      const data = await res.json();

      if (data.success) {
        setAttendanceLogs(prev => prev.filter(l => !studentIds.includes(l.studentId?._id || (l.studentId as any))));
        setPresentStudentIds(prev => prev.filter(id => !studentIds.includes(id)));
        fetchAttendanceSummary();
        setSelectedStudentIds([]);
        alert(`Successfully unmarked ${data.count || studentIds.length} students.`);
      } else {
        alert(data.error || "Failed to unmark attendance");
      }
    } catch (error) {
      console.error("Bulk unmark error:", error);
      alert("An error occurred while unmarking attendance.");
    } finally {
      setIsBulkMarking(false);
    }
  };

  const handleUnmarkAttendance = (attendanceId: string, studentId: string) => {
    setUnmarkTarget({ studentIds: [studentId], attendanceId, studentId });
    setShowUnmarkConfirm(true);
  };

  const executeUnmarkAttendance = async (attendanceId: string, studentId: string) => {
    try {
      const tenantSlug = getActiveTenantSlug();
      const params = new URLSearchParams();
      if (attendanceId) params.set("id", attendanceId);
      if (studentId) params.set("studentId", studentId);
      if (selectedDate) params.set("date", selectedDate);
      if (tenantSlug) params.set("tenant", tenantSlug);

      const res = await fetch(`/api/admin/attendance?${params.toString()}`, { method: "DELETE" });
      const data = await res.json();

      if (data.success) {
        setAttendanceLogs((prev: any[]) =>
          prev.filter((log: any) => (log._id || log.id) !== attendanceId && String(typeof log.studentId === "string" ? log.studentId : (log.studentId?._id || log.studentId?.id || "")) !== String(studentId))
        );
        setPresentStudentIds(prev => prev.filter(id => id !== studentId));
        fetchAttendanceSummary();
        alert("Successfully unmarked student.");
      } else {
        alert(data.error || "Failed to unmark student");
      }
    } catch (error) {
      console.error("Unmark error:", error);
      alert("An error occurred while unmarking attendance.");
    }
  };

  const handleBulkManualToggle = async (studentIds: string[]) => {
    if (!studentIds || studentIds.length === 0) return;
    if (!await showConfirm(`Are you sure you want to manually mark ${studentIds.length} students as IN (Campus)?`)) return;
    setIsBulkMarking(true);

    try {
      const storedUserType = localStorage.getItem("userType") || "warden";
      const res = await fetch("/api/getpass/manual-toggle", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ studentIds, userType: storedUserType }),
      });
      const data = await res.json();

      if (data.success) {
        alert(data.message || `Successfully updated status for ${data.count} students.`);

        setSelectedStudentIds([]); // Clear selection

        fetchStudents(true); // Refresh student list to show new status
      } else {
        alert(data.error || "Bulk operation failed");
      }
    } catch (error) {
      console.error("Bulk toggle error:", error);
      alert("An error occurred during bulk operation.");
    } finally {
      setIsBulkMarking(false);
    }
  };

  const handleBulkUpdateStudents = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!bulkStudentsEditList || bulkStudentsEditList.length === 0) return;

    if (!await showConfirm(`Are you sure you want to save changes for these ${bulkStudentsEditList.length} students?`)) {
      return;
    }

    setIsBulkUpdating(true);

    try {
      const payloadStudents = bulkStudentsEditList.map(s => {
        return {
          id: s.id || s._id,
          updates: {
            name: s.name,
            phoneNumber: s.phoneNumber,
            email: s.email,
            gender: s.gender,
            hostelName: s.hostelName,
            roomNumber: s.roomNumber,
            floorNumber: s.floorNumber,
            semester: s.semester,
            studentStatus: s.studentStatus,
            branch: s.branch,
            year: s.year,
            section: s.section,
            category: s.category,
            dob: s.dob,
            homeState: s.homeState,
            permanentAddress: s.permanentAddress || s.homePinCode || "",
            homePinCode: s.permanentAddress || s.homePinCode || "",
            fatherName: s.fatherName,
            fatherNumber: s.fatherNumber,
            motherName: s.motherName,
            motherNumber: s.motherNumber,
            localGuardianAddress: s.localGuardianAddress,
            localGuardianPhoneNumber: s.localGuardianPhoneNumber,
            collegeName: s.collegeName,
            erpId: s.erpId || s.erpInformation || "",
            joiningDate: s.joiningDate
          }
        };
      });

      const res = await fetch("/api/admin/students/bulk", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ students: payloadStudents })
      });
      const data = await res.json();

      if (data.success) {
        alert(data.message || `Successfully updated ${bulkStudentsEditList.length} students.`);
        setShowBulkUpdateModal(false);
        setBulkStudentsEditList([]);

        setSelectedStudentIds([]); // Clear selection

        fetchStudents(true); // Refresh students list
      } else {
        alert(data.error || "Failed to update students");
      }
    } catch (error: any) {
      console.error("Bulk update API error:", error);
      alert("An error occurred during bulk student update: " + (error.message || ""));
    } finally {
      setIsBulkUpdating(false);
    }
  };

  const exportBulkStudentsToExcel = async () => {
    try {
      const XLSXStyle = await import('xlsx-js-style');
      const headers = [
        "Database ID",

        "Full Name",

        "Phone Number",

        "Email Address",

        "GENDER",

        "Date of Birth",

        "Social Category",

        "ERP ID",

        "College Name",

        "Branch",

        "Current Year",

        "Semester",

        "Section",

        "Father's Name",

        "Father's Phone No",

        "Mother's Name",

        "Mother's Phone No",

        "Local Guardian Address",

        "Local Guardian Phone",

        "Home State",

        "Permanent Address",

        "Hostel Name",

        "Floor Number",

        "Room Number",

        "Joining Date",

        "Student Status"
      ];

      const formatDateToDDMMYYYY = (dateVal: any) => {
        if (!dateVal) return "";
        const str = String(dateVal).trim();
        if (!str) return "";

        if (/^\d{4}-\d{2}-\d{2}$/.test(str)) {
          const [y, m, d] = str.split('-');
          return `${d}-${m}-${y}`;
        }

        if (str.includes('T')) {
          const datePart = str.split('T')[0];

          if (/^\d{4}-\d{2}-\d{2}$/.test(datePart)) {
            const [y, m, d] = datePart.split('-');
            return `${d}-${m}-${y}`;
          }
        }

        if (/^\d{2}[-/]\d{2}[-/]\d{4}$/.test(str)) {
          return str.replace(/\//g, '-');
        }

        const dObj = new Date(str);

        if (!isNaN(dObj.getTime())) {
          const day = String(dObj.getDate()).padStart(2, '0');
          const month = String(dObj.getMonth() + 1).padStart(2, '0');
          const year = dObj.getFullYear();
          return `${day}-${month}-${year}`;
        }

        return str;
      };

      const dataRows = bulkStudentsEditList.map((s) => [
        s.id || s._id || "",

        s.name || "",

        s.phoneNumber || "",

        s.email || "",

        s.gender || "",

        formatDateToDDMMYYYY(s.dob),

        s.category || "",

        s.erpId || s.erpInformation || "",

        s.collegeName || "",

        s.branch || "",

        s.year || "",

        s.semester || "",

        s.section || "",

        s.fatherName || "",

        s.fatherNumber || "",

        s.motherName || "",

        s.motherNumber || "",

        s.localGuardianAddress || "",

        s.localGuardianPhoneNumber || "",

        s.homeState || "",

        s.permanentAddress || s.homePinCode || "",

        s.hostelName || "",

        s.floorNumber || "",

        s.roomNumber || "",

        formatDateToDDMMYYYY(s.joiningDate),

        s.studentStatus || ""
      ]);
      const sheetAOA = [headers, ...dataRows];
      const wb = XLSXStyle.utils.book_new();
      const ws = XLSXStyle.utils.aoa_to_sheet(sheetAOA);

      // Auto-fit Column Widths according to data length

      const colWidths = headers.map((header, colIdx) => {
        let maxLen = header.length;

        dataRows.forEach((row) => {
          const val = row[colIdx] ? String(row[colIdx]) : '';
          if (val.length > maxLen) maxLen = val.length;
        });
        return { wch: Math.max(maxLen + 3, 12) };
      });
      ws['!cols'] = colWidths;

      // Define standard black border style for all 4 sides

      const fullBlackBorder = {
        top: { style: "thin", color: { rgb: "000000" } },
        bottom: { style: "thin", color: { rgb: "000000" } },
        left: { style: "thin", color: { rgb: "000000" } },
        right: { style: "thin", color: { rgb: "000000" } },
      };
      const range = XLSXStyle.utils.decode_range(ws['!ref'] || 'A1');

      for (let R = range.s.r; R <= range.e.r; ++R) {
        for (let C = range.s.c; C <= range.e.c; ++C) {
          const cellAddress = XLSXStyle.utils.encode_cell({ r: R, c: C });
          if (!ws[cellAddress]) continue;

          if (R === 0) {
            // Header Row (Dark Navy with White Bold Text and 4-Side Black Borders)

            ws[cellAddress].s = {
              font: { bold: true, color: { rgb: "FFFFFF" }, sz: 11, name: "Calibri" },
              fill: { fgColor: { rgb: "0F172A" } },
              alignment: { horizontal: "center", vertical: "center" },
              border: fullBlackBorder
            };
          } else {
            // Data Rows (Centered Alignment + 4-Side Black Borders on ALL cells)

            ws[cellAddress].s = {
              font: { sz: 10, name: "Calibri" },
              alignment: { horizontal: "center", vertical: "center" },
              border: fullBlackBorder
            };
          }
        }
      }

      XLSXStyle.utils.book_append_sheet(wb, ws, "Bulk Edit Students");
      XLSXStyle.writeFile(wb, `bulk_students_export_${new Date().toISOString().slice(0, 10)}.xlsx`);
      showToast("Spreadsheet data exported successfully!", "success");
    } catch (err: any) {
      console.error(err);
      showToast("Failed to export Excel: " + err.message, "error");
    }
  };

  const handleBulkStudentsExcelUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      const reader = new FileReader();

      reader.onload = (evt) => {
        try {
          const buffer = evt.target?.result as ArrayBuffer;

          if (!buffer) {
            showToast("Failed to read file data", "error");
            return;
          }

          const data = new Uint8Array(buffer);
          const wb = XLSX.read(data, { type: "array" });
          const wsname = wb.SheetNames[0];
          const ws = wb.Sheets[wsname];
          const rows = XLSX.utils.sheet_to_json(ws) as any[];

          if (rows.length === 0) {
            showToast("Excel file is empty!", "error");
            return;
          }

          // Case-insensitive/approximate matching helper for column names

          const normalize = (str: string) => str.toLowerCase().replace(/[^a-z0-9]/g, "");
          const findValue = (rowObj: any, matchNames: string[]) => {
            const normalizedMatchNames = matchNames.map(normalize);

            for (const key of Object.keys(rowObj)) {
              if (normalizedMatchNames.includes(normalize(key))) {
                return rowObj[key];
              }
            }

            return undefined;
          };
          let importedCount = 0;
          const updatedList = bulkStudentsEditList.map(s => {
            const currentId = s.id || s._id;

            // Find row in Excel where database id or erp id matches

            const matchingRow = rows.find(row => {
              const rowDbId = findValue(row, ["Database ID", "id", "DatabaseID"]);
              const rowErpId = findValue(row, ["ERP ID", "erpId", "ERPInformation", "ERP_ID"]);

              if (rowDbId && currentId) {
                return String(rowDbId).trim() === String(currentId).trim();
              }

              if (rowErpId && (s.erpId || s.erpInformation)) {
                return String(rowErpId).trim().toUpperCase() === String(s.erpId || s.erpInformation).trim().toUpperCase();
              }

              return false;
            });

            if (matchingRow) {
              importedCount++;

              // Helper to parse dates into YYYY-MM-DD

              const parseDateValue = (val: any) => {
                if (!val) return "";

                if (typeof val === "number") {
                  // Excel serial date representation

                  const date = new Date((val - 25569) * 86400 * 1000);
                  return isNaN(date.getTime()) ? "" : date.toISOString().split('T')[0];
                }

                const str = String(val).trim();
                if (!str) return "";

                if (/^\d{2}[-/]\d{2}[-/]\d{4}$/.test(str)) {
                  const parts = str.split(/[-/]/);
                  return `${parts[2]}-${parts[1]}-${parts[0]}`;
                }

                const date = new Date(val);
                return isNaN(date.getTime()) ? str : date.toISOString().split('T')[0];
              };

              return {
                ...s,
                name: String(findValue(matchingRow, ["Full Name", "Student Name", "name", "FullName"]) || s.name || "").trim().toUpperCase(),
                phoneNumber: String(findValue(matchingRow, ["Phone Number", "Phone", "phoneNumber", "Mobile"]) || s.phoneNumber || "").trim(),
                email: String(findValue(matchingRow, ["Email Address", "Email", "email"]) || s.email || "").trim(),
                gender: String(findValue(matchingRow, ["GENDER", "gender"]) || s.gender || "").trim().toUpperCase(),
                dob: parseDateValue(findValue(matchingRow, ["Date of Birth", "dob", "dobDate"])) || s.dob || "",
                category: String(findValue(matchingRow, ["Social Category", "Category", "category"]) || s.category || "").trim().toUpperCase(),
                erpId: String(findValue(matchingRow, ["ERP ID", "erpId", "ERP_ID"]) || s.erpId || s.erpInformation || "").trim().toUpperCase(),
                collegeName: String(findValue(matchingRow, ["College Name", "College", "collegeName"]) || s.collegeName || "").trim().toUpperCase(),
                branch: String(findValue(matchingRow, ["Branch", "branch"]) || s.branch || "").trim().toUpperCase(),
                year: String(findValue(matchingRow, ["Current Year", "Year", "year"]) || s.year || "").trim().toUpperCase(),
                semester: String(findValue(matchingRow, ["Semester", "semester"]) || s.semester || "").trim().toUpperCase(),
                section: String(findValue(matchingRow, ["Section", "section"]) || s.section || "").trim().toUpperCase(),
                fatherName: String(findValue(matchingRow, ["Father's Name", "Father Name", "fatherName"]) || s.fatherName || "").trim().toUpperCase(),
                fatherNumber: String(findValue(matchingRow, ["Father's Phone No", "Father's Phone", "Father Phone", "fatherNumber"]) || s.fatherNumber || "").trim(),
                motherName: String(findValue(matchingRow, ["Mother's Name", "Mother Name", "motherName"]) || s.motherName || "").trim().toUpperCase(),
                motherNumber: String(findValue(matchingRow, ["Mother's Phone No", "Mother's Phone", "Mother Phone", "motherNumber"]) || s.motherNumber || "").trim(),
                localGuardianAddress: String(findValue(matchingRow, ["Local Guardian Address", "localGuardianAddress"]) || s.localGuardianAddress || "").trim(),
                localGuardianPhoneNumber: String(findValue(matchingRow, ["Local Guardian Phone", "localGuardianPhoneNumber"]) || s.localGuardianPhoneNumber || "").trim(),
                homeState: String(findValue(matchingRow, ["Home State", "homeState"]) || s.homeState || "").trim().toUpperCase(),
                permanentAddress: String(findValue(matchingRow, ["Permanent Address", "Pincode/Address", "permanentAddress", "homePinCode"]) || s.permanentAddress || s.homePinCode || "").trim(),
                homePinCode: String(findValue(matchingRow, ["Permanent Address", "Pincode/Address", "permanentAddress", "homePinCode"]) || s.permanentAddress || s.homePinCode || "").trim(),
                hostelName: String(findValue(matchingRow, ["Hostel Name", "Hostel", "hostelName"]) || s.hostelName || "").trim().toUpperCase(),
                floorNumber: String(findValue(matchingRow, ["Floor Number", "Floor", "floorNumber"]) || s.floorNumber || "").trim().toUpperCase(),
                roomNumber: String(findValue(matchingRow, ["Room Number", "Room", "roomNumber"]) || s.roomNumber || "").trim().toUpperCase(),
                joiningDate: parseDateValue(findValue(matchingRow, ["Joining Date", "joiningDate"])) || s.joiningDate || "",
                studentStatus: String(findValue(matchingRow, ["Student Status", "Status", "studentStatus"]) || s.studentStatus || "").trim().toLowerCase()
              };
            }

            return s;
          });

          if (importedCount === 0) {
            showToast("No matching students found in the Excel rows!", "warning");
            return;
          }

          setBulkStudentsEditList(updatedList);
          showToast(`Successfully imported changes for ${importedCount} students! Click 'Save Changes' to commit them.`, "success");
        } catch (err: any) {
          showToast("Error parsing Excel file: " + err.message, "error");
        }
      };
      reader.readAsArrayBuffer(file);

      e.target.value = ""; // Clear file input
    } catch (err: any) {
      showToast("Error processing file: " + err.message, "error");
    }
  };


  return {
    selectedStudentIds,
    setSelectedStudentIds,
    isBulkMarking,
    setIsBulkMarking,
    showMarkBulkConfirm,
    setShowMarkBulkConfirm,
    bulkMarkStudentIds,
    setBulkMarkStudentIds,
    showUnmarkConfirm,
    setShowUnmarkConfirm,
    unmarkTarget,
    setUnmarkTarget,
    showBulkUpdateModal,
    setShowBulkUpdateModal,
    isBulkUpdating,
    setIsBulkUpdating,
    bulkUpdateForm,
    setBulkUpdateForm,
    bulkUpdateFieldsEnabled,
    setBulkUpdateFieldsEnabled,
    bulkStudentsEditList,
    setBulkStudentsEditList,
    bulkFillColumn,
    setBulkFillColumn,
    bulkFillValue,
    setBulkFillValue,
    handleMarkBulkAttendance,
    executeMarkBulkAttendance,
    handleUnmarkBulkAttendance,
    executeUnmarkBulkAttendance,
    handleUnmarkAttendance,
    executeUnmarkAttendance,
    handleBulkManualToggle,
    handleBulkUpdateStudents,
    exportBulkStudentsToExcel,
    handleBulkStudentsExcelUpload,
  };
}
