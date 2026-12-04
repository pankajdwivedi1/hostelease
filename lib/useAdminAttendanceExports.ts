"use client";

import React, { useState } from "react";
import * as XLSX from "xlsx";
import { generateAdminExportExcel } from "@/lib/adminExportEngine";

interface UseAdminAttendanceExportsProps {
  students?: any[];
  filteredStudents?: any[];
  isWarden?: boolean;
  authorizedHostels?: any[];
  getHostelCategory?: (name: string) => string | null;
  permissions?: any[];
  attendanceLogs?: any[];
  filteredAttendanceLogs?: any[];
  absentees?: any[];
  wardenHostelName?: string | null;
  tenantFormData?: any;
  selectedDate?: string;
  selectedEndDate?: string;
  selectedAttendanceDate?: string;
  attendanceHostelFilter?: string;
  formatDateDDMMYYYY?: (d?: any) => string;
  formatDateTimeDDMMYYYY?: (d?: any) => string;
  formatHostelDisplay?: (h?: any) => string;
  title?: string;
  filter?: any;
  hostelFilter?: string;
  showToast: (msg: string, type?: "success" | "error" | "info" | "warning") => void;
  draggedColumnIndex?: number | null;
  setDraggedColumnIndex?: React.Dispatch<React.SetStateAction<number | null>>;
}

export function useAdminAttendanceExports({
  students = [],
  filteredStudents = [],
  isWarden = false,
  authorizedHostels = [],
  getHostelCategory = (n) => n,
  permissions = [],
  attendanceLogs = [],
  filteredAttendanceLogs = [],
  absentees = [],
  wardenHostelName = null,
  tenantFormData = {},
  selectedDate = "",
  selectedEndDate = "",
  selectedAttendanceDate = "",
  attendanceHostelFilter = "all",
  formatDateDDMMYYYY = (d) => String(d || ""),
  formatDateTimeDDMMYYYY = (d) => String(d || ""),
  formatHostelDisplay = (h) => String(h || ""),
  title = "",
  filter = "all",
  hostelFilter = "all",
  showToast,
  draggedColumnIndex = null,
  setDraggedColumnIndex = () => {},
}: UseAdminAttendanceExportsProps) {
  const [showExportPreview, setShowExportPreview] = useState(false);
  const [exportPreviewData, setExportPreviewData] = useState<any[]>([]);
  const [isGeneratingMatrix, setIsGeneratingMatrix] = useState(false);
  const [exportType, setExportType] = useState<'students' | 'attendance' | 'attendance_matrix'>('students');
  const [exportOption, setExportOption] = useState<'present' | 'absent' | 'all' | null>(null);
  const [showExportOptionsModal, setShowExportOptionsModal] = useState(false);

  const [exportColumnsList, setExportColumnsList] = useState([
    { id: 'sno', label: 'S.NO.' },
    { id: 'studentName', label: 'STUDENT NAME' },
    { id: 'mobile', label: 'MOBILE' },
    { id: 'regId', label: 'REG. ID' },
    { id: 'erpId', label: 'ERP ID' },
    { id: 'hostel', label: 'HOSTEL' },
    { id: 'room', label: 'ROOM' },
    { id: 'college', label: 'COLLEGE' },
    { id: 'branch', label: 'BRANCH' },
    { id: 'year', label: 'YEAR' },
    { id: 'semester', label: 'SEMESTER' },
    { id: 'status', label: 'STATUS' },
    { id: 'time', label: 'TIME' },
    { id: 'fatherName', label: 'FATHER NAME' },
    { id: 'fatherMobile', label: 'FATHER MOBILE' },
    { id: 'motherName', label: 'MOTHER NAME' },
    { id: 'motherMobile', label: 'MOTHER MOBILE' },
  ]);
  const EXPORT_COLUMNS = exportColumnsList;
  const [selectedExportColumns, setSelectedExportColumns] = useState<string[]>([
    'sno', 'studentName', 'mobile', 'regId', 'erpId', 'hostel', 'room', 'college', 'branch', 'year', 'semester', 'status', 'time', 'fatherName', 'fatherMobile', 'motherName', 'motherMobile'
  ]);

  const handlePillDragStart = (e: React.DragEvent, index: number) => {
    setDraggedColumnIndex(index);
    e.dataTransfer.effectAllowed = "move";
  };

  const handlePillDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
  };

  const handlePillDrop = (e: React.DragEvent, targetIndex: number) => {
    e.preventDefault();
    if (draggedColumnIndex === null || draggedColumnIndex === targetIndex) return;
    const updated = [...exportColumnsList];
    const [moved] = updated.splice(draggedColumnIndex, 1);
    updated.splice(targetIndex, 0, moved);
    setExportColumnsList(updated);
    setDraggedColumnIndex(null);
  };

  const exportToExcel = () => {
    setSelectedExportColumns([
      'sno', 'studentName', 'mobile', 'regId', 'erpId', 'hostel', 'room', 'college', 'branch', 'year', 'semester', 'fatherName', 'fatherMobile', 'motherName', 'motherMobile'
    ]);
    let targetList = filteredStudents;

    if (isWarden && authorizedHostels.length > 0) {
      targetList = filteredStudents.filter(s => {
        const rawName = s.hostelName || (s as any).hostel_name || "";
        const hName = (getHostelCategory(rawName) || rawName).trim().toLowerCase();
        return authorizedHostels.some(ah => (getHostelCategory(ah) || ah).trim().toLowerCase() === hName);
      });
    }

    const data = targetList.map((s, idx) => {
      const erpIdValue = s.erpInformation || (s as any).erpId || (s as any).enrollmentNo || (s as any).erp_id || "N/A";
      const fatherNameVal = s.fatherName || (s as any).father_name || (s as any).fatherName || "N/A";
      const fatherMobileVal = s.fatherNumber || (s as any).father_number || (s as any).fatherMobile || (s as any).fatherPhone || "N/A";
      const motherNameVal = s.motherName || (s as any).mother_name || (s as any).motherName || "N/A";
      const motherMobileVal = s.motherNumber || (s as any).mother_number || (s as any).motherMobile || (s as any).motherPhone || "N/A";
      const yearVal = s.year || (s as any).year || (s as any).academicYear || "N/A";
      const semVal = s.semester || (s as any).semester || (s as any).sem || "N/A";

      return {
        "S.NO.": idx + 1,
        "STUDENT NAME": s.name || "N/A",
        "MOBILE": s.phoneNumber || "N/A",
        "REG. ID": s.registrationId || "N/A",
        "ERP ID": erpIdValue,
        "HOSTEL": formatHostelDisplay(s.hostelName || "N/A"),
        "ROOM": s.roomNumber || "N/A",
        "COLLEGE": s.collegeName || "N/A",
        "BRANCH": s.branch || "N/A",
        "YEAR": yearVal,
        "SEMESTER": semVal,
        "FATHER NAME": fatherNameVal,
        "FATHER MOBILE": fatherMobileVal,
        "MOTHER NAME": motherNameVal,
        "MOTHER MOBILE": motherMobileVal,
      };
    });
    setExportPreviewData(data);
    setExportType('students');
    setShowExportPreview(true);
  };

  const exportAttendanceToExcel = () => {
    setShowExportOptionsModal(true);
  };

  const handleExportOption = async (option: 'present' | 'absent' | 'all') => {
    setShowExportOptionsModal(false);
    setExportOption(option);

    if (selectedEndDate > selectedDate) {
      // ── MULTI-DAY ATTENDANCE REGISTER MATRIX EXPORT ──

      setIsGeneratingMatrix(true);

      try {
        const dateList: string[] = [];
        const curr = new Date(selectedDate);
        const end = new Date(selectedEndDate);

        while (curr <= end) {
          dateList.push(curr.toISOString().split('T')[0]);
          curr.setDate(curr.getDate() + 1);
        }

        const res = await fetch(`/api/admin/attendance?startDate=${selectedDate}&endDate=${selectedEndDate}&hostelName=${attendanceHostelFilter}&limit=50000`);
        const dataJson = await res.json();
        const logs: any[] = dataJson.attendance || [];
        const attendanceLookup = new Set<string>();

        logs.forEach(l => {
          const sid = typeof l.studentId === 'object' ? (l.studentId?._id || l.studentId?.id) : l.studentId;

          if (sid && l.date) {
            attendanceLookup.add(`${sid}_${l.date}`);
          }
        });
        let targetStudents = students;

        if (isWarden && authorizedHostels.length > 0) {
          targetStudents = students.filter(s => {
            const rawName = s.hostelName || (s as any).hostel_name || "";
            const hName = (getHostelCategory(rawName) || rawName).trim().toLowerCase();
            return authorizedHostels.some(ah => (getHostelCategory(ah) || ah).trim().toLowerCase() === hName);
          });
        } else if (attendanceHostelFilter !== 'all') {
          targetStudents = students.filter(s => {
            const rawName = s.hostelName || (s as any).hostel_name || "";
            const hName = (getHostelCategory(rawName) || rawName).trim().toLowerCase();
            return hName === attendanceHostelFilter.trim().toLowerCase();
          });
        }

        const matrixData = targetStudents.map((s, idx) => {
          const erpIdValue = s.erpInformation || (s as any).erpId || (s as any).enrollmentNo || (s as any).erp_id || "N/A";
          const rowObj: any = {
            "S.NO.": idx + 1,
            "STUDENT NAME": s.name || "N/A",
            "REG. ID": s.registrationId || "N/A",
            "ERP ID": erpIdValue,
            "HOSTEL": formatHostelDisplay(s.hostelName || "N/A"),
            "ROOM": s.roomNumber || "N/A",
            "MOBILE": s.phoneNumber || "N/A",
          };
          let presentCount = 0;

          dateList.forEach(dStr => {
            const dateParts = dStr.split('-');
            const dayMonthHeader = `${dateParts[2]}/${dateParts[1]}`;
            const key = `${s.id}_${dStr}`;
            const isPresent = attendanceLookup.has(key);

            if (isPresent) {
              rowObj[dayMonthHeader] = "P";
              presentCount++;
            } else {
              rowObj[dayMonthHeader] = "A";
            }
          });
          const absentCount = dateList.length - presentCount;
          const percentage = dateList.length > 0 ? Math.round((presentCount / dateList.length) * 100) : 0;
          rowObj["TOTAL PRESENT"] = presentCount;
          rowObj["TOTAL ABSENT"] = absentCount;
          rowObj["ATTENDANCE %"] = `${percentage}%`;
          return rowObj;
        });
        setExportPreviewData(matrixData);
        setExportType('attendance_matrix');
        setShowExportPreview(true);
      } catch (err) {
        console.error("Error generating attendance matrix:", err);
      } finally {
        setIsGeneratingMatrix(false);
      }

      return;
    }

    // Auto-select essential single-day attendance columns by default

    setSelectedExportColumns([
      'sno', 'studentName', 'regId', 'erpId', 'mobile', 'hostel', 'room', 'status', 'time', 'college', 'branch'
    ]);
    let targetStudents: any[] = [];

    if (option === 'present') {
      let logsToExport = filteredAttendanceLogs;

      if (isWarden && authorizedHostels.length > 0) {
        logsToExport = attendanceLogs.filter(log => {
          const studentHostel = (getHostelCategory(log.hostelName || "") || log.hostelName || "").toLowerCase();
          return authorizedHostels.some(ah => (getHostelCategory(ah) || ah).toLowerCase() === studentHostel);
        });
      } else if (attendanceHostelFilter !== 'all') {
        logsToExport = attendanceLogs.filter(log => {
          const studentHostel = getHostelCategory(log.hostelName || "") || log.hostelName || "";
          return studentHostel.toLowerCase() === attendanceHostelFilter.toLowerCase();
        });
      } else {
        logsToExport = attendanceLogs;
      }

      const presentStudentIds = new Set(
        logsToExport.map(log => typeof log.studentId === 'string' ? log.studentId : (log.studentId?._id || log.studentId?.id))
      );
      targetStudents = students.filter(s => presentStudentIds.has(s.id));

      if (isWarden && authorizedHostels.length > 0) {
        targetStudents = targetStudents.filter(s => {
          const rawName = s.hostelName || (s as any).hostel_name || "";
          const hName = (getHostelCategory(rawName) || rawName).trim().toLowerCase();
          return authorizedHostels.some(ah => (getHostelCategory(ah) || ah).trim().toLowerCase() === hName);
        });
      }
    } else if (option === 'absent') {
      let filteredAbsentees = absentees;

      if (isWarden && authorizedHostels.length > 0) {
        filteredAbsentees = absentees.filter(s => {
          const rawName = s.hostelName || (s as any).hostel_name || "";
          const hName = (getHostelCategory(rawName) || rawName).trim().toLowerCase();
          return authorizedHostels.some(ah => (getHostelCategory(ah) || ah).trim().toLowerCase() === hName);
        });
      } else if (attendanceHostelFilter !== 'all') {
        filteredAbsentees = absentees.filter(s => {
          const rawName = s.hostelName || (s as any).hostel_name || "";
          const hName = (getHostelCategory(rawName) || rawName).trim().toLowerCase();
          return hName === attendanceHostelFilter.trim().toLowerCase();
        });
      }

      targetStudents = filteredAbsentees;
    } else if (option === 'all') {
      let filteredStudents = students;

      if (isWarden && authorizedHostels.length > 0) {
        filteredStudents = students.filter(s => {
          const rawName = s.hostelName || (s as any).hostel_name || "";
          const hName = (getHostelCategory(rawName) || rawName).trim().toLowerCase();
          return authorizedHostels.some(ah => (getHostelCategory(ah) || ah).trim().toLowerCase() === hName);
        });
      } else if (attendanceHostelFilter !== 'all') {
        filteredStudents = students.filter(s => {
          const rawName = s.hostelName || (s as any).hostel_name || "";
          const hName = (getHostelCategory(rawName) || rawName).trim().toLowerCase();
          return hName === attendanceHostelFilter.trim().toLowerCase();
        });
      }

      targetStudents = filteredStudents;
    }

    const data = targetStudents.map((s, idx) => {
      const erpIdValue = s.erpInformation || (s as any).erpId || (s as any).enrollmentNo || (s as any).erp_id || "N/A";
      const fatherNameVal = s.fatherName || (s as any).father_name || (s as any).fatherName || "N/A";
      const fatherMobileVal = s.fatherNumber || (s as any).father_number || (s as any).fatherMobile || (s as any).fatherPhone || "N/A";
      const motherNameVal = s.motherName || (s as any).mother_name || (s as any).motherName || "N/A";
      const motherMobileVal = s.motherNumber || (s as any).mother_number || (s as any).motherMobile || (s as any).motherPhone || "N/A";
      const yearVal = s.year || (s as any).year || (s as any).academicYear || "N/A";
      const semVal = s.semester || (s as any).semester || (s as any).sem || "N/A";
      const log = attendanceLogs.find(l => {
        const sid = typeof l.studentId === 'string' ? l.studentId : (l.studentId?._id || l.studentId?.id);
        return sid === s.id;
      });

      return {
        "S.NO.": idx + 1,
        "STUDENT NAME": s.name || "N/A",
        "MOBILE": s.phoneNumber || "N/A",
        "REG. ID": s.registrationId || "N/A",
        "ERP ID": erpIdValue,
        "HOSTEL": formatHostelDisplay(s.hostelName || "N/A"),
        "ROOM": s.roomNumber || "N/A",
        "COLLEGE": s.collegeName || "N/A",
        "BRANCH": s.branch || "N/A",
        "YEAR": yearVal,
        "SEMESTER": semVal,
        "STATUS": log ? "Present" : "Absent",
        "TIME": log ? log.istTime : "N/A",
        "FATHER NAME": fatherNameVal,
        "FATHER MOBILE": fatherMobileVal,
        "MOTHER NAME": motherNameVal,
        "MOTHER MOBILE": motherMobileVal,
      };
    });
    setExportPreviewData(data);
    setExportType('attendance');
    setShowExportPreview(true);
  };

  const confirmDownload = async () => {
    await generateAdminExportExcel({
      exportOption: exportOption || 'all',
      exportType,
      attendanceHostelFilter,
      exportPreviewData,
      isWarden,
      wardenHostelName,
      formatHostelDisplay,
      title,
      selectedDate,
      selectedEndDate,
      formatDateDDMMYYYY,
      students,
      filter,
      hostelFilter,
      getHostelCategory: (name: string) => getHostelCategory(name) || "",
      EXPORT_COLUMNS,
      selectedExportColumns,
      tenantFormData,
      formatDateTimeDDMMYYYY,
      setShowExportPreview,
    });
    setShowExportPreview(false);
  };



  return {
    showExportPreview,
    setShowExportPreview,
    exportPreviewData,
    setExportPreviewData,
    exportType,
    setExportType,
    exportOption,
    setExportOption,
    isGeneratingMatrix,
    setIsGeneratingMatrix,
    showExportOptionsModal,
    setShowExportOptionsModal,
    exportColumnsList,
    setExportColumnsList,
    EXPORT_COLUMNS,
    selectedExportColumns,
    setSelectedExportColumns,
    handlePillDragStart,
    handlePillDragOver,
    handlePillDrop,
    exportToExcel,
    exportAttendanceToExcel,
    handleExportOption,
    confirmDownload,
  };
}
