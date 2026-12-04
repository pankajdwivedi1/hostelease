"use client";

export interface GenerateAdminExportOptions {
  exportOption: string;
  exportType: string;
  attendanceHostelFilter: string;
  exportPreviewData: any[];
  isWarden: boolean;
  wardenHostelName?: string | null;
  formatHostelDisplay: (name: string) => string;
  title?: string;
  selectedDate: string;
  selectedEndDate: string;
  formatDateDDMMYYYY: (date: any) => string;
  students: any[];
  filter: string;
  hostelFilter: string;
  getHostelCategory: (name: string) => string;
  setShowExportPreview?: (val: boolean) => void;
  EXPORT_COLUMNS?: any[];
  selectedExportColumns?: string[];
  tenantFormData?: any;
  formatDateTimeDDMMYYYY?: (date: any) => string;
}

export async function generateAdminExportExcel(options: GenerateAdminExportOptions): Promise<void> {
  const {
    exportOption,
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
    getHostelCategory,
    setShowExportPreview,
    EXPORT_COLUMNS = [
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
    ],
    selectedExportColumns = [
      'sno', 'studentName', 'mobile', 'regId', 'erpId', 'hostel', 'room', 'college', 'branch', 'year', 'semester', 'status', 'time', 'fatherName', 'fatherMobile', 'motherName', 'motherMobile'
    ],
    tenantFormData = {},
    formatDateTimeDDMMYYYY = (date: any) => String(date || ""),
  } = options;

    const XLSXStyle = await import('xlsx-js-style');



    const isAbsenteeReport = exportOption === 'absent';

    const reportPrefix = exportOption === 'absent' ? "absentees" : exportOption === 'all' ? "all_students" : "attendance";

    const hostelNameSuffix = attendanceHostelFilter !== "all" ? `_${attendanceHostelFilter}` : "";



    if (exportType === 'attendance_matrix') {

      // ── MULTI-DAY ATTENDANCE REGISTER MATRIX STYLED EXCEL EXPORT ──

      const sampleRow = exportPreviewData[0] || {};

      const activeHeaders = Object.keys(sampleRow);

      const lastColIdx = Math.max(activeHeaders.length - 1, 0);



      const hostelTitle = isWarden && wardenHostelName

        ? formatHostelDisplay(wardenHostelName).toUpperCase()

        : (attendanceHostelFilter && attendanceHostelFilter !== "all"

            ? formatHostelDisplay(attendanceHostelFilter).toUpperCase()

            : "ALL HOSTELS");



      const userTypeLabel = isWarden && wardenHostelName

        ? `${wardenHostelName.toUpperCase()} WARDEN DASHBOARD`

        : (isWarden ? "WARDEN DASHBOARD" : (title ? title.toUpperCase() : "SUPER ADMIN DASHBOARD"));



      const titleRow = [`HOSTELEAZE - MULTI-DAY ATTENDANCE REGISTER MATRIX (${selectedDate} TO ${selectedEndDate})`].concat(Array(lastColIdx).fill(""));

      const infoRow1 = [`HOSTEL SCOPE: ${hostelTitle}   •   TOTAL STUDENTS: ${exportPreviewData.length}   •   PERIOD: ${selectedDate} TO ${selectedEndDate}`].concat(Array(lastColIdx).fill(""));

      const infoRow2 = [`GENERATED DATE: ${formatDateDDMMYYYY(new Date())}   •   SYSTEM: ${userTypeLabel}`].concat(Array(lastColIdx).fill(""));

      const emptyRow = Array(activeHeaders.length).fill("");



      const dataRows = exportPreviewData.map((row: any) => {

        return activeHeaders.map(h => row[h] !== undefined ? String(row[h]) : "");

      });



      const sheetAOA = [

        titleRow,

        infoRow1,

        infoRow2,

        emptyRow,

        activeHeaders,

        ...dataRows

      ];



      const wbMatrix = XLSXStyle.utils.book_new();

      const wsMatrix = XLSXStyle.utils.aoa_to_sheet(sheetAOA);



      wsMatrix['!merges'] = [

        { s: { r: 0, c: 0 }, e: { r: 0, c: lastColIdx } },

        { s: { r: 1, c: 0 }, e: { r: 1, c: lastColIdx } },

        { s: { r: 2, c: 0 }, e: { r: 2, c: lastColIdx } },

      ];



      const colWidths = activeHeaders.map((header) => {

        if (header === 'S.NO.') return { wch: 7 };

        if (header === 'STUDENT NAME') return { wch: 22 };

        if (header === 'REG. ID' || header === 'ERP ID') return { wch: 14 };

        if (header === 'HOSTEL' || header === 'ROOM' || header === 'MOBILE') return { wch: 12 };

        if (header === 'TOTAL PRESENT' || header === 'TOTAL ABSENT' || header === 'ATTENDANCE %') return { wch: 15 };

        return { wch: 8 };

      });

      wsMatrix['!cols'] = colWidths;



      const fullBlackBorder = {

        top: { style: "thin", color: { rgb: "000000" } },

        bottom: { style: "thin", color: { rgb: "000000" } },

        left: { style: "thin", color: { rgb: "000000" } },

        right: { style: "thin", color: { rgb: "000000" } },

      };



      const range = XLSXStyle.utils.decode_range(wsMatrix['!ref'] || 'A1');



      for (let R = range.s.r; R <= range.e.r; ++R) {

        for (let C = range.s.c; C <= range.e.c; ++C) {

          const cellAddress = XLSXStyle.utils.encode_cell({ r: R, c: C });

          if (!wsMatrix[cellAddress]) continue;



          if (R === 0) {

            wsMatrix[cellAddress].s = {

              font: { bold: true, color: { rgb: "FFFFFF" }, sz: 13, name: "Calibri" },

              fill: { fgColor: { rgb: "0F172A" } },

              alignment: { horizontal: "center", vertical: "center" },

              border: fullBlackBorder

            };

          } else if (R === 1 || R === 2) {

            wsMatrix[cellAddress].s = {

              font: { bold: true, color: { rgb: "0F172A" }, sz: 10.5, name: "Calibri" },

              fill: { fgColor: { rgb: "F1F5F9" } },

              alignment: { horizontal: "center", vertical: "center" },

              border: fullBlackBorder

            };

          } else if (R === 3) {

            wsMatrix[cellAddress].s = { fill: { fgColor: { rgb: "FFFFFF" } } };

          } else if (R === 4) {

            wsMatrix[cellAddress].s = {

              font: { bold: true, color: { rgb: "FFFFFF" }, sz: 11, name: "Calibri" },

              fill: { fgColor: { rgb: "0F172A" } },

              alignment: { horizontal: "center", vertical: "center" },

              border: fullBlackBorder

            };

          } else {

            const cellVal = String(wsMatrix[cellAddress].v || "").trim();

            if (cellVal === 'P') {

              wsMatrix[cellAddress].s = {

                font: { bold: true, color: { rgb: "15803D" }, sz: 10, name: "Calibri" },

                fill: { fgColor: { rgb: "DCFCE7" } },

                alignment: { horizontal: "center", vertical: "center" },

                border: fullBlackBorder

              };

            } else if (cellVal === 'A') {

              wsMatrix[cellAddress].s = {

                font: { bold: true, color: { rgb: "B91C1C" }, sz: 10, name: "Calibri" },

                fill: { fgColor: { rgb: "FEE2E2" } },

                alignment: { horizontal: "center", vertical: "center" },

                border: fullBlackBorder

              };

            } else if (cellVal === 'L') {

              wsMatrix[cellAddress].s = {

                font: { bold: true, color: { rgb: "B45309" }, sz: 10, name: "Calibri" },

                fill: { fgColor: { rgb: "FEF9C3" } },

                alignment: { horizontal: "center", vertical: "center" },

                border: fullBlackBorder

              };

            } else {

              wsMatrix[cellAddress].s = {

                font: { sz: 10, name: "Calibri" },

                alignment: { horizontal: "center", vertical: "center" },

                border: fullBlackBorder

              };

            }

          }

        }

      }



      const fileHostelTag = isWarden && wardenHostelName

        ? wardenHostelName.replace(/\s+/g, '_')

        : attendanceHostelFilter;

      const fileName = `attendance_matrix_${fileHostelTag}_${selectedDate}_to_${selectedEndDate}.xlsx`;

      XLSXStyle.utils.book_append_sheet(wbMatrix, wsMatrix, "Attendance Register");

      XLSXStyle.writeFile(wbMatrix, fileName);

      if (setShowExportPreview) setShowExportPreview(false);

      return;

    }



    if (exportType === 'students' || exportType === 'attendance') {

      // ── Styled, Informative & Column-Filtered Report Export ──

      const isAttendance = exportType === 'attendance';

      const activeCols = EXPORT_COLUMNS.filter(col => selectedExportColumns.includes(col.id));

      const activeHeaders = activeCols.map(col => col.label);



      // Create Informative Header Banner Rows (Fully Merged Across Table Width)

      const activeSelectedHostel = isAttendance ? attendanceHostelFilter : hostelFilter;

      const hostelTitle = isWarden && wardenHostelName

        ? formatHostelDisplay(wardenHostelName).toUpperCase()

        : (activeSelectedHostel && activeSelectedHostel !== "all" 

            ? formatHostelDisplay(activeSelectedHostel).toUpperCase() 

            : "ALL HOSTELS");



      const userTypeLabel = isWarden && wardenHostelName

        ? `${wardenHostelName.toUpperCase()} WARDEN DASHBOARD`

        : (isWarden ? "WARDEN DASHBOARD" : (title ? title.toUpperCase() : "SUPER ADMIN DASHBOARD"));



      const lastColIdx = Math.max(activeHeaders.length - 1, 0);



      const titleBannerText = isAttendance

        ? `HOSTELEAZE - DAILY ATTENDANCE MONITORING REPORT (${selectedDate})`

        : `HOSTELEAZE - OFFICIAL STUDENT DIRECTORY REPORT`;



      const titleRow = [titleBannerText].concat(Array(lastColIdx).fill(""));

      const infoRow1 = [`HOSTEL SCOPE: ${hostelTitle}   •   TOTAL RECORDS: ${exportPreviewData.length} STUDENTS`].concat(Array(lastColIdx).fill(""));

      const infoRow2 = [`REPORT DATE: ${isAttendance ? selectedDate : formatDateDDMMYYYY(new Date())}   •   SYSTEM: ${userTypeLabel}`].concat(Array(lastColIdx).fill(""));

      const emptyRow = Array(activeHeaders.length).fill("");



      const dataRows = exportPreviewData.map((row: any) => {

        return activeCols.map(col => row[col.label] !== undefined ? String(row[col.label]) : "N/A");

      });



      const sheetAOA = [

        titleRow,       // Row 0 -> Excel Row 1 (Title)

        infoRow1,       // Row 1 -> Excel Row 2 (Info 1)

        infoRow2,       // Row 2 -> Excel Row 3 (Info 2)

        emptyRow,       // Row 3 -> Excel Row 4 (Spacing)

        activeHeaders,  // Row 4 -> Excel Row 5 (Headers)

        ...dataRows     // Row 5+ -> Excel Row 6+ (Data)

      ];



      const wb2 = XLSXStyle.utils.book_new();

      const ws2 = XLSXStyle.utils.aoa_to_sheet(sheetAOA);



      // Merge Title Row 1, Info Row 2, and Info Row 3 across all columns

      ws2['!merges'] = [

        { s: { r: 0, c: 0 }, e: { r: 0, c: lastColIdx } },

        { s: { r: 1, c: 0 }, e: { r: 1, c: lastColIdx } },

        { s: { r: 2, c: 0 }, e: { r: 2, c: lastColIdx } },

      ];



      // Auto-fit Column Widths precisely according to data length (compact & robust for S.NO.)

      const colWidths = activeCols.map((col, colIdx) => {

        if (col.id === 'sno') {

          return { wch: 7 }; // Tight compact width for S.NO. (no extra blank space)

        }

        let maxLen = col.label.length;

        dataRows.forEach((row: any) => {

          const val = row[colIdx] ? String(row[colIdx]) : '';

          if (val.length > maxLen) maxLen = val.length;

        });

        return { wch: Math.max(maxLen + 2, 7) }; // Tight +2 padding according to data length

      });

      ws2['!cols'] = colWidths;



      // Define standard black border style for all 4 sides

      const fullBlackBorder = {

        top: { style: "thin", color: { rgb: "000000" } },

        bottom: { style: "thin", color: { rgb: "000000" } },

        left: { style: "thin", color: { rgb: "000000" } },

        right: { style: "thin", color: { rgb: "000000" } },

      };



      const range = XLSXStyle.utils.decode_range(ws2['!ref'] || 'A1');



      for (let R = range.s.r; R <= range.e.r; ++R) {

        for (let C = range.s.c; C <= range.e.c; ++C) {

          const cellAddress = XLSXStyle.utils.encode_cell({ r: R, c: C });

          if (!ws2[cellAddress]) continue;



          if (R === 0) {

            // Row 1: Title Banner (Merged & Centered)

            ws2[cellAddress].s = {

              font: { bold: true, color: { rgb: "FFFFFF" }, sz: 13, name: "Calibri" },

              fill: { fgColor: { rgb: "0F172A" } },

              alignment: { horizontal: "center", vertical: "center" },

              border: fullBlackBorder

            };

          } else if (R === 1 || R === 2) {

            // Row 2 & 3: Info Rows (Fully Merged & Centered Across Table Width)

            ws2[cellAddress].s = {

              font: { bold: true, color: { rgb: "0F172A" }, sz: 10.5, name: "Calibri" },

              fill: { fgColor: { rgb: "F1F5F9" } },

              alignment: { horizontal: "center", vertical: "center" },

              border: fullBlackBorder

            };

          } else if (R === 3) {

            // Row 4: Empty spacing row

            ws2[cellAddress].s = {

              fill: { fgColor: { rgb: "FFFFFF" } }

            };

          } else if (R === 4) {

            // Row 5: Table Header (Dark Navy with White Bold Text and 4-Side Black Borders)

            ws2[cellAddress].s = {

              font: { bold: true, color: { rgb: "FFFFFF" }, sz: 11, name: "Calibri" },

              fill: { fgColor: { rgb: "0F172A" } },

              alignment: { horizontal: "center", vertical: "center" },

              border: fullBlackBorder

            };

          } else {

            // Row 6+: Data Rows (Centered Alignment + 4-Side Black Borders on ALL cells)

            ws2[cellAddress].s = {

              font: { sz: 10, name: "Calibri" },

              alignment: { horizontal: "center", vertical: "center" },

              border: fullBlackBorder

            };

          }

        }

      }



      const sheetName = isAttendance ? "Attendance Report" : "Students Directory";

      const exportHostelTag = isWarden && wardenHostelName

        ? wardenHostelName.replace(/\s+/g, '_')

        : attendanceHostelFilter;

      const fileName = isAttendance 

        ? `daily_attendance_${exportOption}_${exportHostelTag}_${selectedDate}.xlsx` 

        : `students_directory_${new Date().toISOString().slice(0, 10)}.xlsx`;



      XLSXStyle.utils.book_append_sheet(wb2, ws2, sheetName);

      XLSXStyle.writeFile(wb2, fileName);

      if (setShowExportPreview) setShowExportPreview(false);

      return;

    }



    // ── ATTENDANCE / ABSENTEE PROFESSIONAL REPORT ──

    const institutionName = tenantFormData?.name || "HOSTELEAZE";

    const hostelLabel = attendanceHostelFilter !== "all" ? attendanceHostelFilter : "All Hostels";

    const reportDate = formatDateDDMMYYYY(selectedDate);

    const generatedAt = formatDateTimeDDMMYYYY(new Date());

    

    // Calculate total students of the selected hostel category

    let totalStudents = students.length;

    if (attendanceHostelFilter !== 'all') {

      totalStudents = students.filter(s => {

        const rawName = s.hostelName || (s as any).hostel_name || "";

        const hName = (getHostelCategory(rawName) || rawName).trim().toLowerCase();

        return hName === attendanceHostelFilter.trim().toLowerCase();

      }).length;

    }



    // Present / Absent count calculations

    let presentCount = 0;

    let absentCount = 0;

    if (exportOption === 'absent') {

      absentCount = exportPreviewData.length;

      presentCount = Math.max(0, totalStudents - absentCount);

    } else if (exportOption === 'present') {

      presentCount = exportPreviewData.length;

      absentCount = Math.max(0, totalStudents - presentCount);

    } else { // exportOption === 'all'

      presentCount = exportPreviewData.filter(r => r.Status === "Present").length;

      absentCount = exportPreviewData.filter(r => r.Status === "Absent").length;

    }



    const reportTitle = exportOption === 'absent' ? "ABSENTEE REPORT" : exportOption === 'all' ? "ALL STUDENTS ATTENDANCE REPORT" : "ATTENDANCE REPORT";



    // ── Column definitions ──

    const columns = exportOption === 'absent'

      ? ["S.No", "Student ID", "Name", "Mobile", "Hostel", "Status"]

      : exportOption === 'all'

      ? ["S.No", "Student ID", "Name", "Room", "Mobile", "Hostel", "Status", "Entry Time", "GPS Accuracy"]

      : ["S.No", "Student ID", "Name", "Room", "Mobile", "Hostel", "Entry Time", "GPS Accuracy"];



    // ── Data rows (with S.No) ──

    const dataRows = exportPreviewData.map((row: any, idx: number) => {

      if (exportOption === 'absent') {

        return [idx + 1, row["Student ID"] || "N/A", row["Name"] || "N/A", row["Mobile"] || "N/A", row["Hostel"] || "N/A", "ABSENT"];

      } else if (exportOption === 'all') {

        return [idx + 1, row["Student ID"] || "N/A", row["Name"] || "N/A", row["Room"] || "N/A", row["Mobile"] || "N/A", row["Hostel"] || "N/A", row["Status"].toUpperCase(), row["Time"] || "N/A", row["Accuracy"] || "N/A"];

      }

      return [idx + 1, row["Student ID"] || "N/A", row["Name"] || "N/A", row["Room"] || "N/A", row["Mobile"] || "N/A", row["Hostel"] || "N/A", row["Time"] || "N/A", row["Accuracy"] || "N/A"];

    });



    // ── Build AOA (Array of Arrays) ──

    const aoa: any[][] = [

      // Row 1: Institution name (merged across all columns)

      [institutionName],

      // Row 2: Report title

      [reportTitle],

      // Row 3: blank separator

      [],

      // Row 4: Report metadata

      ["Report Date:", reportDate, "", "Hostel:", hostelLabel],

      // Row 5: Summary stats

      ["Total Students:", totalStudents, "", "Present:", presentCount, "", "Absent:", absentCount],

      // Row 6: Generated at

      ["Generated At:", generatedAt],

      // Row 7: blank separator

      [],

      // Row 8: Column headers

      columns,

      // Rows 9+: Data

      ...dataRows,

      // Footer: blank then signature line

      [],

      ["", "", "", "", "", "", "Authorised Signature: ___________________"],

    ];



    const ws = XLSXStyle.utils.aoa_to_sheet(aoa);

    const colCount = columns.length;



    // ── Merge cells ──

    ws["!merges"] = [

      // Institution name: A1 across all columns

      { s: { r: 0, c: 0 }, e: { r: 0, c: colCount - 1 } },

      // Report title: A2 across all columns

      { s: { r: 1, c: 0 }, e: { r: 1, c: colCount - 1 } },

    ];



    // ── Column widths ──

    let colWidths = [

      { wch: 6 },   // S.No

      { wch: 14 },  // Student ID

      { wch: 24 },  // Name

      { wch: 8 },   // Room / Mobile (abs)

      { wch: 14 },  // Mobile / Hostel (abs)

      { wch: 18 },  // Hostel / Status (abs)

      { wch: 14 },  // Entry Time

      { wch: 14 },  // GPS Accuracy

    ];



    if (exportOption === 'all') {

      colWidths = [

        { wch: 6 },   // S.No

        { wch: 14 },  // Student ID

        { wch: 24 },  // Name

        { wch: 8 },   // Room

        { wch: 14 },  // Mobile

        { wch: 18 },  // Hostel

        { wch: 10 },  // Status

        { wch: 14 },  // Entry Time

        { wch: 14 },  // GPS Accuracy

      ];

    }

    ws["!cols"] = colWidths;



    // ── Row heights ──

    ws["!rows"] = [

      { hpt: 32 }, // Row 1: institution (tall)

      { hpt: 22 }, // Row 2: report title

    ];



    // ── Cell styles ──

    const HEADER_ROW = 7; // 0-indexed → row 8 in 1-indexed (columns row)

    const DATA_START  = 8; // 0-indexed → row 9



    for (let R = 0; R < aoa.length; R++) {

      for (let C = 0; C < colCount; C++) {

        const addr = XLSXStyle.utils.encode_cell({ r: R, c: C });

        if (!ws[addr]) ws[addr] = { t: "z", v: "" };



        const cell = ws[addr];



        // ── Institution name ──

        if (R === 0) {

          cell.s = {

            font: { bold: true, sz: 16, color: { rgb: "1A3C6E" } },

            alignment: { horizontal: "center", vertical: "center", wrapText: true },

            fill: { fgColor: { rgb: "D6E4F7" } },

          };

          continue;

        }



        // ── Report title ──

        if (R === 1) {

          cell.s = {

            font: { bold: true, sz: 13, color: { rgb: "FFFFFF" } },

            alignment: { horizontal: "center", vertical: "center" },

            fill: { fgColor: { rgb: isAbsenteeReport ? "C0392B" : "1A6E3C" } },

          };

          continue;

        }



        // ── Metadata rows (4-6) ──

        if (R >= 3 && R <= 5) {

          cell.s = {

            font: { bold: C % 2 === 0, sz: 10, color: { rgb: C % 2 === 0 ? "555555" : "222222" } },

            alignment: { horizontal: C % 2 === 0 ? "right" : "left" },

          };

          continue;

        }



        // ── Column header row ──

        if (R === HEADER_ROW) {

          cell.s = {

            font: { bold: true, sz: 11, color: { rgb: "FFFFFF" } },

            fill: { fgColor: { rgb: isAbsenteeReport ? "922B21" : "1D6A2E" } },

            alignment: { horizontal: "center", vertical: "center", wrapText: true },

            border: {

              top:    { style: "thin", color: { rgb: "AAAAAA" } },

              bottom: { style: "thin", color: { rgb: "AAAAAA" } },

              left:   { style: "thin", color: { rgb: "AAAAAA" } },

              right:  { style: "thin", color: { rgb: "AAAAAA" } },

            },

          };

          continue;

        }



        // ── Data rows: zebra striping ──

        if (R >= DATA_START && R < aoa.length - 2) {

          const isEvenRow = (R - DATA_START) % 2 === 0;

          const isLastCol = C === colCount - 1;

          const cellValue = cell.v?.toString() || "";



          // Colour "ABSENT" red

          const isAbsent = cellValue === "ABSENT";



          cell.s = {

            font: {

              sz: 10,

              color: { rgb: isAbsent ? "C0392B" : "222222" },

              bold: isAbsent,

            },

            fill: { fgColor: { rgb: isEvenRow ? "F2F9F4" : "FFFFFF" } },

            alignment: {

              horizontal: C === 0 ? "center" : isLastCol ? "center" : "left",

              vertical: "center",

            },

            border: {

              top:    { style: "hair", color: { rgb: "DDDDDD" } },

              bottom: { style: "hair", color: { rgb: "DDDDDD" } },

              left:   { style: "thin", color: { rgb: "BBBBBB" } },

              right:  { style: "thin", color: { rgb: "BBBBBB" } },

            },

          };

          continue;

        }

      }

    }



    // ── Sheet range ──

    ws["!ref"] = XLSXStyle.utils.encode_range({ s: { r: 0, c: 0 }, e: { r: aoa.length - 1, c: colCount - 1 } });



    const sheetName = `${reportPrefix}${hostelNameSuffix}`.slice(0, 31);

    const wb = XLSXStyle.utils.book_new();

    XLSXStyle.utils.book_append_sheet(wb, ws, sheetName);

    XLSXStyle.writeFile(wb, `${reportPrefix}_report_${reportDate}${hostelNameSuffix}.xlsx`);




}
