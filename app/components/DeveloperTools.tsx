"use client";

import React, { useState, useEffect, useMemo, useRef } from "react";
import { showToast, showConfirm } from "@/lib/toast";

const DeveloperTools = ({
  hostels,
  developerPassword,
  students = [],
  refreshStudents,
  isWarden = false,
  authorizedHostels = [],
}: {
  hostels: any[];
  developerPassword: string;
  students?: any[];
  refreshStudents?: (force?: boolean) => Promise<any>;
  isWarden?: boolean;
  authorizedHostels?: string[];
}) => {

  const [password, setPassword] = useState("");

  const [isUnlocked, setIsUnlocked] = useState(false);

  const [selectedHostel, setSelectedHostel] = useState("");

  const [isResetting, setIsResetting] = useState(false);



  const [isClearingLogs, setIsClearingLogs] = useState(false);

  const [isClearingAttendance, setIsClearingAttendance] = useState(false);

  const [isClearingPermissions, setIsClearingPermissions] = useState(false);



  const [gatepassBeforeDate, setGatepassBeforeDate] = useState("");

  const [attendanceBeforeDate, setAttendanceBeforeDate] = useState("");

  const [permissionsBeforeDate, setPermissionsBeforeDate] = useState("");



  const [gatepassHostel, setGatepassHostel] = useState("");

  const [attendanceHostel, setAttendanceHostel] = useState("");

  const [permissionsHostel, setPermissionsHostel] = useState("");



  const [selectedSemester, setSelectedSemester] = useState("");

  const [selectedStudentIds, setSelectedStudentIds] = useState<string[]>([]);

  const [isDeletingStudents, setIsDeletingStudents] = useState(false);

  const [loadingData, setLoadingData] = useState(false);

  // OTP-Protected Bulk Delete state

  const [showBulkDeleteOtpModal, setShowBulkDeleteOtpModal] = useState(false);

  const [bulkDeleteOtp, setBulkDeleteOtp] = useState("");

  const [bulkDeleteOtpInput, setBulkDeleteOtpInput] = useState("");

  const [bulkDeleteOtpError, setBulkDeleteOtpError] = useState("");



  // 🎓 ACADEMIC SEMESTER & YEAR PROMOTION STATES

  const [promotionHostel, setPromotionHostel] = useState("");

  const [promotionMode, setPromotionMode] = useState<"fullRollover" | "custom">("fullRollover");

  const [fromSem, setFromSem] = useState("");

  const [toSem, setToSem] = useState("");

  const [toYear, setToYear] = useState("");

  const [selectedPromoteStudentIds, setSelectedPromoteStudentIds] = useState<string[]>([]);

  const [isPromoting, setIsPromoting] = useState(false);

  const [showPromoteConfirmModal, setShowPromoteConfirmModal] = useState(false);

  const [pendingPromotionPlan, setPendingPromotionPlan] = useState<{

    mode: "fullSessionRollover" | "custom";

    sessionType?: "odd" | "even";

    title: string;

    description: string;

    affectedCount: number;

    details: string[];

    fromSemester?: string;

    toSemester?: string;

    toYear?: string;

    studentIds?: string[];

  } | null>(null);



  // Live distribution calculated from students

  const semesterDistribution = useMemo(() => {

    const dist: Record<string, number> = {

      "1ST SEM": 0,

      "2ND SEM": 0,

      "3RD SEM": 0,

      "4TH SEM": 0,

      "5TH SEM": 0,

      "6TH SEM": 0,

      "7TH SEM": 0,

      "8TH SEM": 0,

    };

    if (!students || students.length === 0) return dist;

    const targetStudents = promotionHostel && promotionHostel !== "ALL"

      ? students.filter((s: any) => s.hostelName?.toUpperCase() === promotionHostel.toUpperCase())

      : students;



    targetStudents.forEach((s: any) => {

      const sem = (s.semester || "").toUpperCase().trim();

      if (sem.includes("1")) dist["1ST SEM"]++;

      else if (sem.includes("2")) dist["2ND SEM"]++;

      else if (sem.includes("3")) dist["3RD SEM"]++;

      else if (sem.includes("4")) dist["4TH SEM"]++;

      else if (sem.includes("5")) dist["5TH SEM"]++;

      else if (sem.includes("6")) dist["6TH SEM"]++;

      else if (sem.includes("7")) dist["7TH SEM"]++;

      else if (sem.includes("8")) dist["8TH SEM"]++;

    });

    return dist;

  }, [students, promotionHostel]);



  const oddRolloverStudentsCount = useMemo(() => {

    return (semesterDistribution["2ND SEM"] || 0) +

      (semesterDistribution["4TH SEM"] || 0) +

      (semesterDistribution["6TH SEM"] || 0) +

      (semesterDistribution["8TH SEM"] || 0);

  }, [semesterDistribution]);



  const evenRolloverStudentsCount = useMemo(() => {

    return (semesterDistribution["1ST SEM"] || 0) +

      (semesterDistribution["3RD SEM"] || 0) +

      (semesterDistribution["5TH SEM"] || 0) +

      (semesterDistribution["7TH SEM"] || 0);

  }, [semesterDistribution]);



  // Students matching custom promotion fromSem and hostel

  const matchingPromotionStudents = useMemo(() => {

    if (!fromSem || !students) return [];

    let list = students.filter((s: any) => {

      const sSem = (s.semester || "").toUpperCase().trim();

      const targetSem = fromSem.toUpperCase().trim();

      return sSem === targetSem || (targetSem.includes("1") && sSem.includes("1")) ||

        (targetSem.includes("2") && sSem.includes("2")) ||

        (targetSem.includes("3") && sSem.includes("3")) ||

        (targetSem.includes("4") && sSem.includes("4")) ||

        (targetSem.includes("5") && sSem.includes("5")) ||

        (targetSem.includes("6") && sSem.includes("6")) ||

        (targetSem.includes("7") && sSem.includes("7")) ||

        (targetSem.includes("8") && sSem.includes("8"));

    });

    if (promotionHostel && promotionHostel !== "ALL") {

      list = list.filter((s: any) => s.hostelName?.toUpperCase() === promotionHostel.toUpperCase());

    }

    return list;

  }, [fromSem, promotionHostel, students]);



  // Auto compute Year from Target Semester

  const handleTargetSemChange = (sem: string) => {

    setToSem(sem);

    const upper = sem.toUpperCase();

    if (upper.includes("1") || upper.includes("2")) {

      setToYear("1ST YEAR");

    } else if (upper.includes("3") || upper.includes("4")) {

      setToYear("2ND YEAR");

    } else if (upper.includes("5") || upper.includes("6")) {

      setToYear("3RD YEAR");

    } else if (upper.includes("7") || upper.includes("8")) {

      setToYear("4TH YEAR");

    }

  };



  const handleSelectAllPromotion = (checked: boolean) => {

    if (checked) {

      setSelectedPromoteStudentIds(matchingPromotionStudents.map((s: any) => s.id || s._id));

    } else {

      setSelectedPromoteStudentIds([]);

    }

  };



  const handleSelectPromotionStudent = (studentId: string, checked: boolean) => {

    if (checked) {

      setSelectedPromoteStudentIds(prev => [...prev, studentId]);

    } else {

      setSelectedPromoteStudentIds(prev => prev.filter(id => id !== studentId));

    }

  };



  const handleTriggerOddRollover = () => {

    if (oddRolloverStudentsCount === 0) {

      alert("No students currently in even semesters (2nd, 4th, 6th, 8th) to promote.");

      return;

    }

    const hostelLabel = promotionHostel && promotionHostel !== "ALL" ? ` in ${promotionHostel}` : " across ALL hostels";

    setPendingPromotionPlan({

      mode: "fullSessionRollover",

      sessionType: "odd",

      title: "Promote to Odd Semester Session (New Academic Year)",

      description: `Advance all even-semester students${hostelLabel} to their next Academic Year & Odd Semester.`,

      affectedCount: oddRolloverStudentsCount,

      details: [

        `• ${semesterDistribution["2ND SEM"] || 0} students in 2nd Sem ➔ Promoted to 3rd Sem (2nd Year)`,

        `• ${semesterDistribution["4TH SEM"] || 0} students in 4th Sem ➔ Promoted to 5th Sem (3rd Year)`,

        `• ${semesterDistribution["6TH SEM"] || 0} students in 6th Sem ➔ Promoted to 7th Sem (4th Year)`,

        `• ${semesterDistribution["8TH SEM"] || 0} students in 8th Sem ➔ Normalized to current session`,

      ],

    });

    setShowPromoteConfirmModal(true);

  };



  const handleTriggerEvenRollover = () => {

    if (evenRolloverStudentsCount === 0) {

      alert("No students currently in odd semesters (1st, 3rd, 5th, 7th) to promote.");

      return;

    }

    const hostelLabel = promotionHostel && promotionHostel !== "ALL" ? ` in ${promotionHostel}` : " across ALL hostels";

    setPendingPromotionPlan({

      mode: "fullSessionRollover",

      sessionType: "even",

      title: "Promote to Even Semester Session (Mid-Year Progression)",

      description: `Advance all odd-semester students${hostelLabel} to the next Even Semester.`,

      affectedCount: evenRolloverStudentsCount,

      details: [

        `• ${semesterDistribution["1ST SEM"] || 0} students in 1st Sem ➔ Promoted to 2nd Sem (1st Year)`,

        `• ${semesterDistribution["3RD SEM"] || 0} students in 3rd Sem ➔ Promoted to 4th Sem (2nd Year)`,

        `• ${semesterDistribution["5TH SEM"] || 0} students in 5th Sem ➔ Promoted to 6th Sem (3rd Year)`,

        `• ${semesterDistribution["7TH SEM"] || 0} students in 7th Sem ➔ Promoted to 8th Sem (4th Year)`,

      ],

    });

    setShowPromoteConfirmModal(true);

  };



  const handleTriggerCustomPromotion = () => {

    if (!fromSem) {

      alert("Please select the Source Semester (From).");

      return;

    }

    if (!toSem) {

      alert("Please select the Target Semester (To).");

      return;

    }

    if (!toYear) {

      alert("Please select or confirm the Target Year.");

      return;

    }

    const targetIds = selectedPromoteStudentIds.length > 0 ? selectedPromoteStudentIds : matchingPromotionStudents.map((s: any) => s.id || s._id);

    if (targetIds.length === 0) {

      alert("No students found to promote for the selected criteria.");

      return;

    }

    const hostelLabel = promotionHostel && promotionHostel !== "ALL" ? ` in ${promotionHostel}` : " across all hostels";

    setPendingPromotionPlan({

      mode: "custom",

      fromSemester: fromSem,

      toSemester: toSem,

      toYear: toYear,

      studentIds: targetIds,

      title: `Custom Promotion: ${fromSem} ➔ ${toSem} (${toYear})`,

      description: `Promote ${targetIds.length} students${hostelLabel} to ${toSem} (${toYear}).`,

      affectedCount: targetIds.length,

      details: [

        `• Source Semester: ${fromSem}`,

        `• Target Semester: ${toSem}`,

        `• Target Year: ${toYear}`,

        `• Total Students Affected: ${targetIds.length}`,

      ],

    });

    setShowPromoteConfirmModal(true);

  };



  const handleExecutePromotion = async () => {

    if (!pendingPromotionPlan) return;

    setIsPromoting(true);

    try {

      const res = await fetch("/api/admin/bulk-promote", {

        method: "POST",

        headers: { "Content-Type": "application/json" },

        body: JSON.stringify({

          mode: pendingPromotionPlan.mode,

          sessionType: pendingPromotionPlan.sessionType,

          fromSemester: pendingPromotionPlan.fromSemester,

          toSemester: pendingPromotionPlan.toSemester,

          toYear: pendingPromotionPlan.toYear,

          studentIds: pendingPromotionPlan.studentIds || [],

          hostelName: promotionHostel,

          adminEmail: "super-admin",

        }),

      });

      const data = await res.json();

      if (data.success) {

        showToast(data.message || `Promoted ${data.updatedCount} student(s) successfully!`, "success");

        setShowPromoteConfirmModal(false);

        setPendingPromotionPlan(null);

        setSelectedPromoteStudentIds([]);

        if (refreshStudents) {

          await refreshStudents(true);

        }

      } else {

        alert("Error: " + (data.error || "Promotion failed"));

      }

    } catch (e: any) {

      alert("Error executing promotion: " + e.message);

    } finally {

      setIsPromoting(false);

    }

  };



  useEffect(() => {

    if (isUnlocked && students.length === 0 && refreshStudents) {

      setLoadingData(true);

      refreshStudents(true).finally(() => setLoadingData(false));

    }

  }, [isUnlocked, students.length, refreshStudents]);



  const matchingStudents = useMemo(() => {

    if (!selectedSemester || !students) return [];

    return students.filter((s: any) => s.semester?.toUpperCase() === selectedSemester.toUpperCase());

  }, [selectedSemester, students]);



  const handleSelectAll = (checked: boolean) => {

    if (checked) {

      setSelectedStudentIds(matchingStudents.map((s: any) => s.id || s._id));

    } else {

      setSelectedStudentIds([]);

    }

  };



  const handleSelectStudent = (studentId: string, checked: boolean) => {

    if (checked) {

      setSelectedStudentIds(prev => [...prev, studentId]);

    } else {

      setSelectedStudentIds(prev => prev.filter(id => id !== studentId));

    }

  };



  const handleBulkDeleteStudents = async () => {

    if (selectedStudentIds.length === 0) {

      alert("Please select at least one student to delete.");

      return;

    }

    // Generate a fresh 6-digit OTP and show the modal

    const generatedOtp = String(Math.floor(100000 + Math.random() * 900000));

    setBulkDeleteOtp(generatedOtp);

    setBulkDeleteOtpInput("");

    setBulkDeleteOtpError("");

    setShowBulkDeleteOtpModal(true);

  };



  const handleBulkDeleteConfirm = async () => {

    if (bulkDeleteOtpInput !== bulkDeleteOtp) {

      setBulkDeleteOtpError("Incorrect OTP. Please type the exact 6-digit code shown above.");

      return;

    }

    setShowBulkDeleteOtpModal(false);

    setIsDeletingStudents(true);

    try {

      const res = await fetch("/api/admin/students/bulk-delete", {

        method: "POST",

        headers: { 

          "Content-Type": "application/json",

          "x-user-type": typeof window !== 'undefined' ? (localStorage.getItem("userType") || (isWarden ? "warden" : "admin")) : "admin",

          "x-warden-hostel": typeof window !== 'undefined' ? (localStorage.getItem("wardenHostelName") || (authorizedHostels || []).join(",")) : "",

        },

        body: JSON.stringify({ studentIds: selectedStudentIds })

      });

      const data = await res.json();

      if (data.success) {

        showToast(`${data.deletedCount} student(s) have been removed from database`, "success");

        setSelectedStudentIds([]);

        setSelectedSemester("");

        if (refreshStudents) {

          await refreshStudents(true);

        }

      } else {

        alert("Error: " + data.error);

      }

    } catch (e: any) {

      alert("Error deleting students: " + e.message);

    } finally {

      setIsDeletingStudents(false);

    }

  };





  const handleUnlock = () => {

    const entered = (password || "").trim();

    const valid = [developerPassword].filter(p => p && p !== "••••••••");



    if (valid.some(v => v === entered)) {

      setIsUnlocked(true);

    } else {

      showToast("Invalid Super Admin password", "error");

    }

  };



  const handleReset = async () => {

    if (!selectedHostel) return alert("Please select a hostel");

    if (!await showConfirm(`⚠️ WARNING: This will reset device IDs and biometrics for ALL students in ${selectedHostel}.\n\nAre you sure you want to proceed?`)) return;



    setIsResetting(true);

    try {

      const res = await fetch("/api/developer/reset-devices-hostel", {

        method: "POST",

        headers: { "Content-Type": "application/json" },

        body: JSON.stringify({ hostelName: selectedHostel, password })

      });

      const data = await res.json();

      if (data.success) {

        alert(data.message);

      } else {

        alert("Error: " + data.error);

      }

    } catch (e: any) {

      alert("Error resetting: " + e.message);

    } finally {

      setIsResetting(false);

    }

  };



  const handleClearGatepassLogs = async () => {

    const dateSuffix = gatepassBeforeDate ? ` before or on ${gatepassBeforeDate}` : "";

    const hostelSuffix = gatepassHostel ? ` in ${gatepassHostel}` : "";

    const suffix = `${dateSuffix}${hostelSuffix}`;

    if (!await showConfirm(`🚨 DANGER: This will permanently delete ALL Gatepass history and tokens${suffix} for EVERY student. This is irreversible.\n\nAre you absolutely sure?`)) return;



    setIsClearingLogs(true);

    try {

      const res = await fetch(`/api/admin/clear-logs?type=gatepass&beforeDate=${gatepassBeforeDate}&hostelName=${gatepassHostel}`, { method: "POST" });

      const data = await res.json();

      if (data.success) {

        alert(data.message);

      } else {

        alert("Error: " + data.error);

      }

    } catch (e: any) {

      alert("Error clearing logs: " + e.message);

    } finally {

      setIsClearingLogs(false);

    }

  };



  const handleClearAttendanceLogs = async () => {

    const dateSuffix = attendanceBeforeDate ? ` before or on ${attendanceBeforeDate}` : "";

    const hostelSuffix = attendanceHostel ? ` in ${attendanceHostel}` : "";

    const suffix = `${dateSuffix}${hostelSuffix}`;

    if (!await showConfirm(`🚨 DANGER: This will permanently delete ALL Night Attendance logs${suffix} for EVERY student. This is irreversible.\n\nAre you absolutely sure?`)) return;



    setIsClearingAttendance(true);

    try {

      const res = await fetch(`/api/admin/clear-logs?type=attendance&beforeDate=${attendanceBeforeDate}&hostelName=${attendanceHostel}`, { method: "POST" });

      const data = await res.json();

      if (data.success) {

        alert(data.message);

      } else {

        alert("Error: " + data.error);

      }

    } catch (e: any) {

      alert("Error clearing attendance: " + e.message);

    } finally {

      setIsClearingAttendance(false);

    }

  };



  const handleClearPermissions = async () => {

    const dateSuffix = permissionsBeforeDate ? ` before or on ${permissionsBeforeDate}` : "";

    const hostelSuffix = permissionsHostel ? ` in ${permissionsHostel}` : "";

    const suffix = `${dateSuffix}${hostelSuffix}`;

    if (!await showConfirm(`🚨 DANGER: This will permanently delete ALL Leave Permissions and requests${suffix} for EVERY student. This is irreversible.\n\nAre you absolutely sure?`)) return;



    setIsClearingPermissions(true);

    try {

      const res = await fetch(`/api/admin/clear-logs?type=permissions&beforeDate=${permissionsBeforeDate}&hostelName=${permissionsHostel}`, { method: "POST" });

      const data = await res.json();

      if (data.success) {

        alert(data.message);

      } else {

        alert("Error: " + data.error);

      }

    } catch (e: any) {

      alert("Error clearing permissions: " + e.message);

    } finally {

      setIsClearingPermissions(false);

    }

  };



  if (!isUnlocked) {

    return (

      <div className="bg-red-50 p-4 sm:p-6 rounded-xl sm:rounded-2xl border border-red-100 flex flex-col items-center justify-center gap-3 sm:gap-4">

        <div className="text-2xl sm:text-3xl text-red-500">🔒</div>

        <div className="text-center">

          <h4 className="font-black text-red-900 uppercase tracking-tighter text-base sm:text-lg">Super Admin Tools Locked</h4>

          <p className="text-[10px] sm:text-xs text-red-700 font-bold uppercase tracking-widest mt-1">Enter password to access powerful system overrides</p>

        </div>

        <div className="flex flex-col sm:flex-row gap-2 w-full max-w-xs">

          <input

            type="password"

            value={password}

            onChange={(e) => setPassword(e.target.value)}

            onKeyDown={(e) => {

              if (e.key === 'Enter') handleUnlock();

            }}

            className="flex-1 p-2.5 sm:p-3 rounded-lg sm:rounded-xl border border-red-200 text-xs sm:text-sm font-bold focus:ring-2 ring-red-500/20 outline-none"

            placeholder="Super Admin Password"

          />

          <button

            onClick={handleUnlock}

            className="px-5 py-2.5 sm:py-3 bg-red-600 text-white rounded-lg sm:rounded-xl font-bold hover:bg-red-700 transition-all shadow-md shadow-red-100 text-xs sm:text-sm"

          >

            Unlock

          </button>

        </div>

      </div>

    );

  }



  return (

    <div className="p-0 sm:p-5 md:p-6 sm:bg-indigo-50/60 sm:rounded-2xl sm:border sm:border-indigo-100 space-y-3.5 sm:space-y-5">

      <div className="flex items-center justify-between px-1 sm:px-0">

        <div>

          <h4 className="font-black text-indigo-900 uppercase tracking-tighter text-sm sm:text-base">⚡ Super Admin Command Center</h4>

          <p className="text-[10px] sm:text-xs text-indigo-700 font-bold uppercase tracking-widest mt-0.5">Direct Database Overrides</p>

        </div>

        <button onClick={() => setIsUnlocked(false)} className="text-[10px] font-black uppercase text-indigo-500 hover:text-indigo-700 bg-indigo-50 sm:bg-transparent px-2.5 py-1 rounded-md border border-indigo-100 sm:border-0">Lock</button>

      </div>



      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 sm:gap-4">

        <div className="bg-white p-3.5 sm:p-5 rounded-xl border border-indigo-200 shadow-xs space-y-3 flex flex-col justify-between">

          <div className="space-y-3">

            <div className="space-y-1">

              <label className="text-[9px] sm:text-[10px] font-black text-gray-400 uppercase tracking-widest">Step 1: Select Hostel to Wipe</label>

              <select

                value={selectedHostel}

                onChange={(e) => setSelectedHostel(e.target.value)}

                className="w-full p-2.5 sm:p-3 rounded-lg sm:rounded-xl border border-gray-200 text-xs sm:text-sm font-bold focus:border-indigo-500 outline-none"

              >

                <option value="">Choose a hostel...</option>

                {hostels.map(h => <option key={h._id} value={h.name.toUpperCase()}>{h.name.toUpperCase()}</option>)}

              </select>

            </div>



            <div className="space-y-1">

              <label className="text-[9px] sm:text-[10px] font-black text-gray-400 uppercase tracking-widest">Step 2: Trigger Bulk Reset (Supabase Only)</label>

              <button

                onClick={handleReset}

                disabled={isResetting || !selectedHostel}

                className="w-full py-2.5 sm:py-3.5 bg-red-600 text-white rounded-lg sm:rounded-xl font-black uppercase tracking-wider hover:bg-red-700 transition-all shadow-md shadow-red-200 disabled:opacity-50 text-[11px] sm:text-xs"

              >

                {isResetting ? "⏳ WIPING DATA..." : "🚨 RESET ALL STUDENT DEVICES"}

              </button>

            </div>

          </div>



          <div className="p-2.5 sm:p-3.5 bg-red-50 rounded-lg sm:rounded-xl border border-red-100 mt-2">

            <p className="text-[9px] sm:text-[10px] text-red-600 font-bold leading-relaxed">

              CRITICAL IMPACT: This will instantly clear Device IDs, Face Embeddings, and Biometric Keys for EVERY student in the selected hostel.

            </p>

          </div>

        </div>



        <div className="bg-white p-3.5 sm:p-5 rounded-xl border border-amber-200 shadow-xs space-y-3 flex flex-col justify-between">

          <div className="space-y-3">

            <div className="space-y-0.5">

              <label className="text-[9px] sm:text-[10px] font-black text-amber-600 uppercase tracking-widest">Gatepass Archive Cleanup</label>

              <p className="text-[10px] sm:text-[11px] text-gray-500 font-medium">Wipe movement history and active QR tokens across the entire campus.</p>

            </div>



            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">

              <div className="space-y-1">

                <label className="text-[9px] sm:text-[10px] font-black text-gray-400 uppercase tracking-widest">Delete Records Before Date (Optional)</label>

                <input

                  type="date"

                  value={gatepassBeforeDate}

                  onChange={(e) => setGatepassBeforeDate(e.target.value)}

                  className="w-full p-2.5 sm:p-3 rounded-lg sm:rounded-xl border border-gray-200 text-xs sm:text-sm font-bold focus:border-amber-500 outline-none"

                />

              </div>



              <div className="space-y-1">

                <label className="text-[9px] sm:text-[10px] font-black text-gray-400 uppercase tracking-widest">Select Hostel (Optional)</label>

                <select

                  value={gatepassHostel}

                  onChange={(e) => setGatepassHostel(e.target.value)}

                  className="w-full p-2.5 sm:p-3 rounded-lg sm:rounded-xl border border-gray-200 text-xs sm:text-sm font-bold focus:border-amber-500 outline-none"

                >

                  <option value="">Choose a hostel...</option>

                  {hostels.map(h => <option key={h._id} value={h.name.toUpperCase()}>{h.name.toUpperCase()}</option>)}

                </select>

              </div>

            </div>



            <button

              onClick={handleClearGatepassLogs}

              disabled={isClearingLogs}

              className="w-full py-2.5 sm:py-3.5 bg-amber-600 text-white rounded-lg sm:rounded-xl font-black uppercase tracking-wider hover:bg-amber-700 transition-all shadow-md shadow-amber-200 disabled:opacity-50 text-[11px] sm:text-xs"

            >

              {isClearingLogs ? "⏳ DELETING ARCHIVES..." : (gatepassBeforeDate || gatepassHostel ? "🗑️ CLEAR FILTERED GATEPASS LOGS" : "🗑️ CLEAR ALL GATEPASS LOGS")}

            </button>

          </div>



          <div className="p-2.5 sm:p-3.5 bg-amber-50 rounded-lg sm:rounded-xl border border-amber-100 mt-2">

            <p className="text-[9px] sm:text-[10px] text-amber-700 font-semibold leading-relaxed italic">

              Use this to remove test movement data (optional date/hostel filters).

            </p>

          </div>

        </div>



        <div className="bg-white p-3.5 sm:p-5 rounded-xl border border-indigo-200 shadow-xs space-y-3 flex flex-col justify-between">

          <div className="space-y-3">

            <div className="space-y-0.5">

              <label className="text-[9px] sm:text-[10px] font-black text-indigo-600 uppercase tracking-widest">Night Attendance Cleanup</label>

              <p className="text-[10px] sm:text-[11px] text-gray-500 font-medium">Wipe student daily check-in and night attendance logs across the campus.</p>

            </div>



            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">

              <div className="space-y-1">

                <label className="text-[9px] sm:text-[10px] font-black text-gray-400 uppercase tracking-widest">Delete Records Before Date (Optional)</label>

                <input

                  type="date"

                  value={attendanceBeforeDate}

                  onChange={(e) => setAttendanceBeforeDate(e.target.value)}

                  className="w-full p-2.5 sm:p-3 rounded-lg sm:rounded-xl border border-gray-200 text-xs sm:text-sm font-bold focus:border-indigo-500 outline-none"

                />

              </div>



              <div className="space-y-1">

                <label className="text-[9px] sm:text-[10px] font-black text-gray-400 uppercase tracking-widest">Select Hostel (Optional)</label>

                <select

                  value={attendanceHostel}

                  onChange={(e) => setAttendanceHostel(e.target.value)}

                  className="w-full p-2.5 sm:p-3 rounded-lg sm:rounded-xl border border-gray-200 text-xs sm:text-sm font-bold focus:border-indigo-500 outline-none"

                >

                  <option value="">Choose a hostel...</option>

                  {hostels.map(h => <option key={h._id} value={h.name.toUpperCase()}>{h.name.toUpperCase()}</option>)}

                </select>

              </div>

            </div>



            <button

              onClick={handleClearAttendanceLogs}

              disabled={isClearingAttendance}

              className="w-full py-2.5 sm:py-3.5 bg-indigo-600 text-white rounded-lg sm:rounded-xl font-black uppercase tracking-wider hover:bg-indigo-700 transition-all shadow-md shadow-indigo-200 disabled:opacity-50 text-[11px] sm:text-xs"

            >

              {isClearingAttendance ? "⏳ DELETING ARCHIVES..." : (attendanceBeforeDate || attendanceHostel ? "🗑️ CLEAR FILTERED ATTENDANCE" : "🗑️ CLEAR ALL NIGHT ATTENDANCE")}

            </button>

          </div>



          <div className="p-2.5 sm:p-3.5 bg-indigo-50 rounded-lg sm:rounded-xl border border-indigo-100 mt-2">

            <p className="text-[9px] sm:text-[10px] text-indigo-700 font-semibold leading-relaxed italic">

              Use this to remove test check-in data (optional date/hostel filters).

            </p>

          </div>

        </div>



        <div className="bg-white p-3.5 sm:p-5 rounded-xl border border-emerald-200 shadow-xs space-y-3 flex flex-col justify-between">

          <div className="space-y-3">

            <div className="space-y-0.5">

              <label className="text-[9px] sm:text-[10px] font-black text-emerald-600 uppercase tracking-widest">Leave Permissions Cleanup</label>

              <p className="text-[10px] sm:text-[11px] text-gray-500 font-medium">Wipe student leave requests and warden/dean permissions history.</p>

            </div>



            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">

              <div className="space-y-1">

                <label className="text-[9px] sm:text-[10px] font-black text-gray-400 uppercase tracking-widest">Delete Records Before Date (Optional)</label>

                <input

                  type="date"

                  value={permissionsBeforeDate}

                  onChange={(e) => setPermissionsBeforeDate(e.target.value)}

                  className="w-full p-2.5 sm:p-3 rounded-lg sm:rounded-xl border border-gray-200 text-xs sm:text-sm font-bold focus:border-emerald-500 outline-none"

                />

              </div>



              <div className="space-y-1">

                <label className="text-[9px] sm:text-[10px] font-black text-gray-400 uppercase tracking-widest">Select Hostel (Optional)</label>

                <select

                  value={permissionsHostel}

                  onChange={(e) => setPermissionsHostel(e.target.value)}

                  className="w-full p-2.5 sm:p-3 rounded-lg sm:rounded-xl border border-gray-200 text-xs sm:text-sm font-bold focus:border-emerald-500 outline-none"

                >

                  <option value="">Choose a hostel...</option>

                  {hostels.map(h => <option key={h._id} value={h.name.toUpperCase()}>{h.name.toUpperCase()}</option>)}

                </select>

              </div>

            </div>



            <button

              onClick={handleClearPermissions}

              disabled={isClearingPermissions}

              className="w-full py-2.5 sm:py-3.5 bg-emerald-600 text-white rounded-lg sm:rounded-xl font-black uppercase tracking-wider hover:bg-emerald-700 transition-all shadow-md shadow-emerald-200 disabled:opacity-50 text-[11px] sm:text-xs"

            >

              {isClearingPermissions ? "⏳ DELETING ARCHIVES..." : (permissionsBeforeDate || permissionsHostel ? "🗑️ CLEAR FILTERED PERMISSIONS" : "🗑️ CLEAR ALL LEAVE PERMISSIONS")}

            </button>

          </div>



          <div className="p-2.5 sm:p-3.5 bg-emerald-50 rounded-lg sm:rounded-xl border border-emerald-100 mt-2">

            <p className="text-[9px] sm:text-[10px] text-emerald-700 font-semibold leading-relaxed italic">

              Use this to remove test permission logs (optional date/hostel filters).

            </p>

          </div>

        </div>



        {/* 🚨 BULK STUDENT REMOVAL BY SEMESTER CARD */}

        <div className="bg-white p-3.5 sm:p-5 rounded-xl border border-red-200 shadow-xs space-y-3 flex flex-col justify-between lg:col-span-2">

          <div className="space-y-3">

            <div className="space-y-0.5">

              <label className="text-[9px] sm:text-[10px] font-black text-red-600 uppercase tracking-widest">Bulk Student Removal by Semester</label>

              <p className="text-[10px] sm:text-[11px] text-gray-500 font-medium">Permanently delete students, their permissions, and accounts in Firebase Auth by selecting a semester.</p>

            </div>



            <div className="space-y-2.5">

              <div className="space-y-1">

                <label className="text-[9px] sm:text-[10px] font-black text-gray-400 uppercase tracking-widest">Select Semester</label>

                <select

                  value={selectedSemester}

                  disabled={loadingData}

                  onChange={(e) => {

                    setSelectedSemester(e.target.value);

                    setSelectedStudentIds([]);

                  }}

                  className="w-full p-2.5 sm:p-3 rounded-lg sm:rounded-xl border border-gray-200 text-xs sm:text-sm font-bold focus:border-red-500 outline-none disabled:opacity-50"

                >

                  <option value="">Choose a semester...</option>

                  {["1ST SEM", "2ND SEM", "3RD SEM", "4TH SEM", "5TH SEM", "6TH SEM", "7TH SEM", "8TH SEM"].map(sem => (

                    <option key={sem} value={sem}>{sem}</option>

                  ))}

                </select>

                {loadingData && (

                  <div className="text-[10px] text-red-600 font-black animate-pulse uppercase tracking-wider mt-1.5 flex items-center gap-2">

                    <span className="w-2 h-2 rounded-full bg-red-600 animate-ping"></span>

                    Syncing student database...

                  </div>

                )}

              </div>



              {selectedSemester && (

                <div className="space-y-3">

                  <div className="flex justify-between items-center text-xs font-bold text-slate-500 bg-slate-50 p-2.5 rounded-lg border border-slate-100">

                    <span>Found {matchingStudents.length} students</span>

                    {matchingStudents.length > 0 && (

                      <label className="flex items-center gap-1.5 cursor-pointer">

                        <input

                          type="checkbox"

                          checked={selectedStudentIds.length === matchingStudents.length && matchingStudents.length > 0}

                          onChange={(e) => handleSelectAll(e.target.checked)}

                          className="w-3.5 h-3.5 accent-red-600"

                        />

                        Select All

                      </label>

                    )}

                  </div>



                  {matchingStudents.length > 0 ? (

                    <div className="max-h-[180px] overflow-y-auto border border-slate-100 rounded-xl divide-y divide-slate-50 bg-white p-2">

                      {matchingStudents.map((student: any) => {

                        const sId = student.id || student._id;

                        return (

                          <div key={sId} className="flex items-center justify-between py-2 px-1 text-xs">

                            <label className="flex items-center gap-2 cursor-pointer min-w-0 flex-1">

                              <input

                                type="checkbox"

                                checked={selectedStudentIds.includes(sId)}

                                onChange={(e) => handleSelectStudent(sId, e.target.checked)}

                                className="w-3.5 h-3.5 accent-red-600 shrink-0"

                              />

                              <div className="min-w-0">

                                <p className="font-bold text-gray-800 truncate">{student.name}</p>

                                <p className="text-[10px] text-gray-400 truncate">{student.hostelName} • Room {student.roomNumber}</p>

                              </div>

                            </label>

                          </div>

                        );

                      })}

                    </div>

                  ) : (

                    <div className="text-center py-6 text-xs text-gray-400 font-bold bg-slate-50 rounded-xl border border-dashed border-slate-200">

                      No students found in this semester.

                    </div>

                  )}

                </div>

              )}

            </div>



            {matchingStudents.length > 0 && selectedStudentIds.length > 0 && (

              <button

                onClick={handleBulkDeleteStudents}

                disabled={isDeletingStudents}

                className="w-full py-2.5 sm:py-3.5 bg-red-600 text-white rounded-lg sm:rounded-xl font-black uppercase tracking-wider hover:bg-red-700 transition-all shadow-md shadow-red-200 disabled:opacity-50 text-[11px] sm:text-xs"

              >

                {isDeletingStudents ? "⏳ DELETING SELECTED STUDENTS..." : `🚨 REMOVE ${selectedStudentIds.length} SELECTED STUDENTS`}

              </button>

            )}

          </div>



          <div className="p-2.5 sm:p-3.5 bg-red-50 rounded-lg sm:rounded-xl border border-red-100 mt-2">

            <p className="text-[9px] sm:text-[10px] text-red-600 font-black leading-relaxed">

              ⚠️ WARNING: This is a destructive operation. Deleted student profiles and Firebase Authentication accounts cannot be recovered.

            </p>

          </div>

        </div>



        {/* 🎓 ACADEMIC SEMESTER & YEAR PROMOTION (ACADEMIC ROLLOVER) CARD */}

        <div className="bg-white p-3.5 sm:p-5 rounded-xl border border-indigo-200 shadow-xs space-y-3.5 flex flex-col justify-between lg:col-span-2">

          <div className="space-y-3 sm:space-y-4">

            {/* Header */}

            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 pb-2 border-b border-indigo-100">

              <div>

                <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap">

                  <span className="text-lg sm:text-xl">🎓</span>

                  <label className="text-[11px] sm:text-xs font-black text-indigo-900 uppercase tracking-wider sm:tracking-widest">

                    Academic Semester & Year Promotion

                  </label>

                  <span className="px-1.5 sm:px-2 py-0.5 text-[8px] sm:text-[9px] font-black bg-indigo-100 text-indigo-700 rounded-md uppercase tracking-wider">

                    Super Admin

                  </span>

                </div>

                <p className="text-[10px] sm:text-[11px] text-gray-500 font-medium mt-0.5">

                  Advance student academic batches, semesters, and years automatically across the institution.

                </p>

              </div>



              {/* Hostel Selector Filter */}

              <div className="flex items-center gap-2">

                <label className="text-[9px] sm:text-[10px] font-black text-gray-400 uppercase tracking-widest shrink-0">Hostel:</label>

                <select

                  value={promotionHostel}

                  onChange={(e) => setPromotionHostel(e.target.value)}

                  className="p-1.5 sm:p-2 px-2.5 sm:px-3 rounded-lg sm:rounded-xl border border-indigo-200 text-xs font-bold focus:border-indigo-500 outline-none bg-indigo-50/50"

                >

                  <option value="">ALL HOSTELS</option>

                  {hostels.map(h => <option key={h._id} value={h.name.toUpperCase()}>{h.name.toUpperCase()}</option>)}

                </select>

              </div>

            </div>



            {/* 📊 LIVE SEMESTER DISTRIBUTION COUNTER */}

            <div className="bg-slate-50 p-2.5 sm:p-3 rounded-lg sm:rounded-xl border border-slate-200">

              <div className="flex items-center justify-between mb-1.5 sm:mb-2">

                <span className="text-[9px] sm:text-[10px] font-black text-slate-500 uppercase tracking-wider sm:tracking-widest flex items-center gap-1">

                  <span>📊</span> Live Semester Distribution {promotionHostel && `(${promotionHostel})`}

                </span>

                <span className="text-[9px] sm:text-[10px] font-bold text-slate-400">

                  Total: {Object.values(semesterDistribution).reduce((a, b) => a + b, 0)} Students

                </span>

              </div>

              <div className="grid grid-cols-4 sm:grid-cols-8 gap-1 sm:gap-1.5">

                {[

                  { sem: "1ST SEM", count: semesterDistribution["1ST SEM"] || 0, isOdd: true },

                  { sem: "2ND SEM", count: semesterDistribution["2ND SEM"] || 0, isOdd: false },

                  { sem: "3RD SEM", count: semesterDistribution["3RD SEM"] || 0, isOdd: true },

                  { sem: "4TH SEM", count: semesterDistribution["4TH SEM"] || 0, isOdd: false },

                  { sem: "5TH SEM", count: semesterDistribution["5TH SEM"] || 0, isOdd: true },

                  { sem: "6TH SEM", count: semesterDistribution["6TH SEM"] || 0, isOdd: false },

                  { sem: "7TH SEM", count: semesterDistribution["7TH SEM"] || 0, isOdd: true },

                  { sem: "8TH SEM", count: semesterDistribution["8TH SEM"] || 0, isOdd: false },

                ].map((item) => (

                  <div

                    key={item.sem}

                    className={`p-1.5 sm:p-2 rounded-md sm:rounded-lg border text-center transition-all ${

                      item.count > 0

                        ? item.isOdd

                          ? 'bg-blue-50 border-blue-200 text-blue-900'

                          : 'bg-amber-50 border-amber-200 text-amber-900 font-bold'

                        : 'bg-white border-slate-100 text-slate-400'

                    }`}

                  >

                    <p className="text-[8px] sm:text-[9px] font-bold tracking-wider leading-tight">{item.sem}</p>

                    <p className="text-xs sm:text-sm font-black mt-0.5 leading-none">{item.count}</p>

                  </div>

                ))}

              </div>

            </div>



            {/* Mode Switch Tabs */}

            <div className="flex p-1 bg-slate-100 rounded-lg sm:rounded-xl max-w-md">

              <button

                type="button"

                onClick={() => setPromotionMode("fullRollover")}

                className={`flex-1 py-1.5 sm:py-2 text-[10px] sm:text-xs font-black uppercase tracking-wider rounded-md sm:rounded-lg transition-all ${

                  promotionMode === "fullRollover"

                    ? "bg-white text-indigo-700 shadow-xs"

                    : "text-slate-500 hover:text-slate-800"

                }`}

              >

                ⚡ 1-Click Session Rollover

              </button>

              <button

                type="button"

                onClick={() => setPromotionMode("custom")}

                className={`flex-1 py-1.5 sm:py-2 text-[10px] sm:text-xs font-black uppercase tracking-wider rounded-md sm:rounded-lg transition-all ${

                  promotionMode === "custom"

                    ? "bg-white text-indigo-700 shadow-xs"

                    : "text-slate-500 hover:text-slate-800"

                }`}

              >

                🎯 Targeted Custom Promotion

              </button>

            </div>



            {/* MODE 1: FULL SESSION ROLLOVER */}

            {promotionMode === "fullRollover" && (

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 sm:gap-4 pt-1">

                {/* Odd Semester Rollover (Current Term) */}

                <div className="p-3 sm:p-4 rounded-xl border border-indigo-200 bg-gradient-to-br from-indigo-50/70 to-blue-50/40 flex flex-col justify-between space-y-2.5 sm:space-y-3">

                  <div>

                    <div className="flex items-center justify-between gap-2 mb-1">

                      <h5 className="font-black text-indigo-900 text-[11px] sm:text-xs uppercase tracking-wider flex items-center gap-1 sm:gap-1.5">

                        <span>🍁</span> Start Odd Semester Session

                      </h5>

                      <span className="px-1.5 sm:px-2 py-0.5 rounded-md text-[8px] sm:text-[9px] font-black bg-indigo-600 text-white uppercase">

                        {oddRolloverStudentsCount} Eligible

                      </span>

                    </div>

                    <p className="text-[10px] sm:text-[11px] text-indigo-950 font-bold leading-relaxed">

                      Promotes all even-semester batches to the next Academic Year & Odd Semester:

                    </p>

                    <ul className="text-[9px] sm:text-[10px] text-indigo-800 font-semibold mt-1.5 sm:mt-2 space-y-1 list-disc list-inside bg-white/70 p-2 sm:p-2.5 rounded-lg border border-indigo-100">

                      <li><strong>2nd Sem</strong> ➔ <strong>3rd Sem (2nd Year)</strong> ({semesterDistribution["2ND SEM"] || 0} students)</li>

                      <li><strong>4th Sem</strong> ➔ <strong>5th Sem (3rd Year)</strong> ({semesterDistribution["4TH SEM"] || 0} students)</li>

                      <li><strong>6th Sem</strong> ➔ <strong>7th Sem (4th Year)</strong> ({semesterDistribution["6TH SEM"] || 0} students)</li>

                      <li><strong>8th Sem</strong> ➔ Normalize session ({semesterDistribution["8TH SEM"] || 0} students)</li>

                    </ul>

                  </div>



                  <button

                    type="button"

                    onClick={handleTriggerOddRollover}

                    disabled={isPromoting || oddRolloverStudentsCount === 0}

                    className="w-full py-2.5 sm:py-3 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg sm:rounded-xl font-black text-[11px] sm:text-xs uppercase tracking-wider sm:tracking-widest transition-all shadow-md shadow-indigo-200 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-1.5"

                  >

                    <span>🚀 Promote All to Odd Session Now</span>

                  </button>

                </div>



                {/* Even Semester Rollover */}

                <div className="p-3 sm:p-4 rounded-xl border border-emerald-200 bg-gradient-to-br from-emerald-50/70 to-teal-50/40 flex flex-col justify-between space-y-2.5 sm:space-y-3">

                  <div>

                    <div className="flex items-center justify-between gap-2 mb-1">

                      <h5 className="font-black text-emerald-900 text-[11px] sm:text-xs uppercase tracking-wider flex items-center gap-1 sm:gap-1.5">

                        <span>🌸</span> Start Even Semester Session

                      </h5>

                      <span className="px-1.5 sm:px-2 py-0.5 rounded-md text-[8px] sm:text-[9px] font-black bg-emerald-600 text-white uppercase">

                        {evenRolloverStudentsCount} Eligible

                      </span>

                    </div>

                    <p className="text-[10px] sm:text-[11px] text-emerald-950 font-bold leading-relaxed">

                      Advances odd-semester batches to the matching even semester within the current year:

                    </p>

                    <ul className="text-[9px] sm:text-[10px] text-emerald-800 font-semibold mt-1.5 sm:mt-2 space-y-1 list-disc list-inside bg-white/70 p-2 sm:p-2.5 rounded-lg border border-emerald-100">

                      <li><strong>1st Sem</strong> ➔ <strong>2nd Sem (1st Year)</strong> ({semesterDistribution["1ST SEM"] || 0} students)</li>

                      <li><strong>3rd Sem</strong> ➔ <strong>4th Sem (2nd Year)</strong> ({semesterDistribution["3RD SEM"] || 0} students)</li>

                      <li><strong>5th Sem</strong> ➔ <strong>6th Sem (3rd Year)</strong> ({semesterDistribution["5TH SEM"] || 0} students)</li>

                      <li><strong>7th Sem</strong> ➔ <strong>8th Sem (4th Year)</strong> ({semesterDistribution["7TH SEM"] || 0} students)</li>

                    </ul>

                  </div>



                  <button

                    type="button"

                    onClick={handleTriggerEvenRollover}

                    disabled={isPromoting || evenRolloverStudentsCount === 0}

                    className="w-full py-2.5 sm:py-3 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg sm:rounded-xl font-black text-[11px] sm:text-xs uppercase tracking-wider sm:tracking-widest transition-all shadow-md shadow-emerald-200 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-1.5"

                  >

                    <span>🚀 Promote All to Even Session Now</span>

                  </button>

                </div>

              </div>

            )}



            {/* MODE 2: TARGETED CUSTOM PROMOTION */}

            {promotionMode === "custom" && (

              <div className="space-y-3 sm:space-y-4 pt-1">

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 sm:gap-3">

                  <div className="space-y-1">

                    <label className="text-[9px] sm:text-[10px] font-black text-gray-500 uppercase tracking-widest">

                      1. Source Semester (From)

                    </label>

                    <select

                      value={fromSem}

                      onChange={(e) => {

                        setFromSem(e.target.value);

                        setSelectedPromoteStudentIds([]);

                      }}

                      className="w-full p-2.5 sm:p-3 rounded-lg sm:rounded-xl border border-gray-200 text-xs sm:text-sm font-bold focus:border-indigo-500 outline-none"

                    >

                      <option value="">Choose Source Semester...</option>

                      {["1ST SEM", "2ND SEM", "3RD SEM", "4TH SEM", "5TH SEM", "6TH SEM", "7TH SEM", "8TH SEM"].map((sem) => (

                        <option key={sem} value={sem}>{sem} ({semesterDistribution[sem] || 0} students)</option>

                      ))}

                    </select>

                  </div>



                  <div className="space-y-1">

                    <label className="text-[9px] sm:text-[10px] font-black text-gray-500 uppercase tracking-widest">

                      2. Target Semester (To)

                    </label>

                    <select

                      value={toSem}

                      onChange={(e) => handleTargetSemChange(e.target.value)}

                      className="w-full p-2.5 sm:p-3 rounded-lg sm:rounded-xl border border-gray-200 text-xs sm:text-sm font-bold focus:border-indigo-500 outline-none"

                    >

                      <option value="">Choose Target Semester...</option>

                      {["1ST SEM", "2ND SEM", "3RD SEM", "4TH SEM", "5TH SEM", "6TH SEM", "7TH SEM", "8TH SEM"].map((sem) => (

                        <option key={sem} value={sem}>{sem}</option>

                      ))}

                    </select>

                  </div>



                  <div className="space-y-1">

                    <label className="text-[9px] sm:text-[10px] font-black text-gray-500 uppercase tracking-widest">

                      3. Target Academic Year

                    </label>

                    <select

                      value={toYear}

                      onChange={(e) => setToYear(e.target.value)}

                      className="w-full p-2.5 sm:p-3 rounded-lg sm:rounded-xl border border-gray-200 text-xs sm:text-sm font-bold focus:border-indigo-500 outline-none"

                    >

                      <option value="">Choose Target Year...</option>

                      {["1ST YEAR", "2ND YEAR", "3RD YEAR", "4TH YEAR", "5TH YEAR"].map((yr) => (

                        <option key={yr} value={yr}>{yr}</option>

                      ))}

                    </select>

                  </div>

                </div>



                {fromSem && (

                  <div className="space-y-2.5 sm:space-y-3">

                    <div className="flex justify-between items-center text-[11px] sm:text-xs font-bold text-slate-500 bg-slate-50 p-2 sm:p-2.5 rounded-lg border border-slate-100">

                      <span>Found {matchingPromotionStudents.length} students in {fromSem}</span>

                      {matchingPromotionStudents.length > 0 && (

                        <label className="flex items-center gap-1.5 cursor-pointer font-black text-indigo-700 text-[10px] sm:text-xs">

                          <input

                            type="checkbox"

                            checked={selectedPromoteStudentIds.length === matchingPromotionStudents.length && matchingPromotionStudents.length > 0}

                            onChange={(e) => handleSelectAllPromotion(e.target.checked)}

                            className="w-3.5 h-3.5 accent-indigo-600"

                          />

                          Select All ({matchingPromotionStudents.length})

                        </label>

                      )}

                    </div>



                    {matchingPromotionStudents.length > 0 ? (

                      <div className="max-h-[160px] sm:max-h-[180px] overflow-y-auto border border-slate-100 rounded-lg sm:rounded-xl divide-y divide-slate-50 bg-white p-1.5 sm:p-2">

                        {matchingPromotionStudents.map((student: any) => {

                          const sId = student.id || student._id;

                          return (

                            <div key={sId} className="flex items-center justify-between py-1.5 sm:py-2 px-1 text-[11px] sm:text-xs">

                              <label className="flex items-center gap-2 cursor-pointer min-w-0 flex-1">

                                <input

                                  type="checkbox"

                                  checked={selectedPromoteStudentIds.includes(sId)}

                                  onChange={(e) => handleSelectPromotionStudent(sId, e.target.checked)}

                                  className="w-3.5 h-3.5 accent-indigo-600 shrink-0"

                                />

                                <div className="min-w-0">

                                  <p className="font-bold text-gray-800 truncate">{student.name}</p>

                                  <p className="text-[9px] sm:text-[10px] text-gray-400 truncate">

                                    {student.registrationId || "No Reg"} • {student.hostelName} • Room {student.roomNumber || "N/A"}

                                  </p>

                                </div>

                              </label>

                              <span className="text-[9px] sm:text-[10px] font-black text-indigo-600 bg-indigo-50 px-1.5 sm:px-2 py-0.5 rounded border border-indigo-100">

                                {student.year || "N/A"}

                              </span>

                            </div>

                          );

                        })}

                      </div>

                    ) : (

                      <div className="text-center py-5 sm:py-6 text-[11px] sm:text-xs text-gray-400 font-bold bg-slate-50 rounded-lg sm:rounded-xl border border-dashed border-slate-200">

                        No students found matching the selected criteria.

                      </div>

                    )}



                    <button

                      type="button"

                      onClick={handleTriggerCustomPromotion}

                      disabled={isPromoting || !toSem || !toYear || matchingPromotionStudents.length === 0}

                      className="w-full py-2.5 sm:py-3.5 bg-indigo-600 text-white rounded-lg sm:rounded-xl font-black uppercase tracking-wider sm:tracking-widest hover:bg-indigo-700 transition-all shadow-md shadow-indigo-200 disabled:opacity-50 text-[11px] sm:text-xs flex items-center justify-center gap-1.5"

                    >

                      <span>

                        🚀 Promote {selectedPromoteStudentIds.length > 0 ? selectedPromoteStudentIds.length : matchingPromotionStudents.length} Students to {toSem || "Target Sem"} ({toYear || "Target Year"})

                      </span>

                    </button>

                  </div>

                )}

              </div>

            )}

          </div>



          <div className="p-2.5 sm:p-3 bg-indigo-50 rounded-lg sm:rounded-xl border border-indigo-100 mt-2 flex items-center gap-2">

            <span className="text-xs sm:text-sm">💡</span>

            <p className="text-[9px] sm:text-[10px] text-indigo-700 font-bold leading-relaxed">

              When promoted, the system automatically updates both Year & Semester in the database and cleans up any old field enforcement blockers for those students.

            </p>

          </div>

        </div>

      </div>



      {/* 🎓 CONFIRMATION MODAL FOR ACADEMIC PROMOTION */}

      {showPromoteConfirmModal && pendingPromotionPlan && (

        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-[9999] flex items-center justify-center p-3 sm:p-4">

          <div className="bg-white rounded-2xl sm:rounded-3xl w-full max-w-md shadow-2xl overflow-hidden animate-in fade-in zoom-in duration-300">

            {/* Header */}

            <div className="bg-gradient-to-br from-indigo-600 to-blue-700 p-4 sm:p-6 text-center text-white">

              <div className="w-10 h-10 sm:w-14 sm:h-14 bg-white/20 rounded-xl sm:rounded-2xl flex items-center justify-center mx-auto mb-2 sm:mb-3">

                <span className="text-2xl sm:text-3xl">🎓</span>

              </div>

              <h2 className="text-base sm:text-lg font-black tracking-wider sm:tracking-widest uppercase">Confirm Academic Promotion</h2>

              <p className="text-indigo-100 text-[11px] sm:text-xs mt-0.5 sm:mt-1 font-medium">

                {pendingPromotionPlan.affectedCount} student{pendingPromotionPlan.affectedCount === 1 ? '' : 's'} will be promoted

              </p>

            </div>



            <div className="p-4 sm:p-6 space-y-3 sm:space-y-4">

              <div className="bg-indigo-50 border border-indigo-200 rounded-xl sm:rounded-2xl p-3 sm:p-4">

                <p className="text-[11px] sm:text-xs font-black text-indigo-900 uppercase tracking-tight mb-1.5 sm:mb-2">{pendingPromotionPlan.title}</p>

                <p className="text-[10px] sm:text-[11px] text-indigo-700 font-semibold mb-2 sm:mb-3">{pendingPromotionPlan.description}</p>

                <div className="space-y-1 pt-2 border-t border-indigo-200/60">

                  {pendingPromotionPlan.details.map((d, idx) => (

                    <p key={idx} className="text-[10px] sm:text-[11px] text-indigo-950 font-bold leading-snug">{d}</p>

                  ))}

                </div>

              </div>



              <div className="flex gap-2 sm:gap-3 pt-1 sm:pt-2">

                <button

                  type="button"

                  onClick={() => {

                    setShowPromoteConfirmModal(false);

                    setPendingPromotionPlan(null);

                  }}

                  disabled={isPromoting}

                  className="flex-1 py-2.5 sm:py-3.5 rounded-lg sm:rounded-xl border-2 border-gray-200 text-gray-600 font-black text-[11px] sm:text-xs uppercase tracking-wider sm:tracking-widest hover:bg-gray-50 transition-all disabled:opacity-50"

                >

                  Cancel

                </button>

                <button

                  type="button"

                  onClick={handleExecutePromotion}

                  disabled={isPromoting}

                  className="flex-[2] py-2.5 sm:py-3.5 rounded-lg sm:rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-black text-[11px] sm:text-xs uppercase tracking-wider sm:tracking-widest transition-all shadow-md shadow-indigo-500/20 disabled:opacity-50 flex items-center justify-center gap-1.5"

                >

                  {isPromoting ? (

                    <>

                      <div className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />

                      <span>Promoting...</span>

                    </>

                  ) : (

                    <span>🚀 Confirm & Promote Now</span>

                  )}

                </button>

              </div>

            </div>

          </div>

        </div>

      )}



      {/* 🔐 OTP-PROTECTED BULK DELETE MODAL */}

      {showBulkDeleteOtpModal && (

        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-[9999] flex items-center justify-center p-3 sm:p-4">

          <div className="bg-white rounded-2xl sm:rounded-3xl w-full max-w-sm shadow-2xl overflow-hidden animate-in fade-in zoom-in duration-300">

            {/* Header */}

            <div className="bg-gradient-to-br from-rose-600 to-red-700 p-4 sm:p-6 text-center">

              <div className="w-10 h-10 sm:w-14 sm:h-14 bg-white/20 rounded-xl sm:rounded-2xl flex items-center justify-center mx-auto mb-2 sm:mb-3">

                <span className="text-2xl sm:text-3xl">🔐</span>

              </div>

              <h2 className="text-base sm:text-lg font-black text-white tracking-wider sm:tracking-widest uppercase">Confirm Delete</h2>

              <p className="text-rose-100 text-[11px] sm:text-xs mt-0.5 sm:mt-1 font-medium">

                {selectedStudentIds.length} student{selectedStudentIds.length > 1 ? 's' : ''} will be permanently removed

              </p>

            </div>



            <div className="p-4 sm:p-6 space-y-3 sm:space-y-4">

              {/* OTP Display */}

              <div className="bg-rose-50 border-2 border-rose-200 rounded-xl sm:rounded-2xl p-3 sm:p-4 text-center">

                <p className="text-[8.5px] sm:text-[9px] font-black text-rose-500 uppercase tracking-widest mb-1.5 sm:mb-2">Your One-Time Confirmation Code</p>

                <p className="text-3xl sm:text-4xl font-black text-rose-700 tracking-[0.3em] sm:tracking-[0.4em]">{bulkDeleteOtp}</p>

                <p className="text-[8.5px] sm:text-[9px] text-rose-400 mt-1.5 sm:mt-2">Type this code below to confirm deletion</p>

              </div>



              {/* OTP Input */}

              <div>

                <label className="block text-[8.5px] sm:text-[9px] font-black text-gray-500 uppercase tracking-widest mb-1">Enter Code to Confirm</label>

                <input

                  type="text"

                  maxLength={6}

                  value={bulkDeleteOtpInput}

                  onChange={(e) => { setBulkDeleteOtpInput(e.target.value.replace(/\D/g, '')); setBulkDeleteOtpError(""); }}

                  placeholder="------"

                  autoFocus

                  className="w-full text-center text-xl sm:text-2xl font-black tracking-[0.4em] sm:tracking-[0.5em] py-2.5 sm:py-3 bg-gray-50 border-2 border-gray-200 rounded-lg sm:rounded-xl focus:border-rose-500 focus:bg-white outline-none transition-all"

                />

                {bulkDeleteOtpError && (

                  <p className="text-[9px] sm:text-[10px] text-red-600 font-black uppercase tracking-widest mt-1 text-center animate-pulse">{bulkDeleteOtpError}</p>

                )}

              </div>



              <div className="flex gap-2 sm:gap-3 pt-1">

                <button

                  type="button"

                  onClick={() => setShowBulkDeleteOtpModal(false)}

                  className="flex-1 py-2.5 sm:py-3 rounded-lg sm:rounded-xl border-2 border-gray-200 text-gray-600 font-black text-[11px] sm:text-xs uppercase tracking-wider sm:tracking-widest hover:bg-gray-50 transition-all"

                >

                  Cancel

                </button>

                <button

                  type="button"

                  onClick={handleBulkDeleteConfirm}

                  disabled={bulkDeleteOtpInput.length < 6}

                  className="flex-[2] py-2.5 sm:py-3 rounded-lg sm:rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-black text-[11px] sm:text-xs uppercase tracking-wider sm:tracking-widest transition-all shadow-md shadow-rose-500/20 disabled:opacity-40 disabled:cursor-not-allowed"

                >

                  🚨 Delete {selectedStudentIds.length} Student{selectedStudentIds.length > 1 ? 's' : ''}

                </button>

              </div>

            </div>

          </div>

        </div>

      )}

    </div>

  );

};

export default DeveloperTools;
