import React, { useState, useRef, useEffect, useCallback } from "react";
import { formatDateDDMMYYYY } from "@/lib/dateFormat";
import { getInstallationId } from "@/lib/installationId";

export interface UseStudentHistoryProps {
  studentProfile: any;
  isParentView?: boolean;
  attendanceHistory?: any[];
  attendanceWindow?: any;
  permissions?: any[];
  getTenantParam?: (includeQuestionMark?: boolean) => string;
  showPermissionsHistory?: boolean;
}

export function useStudentHistory({
  studentProfile,
  isParentView = false,
  attendanceHistory = [],
  attendanceWindow,
  permissions = [],
  getTenantParam = () => "",
  showPermissionsHistory = false,
}: UseStudentHistoryProps) {
    const [gatePasses, setGatePasses] = useState<any[]>([]);
    const [loadingGatePasses, setLoadingGatePasses] = useState(false);
    const [activeHistoryTab, setActiveHistoryTab] = useState<'calendar' | 'permissions'>('calendar');
    const [calendarMonth, setCalendarMonth] = useState<Date>(new Date());
    const [selectedCalendarDay, setSelectedCalendarDay] = useState<Date | null>(new Date());

    const touchStartRef = useRef<number | null>(null);
    const touchEndRef = useRef<number | null>(null);

    const handleCalendarTouchStart = (e: React.TouchEvent) => {
        touchStartRef.current = e.targetTouches[0].clientX;
        touchEndRef.current = null;
    };

    const handleCalendarTouchMove = (e: React.TouchEvent) => {
        touchEndRef.current = e.targetTouches[0].clientX;
    };

    const handleCalendarTouchEnd = () => {
        if (touchStartRef.current === null || touchEndRef.current === null) return;
        const distance = touchStartRef.current - touchEndRef.current;
        const minSwipeDistance = 50;

        if (distance > minSwipeDistance) {
            setCalendarMonth(prev => new Date(prev.getFullYear(), prev.getMonth() + 1, 1));
        } else if (distance < -minSwipeDistance) {
            setCalendarMonth(prev => new Date(prev.getFullYear(), prev.getMonth() - 1, 1));
        }

        touchStartRef.current = null;
        touchEndRef.current = null;
    };

    // ⚡ Student Profile History State (Permissions, Home-Leave & Gate-Pass)
    const [studentHistoryTab, setStudentHistoryTab] = useState<"permissions" | "home_leave" | "gate_pass" | "attendance">("permissions");
    const [studentPermissionsList, setStudentPermissionsList] = useState<any[]>([]);
    const [studentHomeLeaves, setStudentHomeLeaves] = useState<any[]>([]);
    const [studentGatePasses, setStudentGatePasses] = useState<any[]>([]);
    const [isLoadingStudentHistory, setIsLoadingStudentHistory] = useState<boolean>(false);
    const [studentHistoryCalendarMonth, setStudentHistoryCalendarMonth] = useState<Date>(new Date());
    const [selectedStudentHistoryDate, setSelectedStudentHistoryDate] = useState<Date | null>(null);
    const attendanceAutoSelectionRef = useRef(false);
    const permissionsRef = useRef<any[]>(permissions);
    permissionsRef.current = permissions;
    const modalOpenFetchedKeyRef = useRef<string | null>(null);

    const getStudentHistoryDateKey = (value: string | Date | null | undefined) => {
        if (!value) return null;
        const date = new Date(value);
        if (Number.isNaN(date.getTime())) return null;
        return date.toLocaleDateString("en-IN", {
            timeZone: "Asia/Kolkata",
            year: "numeric",
            month: "2-digit",
            day: "2-digit",
        }).split("/").reverse().join("-");
    };
    const getStudentHistoryRecordDateKey = (record: {
        date?: string | Date | null;
        checkOutTime?: string | Date | null;
        fromDateTime?: string | Date | null;
        createdAt?: string | Date | null;
    }) =>
        getStudentHistoryDateKey(record.date || record.checkOutTime || record.fromDateTime || record.createdAt);
    const activeStudentHistoryRecords = studentHistoryTab === "permissions"
        ? studentPermissionsList
        : studentHistoryTab === "home_leave"
            ? studentHomeLeaves
            : studentHistoryTab === "gate_pass"
                ? studentGatePasses
                : attendanceHistory;
    const selectedStudentHistoryDateKey = getStudentHistoryDateKey(selectedStudentHistoryDate);
    const getStudentHistoryRecordsForDate = (date: Date) => {
        const dateKey = getStudentHistoryDateKey(date);
        return activeStudentHistoryRecords.filter(record => getStudentHistoryRecordDateKey(record) === dateKey);
    };
    const selectStudentHistoryTab = (tab: "permissions" | "home_leave" | "gate_pass" | "attendance") => {
        setStudentHistoryTab(tab);
        attendanceAutoSelectionRef.current = false;
        if (tab === "permissions") {
            setSelectedStudentHistoryDate(null);
            return;
        }
        const records = tab === "home_leave" ? studentHomeLeaves : tab === "gate_pass" ? studentGatePasses : attendanceHistory;
        const latestDateKey = records
            .map(getStudentHistoryRecordDateKey)
            .filter((dateKey): dateKey is string => !!dateKey)
            .sort((left, right) => right.localeCompare(left))[0] || null;
        if (!latestDateKey) {
            setSelectedStudentHistoryDate(null);
            return;
        }
        const [year, month, day] = latestDateKey.split("-").map(Number);
        const latestDate = new Date(year, month - 1, day);
        setSelectedStudentHistoryDate(latestDate);
        setStudentHistoryCalendarMonth(new Date(year, month - 1, 1));
        if (tab === "attendance") attendanceAutoSelectionRef.current = true;
    };
    const visibleStudentPermissionsList = selectedStudentHistoryDateKey
        ? studentPermissionsList.filter(record => getStudentHistoryRecordDateKey(record) === selectedStudentHistoryDateKey)
        : studentPermissionsList;
    const visibleStudentHomeLeaves = selectedStudentHistoryDateKey
        ? studentHomeLeaves.filter(record => getStudentHistoryRecordDateKey(record) === selectedStudentHistoryDateKey).slice(0, 1)
        : studentHomeLeaves.slice(0, 1);
    const visibleStudentGatePasses = selectedStudentHistoryDateKey
        ? studentGatePasses.filter(record => getStudentHistoryRecordDateKey(record) === selectedStudentHistoryDateKey).slice(0, 1)
        : studentGatePasses.slice(0, 1);
    const visibleStudentAttendanceHistory = selectedStudentHistoryDateKey
        ? attendanceHistory.filter(record => getStudentHistoryRecordDateKey(record) === selectedStudentHistoryDateKey)
        : [];
    const studentHistoryMarkerClass = studentHistoryTab === "permissions"
        ? "bg-blue-500"
        : studentHistoryTab === "home_leave"
            ? "bg-amber-400"
            : studentHistoryTab === "attendance"
                ? "bg-emerald-500"
                : "bg-emerald-500";
    const isParentAttendanceCalendar = isParentView && studentHistoryTab === "attendance";

    useEffect(() => {
        if (!isParentView || studentHistoryTab !== "attendance" || attendanceAutoSelectionRef.current || selectedStudentHistoryDate || attendanceHistory.length === 0) return;
        const latestDateKey = attendanceHistory
            .map(getStudentHistoryRecordDateKey)
            .filter((dateKey): dateKey is string => !!dateKey)
            .sort((left, right) => right.localeCompare(left))[0];
        if (!latestDateKey) return;
        const [year, month, day] = latestDateKey.split("-").map(Number);
        attendanceAutoSelectionRef.current = true;
        setSelectedStudentHistoryDate(new Date(year, month - 1, day));
        setStudentHistoryCalendarMonth(new Date(year, month - 1, 1));
    }, [isParentView, studentHistoryTab, selectedStudentHistoryDate, attendanceHistory]);

    // ⚡ Mobile Pull-to-Refresh & Server Auto-Sync States
    const [pullDistance, setPullDistance] = useState<number>(0);
    const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
    const touchStartYRef = useRef<number>(0);
    const isPullingRef = useRef<boolean>(false);



    const fetchStudentHistoryData = useCallback(async () => {
        if (!studentProfile) return;
        const studentId = studentProfile._id || (studentProfile as any).id;
        const regId = studentProfile.registrationId;
        const studentEmail = studentProfile.email;

        // Only display skeleton loader if no records are in memory yet
        setStudentPermissionsList(prev => {
            if (prev.length === 0) {
                setStudentHomeLeaves(hlPrev => {
                    if (hlPrev.length === 0) setIsLoadingStudentHistory(true);
                    return hlPrev;
                });
            }
            return prev;
        });

        try {
            const gpQuery = new URLSearchParams();
            if (studentId) gpQuery.set("studentId", String(studentId));
            if (regId) gpQuery.set("registrationId", regId);
            if (studentEmail) gpQuery.set("email", studentEmail);
            gpQuery.set("limit", "1000");
            gpQuery.set("populate", "false");

            const permQuery = new URLSearchParams();
            if (studentId) permQuery.set("studentId", String(studentId));
            if (regId) permQuery.set("registrationId", regId);
            if (studentEmail) permQuery.set("email", studentEmail);
            permQuery.set("limit", "500");

            const studentAuthHeaders: Record<string, string> = {
                "x-user-type": "student",
                ...(studentEmail ? { "x-student-email": studentEmail } : {}),
                ...(studentId ? { "x-student-id": String(studentId) } : {}),
                ...(regId ? { "x-registration-id": String(regId) } : {})
            };

            const [gpRes, permRes] = await Promise.allSettled([
                fetch(`/api/getpass/history?${gpQuery.toString()}${getTenantParam(false)}&_t=${Date.now()}`, { 
                    cache: 'no-store',
                    headers: { 'Cache-Control': 'no-cache, no-store', 'Pragma': 'no-cache', ...studentAuthHeaders } 
                }).then(r => (r.ok ? r.json() : null)),
                fetch(`/api/permissions?${permQuery.toString()}${getTenantParam(false)}&_t=${Date.now()}`, { 
                    cache: 'no-store',
                    headers: { 'Cache-Control': 'no-cache, no-store', 'Pragma': 'no-cache', ...studentAuthHeaders } 
                }).then(r => (r.ok ? r.json() : null)),
            ]);

            const gpRecords: any[] = (gpRes.status === "fulfilled" && Array.isArray(gpRes.value?.records)) 
                ? gpRes.value.records 
                : ((gpRes.status === "fulfilled" && Array.isArray(gpRes.value?.getpasses)) ? gpRes.value.getpasses : []);
            // Reuse this single lightweight history response for the calendar tab too (no duplicate fetch!)
            if (gpRes.status === "fulfilled" && gpRes.value?.success && Array.isArray(gpRecords)) {
                setGatePasses(gpRecords);
                try {
                    const cacheKey = `cached_gatepasses_${studentId || regId}`;
                    localStorage.setItem(cacheKey, JSON.stringify(gpRecords));
                } catch {}
            }
            const permData = permRes.status === "fulfilled" 
                ? (permRes.value?.permissions || permRes.value?.records || []) 
                : [];
            const permRecords: any[] = Array.isArray(permData) ? permData : [];

            // 1. ALL OFFICIAL PERMISSION RECORDS (Tab 1)
            // Fresh server records (permRecords) MUST override stale in-memory state (initialPerms)
            const initialPerms = Array.isArray(permissionsRef.current) ? permissionsRef.current : [];
            const combinedAllPerms = [...initialPerms, ...permRecords];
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
                            parentConsentUrl: consentVideo || p.parentConsentUrl || existing.parentConsentUrl,
                            parentStatus: p.parentStatus !== undefined ? p.parentStatus : existing.parentStatus,
                            wardenStatus: p.wardenStatus !== undefined ? p.wardenStatus : existing.wardenStatus,
                            deanStatus: p.deanStatus !== undefined ? p.deanStatus : existing.deanStatus,
                            status: p.status !== undefined ? p.status : existing.status
                        });
                    }
                }
            });
            const sortedPermsList = Array.from(uniquePermsMap.values()).sort((a, b) => {
                const dateA = new Date(a.fromDateTime || a.createdAt || 0).getTime();
                const dateB = new Date(b.fromDateTime || b.createdAt || 0).getTime();
                return dateB - dateA;
            });
            setStudentPermissionsList(sortedPermsList);

            // 2. HOME-LEAVE RECORDS (Tab 2) - 1-to-1 Mapping between Permissions and Gate Movements
            const leavePerms = sortedPermsList.filter((p: any) => {
                const rType = String(p.requestType || '').toLowerCase();
                return rType === 'leave' || rType === 'home-leave' || rType === 'home' || rType === 'home_leave' || rType === 'hleave' || rType === 'short_leave' || rType === 'short-leave' || rType === 'short' || rType === 'sleave';
            });

            const leavePasses = gpRecords.filter((gp: any) => {
                const pType = String(gp.type || '').toLowerCase();
                return pType === 'leave' || pType === 'home-leave' || pType === 'home' || pType === 'hleave' || pType === 'home_leave' || pType === 'short-leave' || pType === 'short_leave' || pType.includes('short') || pType === 'sleave';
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
                    if (gpPermId && (String(gpPermId) === pIdStr)) return true;
                    return false;
                }) || leavePasses.find((gp: any) => {
                    const gpId = String(gp.id || gp._id);
                    if (matchedGpIdSet.has(gpId)) return false;
                    const gpPermId = gp.permissionId || gp.permission_id;
                    if (gpPermId) return false;
                    const pStart = new Date(p.fromDateTime).getTime();
                    const gpOut = new Date(gp.checkOutTime || gp.createdAt).getTime();
                    if (pStart > 0 && gpOut > 0) {
                        return Math.abs(gpOut - pStart) <= 24 * 60 * 60 * 1000;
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
            setStudentHomeLeaves(combinedHomeLeaves);

            // 3. GATE-PASS RECORDS (Tab 3) - All Campus Outings & Gate Movements
            const outingPasses = gpRecords.filter((gp: any) => {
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
            setStudentGatePasses(combinedGatePasses);
        } catch (err) {
            console.error("Error fetching student history data:", err);
        } finally {
            setIsLoadingStudentHistory(false);
        }
    }, [studentProfile?._id, (studentProfile as any)?.id, studentProfile?.registrationId, studentProfile?.email]);

    // Outing Calendar Helpers and Fetch Logic
    const monthNames = [
        "January", "February", "March", "April", "May", "June",
        "July", "August", "September", "October", "November", "December"
    ];

    const fetchGatePassHistory = async (isFullHistory = false) => {
        const studentId = studentProfile?._id || (studentProfile as any)?.id;
        const regId = studentProfile?.registrationId;
        const studentEmail = studentProfile?.email;
        if (!studentId && !regId) return;

        const cacheKey = `cached_gatepasses_${studentId || regId}`;

        // ⚡ INSTANT 0ms LOAD FROM LOCAL CACHE
        let hasLocalCache = false;
        try {
            const cachedPassesStr = localStorage.getItem(cacheKey);
            if (cachedPassesStr) {
                const cachedPasses = JSON.parse(cachedPassesStr);
                if (Array.isArray(cachedPasses) && cachedPasses.length > 0) {
                    setGatePasses(cachedPasses);
                    hasLocalCache = true;
                    console.log("⚡ [PWA Cache] Gatepasses loaded instantly from local device storage!");
                }
            }
        } catch (e) {
            console.error("Failed to parse cached gatepasses:", e);
        }

        // If local cache exists and this is not a manual refresh/modal open, avoid server request
        if (hasLocalCache && !isFullHistory) {
            setLoadingGatePasses(false);
            return;
        }

        setLoadingGatePasses(true);
        try {
            const limit = 1000;
            const queryParams = new URLSearchParams();
            if (studentId) queryParams.set("studentId", String(studentId));
            if (regId) queryParams.set("registrationId", regId);
            if (studentEmail) queryParams.set("email", studentEmail);
            queryParams.set("limit", String(limit));
            queryParams.set("populate", "false");

            const res = await fetch(`/api/getpass/history?${queryParams.toString()}${getTenantParam(false)}&_t=${Date.now()}`, {
                cache: 'no-store',
                headers: { 'Cache-Control': 'no-cache, no-store', 'Pragma': 'no-cache' }
            });
            if (res.ok) {
                const data = await res.json();
                if (data.success && Array.isArray(data.records)) {
                    setGatePasses(data.records);
                    // ⚡ SAVE TO LOCAL STORAGE FOR OFFLINE / INSTANT 0ms RE-LOAD
                    try {
                        localStorage.setItem(cacheKey, JSON.stringify(data.records));
                    } catch (e) {}
                }
            }
        } catch (error) {
            console.warn("Gatepass history is temporarily unavailable:", error);
            // Retain cached data on network error
        } finally {
            setLoadingGatePasses(false);
        }
    };

    useEffect(() => {
        const studentKey = String(studentProfile?._id || (studentProfile as any)?.id || studentProfile?.registrationId || "");
        if (!showPermissionsHistory) {
            modalOpenFetchedKeyRef.current = null;
            return;
        }
        if (!studentKey || modalOpenFetchedKeyRef.current === studentKey) {
            return;
        }
        modalOpenFetchedKeyRef.current = studentKey;
        // Hydrate calendar instantly from localStorage cache (0ms), then run ONE single lightweight history+permissions fetch
        try {
            const cachedPassesStr = localStorage.getItem(`cached_gatepasses_${studentKey}`);
            if (cachedPassesStr) {
                const cachedPasses = JSON.parse(cachedPassesStr);
                if (Array.isArray(cachedPasses) && cachedPasses.length > 0) {
                    setGatePasses(cachedPasses);
                }
            }
        } catch {}
        fetchStudentHistoryData();
    }, [showPermissionsHistory, studentProfile?._id, (studentProfile as any)?.id, studentProfile?.registrationId, fetchStudentHistoryData]);

    const parseGatePassTime = (timeVal: any, dateVal?: any): Date | null => {
        if (!timeVal && !dateVal) return null;
        if (timeVal) {
            const parsed = new Date(timeVal);
            if (!isNaN(parsed.getTime())) return parsed;
        }
        if (dateVal) {
            const dateStr = String(dateVal).trim();
            const dateParts = dateStr.split(/[-/]/);
            if (dateParts.length === 3) {
                let day = parseInt(dateParts[0]);
                let month = parseInt(dateParts[1]) - 1;
                let year = parseInt(dateParts[2]);
                if (dateParts[0].length === 4) {
                    year = parseInt(dateParts[0]);
                    month = parseInt(dateParts[1]) - 1;
                    day = parseInt(dateParts[2]);
                }
                const timeStr = String(timeVal || '00:00:00');
                const timeParts = timeStr.split(':');
                const hour = timeParts[0] ? parseInt(timeParts[0]) : 0;
                const minute = timeParts[1] ? parseInt(timeParts[1]) : 0;
                const second = timeParts[2] ? parseInt(timeParts[2]) : 0;
                const parsed = new Date(year, month, day, hour, minute, second);
                if (!isNaN(parsed.getTime())) return parsed;
            }
        }
        return null;
    };

    const doesPassMatchDate = (pass: any, date: Date): boolean => {
        if (!pass || !date) return false;

        const dayStart = new Date(date);
        dayStart.setHours(0, 0, 0, 0);
        const dayEnd = new Date(date);
        dayEnd.setHours(23, 59, 59, 999);

        // 1. Check formatted date strings match (DD-MM-YYYY, YYYY-MM-DD, DD/MM/YYYY)
        const d = String(date.getDate()).padStart(2, '0');
        const m = String(date.getMonth() + 1).padStart(2, '0');
        const y = String(date.getFullYear());
        const ddmmyyyy = `${d}-${m}-${y}`;
        const yyyymmdd = `${y}-${m}-${d}`;
        const slashDdmmyyyy = `${d}/${m}/${y}`;

        if (pass.checkOutISTDate && (
            pass.checkOutISTDate === ddmmyyyy || 
            pass.checkOutISTDate === yyyymmdd || 
            pass.checkOutISTDate === slashDdmmyyyy
        )) {
            return true;
        }

        if (pass.checkInISTDate && (
            pass.checkInISTDate === ddmmyyyy || 
            pass.checkInISTDate === yyyymmdd || 
            pass.checkInISTDate === slashDdmmyyyy
        )) {
            return true;
        }

        // 2. Timestamp overlap match
        const outTime = parseGatePassTime(pass.checkOutTime, pass.checkOutISTDate);
        const inTime = pass.checkInTime 
            ? parseGatePassTime(pass.checkInTime, pass.checkInISTDate) 
            : (pass.status === 'out' ? new Date() : outTime);

        if (outTime && inTime) {
            return outTime <= dayEnd && inTime >= dayStart;
        } else if (outTime) {
            return outTime <= dayEnd && outTime >= dayStart;
        }

        return false;
    };

    const getDayOutingStatus = (date: Date) => {
        const dayStart = new Date(date);
        dayStart.setHours(0, 0, 0, 0);
        
        const dayEnd = new Date(date);
        dayEnd.setHours(23, 59, 59, 999);

        let isWholeDayOut = false;
        let isPartialOut = false;
        let hasOverlappingPass = false;

        for (const pass of gatePasses) {
            const matches = doesPassMatchDate(pass, date);
            if (matches) {
                hasOverlappingPass = true;
                const outTime = parseGatePassTime(pass.checkOutTime, pass.checkOutISTDate);
                const inTime = pass.checkInTime 
                    ? parseGatePassTime(pass.checkInTime, pass.checkInISTDate) 
                    : new Date();

                if (outTime && inTime && outTime <= dayStart && inTime >= dayEnd) {
                    isWholeDayOut = true;
                } else {
                    isPartialOut = true;
                }
            }
        }

        if (isWholeDayOut) return 'red';
        if (hasOverlappingPass) return 'orange';
        return 'green';
    };

    const getOverlappingGatePasses = (date: Date) => {
        return gatePasses.filter(pass => doesPassMatchDate(pass, date));
    };

    const getDaysInMonth = (date: Date) => {
        const year = date.getFullYear();
        const month = date.getMonth();
        
        const firstDayOfMonth = new Date(year, month, 1);
        const lastDayOfMonth = new Date(year, month + 1, 0);
        
        const daysInMonth = lastDayOfMonth.getDate();
        const startDayOfWeek = firstDayOfMonth.getDay();
        
        const calendarCells: { date: Date | null; isCurrentMonth: boolean }[] = [];
        
        const prevMonthLastDay = new Date(year, month, 0).getDate();
        for (let i = startDayOfWeek - 1; i >= 0; i--) {
            calendarCells.push({
                date: new Date(year, month - 1, prevMonthLastDay - i),
                isCurrentMonth: false
            });
        }
        
        for (let i = 1; i <= daysInMonth; i++) {
            calendarCells.push({
                date: new Date(year, month, i),
                isCurrentMonth: true
            });
        }
        
        const totalCells = 42;
        const nextMonthPadding = totalCells - calendarCells.length;
        for (let i = 1; i <= nextMonthPadding; i++) {
            calendarCells.push({
                date: new Date(year, month + 1, i),
                isCurrentMonth: false
            });
        }
        
        return calendarCells;
    };


  return {
    studentHistoryTab,
    setStudentHistoryTab,
    studentPermissionsList,
    setStudentPermissionsList,
    studentHomeLeaves,
    setStudentHomeLeaves,
    studentGatePasses,
    setStudentGatePasses,
    gatePasses,
    setGatePasses,
    isLoadingStudentHistory,
    setIsLoadingStudentHistory,
    studentHistoryCalendarMonth,
    setStudentHistoryCalendarMonth,
    selectedStudentHistoryDate,
    setSelectedStudentHistoryDate,
    attendanceAutoSelectionRef,
    getStudentHistoryDateKey,
    getStudentHistoryRecordDateKey,
    activeStudentHistoryRecords,
    selectedStudentHistoryDateKey,
    getStudentHistoryRecordsForDate,
    selectStudentHistoryTab,
    visibleStudentPermissionsList,
    visibleStudentHomeLeaves,
    visibleStudentGatePasses,
    visibleStudentAttendanceHistory,
    studentHistoryMarkerClass,
    isParentAttendanceCalendar,
    activeHistoryTab,
    setActiveHistoryTab,
    calendarMonth,
    setCalendarMonth,
    selectedCalendarDay,
    setSelectedCalendarDay,
    loadingGatePasses,
    setLoadingGatePasses,
    fetchGatePassHistory,
    handleCalendarTouchStart,
    handleCalendarTouchMove,
    handleCalendarTouchEnd,
    getDayOutingStatus,
    getOverlappingGatePasses,
    monthNames,
    getDaysInMonth,
    fetchStudentHistoryData,
  };
}
