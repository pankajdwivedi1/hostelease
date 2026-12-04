"use client";

import { useState, useEffect, useCallback } from "react";
import { parseFlexibleDate, formatToDDMMYYYY } from "@/lib/dateFormat";

export function useAdminStudentHistory(selectedStudent: any, permissions: any[]) {

  const [studentHistoryTab, setStudentHistoryTab] = useState<"permissions" | "home_leave" | "gate_pass" | "attendance">("permissions");

  const [studentPermissionsList, setStudentPermissionsList] = useState<any[]>([]);

  const [studentHomeLeaves, setStudentHomeLeaves] = useState<any[]>([]);

  const [studentGatePasses, setStudentGatePasses] = useState<any[]>([]);

  const [studentAttendances, setStudentAttendances] = useState<any[]>([]);

  const [isLoadingStudentHistory, setIsLoadingStudentHistory] = useState<boolean>(false);

  const [homeLeaveCalendarMonth, setHomeLeaveCalendarMonth] = useState<Date>(new Date());

  const [selectedHomeLeaveDate, setSelectedHomeLeaveDate] = useState<string>("");

  const [homeLeaveViewMode, setHomeLeaveViewMode] = useState<"calendar" | "list">("calendar");

  const [showMonthHomeLeaves, setShowMonthHomeLeaves] = useState<boolean>(false);

  const [gatePassCalendarMonth, setGatePassCalendarMonth] = useState<Date>(new Date());

  const [selectedGatePassDate, setSelectedGatePassDate] = useState<string>("");

  const [gatePassViewMode, setGatePassViewMode] = useState<"calendar" | "list">("calendar");

  const [showMonthOutings, setShowMonthOutings] = useState<boolean>(false);

  const [attendanceCalendarMonth, setAttendanceCalendarMonth] = useState<Date>(new Date());

  const [selectedAttendanceDate, setSelectedAttendanceDate] = useState<string>("");

  const [studentAttendanceViewMode, setStudentAttendanceViewMode] = useState<"calendar" | "list">("calendar");

  const [showMonthAttendance, setShowMonthAttendance] = useState<boolean>(false);

  const fetchStudentProfileHistory = useCallback(async (student: any) => {

    setIsLoadingStudentHistory(true);

    try {

      const studentId = student.id || (student as any)._id;

      const regId = student.registrationId;

      const studentEmail = student.email;



      const gpQuery = new URLSearchParams();

      if (studentId) gpQuery.set("studentId", String(studentId));

      if (regId) gpQuery.set("registrationId", regId);

      if (studentEmail) gpQuery.set("email", studentEmail);

      gpQuery.set("limit", "500");

      gpQuery.set("populate", "true");



      const permQuery = new URLSearchParams();

      if (studentId) permQuery.set("studentId", String(studentId));

      if (regId) permQuery.set("registrationId", regId);

      if (studentEmail) permQuery.set("email", studentEmail);

      permQuery.set("limit", "500");



      const [gpRes, permRes, attRes] = await Promise.allSettled([

        fetch(`/api/getpass/history?${gpQuery.toString()}`).then(r => (r.ok ? r.json() : null)),

        fetch(`/api/permissions?${permQuery.toString()}`).then(r => (r.ok ? r.json() : null)),

        studentId ? fetch(`/api/admin/attendance?studentId=${studentId}&limit=500`).then(r => (r.ok ? r.json() : null)) : Promise.resolve(null),

      ]);



      const gpRecords: any[] = (gpRes.status === "fulfilled" && Array.isArray(gpRes.value?.records)) 

        ? gpRes.value.records 

        : ((gpRes.status === "fulfilled" && Array.isArray(gpRes.value?.getpasses)) ? gpRes.value.getpasses : []);

      const permData = permRes.status === "fulfilled" 

        ? (permRes.value?.permissions || permRes.value?.records || []) 

        : [];

      const permRecords: any[] = Array.isArray(permData) ? permData : [];

      const attData = attRes.status === "fulfilled" 

        ? (attRes.value?.attendance || attRes.value?.records || []) 

        : [];

      const attRecords: any[] = Array.isArray(attData) ? attData : [];



      // Also harvest live matching permissions from the main dashboard permissions state

      const dashboardMatchingPerms = permissions.filter((p: any) => {

        const pSid = typeof p.studentId === 'object' ? (p.studentId?._id || p.studentId?.id) : p.studentId;

        const sId = student.id || (student as any)._id;

        if (pSid && sId && pSid.toString() === sId.toString()) return true;

        if (p.registrationId && student.registrationId && p.registrationId.toUpperCase() === student.registrationId.toUpperCase()) return true;

        if (p.studentId?.registrationId && student.registrationId && p.studentId.registrationId.toUpperCase() === student.registrationId.toUpperCase()) return true;

        if (p.email && student.email && p.email.toLowerCase() === student.email.toLowerCase()) return true;

        if (p.studentId?.email && student.email && p.studentId.email.toLowerCase() === student.email.toLowerCase()) return true;

        if (p.name && student.name && p.name.trim().toLowerCase() === student.name.trim().toLowerCase()) return true;

        if (p.studentId?.name && student.name && p.studentId.name.trim().toLowerCase() === student.name.trim().toLowerCase()) return true;

        return false;

      });



      // 1. ALL OFFICIAL PERMISSION RECORDS (Tab 1)

      const initialPerms = Array.isArray(student.permissions) ? student.permissions : [];

      const combinedAllPerms = [...dashboardMatchingPerms, ...permRecords, ...initialPerms];

      const uniquePermsMap = new Map();

      combinedAllPerms.forEach((p: any) => {

        const pId = p.id || p._id;

        if (pId) {

          const consentVideo = p.parentConsentUrl || p.consentVideoUrl || p.videoUrl || p.parentVideoUrl || p.parent_consent_url;

          if (!uniquePermsMap.has(pId)) {

            uniquePermsMap.set(pId, {

              ...p,

              parentConsentUrl: consentVideo || p.parentConsentUrl

            });

          } else {

            const existing = uniquePermsMap.get(pId);

            uniquePermsMap.set(pId, {

              ...existing,

              ...p,

              parentConsentUrl: consentVideo || existing.parentConsentUrl || p.parentConsentUrl,

              parentStatus: p.parentStatus || existing.parentStatus,

              wardenStatus: p.wardenStatus || existing.wardenStatus,

              deanStatus: p.deanStatus || existing.deanStatus,

              status: p.status || existing.status

            });

          }

        }

      });

      const sortedPermsList = Array.from(uniquePermsMap.values()).sort((a, b) => {

        const dateA = new Date(a.fromDateTime || a.createdAt || 0).getTime();

        const dateB = new Date(b.fromDateTime || b.createdAt || 0).getTime();

        return dateB - dateA;

      });



      // 2. HOME-LEAVE RECORDS (Tab 2) - 1-to-1 Mapping between Permissions and Gate Movements

      const leavePerms = sortedPermsList.filter((p: any) => {

        const rType = String(p.requestType || '').toLowerCase();

        return rType === 'leave' || rType === 'home-leave' || rType === 'home' || rType === 'home_leave' || rType === 'hleave' || rType === 'short_leave' || rType === 'short-leave' || rType === 'short' || rType === 'sleave';

      });



      const leavePasses = gpRecords.filter((gp: any) => {

        const outMs = new Date(gp.checkOutTime || gp.createdAt).getTime();

        const gpPermId = String(gp.permissionId || gp.permission_id || '');

        const matchedPerm = leavePerms.find((p: any) => String(p.id || p._id) === gpPermId);



        // If explicitly linked to a permission, verify checkout didn't happen after the approved leave expired

        if (matchedPerm) {

          const pEnd = new Date(matchedPerm.toDateTime).getTime();

          if (pEnd > 0 && outMs > pEnd) return false;

          return true;

        }



        const pType = String(gp.type || '').toLowerCase();

        const isExplicitLeave = pType === 'leave' || pType === 'home-leave' || pType === 'home' || pType === 'hleave' || pType === 'home_leave' || pType === 'short-leave' || pType === 'short_leave' || pType.includes('short') || pType === 'sleave';

        if (isExplicitLeave) {

          const expEnd = new Date(gp.toDateTime || gp.expectedReturnDate).getTime();

          if (expEnd > 0 && outMs > expEnd) return false;

          return true;

        }



        // If student is currently OUT and checkout falls within leave window of an approved leave

        if (gp.status === 'out') {

          return leavePerms.some((p: any) => {

            const isApproved = p.status === 'allowed' || p.status === 'approved' || p.deanStatus === 'allowed' || p.deanStatus === 'approved';

            if (!isApproved) return false;

            const pStart = new Date(p.fromDateTime).getTime();

            const pEnd = new Date(p.toDateTime).getTime();

            return (outMs >= pStart) && (outMs <= pEnd);

          });

        }

        return false;

      });



      const matchedGpIdSet = new Set<string>();

      const combinedHomeLeaves: any[] = [];



      // Pass 1: Match each official permission with its corresponding gate pass (via permissionId or time alignment)

      leavePerms.forEach((p: any) => {

        const pIdStr = String(p.id || p._id);

        const matchingGp = leavePasses.find((gp: any) => {

          const gpId = String(gp.id || gp._id);

          if (matchedGpIdSet.has(gpId)) return false;

          const gpPermId = gp.permissionId || gp.permission_id;

          if (gpPermId && (String(gpPermId) === pIdStr)) {

            const pEnd = new Date(p.toDateTime).getTime();

            const gpOut = new Date(gp.checkOutTime || gp.createdAt).getTime();

            if (pEnd > 0 && gpOut > pEnd) return false;

            return true;

          }

          return false;

        }) || leavePasses.find((gp: any) => {

          const gpId = String(gp.id || gp._id);

          if (matchedGpIdSet.has(gpId)) return false;

          const gpPermId = gp.permissionId || gp.permission_id;

          if (gpPermId) return false;

          const pStart = new Date(p.fromDateTime).getTime();

          const pEnd = new Date(p.toDateTime).getTime();

          const gpOut = new Date(gp.checkOutTime || gp.createdAt).getTime();

          if (pStart > 0 && gpOut > 0) {

            return (gpOut >= pStart) && (gpOut <= (pEnd || pStart));

          }

          return false;

        });



        if (matchingGp) {

          matchedGpIdSet.add(String(matchingGp.id || matchingGp._id));

          combinedHomeLeaves.push({

            source: 'merged' as const,

            id: pIdStr,

            permissionId: pIdStr,

            gatePassId: matchingGp.id || matchingGp._id,

            fromDateTime: matchingGp.checkOutTime || p.fromDateTime,

            toDateTime: matchingGp.checkInTime || p.toDateTime,

            approvedFromDateTime: p.fromDateTime,

            approvedToDateTime: p.toDateTime,

            checkOutIstDate: matchingGp.checkOutIstDate,

            checkOutIstTime: matchingGp.checkOutIstTime,

            checkInIstDate: matchingGp.checkInIstDate,

            checkInIstTime: matchingGp.checkInIstTime,

            checkOutTime: matchingGp.checkOutTime,

            checkInTime: matchingGp.checkInTime,

            reason: p.reason || matchingGp.reason || (String(p.requestType || matchingGp?.type || '').toLowerCase().includes('short') ? 'Short Leave' : 'Home Leave'),

            destination: matchingGp.destination || p.destination,

            status: matchingGp.status === 'out' ? 'out' : (matchingGp.checkInTime ? 'completed' : (p.status || 'approved')),

            wardenStatus: p.wardenStatus,

            deanStatus: p.deanStatus,

            parentStatus: p.parentStatus,

            parentConsentUrl: p.parentConsentUrl || p.consentVideoUrl || p.videoUrl || p.parentVideoUrl || matchingGp.parentConsentUrl,

            gateName: matchingGp.gateName || 'Main Gate',

            inGateName: matchingGp.inGateName || matchingGp.in_gate_name || matchingGp.gateName || 'Main Gate',

            durationMinutes: matchingGp.durationMinutes,

            hasGateMovement: true,

            createdAt: p.createdAt || matchingGp.createdAt,

            type: String(p.requestType || matchingGp?.type || '').toLowerCase().includes('short') ? 'SHORT-LEAVE' : 'leave',

            requestType: p.requestType || (String(matchingGp?.type || '').toLowerCase().includes('short') ? 'short_leave' : 'leave'),

            rawPermission: p,

            rawGatePass: matchingGp

          });

        } else {

          // Unmatched official permission (e.g. approved leave awaiting gate checkout)

          combinedHomeLeaves.push({

            source: 'permission' as const,

            id: pIdStr,

            permissionId: pIdStr,

            gatePassId: null,

            fromDateTime: p.fromDateTime,

            toDateTime: p.toDateTime,

            approvedFromDateTime: p.fromDateTime,

            approvedToDateTime: p.toDateTime,

            checkOutIstDate: null,

            checkOutIstTime: null,

            checkInIstDate: null,

            checkInIstTime: null,

            checkOutTime: null,

            checkInTime: null,

            reason: p.reason || (String(p.requestType || '').toLowerCase().includes('short') ? 'Short Leave' : 'Home Leave'),

            destination: p.destination,

            status: p.status,

            wardenStatus: p.wardenStatus,

            deanStatus: p.deanStatus,

            parentStatus: p.parentStatus,

            parentConsentUrl: p.parentConsentUrl || p.consentVideoUrl || p.videoUrl || p.parentVideoUrl,

            gateName: 'Not Checked Out Yet',

            durationMinutes: null,

            hasGateMovement: false,

            createdAt: p.createdAt,

            type: String(p.requestType || '').toLowerCase().includes('short') ? 'SHORT-LEAVE' : 'leave',

            requestType: p.requestType || 'leave',

            rawPermission: p

          });

        }

      });



      // Pass 2: Any gate passes with type 'leave' that had no matching permission

      leavePasses.forEach((gp: any) => {

        const gpId = String(gp.id || gp._id);

        if (!matchedGpIdSet.has(gpId)) {

          combinedHomeLeaves.push({

            source: 'gate_pass' as const,

            id: gpId,

            permissionId: gp.permissionId || gp.permission_id || null,

            gatePassId: gpId,

            fromDateTime: gp.checkOutTime || gp.createdAt,

            toDateTime: gp.checkInTime || gp.expectedReturnDate,

            checkOutIstDate: gp.checkOutIstDate,

            checkOutIstTime: gp.checkOutIstTime,

            checkInIstDate: gp.checkInIstDate,

            checkInIstTime: gp.checkInIstTime,

            checkOutTime: gp.checkOutTime,

            checkInTime: gp.checkInTime,

            reason: gp.reason || (String(gp.type || gp.requestType || '').toLowerCase().includes('short') ? 'Short Leave Movement' : 'Home Leave Movement'),

            destination: gp.destination,

            status: gp.status,

            wardenStatus: null,

            deanStatus: null,

            parentStatus: null,

            parentConsentUrl: gp.parentConsentUrl,

            gateName: gp.gateName || 'Main Gate',

            inGateName: gp.inGateName || gp.in_gate_name || gp.gateName || 'Main Gate',

            durationMinutes: gp.durationMinutes,

            hasGateMovement: true,

            createdAt: gp.createdAt,

            type: String(gp.type || gp.requestType || '').toLowerCase().includes('short') ? 'SHORT-LEAVE' : 'leave',

            requestType: String(gp.type || gp.requestType || '').toLowerCase().includes('short') ? 'short_leave' : 'leave',

            rawGatePass: gp

          });

        }

      });



      combinedHomeLeaves.sort((a, b) => {

        const dateA = new Date(a.fromDateTime || a.createdAt || 0).getTime();

        const dateB = new Date(b.fromDateTime || b.createdAt || 0).getTime();

        return dateB - dateA;

      });



      // 3. GATE-PASS RECORDS (Tab 3) - All Campus Outings & Gate Movements (excluding leave passes)

      const leavePassIdSet = new Set(leavePasses.map((gp: any) => String(gp.id || gp._id)));

      const outingPasses = gpRecords.filter((gp: any) => {

        const gpId = String(gp.id || gp._id);

        if (leavePassIdSet.has(gpId)) return false;

        const pType = String(gp.type || '').toLowerCase();

        return !(pType === 'leave' || pType === 'home-leave' || pType === 'home' || pType === 'hleave' || pType === 'home_leave' || pType === 'short-leave' || pType === 'short_leave' || pType.includes('short'));

      }).map((gp: any) => ({

        source: 'gate_pass' as const,

        id: gp.id || gp._id,

        fromDateTime: gp.checkOutTime || gp.createdAt,

        toDateTime: gp.checkInTime,

        checkOutIstDate: gp.checkOutIstDate,

        checkOutIstTime: gp.checkOutIstTime,

        checkInIstDate: gp.checkInIstDate,

        checkInIstTime: gp.checkInIstTime,

        checkOutTime: gp.checkOutTime,

        checkInTime: gp.checkInTime,

        reason: gp.reason || 'Campus Outing',

        destination: gp.destination,

        status: gp.status,

        gateName: gp.gateName || 'Main Gate',

        inGateName: gp.inGateName || gp.in_gate_name || gp.gateName || 'Main Gate',

        durationMinutes: gp.durationMinutes,

        qrTokenUsedOut: gp.qrTokenUsedOut,

        createdAt: gp.createdAt,

        type: 'outing',

        rawGatePass: gp

      }));



      const outingPerms = sortedPermsList.filter((p: any) => {

        const rType = String(p.requestType || '').toLowerCase();

        return rType === 'outing' || rType === 'gatepass' || rType === 'gate-pass';

      }).filter((p: any) => {

        const pIdStr = String(p.id || p._id);

        return !outingPasses.some((gp: any) => String(gp.permissionId || gp.permission_id) === pIdStr);

      }).map((p: any) => ({

        source: 'permission' as const,

        id: p.id || p._id,

        fromDateTime: p.fromDateTime,

        toDateTime: p.toDateTime,

        reason: p.reason || 'Day Outing Permission',

        status: p.status,

        wardenStatus: p.wardenStatus,

        deanStatus: p.deanStatus,

        parentConsentUrl: p.parentConsentUrl || p.consentVideoUrl || p.videoUrl || p.parentVideoUrl,

        createdAt: p.createdAt,

        type: 'outing',

        requestType: p.requestType || 'outing',

        rawPermission: p

      }));



      const combinedGatePasses = [...outingPasses, ...outingPerms].sort((a: any, b: any) => {

        const dateA = new Date(a.checkOutTime || a.fromDateTime || a.createdAt || 0).getTime();

        const dateB = new Date(b.checkOutTime || b.fromDateTime || b.createdAt || 0).getTime();

        return dateB - dateA;

      });



      const uniqueHomeLeaves = Array.from(new Map(combinedHomeLeaves.map(item => [item.id, item])).values());

      const uniqueGatePasses = Array.from(new Map(combinedGatePasses.map(item => [item.id, item])).values());



      // Sort attendances descending by date/timestamp

      attRecords.sort((a, b) => {

        const dateA = new Date(a.timestamp || a.date || a.createdAt || 0).getTime();

        const dateB = new Date(b.timestamp || b.date || b.createdAt || 0).getTime();

        return dateB - dateA;

      });



      setStudentPermissionsList(sortedPermsList);

      setStudentHomeLeaves(uniqueHomeLeaves);

      setStudentGatePasses(uniqueGatePasses);

      setStudentAttendances(attRecords);



      // ⚡ Auto-initialize Calendar to Latest Outing Date & Month

      if (uniqueGatePasses.length > 0) {

        const latestPass: any = uniqueGatePasses[0];

        const rawDate = latestPass.checkOutTime || latestPass.fromDateTime || latestPass.createdAt;

        const d = parseFlexibleDate(rawDate);

        let latestDateKey = "";

        if (latestPass.checkOutIstDate && typeof latestPass.checkOutIstDate === "string") {

          const match = latestPass.checkOutIstDate.trim().match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{4})$/);

          if (match) {

            latestDateKey = `${match[1].padStart(2, '0')}-${match[2].padStart(2, '0')}-${match[3]}`;

          }

        }

        if (!latestDateKey && d && !isNaN(d.getTime())) {

          latestDateKey = formatToDDMMYYYY(d, false);

        }

        if (latestDateKey) {

          setSelectedGatePassDate(latestDateKey);

          const parts = latestDateKey.split("-");

          if (parts.length === 3) {

            setGatePassCalendarMonth(new Date(parseInt(parts[2], 10), parseInt(parts[1], 10) - 1, 1));

          }

        } else if (d && !isNaN(d.getTime())) {

          setGatePassCalendarMonth(new Date(d.getFullYear(), d.getMonth(), 1));

        }

      } else {

        setSelectedGatePassDate("");

        setGatePassCalendarMonth(new Date());

      }



      // ⚡ Auto-initialize Home-Leave Calendar to Latest Home-Leave Date & Month

      if (combinedHomeLeaves.length > 0) {

        const latestLeave: any = combinedHomeLeaves[0];

        const rawDate = latestLeave.checkOutTime || latestLeave.fromDateTime || latestLeave.approvedFromDateTime || latestLeave.createdAt;

        const d = parseFlexibleDate(rawDate);

        let latestDateKey = "";

        if (latestLeave.checkOutIstDate && typeof latestLeave.checkOutIstDate === "string") {

          const match = latestLeave.checkOutIstDate.trim().match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{4})$/);

          if (match) {

            latestDateKey = `${match[1].padStart(2, '0')}-${match[2].padStart(2, '0')}-${match[3]}`;

          }

        }

        if (!latestDateKey && d && !isNaN(d.getTime())) {

          latestDateKey = formatToDDMMYYYY(d, false);

        }

        if (latestDateKey) {

          setSelectedHomeLeaveDate(latestDateKey);

          const parts = latestDateKey.split("-");

          if (parts.length === 3) {

            setHomeLeaveCalendarMonth(new Date(parseInt(parts[2], 10), parseInt(parts[1], 10) - 1, 1));

          }

        } else if (d && !isNaN(d.getTime())) {

          setHomeLeaveCalendarMonth(new Date(d.getFullYear(), d.getMonth(), 1));

        }

      } else {

        setSelectedHomeLeaveDate("");

        setHomeLeaveCalendarMonth(new Date());

      }



      // ⚡ Auto-initialize Attendance Calendar to Latest Attendance Date & Month

      if (attRecords.length > 0) {

        const latestAtt: any = attRecords[0];

        let latestAttDateKey = "";

        if (latestAtt.istDate && typeof latestAtt.istDate === "string") {

          const match = latestAtt.istDate.trim().match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{4})$/);

          if (match) {

            latestAttDateKey = `${match[1].padStart(2, '0')}-${match[2].padStart(2, '0')}-${match[3]}`;

          }

        }

        if (!latestAttDateKey && latestAtt.date && typeof latestAtt.date === "string") {

          const dMatch = latestAtt.date.trim().match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})$/);

          if (dMatch) {

            latestAttDateKey = `${dMatch[3].padStart(2, '0')}-${dMatch[2].padStart(2, '0')}-${dMatch[1]}`;

          }

        }

        if (!latestAttDateKey) {

          const rawD = latestAtt.timestamp || latestAtt.date || latestAtt.createdAt;

          const d = parseFlexibleDate(rawD);

          if (d && !isNaN(d.getTime())) {

            latestAttDateKey = formatToDDMMYYYY(d, false);

          }

        }

        if (latestAttDateKey) {

          setSelectedAttendanceDate(latestAttDateKey);

          const parts = latestAttDateKey.split("-");

          if (parts.length === 3) {

            setAttendanceCalendarMonth(new Date(parseInt(parts[2], 10), parseInt(parts[1], 10) - 1, 1));

          }

        } else {

          setAttendanceCalendarMonth(new Date());

        }

      } else {

        setSelectedAttendanceDate("");

        setAttendanceCalendarMonth(new Date());

      }

    } catch (err) {

      console.error("Error loading student profile history:", err);

    } finally {

      setIsLoadingStudentHistory(false);

    }

  }, []);



  useEffect(() => {

    if (selectedStudent) {

      fetchStudentProfileHistory(selectedStudent);

    } else {

      setStudentPermissionsList([]);

      setStudentHomeLeaves([]);

      setStudentGatePasses([]);

      setStudentAttendances([]);

      setStudentHistoryTab("permissions");

      setSelectedHomeLeaveDate("");

      setHomeLeaveCalendarMonth(new Date());

      setHomeLeaveViewMode("calendar");

      setShowMonthHomeLeaves(false);

      setSelectedGatePassDate("");

      setGatePassCalendarMonth(new Date());

      setGatePassViewMode("calendar");

      setShowMonthOutings(false);

      setSelectedAttendanceDate("");

      setAttendanceCalendarMonth(new Date());

      setStudentAttendanceViewMode("calendar");

      setShowMonthAttendance(false);

    }

  }, [selectedStudent?.id, (selectedStudent as any)?._id, selectedStudent?.email, fetchStudentProfileHistory]);

  return {
    studentHistoryTab,
    setStudentHistoryTab,
    studentPermissionsList,
    setStudentPermissionsList,
    studentHomeLeaves,
    setStudentHomeLeaves,
    studentGatePasses,
    setStudentGatePasses,
    studentAttendances,
    setStudentAttendances,
    isLoadingStudentHistory,
    setIsLoadingStudentHistory,
    homeLeaveCalendarMonth,
    setHomeLeaveCalendarMonth,
    selectedHomeLeaveDate,
    setSelectedHomeLeaveDate,
    homeLeaveViewMode,
    setHomeLeaveViewMode,
    showMonthHomeLeaves,
    setShowMonthHomeLeaves,
    gatePassCalendarMonth,
    setGatePassCalendarMonth,
    selectedGatePassDate,
    setSelectedGatePassDate,
    gatePassViewMode,
    setGatePassViewMode,
    showMonthOutings,
    setShowMonthOutings,
    attendanceCalendarMonth,
    setAttendanceCalendarMonth,
    selectedAttendanceDate,
    setSelectedAttendanceDate,
    studentAttendanceViewMode,
    setStudentAttendanceViewMode,
    showMonthAttendance,
    setShowMonthAttendance,
    fetchStudentProfileHistory,
  };
}
