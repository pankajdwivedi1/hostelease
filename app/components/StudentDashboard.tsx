"use client";

import { useState, useEffect, useMemo, useRef, useCallback } from "react";
import dynamic from "next/dynamic";
import { useRouter, useSearchParams } from "next/navigation";
import { onAuthStateChanged, signOut as firebaseSignOut } from "firebase/auth";
import { auth as firebaseAuth } from "@/lib/firebase";
import Barcode from "react-barcode";
import * as faceMatching from "@/lib/faceMatching";
import {
    saveBiometricDescriptor,
    getBiometricDescriptor,
    verifyFaceLocally
} from "@/lib/biometricVault";
import { showToast, showConfirm } from "@/lib/toast";
import { withClientTenantParam } from "@/lib/localFaceGallery";
import { getSharedBootstrap } from "@/lib/clientBootstrap";
import { extractFivePointsFrom68 } from "@/lib/clientArcFace";
import { getSharedStudentSync } from "@/lib/clientStudentSync";
import StudentAttendanceActionSection from "./StudentAttendanceActionSection";
import StudentDesktopSidebar from "./StudentDesktopSidebar";
import StudentLatestStatusCard from "./StudentLatestStatusCard";
import StudentHomeInfoSection from "./StudentHomeInfoSection";
import BirthdayCelebration from "./BirthdayCelebration";
import { useStudentHistory } from "@/lib/useStudentHistory";
import { registerPushNotifications } from "@/lib/pushRegister";
import { validateShortLeaveDuration } from "@/lib/leaveRules";
import {
    resolveConsentVideoSrc,
    useParentConsentVideoPrefetch,
} from "@/lib/parentConsentVideo";
import { getInstallationId } from "@/lib/installationId";
import { formatToDDMMYYYY, formatDateDDMMYYYY, formatDateTimeDDMMYYYY } from "@/lib/dateFormat";
import { generateUndertakingPDF } from "@/lib/undertakingPdfGenerator";
import {
    getHardwareGpsLocation,
    getHardwareWifiInfo,
    isAndroidNativeApp,
} from "@/lib/hardwarePlugin";
import { isErpField, resolveCollegeAndErpPrefix, validateErpId } from "@/lib/erpValidation";

const StudentDeviceRegistrationModal = dynamic(() => import("./StudentDialogs").then((m) => m.StudentDeviceRegistrationModal), { ssr: false });
const StudentNotificationModal = dynamic(() => import("./StudentDialogs").then((m) => m.StudentNotificationModal), { ssr: false });
const StudentPaymentModal = dynamic(() => import("./StudentDialogs").then((m) => m.StudentPaymentModal), { ssr: false });
const StudentEditLeaveModal = dynamic(() => import("./StudentDialogs").then((m) => m.StudentEditLeaveModal), { ssr: false });
const StudentUndertakingModal = dynamic(() => import("./StudentDialogs").then((m) => m.StudentUndertakingModal), { ssr: false });
const StudentFaceVerificationModal = dynamic(() => import("./StudentFaceVerificationModal"), { ssr: false });
const StudentEnforcementOverlays = dynamic(() => import("./StudentEnforcementOverlays"), { ssr: false });
const StudentFeeDetailsModal = dynamic(() => import("./StudentFeeDetailsModal"), { ssr: false });
const StudentProfileView = dynamic(() => import("./StudentProfileView"), { ssr: false });
const StudentFieldEnforcementModal = dynamic(() => import("./StudentFieldEnforcementModal"), { ssr: false });
const StudentPermissionsHistoryModal = dynamic(() => import("./StudentPermissionsHistoryModal"), { ssr: false });
const ParentConsentVideoModal = dynamic(() => import("./ParentConsentVideoModal"), { ssr: false });
const LiveFaceCaptureModal = dynamic(() => import("./LiveFaceCaptureModal"), { ssr: false });
const VideoCallButton = dynamic(() => import("@/components/video-call/VideoCallButton"), { ssr: false });

import {
    Permission,
    StudentProfile,
    HostelLocation,
    formatPermDate,
    getPermDurationStr,
    DEFAULT_UNDERTAKING_TEXT,
    parseWardenInfo,
    HOME_LEAVE_REASONS,
    SHORT_LEAVE_REASONS,
    formatGateDisplayName,
} from "@/lib/studentDashboardHelpers";

export default function StudentDashboard({ initialData, isParentView = false, hasMultipleSiblings = false }: { initialData?: any; isParentView?: boolean; hasMultipleSiblings?: boolean }) {
    const router = useRouter();
    const searchParams = useSearchParams();
    const [showRequestForm, setShowRequestForm] = useState(false);
    const [showProfile, setShowProfile] = useState(false);
    const [showUndertakingModal, setShowUndertakingModal] = useState(false);
    const [showPermissionsHistory, setShowPermissionsHistory] = useState(false);
    const [showAttendanceHistory, setShowAttendanceHistory] = useState(false);
    const [attendanceHistory, setAttendanceHistory] = useState<any[]>([]);
    const [isLoadingAttendanceHistory, setIsLoadingAttendanceHistory] = useState(false);
    const [showFeeDetailsModal, setShowFeeDetailsModal] = useState(false);
    const [showDeviceRegistration, setShowDeviceRegistration] = useState(false);
    const [fromDateTime, setFromDateTime] = useState("");
    const [toDateTime, setToDateTime] = useState("");
    const [reason, setReason] = useState("");
    const [leaveReasonCategory, setLeaveReasonCategory] = useState("");
    const [customLeaveReason, setCustomLeaveReason] = useState("");
    const [highlightLocation, setHighlightLocation] = useState(false);
    const [requestType, setRequestType] = useState<"outing" | "leave" | "short_leave">("leave");
    const [studentProfile, setStudentProfile] = useState<StudentProfile | null>(initialData || null);
    const studentProfileRef = useRef<StudentProfile | null>(studentProfile);
    studentProfileRef.current = studentProfile;
    const [isFullProfileLoaded, setIsFullProfileLoaded] = useState(!!initialData?.collegeName || !!initialData?.joiningDate);
    const [permissions, setPermissions] = useState<Permission[]>(() => {
        if (typeof window !== "undefined") {
            try {
                const cached = localStorage.getItem("cachedStudentPermissions");
                if (cached) {
                    const parsed = JSON.parse(cached);
                    if (Array.isArray(parsed) && parsed.length > 0) return parsed;
                }
            } catch (e) {}
        }
        return [];
    });
    const consentVideoUrls = useMemo(
        () => permissions.map((p) => p.parentConsentUrl),
        [permissions]
    );
    const { prefetchedVideoUrls, prefetchVideo } =
        useParentConsentVideoPrefetch(consentVideoUrls);

    const [mobileProfileTab, setMobileProfileTab] = useState<'academic' | 'family' | 'personal'>('academic');
    const [serverHostelConfigs, setServerHostelConfigs] = useState<any[]>([]);

    // ⚡ REQUEST DEDUPLICATION & FOCUS THROTTLE REFS
    const settingsCacheRef = useRef<{ data: any; ts: number } | null>(null);
    const [settingsVersion, setSettingsVersion] = useState(0);
    const lastFocusSyncRef = useRef<number>(0);

    const wardenContactInfo = useMemo(() => {
        const p = (studentProfile as any) || {};
        const rawGender = String(p.gender || p.sex || p.dynamicFields?.gender || p.dynamicFields?.sex || "").trim().toLowerCase();
        const isMale = rawGender.startsWith('m') || rawGender === 'male' || rawGender.includes('boy') || rawGender.includes('man');
        const isFemale = !isMale && (rawGender.startsWith('f') || rawGender === 'female' || rawGender.includes('girl') || rawGender.includes('woman'));
        const hostel = String(p.hostelName || "").toLowerCase().trim();

        // 1. If explicit warden name/phone is in studentProfile
        if (p.wardenName && (p.wardenPhone || p.wardenNumber)) {
            return {
                name: String(p.wardenName).trim(),
                phone: String(p.wardenPhone || p.wardenNumber).trim(),
                designation: `Hostel Warden (${p.hostelName || 'Hostel'})`
            };
        }

        // 2. Check live server hostel configs (from admin hostel management panel)
        if (Array.isArray(serverHostelConfigs) && serverHostelConfigs.length > 0) {
            const matched = serverHostelConfigs.find((h: any) => {
                const hName = String(h.name || '').toLowerCase().trim();
                return hName === hostel || (hostel && (hName.includes(hostel) || hostel.includes(hName)));
            });

            if (matched && matched.wardenUsername) {
                const parsed = parseWardenInfo(matched.wardenUsername);
                if (parsed && parsed.phone) {
                    return {
                        name: parsed.name,
                        phone: parsed.phone,
                        designation: `Hostel Warden (${matched.name || p.hostelName || 'Hostel'})`
                    };
                }
            }
        }

        // 3. No hardcoded staff fallbacks for other campuses
        return {
            name: "Hostel Warden",
            phone: p.wardenPhone || p.wardenNumber || "",
            designation: `Hostel Warden (${p.hostelName || 'Hostel'})`
        };
    }, [studentProfile, serverHostelConfigs]);

    const wardenContactPhone = wardenContactInfo.phone;

    const deanContactInfo = useMemo(() => {
        const p = (studentProfile as any) || {};
        const cachedSettings = settingsCacheRef.current?.data || {};
        const bankDetails = cachedSettings?.universityBankDetails || {};
        return {
            name: cachedSettings?.deanName || bankDetails?.deanName || bankDetails?.contactName || p.deanName || "Dean Hostel",
            phone: cachedSettings?.deanPhone || bankDetails?.deanPhone || bankDetails?.contactPhone || p.deanPhone || p.deanNumber || "",
            email: cachedSettings?.deanEmail || bankDetails?.deanEmail || bankDetails?.email || p.deanEmail || "",
            designation: "Dean Hostel"
        };
    }, [studentProfile, serverHostelConfigs, settingsVersion]);

    const deanContactPhone = deanContactInfo.phone;

    const displayHostelId = useMemo(() => {
        const p = (studentProfile as any) || {};
        const rawReg = String(p.registrationId || "").trim();
        const isGuest = !rawReg || rawReg.toUpperCase().includes('GUEST') || rawReg.toUpperCase() === 'SEC';

        const rawGender = String(p.gender || p.sex || p.dynamicFields?.gender || p.dynamicFields?.sex || "").trim().toLowerCase();
        const isFemale = rawGender.startsWith('f') || rawGender === 'female' || rawGender.includes('girl') || rawGender.includes('woman') ||
                         String(p.hostelName || p.hostel || '').toLowerCase().includes('girls') ||
                         String(p.hostelName || p.hostel || '').toLowerCase().includes('gangotri') ||
                         String(p.hostelName || p.hostel || '').toLowerCase().includes('gaytri') ||
                         String(p.hostelName || p.hostel || '').toLowerCase().includes('gayatri');

        if (!isGuest) {
            const clean = rawReg.replace(/^hostel[e|a]z?e[\s-_]*id[\s-_]*/i, "").trim();
            return `Hosteleaze ID-${clean}`;
        }
        return `Hosteleaze ID-${isFemale ? 'GIRLS-0001' : 'BOYS-0001'}`;
    }, [studentProfile]);

    // Early fetch of server hostel configs scoped by active tenant (Cached)
    useEffect(() => {
        const activeTenant = (
            searchParams.get('tenant') ||
            (typeof window !== 'undefined' ? (localStorage.getItem('lastTenantSlug') || localStorage.getItem('savedTenantSlug') || localStorage.getItem('tenantSlug')) : '') ||
            ''
        ).trim().toLowerCase();
        const hostelCacheKey = `cached_server_hostels_${activeTenant || 'default'}`;

        if (typeof window !== 'undefined') {
            try {
                const cached = localStorage.getItem(hostelCacheKey);
                if (cached) {
                    const parsed = JSON.parse(cached);
                    if (Array.isArray(parsed) && parsed.length > 0) {
                        setServerHostelConfigs(parsed);
                        return;
                    }
                }
            } catch {}
        }
        fetch(`/api/hostels${activeTenant ? `?tenant=${encodeURIComponent(activeTenant)}` : ''}`, { cache: 'no-store' })
            .then(res => res.ok ? res.json() : null)
            .then(data => {
                if (data?.hostels && Array.isArray(data.hostels)) {
                    setServerHostelConfigs(data.hostels);
                    try { localStorage.setItem(hostelCacheKey, JSON.stringify(data.hostels)); } catch {}
                }
            })
            .catch(() => {});
    }, []);

    const getFormattedUndertaking = useCallback(() => {
        const rawText = settingsCacheRef.current?.data?.undertakingText || DEFAULT_UNDERTAKING_TEXT;
        
        const p = (studentProfile as any) || {};
        const rawGender = String(p.gender || p.sex || p.dynamicFields?.gender || p.dynamicFields?.sex || "").trim().toLowerCase();
        const isMale = rawGender.startsWith('m') || rawGender === 'male' || rawGender.includes('boy') || rawGender.includes('man');
        const isFemale = !isMale && (rawGender.startsWith('f') || rawGender === 'female' || rawGender.includes('girl') || rawGender.includes('woman'));
        
        let parentRelation = "S/o";
        if (isFemale) {
            parentRelation = "D/o";
        } else if (isMale) {
            parentRelation = "S/o";
        } else {
            // Only if gender is completely missing from profile, check hostel name as fallback
            const h = String(p.hostelName || "").toLowerCase();
            if (h.includes('gangotri') || h.includes('gaytri') || h.includes('gayatri') || h.includes('girls')) {
                parentRelation = "D/o";
            } else {
                parentRelation = "S/o";
            }
        }

        const resolvedName = p.name || p.fullName || "Student";
        const resolvedParent = p.fatherName || p.motherName || "Parent / Guardian";
        const resolvedCollege = p.collegeName || p.tenant?.name || "Campus";
        let resolvedEmail = p.email || "";
        if (!resolvedEmail && p.dynamicFields) {
            for (const [k, v] of Object.entries(p.dynamicFields)) {
                if (typeof v === 'string' && v.includes('@') && v.includes('.')) {
                    resolvedEmail = v;
                    break;
                }
            }
        }
        const resolvedPhone = p.phoneNumber || p.phone || p.studentPhone || "N/A";
        const resolvedDate = p.joiningDate ? formatDateDDMMYYYY(p.joiningDate) : formatDateDDMMYYYY(new Date());
        const resolvedPlace = p.permanentAddress || p.homeState || "Campus Hostel";

        let formatted = rawText
            .replace(/{name}/g, resolvedName)
            .replace(/{parent}/g, resolvedParent)
            .replace(/{college}/g, resolvedCollege)
            .replace(/{email}/g, resolvedEmail || "N/A")
            .replace(/{phone}/g, resolvedPhone)
            .replace(/{date}/g, resolvedDate)
            .replace(/{place}/g, resolvedPlace)
            .replace(/{address}/g, resolvedPlace)
            .replace(/S\/o\s*[\/\\]\s*D\/o/gi, parentRelation)
            .replace(/S\/o\s+or\s+D\/o/gi, parentRelation);

        // Respective Warden & Dean contact lines (only show configured phone/email)
        const assignedWardenLine = wardenContactInfo.phone
            ? `${wardenContactInfo.name} - ${wardenContactInfo.designation} Mob no: ${wardenContactInfo.phone}`
            : `${wardenContactInfo.name} - ${wardenContactInfo.designation}`;
        const deanContactParts = [
            `${deanContactInfo.name} (${deanContactInfo.designation})${deanContactInfo.phone ? ` Mob no: ${deanContactInfo.phone}` : ""}`,
            deanContactInfo.email ? `email: ${deanContactInfo.email}` : ""
        ].filter(Boolean);
        const deanBlock = deanContactParts.join("\n");

        // Replace placeholders if present
        formatted = formatted.replace(/{dean_contact}/g, deanBlock);
        formatted = formatted.replace(/{warden_contact}/g, assignedWardenLine);

        // Remove any horizontal divider lines (e.g. ─────, -----, _____), preventing harsh black lines & mobile overflow
        formatted = formatted.replace(/\r?\n\s*[─\-_—=]{5,}\s*\r?\n/g, '\n\n').replace(/^[─\-_—=]{5,}$/gm, '');

        return formatted;
    }, [studentProfile, wardenContactInfo, deanContactInfo, settingsVersion]);

    const [loading, setLoading] = useState(!initialData);
    const [submitting, setSubmitting] = useState(false);
    const [checkingIn, setCheckingIn] = useState(false);
    const [isAtHostel, setIsAtHostel] = useState(false);
    const [isLocationChecking, setIsLocationChecking] = useState(false);
    const [isRegisteringDevice, setIsRegisteringDevice] = useState(false);
    const [isAttendanceMarked, setIsAttendanceMarked] = useState(false);
    const [isMarkingAttendance, setIsMarkingAttendance] = useState(false);
    const [isOnCampusWifi, setIsOnCampusWifi] = useState<boolean | null>(null); // null = checking, true = on campus wifi, false = not on wifi
    const [attendanceWindow, setAttendanceWindow] = useState({ start: "21:00", end: "22:00" });
    const [enableVideoVoiceCall, setEnableVideoVoiceCall] = useState(true);

    const [showSoundBanner, setShowSoundBanner] = useState(false);
    useEffect(() => {
        if (typeof window !== "undefined" && isParentView) {
            const dismissed = localStorage.getItem("dismissedNotificationSoundBanner");
            if (!dismissed) {
                setShowSoundBanner(true);
            }
        }
    }, [isParentView]);

    // Helper to get tenant from URL, localStorage, or student profile
    const tenantFromUrl = searchParams.get('tenant');
    const getTenantParam = (includeQuestionMark = true) => {
        let tenant = tenantFromUrl;
        if (!tenant && typeof window !== 'undefined') {
            tenant = localStorage.getItem('lastTenantSlug') || localStorage.getItem('savedTenantSlug') || localStorage.getItem('tenantSlug');
        }
        const currentProfile = studentProfileRef.current;
        if (!tenant && currentProfile) {
            tenant = (currentProfile as any).tenantSlug || (currentProfile as any).tenant?.slug || (currentProfile as any).tenantId || '';
        }
        if (!tenant) return "";
        return includeQuestionMark ? `?tenant=${tenant}` : `&tenant=${tenant}`;
    };

    const [tenantLogo, setTenantLogo] = useState<string>("");
    const [tenantName, setTenantName] = useState<string>("");

    useEffect(() => {
        if (typeof window !== 'undefined') {
            const cachedLogo = localStorage.getItem("lastTenantLogo") || localStorage.getItem("tenantLogo");
            if (cachedLogo) setTenantLogo(cachedLogo);
            const cachedName = localStorage.getItem("lastTenantName") || localStorage.getItem("tenantName");
            if (cachedName) setTenantName(cachedName);
        }
        getSharedBootstrap(tenantFromUrl || undefined)
            .then(boot => {
                const logo = boot?.tenant?.logo;
                const name = boot?.tenant?.name;
                if (logo) {
                    setTenantLogo(logo);
                    if (typeof window !== 'undefined') {
                        try {
                            localStorage.setItem("lastTenantLogo", logo);
                        } catch (e) {}
                    }
                }
                if (name) {
                    setTenantName(name);
                    if (typeof window !== 'undefined') {
                        try {
                            localStorage.setItem("lastTenantName", name);
                        } catch (e) {}
                    }
                }
            })
            .catch(() => {});
    }, [(studentProfile as any)?.tenantId, studentProfile?.collegeName]);

    const fetchAttendanceHistory = async () => {
        if (!studentProfile) return;
        setIsLoadingAttendanceHistory(true);
        try {
            const res = await fetch(`/api/students/attendance/history?studentId=${studentProfile._id}${getTenantParam(false)}`);
            if (res.ok) {
                const data = await res.json();
                setAttendanceHistory(data.history || []);
            } else {
                showToast("Failed to fetch attendance history.", "error");
            }
        } catch (error) {
            console.error("Failed to fetch attendance history", error);
            showToast("Failed to fetch attendance history.", "error");
        } finally {
            setIsLoadingAttendanceHistory(false);
        }
    };

    useEffect(() => {
        if (showPermissionsHistory && attendanceHistory.length === 0) {
            fetchAttendanceHistory();
        }
    }, [showPermissionsHistory, studentProfile]);

    // 📶 Auto-check Campus WiFi network status (live check on mount, tab focus & network change)
    useEffect(() => {
        let isCancelled = false;
        const checkNetwork = async (useSharedSync = false) => {
            // Skip initial mount network check if student is configured for GPS-only mode
            const attMode = studentProfile?.attendanceMode;
            if (useSharedSync && (attMode === 'gps-only' || attMode === 'gps')) {
                return;
            }
            // Hydrate from sessionStorage immediately to avoid UI flicker, then always verify live
            if (typeof window !== 'undefined') {
                try {
                    const cachedNet = sessionStorage.getItem("cached_student_network_v1");
                    if (cachedNet) {
                        const parsed = JSON.parse(cachedNet);
                        if (parsed && (Date.now() - parsed.ts < 5 * 60 * 1000) && !isCancelled) {
                            setIsOnCampusWifi(Boolean(parsed.isOnCampusWifi));
                            setIsAtHostel(Boolean(parsed.isAtHostel));
                        }
                    }
                } catch {}
            }

            try {
                const tenantParam = getTenantParam();
                // 1. Direct server check (coalesce into /api/student/sync on mount when studentId is known)
                let serverIp: string | null = null;
                let data: any = null;
                const sId = studentProfile?._id || (studentProfile as any)?.id;
                if (useSharedSync && sId) {
                    const tenantSlugVal = getTenantParam(false).replace(/^&tenant=/, "");
                    const syncData = await getSharedStudentSync(
                        {
                            studentId: String(sId),
                            firebaseUID: studentProfile?.firebaseUID || (studentProfile as any)?.firebaseUid,
                            registrationId: studentProfile?.registrationId,
                            email: studentProfile?.email,
                            hostelName: studentProfile?.hostelName,
                            tenant: tenantSlugVal ? decodeURIComponent(tenantSlugVal) : undefined,
                            updatedAt: studentProfile?.updatedAt,
                            versionCheck: Boolean(studentProfile?.updatedAt),
                        },
                        {
                            'x-user-type': 'student',
                            ...(studentProfile?.email ? { 'x-student-email': studentProfile.email } : {}),
                            'x-student-id': String(sId),
                            ...(studentProfile?.registrationId ? { 'x-registration-id': String(studentProfile.registrationId) } : {}),
                        }
                    );
                    if (syncData?.network?.ok) {
                        data = syncData.network.data;
                    }
                }
                if (!data) {
                    const res = await fetch(`/api/check-network${tenantParam}`, { cache: 'no-store' });
                    if (res.ok) {
                        data = await res.json();
                    }
                }
                if (data) {
                    serverIp = data?.ip || null;
                    if (data.success && data.isWhitelisted) {
                        if (!isCancelled) {
                            setIsOnCampusWifi(true);
                            setIsAtHostel(true);
                        }
                        try { sessionStorage.setItem("cached_student_network_v1", JSON.stringify({ isOnCampusWifi: true, isAtHostel: true, ts: Date.now() })); } catch {}
                        return;
                    }
                }

                // 2. Client-side public IP resolution fallback (2.5s timeout so 2G networks never stall)
                try {
                    const ipController = new AbortController();
                    const ipTimeout = setTimeout(() => ipController.abort(), 2500);
                    const ipRes = await fetch("https://api.ipify.org?format=json", { signal: ipController.signal });
                    clearTimeout(ipTimeout);
                    const ipData = await ipRes.json();
                    const clientIp = ipData?.ip;
                    if (clientIp && clientIp !== serverIp) {
                        const verifyRes = await fetch(`/api/check-network?ip=${encodeURIComponent(clientIp)}${getTenantParam(false)}`, { cache: 'no-store' });
                        if (verifyRes.ok) {
                            const verifyData = await verifyRes.json();
                            if (verifyData.success && verifyData.isWhitelisted) {
                                if (!isCancelled) {
                                    setIsOnCampusWifi(true);
                                    setIsAtHostel(true);
                                }
                        try { sessionStorage.setItem("cached_student_network_v1", JSON.stringify({ isOnCampusWifi: true, isAtHostel: true, ts: Date.now() })); } catch {}
                                return;
                            }
                        }
                    }
                } catch (e) {
                    // Ignore client fallback error
                }

                if (!isCancelled) {
                    setIsOnCampusWifi(false);
                }
                try { sessionStorage.setItem("cached_student_network_v1", JSON.stringify({ isOnCampusWifi: false, isAtHostel: false, ts: Date.now() })); } catch {}
            } catch (e) {
                if (!isCancelled) setIsOnCampusWifi(false);
            }
        };

        let lastCheckAt = Date.now();
        checkNetwork(true);
        const handleVisibility = () => {
            if (document.visibilityState === "visible" && Date.now() - lastCheckAt > 60000) {
                lastCheckAt = Date.now();
                checkNetwork(false);
            }
        };
        const handleOnline = () => {
            checkNetwork(false);
        };
        const handleOffline = () => {
            if (!isCancelled) setIsOnCampusWifi(false);
        };
        window.addEventListener("online", handleOnline);
        window.addEventListener("offline", handleOffline);
        document.addEventListener("visibilitychange", handleVisibility);
        return () => {
            isCancelled = true;
            window.removeEventListener("online", handleOnline);
            window.removeEventListener("offline", handleOffline);
            document.removeEventListener("visibilitychange", handleVisibility);
        };
    }, [studentProfile?._id, studentProfile?.collegeName, (studentProfile as any)?.tenantId, tenantFromUrl]);

    const getAttendanceDisplay = () => {
        if (isAttendanceMarked) {
            return { text: "✅ Present", textColor: "text-green-600", iconBg: "bg-green-100 text-green-600", iconPath: "M5 13l4 4L19 7" };
        }
        const now = new Date();
        const istTimeStr = now.toLocaleTimeString("en-GB", { timeZone: "Asia/Kolkata", hour12: false });
        const istTime = istTimeStr.substring(0, 5);
        const isPastWindow = (istTime > attendanceWindow.end) || (now.getHours() >= 0 && now.getHours() < 6);
        
        if (isPastWindow) {
            return { text: "❌ Absent", textColor: "text-red-600", iconBg: "bg-red-50 text-red-600 border border-red-100", iconPath: "M6 18L18 6M6 6l12 12" };
        }
        return { text: `🕒 Pending ${attendanceWindow.start} - ${attendanceWindow.end}`, textColor: "text-gray-700", iconBg: "bg-yellow-50 text-yellow-600 border border-yellow-100", iconPath: "M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" };
    };
    const attendanceDisplay = getAttendanceDisplay();
    type DBNotification = any;
    const [attendanceError, setAttendanceError] = useState<string | null>(null);
    const [notifications, setNotifications] = useState<DBNotification[]>([]);
    const [currentNotification, setCurrentNotification] = useState<DBNotification | null>(null);
    const [showNotifPopup, setShowNotifPopup] = useState(false);
    const [isAcknowledging, setIsAcknowledging] = useState(false);
    const [sessionDismissedIds, setSessionDismissedIds] = useState<string[]>([]);
    const incrementedNotifIdsRef = useRef<string[]>([]);
    const [isRefreshing, setIsRefreshing] = useState(false);
    const [pullDistance, setPullDistance] = useState(0);
    const touchStartYRef = useRef(0);
    const isPullingRef = useRef(false);
    const [locationVerificationResults, setLocationVerificationResults] = useState<{
        name: string;
        distance: number;
        isVerified: boolean;
        radius: number;
        lat: number;
        lng: number;
    }[]>([]);
    const [lastCheckAccuracy, setLastCheckAccuracy] = useState<number | null>(null);
    const [missingRequiredFields, setMissingRequiredFields] = useState<string[]>([]); // ⚡ NEW: Track missing fields
    const [showMandatoryUpdate, setShowMandatoryUpdate] = useState(false);
    const [mandatoryFormData, setMandatoryFormData] = useState({ dob: "", category: "", homeState: "", section: "" });
    const [updatingProfile, setUpdatingProfile] = useState(false);
    const [formBuilderConfig, setFormBuilderConfig] = useState<any[]>([]);
    const [activeConsentVideoUrl, setActiveConsentVideoUrl] = useState<string | null>(null);

    const [attendanceStep, setAttendanceStep] = useState<'idle' | 'gps' | 'accuracy' | 'saving' | 'done' | 'error' | 'face-match' | 'failed'>('idle');
    const [attendanceFailedReason, setAttendanceFailedReason] = useState<string>("");
    const [attendanceRetryCount, setAttendanceRetryCount] = useState(0);
    const [isWifiFallback, setIsWifiFallback] = useState(false);
    const [overlapRadius, setOverlapRadius] = useState(false); // ⚡ NEW
    const [prioritizeAssignedHostel, setPrioritizeAssignedHostel] = useState(false); // ⚡ NEW
    const [deviceIdState, setDeviceIdState] = useState<string>("");
    const [enforceMandatoryPush, setEnforceMandatoryPush] = useState<boolean>(false);
    const [pushPermissionStatus, setPushPermissionStatus] = useState<NotificationPermission | "unsupported">("default");
    const [isRequestingPush, setIsRequestingPush] = useState<boolean>(false);

    // ⚡ FIELD ENFORCEMENT: Dynamic blocker system driven by admin settings
    const [enforcedMissingFields, setEnforcedMissingFields] = useState<{ fieldId: string; fieldLabel: string; displayMode: string; order: number; currentValue?: string }[]>([]);
    const [enforcementConfig, setEnforcementConfig] = useState<{ notificationPriority?: string; successMessage?: string; autoCloseNotification?: boolean } | null>(null);
    const [showFieldEnforcementModal, setShowFieldEnforcementModal] = useState(false);
    const [enforcementFormData, setEnforcementFormData] = useState<Record<string, string>>({});
    const [savingEnforcementFields, setSavingEnforcementFields] = useState(false);
    const [isEnforcementLiveCaptureOpen, setIsEnforcementLiveCaptureOpen] = useState(false);
    const [enforcementPhotoVerified, setEnforcementPhotoVerified] = useState(false);

    const isPhotoEnforcementField = (f: any) => {
        const id = String(f?.fieldId || "").trim().toLowerCase();
        const label = String(f?.fieldLabel || "").trim().toLowerCase();
        return id === "profilepicture" || label === "profile photo";
    };

    // ⚡ INSTANT LIVE FIELD ENFORCEMENT CHECK: Checks live from server immediately when dashboard is opened or resumed
    const checkFieldEnforcement = useCallback(async (profileOverride?: any) => {
        const currentProfile = profileOverride || studentProfileRef.current;
        if (isParentView) {
            setShowFieldEnforcementModal(false);
            setShowMandatoryUpdate(false);
            return;
        }
        const studentId = currentProfile?._id || currentProfile?.id;
        if (!studentId) return;

        // Only pure admin accounts bypass enforcement unconditionally; GUEST-* accounts are evaluated by server (enforced when explicitly targeted by admin)
        const isPureAdmin = Boolean(
            currentProfile?.role === "admin" ||
            currentProfile?.isAdmin
        );
        if (isPureAdmin) {
            setShowFieldEnforcementModal(false);
            setShowMandatoryUpdate(false);
            return;
        }

        try {
            const reqHeaders = {
                'Cache-Control': 'no-cache, no-store, must-revalidate',
                'x-user-type': 'student',
                'x-student-id': String(studentId || ''),
                'x-student-email': String(currentProfile.email || '').toLowerCase().trim(),
                'x-registration-id': String(currentProfile.registrationId || '').toUpperCase().trim(),
            };
            const tenantSlugVal = getTenantParam(false).replace(/^&tenant=/, "");
            const syncData = await getSharedStudentSync(
                {
                    studentId: String(studentId),
                    registrationId: currentProfile?.registrationId,
                    email: currentProfile?.email,
                    hostelName: currentProfile?.hostelName,
                    tenant: tenantSlugVal ? decodeURIComponent(tenantSlugVal) : undefined,
                    updatedAt: currentProfile?.updatedAt,
                    versionCheck: Boolean(currentProfile?.updatedAt),
                },
                reqHeaders
            );
            let data: any = syncData?.blockers?.ok ? syncData.blockers.data : null;
            if (!data) {
                const blockerParams = new URLSearchParams();
                blockerParams.set("studentId", String(studentId));
                if (currentProfile?.registrationId) blockerParams.set("registrationId", String(currentProfile.registrationId));
                if (currentProfile?.email) blockerParams.set("email", String(currentProfile.email));
                const res = await fetch(`/api/student/profile-blockers?${blockerParams.toString()}${getTenantParam(false)}`, {
                    cache: 'no-store',
                    headers: reqHeaders
                });
                if (!res.ok) throw new Error('Failed to check profile blockers');
                data = await res.json();
            }

            if (data.hasBlockers && Array.isArray(data.missingFields) && data.missingFields.length > 0) {
                console.log(`[FieldEnforcement] Enforced student ${currentProfile.registrationId} has ${data.missingFields.length} active blockers`);
                setEnforcedMissingFields(data.missingFields);
                setEnforcementConfig(data.enforcement);
                setEnforcementFormData(prev => {
                    const next: Record<string, string> = {};
                    data.missingFields.forEach((f: any) => {
                        next[f.fieldId] = prev[f.fieldId] ?? "";
                    });
                    return next;
                });
                const onlyPhotoEnforced =
                    data.missingFields.length === 1 && isPhotoEnforcementField(data.missingFields[0]);
                if (onlyPhotoEnforced) {
                    // Route Profile Photo-only enforcement directly to LiveFaceCaptureModal with full anti-spoofing
                    setShowFieldEnforcementModal(false);
                    setShowMandatoryUpdate(false);
                    setShowLiveFaceRecaptureModal(true);
                } else {
                    setShowFieldEnforcementModal(true);
                    setShowMandatoryUpdate(false);
                }
            } else {
                setShowFieldEnforcementModal(false);
                setEnforcedMissingFields([]);
                setEnforcementPhotoVerified(false);
                setIsEnforcementLiveCaptureOpen(false);
            }
        } catch (e) {
                console.warn("Profile enforcement check is temporarily unavailable:", e);
        }
    }, [isParentView, tenantFromUrl]);

    // ⚡ Tab Focus & Visibility: Removed automatic background server re-checking to ensure 0 ghost requests while app is open or phone is unlocked.
    // Fresh profile enforcement is already evaluated on mount, profile load, and manual pull-to-refresh.
    const [showLiveFaceRecaptureModal, setShowLiveFaceRecaptureModal] = useState<boolean>(() => {
        if (isParentView) return false;
        const dyn = initialData?.dynamicFields;
        return Boolean(
            dyn && typeof dyn === 'object' && (
                dyn.requiresFaceRecapture ||
                dyn.dynamicFields?.requiresFaceRecapture
            ) || (initialData as any)?.requiresFaceRecapture
        );
    });

    // ⚡ Reactive Prop Sync: Whenever parent (app/page.tsx) pushes fresh student data, synchronize immediately
    useEffect(() => {
        if (initialData && !isParentView) {
            setStudentProfile(prev => prev === initialData ? prev : prev ? { ...prev, ...initialData } : initialData);
            const dyn = initialData.dynamicFields;
            const isFlagged = Boolean(
                dyn && typeof dyn === 'object' && (
                    dyn.requiresFaceRecapture ||
                    dyn.dynamicFields?.requiresFaceRecapture
                ) || (initialData as any)?.requiresFaceRecapture
            );
            setShowLiveFaceRecaptureModal(isFlagged);
            checkFieldEnforcement(initialData);
        }
    }, [initialData, isParentView, checkFieldEnforcement]);
    
    // ⚡ Student Profile History State & Handlers via useStudentHistory hook
    const studentHistory = useStudentHistory({
        studentProfile,
        isParentView,
        attendanceHistory,
        attendanceWindow,
        permissions,
        getTenantParam,
        showPermissionsHistory,
    });
    const {
        fetchStudentHistoryData,
        gatePasses,
        setGatePasses,
        studentHistoryTab,
        setStudentHistoryTab,
        studentPermissionsList,
        setStudentPermissionsList,
        studentHomeLeaves,
        setStudentHomeLeaves,
        studentGatePasses,
        setStudentGatePasses,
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
    } = studentHistory;

    // Face Matching State
    const [faceMatchProgress, setFaceMatchProgress] = useState(0);
    const [faceMatchResult, setFaceMatchResult] = useState<{
        percentage: number;
        status: 'auto-approved' | 'flagged' | 'manual-override';
        photoBlob?: Blob;
    } | null>(null);
    const [isFaceMatching, setIsFaceMatching] = useState(false);
    const [cameraActive, setCameraActive] = useState(false);
    const [isCameraReady, setIsCameraReady] = useState(false);
    const [faceMatchStep, setFaceMatchStep] = useState<'idle' | 'loading-models' | 'detecting' | 'matching' | 'success' | 'flagged' | 'error'>('idle');
    const [faceDetected, setFaceDetected] = useState(false);
    const [faceBox, setFaceBox] = useState<{ x: number, y: number, width: number, height: number } | null>(null);
    const [liveMatchScore, setLiveBiometricScore] = useState<number>(0);
    const isAnalyzingBiometricsRef = useRef<boolean>(false);
    const matchStreakRef = useRef<number>(0);
    const mismatchStreakRef = useRef<number>(0);
    const greenBoxStartTimeRef = useRef<number | null>(null);
    const detectionIntervalRef = useRef<NodeJS.Timeout | null>(null);
    const isProcessingRef = useRef<boolean>(false);
    const consecutiveFailuresRef = useRef<number>(0);
    const consecutiveSpoofCountRef = useRef<number>(0);

    const [livenessFeedback, setLivenessFeedback] = useState<string>("");
    const [yawRange, setYawRange] = useState(0);
    const [depthRange, setDepthRange] = useState(0); // ⚡ NEW: Tracking Near/Far
    const [scanHoldProgress, setScanHoldProgress] = useState<number>(0); // Real-time 0-100% distance alignment & hold progress
    const [distanceInfo, setDistanceInfo] = useState<{
        status: 'too-far' | 'too-close' | 'optimal' | 'none';
        cm: number;
        message: string;
        percent: number;
    }>({
        status: 'none',
        cm: 0,
        message: 'Align Face in Frame',
        percent: 0
    });
    const steadyHoldCountRef = useRef<number>(0);

    // 🛡️ LIVENESS TRACKER (Anti-Spoofing & Anti-Fraud Engine)
    const livenessTrackerRef = useRef<faceMatching.LivenessTracker>(new faceMatching.LivenessTracker());
    const livenessFramesRef = useRef<number>(0);
    const [livenessStatus, setLivenessStatus] = useState<{
        hasBlinked: boolean;
        isStaticImage: boolean;
        guidance: string;
        blinkCount: number;
    }>({
        hasBlinked: false,
        isStaticImage: false,
        guidance: "Align face inside frame",
        blinkCount: 0,
    });

    const livenessHistoryRef = useRef<{ boxSizes: number[], yawPoints: number[] }>({
        boxSizes: [],
        yawPoints: []
    });

    const latestDetectionRef = useRef<any>(null); // ⚡ NEW: Cache latest scan to skip redundant processing
    const verifiedCoordsRef = useRef<{ lat: number; lng: number; accuracy: number } | null>(null); // ⚡ NEW: Pre-verified campus location cache

    const videoRef = useRef<HTMLVideoElement>(null);
    const cameraStreamRef = useRef<MediaStream | null>(null);
    const cameraCancelledRef = useRef(false);
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const trackingCanvasRef = useRef<HTMLCanvasElement | null>(null);
    const referenceDescriptorRef = useRef<number[] | null>(null);

    // ⚡ GUARANTEED LOCAL BIOMETRIC VAULT SYNC (IndexedDB + Cryptographic Tamper Shield)
    useEffect(() => {
        if (!studentProfile) return;

        let isMounted = true;
        const regId = studentProfile.registrationId || studentProfile._id || (studentProfile as any)?.id || '';
        const email = studentProfile.email || '';
        const studId = studentProfile._id || (studentProfile as any)?.id || '';
        const fbUid = studentProfile.firebaseUID || (studentProfile as any)?.firebaseUid || '';

        const syncBiometricVault = async () => {
            // Case 1: studentProfile in memory already has faceDescriptor
            if (Array.isArray(studentProfile.faceDescriptor) && studentProfile.faceDescriptor.length >= 68) {
                if (regId) {
                    await saveBiometricDescriptor({
                        registrationId: regId,
                        studentId: studId,
                        email: email,
                        descriptor: studentProfile.faceDescriptor
                    });
                    console.log(`🔒 [BiometricVault] Face descriptor verified and locked in local IndexedDB (${studentProfile.faceDescriptor.length} floats) for ${regId}`);
                }
                return;
            }

            // Case 2: studentProfile lacks descriptor -> Check local IndexedDB first (<1ms)
            if (regId) {
                const cached = await getBiometricDescriptor(regId);
                if (cached?.isValid && cached.descriptor && cached.descriptor.length >= 68) {
                    console.log(`⚡ [BiometricVault] Restored verified face descriptor from local IndexedDB (${cached.descriptor.length} floats)!`);
                    if (isMounted) {
                        setStudentProfile(prev => prev ? ({ ...prev, faceDescriptor: cached.descriptor }) : prev);
                    }
                    try {
                        const local = localStorage.getItem("cachedStudentData");
                        if (local) {
                            const parsed = JSON.parse(local);
                            parsed.faceDescriptor = cached.descriptor;
                            localStorage.setItem("cachedStudentData", JSON.stringify(parsed));
                        }
                    } catch (e) {}
                    return;
                }
            }

            // Case 3: Neither memory nor IndexedDB has descriptor -> Fetch from dedicated API
            try {
                const param = fbUid ? `firebaseUID=${encodeURIComponent(fbUid)}` : (email ? `email=${encodeURIComponent(email)}` : `studentId=${encodeURIComponent(studId)}`);
                const res = await fetch(`/api/students/face-descriptor?${param}${getTenantParam(false)}`, { cache: 'no-store' });
                if (res.ok) {
                    const data = await res.json();
                    if (data.success && Array.isArray(data.faceDescriptor) && data.faceDescriptor.length >= 68) {
                        console.log(`📥 [BiometricVault] Fetched face descriptor from server. Securing to IndexedDB...`);
                        await saveBiometricDescriptor({
                            registrationId: data.registrationId || regId,
                            studentId: data.studentId || studId,
                            email: data.email || email,
                            descriptor: data.faceDescriptor
                        });
                        if (isMounted) {
                            setStudentProfile(prev => prev ? ({ ...prev, faceDescriptor: data.faceDescriptor }) : prev);
                        }
                        try {
                            const local = localStorage.getItem("cachedStudentData");
                            if (local) {
                                const parsed = JSON.parse(local);
                                parsed.faceDescriptor = data.faceDescriptor;
                                localStorage.setItem("cachedStudentData", JSON.stringify(parsed));
                            }
                        } catch (e) {}
                        console.log(`🔒 [BiometricVault] Face descriptor successfully secured on local device!`);
                    }
                }
            } catch (err) {
                console.warn("Biometric descriptor background sync note:", err);
            }
        };

        syncBiometricVault();

        return () => {
            isMounted = false;
        };
    }, [studentProfile?.email, studentProfile?.registrationId, studentProfile?.firebaseUID, studentProfile?.faceDescriptor]);

    // ⚡ SMART NIGHT ATTENDANCE BIOMETRIC PRE-WARM:
    // Safely warms up face AI models in browser RAM & GPU during the night attendance window
    // Uses a 2.5s idle delay so initial dashboard rendering & GPS lock complete first with 0 stutter on budget phones.
    const hasWarmupRunRef = useRef(false);
    useEffect(() => {
        if (typeof window === 'undefined') return;
        if (isParentView) return; // Parents never mark attendance
        if (isAttendanceMarked) return; // Skip if already marked tonight
        if (hasWarmupRunRef.current) return; // Run at most once per session

        // Check if current time is within or approaching (within 15 mins) of night attendance window
        const now = new Date();
        const istTimeStr = now.toLocaleTimeString("en-GB", { timeZone: "Asia/Kolkata", hour12: false });
        const [currH, currM] = istTimeStr.split(":").map(Number);
        const currentMinutes = currH * 60 + currM;

        const [startH, startM] = (attendanceWindow.start || "21:00").split(":").map(Number);
        const startMinutes = startH * 60 + startM;
        const [endH, endM] = (attendanceWindow.end || "22:00").split(":").map(Number);
        const endMinutes = endH * 60 + endM;

        // Active if within window or within 15 minutes before window starts
        const isNearOrInWindow = currentMinutes >= (startMinutes - 15) && currentMinutes <= endMinutes;
        if (!isNearOrInWindow) return;

        // Skip if student or hostel is configured for GPS-only or WiFi-only mode (no face scan needed)
        const studentMode = studentProfile?.attendanceMode;
        if (studentMode === 'gps-only' || studentMode === 'gps' || studentMode === 'wifi') return;

        hasWarmupRunRef.current = true;

        const isMobile = (
            /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent) ||
            (window.innerWidth <= 768)
        );

        // ⚡ 2.5-second idle delay: ensures initial UI rendering, avatar loading, and GPS complete smoothly
        let idleTimer: ReturnType<typeof setTimeout> | null = null;
        let idleCallbackId: number | null = null;

        const executeWarmup = () => {
            // Defer heavy TensorFlow/Face-API model loading until the student clicks Mark Attendance
            // so opening the dashboard never freezes the main thread.
            // Silently pre-load reference face descriptor into memory ref if not cached yet.
            if (!referenceDescriptorRef.current || referenceDescriptorRef.current.length < 68) {
                let ref = studentProfile?.faceDescriptor;
                if (typeof ref === 'string') {
                    try { ref = JSON.parse(ref); } catch (e) {}
                }
                if (Array.isArray(ref) && ref.length >= 68) {
                    referenceDescriptorRef.current = ref;
                } else {
                    const regId = studentProfile?.registrationId || studentProfile?._id || '';
                    if (regId) {
                        getBiometricDescriptor(regId).then((cached) => {
                            if (cached?.isValid && cached.descriptor && cached.descriptor.length >= 68) {
                                referenceDescriptorRef.current = cached.descriptor;
                            }
                        }).catch(() => {});
                    }
                }
            }
        };

        idleTimer = setTimeout(() => {
            if ("requestIdleCallback" in window) {
                idleCallbackId = window.requestIdleCallback(executeWarmup, { timeout: 3000 });
            } else {
                executeWarmup();
            }
        }, 2500);

        return () => {
            if (idleTimer) clearTimeout(idleTimer);
            if (idleCallbackId && "cancelIdleCallback" in window) {
                window.cancelIdleCallback(idleCallbackId);
            }
        };
    }, [isParentView, isAttendanceMarked, attendanceWindow, studentProfile?.attendanceMode]);

    // Helper function to calculate accurately centered face box coordinates inside aspect-square object-cover scale-x-[-1]
    const getFaceBoxStyle = (box: { x: number, y: number, width: number, height: number } | null, video: HTMLVideoElement | null) => {
        if (!box || !video) return {};
        const vW = video.videoWidth || 640;
        const vH = video.videoHeight || 480;
        const minDim = Math.min(vW, vH);
        const ox = (1 - (vW / minDim)) / 2;
        const oy = (1 - (vH / minDim)) / 2;
        // Mirrored X for scale-x-[-1]
        const mirroredX = vW - (box.x + box.width);
        const leftPct = (ox + (mirroredX / minDim)) * 100;
        const topPct = (oy + (box.y / minDim)) * 100;
        const widthPct = (box.width / minDim) * 100;
        const heightPct = (box.height / minDim) * 100;

        return {
            top: `${Math.max(0, Math.min(100 - heightPct, topPct))}%`,
            left: `${Math.max(0, Math.min(100 - widthPct, leftPct))}%`,
            width: `${Math.min(100, widthPct)}%`,
            height: `${Math.min(100, heightPct)}%`,
        };
    };

    // Load lightweight face-api models ONLY after camera preview is visibly live (zero startup stall on mobile)
    useEffect(() => {
        if (!cameraActive || !isCameraReady) return;
        const timer = setTimeout(() => {
            faceMatching.loadFaceApiModels(false).catch(() => {});
        }, 60);
        return () => clearTimeout(timer);
    }, [cameraActive, isCameraReady]);

    // Helper: mark camera ready only once a real decoded video frame (videoWidth > 0) is available
    const waitForStudentFirstFrame = useCallback((videoEl: HTMLVideoElement) => {
        const anyVideo = videoEl as HTMLVideoElement & {
            requestVideoFrameCallback?: (cb: () => void) => number;
        };
        let done = false;
        let fallbackTimer: ReturnType<typeof setTimeout> | null = null;

        const finish = () => {
            if (done || cameraCancelledRef.current) return;
            done = true;
            if (fallbackTimer) {
                clearTimeout(fallbackTimer);
                fallbackTimer = null;
            }
            setIsCameraReady(true);
        };

        const checkReady = () => {
            if (done || cameraCancelledRef.current) return;
            if (videoEl.videoWidth > 0 && videoEl.readyState >= 2) {
                finish();
                return;
            }
            fallbackTimer = setTimeout(checkReady, 40);
        };

        if (typeof anyVideo.requestVideoFrameCallback === 'function') {
            anyVideo.requestVideoFrameCallback(() => {
                if (videoEl.videoWidth > 0) {
                    finish();
                } else {
                    checkReady();
                }
            });
            // Safety cap for quirky Android WebViews that don't fire rVFC
            fallbackTimer = setTimeout(checkReady, 600);
        } else {
            checkReady();
        }
    }, []);

    // Safety net: ensure stream attaches whenever modal <video> mounts after getUserMedia resolved
    useEffect(() => {
        if (!cameraActive || !cameraStreamRef.current || !videoRef.current) return;
        const videoEl = videoRef.current;
        if (videoEl.srcObject !== cameraStreamRef.current) {
            videoEl.srcObject = cameraStreamRef.current;
            videoEl.setAttribute('playsinline', 'true');
            videoEl.muted = true;
            videoEl.play().catch(() => {});
            waitForStudentFirstFrame(videoEl);
        }
    }, [cameraActive, waitForStudentFirstFrame]);

    // Fast Real-Time Face Detection & Continuous Background Biometrics Loop
    useEffect(() => {
        let active = true;

        if (cameraActive && isCameraReady && (faceMatchStep === 'detecting' || faceMatchStep === 'matching') && videoRef.current) {
            console.log("🚀 Starting continuous real-time face detection & biometric loop...");

            // ⚡ DEVICE-ADAPTIVE TIMING: 300ms on mobile devices for smooth 30-60 FPS video & zero thermal lag; 100ms on desktop PC
            const isMobileDevice = typeof window !== 'undefined' && (
                /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent) ||
                (window.innerWidth <= 768)
            );
            const loopIntervalMs = isMobileDevice ? 150 : 100;

            const runDetection = async () => {
                if (!active || !videoRef.current || isProcessingRef.current) return;

                try {
                    const video = videoRef.current;
                    if (video.readyState < 2 || video.videoWidth === 0) {
                        if (active) detectionIntervalRef.current = setTimeout(runDetection, isMobileDevice ? 80 : 60) as any;
                        return;
                    }

                    // 1. FAST LIGHTWEIGHT FACE DETECTION ON NATIVE VIDEO WITH SSD FALLBACK (Desktop only)
                    // Updates face bounding box every frame for smooth tracking
                    let fastRes = await faceMatching.detectFace(video, false, false);
                    if (!fastRes || !fastRes.detection) {
                        if (!isMobileDevice) {
                            fastRes = await faceMatching.detectFace(video, true, false);
                        }
                    }

                    if (fastRes && fastRes.detection) {
                        setFaceDetected(true);
                        consecutiveFailuresRef.current = 0;

                        const { x, y, width, height } = fastRes.detection.box;
                        setFaceBox({ x, y, width, height });

                        // 2. REAL-TIME CONTINUOUS BACKGROUND BIOMETRIC & ANTI-SPOOF EVALUATION
                        if (!isAnalyzingBiometricsRef.current && faceMatchStep === 'detecting') {
                            isAnalyzingBiometricsRef.current = true;

                            (async () => {
                                try {
                                    if (!active || !videoRef.current) return;

                                    // Adaptive Canvas Normalization: 360px on mobile for instant 40ms inference, 640px on desktop
                                    const vW = video.videoWidth || 640;
                                    const vH = video.videoHeight || 480;
                                    // ⚡ MOBILE SPEED: 280px canvas = optimal for TinyFace 224px internal inputSize.
                                    // Reduces drawImage + pixel copy time vs 360px, no accuracy loss.
                                    const maxDim = isMobileDevice ? 280 : 640;
                                    let targetW = vW;
                                    let targetH = vH;
                                    if (targetW > targetH) {
                                        targetH = Math.round((targetH / targetW) * maxDim);
                                        targetW = maxDim;
                                    } else {
                                        targetW = Math.round((targetW / targetH) * maxDim);
                                        targetH = maxDim;
                                    }

                                    const canvas = document.createElement('canvas');
                                    canvas.width = targetW;
                                    canvas.height = targetH;
                                    const ctx = canvas.getContext('2d', { willReadFrequently: true });
                                    if (!ctx) return;

                                    ctx.drawImage(video, 0, 0, targetW, targetH);
                                    const scaleX = targetW / vW;
                                    const scaleY = targetH / vH;
                                    const boxOnCanvas = {
                                        x: x * scaleX,
                                        y: y * scaleY,
                                        width: width * scaleX,
                                        height: height * scaleY
                                    };

                                    let liveDet: any = null;

                                    if (isMobileDevice) {
                                        // ⚡ MOBILE INSTANT LANE (Android / iOS):
                                        // Skip heavy CPU-blocking JavaScript pixel loops on the mobile thread.
                                        // Native C++ MiniFASNetV2 ONNX on Railway server handles anti-spoofing in 15ms.
                                        // Direct lightweight 128D descriptor extraction (<80ms):
                                        liveDet = await faceMatching.detectFace(canvas, false, true);
                                    } else {
                                        // 🖥️ Desktop PC Lane: Run full multi-algorithm client inspection
                                        const screenCheck = faceMatching.detectMobileScreenDisplay(canvas, boxOnCanvas);
                                        if (screenCheck.isSpoof) {
                                            consecutiveSpoofCountRef.current++;
                                            console.warn("🛑 [Fraud Shield 1/4] Screen Spoof Frame:", screenCheck.reason);
                                            if (consecutiveSpoofCountRef.current >= 2) {
                                                active = false;
                                                stopCamera();
                                                setFaceMatchStep('error');
                                                setIsMarkingAttendance(true);
                                                setAttendanceStep('failed');
                                                const reason = screenCheck.reason || "Mobile Screen Display / Video Replay Detected! Please present your real face.";
                                                setAttendanceFailedReason(reason);
                                                showToast(reason, "error");
                                                return;
                                            }
                                        } else {
                                            consecutiveSpoofCountRef.current = 0;
                                        }

                                        // 🛡️ [FRAUD SHIELD 2/4] Printed Photo / Paper Border Check
                                        const photoQuality = faceMatching.assessPhotoQuality(canvas);
                                        if (photoQuality.isPhotoOfPhoto) {
                                            console.warn("🛑 [Fraud Shield 2/4] Printed Photo Detected:", photoQuality.reason);
                                            active = false;
                                            stopCamera();
                                            setFaceMatchStep('error');
                                            setIsMarkingAttendance(true);
                                            setAttendanceStep('failed');
                                            const reason = photoQuality.reason || "Printed Photo Detected! Please present your real physical face.";
                                            setAttendanceFailedReason(reason);
                                            showToast(reason, "error");
                                            return;
                                        }

                                        // 🛡️ [FRAUD SHIELD 3/4] Live 128D Face Descriptor Extraction (SSD-MobileNet V1 @ 640px)
                                        liveDet = await faceMatching.detectFace(canvas, true, true);
                                        if (!liveDet || !liveDet.descriptor || liveDet.descriptor.length < 68) {
                                            liveDet = await faceMatching.detectFace(canvas, false, true);
                                        }
                                    }

                                    if (!liveDet || !liveDet.descriptor || liveDet.descriptor.length < 68) {
                                        return;
                                    }

                                    // Multi-face guard: reject proxy attendance if multiple faces present
                                    if (liveDet.multipleFacesDetected || (liveDet.faceCount && liveDet.faceCount > 1)) {
                                        console.warn("🛑 [Fraud Shield] Multiple faces in frame");
                                        matchStreakRef.current = 0;
                                        greenBoxStartTimeRef.current = null;
                                        return;
                                    }

                                    // 🛡️ [FRAUD SHIELD 4/4] 1:1 Biometric Comparison (<0.001ms)
                                    let refDesc = referenceDescriptorRef.current;
                                    if (!refDesc || refDesc.length < 68) {
                                        let rawDesc = studentProfile?.faceDescriptor;
                                        if (typeof rawDesc === 'string') {
                                            try { rawDesc = JSON.parse(rawDesc); } catch (e) {}
                                        }
                                        if (Array.isArray(rawDesc) && rawDesc.length >= 68) {
                                            refDesc = rawDesc;
                                            referenceDescriptorRef.current = refDesc;
                                        } else {
                                            const regId = studentProfile?.registrationId || studentProfile?._id || '';
                                            const cached = await getBiometricDescriptor(regId);
                                            if (cached?.isValid && cached.descriptor && cached.descriptor.length >= 68) {
                                                refDesc = cached.descriptor;
                                                referenceDescriptorRef.current = refDesc;
                                            }
                                        }
                                    }

                                    if (!refDesc || refDesc.length < 68) {
                                        console.warn("⚠️ No reference descriptor available for student");
                                        return;
                                    }

                                    const localMatch = verifyFaceLocally(liveDet.descriptor, refDesc);
                                    setLiveBiometricScore(localMatch.score);
                                    console.log(`📏 [Real Biometric Tracker] Score: ${localMatch.score}%, Distance: ${localMatch.distance}, isMatch: ${localMatch.isMatch}`);

                                    if (localMatch.isMatch && localMatch.score >= 75) {
                                        matchStreakRef.current++;
                                        mismatchStreakRef.current = 0;
                                        if (!greenBoxStartTimeRef.current) {
                                            greenBoxStartTimeRef.current = Date.now();
                                        }
                                        const elapsedMs = Date.now() - greenBoxStartTimeRef.current;
                                        const holdPct = Math.min(100, Math.round((elapsedMs / 1500) * 100));
                                        setScanHoldProgress(holdPct);
                                        setFaceMatchProgress(Math.min(95, 35 + Math.round((elapsedMs / 1500) * 60)));

                                        // Keep green box visible & tracking in real time for 1.5 seconds, then process attendance
                                        if (elapsedMs >= 1500 && !isProcessingRef.current) {
                                            active = false;
                                            isProcessingRef.current = true;
                                            setFaceMatchStep('matching');
                                            setFaceMatchProgress(95);

                                            // 🛡️ 1 SINGLE ATOMIC CALL: Stop camera and send face snapshot directly to attendance endpoint
                                            const liveImageBase64 = canvas.toDataURL('image/jpeg', 0.75);
                                            stopCamera();

                                            proceedWithAttendance({
                                                percentage: localMatch.score,
                                                status: 'auto-approved',
                                                image: liveImageBase64,
                                                clientDescriptor: Array.from(liveDet.descriptor),
                                                box: liveDet.detection?.box || boxOnCanvas,
                                                faceFivePoints: extractFivePointsFrom68(liveDet.landmarks) || undefined,
                                                faceFivePointsDims: { width: canvas.width, height: canvas.height },
                                            });
                                            return;
                                        }
                                    } else {
                                        // Score < 75%
                                        matchStreakRef.current = 0;
                                        greenBoxStartTimeRef.current = null;
                                        setScanHoldProgress(0);
                                        mismatchStreakRef.current++;

                                        // If student face consistently does not match for ~4-5 seconds (12 checks)
                                        if (mismatchStreakRef.current >= 12 && !isProcessingRef.current) {
                                            active = false;
                                            stopCamera();
                                            setFaceMatchStep('error');
                                            setIsMarkingAttendance(true);
                                            setAttendanceStep('failed');
                                            const reason = `Identity Mismatch (${localMatch.score}% Accuracy — Need ≥ 75%). Face does not match registered student profile.`;
                                            setAttendanceFailedReason(reason);
                                            showToast(reason, "error");
                                            return;
                                        }
                                    }
                                } catch (e) {
                                    console.error("Biometric analysis error:", e);
                                } finally {
                                    isAnalyzingBiometricsRef.current = false;
                                }
                            })();
                        }
                    } else {
                        setFaceDetected(false);
                        setFaceBox(null);
                        setLiveBiometricScore(0);
                        matchStreakRef.current = 0;
                        greenBoxStartTimeRef.current = null;
                        setScanHoldProgress(0);
                        consecutiveFailuresRef.current += 1;
                    }
                } catch (err) {
                    console.error("Detection error:", err);
                }

                if (active) {
                    detectionIntervalRef.current = setTimeout(runDetection, loopIntervalMs) as any;
                }
            };

            runDetection();
        }

        return () => {
            active = false;
            if (detectionIntervalRef.current) clearTimeout(detectionIntervalRef.current);
        };
    }, [cameraActive, isCameraReady, faceMatchStep]);

    const fetchSystemSettings = async (isManualPull = false) => {
        try {
            // ⚡ FAST HYDRATION: Read from localStorage first for instant 0ms UI paint,
            // then ALWAYS revalidate in the background from live DB so F5/refresh never stays stuck for 1 hour.
            if (typeof window !== 'undefined') {
                try {
                    const localCached = localStorage.getItem("cached_sys_settings_v1");
                    if (localCached) {
                        const parsed = JSON.parse(localCached);
                        if (parsed && parsed.data) {
                            const data = parsed.data;
                            settingsCacheRef.current = { data, ts: parsed.ts || Date.now() };
                            setSettingsVersion(v => v + 1);
                            setFormBuilderConfig(data.formBuilderConfig || []);
                            if (data.startTime && data.endTime) setAttendanceWindow({ start: data.startTime, end: data.endTime });
                            if (data.overlapRadius !== undefined) setOverlapRadius(data.overlapRadius);
                            if (data.prioritizeAssignedHostel !== undefined) setPrioritizeAssignedHostel(data.prioritizeAssignedHostel);
                            if (data.enforceMandatoryPush !== undefined) setEnforceMandatoryPush(data.enforceMandatoryPush === true);
                            if (data.enableVideoVoiceCall !== undefined) setEnableVideoVoiceCall(data.enableVideoVoiceCall !== false);
                        }
                    }
                } catch {}
            }

            // ⚡ FRESH BACKGROUND NETWORK FETCH: Always sync latest settings from DB via shared live bootstrap
            const boot = await getSharedBootstrap(tenantFromUrl || undefined, isManualPull);
            const data = boot?.settings;
            if (!boot?.success || !data) return;
            if (data.success) {
                settingsCacheRef.current = { data, ts: Date.now() };
                setSettingsVersion(v => v + 1);
                if (typeof window !== 'undefined') {
                    try { localStorage.setItem("cached_sys_settings_v1", JSON.stringify({ data, ts: Date.now() })); } catch {}
                }
                setFormBuilderConfig(data.formBuilderConfig || []);
                if (data.startTime && data.endTime) {
                    setAttendanceWindow({ start: data.startTime, end: data.endTime });
                }
                if (data.overlapRadius !== undefined) setOverlapRadius(data.overlapRadius);
                if (data.prioritizeAssignedHostel !== undefined) setPrioritizeAssignedHostel(data.prioritizeAssignedHostel);
                if (data.enforceMandatoryPush !== undefined) setEnforceMandatoryPush(data.enforceMandatoryPush === true);
                if (data.enableVideoVoiceCall !== undefined) setEnableVideoVoiceCall(data.enableVideoVoiceCall !== false);
            }
        } catch (e) {
            console.warn("Silent fallback: Error fetching system settings:", e);
        }
    };

    const fetchStudentNotifications = useCallback(async () => {
        const studentId = studentProfile?._id || (studentProfile as any)?.id;
        if (!studentId) return;
        try {
            const res = await fetch(`/api/student/notifications?studentId=${encodeURIComponent(studentId)}&hostelName=${encodeURIComponent(studentProfile?.hostelName || '')}${getTenantParam(false)}`);
            if (!res.ok) return;
            const data = await res.json();
            if (data.success && Array.isArray(data.notifications)) {
                const currentDismissed = JSON.parse(localStorage.getItem("dismissed_notifs") || "[]");
                const showCounts = JSON.parse(localStorage.getItem("notif_show_counts") || "{}");

                const active = data.notifications.filter((n: any) => {
                    if (n.message?.includes("Attendance Time Updated")) return false;
                    if (currentDismissed.includes(n._id)) return false;
                    const ackList = n.acknowledgedBy || [];
                    const isAcked = ackList.some((ack: any) => { const ackId = typeof ack === "string" ? ack : (ack?.studentId || ack?.id); return ackId === studentProfile?._id || ackId === studentProfile?.id; });
                    if (isAcked) return false;
                    const count = showCounts[n._id] || 0;
                    if (count >= 2) return false;
                    return true;
                });

                setNotifications(active);
                try {
                    localStorage.setItem(`cached_notifs_${studentId}`, JSON.stringify(active));
                } catch (e) {}
            }
        } catch (e) {
            console.warn("Silent notification fetch error:", e);
        }
    }, [studentProfile?._id, studentProfile?.hostelName]);

    // ⚡ INSTANT PROFILE SYNC: Re-validates student profile & lock status on profile open or avatar click
    const refreshStudentProfile = useCallback(async () => {
        const currentStudentId = studentProfile?._id || (studentProfile as any)?.id;
        const fbUid = studentProfile?.firebaseUID || (studentProfile as any)?.firebaseUid;
        const email = studentProfile?.email;
        if (!currentStudentId && !fbUid && !email) return;

        try {
            const queryParam = fbUid 
                ? `firebaseUID=${encodeURIComponent(fbUid)}${email ? `&email=${encodeURIComponent(email)}` : ''}`
                : (currentStudentId ? `studentId=${encodeURIComponent(currentStudentId)}${email ? `&email=${encodeURIComponent(email)}` : ''}` : `email=${encodeURIComponent(email || '')}`);
            
            const res = await fetch(`/api/students?${queryParam}&minimal=true${getTenantParam(false)}&_t=${Date.now()}`, { 
                cache: 'no-store',
                headers: { 'Cache-Control': 'no-cache, no-store', 'Pragma': 'no-cache' }
            });
            if (res.ok) {
                const data = await res.json();
                if (data.student) {
                    setStudentProfile(prev => {
                        if (!prev) return prev;
                        const updated = {
                            ...prev,
                            ...data.student,
                            studentStatus: data.student.studentStatus || prev.studentStatus || "in",
                            outingType: data.student.outingType !== undefined ? data.student.outingType : prev.outingType,
                            isProfileLocked: data.student.isProfileLocked !== undefined ? data.student.isProfileLocked : false
                        };
                        try {
                            localStorage.setItem("cachedStudentData", JSON.stringify(updated));
                        } catch (e) {}
                        return updated;
                    });
                }
            }
        } catch (e) {
            console.warn("Silent profile sync error:", e);
        }
    }, [studentProfile?._id, (studentProfile as any)?.id, studentProfile?.firebaseUID, (studentProfile as any)?.firebaseUid, studentProfile?.email]);

    useEffect(() => {
        if (showProfile) {
            refreshStudentProfile();
        }
    }, [showProfile, refreshStudentProfile]);

    // ⚡ Master Full Sync (Manual Pull or Auto App Resume)
    const syncFullDashboard = useCallback(async (isManualPull = false) => {
        if (isManualPull) setIsRefreshing(true);
        try {
            const currentStudentId = studentProfile?._id || (studentProfile as any)?.id;
            const regId = studentProfile?.registrationId;
            const email = studentProfile?.email;
            const syncPromises: Promise<any>[] = [
                fetchSystemSettings(isManualPull)
            ];

            if (currentStudentId || regId || email) {
                const fbUid = studentProfile?.firebaseUID || (studentProfile as any)?.firebaseUid;
                const cachedUpdatedAt = studentProfile?.updatedAt || "";
                const sDynCurrent = studentProfile?.dynamicFields;
                const cachedFlag = Boolean(
                    sDynCurrent && typeof sDynCurrent === 'object' && (
                        sDynCurrent.requiresFaceRecapture ||
                        sDynCurrent.dynamicFields?.requiresFaceRecapture
                    ) || (studentProfile as any)?.requiresFaceRecapture
                );
                const tenantSlugVal = getTenantParam(false).replace(/^&tenant=/, "");

                syncPromises.push(
                    getSharedStudentSync(
                        {
                            studentId: currentStudentId ? String(currentStudentId) : undefined,
                            firebaseUID: fbUid ? String(fbUid) : undefined,
                            registrationId: regId ? String(regId) : undefined,
                            email: email ? String(email) : undefined,
                            hostelName: studentProfile?.hostelName || "",
                            tenant: tenantSlugVal ? decodeURIComponent(tenantSlugVal) : undefined,
                            updatedAt: cachedUpdatedAt || undefined,
                            versionCheck: !isManualPull && Boolean(cachedUpdatedAt),
                            cachedRequiresFaceRecapture: cachedFlag,
                            cachedStartTime: attendanceWindow?.start,
                            cachedEndTime: attendanceWindow?.end,
                            cachedMarked: isAttendanceMarked,
                            manualPull: isManualPull,
                        },
                        {
                            'x-user-type': 'student',
                            ...(studentProfile?.email ? { 'x-student-email': studentProfile.email } : {}),
                            ...(currentStudentId ? { 'x-student-id': String(currentStudentId) } : {}),
                            ...(studentProfile?.registrationId ? { 'x-registration-id': String(studentProfile.registrationId) } : {}),
                        },
                        true
                    )
                        .then(syncData => {
                            if (!syncData?.success) return;

                            // 1. Student profile sync
                            const stuRes = syncData.student;
                            if (stuRes?.status === 401) {
                                const fbUser = firebaseAuth.currentUser;
                                if (fbUser) {
                                    fbUser
                                        .getIdToken(true)
                                        .then((t: string) =>
                                            fetch("/api/auth/session", {
                                                method: "POST",
                                                headers: { Authorization: `Bearer ${t}` },
                                                cache: "no-store",
                                            })
                                        )
                                        .catch(() => {});
                                } else if (typeof window !== "undefined" && navigator.onLine !== false) {
                                    ["userType", "cachedStudentData", "cachedStudentPermissions", "studentStatus"].forEach((k) => {
                                        try { localStorage.removeItem(k); } catch {}
                                    });
                                    router.replace("/login?session=expired");
                                }
                                return;
                            }
                            if (stuRes?.status === 404) {
                                localStorage.removeItem("cachedStudentData");
                                localStorage.removeItem("userType");
                                localStorage.removeItem("userEmail");
                                localStorage.removeItem("studentEmail");
                                localStorage.removeItem("studentStatus");
                                window.location.href = "/onboarding";
                                return;
                            }
                            const fullData = stuRes?.ok ? stuRes.data : null;
                            if (fullData) {
                                if (fullData.notModified) {
                                    if (fullData.studentStatus || fullData.isProfileLocked !== undefined) {
                                        setStudentProfile(prev => {
                                            if (!prev) return prev;
                                            const updated = {
                                                ...prev,
                                                ...(fullData.studentStatus ? { studentStatus: fullData.studentStatus, outingType: fullData.outingType } : {}),
                                                ...(fullData.isProfileLocked !== undefined ? { isProfileLocked: fullData.isProfileLocked } : {})
                                            };
                                            try { localStorage.setItem("cachedStudentData", JSON.stringify(updated)); } catch (e) {}
                                            return updated;
                                        });
                                    }
                                } else if (fullData.student) {
                                    const fullStudentData = {
                                        ...fullData.student,
                                        studentStatus: fullData.student.studentStatus || "in",
                                        outingType: fullData.student.outingType,
                                        isProfileLocked: fullData.student.isProfileLocked !== undefined ? fullData.student.isProfileLocked : false
                                    };
                                    setStudentProfile(fullStudentData);
                                    if (!isParentView) {
                                        const sDyn = fullStudentData.dynamicFields;
                                        const isNowFlagged = Boolean(
                                            sDyn && typeof sDyn === 'object' && (
                                                sDyn.requiresFaceRecapture ||
                                                sDyn.dynamicFields?.requiresFaceRecapture
                                            ) || (fullStudentData as any)?.requiresFaceRecapture
                                        );
                                        setShowLiveFaceRecaptureModal(isNowFlagged);
                                    }
                                    try { localStorage.setItem("cachedStudentData", JSON.stringify(fullStudentData)); } catch (e) {}
                                }
                            }

                            // 2. Permissions sync
                            const permData = syncData.permissions?.ok ? syncData.permissions.data : null;
                            if (permData?.permissions && Array.isArray(permData.permissions)) {
                                setPermissions(permData.permissions);
                                try { localStorage.setItem("cachedStudentPermissions", JSON.stringify(permData.permissions)); } catch (e) {}
                            }

                            // 3. Attendance sync
                            const attData = syncData.attendance?.ok ? syncData.attendance.data : null;
                            if (attData && !attData.notModified) {
                                if (attData.marked !== undefined) setIsAttendanceMarked(!!attData.marked);
                                if (attData.startTime && attData.endTime) setAttendanceWindow({ start: attData.startTime, end: attData.endTime });
                            }

                            // 4. Notifications sync
                            const notifData = syncData.notifications?.ok ? syncData.notifications.data : null;
                            if (notifData?.success && Array.isArray(notifData.notifications) && currentStudentId) {
                                const currentDismissed = JSON.parse(localStorage.getItem("dismissed_notifs") || "[]");
                                const showCounts = JSON.parse(localStorage.getItem("notif_show_counts") || "{}");
                                const active = notifData.notifications.filter((n: any) => {
                                    if (n.message?.includes("Attendance Time Updated")) return false;
                                    if (currentDismissed.includes(n._id)) return false;
                                    const ackList = n.acknowledgedBy || [];
                                    const isAcked = ackList.some((ack: any) => {
                                        const ackId = typeof ack === "string" ? ack : (ack?.studentId || ack?.id);
                                        return ackId === studentProfile?._id || ackId === studentProfile?.id;
                                    });
                                    if (isAcked) return false;
                                    const count = showCounts[n._id] || 0;
                                    if (count >= 2) return false;
                                    return true;
                                });
                                setNotifications(active);
                                try { localStorage.setItem(`cached_notifs_${currentStudentId}`, JSON.stringify(active)); } catch (e) {}
                            }
                        })
                        .catch(err => console.warn("Combined student sync error:", err))
                );

                // History Sync (Permissions history + Active Gatepass list)
                if (fetchGatePassHistory) {
                    syncPromises.push(fetchGatePassHistory(true));
                }
                if (fetchStudentHistoryData) {
                    syncPromises.push(fetchStudentHistoryData());
                }
            }

            await Promise.allSettled(syncPromises);

            if (isManualPull) {
                if (typeof navigator !== 'undefined' && navigator.vibrate) {
                    navigator.vibrate(10);
                }
                showToast("Synced latest updates ✔️", "info", { duration: 2000 });
            }
        } catch (err) {
            console.error("Dashboard sync error:", err);
        } finally {
            if (isManualPull) {
                setTimeout(() => setIsRefreshing(false), 300);
            }
        }
    }, [studentProfile, fetchStudentNotifications, fetchStudentHistoryData]);

    // ⚡ Touch Gesture Handlers for Mobile Pull-to-Refresh
    const handleTouchStart = (e: React.TouchEvent) => {
        if (typeof window !== 'undefined' && window.scrollY <= 5 && !isRefreshing) {
            touchStartYRef.current = e.touches[0].clientY;
            isPullingRef.current = true;
        } else {
            isPullingRef.current = false;
        }
    };

    const handleTouchMove = (e: React.TouchEvent) => {
        if (!isPullingRef.current || isRefreshing) return;
        const currentY = e.touches[0].clientY;
        const diff = currentY - touchStartYRef.current;

        if (diff > 0 && typeof window !== 'undefined' && window.scrollY <= 5) {
            const distance = Math.min(diff * 0.45, 85);
            setPullDistance(distance);
        } else {
            setPullDistance(0);
        }
    };

    const handleTouchEnd = () => {
        if (!isPullingRef.current) return;
        isPullingRef.current = false;

        if (pullDistance >= 50 && !isRefreshing) {
            setPullDistance(0);
            syncFullDashboard(true);
        } else {
            setPullDistance(0);
        }
    };

    // System settings are fetched via shared live bootstrap in the main mount effect.

    const latestPermission = useMemo(() => {
        if (!permissions || permissions.length === 0) return null;
        const now = Date.now();
        // 1. First priority: Any non-cancelled pending or active/allowed permission within 5 days of completion
        const activePerm = [...permissions].find(p => {
            if (p.status === 'cancelled') return false;
            const toTime = new Date(p.toDateTime || p.fromDateTime || 0).getTime();
            const isPending = p.status === 'pending' || p.wardenStatus === 'pending' || p.deanStatus === 'pending';
            const isApproved = p.status === 'allowed' || p.status === 'approved' || p.status === 'accepted' || p.deanStatus === 'allowed';
            if (isApproved) {
                // Ongoing or upcoming is always active
                if (toTime >= now) return true;
                // Once completed, visible for up to 5 days on dashboard
                const daysSinceReturn = (now - toTime) / (1000 * 60 * 60 * 24);
                return daysSinceReturn <= 5;
            }
            return isPending;
        });
        if (activePerm) return activePerm;

        // 2. Otherwise, check if there's any approved latest permission within 5 days of return
        const validPerms = [...permissions].filter(p => {
            if (p.status === 'cancelled') return false;
            const isApproved = p.status === 'allowed' || p.status === 'approved' || p.deanStatus === 'allowed';
            if (isApproved) {
                const toTime = new Date(p.toDateTime || p.fromDateTime || 0).getTime();
                if (toTime >= now) return true;
                const daysSinceReturn = (now - toTime) / (1000 * 60 * 60 * 24);
                return daysSinceReturn <= 5;
            }
            return false;
        });
        if (validPerms.length === 0) return null;

        return validPerms.sort((a, b) =>
            new Date(b.createdAt || b.fromDateTime || 0).getTime() - new Date(a.createdAt || a.fromDateTime || 0).getTime()
        )[0];
    }, [permissions]);

    const hasActiveLeave = useMemo(() => {
        if (!permissions || permissions.length === 0) return false;
        const now = Date.now();
        return permissions.some(p => {
            if (
                p.status === 'cancelled' ||
                p.status === 'rejected' ||
                p.status === 'expired' ||
                p.status === 'completed' ||
                p.wardenStatus === 'cancelled' ||
                p.wardenStatus === 'rejected' ||
                p.wardenStatus === 'expired' ||
                p.deanStatus === 'cancelled' ||
                p.deanStatus === 'rejected' ||
                p.deanStatus === 'expired'
            ) {
                return false;
            }
            const toTime = new Date(p.toDateTime || p.fromDateTime || 0).getTime();
            // If leave end date has passed, it has expired and does not block new requests
            if (toTime > 0 && toTime < now) {
                return false;
            }
            const isPending = p.status === 'pending' || p.wardenStatus === 'pending' || p.deanStatus === 'pending';
            const isOngoingOrUpcoming = (
                p.status === 'allowed' || p.status === 'approved' || p.status === 'accepted' ||
                p.wardenStatus === 'allowed' || p.wardenStatus === 'approved' || p.wardenStatus === 'accepted' ||
                p.deanStatus === 'allowed' || p.deanStatus === 'approved' || p.deanStatus === 'accepted'
            ) && toTime >= now;
            return isPending || isOngoingOrUpcoming;
        });
    }, [permissions]);

    // ⚡ REAL-TIME PERMISSIONS & SETTINGS SYNC (0-Request Tab Sleep & Instant Active Sync)
    useEffect(() => {
        if (typeof window === "undefined") return;
        let es: EventSource | null = null;
        let reconnectTimeout: any = null;

        const connectSSE = () => {
            if (typeof window === 'undefined' || !('EventSource' in window)) return;
            if (document.visibilityState === 'hidden') return; // Do not connect if tab/phone is asleep
            if (es) return;

            try {
                es = new EventSource(withClientTenantParam("/api/admin/events"));

                es.addEventListener("gate_settings", (event: MessageEvent) => {
                    try {
                        const data = JSON.parse(event.data);
                        if (!data) return;
                        if (data.enableVideoVoiceCall !== undefined) {
                            setEnableVideoVoiceCall(data.enableVideoVoiceCall !== false);
                        }
                        if (data.startTime && data.endTime) {
                            setAttendanceWindow({ start: data.startTime, end: data.endTime });
                        }
                        const mergedSettingsData = {
                            ...(settingsCacheRef.current?.data || {}),
                            ...(data.enableVideoVoiceCall !== undefined ? { enableVideoVoiceCall: data.enableVideoVoiceCall !== false } : {}),
                            ...(data.startTime && data.endTime ? { startTime: data.startTime, endTime: data.endTime } : {}),
                        };
                        settingsCacheRef.current = { data: mergedSettingsData, ts: Date.now() };
                        setSettingsVersion(v => v + 1);
                        if (typeof window !== "undefined") {
                            try {
                                const cached = localStorage.getItem("cached_sys_settings_v1");
                                const parsed = cached ? JSON.parse(cached) : { data: {} };
                                const base = parsed?.data && typeof parsed.data === "object" ? parsed.data : {};
                                localStorage.setItem(
                                    "cached_sys_settings_v1",
                                    JSON.stringify({
                                        data: { ...base, ...mergedSettingsData },
                                        ts: Date.now(),
                                    })
                                );
                            } catch (_) {}
                        }
                    } catch (err) {}
                });

                es.addEventListener("permission_update", (event: MessageEvent) => {
                    try {
                        const data = JSON.parse(event.data);
                        if (!data || !data.permissionId) return;
                        const myId = studentProfileRef.current?._id || studentProfileRef.current?.id;
                        if (myId && data.studentId && String(data.studentId) !== String(myId)) return;

                        setPermissions(prev => {
                            const updated = prev.map(p => {
                                const pId = (p._id || p.id)?.toString();
                                if (pId === String(data.permissionId)) {
                                    return {
                                        ...p,
                                        ...(data.status !== undefined ? { status: data.status } : {}),
                                        ...(data.wardenStatus !== undefined ? { wardenStatus: data.wardenStatus } : {}),
                                        ...(data.deanStatus !== undefined ? { deanStatus: data.deanStatus } : {}),
                                        ...(data.parentStatus !== undefined ? { parentStatus: data.parentStatus } : {}),
                                        ...(data.parentConsentUrl !== undefined ? { parentConsentUrl: data.parentConsentUrl } : {}),
                                    };
                                }
                                return p;
                            });
                            try {
                                localStorage.setItem("cachedStudentPermissions", JSON.stringify(updated));
                            } catch (e) {}
                            return updated;
                        });
                    } catch (err) {}
                });

                es.addEventListener("gate_status", (event: MessageEvent) => {
                    try {
                        const data = JSON.parse(event.data);
                        if (!data || !data.studentId) return;
                        const myId = studentProfileRef.current?._id || studentProfileRef.current?.id;
                        if (myId && String(data.studentId) !== String(myId)) return;

                        const newStatus: "in" | "out" = data.studentStatus || (data.action === "checkin" ? "in" : "out");
                        setStudentProfile(prev => {
                            if (!prev) return prev;
                            const updated: StudentProfile = {
                                ...prev,
                                studentStatus: newStatus,
                                outingType: newStatus === "in" ? undefined : (data.outingType || prev.outingType || "outing"),
                                ...(newStatus === "in" ? { leaveFrom: undefined, leaveTo: undefined, leaveReason: undefined } : {}),
                            };
                            try {
                                const cachedKey = localStorage.getItem("userType") === "parent" ? "cachedParentStudentData" : "cachedStudentData";
                                localStorage.setItem(cachedKey, JSON.stringify(updated));
                            } catch (e) {}
                            return updated;
                        });
                    } catch (err) {}
                });

                es.addEventListener("attendance_marked", (event: MessageEvent) => {
                    try {
                        const data = JSON.parse(event.data);
                        if (!data || !data.studentId) return;
                        const myId = studentProfileRef.current?._id || studentProfileRef.current?.id;
                        if (myId && String(data.studentId) !== String(myId)) return;
                        const todayIST = new Date().toLocaleDateString("en-IN", {
                            timeZone: "Asia/Kolkata",
                            year: "numeric",
                            month: "2-digit",
                            day: "2-digit",
                        }).split("/").reverse().join("-");
                        if (!data.date || data.date === todayIST) {
                            setIsAttendanceMarked(true);
                        }
                    } catch (err) {}
                });

                es.onerror = () => {
                    if (es) {
                        try { es.close(); } catch (e) {}
                        es = null;
                    }
                    if (document.visibilityState === "visible") {
                        clearTimeout(reconnectTimeout);
                        reconnectTimeout = setTimeout(connectSSE, 5000);
                    }
                };
            } catch (err) {}
        };

        const disconnectSSE = () => {
            if (es) {
                try { es.close(); } catch (e) {}
                es = null;
            }
            if (reconnectTimeout) {
                clearTimeout(reconnectTimeout);
                reconnectTimeout = null;
            }
        };

        connectSSE();

        // ⚡ TAB AUTO-SLEEP: Disconnect SSE the instant phone/tab sleeps; reconnect instantly on wakeup
        let lastSettingsSyncAt = Date.now();
        const SETTINGS_FOCUS_COOLDOWN_MS = 5 * 60 * 1000;
        const handleVisibilityChange = () => {
            if (document.visibilityState === "visible") {
                connectSSE();
                if (Date.now() - lastSettingsSyncAt >= SETTINGS_FOCUS_COOLDOWN_MS) {
                    lastSettingsSyncAt = Date.now();
                    fetchSystemSettings();
                }
            } else {
                disconnectSSE();
            }
        };

        document.addEventListener("visibilitychange", handleVisibilityChange);
        window.addEventListener("focus", handleVisibilityChange);
        window.addEventListener("pageshow", handleVisibilityChange);

        return () => {
            disconnectSSE();
            document.removeEventListener("visibilitychange", handleVisibilityChange);
            window.removeEventListener("focus", handleVisibilityChange);
            window.removeEventListener("pageshow", handleVisibilityChange);
        };
    }, []);

    // Payment System State
    const [showPaymentModal, setShowPaymentModal] = useState(false);
    useEffect(() => {
        if (showPaymentModal && studentProfile?._id) {
            fetchPaymentData();
        }
    }, [showPaymentModal, studentProfile?._id]);
    const [paymentHistory, setPaymentHistory] = useState<any[]>([]);
    const [bankSettings, setBankSettings] = useState<any>(null);
    const [isSubmittingPayment, setIsSubmittingPayment] = useState(false);
    const [paymentMethod, setPaymentMethod] = useState<"upi" | "qr">("upi");
    const [paymentForm, setPaymentForm] = useState({
        utrNumber: "",
        amount: "",
        paymentSource: "GPay",
        screenshot: ""
    });

    const fetchPaymentData = async () => {
        if (!studentProfile?._id) return;
        try {
            // Fetch History
            const historyRes = await fetch(`/api/students/payments?studentId=${studentProfile._id}${getTenantParam(false)}`);
            if (!historyRes.ok) throw new Error(`API error: ${historyRes.status}`);
            const historyData = await historyRes.json();
            if (historyData.success) setPaymentHistory(historyData.payments);

            // Fetch Bank Details (reuse cache if available to save redundant request)
            let settingsData = settingsCacheRef.current && (Date.now() - settingsCacheRef.current.ts < 5 * 60 * 1000)
                ? settingsCacheRef.current.data
                : null;

            if (!settingsData) {
                const settingsRes = await fetch(`/api/admin/settings${getTenantParam()}`);
                if (settingsRes.ok) {
                    settingsData = await settingsRes.json();
                    if (settingsData.success) {
                        settingsCacheRef.current = { data: settingsData, ts: Date.now() };
                    }
                }
            }

            if (settingsData && settingsData.success) {
                setBankSettings({
                    bank: settingsData.universityBankDetails,
                    fee: settingsData.hostelFeeAmount,
                    instructions: settingsData.paymentInstructions,
                    isPaymentEnabled: settingsData.isPaymentEnabled || false
                });
                if (!paymentForm.amount && settingsData.hostelFeeAmount) {
                    setPaymentForm(prev => ({ ...prev, amount: settingsData.hostelFeeAmount.toString() }));
                }
            }
        } catch (e) {
            console.warn("Payment data is temporarily unavailable:", e);
        }
    };

    const handleDeletePayment = async (id: string) => {
        if (!await showConfirm("Are you sure you want to delete this payment claim?")) return;
        try {
            const res = await fetch(`/api/students/payments?id=${id}&studentId=${studentProfile?._id}${getTenantParam(false)}`, {
                method: "DELETE"
            });
            const data = await res.json();
            if (res.ok && data.success) {
                setPaymentHistory(prev => prev.filter(p => p._id !== id));
                alert(data.message || "Payment claim removed successfully");
            } else {
                alert(data.error || "Failed to delete payment");
            }
        } catch (e) {
            console.error(e);
            alert("Error deleting payment");
        }
    };

    const handlePaymentSubmit = async () => {
        if (!paymentForm.utrNumber || !paymentForm.amount || !studentProfile) {
            alert("Please fill all fields");
            return;
        }

        try {
            setIsSubmittingPayment(true);
            const res = await fetch("/api/students/payments", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    studentId: studentProfile._id,
                    registrationId: studentProfile.registrationId,
                    utrNumber: paymentForm.utrNumber,
                    amount: parseFloat(paymentForm.amount),
                    paymentSource: paymentForm.paymentSource,
                    screenshot: paymentForm.screenshot
                })
            });

            if (!res.ok) throw new Error(`API error: ${res.status}`);
            const data = await res.json();
            if (data.success) {
                alert(data.message);
                setShowPaymentModal(false);
                setPaymentForm({ utrNumber: "", amount: bankSettings?.fee?.toString() || "", paymentSource: "GPay", screenshot: "" });
                await fetchPaymentData();
            } else {
                alert(data.error || "Failed to submit payment");
            }
        } catch (e) {
            alert("Error submitting payment");
        } finally {
            setIsSubmittingPayment(false);
        }
    };

    const [hostelLocations, setHostelLocations] = useState<any[]>([]);
    const [isLocationsLoading, setIsLocationsLoading] = useState(false);

    const fetchHostelLocations = async (forceFresh = false) => {
        let hasCachedLocs = false;
        try {
            if (!forceFresh && typeof window !== 'undefined') {
                try {
                    const cached = localStorage.getItem("cached_hostel_locs_v1");
                    if (cached) {
                        const parsed = JSON.parse(cached);
                        if (parsed && (Date.now() - parsed.ts < 24 * 60 * 60 * 1000)) {
                            if (Array.isArray(parsed.locs) && parsed.locs.length > 0) {
                                setHostelLocations(parsed.locs);
                                if (Array.isArray(parsed.hostels)) setServerHostelConfigs(parsed.hostels);
                                hasCachedLocs = true;
                            }
                        }
                    }
                } catch {}
            }
            if (!forceFresh && hasCachedLocs) return;
            if (!hasCachedLocs) setIsLocationsLoading(true);
            const [locRes, hostelsRes] = await Promise.allSettled([
                fetch(`/api/admin/locations${getTenantParam()}`, { cache: "no-store" }),
                fetch(`/api/hostels`, { cache: "no-store" })
            ]);

            let locs: any[] = [];
            if (locRes.status === 'fulfilled' && locRes.value.ok) {
                const data = await locRes.value.json();
                if (data.success && data.locations) locs = data.locations;
            }

            let serverHostels: any[] = [];
            if (hostelsRes.status === 'fulfilled' && hostelsRes.value.ok) {
                const hData = await hostelsRes.value.json();
                if (hData.hostels) {
                    serverHostels = hData.hostels;
                    setServerHostelConfigs(serverHostels);
                }
            }

            // Merge live attendanceMode from server hostels into each location
            const merged = locs.map((loc: any) => {
                const lName = (loc.name || '').toLowerCase().trim();
                const matched = serverHostels.find((h: any) => {
                    const hName = (h.name || '').toLowerCase().trim();
                    return hName === lName || lName.includes(hName) || hName.includes(lName);
                });
                return {
                    ...loc,
                    attendanceMode: matched?.attendanceMode || loc.attendanceMode || 'strict'
                };
            });

            if (merged.length > 0 || !hasCachedLocs) {
                setHostelLocations(merged);
                if (typeof window !== 'undefined') {
                    try { localStorage.setItem("cached_hostel_locs_v1", JSON.stringify({ locs: merged, hostels: serverHostels, ts: Date.now() })); } catch {}
                }
            }
        } catch (error) {
            console.warn("Hostel locations are temporarily unavailable:", error);
            if (!hasCachedLocs) setHostelLocations([]);
        } finally {
            setIsLocationsLoading(false);
        }
    };
    const [gpsLockStatus, setGpsLockStatus] = useState<'idle' | 'locking' | 'locked' | 'error'>('idle');
    const [gpsAccuracy, setGpsAccuracy] = useState<number | null>(null);
    const [lockProgress, setLockProgress] = useState(0);


    // Simple obfuscation for local storage
    const getStoredDeviceId = () => {
        try {
            // First check the unified installation ID key (no encoding)
            const unified = localStorage.getItem("hosteleaze_installation_id");
            if (unified) return unified;

            // Fallback: check deviceId key
            const deviceIdFast = localStorage.getItem("deviceId");
            if (deviceIdFast) return deviceIdFast;

            const stored = localStorage.getItem("device_id_token");
            if (!stored) return null;
            return atob(stored);
        } catch (e) {
            return null;
        }
    };

    const storeDeviceId = (id: string) => {
        try {
            localStorage.setItem("hosteleaze_installation_id", id);
            localStorage.setItem("deviceId", id);
            localStorage.setItem("getpass_device_id", id);
            localStorage.setItem("device_id_token", btoa(id));
        } catch (e) {
            console.error(e);
        }
    };

    const bufferToBase64 = (buffer: ArrayBuffer): string => {
        const bytes = new Uint8Array(buffer);
        let binary = '';
        for (let i = 0; i < bytes.byteLength; i++) {
            binary += String.fromCharCode(bytes[i]);
        }
        return window.btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
    };

    const base64ToBuffer = (base64: string): ArrayBuffer => {
        let binary = base64.replace(/-/g, '+').replace(/_/g, '/');
        while (binary.length % 4) {
            binary += '=';
        }
        const binStr = window.atob(binary);
        const len = binStr.length;
        const bytes = new Uint8Array(len);
        for (let i = 0; i < len; i++) {
            bytes[i] = binStr.charCodeAt(i);
        }
        return bytes.buffer;
    };

    const performBiometricCheck = async (): Promise<boolean> => {
        try {
            if (typeof window === 'undefined' || !window.PublicKeyCredential || !navigator.credentials?.get) {
                showToast("Biometric verification not supported by this browser.", "warning");
                return false;
            }

            const challenge = new Uint8Array(32);
            window.crypto.getRandomValues(challenge);

            const hostname = typeof window !== 'undefined' ? window.location.hostname : "";
            const isIp = /^(\d{1,3}\.){3}\d{1,3}$/.test(hostname);
            const rpId = (hostname && !isIp && hostname !== "localhost") ? hostname : undefined;

            const existingCreds = (studentProfile?.webAuthnCredentials || []).map((c: any) => {
                try {
                    return {
                        id: base64ToBuffer(c.credentialID),
                        type: 'public-key' as const,
                        transports: ['internal'] as AuthenticatorTransport[],
                    };
                } catch {
                    return null;
                }
            }).filter((c: any): c is { id: ArrayBuffer; type: 'public-key'; transports: AuthenticatorTransport[] } => !!c && c.id.byteLength > 0);

            const getOptions: CredentialRequestOptions = {
                publicKey: {
                    challenge,
                    ...(rpId ? { rpId } : {}),
                    timeout: 60000,
                    userVerification: "preferred",
                    ...(existingCreds.length > 0 ? { allowCredentials: existingCreds } : {}),
                }
            };

            const assertion = await navigator.credentials.get(getOptions);
            return !!assertion;
        } catch (err: any) {
            console.error("Biometric verification error:", err);
            if (err?.name === "NotAllowedError") {
                showToast("Biometric verification cancelled or timed out.", "warning");
            } else {
                showToast("Biometric verification failed: " + (err?.message || "Unknown error"), "error");
            }
            return false;
        }
    };

    const handleRegisterDevice = async () => {
        if (!studentProfile) return;

        try {
            setIsRegisteringDevice(true);

            // 1. Check if browser supports WebAuthn platform biometrics
            const isSecure = typeof window !== 'undefined' ? window.isSecureContext : false;
            const currentDeviceId = await getInstallationId();
            const targetId = studentProfile._id || studentProfile.id;

            // ⚡ WebAuthn Security Standard: Mobile operating systems (iOS/Android) strictly require HTTPS for Face ID/Fingerprint
            if (!isSecure && window.location.hostname !== 'localhost') {
                const res = await fetch(`/api/students/${targetId}${getTenantParam(true)}`, {
                    method: "PATCH",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ deviceId: currentDeviceId }),
                });

                if (res.ok) {
                    const data = await res.json();
                    if (data.success && data.student) {
                        setStudentProfile(data.student);
                    }
                    storeDeviceId(currentDeviceId);
                    setShowDeviceRegistration(false);
                    showToast("Phone Face ID / Fingerprint requires HTTPS. Device linked securely with Device ID on local WiFi!", "info");
                } else {
                    showToast("Failed to link device.", "error");
                }
                return;
            }

            const hasWebAuthn = typeof window !== 'undefined' && !!window.PublicKeyCredential && typeof navigator.credentials?.create === 'function';

            // If browser has no WebAuthn support at all (e.g. older Android WebView / unsupported browser)
            if (!hasWebAuthn) {
                const res = await fetch(`/api/students/${targetId}${getTenantParam(true)}`, {
                    method: "PATCH",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ deviceId: currentDeviceId }),
                });

                if (res.ok) {
                    const data = await res.json();
                    if (data.success && data.student) {
                        setStudentProfile(data.student);
                    }
                    storeDeviceId(currentDeviceId);
                    setShowDeviceRegistration(false);
                    showToast("Browser does not support biometric passkeys. Linked securely via Device ID!", "info");
                } else {
                    showToast("Failed to link device.", "error");
                }
                return;
            }

            // 2. Perform WebAuthn Registration for Face ID / Fingerprint directly
            // Note: We intentionally avoid blocking on isUserVerifyingPlatformAuthenticatorAvailable()
            // because on Android (MIUI, ColorOS, etc.) it often reports false until credentials.create() is actually called!
            const challenge = new Uint8Array(32);
            window.crypto.getRandomValues(challenge);

            const studentIdStr = studentProfile.registrationId || studentProfile._id || studentProfile.id || "student";
            const userId = new TextEncoder().encode(studentIdStr);

            const hostname = typeof window !== 'undefined' ? window.location.hostname : "";
            const isIp = /^(\d{1,3}\.){3}\d{1,3}$/.test(hostname);
            const rpConfig: any = {
                name: "HOSTELEAZE",
            };
            if (hostname && !isIp && hostname !== "localhost") {
                rpConfig.id = hostname;
            }

            let credential: PublicKeyCredential | null = null;
            try {
                credential = await navigator.credentials.create({
                    publicKey: {
                        challenge,
                        rp: rpConfig,
                        user: {
                            id: userId,
                            name: studentProfile.email || `${studentIdStr}@hosteleaze.app`,
                            displayName: studentProfile.name || "Student",
                        },
                        pubKeyCredParams: [
                            { alg: -7, type: "public-key" },  // ES256 (standard on iOS / Android)
                            { alg: -257, type: "public-key" }, // RS256 (standard on Windows Hello)
                        ],
                        authenticatorSelection: {
                            authenticatorAttachment: "platform",
                            userVerification: "preferred", // 'preferred' allows Android to invoke Fingerprint/Face smoothly without throwing
                            residentKey: "preferred",
                        },
                        timeout: 60000,
                        attestation: "none",
                    },
                }) as PublicKeyCredential | null;
            } catch (authErr: any) {
                // If platform authenticator is genuinely not supported on this device/browser
                if (authErr?.name === "NotSupportedError" || authErr?.name === "ConstraintError") {
                    console.warn("Platform biometrics not supported, falling back to Device ID:", authErr);
                    const res = await fetch(`/api/students/${targetId}${getTenantParam(true)}`, {
                        method: "PATCH",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({ deviceId: currentDeviceId }),
                    });
                    if (res.ok) {
                        const data = await res.json();
                        if (data.success && data.student) {
                            setStudentProfile(data.student);
                        }
                        storeDeviceId(currentDeviceId);
                        setShowDeviceRegistration(false);
                        showToast("Biometric sensor not supported on this browser. Linked securely via Device ID!", "info");
                    } else {
                        showToast("Failed to link device.", "error");
                    }
                    return;
                }
                throw authErr;
            }

            if (!credential) {
                showToast("Biometric registration was cancelled.", "info");
                return;
            }

            const credentialID = credential.id || bufferToBase64(credential.rawId);
            const rawIdBase64 = bufferToBase64(credential.rawId);
            const attestationResponse = credential.response as AuthenticatorAttestationResponse;
            const clientDataJSON = attestationResponse?.clientDataJSON 
                ? bufferToBase64(attestationResponse.clientDataJSON) 
                : "";

            const newCredentialEntry: any = {
                credentialID,
                publicKey: rawIdBase64,
                clientData: clientDataJSON,
                registeredAt: new Date().toISOString(),
                device: typeof navigator !== 'undefined' ? navigator.userAgent : "Device",
            };

            const existingCredentials = Array.isArray(studentProfile.webAuthnCredentials)
                ? [...studentProfile.webAuthnCredentials]
                : [];

            const existingIdx = existingCredentials.findIndex((c: any) => c.credentialID === credentialID);
            if (existingIdx >= 0) {
                existingCredentials[existingIdx] = newCredentialEntry;
            } else {
                existingCredentials.push(newCredentialEntry);
            }

            // 3. Save to Railway PostgreSQL
            const saveRes = await fetch(`/api/students/${targetId}${getTenantParam(true)}`, {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    webAuthnCredentials: existingCredentials,
                    deviceId: currentDeviceId,
                }),
            });

            if (saveRes.ok) {
                const data = await saveRes.json();
                if (data.success && data.student) {
                    setStudentProfile(data.student);
                } else {
                    setStudentProfile((prev: any) => prev ? ({
                        ...prev,
                        webAuthnCredentials: existingCredentials,
                        deviceId: currentDeviceId,
                    }) : prev);
                }
                storeDeviceId(currentDeviceId);
                setShowDeviceRegistration(false);
                showToast("🔒 Face ID / Fingerprint successfully linked!", "success");
            } else {
                const errData = await saveRes.json().catch(() => ({}));
                showToast(errData.error || "Failed to save biometric credentials to server.", "error");
            }
        } catch (error: any) {
            if (error?.name === "NotAllowedError") {
                if (typeof window !== 'undefined' && !window.isSecureContext && window.location.hostname !== 'localhost') {
                    showToast("Face ID / Fingerprint requires HTTPS. Blocked by phone browser over plain HTTP WiFi.", "warning");
                } else {
                    showToast("Biometric verification cancelled or timed out.", "info");
                }
            } else if (error?.name === "SecurityError") {
                showToast("Security error: Face ID / WebAuthn requires HTTPS or a valid domain.", "warning");
            } else if (error?.name === "InvalidStateError") {
                showToast("This biometric key is already linked to this device.", "info");
            } else {
                console.error("Error registering biometric device:", error);
                showToast(error.message || "Failed to link Face ID / Fingerprint. Please try again.", "error");
            }
        } finally {
            setIsRegisteringDevice(false);
        }
    };

    useEffect(() => {
        if (searchParams.get("view") === "profile") {
            setShowProfile(true);
        }
    }, [searchParams]);

    const showNotification = (notif: any) => {
        setCurrentNotification(notif);
        setShowNotifPopup(true);

        if (!incrementedNotifIdsRef.current.includes(notif._id)) {
            incrementedNotifIdsRef.current.push(notif._id);
            const showCounts = JSON.parse(localStorage.getItem("notif_show_counts") || "{}");
            showCounts[notif._id] = (showCounts[notif._id] || 0) + 1;
            localStorage.setItem("notif_show_counts", JSON.stringify(showCounts));
        }
    };

    useEffect(() => {
        if (studentProfile && !loading) {
            // ⚡ DISABLED: Device binding is no longer required for currently registered students
            /*
            const storedId = getStoredDeviceId();
            const hasWebAuthn = studentProfile.webAuthnCredentials && studentProfile.webAuthnCredentials.length > 0;

            if (!studentProfile.deviceId && !hasWebAuthn) {
                localStorage.removeItem("device_id_token");
                setShowDeviceRegistration(true);
            } else if (hasWebAuthn) {
                setShowDeviceRegistration(false);
            } else if (storedId && studentProfile.deviceId !== storedId) {
                setShowDeviceRegistration(true);
            }
            */
            setShowDeviceRegistration(false); // Force false as per user request

            // ⚡ FACE RECAPTURE ENFORCEMENT: Check if admin flagged this student for live selfie recapture
            if (!isParentView) {
                const dyn = studentProfile?.dynamicFields;
                const isFlagged = Boolean(
                    dyn && typeof dyn === 'object' && (
                        dyn.requiresFaceRecapture ||
                        dyn.dynamicFields?.requiresFaceRecapture
                    ) || (studentProfile as any)?.requiresFaceRecapture
                );
                
                // Enforce live selfie recapture whenever explicitly flagged by admin, dismiss when unflagged
                setShowLiveFaceRecaptureModal(isFlagged);
            }

            // ⚡ FIELD ENFORCEMENT: Check for admin-enforced missing fields immediately
            if (isParentView) {
                setShowFieldEnforcementModal(false);
                setShowMandatoryUpdate(false);
            } else {
                checkFieldEnforcement(studentProfile);
            }

            // Check attendance status with zero-data conditional sync
            const checkAttendance = async () => {
                const sId = studentProfile?._id || (studentProfile as any)?.id;
                if (!sId) return;
                try {
                    const tenantSlugVal = getTenantParam(false).replace(/^&tenant=/, "");
                    const syncData = await getSharedStudentSync(
                        {
                            studentId: String(sId),
                            firebaseUID: studentProfile?.firebaseUID || (studentProfile as any)?.firebaseUid,
                            registrationId: studentProfile?.registrationId,
                            email: studentProfile?.email,
                            hostelName: studentProfile?.hostelName,
                            tenant: tenantSlugVal ? decodeURIComponent(tenantSlugVal) : undefined,
                            updatedAt: studentProfile?.updatedAt,
                            versionCheck: Boolean(studentProfile?.updatedAt),
                            cachedStartTime: attendanceWindow?.start,
                            cachedEndTime: attendanceWindow?.end,
                            cachedMarked: isAttendanceMarked,
                        },
                        {
                            'x-user-type': 'student',
                            ...(studentProfile?.email ? { 'x-student-email': studentProfile.email } : {}),
                            'x-student-id': String(sId),
                            ...(studentProfile?.registrationId ? { 'x-registration-id': String(studentProfile.registrationId) } : {}),
                        }
                    );
                    const data = syncData?.attendance?.ok ? syncData.attendance.data : null;
                    if (!data || data.notModified) {
                        return;
                    }
                    if (data.marked !== undefined) {
                        setIsAttendanceMarked(Boolean(data.marked));
                    }
                    if (data.startTime && data.endTime) {
                        setAttendanceWindow({ start: data.startTime, end: data.endTime });
                    }
                } catch (e) {
                    console.error("Error checking attendance status:", e);
                }
            };
            // Initialize session dismissed notifications
            const dismissed = JSON.parse(localStorage.getItem("dismissed_notifs") || "[]");
            setSessionDismissedIds(dismissed);

            // Fetch Notifications
            const fetchStudentNotifications = async () => {
                // ⚡ Instant load from LocalStorage cache
                let hasCachedNotifs = false;
                try {
                    const cachedNotifsStr = localStorage.getItem(`cached_notifs_${studentProfile._id}`);
                    if (cachedNotifsStr) {
                        const cached = JSON.parse(cachedNotifsStr);
                        if (Array.isArray(cached) && cached.length > 0) {
                            const validCached = cached.filter((n: any) => !n.message?.includes("Attendance Time Updated"));
                            if (validCached.length > 0) {
                                setNotifications(validCached);
                                hasCachedNotifs = true;
                            } else {
                                localStorage.removeItem(`cached_notifs_${studentProfile._id}`);
                            }
                        }
                    }
                } catch (e) {}

                // If cached notifications exist, skip server request on startup (refreshes on pull-to-refresh)
                if (hasCachedNotifs) return;

                if (!studentProfile?._id) return;

                try {
                    const res = await fetch(`/api/student/notifications?studentId=${encodeURIComponent(studentProfile._id)}&hostelName=${encodeURIComponent(studentProfile.hostelName || "")}${getTenantParam(false)}`);
                    if (!res.ok) {
                        console.warn(`Silent notification fetch skipped: ${res.status}`);
                        return;
                    }
                    const data = await res.json();
                    if (data.success && data.notifications.length > 0) {
                        const currentDismissed = JSON.parse(localStorage.getItem("dismissed_notifs") || "[]");
                        const showCounts = JSON.parse(localStorage.getItem("notif_show_counts") || "{}");

                        const active = data.notifications.filter((n: any) => {
                            if (currentDismissed.includes(n._id)) return false;

                            // Check DB acknowledgment
                            const ackList = n.acknowledgedBy || [];
                            const isAcked = ackList.some((ack: any) => { const ackId = typeof ack === "string" ? ack : (ack?.studentId || ack?.id); return ackId === studentProfile?._id || ackId === studentProfile?.id; });
                            if (isAcked) return false;

                            // Cap at 2 displays
                            const count = showCounts[n._id] || 0;
                            if (count >= 2) return false;

                            return true;
                        });

                        setNotifications(active);
                        try {
                            localStorage.setItem(`cached_notifs_${studentProfile._id}`, JSON.stringify(active));
                        } catch (e) {}

                        if (active.length > 0) {
                            showNotification(active[0]);
                        } else {
                            setShowNotifPopup(false);
                        }
                    }
                } catch (e) {
                    console.warn("Silent notification fetch error:", e);
                }
            };

            checkAttendance(); // ⚡ Primary check: attendance window & marked state
            fetchHostelLocations(false); // Uses 24-hr cache (0 requests)
            // ⚡ OPTIMIZATION: fetchPaymentData removed from startup. Only lazy-loaded when student opens payment modal!
            fetchSystemSettings(); // Uses 1-hr cache (0 requests when cached)

            // ⚡ GETPASS SYNC: Store essential info for the gate scanner
            if (studentProfile) {
                localStorage.setItem("firebaseUID", studentProfile.firebaseUID || "");
                localStorage.setItem("deviceId", studentProfile.deviceId || "");
                localStorage.setItem("studentName", studentProfile.name || "");
                localStorage.setItem("studentStatus", studentProfile.studentStatus || "in");

                // Also keep prefixed ones for legacy/redundancy if needed
                localStorage.setItem("getpass_uid", studentProfile.firebaseUID || "");
                localStorage.setItem("getpass_device_id", studentProfile.deviceId || "");
            }

            // Delay initial notification fetch by 3 seconds as requested
            const initialNotifTimer = setTimeout(fetchStudentNotifications, 3000);

            // ⚡ INSTANT LOCAL SYNC: Check localStorage for any status changes made by QR scan
            const syncStatusFromLocalStorage = () => {
                try {
                    const storedStatus = localStorage.getItem("studentStatus") as "in" | "out" | null;
                    const cachedStr = localStorage.getItem("cachedStudentData");
                    let cachedStatus: "in" | "out" | null = null;
                    if (cachedStr) {
                        const parsed = JSON.parse(cachedStr);
                        if (parsed?.studentStatus) cachedStatus = parsed.studentStatus as "in" | "out";
                    }
                    const latestStatus = storedStatus || cachedStatus;
                    if (latestStatus) {
                        setStudentProfile(prev => {
                            if (prev && prev.studentStatus !== latestStatus) {
                                return { ...prev, studentStatus: latestStatus };
                            }
                            return prev;
                        });
                    }
                } catch (e) {
                    console.error("Error syncing status from local storage:", e);
                }
            };

            // Run initial sync from local storage on mount (0 network calls)
            syncStatusFromLocalStorage();

            // Local storage status sync only (0 network calls)
            window.addEventListener('storage', syncStatusFromLocalStorage);

            return () => {
                clearTimeout(initialNotifTimer);
                window.removeEventListener('storage', syncStatusFromLocalStorage);
            };
        }
    }, [studentProfile, loading, isFullProfileLoaded]);

    // Retrieve the persistent PWA installation ID on mount
    useEffect(() => {
        const loadUnifiedDeviceId = async () => {
            try {
                const installId = await getInstallationId();
                setDeviceIdState(installId);
                // Sync to localStorage
                localStorage.setItem("deviceId", installId);
                localStorage.setItem("getpass_device_id", installId);
                localStorage.setItem("device_id_token", btoa(installId));
            } catch (e) {
                console.error("Failed to load device/installation ID:", e);
            }
        };
        loadUnifiedDeviceId();
    }, []);

    // Sync the device ID to the database automatically on successful login/dashboard load
    useEffect(() => {
        if (isFullProfileLoaded && studentProfile && !isParentView) {
            const syncDeviceId = async () => {
                try {
                    const currentDeviceId = await getInstallationId();
                    
                    const isUnbound = !studentProfile.deviceId || 
                                      studentProfile.deviceId.trim() === "";
                    
                    if (isUnbound) {
                        // First-time device binding only via dedicated endpoint (backend strictly rejects student deviceId overwrites via PATCH /api/students/[id])
                        const response = await fetch(`/api/students/register-device${getTenantParam(true)}`, {
                            method: "POST",
                            headers: { "Content-Type": "application/json" },
                            body: JSON.stringify({
                                studentId: studentProfile._id,
                                deviceId: currentDeviceId
                            }),
                        });
                        
                        if (response.ok) {
                            const data = await response.json();
                            if (data.success && data.student) {
                                setStudentProfile(data.student);
                                storeDeviceId(currentDeviceId);
                            }
                        } else if (response.status !== 403) {
                            console.warn("⚠️ [Device Sync] Failed to register device ID:", response.status);
                        }
                    } else if (studentProfile.deviceId === currentDeviceId) {
                        // Already bound to this device, make sure local storage is populated
                        storeDeviceId(currentDeviceId);
                    }
                    // If already bound to a different device (or "no-binding"), do NOT attempt PATCH /api/students/[id]
                    // because the server intentionally rejects student deviceId overwrites with 403.
                } catch (err) {
                    console.error("Error during automatic device ID synchronization:", err);
                }
            };
            syncDeviceId();
        }
    }, [isFullProfileLoaded, studentProfile?._id, isParentView]);

    // Register Web Push notifications on mount/profile load
    useEffect(() => {
        if (studentProfile && studentProfile._id) {
            const initPush = async () => {
                try {
                    const isParent = localStorage.getItem("userType") === "parent" || isParentView;
                    const userId = isParent ? (studentProfile.fatherNumber || studentProfile._id + "_parent") : studentProfile._id;
                    const userType = isParent ? "parent" : "student";
                    
                    const phone = isParent ? (studentProfile.fatherNumber || "") : (studentProfile.phoneNumber || "");
                    
                    await registerPushNotifications(userId, userType, phone);
                    checkPushPermission();
                } catch (e) {
                    console.error("Failed to register student/parent push notifications:", e);
                }
            };
            initPush();
        }
    }, [studentProfile?._id, studentProfile?.phoneNumber, isParentView]);

    // ⚡ REAL-TIME PUSH NOTIFICATION ACTIVE-TAB LISTENER (WhatsApp-style live modal popup)
    useEffect(() => {
        if (typeof window === "undefined" || !("serviceWorker" in navigator)) return;
        if (typeof window !== "undefined" && "serviceWorker" in navigator) {
            // Listener preserved without sessionStorage cache skip
        }
        const handleSwMessage = (event: MessageEvent) => {
            if (event.data?.type === "PUSH_NOTIFICATION_RECEIVED") {
                console.log("⚡ [Push Event] Live Push Notification received in active dashboard tab:", event.data);
                if (studentProfile) {
                    checkFieldEnforcement(studentProfile);
                }
            }
        };
        navigator.serviceWorker.addEventListener("message", handleSwMessage);
        return () => {
            navigator.serviceWorker.removeEventListener("message", handleSwMessage);
        };
    }, [studentProfile, checkFieldEnforcement]);

    // ⚡ Realtime Push Notification Permission Watcher & Auto-Unlock
    const checkPushPermission = useCallback(() => {
        if (typeof window === "undefined" || !("Notification" in window)) {
            setPushPermissionStatus("unsupported");
            return "unsupported";
        }
        const current = Notification.permission;
        setPushPermissionStatus(current);
        return current;
    }, []);

    useEffect(() => {
        checkPushPermission();
        let lastPermSyncAt = 0;

        const handleFocusOrVisibility = () => {
            checkPushPermission();
            if (typeof document !== 'undefined' && document.visibilityState === 'visible') {
                const now = Date.now();
                if (now - lastPermSyncAt < 60000) return;
                lastPermSyncAt = now;
                const sId = studentProfileRef.current?._id || studentProfileRef.current?.id;
                if (sId) {
                    fetch(`/api/permissions?studentId=${encodeURIComponent(String(sId))}&light=true${getTenantParam(false)}&_t=${Date.now()}`, {
                        cache: 'no-store',
                        headers: {
                            'Cache-Control': 'no-cache, no-store',
                            'Pragma': 'no-cache',
                            'x-user-type': 'student',
                            ...(studentProfileRef.current?.email ? { 'x-student-email': studentProfileRef.current.email } : {}),
                            'x-student-id': String(sId),
                            ...(studentProfileRef.current?.registrationId ? { 'x-registration-id': String(studentProfileRef.current.registrationId) } : {})
                        }
                    })
                    .then(r => r.ok ? r.json() : null)
                    .then(permData => {
                        if (permData && permData.permissions && Array.isArray(permData.permissions)) {
                            setPermissions(permData.permissions);
                            try {
                                localStorage.setItem("cachedStudentPermissions", JSON.stringify(permData.permissions));
                            } catch (e) {}
                        }
                    })
                    .catch(() => {});
                }
            }
        };

        window.addEventListener("focus", handleFocusOrVisibility);
        document.addEventListener("visibilitychange", handleFocusOrVisibility);

        let permObj: any = null;
        if (typeof navigator !== "undefined" && navigator.permissions && navigator.permissions.query) {
            navigator.permissions.query({ name: 'notifications' as any }).then(status => {
                permObj = status;
                status.onchange = () => {
                    checkPushPermission();
                };
            }).catch(() => {});
        }

        return () => {
            window.removeEventListener("focus", handleFocusOrVisibility);
            document.removeEventListener("visibilitychange", handleFocusOrVisibility);
            if (permObj) permObj.onchange = null;
        };
    }, [checkPushPermission]);

    const handleEnablePushNotifications = async () => {
        if (typeof window === "undefined" || !("Notification" in window)) return;
        setIsRequestingPush(true);
        try {
            const isParent = localStorage.getItem("userType") === "parent" || isParentView;
            const userId = isParent ? (studentProfile?.fatherNumber || (studentProfile?._id ? studentProfile._id + "_parent" : "parent")) : (studentProfile?._id || "");
            const userType = isParent ? "parent" : "student";
            
            await registerPushNotifications(userId, userType);
            const res = checkPushPermission();
            if (res === "granted") {
                showToast("Notifications enabled successfully!", "success");
            }
        } catch (e: any) {
            console.error("Error enabling push notifications:", e);
        } finally {
            setIsRequestingPush(false);
        }
    };

    const handleOpenAppSettings = () => {
        try {
            // Attempt Android intent to app settings
            window.location.href = "intent:#Intent;action=android.settings.APP_NOTIFICATION_SETTINGS;end";
        } catch (e) {
            console.log("Direct intent fallback:", e);
        }
    };

    // ⚡ OPTIMIZATION: Lazy-load notification images ONLY when the popup is shown
    useEffect(() => {
        if (showNotifPopup && currentNotification && !currentNotification.image) {
            const fetchFullNotif = async () => {
                try {
                    const res = await fetch(`/api/student/notifications?id=${currentNotification._id}`);
                    const data = await res.json();
                    if (data.success && data.notification) {
                        setCurrentNotification(data.notification);
                    }
                } catch (e) {
                    console.error("Error fetching full notification details:", e);
                }
            };
            fetchFullNotif();
        }
    }, [showNotifPopup, currentNotification]);

    const calculateDistance = (lat1: number, lon1: number, lat2: number, lon2: number) => {
        const R = 6371e3; // Earth's radius in meters
        const φ1 = lat1 * Math.PI / 180; // Convert latitude 1 to radians
        const φ2 = lat2 * Math.PI / 180; // Convert latitude 2 to radians
        const Δφ = (lat2 - lat1) * Math.PI / 180; // Difference in latitude
        const Δλ = (lon2 - lon1) * Math.PI / 180; // Difference in longitude

        const a =
            Math.sin(Δφ / 2) * Math.sin(Δφ / 2) +
            Math.cos(φ1) * Math.cos(φ2) * Math.sin(Δλ / 2) * Math.sin(Δλ / 2);
        const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

        return R * c; // Distance in meters
    };

    const handleLogout = async () => {
        try {
            // Fire session & auth cleanup non-blockingly so logout is instant even on 2G
            fetch("/api/auth/session", { method: "DELETE", keepalive: true }).catch(() => {});
            firebaseSignOut(firebaseAuth).catch((e) => {
                console.warn("Firebase sign out error:", e);
            });
            import("@capacitor/core")
                .then(async ({ Capacitor }) => {
                    if (Capacitor.isNativePlatform()) {
                        const { GoogleAuth } = await import("@codetrix-studio/capacitor-google-auth");
                        try {
                            await GoogleAuth.initialize({
                                clientId: '729813273338-btdk8vrja4u1eqmba6hdi3cicp0d4n4h.apps.googleusercontent.com',
                                scopes: ['profile', 'email'],
                                grantOfflineAccess: false,
                            });
                        } catch (initErr) {
                            console.warn("GoogleAuth init before signOut:", initErr);
                        }
                        await GoogleAuth.signOut();
                    }
                })
                .catch((nativeSignOutErr) => {
                    console.warn("Native Google sign out error:", nativeSignOutErr);
                });

            // Clear only user/session keys so static/app caches survive for fast re-login on 2G
            const sessionKeys = [
                "userType",
                "firebaseUID",
                "userEmail",
                "studentEmail",
                "studentStatus",
                "studentName",
                "getpass_uid",
                "cachedStudentData",
                "cachedStudentPermissions",
                "cachedParentStudentData",
            ];
            sessionKeys.forEach((k) => {
                try { localStorage.removeItem(k); } catch {}
            });
            try { sessionStorage.removeItem("cached_student_network_v1"); } catch {}

            router.replace("/login?logout=success");
        } catch (error) {
            console.error("Error signing out:", error);
            alert("Failed to sign out. Please try again.");
        }
    };

    useEffect(() => {
        let isMounted = true;
        let authLoadGeneration = 0;
        let unsubscribeFirebase: (() => void) | null = null;

        const loadData = async (user: { uid: string; email: string | null; source: 'firebase' | 'supabase' }) => {
            const myGen = ++authLoadGeneration;
            const liveEmail = String(user.email || "").toLowerCase().trim();
            const isStale = () => {
                if (!isMounted || myGen !== authLoadGeneration) return true;
                if (user.source === "firebase" && liveEmail) {
                    const activeFbEmail = String(firebaseAuth.currentUser?.email || "").toLowerCase().trim();
                    if (activeFbEmail && activeFbEmail !== liveEmail) return true;
                }
                return false;
            };
            // Never let a stale Firebase event override a different active Firebase user
            if (isStale()) return;

            const isAccountMismatch = (candidate: any): boolean => {
                if (!candidate || typeof candidate !== "object") return false;
                const candEmail = String(candidate.email || "").toLowerCase().trim();
                if (liveEmail && candEmail && candEmail !== liveEmail) return true;
                const candUid = String(candidate.firebaseUID || candidate.firebaseUid || "").trim();
                if (
                    user.source === "firebase" &&
                    user.uid &&
                    candUid &&
                    !candUid.startsWith("pending_") &&
                    !candUid.startsWith("temp_") &&
                    candUid !== user.uid &&
                    (!liveEmail || !candEmail)
                ) {
                    return true;
                }
                return false;
            };

            const clearStaleStudentCache = () => {
                if (typeof window === "undefined") return;
                [
                    "cachedStudentData",
                    "cachedStudentPermissions",
                    "cachedParentStudentData",
                    "studentStatus",
                    "studentName",
                ].forEach((k) => {
                    try { localStorage.removeItem(k); } catch {}
                });
                try { sessionStorage.removeItem("cached_student_network_v1"); } catch {}
                if (liveEmail) {
                    try {
                        localStorage.setItem("userEmail", liveEmail);
                        localStorage.setItem("studentEmail", liveEmail);
                    } catch {}
                }
                if (user.source === "firebase" && user.uid) {
                    try { localStorage.setItem("firebaseUID", user.uid); } catch {}
                }
            };

            // ⚡ STEP 0: Instant Load from Device Cache (0ms latency) ONLY if it matches the live signed-in email
            let currentStudent = initialData;
            if (currentStudent && isAccountMismatch(currentStudent)) {
                console.warn("[Dashboard] Live account email differs from initial cached student — clearing stale cache & reloading live profile.");
                clearStaleStudentCache();
                currentStudent = null;
                if (isMounted) {
                    setStudentProfile(null);
                    setPermissions([]);
                    setIsFullProfileLoaded(false);
                    setLoading(true);
                }
            }
            if (!currentStudent && typeof window !== 'undefined') {
                try {
                    const cachedStr = localStorage.getItem("cachedStudentData");
                    if (cachedStr) {
                        const parsed = JSON.parse(cachedStr);
                        if (isAccountMismatch(parsed)) {
                            console.warn("[Dashboard] Live account email differs from localStorage cache — clearing stale cache.");
                            clearStaleStudentCache();
                        } else {
                            currentStudent = parsed;
                            if (isMounted) {
                                setStudentProfile(currentStudent);
                                setIsFullProfileLoaded(true);
                                setLoading(false);
                                console.log("⚡ [Device Caching] Profile loaded instantly from local device storage!");
                                checkFieldEnforcement(currentStudent);
                            }
                        }
                    }
                } catch (e) {
                    console.error("Failed to parse cached student data:", e);
                }
            }

            if (!currentStudent) {
                try {
                    // ⚡ STEP 1: Load MINIMAL data first if not provided
                    const queryParam = user.source === 'supabase'
                        ? `supabaseId=${user.uid}${user.email ? `&email=${encodeURIComponent(user.email)}` : ''}`
                        : `firebaseUID=${user.uid}${user.email ? `&email=${encodeURIComponent(user.email)}` : ''}`;
                    const minimalResponse = await fetch(`/api/students?${queryParam}&minimal=true${getTenantParam(false)}`, { cache: 'no-store' });
                    if (isStale()) return;
                    
                    // ⚡ NEW USER / DELETED USER: If not found, purge cache and redirect to onboarding immediately
                    if (minimalResponse.status === 404) {
                        const storedEmailNow = (typeof window !== 'undefined' ? (localStorage.getItem("userEmail") || localStorage.getItem("studentEmail") || "") : "").toLowerCase().trim();
                        if (isStale() || (storedEmailNow && liveEmail && storedEmailNow !== liveEmail)) {
                            console.warn('[Dashboard] Ignoring stale 404 for previous account:', liveEmail);
                            return;
                        }
                        console.log('[Dashboard] Student not found on server (404), wiping local cache and redirecting...');
                        if (typeof window !== 'undefined') {
                            localStorage.removeItem("cachedStudentData");
                            localStorage.removeItem("userType");
                            localStorage.removeItem("userEmail");
                            localStorage.removeItem("studentEmail");
                            localStorage.removeItem("studentStatus");
                        }
                        if (isMounted) {
                            setLoading(false);
                            window.location.replace('/onboarding');
                        }
                        return;
                    }
                    
                    if (!minimalResponse.ok) throw new Error(`Failed to fetch minimal data: ${minimalResponse.status}`);
                    const minimalData = await minimalResponse.json();
                    if (isStale()) return;
                    if (minimalData.student) {
                        currentStudent = {
                            ...minimalData.student,
                            studentStatus: minimalData.student.studentStatus || "in",
                            outingType: minimalData.student.outingType
                        };
                        if (isMounted) {
                            setStudentProfile(currentStudent);
                            localStorage.setItem("cachedStudentData", JSON.stringify(currentStudent));
                            if (currentStudent.email) {
                                const cleanEmail = String(currentStudent.email).toLowerCase().trim();
                                localStorage.setItem("userEmail", cleanEmail);
                                localStorage.setItem("studentEmail", cleanEmail);
                            }
                            setLoading(false);
                            checkFieldEnforcement(currentStudent);
                        }
                    }
                } catch (error) {
                    console.error("Error fetching minimal student data:", error);
                }
            }

            if (currentStudent && isMounted) {
                setLoading(false);
                const studentId = currentStudent._id;

                // ⚡ STEP 2: Smart Version Check (Zero-Payload Sync)
                const loadFullProfile = async () => {
                    try {
                        const queryParam = user.source === 'supabase'
                        ? `supabaseId=${user.uid}${user.email ? `&email=${encodeURIComponent(user.email)}` : ''}`
                        : `firebaseUID=${user.uid}${user.email ? `&email=${encodeURIComponent(user.email)}` : ''}`;

                        const cachedUpdatedAt = currentStudent?.updatedAt || "";
                        const curDyn = currentStudent?.dynamicFields;
                        const cachedFlag = Boolean(
                            curDyn && typeof curDyn === 'object' && (
                                curDyn.requiresFaceRecapture ||
                                curDyn.dynamicFields?.requiresFaceRecapture
                            ) || (currentStudent as any)?.requiresFaceRecapture
                        );
                        const versionCheckParam = `${cachedUpdatedAt ? `&versionCheck=true&updatedAt=${encodeURIComponent(cachedUpdatedAt)}` : ''}&cachedRequiresFaceRecapture=${cachedFlag}`;
                        const tenantSlugVal = getTenantParam(false).replace(/^&tenant=/, "");
                        const syncData = await getSharedStudentSync(
                            {
                                studentId: String(studentId),
                                firebaseUID: user.source === 'supabase' ? undefined : user.uid,
                                supabaseId: user.source === 'supabase' ? user.uid : undefined,
                                email: user.email || undefined,
                                hostelName: currentStudent?.hostelName,
                                tenant: tenantSlugVal ? decodeURIComponent(tenantSlugVal) : undefined,
                                updatedAt: cachedUpdatedAt || undefined,
                                versionCheck: Boolean(cachedUpdatedAt),
                                cachedRequiresFaceRecapture: cachedFlag,
                                cachedStartTime: attendanceWindow?.start,
                                cachedEndTime: attendanceWindow?.end,
                                cachedMarked: isAttendanceMarked,
                            },
                            {
                                'x-user-type': 'student',
                                ...(currentStudent?.email ? { 'x-student-email': currentStudent.email } : {}),
                                ...(studentId ? { 'x-student-id': String(studentId) } : {}),
                                ...(currentStudent?.registrationId ? { 'x-registration-id': String(currentStudent.registrationId) } : {}),
                            }
                        );
                        const fullResponse = syncData?.student
                            ? { status: syncData.student.status, ok: syncData.student.ok, json: async () => syncData.student.data }
                            : await fetch(`/api/students?${queryParam}${versionCheckParam}${getTenantParam(false)}`, { cache: 'no-store' });
                        if (isStale()) return;
                        
                        // ⚡ LIVE WIPE: If server returns 404 during background check, purge local cache immediately!
                        if (fullResponse.status === 404) {
                            const storedEmailNow = (typeof window !== 'undefined' ? (localStorage.getItem("userEmail") || localStorage.getItem("studentEmail") || "") : "").toLowerCase().trim();
                            if (isStale() || (storedEmailNow && liveEmail && storedEmailNow !== liveEmail)) {
                                console.warn('[Profile] Ignoring stale background 404 for previous account:', liveEmail);
                                return;
                            }
                            console.warn(`[Profile] Student was deleted on server (404). Wiping local device cache.`);
                            if (typeof window !== 'undefined') {
                                localStorage.removeItem("cachedStudentData");
                                localStorage.removeItem("userType");
                                localStorage.removeItem("userEmail");
                                localStorage.removeItem("studentEmail");
                                localStorage.removeItem("studentStatus");
                            }
                            if (isMounted) {
                                setLoading(false);
                                window.location.replace('/onboarding');
                            }
                            return;
                        }

                        if (!fullResponse.ok) {
                            console.error(`[Profile] Non-404 error: ${fullResponse.status}, skipping redirect`);
                            return;
                        }

                        const fullData = await fullResponse.json();
                        if (isStale()) return;

                        // ⚡ 304 NOT MODIFIED: Server confirmed profile has NOT changed! 0 KB downloaded!
                        if (fullData.notModified) {
                            console.log("⚡ [Device Caching] Profile unchanged on Railway DB. 0 KB downloaded!");
                            if (isMounted) {
                                if (fullData.studentStatus) {
                                    setStudentProfile(prev => prev ? ({ ...prev, studentStatus: fullData.studentStatus, outingType: fullData.outingType }) : prev);
                                    localStorage.setItem("studentStatus", fullData.studentStatus);
                                    const cached = localStorage.getItem("cachedStudentData");
                                    if (cached) {
                                        try {
                                            const parsed = JSON.parse(cached);
                                            parsed.studentStatus = fullData.studentStatus;
                                            parsed.outingType = fullData.outingType;
                                            localStorage.setItem("cachedStudentData", JSON.stringify(parsed));
                                        } catch(e){}
                                    }
                                }
                                const curDynNow = currentStudent?.dynamicFields;
                                const isFlaggedNow = Boolean(
                                    curDynNow && typeof curDynNow === 'object' && (
                                        curDynNow.requiresFaceRecapture ||
                                        curDynNow.dynamicFields?.requiresFaceRecapture
                                    ) || (currentStudent as any)?.requiresFaceRecapture
                                );
                                setShowLiveFaceRecaptureModal(isFlaggedNow);
                                setIsFullProfileLoaded(true);
                                setLoading(false);
                            }
                            return;
                        }

                        if (fullData.student && isMounted) {
                            const fullStudentData = {
                                ...fullData.student,
                                studentStatus: fullData.student.studentStatus || "in",
                                outingType: fullData.student.outingType
                            };
                            const fullDyn = fullStudentData.dynamicFields;
                            const isNowFlagged = Boolean(
                                fullDyn && typeof fullDyn === 'object' && (
                                    fullDyn.requiresFaceRecapture ||
                                    fullDyn.dynamicFields?.requiresFaceRecapture
                                ) || (fullStudentData as any)?.requiresFaceRecapture
                            );
                            setShowLiveFaceRecaptureModal(isNowFlagged);
                            setStudentProfile(fullStudentData);
                            setIsFullProfileLoaded(true);
                            localStorage.setItem("cachedStudentData", JSON.stringify(fullStudentData));
                            if (fullStudentData.email) {
                                const cleanEmail = String(fullStudentData.email).toLowerCase().trim();
                                localStorage.setItem("userEmail", cleanEmail);
                                localStorage.setItem("studentEmail", cleanEmail);
                            }
                            checkFieldEnforcement(fullStudentData);

                            // ⚡ NEW: Check for Missing Required Fields (Strict Mode)
                            if (formBuilderConfig && formBuilderConfig.length > 0) {
                                const missing: string[] = [];
                                formBuilderConfig.forEach(field => {
                                    // Skip images (complex checks)
                                    if (field.visible && field.required && field.type !== 'image') {
                                        const val = (fullStudentData as any)[field.id] || fullStudentData.dynamicFields?.[field.id];
                                        // Check for null, undefined, or empty string
                                        if (!val || (typeof val === 'string' && val.trim() === '')) {
                                            missing.push(field.label);
                                        }
                                    }
                                });

                                if (missing.length > 0) {
                                    console.log("⚠️ Missing Fields Detected:", missing);
                                    setMissingRequiredFields(missing);
                                    setShowProfile(true); // Force open profile
                                    showToast("Action Required: Please update your profile.", "warning");
                                }
                            }
                        }
                    } catch (error) {
                        console.error("Error loading full profile:", error);
                    } finally {
                        if (isMounted) {
                            setIsFullProfileLoaded(true);
                        }
                    }
                };

                // ⚡ STEP 3: Load permissions from cache first (instant render), then always sync fresh from DB
                const fetchPermissions = async () => {
                    try {
                        const cachedPerms = localStorage.getItem("cachedStudentPermissions");
                        if (cachedPerms) {
                            try {
                                const parsed = JSON.parse(cachedPerms);
                                if (Array.isArray(parsed) && parsed.length > 0) {
                                    setPermissions(parsed);
                                }
                            } catch (e) {}
                        }
                        const tenantSlugVal = getTenantParam(false).replace(/^&tenant=/, "");
                        const syncData = await getSharedStudentSync(
                            {
                                studentId: String(studentId),
                                firebaseUID: user.source === 'supabase' ? undefined : user.uid,
                                supabaseId: user.source === 'supabase' ? user.uid : undefined,
                                email: user.email || undefined,
                                hostelName: currentStudent?.hostelName,
                                tenant: tenantSlugVal ? decodeURIComponent(tenantSlugVal) : undefined,
                            },
                            {
                                'x-user-type': 'student',
                                ...(currentStudent?.email ? { 'x-student-email': currentStudent.email } : {}),
                                ...(studentId ? { 'x-student-id': String(studentId) } : {}),
                                ...(currentStudent?.registrationId ? { 'x-registration-id': String(currentStudent.registrationId) } : {})
                            }
                        );
                        const permData = syncData?.permissions?.ok ? syncData.permissions.data : {};

                        if (permData.permissions && isMounted) {
                            const list = Array.isArray(permData.permissions) ? permData.permissions : [];
                            setPermissions(list);
                            try {
                                localStorage.setItem("cachedStudentPermissions", JSON.stringify(list));
                            } catch (e) {}
                        } else if (!syncData?.permissions?.ok && isMounted) {
                            console.warn(`Permissions fetch returned status ${syncData?.permissions?.status ?? "unknown"}`);
                        }
                    } catch (error) {
                        console.error("Error fetching permissions:", error);
                    }
                };

                // Start loading full data in background (non-blocking)
                loadFullProfile();
                fetchPermissions();

                // Refresh permissions periodically (⚡ OPTIMIZED: 3 minutes instead of 30s)
                // ⚡ OPTIMIZATION: Periodic polling removed to save massive bandwidth.
                // Profile & Permissions update on initial load or manual refresh.

                // Permissions are kept fresh via syncFullDashboard on throttled app resume

                // Add to main component cleanup if needed, but for now we'll handle it via unmount
            } else if (!currentStudent && isMounted) {
                setLoading(false);
            }
        };

        const initAuth = async () => {
            const storedUserType = localStorage.getItem("userType");
            if (storedUserType === "parent" || isParentView) {
                const storedParentPhone = localStorage.getItem("parentPhone");
                if (storedParentPhone) {
                    try {
                        let currentStudent = initialData;
                        const selectedStudentId = localStorage.getItem("parentSelectedStudentId");

                        if (!currentStudent) {
                            const response = await fetch(`/api/students?parentPhone=${encodeURIComponent(storedParentPhone)}&minimal=true${selectedStudentId ? `&selectedStudentId=${selectedStudentId}` : ''}${getTenantParam(false)}`, { cache: 'no-store' });
                            if (response.ok) {
                                const data = await response.json();
                                if (data.student) {
                                    currentStudent = data.student;
                                }
                            }
                        }

                        if (currentStudent) {
                            const studentWithStatus = {
                                ...currentStudent,
                                studentStatus: currentStudent.studentStatus || "in"
                            };
                            if (isMounted) {
                                setStudentProfile(studentWithStatus);
                                setLoading(false);
                            }

                            // Load full details & permissions in background
                            const studentId = studentWithStatus._id;
                            const loadFullProfile = async () => {
                                try {
                                    const fullResponse = await fetch(`/api/students?parentPhone=${encodeURIComponent(storedParentPhone)}${selectedStudentId ? `&selectedStudentId=${selectedStudentId}` : ''}${getTenantParam(false)}`, { cache: 'no-store' });
                                    if (fullResponse.ok) {
                                        const fullData = await fullResponse.json();
                                        if (fullData.student && isMounted) {
                                            setStudentProfile({
                                                ...fullData.student,
                                                studentStatus: fullData.student.studentStatus || "in"
                                            });
                                        }
                                    }
                                } catch (e) {
                                    console.error("Parent load full profile failed", e);
                                } finally {
                                    if (isMounted) {
                                        setIsFullProfileLoaded(true);
                                    }
                                }
                            };

                            const fetchPermissions = async () => {
                                try {
                                    const permResponse = await fetch(`/api/permissions?studentId=${studentId}&light=true${getTenantParam(false)}`, {
                                        headers: {
                                            'x-user-type': 'parent',
                                            ...(storedParentPhone ? { 'x-parent-phone': storedParentPhone } : {})
                                        }
                                    });
                                    const permData = await permResponse.json();
                                    if (permData.permissions && isMounted) {
                                        setPermissions(Array.isArray(permData.permissions) ? permData.permissions : []);
                                    }
                                } catch (error) {
                                    console.error("Error fetching permissions:", error);
                                    setPermissions([]);
                                }
                            };

                            loadFullProfile();
                            fetchPermissions();
                            return;
                        }
                    } catch (e) {
                        console.error("Parent auth check failed", e);
                    }
                }
                if (isMounted) setLoading(false);
                router.push("/login");
                return;
            }

        // Auth: Firebase session only (Supabase removed)
            unsubscribeFirebase = onAuthStateChanged(firebaseAuth, (user) => {
                if (user) {
                    loadData({ uid: user.uid, email: user.email, source: 'firebase' });
                } else {
                    if (isMounted) setLoading(false);
                }
            });
        };

        initAuth();

        return () => {
            isMounted = false;
            if (unsubscribeFirebase) {
                unsubscribeFirebase();
            }
            // Visibility listener clean up is tricky if added dynamically, 
            // but we've defined handleVisibilityChange inside loadData.
            // Ideally we should move it to effect scope.
        };
    }, [initialData]);

    const [isUpdatingParentStatus, setIsUpdatingParentStatus] = useState(false);

    const handleParentApproval = async (permissionId: string, status: "allowed" | "rejected") => {
        setIsUpdatingParentStatus(true);
        try {
            const response = await fetch("/api/permissions", {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    permissionId,
                    parentStatus: status
                })
            });
            const data = await response.json();
            if (data.success) {
                // Update local state for permissions history
                setPermissions(prev => 
                    prev.map(p => p._id === permissionId ? data.permission : p)
                );
                // UI is updated via setPermissions above.
                showToast(`Permission ${status === 'allowed' ? 'approved' : 'rejected'} successfully`, "success");
            } else {
                showToast(data.error || "Failed to update permission", "error");
            }
        } catch (error: any) {
            console.error("Error updating parent status:", error);
            showToast("Failed to update status", "error");
        } finally {
            setIsUpdatingParentStatus(false);
        }
    };

    const handleRequestPermission = async () => {
        if (submitting) return;
        const isLeaveType = requestType === 'leave' || requestType === 'short_leave';
        const effectiveReason = isLeaveType
            ? (leaveReasonCategory === "Other (Please Specify)" ? customLeaveReason.trim() : leaveReasonCategory.trim())
            : reason.trim();

        if (!fromDateTime || !toDateTime || !effectiveReason || !studentProfile) {
            if (isLeaveType) {
                if (!leaveReasonCategory) {
                    showToast("⚠️ Please select a reason from the dropdown.", "error");
                    return;
                }
                if (leaveReasonCategory === "Other (Please Specify)" && !customLeaveReason.trim()) {
                    showToast("⚠️ Please enter your reason in the text box.", "error");
                    return;
                }
            } else if (!reason.trim()) {
                showToast("⚠️ Please enter a reason for your outing.", "error");
                return;
            }
            return;
        }

        const shortLeaveCheck = validateShortLeaveDuration(fromDateTime, toDateTime, requestType);
        if (!shortLeaveCheck.valid) {
            showToast(`⚠️ ${shortLeaveCheck.error}`, "error");
            return;
        }

        const isGuestOrAdmin = Boolean(
            (typeof window !== "undefined" && (
                localStorage.getItem("userType") === "admin" ||
                localStorage.getItem("userType") === "warden" ||
                localStorage.getItem("userType") === "superadmin"
            )) ||
            studentProfile?.registrationId?.toUpperCase().startsWith("GUEST") ||
            (studentProfile as any)?.role === "admin" ||
            (studentProfile as any)?.isAdmin
        );

        // 🔒 FIELD ENFORCEMENT CHECK: Hard-block gatepass whenever student has active pending enforced fields
        const isPureAdminRole = Boolean(
            (typeof window !== "undefined" && (
                localStorage.getItem("userType") === "admin" ||
                localStorage.getItem("userType") === "warden" ||
                localStorage.getItem("userType") === "superadmin"
            )) ||
            (studentProfile as any)?.role === "admin" ||
            (studentProfile as any)?.isAdmin
        );
        if (!isPureAdminRole && showFieldEnforcementModal && enforcedMissingFields.length > 0) {
            setShowFieldEnforcementModal(true);
            showToast("⚠️ Action Required: Please complete your mandatory profile details before applying for a gate pass.", "error");
            return;
        }

        if (hasActiveLeave) {
            showToast("Leave already applied. You can apply a new leave only after your old leave is rejected, expired, or removed.", "error");
            setShowRequestForm(false);
            return;
        }

        try {
            setSubmitting(true);
            const response = await fetch("/api/permissions", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    "x-user-type": "student",
                    ...(studentProfile?.email ? { "x-student-email": studentProfile.email } : {}),
                    ...(studentProfile?._id ? { "x-student-id": String(studentProfile._id) } : {}),
                    ...(studentProfile?.registrationId ? { "x-registration-id": String(studentProfile.registrationId) } : {})
                },
                body: JSON.stringify({
                    studentId: studentProfile._id,
                    fromDateTime: new Date(fromDateTime).toISOString(),
                    toDateTime: new Date(toDateTime).toISOString(),
                    reason: effectiveReason,
                    requestType,
                    deviceId: getStoredDeviceId(),
                }),
            });

            if (!response.ok) {
                const errorData = await response.json().catch(() => ({}));
                throw new Error(errorData.error || `Failed to create permission: ${response.status}`);
            }

            const data = await response.json();

            if (data.error) throw new Error(data.error);

            if (data.permission) {
                const updated = [data.permission, ...permissions];
                setPermissions(updated);
                try {
                    localStorage.setItem("cachedStudentPermissions", JSON.stringify(updated));
                } catch (e) {}
            }

            setFromDateTime("");
            setToDateTime("");
            setReason("");
            setLeaveReasonCategory("");
            setCustomLeaveReason("");
            setShowRequestForm(false);
            showToast("Leave request submitted successfully!", "success");
            if (fetchStudentHistoryData) fetchStudentHistoryData();
        } catch (error: any) {
            console.error("Error creating permission:", error);
            showToast(error.message || "Failed to create permission request", "error");
        } finally {
            setSubmitting(false);
        }
    };

    const [isRemovingLeave, setIsRemovingLeave] = useState(false);
    const isCancellingLeave = isRemovingLeave;

    const handleRemoveLeave = async (permissionId: string) => {
        if (!permissionId) return;
        const confirmed = await showConfirm("Are you sure you want to remove this leave request?\n\nThis will permanently delete your unapproved leave application from all dashboards so you can apply again.");
        if (!confirmed) return;

        setIsRemovingLeave(true);
        try {
            const res = await fetch(`/api/permissions${getTenantParam()}`, {
                method: 'DELETE',
                headers: { 
                    'Content-Type': 'application/json',
                    'x-user-type': 'student',
                    ...(studentProfile?.email ? { 'x-student-email': studentProfile.email } : {}),
                    ...(studentProfile?._id ? { 'x-student-id': String(studentProfile._id) } : {}),
                    ...(studentProfile?.registrationId ? { 'x-registration-id': String(studentProfile.registrationId) } : {})
                },
                body: JSON.stringify({
                    permissionIds: [permissionId],
                    studentId: studentProfile?._id || studentProfile?.id,
                    isStudent: true
                })
            });
            const data = await res.json();
            if (data.success) {
                showToast("Leave request removed successfully.", "success");
                setPermissions(prev => {
                    const updated = prev.filter(p => p._id !== permissionId && p.id !== permissionId);
                    try {
                        localStorage.setItem("cachedStudentPermissions", JSON.stringify(updated));
                    } catch (e) {}
                    return updated;
                });
                if (fetchStudentHistoryData) fetchStudentHistoryData();
            } else {
                showToast(data.error || "Failed to remove leave request.", "error");
            }
        } catch (e: any) {
            console.error("Error removing leave:", e);
            showToast("Error removing leave request.", "error");
        } finally {
            setIsRemovingLeave(false);
        }
    };
    const handleCancelLeave = handleRemoveLeave;

    const [studentEditLeaveModalData, setStudentEditLeaveModalData] = useState<{
        permissionId: string;
        fromDateTime: string;
        toDateTime: string;
        reason: string;
        requestType?: string;
    } | null>(null);
    const [isSavingStudentEditLeave, setIsSavingStudentEditLeave] = useState(false);

    const openStudentEditLeaveModal = (permission: any) => {
        const isApproved = permission.status === 'allowed' || permission.status === 'approved' || permission.wardenStatus === 'allowed' || permission.deanStatus === 'allowed';
        if (isApproved) {
            showToast("Unable to edit: Leave has already been approved by authorities. Please contact your warden to extend dates.", "error");
            return;
        }

        const formatForInput = (dVal: any) => {
            if (!dVal) return '';
            const d = new Date(dVal);
            if (isNaN(d.getTime())) return '';
            const tzOffset = d.getTimezoneOffset() * 60000;
            return new Date(d.getTime() - tzOffset).toISOString().slice(0, 16);
        };

        setStudentEditLeaveModalData({
            permissionId: permission._id || permission.id,
            fromDateTime: formatForInput(permission.fromDateTime),
            toDateTime: formatForInput(permission.toDateTime),
            reason: permission.reason || '',
            requestType: permission.requestType || 'leave',
        });
    };

    const handleSaveStudentEditLeave = async () => {
        if (!studentEditLeaveModalData) return;
        if (!studentEditLeaveModalData.fromDateTime || !studentEditLeaveModalData.toDateTime) {
            showToast("Please select both departure and return dates.", "error");
            return;
        }
        if (new Date(studentEditLeaveModalData.toDateTime) <= new Date(studentEditLeaveModalData.fromDateTime)) {
            showToast("Return date and time must be after departure date and time.", "error");
            return;
        }
        const shortLeaveCheck = validateShortLeaveDuration(
            studentEditLeaveModalData.fromDateTime,
            studentEditLeaveModalData.toDateTime,
            studentEditLeaveModalData.requestType
        );
        if (!shortLeaveCheck.valid) {
            showToast(`⚠️ ${shortLeaveCheck.error}`, "error");
            return;
        }

        setIsSavingStudentEditLeave(true);
        try {
            const res = await fetch(`/api/permissions${getTenantParam()}`, {
                method: 'PATCH',
                headers: { 
                    'Content-Type': 'application/json',
                    'x-user-type': 'student',
                    ...(studentProfile?.email ? { 'x-student-email': studentProfile.email } : {}),
                    ...(studentProfile?._id ? { 'x-student-id': String(studentProfile._id) } : {}),
                    ...(studentProfile?.registrationId ? { 'x-registration-id': String(studentProfile.registrationId) } : {})
                },
                body: JSON.stringify({
                    permissionId: studentEditLeaveModalData.permissionId,
                    fromDateTime: studentEditLeaveModalData.fromDateTime,
                    toDateTime: studentEditLeaveModalData.toDateTime,
                    reason: studentEditLeaveModalData.reason,
                    role: 'student'
                })
            });
            const data = await res.json();
            if (res.ok && data.success) {
                showToast("Leave request updated successfully.", "success");
                setPermissions(prev => {
                    const updated = prev.map(p => {
                        if (p._id === studentEditLeaveModalData.permissionId || p.id === studentEditLeaveModalData.permissionId) {
                            return {
                                ...p,
                                fromDateTime: studentEditLeaveModalData.fromDateTime,
                                toDateTime: studentEditLeaveModalData.toDateTime,
                                reason: studentEditLeaveModalData.reason
                            };
                        }
                        return p;
                    });
                    try {
                        localStorage.setItem("cachedStudentPermissions", JSON.stringify(updated));
                    } catch (e) {}
                    return updated;
                });
                if (fetchStudentHistoryData) fetchStudentHistoryData();
                setStudentEditLeaveModalData(null);
            } else {
                showToast(data.error || "Failed to update leave request.", "error");
            }
        } catch (e: any) {
            console.error("Error updating leave request:", e);
            showToast("Error updating leave request.", "error");
        } finally {
            setIsSavingStudentEditLeave(false);
        }
    };

    const formatDate = (dateString: string | undefined) => {
        if (!dateString) return "N/A";
        return formatDateDDMMYYYY(dateString) || dateString;
    };

    const handleMandatoryUpdateSubmit = async () => {
        if (!studentProfile || !mandatoryFormData.dob || !mandatoryFormData.category || !mandatoryFormData.homeState || !mandatoryFormData.section) {
            alert("Please fill all required fields.");
            return;
        }

        try {
            setUpdatingProfile(true);

            // Prepare update payload
            const updateData: any = {
                dob: mandatoryFormData.dob,
                category: mandatoryFormData.category,
                homeState: mandatoryFormData.homeState,
                section: mandatoryFormData.section
            };

            // Parallel check: Save device ID if missing in DB
            let deviceRegisteredSuccessfully = false;
            const isUnbound = !studentProfile.deviceId || studentProfile.deviceId === "no-binding";
            if (isUnbound) {
                const newDeviceId = deviceIdState || getStoredDeviceId();
                if (newDeviceId) {
                    updateData.deviceId = newDeviceId;
                    storeDeviceId(newDeviceId);
                    deviceRegisteredSuccessfully = true;
                }
            }

            const response = await fetch(`/api/students/${studentProfile._id}`, {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(updateData),
            });

            const data = await response.json().catch(() => null);
            if (!response.ok) throw new Error(data?.error || `Failed to update profile: ${response.status}`);

            if (data.success) {
                setStudentProfile(data.student);
                setShowMandatoryUpdate(false);
                if (deviceRegisteredSuccessfully) {
                    alert("Your device is registered successfully!");
                } else {
                    alert("Profile updated successfully!");
                }
            } else {
                throw new Error(data.error || "Failed to update profile");
            }
        } catch (error: any) {
            console.error("Error updating profile:", error);
            alert(error.message || "Failed to save details. Please try again.");
        } finally {
            setUpdatingProfile(false);
        }
    };

    // 🔄 Sync verified live selfie completion across student profile, enforcement modal, and server progress tracker
    const handleVerifiedEnforcementPhoto = useCallback(async (updatedStudent: any) => {
        setIsEnforcementLiveCaptureOpen(false);
        setShowLiveFaceRecaptureModal(false);

        const currentProfile = studentProfileRef.current;
        const freshPhotoUrl = updatedStudent?.profilePicture || updatedStudent?.profile_picture || "";

        if (updatedStudent) {
            setStudentProfile(prev => {
                const currentDyn = (prev?.dynamicFields && typeof prev.dynamicFields === "object") ? prev.dynamicFields : {};
                const updatedDyn = (updatedStudent?.dynamicFields && typeof updatedStudent.dynamicFields === "object") ? updatedStudent.dynamicFields : {};
                const mergedDyn = {
                    ...currentDyn,
                    ...updatedDyn,
                    requiresFaceRecapture: false,
                };
                if (mergedDyn.dynamicFields && typeof mergedDyn.dynamicFields === "object") {
                    mergedDyn.dynamicFields = {
                        ...mergedDyn.dynamicFields,
                        requiresFaceRecapture: false,
                    };
                }
                const updated = prev ? {
                    ...prev,
                    ...updatedStudent,
                    profilePicture: freshPhotoUrl || prev.profilePicture,
                    faceDescriptor: updatedStudent.faceDescriptor || updatedStudent.face_descriptor || prev.faceDescriptor,
                    dynamicFields: mergedDyn,
                } : updatedStudent;
                if (typeof window !== "undefined") {
                    try {
                        localStorage.setItem("cachedStudentData", JSON.stringify(updated));
                    } catch (e) {}
                }
                return updated;
            });
        }

        const photoFields = enforcedMissingFields.filter(isPhotoEnforcementField);
        if (photoFields.length > 0) {
            setEnforcementPhotoVerified(true);
            setEnforcementFormData(prev => {
                const next = { ...prev };
                photoFields.forEach(f => {
                    next[f.fieldId] = freshPhotoUrl || "verified";
                });
                return next;
            });

            // Ensure server field progress tracker marks Profile Photo completed (never rely on Firebase UID)
            if (currentProfile?._id || currentProfile?.id) {
                try {
                    await fetch(`/api/admin/field-enforcement/progress${getTenantParam()}`, {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({
                            studentId: currentProfile._id || currentProfile.id,
                            registrationId: currentProfile.registrationId,
                            email: currentProfile.email,
                            hostelName: currentProfile.hostelName,
                            fieldIds: photoFields.map(f => f.fieldId),
                        }),
                    });
                } catch (err) {
                    console.warn("Failed to sync verified photo field progress:", err);
                }
            }

            const remainingFields = enforcedMissingFields.filter(f => !isPhotoEnforcementField(f));
            if (remainingFields.length === 0) {
                setShowFieldEnforcementModal(false);
                setEnforcedMissingFields([]);
                setEnforcementPhotoVerified(false);
            }
        }
    }, [enforcedMissingFields, tenantFromUrl]);

    // ⚡ FIELD ENFORCEMENT: Save dynamically enforced fields
    const handleFieldEnforcementSubmit = async () => {
        if (!studentProfile) return;

        // 1. Check all required fields are filled (Profile Photo MUST pass live camera anti-spoofing)
        const emptyFields = enforcedMissingFields.filter(f => {
            if (isPhotoEnforcementField(f)) {
                return !enforcementPhotoVerified;
            }
            const val = enforcementFormData[f.fieldId];
            return !val || (typeof val === 'string' && val.trim() === '');
        });

        if (emptyFields.length > 0) {
            alert(`Please complete all required fields: ${emptyFields.map(f => f.fieldLabel).join(', ')}`);
            return;
        }

        // 2. ⚡ DIRTY CHECK: Reject old unchanged values (skip verified live selfie)
        const unchangedFields = enforcedMissingFields.filter(f => {
            if (isPhotoEnforcementField(f)) return false;
            const oldVal = (f.currentValue || '').toString().trim();
            if (!oldVal) return false; // Was empty in database, any valid value is accepted
            const newVal = (enforcementFormData[f.fieldId] || '').toString().trim();
            if (f.fieldId === 'dob' || f.fieldId === 'joiningDate') {
                const oldFmt = formatDateDDMMYYYY(oldVal) || oldVal;
                const newFmt = formatDateDDMMYYYY(newVal) || newVal;
                return newFmt.toUpperCase() === oldFmt.toUpperCase();
            }
            return newVal.toUpperCase() === oldVal.toUpperCase();
        });

        if (unchangedFields.length > 0) {
            const fieldDetails = unchangedFields.map(f => `• ${f.fieldLabel}: Matches your previous record ("${f.currentValue}")`).join('\n');
            alert(`⚠️ Update is required!\n\nThe following field(s) were submitted without changes:\n${fieldDetails}\n\nPlease enter the new, updated information assigned to you.`);
            return;
        }

        // 3. 🎓 ERP ID VALIDATION: Enforce strict college prefix and reject dummy/phone/room inputs (Bypassed for Admins & Guests)
        const isGuestOrAdmin = Boolean(
            studentProfile?.registrationId?.toUpperCase().startsWith("GUEST") ||
            (studentProfile as any)?.role === "admin" ||
            (studentProfile as any)?.isAdmin
        );

        if (!isGuestOrAdmin) {
            for (const f of enforcedMissingFields) {
                if (isErpField(f.fieldId, f.fieldLabel)) {
                    const val = enforcementFormData[f.fieldId] || '';
                    const collegeInfo = resolveCollegeAndErpPrefix(studentProfile);
                    const validation = validateErpId(val, studentProfile?.collegeName || collegeInfo.college);
                    if (!validation.isValid) {
                        alert(`⚠️ Invalid ERP ID:\n\n${validation.error}\n\nPlease check your College ID Card / Fee Receipt, or contact your College ERP Coordinator.`);
                        return;
                    }
                }
            }
        }

        try {
            setSavingEnforcementFields(true);

            const updateData: Record<string, string> = {};
            for (const f of enforcedMissingFields) {
                // Skip profilePicture — already verified & saved with 128-D/512-D descriptors via /api/student/retake-photo
                if (isPhotoEnforcementField(f)) continue;
                let val = (enforcementFormData[f.fieldId] || '').trim();
                if (f.fieldId === 'email') {
                    val = val.toLowerCase();
                    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val)) {
                        alert(`⚠️ Please enter a valid email address for ${f.fieldLabel}.`);
                        setSavingEnforcementFields(false);
                        return;
                    }
                }
                if (['phoneNumber', 'fatherNumber', 'motherNumber', 'localGuardianPhoneNumber'].includes(f.fieldId)) {
                    const digits = val.replace(/\D/g, '');
                    if (digits.length !== 10) {
                        alert(`⚠️ Please enter a valid 10-digit phone number for ${f.fieldLabel}.`);
                        setSavingEnforcementFields(false);
                        return;
                    }
                    val = digits;
                }
                if (isErpField(f.fieldId, f.fieldLabel)) {
                    val = val.toUpperCase().replace(/\s+/g, '');
                    updateData['erpInformation'] = val;
                    updateData['erpId'] = val;
                }
                updateData[f.fieldId] = val;
            }

            let updatedStudentResult = studentProfile;
            if (Object.keys(updateData).length > 0) {
                const response = await fetch(`/api/students/${studentProfile._id}${getTenantParam()}`, {
                    method: "PATCH",
                    headers: { 
                        "Content-Type": "application/json",
                        "x-user-type": "student",
                        "x-student-id": String(studentProfile._id || studentProfile.id || ""),
                        "x-student-email": String(studentProfile.email || (studentProfile as any).studentEmail || "").toLowerCase().trim(),
                        "x-registration-id": String(studentProfile.registrationId || "").toUpperCase().trim(),
                    },
                    body: JSON.stringify(updateData),
                });

                const data = await response.json().catch(() => null);
                if (!response.ok) throw new Error(data?.error || `Failed to update profile: ${response.status}`);
                if (!data?.success) throw new Error(data?.error || "Failed to update profile");
                updatedStudentResult = {
                    ...studentProfile,
                    ...data.student,
                    profilePicture: data.student?.profilePicture || studentProfile.profilePicture,
                    faceDescriptor: data.student?.faceDescriptor || studentProfile.faceDescriptor,
                };
            }

            // ⚡ Mark fields as completed using Student ID & Email ID (never Firebase UID)
            try {
                await fetch(`/api/admin/field-enforcement/progress${getTenantParam()}`, {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                        studentId: studentProfile._id,
                        registrationId: studentProfile.registrationId,
                        email: studentProfile.email,
                        hostelName: studentProfile.hostelName,
                        fieldIds: enforcedMissingFields.map(f => f.fieldId)
                    })
                });
            } catch (err) {
                console.error("Failed to sync field progress to tracker:", err);
            }

            setStudentProfile(updatedStudentResult);
            if (typeof window !== "undefined") {
                try {
                    localStorage.setItem("cachedStudentData", JSON.stringify(updatedStudentResult));
                } catch (e) {}
            }
            setShowFieldEnforcementModal(false);
            setEnforcedMissingFields([]);
            setEnforcementPhotoVerified(false);
            setIsEnforcementLiveCaptureOpen(false);
            const successMsg = enforcementConfig?.successMessage || "All required fields have been completed! Thank you.";
            alert(`✅ ${successMsg}`);
        } catch (error: any) {
            console.error("Error saving enforced fields:", error);
            alert(error.message || "Failed to save details. Please try again.");
        } finally {
            setSavingEnforcementFields(false);
        }
    };

    const handleCheckIn = async () => {
        if (!studentProfile) return;

        try {
            setCheckingIn(true);
            const deviceId = getStoredDeviceId();

            const response = await fetch("/api/students/status", {
                method: "PATCH",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({
                    studentId: studentProfile._id,
                    status: "in",
                    deviceId: deviceId,
                }),
            });

            if (!response.ok) {
                throw new Error(`Failed to check in: ${response.status}`);
            }

            const data = await response.json();
            if (data.error) throw new Error(data.error);

            if (data.student) {
                const studentData = {
                    ...data.student,
                    studentStatus: "in"
                };
                setStudentProfile(studentData);
                alert("Successfully checked in!");
            }
        } catch (error: any) {
            console.error("Error checking in:", error);
            alert(error.message || "Failed to check in. Please try again.");
        } finally {
            setCheckingIn(false);
        }
    };

    const getStatusColor = (status: string) => {
        switch (status) {
            case "allowed":
                return "bg-green-100 text-green-800";
            case "rejected":
                return "bg-red-100 text-red-800";
            case "pending":
                return "bg-yellow-100 text-yellow-800";
            default:
                return "bg-gray-100 text-gray-800";
        }
    };

    const getInitials = (name: string) => {
        return name
            .split(" ")
            .map((n) => n[0])
            .join("")
            .toUpperCase()
            .slice(0, 2);
    };

    const getAccurateLocation = () => {
        if (!navigator.geolocation) {
            alert("Geolocation is not supported by your browser");
            return;
        }

        setIsLocationChecking(true);
        setGpsLockStatus('locking');
        setIsWifiFallback(false);
        setLockProgress(10);
        setGpsAccuracy(null);

        let watchId: number | null = null;
        let isCompleted = false;
        let bestPosition: GeolocationPosition | null = null;
        let optimizationTimer: NodeJS.Timeout | null = null;

        // ⚡ 100% RELIABILITY: WiFi IP Check
        // If student is on Hostel WiFi, bypass GPS.
        const verifyWifiOnLock = async () => {
            try {
                const tenantParam = getTenantParam();
                let res = await fetch(`/api/check-network${tenantParam}`, { cache: 'no-store' });
                let data = res.ok ? await res.json() : null;

                if (!data?.isWhitelisted) {
                    try {
                        const ipRes = await fetch("https://api.ipify.org?format=json");
                        const ipData = await ipRes.json();
                        if (ipData?.ip) {
                            const verifyRes = await fetch(`/api/check-network?ip=${encodeURIComponent(ipData.ip)}${getTenantParam(false)}`, { cache: 'no-store' });
                            if (verifyRes.ok) data = await verifyRes.json();
                        }
                    } catch (e) {}
                }

                if (data && data.success && data.isWhitelisted && !isCompleted) {
                    console.log("📶 Verified via Hostel WiFi IP:", data.ip);
                    isCompleted = true;
                    if (watchId !== null) navigator.geolocation.clearWatch(watchId);
                    if (optimizationTimer !== null) clearTimeout(optimizationTimer);

                    setIsOnCampusWifi(true);
                    setIsAtHostel(true);
                    verifiedCoordsRef.current = { lat: 0, lng: 0, accuracy: 10 };
                    setIsLocationChecking(false);
                    setGpsLockStatus('locked');
                    setLockProgress(100);
                    showToast("Verification Success✔️ (WiFi Mode) You are connected to the campus network. Daily Attendance / Leave Request button is now active.", "success");
                } else {
                    setIsOnCampusWifi(false);
                }
            } catch (e) {
                console.error("WiFi check failed", e);
                setIsOnCampusWifi(false);
            }
        };
        verifyWifiOnLock();

        // Helper to finish verification
        const performVerification = (position: GeolocationPosition) => {
            // 📶 IF CONNECTED TO CAMPUS WIFI: Campus WiFi takes priority over cell tower GPS noise!
            if (isOnCampusWifi) {
                setIsAtHostel(true);
                verifiedCoordsRef.current = { lat: 0, lng: 0, accuracy: 10 };
                setIsLocationChecking(false);
                setGpsLockStatus('locked');
                setLockProgress(100);
                showToast("Verification Success✔️ (WiFi Mode) You are connected to the campus network. Daily Attendance / Leave Request button is now active.", "success");
                return;
            }

            const { accuracy, latitude, longitude } = position.coords;

            let isInsideAny = false;
            let matchedLocation: any = null;
            let closestInfo = { distance: Infinity, radius: 0, name: studentProfile?.hostelName || "Hostel" };
            let assignedHostelInfo: any = null;

            const locationsToTest = hostelLocations && hostelLocations.length > 0 ? hostelLocations : [];

            const results = locationsToTest.map((loc: any) => {
                const dist = calculateDistance(latitude, longitude, loc.lat, loc.lng);

                const effectiveRadius = overlapRadius ? (loc.radius + 30) : loc.radius;
                const isVerified = dist <= effectiveRadius;

                const studentHostel = studentProfile?.hostelName?.toLowerCase() || "";
                const locName = (loc.name || "").toLowerCase();

                const isExactMatch = studentHostel === locName;
                const isPartialMatch = studentHostel.includes(locName) || locName.includes(studentHostel);
                const isAssignedHostel = isExactMatch || isPartialMatch;

                if (isAssignedHostel) {
                    if (!assignedHostelInfo || isExactMatch) {
                        assignedHostelInfo = { ...loc, distance: dist, radius: effectiveRadius, officialName: studentProfile?.hostelName };
                    }
                }

                const validMatch = prioritizeAssignedHostel ? (isVerified && isAssignedHostel) : isVerified;

                if (validMatch) {
                    isInsideAny = true;
                    if (!matchedLocation || dist < matchedLocation.distance) {
                        matchedLocation = { ...loc, distance: dist };
                    }
                }

                if (dist < closestInfo.distance) {
                    closestInfo = { distance: dist, radius: effectiveRadius, name: loc.name };
                }
                return { ...loc, distance: dist, isVerified: validMatch };
            });

            setLocationVerificationResults(results);
            setLastCheckAccuracy(Math.round(accuracy));

            if (isInsideAny && matchedLocation) {
                setIsAtHostel(true);
                verifiedCoordsRef.current = { lat: latitude, lng: longitude, accuracy: Math.round(accuracy) };
                const displayName = (prioritizeAssignedHostel && studentProfile?.hostelName) ? studentProfile.hostelName : (matchedLocation.name || "Hostel");
                showToast(`Verification Success✔️, You are ${Math.round(matchedLocation.distance)}m away from ${displayName}. (Accuracy: ${Math.round(accuracy)}m). Daily Attendance / Leave Request button is now active.`, "success");
                
                // ⚡ AUTO-SYNC STATUS: If student is inside campus, force fetch latest status from DB
                if (studentProfile) {
                    const queryParam = studentProfile.firebaseUID
                        ? `firebaseUID=${studentProfile.firebaseUID}`
                        : `email=${encodeURIComponent(studentProfile.email || '')}`;
                    fetch(`/api/students?${queryParam}&minimal=true${getTenantParam(false)}`, { cache: 'no-store' })
                        .then(res => res.json())
                        .then(data => {
                            if (data.student?.studentStatus) {
                                console.log("⚡ [Location Verified] Syncing server status:", data.student.studentStatus);
                                setStudentProfile(prev => prev ? ({ ...prev, studentStatus: data.student.studentStatus }) : prev);
                                localStorage.setItem("studentStatus", data.student.studentStatus);
                            }
                        })
                        .catch(e => console.error("Auto-sync status after location verification failed:", e));
                }
            } else {
                setIsAtHostel(false);
                const displayInfo = (prioritizeAssignedHostel && assignedHostelInfo) ? assignedHostelInfo : closestInfo;
                const displayName = (displayInfo.name && displayInfo.name.trim() !== "") ? displayInfo.name : (studentProfile?.hostelName || "Hostel");

                if (!isFinite(displayInfo.distance) || displayInfo.distance === Infinity) {
                    showToast(`Verification failed❌ (GPS Accuracy: ${Math.round(accuracy)}m). Cell tower signal detected. Please connect to Campus WiFi or move closer to hostel.`, "error");
                } else {
                    showToast(`Verification failed❌, You are ${Math.round(displayInfo.distance)}m away from ${displayName}. (Accuracy: ${Math.round(accuracy)}m). You must be within hostel radius.`, "error");
                }
            }
        };

        const finish = (pos: GeolocationPosition) => {
            if (isCompleted) return;
            isCompleted = true;
            if (watchId !== null) navigator.geolocation.clearWatch(watchId);
            if (optimizationTimer !== null) clearTimeout(optimizationTimer);

            setGpsLockStatus('locked');
            setLockProgress(100);

            // Instant UI transition
            setTimeout(() => {
                setIsLocationChecking(false);
                performVerification(pos);
            }, 100);
        };

        // 2. Fallback: WiFi/Cell (Low Accuracy) - Only if GPS completely fails
        const tryWifiFallback = () => {
            if (isCompleted) return;
            console.log("📶 GPS timed out, trying WiFi/Cell fallback...");
            setIsWifiFallback(true);
            setLockProgress(50); // Reset progress for visual feedback

            navigator.geolocation.getCurrentPosition(
                (pos) => finish(pos),
                (err) => {
                    if (isCompleted) return;
                    console.error("WiFi Fallback failed:", err.message || err.code || err);

                    // CRITICAL: Even if everything fails, if we had a "bestPosition" from GPS earlier, USE IT.
                    if (bestPosition) {
                        console.log("Using cached best position despite final error");
                        finish(bestPosition);
                    } else {
                        isCompleted = true;
                        setIsLocationChecking(false);

                        // 🛠️ DEVELOPMENT BYPASS: If testing on localhost, mock location success so local testing doesn't get blocked
                        if (typeof window !== "undefined" && (window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1")) {
                            console.log("🛠️ [Developer Bypass] Mocking location verification on localhost");
                            setIsAtHostel(true);
                            setGpsLockStatus('locked');
                            setLockProgress(100);
                            alert("🛠️ [Dev Mode] Geolocation failed but bypassed on localhost. Verification Success✔️");
                        } else {
                            setGpsLockStatus('error');
                            alert("Could not detect location. Please enable Location Services & WiFi.");
                        }
                    }
                },
                { enableHighAccuracy: false, timeout: 4000, maximumAge: 10000 }
            );
        };



        // 1. Primary: High Accuracy GPS
        console.log("🚀 Starting GPS Lock (High Accuracy)...");

        // SAFETY TIMEOUT: Force a decision after 10 seconds (User requested maximum 10s limit)
        const masterTimeout = setTimeout(() => {
            if (!isCompleted) {
                if (bestPosition) {
                    console.log("⏱️ Time limit reached. Using best available GPS signal.");
                    finish(bestPosition);
                } else {
                    tryWifiFallback();
                }
            }
        }, 10000);

        watchId = navigator.geolocation.watchPosition(
            (position) => {
                if (isCompleted) return;

                const acc = position.coords.accuracy;
                setGpsAccuracy(Math.round(acc));

                // Always update best available
                if (!bestPosition || acc < bestPosition.coords.accuracy) {
                    bestPosition = position;
                    setLockProgress((p) => Math.min(90, p + 15));
                }

                // ⚡ INSTANT ACCEPT: < 50m
                if (acc <= 50) {
                    finish(position);
                    return;
                }

                // ⚡ QUICK ACCEPT: < 150m (Solves the 104m sticking issue)
                // Wait just 1.5s to see if it gets better, then take it.
                if (acc <= 200 && !optimizationTimer) {
                    setLockProgress(75);
                    optimizationTimer = setTimeout(() => {
                        if (!isCompleted) finish(bestPosition || position);
                    }, 1500);
                }
            },
            (err) => {
                console.warn("GPS Watch Error:", err);
                // Don't fail immediately on minor errors, wait for masterTimeout
                // unless it's a PERMISSION_DENIED
                if (err.code === 1) { // Permission Denied
                    if (masterTimeout) clearTimeout(masterTimeout);
                    isCompleted = true;
                    setIsLocationChecking(false);
                    alert("Location permission denied. Please enable location permissions.");
                }
            },
            { enableHighAccuracy: true, timeout: 10000, maximumAge: 10000 }
        );
    };

    const handleAcknowledge = async (notificationId: string) => {
        if (!studentProfile) return;
        try {
            setIsAcknowledging(true);
            const response = await fetch("/api/student/notifications", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    studentId: studentProfile._id,
                    notificationId
                }),
            });
            if (!response.ok) throw new Error(`Failed to acknowledge: ${response.status}`);
            const data = await response.json();
            if (data.success) {
                // Save to local storage to hide "always"
                const currentDismissed = JSON.parse(localStorage.getItem("dismissed_notifs") || "[]");
                if (!currentDismissed.includes(notificationId)) {
                    currentDismissed.push(notificationId);
                    localStorage.setItem("dismissed_notifs", JSON.stringify(currentDismissed));
                    setSessionDismissedIds(currentDismissed);
                }

                setShowNotifPopup(false);
                // Check for next notification
                const remaining = notifications.filter((n: any) => n._id !== notificationId);
                setNotifications(remaining);
                if (remaining.length > 0) {
                    const nextNotif = remaining[0];
                    setTimeout(() => showNotification(nextNotif), 500);
                }
            }
        } catch (error) {
            console.error("Error acknowledging notification:", error);
        } finally {
            setIsAcknowledging(false);
        }
    };

    const startCamera = async () => {
        try {
            // ⚡ CLEAN RESET: Clear all cached detection refs to prevent instant stale error on re-opening
            isProcessingRef.current = false;
            isAnalyzingBiometricsRef.current = false;
            matchStreakRef.current = 0;
            mismatchStreakRef.current = 0;
            greenBoxStartTimeRef.current = null;
            latestDetectionRef.current = null;
            // Pre-warm speechSynthesis on user gesture so "Thank you" plays in milliseconds after server check
            try {
                if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
                    const warmup = new SpeechSynthesisUtterance(" ");
                    warmup.volume = 0;
                    window.speechSynthesis.speak(warmup);
                }
            } catch {}
            consecutiveFailuresRef.current = 0;
            consecutiveSpoofCountRef.current = 0;
            steadyHoldCountRef.current = 0;
            setScanHoldProgress(0);
            setLiveBiometricScore(0);
            setFaceDetected(false);
            setFaceBox(null);
            setIsCameraReady(false);
            setDistanceInfo({
                status: 'none',
                cm: 0,
                message: 'Align Face in Frame',
                percent: 0
            });
            setAttendanceStep('idle');
            setAttendanceFailedReason('');

            // 1. Immediately open modal with "Opening camera..."
            cameraCancelledRef.current = false;
            if (cameraStreamRef.current) {
                cameraStreamRef.current.getTracks().forEach((track) => {
                    try { track.stop(); } catch {}
                });
                cameraStreamRef.current = null;
            }
            setCameraActive(true);

            // 2. ⚡ INSTANT HARDWARE STREAM (Universal 640x480 standard, starts in < 300ms)
            // Zero delay: request native sensor resolution directly
            const streamPromise = navigator.mediaDevices.getUserMedia({
                video: {
                    facingMode: 'user',
                    width: { ideal: 640 },
                    height: { ideal: 480 }
                },
                audio: false
            }).catch((constraintErr: any) => {
                const name = constraintErr?.name || '';
                if (
                    name === 'NotAllowedError' ||
                    name === 'PermissionDeniedError' ||
                    name === 'NotReadableError' ||
                    name === 'TrackStartError'
                ) {
                    throw constraintErr;
                }
                return navigator.mediaDevices.getUserMedia({
                    video: { facingMode: 'user' },
                    audio: false
                });
            });

            // 3. ⚡ NON-BLOCKING DESCRIPTOR CACHE CHECK (defer face-api model/WebGL warmup until first camera frame is visible)
            if (!referenceDescriptorRef.current || referenceDescriptorRef.current.length < 68) {
                let ref = studentProfile?.faceDescriptor;
                if (typeof ref === 'string') {
                    try { ref = JSON.parse(ref); } catch (e) {}
                }
                if (Array.isArray(ref) && ref.length >= 68) {
                    referenceDescriptorRef.current = ref;
                } else {
                    const regId = studentProfile?.registrationId || studentProfile?._id || '';
                    if (regId) {
                        getBiometricDescriptor(regId).then((cached) => {
                            if (cached?.isValid && cached.descriptor && cached.descriptor.length >= 68) {
                                referenceDescriptorRef.current = cached.descriptor;
                            }
                        }).catch(() => {});
                    }
                }
            }

            // 4. Await only the camera hardware stream
            const stream = await streamPromise;

            if (stream && cameraCancelledRef.current) {
                stream.getTracks().forEach((track) => {
                    try { track.stop(); } catch {}
                });
                return;
            }

            // 5. ⚡ INSTANT PLAYBACK & CLEAN STREAM ATTACH (waits for first real frame — zero black screen flash)
            if (stream) {
                cameraStreamRef.current = stream;
                const videoEl = videoRef.current;
                if (videoEl) {
                    if (videoEl.srcObject !== stream) {
                        videoEl.srcObject = stream;
                    }
                    videoEl.setAttribute('playsinline', 'true');
                    videoEl.muted = true;
                    videoEl.play().catch(() => {});
                    waitForStudentFirstFrame(videoEl);
                }
                // If videoEl is not mounted yet on this render tick, the safety-net useEffect attaches it immediately on mount.
            }

            // 6. ⚡ INSTANT: Start detection loop immediately
            setFaceMatchStep('detecting');
            livenessTrackerRef.current.reset();
            livenessFramesRef.current = 0;
            setLivenessStatus({
                hasBlinked: false,
                isStaticImage: false,
                guidance: "Align face inside frame",
                blinkCount: 0,
            });
        } catch (err: any) {
            console.error("Camera error:", err);
            const name = err?.name || '';
            const msg =
                name === 'NotAllowedError' || name === 'PermissionDeniedError'
                    ? "Camera permission denied. Please allow camera access in browser/app settings and try again."
                    : name === 'NotReadableError' || name === 'TrackStartError'
                    ? "Camera is busy in another app. Close the other app and try again."
                    : name === 'NotFoundError' || name === 'DevicesNotFoundError'
                    ? "No camera found on this device."
                    : "Could not access camera. Please ensure permissions are granted and try again.";
            stopCamera();
            setIsMarkingAttendance(false);
            setAttendanceStep('idle');
            showToast(msg, "error");
        }
    };

    const stopCamera = () => {
        cameraCancelledRef.current = true;
        livenessTrackerRef.current.reset();
        livenessFramesRef.current = 0;
        if (cameraStreamRef.current) {
            cameraStreamRef.current.getTracks().forEach((track) => {
                try { track.stop(); } catch {}
            });
            cameraStreamRef.current = null;
        }
        if (videoRef.current && videoRef.current.srcObject) {
            const stream = videoRef.current.srcObject as MediaStream;
            stream.getTracks().forEach((track) => {
                try { track.stop(); } catch {}
            });
            videoRef.current.srcObject = null;
        }
        if (detectionIntervalRef.current) {
            clearTimeout(detectionIntervalRef.current);
            detectionIntervalRef.current = null;
        }
        setIsCameraReady(false);
        setCameraActive(false);
        setFaceDetected(false);
        setFaceBox(null);
        setLiveBiometricScore(0);
        isAnalyzingBiometricsRef.current = false;
        matchStreakRef.current = 0;
        mismatchStreakRef.current = 0;
    };

    useEffect(() => {
        return () => {
            stopCamera();
        };
    }, []);

    const performFaceVerification = async (existingRes?: any): Promise<{
        percentage: number;
        status: 'auto-approved' | 'flagged' | 'manual-override' | 'rejected';
        reason?: string;
        image?: string;
        clientDescriptor?: number[];
        box?: any;
        faceFivePoints?: Array<[number, number]>;
        faceFivePointsDims?: { width: number; height: number };
    } | null> => {
        if (!videoRef.current) return null;

        if (!studentProfile?.profilePicture) {
            setFaceMatchStep('error');
            alert("Verification Error: No profile picture found. Please update your profile first.");
            stopCamera();
            setIsMarkingAttendance(false);
            return null;
        }

        try {
            setFaceMatchStep('matching');
            setFaceMatchProgress(20);

            // 1. Retrieve verified reference descriptor (Priority: memory -> local IndexedDB vault -> server fallback)
            let referenceDescriptor = referenceDescriptorRef.current || studentProfile.faceDescriptor;
            const regId = studentProfile.registrationId || studentProfile._id || (studentProfile as any)?.id || '';

            if ((!referenceDescriptor || referenceDescriptor.length < 68) && regId) {
                const cachedVault = await getBiometricDescriptor(regId);
                if (cachedVault?.isValid && cachedVault.descriptor && cachedVault.descriptor.length >= 68) {
                    referenceDescriptor = cachedVault.descriptor;
                    referenceDescriptorRef.current = referenceDescriptor;
                } else if (cachedVault && !cachedVault.isValid) {
                    stopCamera();
                    setFaceMatchStep('error');
                    setIsMarkingAttendance(false);
                    showToast("Security Alert: Local biometric descriptor integrity check failed. Please re-save photo from profile.", "error");
                    return null;
                }
            }

            // Fallback emergency fetch from API if not yet in vault
            if (!referenceDescriptor || referenceDescriptor.length < 68) {
                try {
                    const fbUid = studentProfile.firebaseUID || (studentProfile as any)?.firebaseUid || '';
                    const email = studentProfile.email || '';
                    const param = fbUid ? `firebaseUID=${encodeURIComponent(fbUid)}` : (email ? `email=${encodeURIComponent(email)}` : `studentId=${encodeURIComponent(regId)}`);
                    const res = await fetch(`/api/students/face-descriptor?${param}${getTenantParam(false)}`, { cache: 'no-store' });
                    if (res.ok) {
                        const data = await res.json();
                        if (data.success && Array.isArray(data.faceDescriptor) && data.faceDescriptor.length >= 68) {
                            referenceDescriptor = data.faceDescriptor;
                            referenceDescriptorRef.current = referenceDescriptor || null;
                            if (studentProfile) {
                                studentProfile.faceDescriptor = referenceDescriptor;
                            }
                            await saveBiometricDescriptor({
                                registrationId: data.registrationId || regId,
                                studentId: data.studentId || studentProfile._id,
                                email: data.email || email,
                                descriptor: referenceDescriptor || []
                            });
                        }
                    }
                } catch (e) {}
            }

            if (!referenceDescriptor || referenceDescriptor.length < 68) {
                console.warn("⚠️ Attendance blocked: Student has no registered face descriptor.");
                setFaceMatchStep('error');
                stopCamera();
                setIsMarkingAttendance(false);
                showToast(
                    "Face Not Registered! Please go to your Profile → Update Photo to register your face first.",
                    "error"
                );
                return null;
            }

            // 2. Exact Same 640px Canvas Normalization (Matches Onboarding & Photo Retake exactly)
            const video = videoRef.current;
            const vW = video.videoWidth || 640;
            const vH = video.videoHeight || 480;

            const maxDim = 640;
            let targetW = vW;
            let targetH = vH;
            if (targetW > targetH) {
                targetH = Math.round((targetH / targetW) * maxDim);
                targetW = maxDim;
            } else {
                targetW = Math.round((targetW / targetH) * maxDim);
                targetH = maxDim;
            }

            const canvas = document.createElement('canvas');
            canvas.width = targetW;
            canvas.height = targetH;
            const ctx = canvas.getContext('2d', { willReadFrequently: true });
            if (!ctx) return null;

            ctx.drawImage(video, 0, 0, targetW, targetH);

            const scaleX = targetW / vW;
            const scaleY = targetH / vH;
            const rawBox = existingRes?.detection?.box;
            const boxOnCanvas = rawBox ? {
                x: rawBox.x * scaleX,
                y: rawBox.y * scaleY,
                width: rawBox.width * scaleX,
                height: rawBox.height * scaleY
            } : undefined;

            // 🛡️ [FRAUD SHIELD - CHECK 1] LOCAL MOBILE SCREEN DISPLAY & VIDEO REPLAY DETECTOR
            // Evaluates specular glass reflection hotspots, LCD/OLED Moiré lattice grid, and phone bezels
            setFaceMatchProgress(35);
            if (boxOnCanvas) {
                const screenCheck = faceMatching.detectMobileScreenDisplay(canvas, boxOnCanvas);
                if (screenCheck.isSpoof) {
                    console.warn("🛑 [Fraud Shield 1/4] Screen/Replay Spoof Blocked locally:", screenCheck.reason);
                    stopCamera();
                    setFaceMatchStep('error');
                    setIsMarkingAttendance(true);
                    setAttendanceStep('failed');
                    const reasonMsg = screenCheck.reason || "Mobile Screen Display / Video Replay Detected! Please present your real face.";
                    setAttendanceFailedReason(reasonMsg);
                    showToast(reasonMsg, "error");
                    return {
                        percentage: 0,
                        status: 'rejected',
                        reason: reasonMsg
                    };
                }
            }

            // 🛡️ [FRAUD SHIELD - CHECK 2] LOCAL PRINTED PHOTO / ID CARD BORDER & BLUR DETECTOR
            // Evaluates multi-point edge borders (photo-of-photo) and 8-neighbor Laplacian sharpness
            setFaceMatchProgress(50);
            const photoQuality = faceMatching.assessPhotoQuality(canvas);
            if (photoQuality.isPhotoOfPhoto) {
                console.warn("🛑 [Fraud Shield 2/4] Printed Photo / Card Border Blocked locally:", photoQuality.reason);
                stopCamera();
                setFaceMatchStep('error');
                setIsMarkingAttendance(true);
                setAttendanceStep('failed');
                const reasonMsg = photoQuality.reason || "Printed Photo / Paper ID Card Detected! Please present your real physical face.";
                setAttendanceFailedReason(reasonMsg);
                showToast(reasonMsg, "error");
                return {
                    percentage: 0,
                    status: 'rejected',
                    reason: reasonMsg
                };
            }

            if (photoQuality.isBlurry) {
                console.warn("🛑 [Fraud Shield 2/4] Motion Blur Detected locally:", photoQuality.reason);
                stopCamera();
                setFaceMatchStep('error');
                setIsMarkingAttendance(true);
                setAttendanceStep('failed');
                const reasonMsg = photoQuality.reason || "Photo is too blurry. Please hold camera steady in good lighting.";
                setAttendanceFailedReason(reasonMsg);
                showToast(reasonMsg, "error");
                return {
                    percentage: 0,
                    status: 'rejected',
                    reason: reasonMsg
                };
            }

            // 🛡️ [FRAUD SHIELD - CHECK 3] LOCAL FEATURE EXTRACTION (SSD-MobileNet V1 @ 640px)
            // Uses the EXACT same neural model & 640px canvas used during student photo registration
            setFaceMatchProgress(65);
            const liveDet = await faceMatching.detectFace(canvas, true, true);

            if (!liveDet || !liveDet.descriptor || liveDet.descriptor.length < 68) {
                console.warn("🛑 [Fraud Shield 3/4] Live face descriptor extraction failed");
                stopCamera();
                setFaceMatchStep('error');
                setIsMarkingAttendance(true);
                setAttendanceStep('failed');
                const reasonMsg = "Face not clearly visible. Please align your face inside the frame and look directly at the camera.";
                setAttendanceFailedReason(reasonMsg);
                showToast(reasonMsg, "error");
                return {
                    percentage: 0,
                    status: 'rejected',
                    reason: reasonMsg
                };
            }

            // Multi-Face Guard: Prevent proxy attendance with multiple people in frame
            if (liveDet.multipleFacesDetected || (liveDet.faceCount && liveDet.faceCount > 1)) {
                console.warn("🛑 [Fraud Shield 3/4] Multiple faces detected in frame");
                stopCamera();
                setFaceMatchStep('error');
                setIsMarkingAttendance(true);
                setAttendanceStep('failed');
                const reasonMsg = "Multiple faces detected! Only the registered student must be in front of the camera.";
                setAttendanceFailedReason(reasonMsg);
                showToast(reasonMsg, "error");
                return {
                    percentage: 0,
                    status: 'rejected',
                    reason: reasonMsg
                };
            }

            // 🛡️ [FRAUD SHIELD - CHECK 4] INSTANT 1:1 LOCAL BIOMETRIC MATCH (>= 75% THRESHOLD)
            // Compares live 128-D embedding directly against locally verified reference descriptor (<0.001ms)
            setFaceMatchProgress(78);
            const localMatch = verifyFaceLocally(liveDet.descriptor, referenceDescriptor);
            console.log(`📏 [Fraud Shield 4/4] 1:1 Local Verification: Distance=${localMatch.distance}, Score=${localMatch.score}%, isMatch=${localMatch.isMatch}`);

            // 🛑 STOP IMMEDIATELY IF NOT MATCHED: NEVER SEND IMPOSTORS TO THE SERVER!
            if (!localMatch.isMatch || localMatch.score < 75) {
                console.warn(`🛑 [Fraud Shield Intercepted] Identity Mismatch (${localMatch.score}% < 75%). Zero server traffic sent.`);
                stopCamera();
                setFaceMatchStep('error');
                setIsMarkingAttendance(true);
                setAttendanceStep('failed');
                const reasonMsg = `Identity Mismatch (${localMatch.score}% Accuracy — Need ≥ 75%). Face does not match registered student profile.`;
                setAttendanceFailedReason(reasonMsg);
                showToast(reasonMsg, "error");
                return {
                    percentage: localMatch.score,
                    status: 'rejected',
                    reason: reasonMsg
                };
            }

            // 🛡️ STEP 5: FINAL CONFIRMATION ON RAILWAY SERVER (MiniFASNetV2 ONNX Confirmation + Database Persistence)
            // 🛡️ STEP 5: PREPARE PAYLOAD FOR ATOMIC ATTENDANCE CALL
            // All 4 local fraud checks passed and match score >= 75%!
            setFaceMatchProgress(100);
            stopCamera();
            const liveImageBase64 = canvas.toDataURL('image/jpeg', 0.75);
            return {
                percentage: localMatch.score,
                status: 'auto-approved',
                image: liveImageBase64,
                clientDescriptor: Array.from(liveDet.descriptor),
                box: liveDet.detection?.box || boxOnCanvas,
                faceFivePoints: extractFivePointsFrom68(liveDet.landmarks) || undefined,
                faceFivePointsDims: { width: canvas.width, height: canvas.height },
            };
        } catch (error: any) {
            console.error("Biometric Error:", error);
            stopCamera();
            setFaceMatchStep('error');
            if (error.name !== "NotAllowedError") {
                showToast("Biometric verification failed. Please try again.", "error");
            }
            return null;
        }
    };

    const handleMarkAttendance = async (retryAttempt = 0) => {
        if (!studentProfile) return;

        const isGuestOrAdmin = Boolean(
            (typeof window !== "undefined" && (
                localStorage.getItem("userType") === "admin" ||
                localStorage.getItem("userType") === "warden" ||
                localStorage.getItem("userType") === "superadmin"
            )) ||
            studentProfile?.registrationId?.toUpperCase().startsWith("GUEST") ||
            (studentProfile as any)?.role === "admin" ||
            (studentProfile as any)?.isAdmin
        );

        // 🔒 FIELD ENFORCEMENT CHECK: Hard-block attendance whenever student has active pending enforced fields
        const isPureAdminForAtt = Boolean(
            (typeof window !== "undefined" && (
                localStorage.getItem("userType") === "admin" ||
                localStorage.getItem("userType") === "warden" ||
                localStorage.getItem("userType") === "superadmin"
            )) ||
            (studentProfile as any)?.role === "admin" ||
            (studentProfile as any)?.isAdmin
        );
        if (!isPureAdminForAtt && showFieldEnforcementModal && enforcedMissingFields.length > 0) {
            setShowFieldEnforcementModal(true);
            showToast("⚠️ Action Required: Please complete your mandatory profile details before marking attendance.", "error");
            return;
        }

        // Defer face-api model loading until after first live camera frame renders (handled by useEffect above)
        // so getUserMedia() and video painting get 100% of the main thread on tap.

        // Clear previous error
        setAttendanceError(null);
        setAttendanceStep('idle');

        // 1. Time Verification (Client-side check for immediate feedback)
        const now = new Date();
        const istTimeStr = now.toLocaleTimeString("en-GB", { timeZone: "Asia/Kolkata", hour12: false });
        const istTime = istTimeStr.split(":").slice(0, 2).join(":"); // "HH:mm"

        if (istTime < attendanceWindow.start || istTime > attendanceWindow.end) {
            console.log(`🕒 Attendance refused: Outside window (${istTime} vs ${attendanceWindow.start}-${attendanceWindow.end})`);
            showToast("Attendance will be marked only during the mentioned time.", "success");
            return;
        }
        console.log(`🕒 Attendance window check passed: ${istTime}`);

        // 🛡️ SECURITY CHECK: Mandatory Check-In (QR scan) required
        if (studentProfile.studentStatus === 'out') {
            showToast("🔒 SECURITY RESTRICTION: You are marked OUT. Please scan entry QR first.", "error");
            return;
        }

        if (!isAtHostel) {
            setHighlightLocation(true);
            window.scrollTo({ top: 0, behavior: 'smooth' });
            showToast("📍 Location Verification Required: Please verify your location first by clicking Location Lock or connecting to Campus WiFi.", "warning");
            setTimeout(() => {
                setHighlightLocation(false);
            }, 5000);
            return;
        }

        try {
            setIsMarkingAttendance(true);
            setAttendanceRetryCount(retryAttempt);
            let deviceId = getStoredDeviceId() || deviceIdState;

            // Auto-generate device ID if missing
            if (!deviceId) {
                const generateUUID = () => {
                    if (typeof crypto !== 'undefined' && crypto.randomUUID) {
                        return crypto.randomUUID();
                    }
                    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function (c) {
                        const r = Math.random() * 16 | 0;
                        const v = c === 'x' ? r : (r & 0x3 | 0x8);
                        return v.toString(16);
                    });
                };
                deviceId = generateUUID();
                storeDeviceId(deviceId);
                console.log('📱 Auto-generated device ID:', deviceId);
            }

            // ⚡ RESOLVE ATTENDANCE MODE (2-Tier Hierarchy)
            const studentHostel = (studentProfile.hostelName || '').toLowerCase().trim();
            const matchedHostel = hostelLocations.find((loc: any) => {
                if (!loc || !loc.name) return false;
                const locName = loc.name.toLowerCase().trim();
                return locName === studentHostel || studentHostel.includes(locName) || locName.includes(studentHostel);
            });
            const matchedServerHostel = serverHostelConfigs.find((h: any) => {
                if (!h || !h.name) return false;
                const hName = (h.name || '').toLowerCase().trim();
                return hName === studentHostel || studentHostel.includes(hName) || hName.includes(studentHostel);
            });

            // Tier 1: Live hostel attendance mode policy (CAM, GPS, BIO)
            const liveHostelMode = matchedServerHostel?.attendanceMode || matchedHostel?.attendanceMode || 'strict';

            // Tier 2: Individual student exception (e.g. broken camera override)
            // If student profile has 'default' (or empty) -> follows Tier 1 Hostel Mode.
            // If student profile was manually set to 'gps-only', 'strict', or 'biometric' -> uses that exception!
            const hostelAttendanceMode = (studentProfile.attendanceMode && studentProfile.attendanceMode !== 'default')
                ? studentProfile.attendanceMode
                : liveHostelMode;

            // ⚡ CHECK HOSTEL MODE (GPS-only or WiFi)
            if (hostelAttendanceMode === 'gps-only' || hostelAttendanceMode === 'gps' || hostelAttendanceMode === 'wifi') {
                console.log("📍 GPS / WiFi mode detected. Skipping face verification completely.");
                await proceedWithAttendance({ percentage: 100, status: 'auto-approved' });
                return;
            }

            // ⚡ BIOMETRIC MODE
            if (hostelAttendanceMode === 'biometric') {
                console.log("👆 Biometric mode detected. Triggering WebAuthn...");
                setAttendanceStep('face-match'); // Reuse UI state for "Verifying..."

                const isVerified = await performBiometricCheck();

                if (isVerified) {
                    await proceedWithAttendance({ percentage: 100, status: 'biometric-verified' });
                } else {
                    setIsMarkingAttendance(false);
                    setAttendanceStep('idle');
                }
                return;
            }

            // Step 1: Face Verification (Strict Mode)
            setAttendanceStep('face-match');
            await startCamera();
            // Flow continues via the UI capture button which calls proceedWithAttendance

        } catch (error: any) {
            console.error("Error in attendance flow:", error);
            setAttendanceStep('error');
            showToast("An error occurred. Please try again.", "error");
            setIsMarkingAttendance(false);
        }
    };

    /**
     * Called after face verification is completed
     */
    const proceedWithAttendance = async (faceResult: any) => {
        try {
            const deviceId = getStoredDeviceId();
            if (!studentProfile) return;

            // ⚡ INSTANT LOCATION RESOLUTION (Zero GPS Satellite Delay - 0ms):
            // Location Lock or Campus WiFi was ALREADY verified on the dashboard prior to opening face attendance!
            // Directly use verified campus coordinates without re-querying GPS satellites.
            const latitude = verifiedCoordsRef.current?.lat || 0;
            const longitude = verifiedCoordsRef.current?.lng || 0;
            const accuracy = verifiedCoordsRef.current?.accuracy || 10;

            // Step: Saving to Database (Instant 0ms persistence)
            // ⚡ Native Hardware BSSID check:
            let nativeHardwareBssid = "";
            if (isAndroidNativeApp()) {
                try {
                    const hwWifi = await getHardwareWifiInfo();
                    if (hwWifi?.bssid) nativeHardwareBssid = hwWifi.bssid;
                } catch (e) {}
            }
            setAttendanceStep('saving');

                const response = await fetch("/api/students/attendance", {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                    },
                    body: JSON.stringify({
                        studentId: studentProfile._id || studentProfile.id,
                        registrationId: studentProfile.registrationId,
                        email: studentProfile.email,
                        lat: latitude,
                        lng: longitude,
                        accuracy: accuracy,
                        deviceId: deviceId,
                        wifiBSSID: (latitude !== 0 && longitude !== 0) ? "" : (nativeHardwareBssid || (isOnCampusWifi === true ? "CAMPUS_WIFI_CONNECTED" : "")),
                        verificationMethod: (latitude !== 0 && longitude !== 0) ? "gps" : (isOnCampusWifi === true ? "wifi" : "gps"),
                        verifiedBy: (latitude !== 0 && longitude !== 0) ? "gps" : (isOnCampusWifi === true ? "wifi" : "gps"),
                        isWifiVerified: (latitude !== 0 && longitude !== 0) ? false : (isOnCampusWifi === true),
                        isLocationVerified: true,
                        // ⚡ 1 Single Atomic Biometric Verification & Persistence
                        faceMatchPercentage: faceResult?.percentage || 100,
                        faceMatchStatus: faceResult?.status || 'auto-approved',
                        image: faceResult?.image,
                        clientDescriptor: faceResult?.clientDescriptor,
                        box: faceResult?.box,
                        ...(faceResult?.faceFivePoints ? {
                            faceFivePoints: faceResult.faceFivePoints,
                            faceFivePointsDims: faceResult.faceFivePointsDims,
                        } : {}),
                    }),
                });

                const data = await response.json();

                if (response.ok && data.success) {
                    setFaceMatchStep('success');
                    setAttendanceStep('done');
                    setIsAttendanceMarked(true);

                    // 🔊 Audio Voice Confirmation: Speak "Thank you" instantly (skip unnecessary cancel() delay when idle)
                    try {
                        if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
                            if (window.speechSynthesis.speaking || window.speechSynthesis.pending) {
                                window.speechSynthesis.cancel();
                            }
                            const utterance = new SpeechSynthesisUtterance("Thank you");
                            utterance.rate = 1.05;
                            utterance.pitch = 1.0;
                            utterance.lang = "en-US";
                            window.speechSynthesis.speak(utterance);
                        }
                    } catch (speechErr) {
                        console.warn("Speech synthesis error:", speechErr);
                    }

                    setTimeout(() => {
                        // ⚡ USER REQUEST: Instant closure and non-blocking notification
                        setAttendanceStep('idle');
                        setIsMarkingAttendance(false);
                        showToast(data.message || "Attendance marked successfully!", "success");
                    }, 800);
                } else {
                    setFaceMatchStep('error');
                    setIsMarkingAttendance(true);
                    setAttendanceStep('failed');
                    const reason = data.error || data.message || "Failed to mark attendance.";
                    setAttendanceFailedReason(reason);
                    showToast(reason, "error");
                }

        } catch (error: any) {
            console.error("Location/Attendance Error:", error);
            setFaceMatchStep('error');
            setIsMarkingAttendance(true);
            setAttendanceStep('failed');
            const reason = error?.message || "Failed to record attendance. Please try again.";
            setAttendanceFailedReason(reason);
            showToast(reason, "error");
        }
    };



    if (loading) {
        return (
            <div className="min-h-screen bg-white flex items-center justify-center">
                <p className="text-sm text-secondary">Loading...</p>
            </div>
        );
    }

    if (!studentProfile) {
        return (
            <div className="min-h-screen bg-white flex items-center justify-center">
                <p className="text-sm text-secondary">Student profile not found</p>
            </div>
        );
    }

    const gridColsClass = isParentView 
        ? "md:grid-cols-4"
        : (bankSettings?.isPaymentEnabled ? "lg:grid-cols-5" : "lg:grid-cols-4");

    const isCurrentHomeLeave = String(studentProfile?.outingType || '').toLowerCase().includes('leave') || (studentProfile as any)?.rStatus === 'hleave';
    const activePerm = latestPermission && (latestPermission.status === 'allowed' || ((latestPermission.wardenStatus === 'allowed' || latestPermission.wardenStatus === 'approved') && latestPermission.status !== 'completed' && latestPermission.status !== 'cancelled' && latestPermission.status !== 'rejected')) ? latestPermission : null;
    const leaveTo = isCurrentHomeLeave ? (activePerm?.toDateTime || studentProfile?.leaveTo) : null;
    const toDate = leaveTo ? new Date(leaveTo) : null;
    const isOverdue = Boolean(toDate && !isNaN(toDate.getTime()) && Date.now() > toDate.getTime() && studentProfile?.studentStatus === 'out');

    return (
        <div 
            className="sm:min-h-screen bg-white relative flex flex-col sm:justify-between overflow-x-clip"
            onTouchStart={handleTouchStart}
            onTouchMove={handleTouchMove}
            onTouchEnd={handleTouchEnd}
        >
            {/* 🔄 Smooth Mobile Pull-to-Refresh Floating Indicator */}
            <div
                className="fixed top-3 left-1/2 -translate-x-1/2 z-50 pointer-events-none transition-all duration-300 flex items-center justify-center"
                style={{
                    opacity: isRefreshing ? 1 : Math.min(pullDistance / 45, 1),
                    transform: `translateX(-50%) translateY(${isRefreshing ? 14 : Math.max(0, pullDistance - 15)}px) scale(${isRefreshing ? 1 : Math.min(pullDistance / 45, 1)})`,
                }}
            >
                <div className="bg-white/95 backdrop-blur-md px-3.5 py-1.5 rounded-full shadow-lg border border-gray-200/90 flex items-center gap-2 text-xs font-bold text-gray-700">
                    <svg
                        className={`w-3.5 h-3.5 text-blue-600 ${isRefreshing ? 'animate-spin' : ''}`}
                        style={{ transform: !isRefreshing ? `rotate(${pullDistance * 4}deg)` : undefined }}
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                    >
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                    </svg>
                    <span className="text-[10px] font-extrabold tracking-tight uppercase text-gray-700">
                        {isRefreshing ? 'Updating from server...' : pullDistance >= 50 ? 'Release to refresh' : 'Pull down to refresh'}
                    </span>
                </div>
            </div>

            <div className="flex-1 w-full lg:flex lg:items-start">
                {!showProfile && (
                    <StudentDesktopSidebar
                        studentProfile={studentProfile}
                        latestPermission={latestPermission}
                        isParentView={isParentView}
                        isAtHostel={isAtHostel}
                        highlightLocation={highlightLocation}
                        setHighlightLocation={setHighlightLocation}
                        getAccurateLocation={getAccurateLocation}
                        isLocationChecking={isLocationChecking}
                        attendanceWindow={attendanceWindow}
                        attendanceDisplay={attendanceDisplay}
                        isAttendanceMarked={isAttendanceMarked}
                        handleMarkAttendance={handleMarkAttendance}
                        hasActiveLeave={hasActiveLeave}
                        setRequestType={setRequestType}
                        setShowRequestForm={setShowRequestForm}
                        fetchStudentHistoryData={fetchStudentHistoryData}
                        setShowPermissionsHistory={setShowPermissionsHistory}
                        isOnCampusWifi={Boolean(isOnCampusWifi)}
                        bankSettings={bankSettings}
                        paymentHistory={paymentHistory}
                        setShowPaymentModal={setShowPaymentModal}
                        setShowFeeDetailsModal={setShowFeeDetailsModal}
                    />
                )}

            <main className="flex-1 min-w-0 w-full max-w-4xl lg:max-w-[1400px] 2xl:max-w-[1560px] mx-auto">
                <div className={`px-3.5 pb-1 sm:p-6 lg:px-8 ${showProfile ? 'pt-0 space-y-1 sm:space-y-4' : 'pt-2.5 space-y-2.5 sm:space-y-6'}`}>
                    {!showProfile ? (
                        <>
                            {isParentView && showSoundBanner && (
                                <div className="relative overflow-hidden bg-gradient-to-r from-amber-50 to-orange-50 border border-amber-200 rounded-3xl p-4 md:p-5 shadow-sm transition-all animate-fade-in flex flex-col md:flex-row md:items-center justify-between gap-4 mb-4" style={{ fontFamily: 'var(--font-lora), Cambria' }}>
                                    <div className="flex items-start gap-3.5">
                                        <div className="w-10 h-10 rounded-2xl bg-amber-100 flex items-center justify-center text-amber-600 shrink-0 shadow-sm">
                                            <span className="text-xl">🔔</span>
                                        </div>
                                        <div>
                                            <h3 className="text-xs md:text-sm font-black text-amber-900 uppercase tracking-wider mb-1 flex items-center gap-1.5">
                                                Curfew Sound Alerts Configured?
                                            </h3>
                                            <p className="text-xs text-amber-800 leading-relaxed max-w-2xl font-medium">
                                                To receive emergency curfew sound alerts, please ensure your phone is set to <strong className="text-amber-950 font-bold">Ring mode</strong> and Chrome notification settings allow sound. (Silent/Vibrate mode or generic browser settings will mute critical safety alerts).
                                            </p>
                                        </div>
                                    </div>
                                    <div className="flex items-center gap-2 md:self-center shrink-0">
                                        <button
                                            onClick={() => {
                                                localStorage.setItem("dismissedNotificationSoundBanner", "true");
                                                setShowSoundBanner(false);
                                            }}
                                            className="px-3.5 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-[10px] md:text-xs font-black uppercase tracking-wider shadow-sm transition-all active:scale-95"
                                        >
                                            Got it, thanks!
                                        </button>
                                    </div>
                                </div>
                            )}
                            {/* Header section: Profile @ Top-Right, Logout next to Name */}
                            <div className="flex items-start justify-between gap-3 sm:gap-4 mb-2 sm:mb-6">
                                <div className="flex-1 min-w-0">
                                    <div className="flex items-center flex-wrap gap-2 sm:gap-3 mb-1">
                                        <h1 className="text-[18px] md:text-[28px] font-bold text-gray-900 leading-tight">
                                            {isParentView ? (
                                                <>Parent of <span className="text-blue-600">{studentProfile.name}</span></>
                                            ) : (
                                                <>Hi, <span className="text-blue-600">{studentProfile.name.split(' ')[0]}!</span></>
                                            )}
                                        </h1>
                                        <button
                                            onClick={handleLogout}
                                            className="px-2 py-1 sm:px-3 sm:py-1.5 rounded-lg sm:rounded-xl border border-solid border-gray-100 bg-white text-slate-800 text-[8.5px] sm:text-[9px] font-black uppercase tracking-tight shadow-sm active:scale-95 transition-all flex items-center gap-1 sm:gap-1.5 hover:bg-slate-50"
                                        >
                                            LOGOUT
                                            <svg className="w-2.5 h-2.5 sm:w-3 sm:h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                                            </svg>
                                        </button>
                                        {isParentView && hasMultipleSiblings && (
                                            <button
                                                onClick={() => {
                                                    localStorage.removeItem("parentSelectedStudentId");
                                                    window.location.reload();
                                                }}
                                                className="px-2 py-1 sm:px-3 sm:py-1.5 rounded-lg sm:rounded-xl border border-solid border-blue-100 bg-blue-50 text-blue-700 text-[8.5px] sm:text-[9px] font-black uppercase tracking-tight shadow-sm active:scale-95 transition-all flex items-center gap-1 sm:gap-1.5 hover:bg-blue-100"
                                            >
                                                SWITCH SIBLING
                                                <span className="text-[10px]">🔄</span>
                                            </button>
                                        )}
                                    </div>
                                    <p className="text-[11px] md:text-sm text-gray-500 font-medium">
                                        {isParentView ? "Monitoring Child's Campus Activities" : "Welcome back to Hosteleaze Dashboard"}
                                    </p>
                                </div>

                                <button
                                    onClick={() => {
                                        setShowProfile(true);
                                        refreshStudentProfile();
                                    }}
                                    className="w-14 h-14 md:w-16 md:h-16 p-0 block rounded-md border border-blue-500 overflow-hidden hover:opacity-90 transition-opacity flex-shrink-0 shadow-lg"
                                >
                                    {studentProfile?.profilePicture ? (
                                        <img
                                            src={studentProfile.profilePicture}
                                            alt={studentProfile.name}
                                            loading="eager"
                                            decoding="async"
                                            // @ts-ignore
                                            fetchPriority="high"
                                            className="block w-full h-full object-cover object-[center_32%]"
                                        />
                                    ) : (
                                        <div className="w-full h-full bg-blue-600 text-white flex items-center justify-center font-bold text-lg">
                                            {getInitials(studentProfile.name)}
                                        </div>
                                    )}
                                </button>
                            </div>

                            {/* Glossy Birthday Celebration (renders only on student's birthday in IST) */}
                            <BirthdayCelebration
                                studentId={studentProfile?._id || (studentProfile as any)?.id}
                                studentName={studentProfile?.name}
                                dob={(studentProfile as any)?.dob}
                                hostelName={studentProfile?.hostelName}
                                isParentView={isParentView}
                            />

                            {/* Overdue Student Alert Banner & Active Leave Info */}
                            {isOverdue && toDate && (
                                            <div className="mb-2.5 p-2.5 sm:p-3 bg-red-50 border-2 border-red-300 rounded-2xl flex items-center gap-2.5 shadow-sm animate-pulse">
                                                <span className="text-xl sm:text-2xl shrink-0">⚠️</span>
                                                <div className="min-w-0 flex-1">
                                                    <p className="text-[10px] sm:text-xs font-black text-red-800 uppercase tracking-tight">Approved Leave Expired</p>
                                                    <p className="text-[8.5px] sm:text-[9.5px] text-red-700 font-bold leading-tight mt-0.5">
                                                        Your approved leave expired on {formatDateDDMMYYYY(toDate)}. Please check in at the gate or report to your warden.
                                                    </p>
                                                </div>
                                            </div>
                                        )}

                                        <StudentAttendanceActionSection
                                            gridColsClass={gridColsClass}
                                            studentProfile={studentProfile}
                                            isCurrentHomeLeave={isCurrentHomeLeave}
                                            activePerm={activePerm}
                                            isAtHostel={isAtHostel}
                                            isParentView={isParentView}
                                            attendanceWindow={attendanceWindow}
                                            attendanceDisplay={attendanceDisplay}
                                            isAttendanceMarked={isAttendanceMarked}
                                            isOverdue={isOverdue}
                                bankSettings={bankSettings}
                                paymentHistory={paymentHistory}
                                setShowFeeDetailsModal={setShowFeeDetailsModal}
                                setShowPaymentModal={setShowPaymentModal}
                                setShowPermissionsHistory={setShowPermissionsHistory}
                                isMarkingAttendance={isMarkingAttendance}
                                attendanceStep={attendanceStep}
                                attendanceRetryCount={attendanceRetryCount}
                                attendanceFailedReason={attendanceFailedReason}
                                setAttendanceFailedReason={setAttendanceFailedReason}
                                setAttendanceStep={setAttendanceStep}
                                setIsMarkingAttendance={setIsMarkingAttendance}
                                setHighlightLocation={setHighlightLocation}
                                handleMarkAttendance={handleMarkAttendance}
                                hasActiveLeave={hasActiveLeave}
                                latestPermission={latestPermission}
                                showRequestForm={showRequestForm}
                                setShowRequestForm={setShowRequestForm}
                                setRequestType={setRequestType}
                                setLeaveReasonCategory={setLeaveReasonCategory}
                                setCustomLeaveReason={setCustomLeaveReason}
                                setReason={setReason}
                                setFromDateTime={setFromDateTime}
                                setToDateTime={setToDateTime}
                                handleRequestPermission={handleRequestPermission}
                                isOnCampusWifi={Boolean(isOnCampusWifi)}
                                fetchStudentHistoryData={fetchStudentHistoryData}
                                highlightLocation={highlightLocation}
                                getAccurateLocation={getAccurateLocation}
                                isLocationChecking={isLocationChecking}
                                startCamera={startCamera}
                                requestType={requestType}
                                fromDateTime={fromDateTime}
                                toDateTime={toDateTime}
                                leaveReasonCategory={leaveReasonCategory}
                                customLeaveReason={customLeaveReason}
                                reason={reason}
                                submitting={submitting}
                            />

                            {latestPermission && latestPermission.status !== 'cancelled' ? (
                                <div className="space-y-2.5 sm:space-y-6 lg:space-y-0 lg:grid lg:grid-cols-[368px_minmax(0,1fr)] lg:gap-5 lg:items-start">
                                    <div className="min-w-0">
                                        <StudentLatestStatusCard
                                            latestPermission={latestPermission}
                                            studentProfile={studentProfile}
                                            isParentView={isParentView}
                                            setShowPermissionsHistory={setShowPermissionsHistory}
                                            openStudentEditLeaveModal={openStudentEditLeaveModal}
                                            handleRemoveLeave={handleRemoveLeave}
                                            isRemovingLeave={isRemovingLeave}
                                            isUpdatingParentStatus={isUpdatingParentStatus}
                                            handleParentApproval={handleParentApproval}
                                            setActiveConsentVideoUrl={setActiveConsentVideoUrl}
                                            prefetchVideo={prefetchVideo}
                                            prefetchedVideoUrls={prefetchedVideoUrls}
                                        />
                                    </div>
                                    <div className="min-w-0">
                                        <StudentHomeInfoSection
                                            studentProfile={studentProfile}
                                            mobileProfileTab={mobileProfileTab}
                                            setMobileProfileTab={setMobileProfileTab}
                                            formBuilderConfig={formBuilderConfig}
                                            enableVideoVoiceCall={enableVideoVoiceCall}
                                            wardenContactPhone={wardenContactPhone}
                                            wardenContactInfo={wardenContactInfo}
                                            deanContactPhone={deanContactPhone}
                                            deanContactInfo={deanContactInfo}
                                            setShowUndertakingModal={setShowUndertakingModal}
                                            isProfileLoading={Boolean(loading)}
                                        />
                                    </div>
                                </div>
                            ) : (
                                <StudentHomeInfoSection
                                    studentProfile={studentProfile}
                                    mobileProfileTab={mobileProfileTab}
                                    setMobileProfileTab={setMobileProfileTab}
                                    formBuilderConfig={formBuilderConfig}
                                    enableVideoVoiceCall={enableVideoVoiceCall}
                                    wardenContactPhone={wardenContactPhone}
                                    wardenContactInfo={wardenContactInfo}
                                    deanContactPhone={deanContactPhone}
                                    deanContactInfo={deanContactInfo}
                                    setShowUndertakingModal={setShowUndertakingModal}
                                    isProfileLoading={Boolean(loading)}
                                />
                            )}

                            <StudentFeeDetailsModal
                                isOpen={showFeeDetailsModal}
                                onClose={() => setShowFeeDetailsModal(false)}
                                setShowPaymentModal={setShowPaymentModal}
                                isParentView={isParentView}
                                paymentHistory={paymentHistory}
                                handleDeletePayment={handleDeletePayment}
                                studentProfile={studentProfile}
                            />

                            <StudentPermissionsHistoryModal
                                isOpen={showPermissionsHistory}
                                onClose={() => setShowPermissionsHistory(false)}
                                studentProfile={studentProfile}
                                activeHistoryTab={activeHistoryTab}
                                setActiveHistoryTab={setActiveHistoryTab}
                                calendarMonth={calendarMonth}
                                setCalendarMonth={setCalendarMonth}
                                selectedCalendarDay={selectedCalendarDay}
                                setSelectedCalendarDay={setSelectedCalendarDay}
                                selectedStudentHistoryDate={selectedStudentHistoryDate}
                                setSelectedStudentHistoryDate={setSelectedStudentHistoryDate}
                                studentHistoryCalendarMonth={studentHistoryCalendarMonth}
                                setStudentHistoryCalendarMonth={setStudentHistoryCalendarMonth}
                                isLoadingStudentHistory={isLoadingStudentHistory}
                                isUpdatingParentStatus={isUpdatingParentStatus}
                                loadingGatePasses={loadingGatePasses}
                                attendanceHistory={attendanceHistory}
                                attendanceWindow={attendanceWindow}
                                gatePasses={gatePasses}
                                permissions={permissions}
                                studentGatePasses={studentGatePasses}
                                studentHomeLeaves={studentHomeLeaves}
                                studentPermissionsList={studentPermissionsList}
                                setActiveConsentVideoUrl={setActiveConsentVideoUrl}
                                prefetchVideo={prefetchVideo}
                                handleParentApproval={handleParentApproval}
                                handleCalendarTouchStart={handleCalendarTouchStart}
                                handleCalendarTouchMove={handleCalendarTouchMove}
                                handleCalendarTouchEnd={handleCalendarTouchEnd}
                                getDayOutingStatus={getDayOutingStatus}
                                getDaysInMonth={getDaysInMonth}
                                getOverlappingGatePasses={getOverlappingGatePasses}
                                getPermDurationStr={getPermDurationStr}
                                getStudentHistoryDateKey={getStudentHistoryDateKey}
                                getStudentHistoryRecordDateKey={getStudentHistoryRecordDateKey}
                                getStudentHistoryRecordsForDate={getStudentHistoryRecordsForDate}
                                formatGateDisplayName={formatGateDisplayName}
                                monthNames={monthNames}
                                visibleStudentAttendanceHistory={visibleStudentAttendanceHistory}
                                visibleStudentGatePasses={visibleStudentGatePasses}
                                visibleStudentHomeLeaves={visibleStudentHomeLeaves}
                                visibleStudentPermissionsList={visibleStudentPermissionsList}
                                activeStudentHistoryRecords={activeStudentHistoryRecords}
                                selectedStudentHistoryDateKey={selectedStudentHistoryDateKey}
                                studentHistoryMarkerClass={studentHistoryMarkerClass}
                                isParentView={isParentView}
                                selectStudentHistoryTab={selectStudentHistoryTab}
                                studentHistoryTab={studentHistoryTab}
                                attendanceAutoSelectionRef={attendanceAutoSelectionRef}
                                isParentAttendanceCalendar={isParentAttendanceCalendar}
                                prefetchedVideoUrls={prefetchedVideoUrls}
                            />

                            <StudentEnforcementOverlays
                                showMandatoryUpdate={showMandatoryUpdate}
                                mandatoryFormData={mandatoryFormData}
                                setMandatoryFormData={setMandatoryFormData}
                                updatingProfile={updatingProfile}
                                handleMandatoryUpdateSubmit={handleMandatoryUpdateSubmit}
                                enforceMandatoryPush={enforceMandatoryPush}
                                pushPermissionStatus={pushPermissionStatus}
                                isParentView={isParentView}
                                isRequestingPush={isRequestingPush}
                                handleEnablePushNotifications={handleEnablePushNotifications}
                                handleOpenAppSettings={handleOpenAppSettings}
                                checkPushPermission={checkPushPermission}
                                showLiveFaceRecaptureModal={showLiveFaceRecaptureModal}
                                setShowLiveFaceRecaptureModal={setShowLiveFaceRecaptureModal}
                                studentProfile={studentProfile}
                                setStudentProfile={setStudentProfile}
                                onRecaptureSuccess={handleVerifiedEnforcementPhoto}
                            />

                            <StudentFaceVerificationModal
                                cameraActive={cameraActive}
                                videoRef={videoRef}
                                isCameraReady={isCameraReady}
                                faceDetected={faceDetected}
                                faceBox={faceBox}
                                liveMatchScore={liveMatchScore}
                                getFaceBoxStyle={getFaceBoxStyle}
                                faceMatchStep={faceMatchStep}
                                isWifiFallback={isWifiFallback}
                                gpsAccuracy={gpsAccuracy}
                                setIsCameraReady={setIsCameraReady}
                                setIsMarkingAttendance={setIsMarkingAttendance}
                                setAttendanceStep={setAttendanceStep}
                                stopCamera={stopCamera}
                                isLocationChecking={isLocationChecking}
                                setIsLocationChecking={setIsLocationChecking}
                                studentProfile={studentProfile}
                                lockProgress={lockProgress}
                            />
                        </>
                    ) : (
                        <StudentProfileView
                            studentProfile={studentProfile}
                            tenantName={tenantName}
                            missingRequiredFields={missingRequiredFields}
                            setShowProfile={setShowProfile}
                            mobileProfileTab={mobileProfileTab}
                            setMobileProfileTab={setMobileProfileTab}
                            formBuilderConfig={formBuilderConfig}
                            wardenContactPhone={wardenContactPhone}
                            wardenContactInfo={wardenContactInfo}
                            deanContactPhone={deanContactPhone}
                            deanContactInfo={deanContactInfo}
                            setShowUndertakingModal={setShowUndertakingModal}
                            enableVideoVoiceCall={enableVideoVoiceCall}
                            isRegisteringDevice={isRegisteringDevice}
                            handleRegisterDevice={handleRegisterDevice}
                        />
                    )}
                </div>
            </main>
            </div>

            {/* ⚡ DYNAMIC FIELD ENFORCEMENT MODAL - Always rendered above dashboard & profile views until filled */}
            <StudentFieldEnforcementModal
                isOpen={showFieldEnforcementModal}
                enforcedMissingFields={enforcedMissingFields}
                enforcementConfig={enforcementConfig}
                enforcementFormData={enforcementFormData}
                setEnforcementFormData={setEnforcementFormData}
                formBuilderConfig={formBuilderConfig}
                savingEnforcementFields={savingEnforcementFields}
                studentProfile={studentProfile}
                isGuestOrAdmin={Boolean(isParentView || studentProfile?.registrationId?.toUpperCase().startsWith("GUEST") || (studentProfile as any)?.role === "admin")}
                collegeInfo={resolveCollegeAndErpPrefix(studentProfile)}
                handleFieldEnforcementSubmit={handleFieldEnforcementSubmit}
                onOpenLiveFaceCapture={() => setIsEnforcementLiveCaptureOpen(true)}
                profilePhotoVerified={enforcementPhotoVerified}
            />

            {/* Live Selfie & Anti-Spoofing modal for Field Enforcement (and profile view fallback) */}
            {(isEnforcementLiveCaptureOpen || (showProfile && showLiveFaceRecaptureModal)) && studentProfile && (
                <LiveFaceCaptureModal
                    isOpen={true}
                    studentId={studentProfile._id || (studentProfile as any).id}
                    registrationId={studentProfile.registrationId}
                    email={studentProfile.email}
                    firebaseUID={studentProfile.firebaseUID}
                    studentName={studentProfile.name}
                    onSuccess={handleVerifiedEnforcementPhoto}
                />
            )}

            {/* Mandatory Device Registration Modal */}
            <StudentDeviceRegistrationModal
                isOpen={Boolean(showDeviceRegistration)}
                isRegisteringDevice={isRegisteringDevice}
                handleRegisterDevice={handleRegisterDevice}
                handleLogout={handleLogout}
                studentProfile={studentProfile}
            />

            <StudentNotificationModal
                isOpen={Boolean(showNotifPopup && currentNotification)}
                currentNotification={currentNotification}
                isAcknowledging={isAcknowledging}
                handleAcknowledge={handleAcknowledge}
                checkFieldEnforcement={checkFieldEnforcement}
            />

            <StudentPaymentModal
                isOpen={showPaymentModal}
                onClose={() => setShowPaymentModal(false)}
                bankSettings={bankSettings}
                paymentForm={paymentForm}
                setPaymentForm={setPaymentForm}
                paymentMethod={paymentMethod}
                setPaymentMethod={setPaymentMethod}
                isSubmittingPayment={isSubmittingPayment}
                handlePaymentSubmit={handlePaymentSubmit}
                paymentHistory={paymentHistory}
                tenantLogo={tenantLogo}
            />

            <StudentEditLeaveModal
                modalData={studentEditLeaveModalData}
                onClose={() => setStudentEditLeaveModalData(null)}
                setStudentEditLeaveModalData={setStudentEditLeaveModalData}
                isSavingStudentEditLeave={isSavingStudentEditLeave}
                handleSaveStudentEditLeave={handleSaveStudentEditLeave}
            />

            <StudentUndertakingModal
                isOpen={showUndertakingModal}
                onClose={() => setShowUndertakingModal(false)}
                studentProfile={studentProfile}
                displayHostelId={displayHostelId}
                wardenContactInfo={wardenContactInfo}
                wardenContactPhone={wardenContactPhone}
                deanContactInfo={deanContactInfo}
                deanContactPhone={deanContactPhone}
                getFormattedUndertaking={getFormattedUndertaking}
                tenantLogo={tenantLogo}
                tenantName={tenantName}
                customUndertakingText={
                    settingsCacheRef.current?.data?.undertakingText &&
                    settingsCacheRef.current.data.undertakingText !== DEFAULT_UNDERTAKING_TEXT
                        ? settingsCacheRef.current.data.undertakingText
                        : ""
                }
            />

            <ParentConsentVideoModal
                url={activeConsentVideoUrl}
                onClose={() => setActiveConsentVideoUrl(null)}
            />

            <footer className={`${showProfile ? 'hidden sm:block' : ''} mt-3 sm:mt-auto py-2 sm:py-6 border-t border-gray-100/50`}>
                <div className="flex flex-col items-center gap-0.5 sm:gap-1.5 text-center px-4">
                    <p className="text-[8.5px] sm:text-[11px] font-bold tracking-widest text-gray-400/80 uppercase">
                        &copy; 2026 HOSTELEAZE. All Rights Reserved.
                    </p>
                    <p className="text-[7.5px] sm:text-[9px] font-medium text-gray-300 uppercase tracking-[0.15em] opacity-60">
                        Unauthorized copying, modification, or distribution is strictly prohibited
                    </p>
                </div>
            </footer>
        </div >
    );
}