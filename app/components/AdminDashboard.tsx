"use client";
import React, { useState, useEffect, useMemo, useRef, useCallback, startTransition } from "react";
import { useRouter } from "next/navigation";
import { Badge } from "@/components/ui/badge";
import { auth } from "@/lib/firebase";
import { signOut } from "firebase/auth";
import Barcode from "react-barcode";
import dynamic from "next/dynamic";
import { showToast, showConfirm, showPrompt } from "@/lib/toast";
import { getSharedBootstrap } from "@/lib/clientBootstrap";
import { registerPushNotifications } from "@/lib/pushRegister";
import { generateOfficialInvoicePDF } from "@/lib/invoicePdfGenerator";
import { formatToDDMMYYYY, formatDateDDMMYYYY, formatDateTimeDDMMYYYY, parseFlexibleDate } from "@/lib/dateFormat";
import { validateAndProcessBiometricPhoto } from "@/lib/adminBiometrics";
import { generateAdminExportExcel } from "@/lib/adminExportEngine";
import { useAdminStudentHistory } from "@/lib/useAdminStudentHistory";
import { useAdminPushNotifications } from "@/lib/useAdminPushNotifications";
import { useAdminAuditStats } from "@/lib/useAdminAuditStats";
import { useAdminHomeLeave } from "@/lib/useAdminHomeLeave";
import { CACHE_KEYS, CACHE_DURATION, getActiveTenantSlug, getTenantCacheKeys, isOgiTenantSession } from "@/lib/adminConstants";
import { useAdminSystemSettings } from "@/lib/useAdminSystemSettings";
import { useAdminBulkStudents } from "@/lib/useAdminBulkStudents";
import { useAdminHostelAndFormSettings } from "@/lib/useAdminHostelAndFormSettings";
import { useAdminPaymentsAndLocations } from "@/lib/useAdminPaymentsAndLocations";
import { useAdminAttendanceExports } from "@/lib/useAdminAttendanceExports";
import { useAdminStudentActions } from "@/lib/useAdminStudentActions";
import { useAdminDataLoaders } from "@/lib/useAdminDataLoaders";
import AdminOverlays from "./AdminOverlays";

const LocationPickerMap = dynamic(() => import("./LocationPickerMap"), {
  ssr: false,
  loading: () => (
    <div className="w-full h-full min-h-[220px] bg-[#0f172a] rounded-xl flex flex-col items-center justify-center gap-2 text-slate-400">

      <div className="w-8 h-8 border-2 border-amber-400/20 border-t-amber-400 rounded-full animate-spin" />

      <span className="text-[10px] font-black uppercase tracking-widest text-slate-300 animate-pulse">Loading HD Map...</span>

    </div>
  )
});

const GatepassView = dynamic(() => import("./GatepassView"), {
  ssr: false,
  loading: () => <div className="fixed inset-0 bg-[#0a0a1a] z-[9999] flex flex-col items-center justify-center gap-4 text-white">

    <div className="w-12 h-12 border-4 border-blue-500/20 border-t-blue-500 rounded-full animate-spin"></div>

    <p className="font-bold tracking-widest animate-pulse">BOOTING LIVE GATE...</p>

  </div>
});

const FieldEnforcementComponent = dynamic(() => import("./FieldEnforcementComponent"), {
  ssr: false,
  loading: () => <div className="h-64 w-full bg-gray-100 animate-pulse rounded-xl flex items-center justify-center text-gray-400 text-xs">Loading Field Enforcement...</div>
});
import { formTemplates as baseFormTemplates, getFormTemplatesForTenant } from "@/lib/formTemplates";
import { classifyOutingBadge } from "@/lib/leaveRules";
import AdminNavTabsBar from "./AdminNavTabsBar";
import AdminDesktopSidebar from "./AdminDesktopSidebar";
import AdminMainHeader from "./AdminMainHeader";
import { usePullToRefresh } from "./PullToRefresh";

const TabSkeleton = () => (
  <div className="h-48 w-full bg-gray-100/80 animate-pulse rounded-2xl flex items-center justify-center text-gray-400 text-xs font-bold uppercase tracking-widest">
    Loading...
  </div>
);

const AllStudentsSkeleton = () => (
  <div className="space-y-4">
    <div className="flex items-center justify-between gap-3 pb-3 border-b border-gray-100">
      <div className="h-7 w-40 bg-gray-100 animate-pulse rounded-lg" />
      <div className="h-8 w-28 bg-gray-100 animate-pulse rounded-lg" />
    </div>
    <TabSkeleton />
  </div>
);

const TenantSettingsView = dynamic(() => import("./TenantSettingsView"), { ssr: false, loading: TabSkeleton });
const DeanDisciplinaryAlertsConsole = dynamic(() => import("./DeanDisciplinaryAlertsConsole"), { ssr: false, loading: TabSkeleton });
const SuperAdminViewAsModal = dynamic(() => import("./SuperAdminViewAsModal"), { ssr: false });
const SuperAdminCampusLocationsPanel = dynamic(() => import("./SuperAdminCampusLocationsPanel"), { ssr: false });
import AdminSubscriptionAndGuide from "./AdminSubscriptionAndGuide";
const AdminAttendanceTab = dynamic(() => import("./AdminAttendanceTab"), { ssr: false, loading: TabSkeleton });
import AdminPermissionsTab from "./AdminPermissionsTab";
const AdminWifiSyncTab = dynamic(() => import("./AdminWifiSyncTab"), { ssr: false, loading: TabSkeleton });
const AdminMessagingTab = dynamic(() => import("./AdminMessagingTab"), { ssr: false, loading: TabSkeleton });
const AdminPaymentsTab = dynamic(() => import("./AdminPaymentsTab"), { ssr: false, loading: TabSkeleton });
const AdminAddStudentTab = dynamic(() => import("./AdminAddStudentTab"), { ssr: false, loading: TabSkeleton });
const AdminAllStudentsView = dynamic(() => import("./AdminAllStudentsView"), { ssr: false, loading: AllStudentsSkeleton });
const AdminRoomsTab = dynamic(() => import("./AdminRoomsTab"), { ssr: false, loading: TabSkeleton });
const SystemSettingsModal = dynamic(() => import("./SystemSettingsModal"), { ssr: false });
const AcademicPromotionModal = dynamic(() => import("./StudentPromotionModals").then((m) => m.AcademicPromotionModal), { ssr: false });
const BulkDeleteOtpModal = dynamic(() => import("./StudentPromotionModals").then((m) => m.BulkDeleteOtpModal), { ssr: false });
import {
  resolveConsentVideoSrc,

  useParentConsentVideoPrefetch,
} from "@/lib/parentConsentVideo";

const HOME_LEAVE_REASONS = [
  "Going Home / Visiting Family",

  "Festival Celebration / Holidays",

  "Family Function / Marriage Ceremony",

  "Medical Treatment / Health Issue",

  "Academic / Competitive Examination",

  "Internship / Job Interview / Placement Drive",

  "Educational Seminar / Workshop / College Event",

  "Urgent Family Emergency",

  "Semester Break / Vacation Leave",

  "Government Document / Official Work",

  "Other (Please Specify)"
];

const SuperAdminQRAuthCard = dynamic(() => import("./SuperAdminQRAuthCard"), {
  ssr: false,
  loading: () => <div className="p-4 text-xs text-gray-400">Loading QR Scanner...</div>
});

// ⚡ DEVELOPER TOOLS COMPONENT

interface Permission {
  _id: string;
  id?: string;

  studentId: {
    _id: string;
    id?: string;
    name: string;
    email: string;
    phoneNumber: string;
    hostelName: string;
    roomNumber: string;
    profilePicture?: string;
    studentStatus?: "in" | "out";
    collegeName?: string;
    branch?: string;
    semester?: string;
    section?: string;
    floorNumber?: string;
    registrationId?: string;
    erpInformation?: string;
    firebaseUID?: string;
    [key: string]: any;
  };
  student?: any;
  fromDateTime: string | Date;
  toDateTime: string | Date;
  reason: string;
  status: "pending" | "allowed" | "rejected" | "approved" | "accepted" | "cancelled" | "hidden" | "all" | string;
  wardenStatus?: "pending" | "allowed" | "rejected" | "approved" | "accepted" | "cancelled" | string;
  deanStatus?: "pending" | "allowed" | "rejected" | "approved" | "accepted" | "cancelled" | string;
  parentStatus?: "pending" | "allowed" | "rejected" | "no_response" | string | null;
  parentConsentUrl?: string | null;
  consentVideoUrl?: string | null;
  videoUrl?: string | null;
  parentVideoUrl?: string | null;
  requestType?: string;
  type?: string;
  isHidden?: boolean;
  registrationId?: string;
  firebaseUID?: string;
  name?: string;
  createdAt?: string | Date;
  [key: string]: any;
}

interface SimplePermission {
  id: string;
  fromDateTime: string | Date;
  toDateTime: string | Date;
  reason: string;
  status: "pending" | "allowed" | "rejected" | string;
  wardenStatus?: "pending" | "allowed" | "rejected" | string;
  deanStatus?: "pending" | "allowed" | "rejected" | string;
  parentStatus?: "pending" | "allowed" | "rejected" | "no_response" | string | null;
  parentConsentUrl?: string | null;
  createdAt?: string | Date;
}

interface AttendanceLog {
  _id: string;

  studentId: {
    id?: string;
    _id: string;
    name: string;
    email: string;
    phoneNumber?: string;
    hostelName: string;
    roomNumber: string;
    registrationId?: string;
    erpInformation?: string;
    erpId?: string;
    [key: string]: any;
  } | null;
  name?: string;
  hostelName?: string;
  roomNumber?: string;
  student_id?: string;
  istTime: string;
  istDate: string;

  location: {
    lat: number;
    lng: number;
    accuracy: number;
  };
  accuracy?: number;
  faceMatchPercentage?: number;
  faceMatchStatus?: "auto-approved" | "flagged" | "manual-override" | "verified" | string;
  flaggedPhotoUrl?: string;
  needsReview?: boolean;
  markedBy?: string;
  deviceId?: string;
  erpId?: string;
  erpInformation?: string;
  verificationMethod?: string;
  verification_method?: string;
  verifiedBy?: string;
  verified_by?: string;
  isWifiVerified?: boolean;
  is_wifi_verified?: boolean;
  attendanceMode?: string;
  wifiBSSID?: string;
  wifi_bssid?: string;
  [key: string]: any;
}

interface DBNotification {
  _id: string;
  id?: string;
  message: string;
  image?: string;
  targetType: "all" | "hostel" | "individual";
  targetHostel?: string;

  targetStudentId?: {
    name: string;
    registrationId: string;
  };
  priority: "normal" | "urgent" | "critical";
  createdAt: string;
  acknowledgedBy: string[];
  senderRole?: string;
  senderHostel?: string;
  [key: string]: any;
}

interface StudentDetails {
  id: string;
  _id?: string;
  name: string;
  email: string;
  phoneNumber: string;
  gender?: string;
  address?: string;
  permanent_address?: string;
  hostelName: string;
  roomNumber: string;
  floorNumber?: string;
  profilePicture?: string;
  fatherName?: string;
  fatherNumber?: string;
  motherName?: string;
  motherNumber?: string;
  permanentAddress?: string;
  homePinCode?: string;
  erpInformation?: string;
  joiningDate?: string;
  branch?: string;
  collegeName?: string;
  year?: string;
  semester?: string;
  localGuardianAddress?: string;
  localGuardianPhoneNumber?: string;
  section?: string;
  homeState?: string;
  dob?: string;
  category?: string;
  studentStatus?: "in" | "out";
  registrationId?: string;
  isProfileLocked?: boolean;
  deviceId?: string;
  deviceResetCount?: number;

  deviceHistory?: {
    deviceId: string;
    action: "registered" | "reset";
    timestamp: string;
  }[];
  attendanceMode?: "default" | "strict" | "gps-only" | "biometric";

  webAuthnCredentials?: {
    credentialID: string;
    publicKey: string;
    counter: number;
    transports?: string[];
    createdAt: string;
  }[];

  thumbImpressionId?: string; // ⚡ NEW: Thumb biometrics

  faceDescriptor?: any;
  outingType?: string | null;

  activeGatePass?: {
    id?: string;
    status?: string;
    permissionId?: string | null;
    hasApprovedPermission?: boolean;
    checkOutTime?: string | Date | null;
    checkInTime?: string | Date | null;
    fromDateTime?: string | Date | null;
    checkOutIstDate?: string | null;
    checkOutIstTime?: string | null;
  } | null;
  leaveFrom?: string | Date | null;
  leaveTo?: string | Date | null;
  leaveReason?: string | null;
  checkOutIstDate?: string | null;
  checkOutIstTime?: string | null;
  permissions: SimplePermission[];
  firebaseUID?: string;
  dynamicFields?: Record<string, any>;
  [key: string]: any;
}


const DEFAULT_UNDERTAKING_TEXT = `I, {name}, S/o / D/o {parent}, student of {college} (Email: {email}, Mobile: {phone}), hereby undertake that I shall abide by the following terms and conditions governing my stay in the hostel:

1. I shall maintain discipline, decorum, and good conduct at all times within the hostel premises and shall not indulge in any act of indiscipline or misconduct.

2. I shall not leave the hostel premises without obtaining prior permission from the competent authority, wherever applicable.

3. I shall not keep or use any prohibited electrical or electronic appliances in the hostel. Any violation of this provision shall render me liable to disciplinary action as recommended by the Discipline Committee.

4. I shall neither possess, consume, nor distribute any intoxicating substances, alcoholic beverages, tobacco, cigarettes, vaping devices, or any other smoking materials within the hostel premises. Violation of this condition may result in disciplinary action, including expulsion from the hostel.

5. I shall neither engage in nor encourage ragging or any other form of harassment, bullying, or in disciplinary activity. I further undertake to immediately report any such incident to the hostel administration or the appropriate institutional authority.

6. I shall strictly comply with all the rules, regulations, instructions, and guidelines issued by the hostel administration and the mess management from time to time.

7. I shall not permit any unauthorized person or non-hosteller to stay in or occupy my hostel room without prior written permission from the hostel administration.

8. I acknowledge that I am solely responsible for the safety and security of my personal belongings, cash, valuables, and other possessions. The institution and hostel administration shall not be held liable for any loss, theft, or damage to the same.

9. I undertake to promptly inform the institution of any change in my residential address, contact details, or the contact details of my parent(s)/guardian(s).

10. A student securing less than 75% attendance in any two semesters shall not be eligible for hostel admission or renewal of hostel accommodation for the subsequent academic session.

11. The hostel allotment shall remain valid only up to 30 June of the respective academic session unless otherwise notified by the institution.

12. In the event of vacating the hostel before the completion of the academic session, I shall be liable to pay the full hostel fee for the entire academic year and mess charges up to the month in which I vacate the hostel. The hostel fee shall be non-refundable under any circumstances.

13. The hostel administration reserves the absolute right to change, shift, or reassign my hostel room at any time in the interest of administration, discipline, maintenance, or any other institutional requirement.

14. I understand and agree that the hostel fee is subject to revision from the subsequent academic session as determined by the competent authority of the institution.

15. I further undertake to comply with any additional rules, regulations, or instructions issued by the institution or hostel administration from time to time. Failure to comply with any of the above conditions may result in disciplinary action, including suspension or cancellation of hostel accommodation, without prejudice to any other action deemed appropriate by the institution.

16. I will not remain in hostel room during the class hours, without any valid reason. In case there is a reason, the warden will be informed by me. In case I fail to do so, action may be taken against me.

I hereby declare that I have carefully read, understood, and accepted all the above terms and conditions. I agree to abide by them throughout my stay in the hostel.

Name of Student: {name}                Signature of Student: {name}

Place: {place}                          Date: {date}

I certify that my ward will abide by the above undertaking.

Name of the Parent: {parent}          Signature: {parent}

Place: {place}                          Date: {date}

For hostel related enquiry please contact your Hostel Administration.`;

// Floor normalization helper function

const normalizeFloorName = (floorVal: string | number | undefined, roomNum?: string): string => {
  let val = String(floorVal || "").trim().toUpperCase();

  if (!val && roomNum) {
    const match = roomNum.trim().match(/^\d+/);

    if (match) {
      const roomDigits = match[0];

      if (roomDigits.length >= 3) {
        const floorDigitVal = parseInt(roomDigits.substring(0, roomDigits.length - 2), 10);

        if (floorDigitVal > 4 || isNaN(floorDigitVal)) {
          val = "GND FLOOR";
        } else {
          val = String(floorDigitVal);
        }
      } else {
        // Room numbers with 1 or 2 digits (e.g., room 50) default to GND FLOOR

        val = "GND FLOOR";
      }
    }
  }

  // Normalize variations to standard options

  if (val.includes("GND") || val.includes("GROUND") || val === "0" || val === "00") {
    return "GND FLOOR";
  }

  if (val.includes("1ST") || val === "1" || val === "01" || val.includes("FIRST")) {
    return "1ST FLOOR";
  }

  if (val.includes("2ND") || val === "2" || val === "02" || val.includes("SECOND")) {
    return "2ND FLOOR";
  }

  if (val.includes("3RD") || val === "3" || val === "03" || val.includes("THIRD")) {
    return "3RD FLOOR";
  }

  if (val.includes("4TH") || val === "4" || val === "04" || val.includes("FOURTH")) {
    return "4TH FLOOR";
  }

  if (!val) return "UNKNOWN FLOOR";

  if (!val.endsWith(" FLOOR")) {
    return `${val} FLOOR`;
  }

  return val;
};

export interface ImpersonateTarget {
  role: "warden" | "dean";
  hostelName?: string;
  authorizedHostels?: string[];
  title?: string;
}

export default function AdminDashboard({
  title = "Admin Dashboard",
  showRemoveButton = false,
  impersonateConfig = null,
  onCloseImpersonate = null,
}: {
  title?: string;
  showRemoveButton?: boolean;
  impersonateConfig?: ImpersonateTarget | null;
  onCloseImpersonate?: (() => void) | null;
}) {
  const router = useRouter();
  const userType = impersonateConfig
    ? impersonateConfig.role
    : (typeof window !== "undefined" ? localStorage.getItem("userType") : null);

  // Initialize warden status directly from localStorage to prevent "Flash of 772"

  const getInitialWardenData = () => {
    if (impersonateConfig) {
      if (impersonateConfig.role === "warden") {
        const hostelName = impersonateConfig.hostelName || null;
        const authorized = impersonateConfig.authorizedHostels || (hostelName ? [hostelName] : []);
        return { isWarden: true, hostelName, authorized };
      }

      return { isWarden: false, hostelName: null, authorized: [] };
    }

    if (typeof window === "undefined") return { isWarden: false, hostelName: null, authorized: [] };
    const type = localStorage.getItem("userType");
    const hostelName = localStorage.getItem("wardenHostelName");
    const authHostelsStr = localStorage.getItem("authorizedHostels");
    let authorized: string[] = [];

    if (authHostelsStr) {
        try { authorized = JSON.parse(authHostelsStr); } catch (e) { authorized = [hostelName || ""]; }
    } else if (hostelName) {
        authorized = [hostelName];
    }

    return { isWarden: type === "warden", hostelName, authorized };
  };
  const initialWarden = getInitialWardenData();
  const [wardenHostelName, setWardenHostelName] = useState<string | null>(initialWarden.hostelName);
  const [authorizedHostels, setAuthorizedHostels] = useState<string[]>(initialWarden.authorized);
  const [isWarden, setIsWarden] = useState(initialWarden.isWarden);
  const [dashboardTitle, setDashboardTitle] = useState(
    impersonateConfig

      ? (impersonateConfig.title || (impersonateConfig.role === "dean" ? "Dean Dashboard" : `${impersonateConfig.hostelName} Dashboard`))

      : title
  );

  const [showViewAsDropdown, setShowViewAsDropdown] = useState(false);
  const [activeViewAsTarget, setActiveViewAsTarget] = useState<ImpersonateTarget | null>(null);
  const [filter, setFilter] = useState<"all" | "allowed" | "rejected" | "pending" | "hidden">("all");
  const [statusFilter, setStatusFilter] = useState<"all" | "in" | "out">("all");
  const [permissions, setPermissions] = useState<Permission[]>(() => {
    if (typeof window !== "undefined") {
      try {
        const tenantKeys = getTenantCacheKeys();
        const cached = sessionStorage.getItem(tenantKeys.PERMISSIONS) || localStorage.getItem(tenantKeys.PERMISSIONS);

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
  const [isShowingAllPermissions, setIsShowingAllPermissions] = useState(false);
  const [isLoadingAllPermissions, setIsLoadingAllPermissions] = useState(false);
  const [isPermissionsLoading, setIsPermissionsLoading] = useState(false);
  const [permissionDateFrom, setPermissionDateFrom] = useState("");
  const [permissionDateTo, setPermissionDateTo] = useState("");
  const [appliedPermissionDateFrom, setAppliedPermissionDateFrom] = useState("");
  const [appliedPermissionDateTo, setAppliedPermissionDateTo] = useState("");
  const [permissionPage, setPermissionPage] = useState(0);
  const [totalPermissionsCount, setTotalPermissionsCount] = useState<number>(() => {
    if (typeof window !== "undefined") {
      try {
        const tenantKeys = getTenantCacheKeys();
        const cached = localStorage.getItem(tenantKeys.PERMISSIONS_TOTAL);
        if (cached) return parseInt(cached, 10);
      } catch (e) {}
    }

    return 0;
  });
  const [pendingPermissionsCount, setPendingPermissionsCount] = useState<number | null>(null);

  const [students, setStudents] = useState<StudentDetails[]>(() => {
    if (typeof window !== "undefined") {
      try {
        const tenantKeys = getTenantCacheKeys();
        const cached = localStorage.getItem(tenantKeys.STUDENTS);

        if (cached) {
          const parsed = JSON.parse(cached);
          if (Array.isArray(parsed) && parsed.length > 0) return parsed;
        }
      } catch (e) {}
    }

    return [];
  });
  const [loading, setLoading] = useState(false);
  const [isSyncingData, setIsSyncingData] = useState(false);
  const [selectedStudent, setSelectedStudent] = useState<StudentDetails | null>(null);
  const [showAllStudents, setShowAllStudents] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  const [searchQuery, setSearchQuery] = useState("");
  const [hostelFilter, setHostelFilter] = useState<string>(() => {
    if (impersonateConfig && impersonateConfig.role === "warden" && impersonateConfig.hostelName) {
      return impersonateConfig.hostelName;
    }

    return "all";
  });
  const [showAttendanceModeSelector, setShowAttendanceModeSelector] = useState(false);
  const [collegeFilter, setCollegeFilter] = useState<string>("all");
  const [semesterFilter, setSemesterFilter] = useState<string>("all");
  const [branchFilter, setBranchFilter] = useState<string>("all");
  const [sectionFilter, setSectionFilter] = useState<string>("all");
  const [floorFilter, setFloorFilter] = useState<string>("all");
  const [roomFilter, setRoomFilter] = useState<string>("all");
  const [hostels, setHostels] = useState<Array<{ _id: string; id?: string; name: string; attendanceMode?: 'strict' | 'gps-only' | 'biometric' }>>(() => {
    if (typeof window !== "undefined") {
      try {
        const tenantKeys = getTenantCacheKeys();
        const cached = localStorage.getItem(tenantKeys.HOSTELS);

        if (cached) {
          const parsed = JSON.parse(cached);
          if (Array.isArray(parsed) && parsed.length > 0) return parsed;
        }
      } catch (e) {}
    }

    return [];
  });
  const [showHostelSettingsModal, setShowHostelSettingsModal] = useState(false);
  const [showGatepassManagementModal, setShowGatepassManagementModal] = useState(false);
  const [updatingHostelId, setUpdatingHostelId] = useState<string | null>(null);
  const [studentsLoading, setStudentsLoading] = useState(false);
  const [attendanceSummary, setAttendanceSummary] = useState<Record<string, number>>({});
  const [presentStudentIds, setPresentStudentIds] = useState<string[]>([]);
  const [attendanceLogs, setAttendanceLogs] = useState<AttendanceLog[]>([]);
  const [attendanceLogsLoading, setAttendanceLogsLoading] = useState(false);
  const [adminNotifications, setAdminNotifications] = useState<DBNotification[]>([]);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null); // ⚡ NEW: Tracking data freshness
  const [activeConsentVideoUrl, setActiveConsentVideoUrl] = useState<string | null>(null);
  const [anomalyAlerts, setAnomalyAlerts] = useState<any[]>([]);
  const [anomalyAlertsLoading, setAnomalyAlertsLoading] = useState(false);
  const [editingNotificationId, setEditingNotificationId] = useState<string | null>(null);
  const [sendingMessage, setSendingMessage] = useState(false);
  const [showEditStudentModal, setShowEditStudentModal] = useState(false);
  const [isUpdatingStudent, setIsUpdatingStudent] = useState(false);

  // ⚡ Student Profile History State & Harvest Hook
  const {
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
  } = useAdminStudentHistory(selectedStudent, permissions);

  // ⚡ Preload Map Chunk & Tile CDN Connections in Background for Instant Opening

  useEffect(() => {
    import("./LocationPickerMap").catch(() => {});

    const tileHosts = [
      "https://server.arcgisonline.com",
      "https://services.arcgisonline.com",
      "https://mt0.google.com",
      "https://mt1.google.com",
      "https://mt2.google.com",
      "https://mt3.google.com",
      "https://cdnjs.cloudflare.com"
    ];

    tileHosts.forEach(href => {
      try {
        if (!document.querySelector(`link[href="${href}"]`)) {
          const link = document.createElement("link");
          link.rel = "preconnect";
          link.href = href;
          link.crossOrigin = "anonymous";
          document.head.appendChild(link);
          const dnsLink = document.createElement("link");
          dnsLink.rel = "dns-prefetch";
          dnsLink.href = href;
          document.head.appendChild(dnsLink);
        }
      } catch (e) {}
    });
  }, []);

  // ⚡ Helper to format gate name cleanly for display matching configured campus gate settings

  const formatGateDisplayName = useCallback((gate?: string | null): string => {
    if (typeof window !== 'undefined') {
      const active = localStorage.getItem('activeGateName');

      if (active && (!gate || gate === 'Not Checked Out Yet' || /^main\s*gate$/i.test(gate))) {
        return active;
      }
    }

    if (!gate || gate === 'Not Checked Out Yet') return 'GATE-1';
    const trimmed = gate.trim();

    if (/^main\s*gate$/i.test(trimmed)) {
      return 'GATE-1';
    }

    return trimmed;
  }, []);

  // fetchStudentProfileHistory managed by useAdminStudentHistory hook

  // ⚡ BANDWIDTH OPTIMIZATION: Lightweight Dashboard Stats

  const [dashboardStats, setDashboardStats] = useState<{
    totalStudents: number;
    totalIn: number;
    totalOut: number;
    pendingPermissions: number;
  }>({ totalStudents: 0, totalIn: 0, totalOut: 0, pendingPermissions: 0 });
  const [hostelStats, setHostelStats] = useState<Record<string, { total: number; in: number; out: number }>>({});

  // Payment States

  const [payments, setPayments] = useState<any[]>([]);
  const [paymentsLoading, setPaymentsLoading] = useState(false);
  const [paymentStatusFilter, setPaymentStatusFilter] = useState<string>("all");
  const [paymentHostelFilter, setPaymentHostelFilter] = useState<string>("all");
  const [paymentStartDate, setPaymentStartDate] = useState<string>("");
  const [paymentEndDate, setPaymentEndDate] = useState<string>("");
  const [paymentSearch, setPaymentSearch] = useState("");
  const [showBankSettingsModal, setShowBankSettingsModal] = useState(false);
  const [settingsTab, setSettingsTab] = useState<"fieldEnforcement" | "profile" | "subscription">(title === "Super Admin Dashboard" ? "fieldEnforcement" : "profile");
  const [bankFormData, setBankFormData] = useState({
    accountName: "",
    accountNumber: "",
    ifscCode: "",
    bankName: "",
    upiId: "",
    qrImage: "",
    feeAmount: 0,
    instructions: "",
    isPaymentEnabled: false
  });
  const [isReconciling, setIsReconciling] = useState(false);
  const [showSetupWizard, setShowSetupWizard] = useState(false);
  const [guideDismissed, setGuideDismissed] = useState(true); // Default true to prevent flicker
  useEffect(() => {
    if (typeof window !== 'undefined') {
      setGuideDismissed(!!localStorage.getItem("hosteleaze_setup_dismissed"));
    }
  }, []);

  // Web Push Notification State & Toggle managed by useAdminPushNotifications hook
  const {
    isNotificationEnabled,
    setIsNotificationEnabled,
    isTogglingNotification,
    handleToggleNotification,
  } = useAdminPushNotifications(isWarden, userType, wardenHostelName || undefined);

  // ⚡ DELETED auto-show Effect to follow user preference for manual button trigger

  const [currentTab, setCurrentTab] = useState<"permissions" | "attendance" | "messaging" | "payments" | "settings" | "rooms" | "alerts" | "wifi_sync" | "add_student">("permissions");
  const [visitedTabs, setVisitedTabs] = useState<Set<string>>(() => new Set(["permissions"]));
  const [visitedSettingsTabs, setVisitedSettingsTabs] = useState<Set<string>>(() => new Set([title === "Super Admin Dashboard" ? "fieldEnforcement" : "profile"]));

  useEffect(() => {
    setVisitedTabs((prev) => {
      if (prev.has(currentTab)) return prev;
      const next = new Set(prev);
      next.add(currentTab);
      return next;
    });
  }, [currentTab]);

  useEffect(() => {
    setVisitedSettingsTabs((prev) => {
      if (prev.has(settingsTab)) return prev;
      const next = new Set(prev);
      next.add(settingsTab);
      return next;
    });
  }, [settingsTab]);
  const [selectedRoom, setSelectedRoom] = useState<string | null>(null);
  const [selectedRoomStudents, setSelectedRoomStudents] = useState<StudentDetails[]>([]);
  const [activeVisualHostel, setActiveVisualHostel] = useState<string>(() => {
    if (impersonateConfig && impersonateConfig.role === "warden" && impersonateConfig.hostelName) {
      return impersonateConfig.hostelName.toUpperCase();
    }

    if (typeof window !== "undefined") {
      const saved = localStorage.getItem(`hosteleaze_active_visual_hostel_${getActiveTenantSlug()}`);
      if (saved) return saved.toUpperCase();
      const auth = localStorage.getItem("authorizedHostels");

      if (auth) {
        try {
          const parsed = JSON.parse(auth);
          if (Array.isArray(parsed) && parsed.length > 0 && parsed[0]) return parsed[0].toUpperCase();
        } catch (e) {}
      }

      const wHostel = localStorage.getItem("wardenHostelName");
      if (wHostel) return wHostel.toUpperCase();
    }

    return "";
  });
  const [alertsConsoleFilter, setAlertsConsoleFilter] = useState<"all" | "face" | "gps" | "device" | "curfew">("all");
  const [reviewingLog, setReviewingLog] = useState<AttendanceLog | null>(null);
  const [isEditCameraOpen, setIsEditCameraOpen] = useState(false);
  const [isCapturingEditPhoto, setIsCapturingEditPhoto] = useState(false);
  const editVideoRef = useRef<HTMLVideoElement>(null);
  const editCanvasRef = useRef<HTMLCanvasElement>(null);
  const [editStudentForm, setEditStudentForm] = useState<Partial<StudentDetails>>({});
  const selectionButtonsRef = useRef<HTMLDivElement>(null);
  const studentsPresentRef = useRef<HTMLDivElement>(null);
  const [editErrors, setEditErrors] = useState<Record<string, string>>({});
  const [newMessage, setNewMessage] = useState<{
    message: string;
    targetType: string;
    targetHostel: string;
    targetStudentId: string;
    priority: "normal" | "urgent" | "critical";
    image: string;
    expiryHours: string;
  }>({
    message: "",
    targetType: "all",
    targetHostel: "",
    targetStudentId: "",
    priority: "normal",
    image: "",
    expiryHours: "24" // Default 24 hours
  });

  const [selectedDate, setSelectedDate] = useState(() => {
    const d = new Date();

    // Offset by +5:30 for IST

    const ist = new Date(d.getTime() + (5.5 * 60 * 60 * 1000));
    return ist.toISOString().split('T')[0];
  });

  const [selectedEndDate, setSelectedEndDate] = useState(() => {
    const d = new Date();
    const ist = new Date(d.getTime() + (5.5 * 60 * 60 * 1000));
    return ist.toISOString().split('T')[0];
  });
  const [isGeneratingMatrix, setIsGeneratingMatrix] = useState(false);
  const [draggedColumnIndex, setDraggedColumnIndex] = useState<number | null>(null);
  const [attendanceHostelFilter, setAttendanceHostelFilter] = useState<string>(() => {
    if (impersonateConfig && impersonateConfig.role === "warden" && impersonateConfig.hostelName) {
      return impersonateConfig.hostelName;
    }

    return "all";
  });

  const [isListExpanded, setIsListExpanded] = useState(false);
  const [showGatepassOverlay, setShowGatepassOverlay] = useState(false);
  const [showAllPresent, setShowAllPresent] = useState(false);
  const [locationVerificationResults, setLocationVerificationResults] = useState<{
    name: string;
    distance: number;
    isVerified: boolean;
    radius: number;
    lat: number;
    lng: number;
    appliedOffset?: number;
  }[]>([]);
  const [lastCheckAccuracy, setLastCheckAccuracy] = useState<number | null>(null);
  const [isLocationChecking, setIsLocationChecking] = useState(false);
  const [gpsLockStatus, setGpsLockStatus] = useState<'idle' | 'locking' | 'locked' | 'error'>('idle');
  const [gpsAccuracy, setGpsAccuracy] = useState<number | null>(null);
  const [lockProgress, setLockProgress] = useState(0);
  const [selectedAttendanceHostel, setSelectedAttendanceHostel] = useState<string | null>(null);
  const [showAllEntryLogs, setShowAllEntryLogs] = useState(false);
  const [showAllAbsentees, setShowAllAbsentees] = useState(false);

  // Refs for click-outside detection

  const entryLogsRef = useRef<HTMLDivElement>(null);
  const absenteesRef = useRef<HTMLDivElement>(null);
  const [hostelLocations, setHostelLocations] = useState<any[]>([]);
  const [expandedLocations, setExpandedLocations] = useState<Record<number, boolean>>({});
  const [expandedVerificationResults, setExpandedVerificationResults] = useState<Record<number, boolean>>({});
  const [activeGuideTab, setActiveGuideTab] = useState<'admin' | 'warden' | 'student' | 'parent'>('admin');
  const [isLocationsLoading, setIsLocationsLoading] = useState(false);
  const [showLocationModal, setShowLocationModal] = useState(false);
  const [editingLocationIndex, setEditingLocationIndex] = useState<number | null>(null);
  const [zoomedImage, setZoomedImage] = useState<string | null>(null);
  const [locationForm, setLocationForm] = useState({
    name: "",
    lat: 0,
    lng: 0,
    radius: 100
  });

  // Attendance Time Settings

  const [notificationSettings, setNotificationSettings] = useState<Record<string, boolean>>({
    parentNightAbsent: true,
    parentScanInOut: true,
    parentLeaveApproval: true,
    parentOutingOverdue: true,
    studentLeaveStatus: true,
    studentAttendanceReminder: true,
    paymentVerified: true,
    studentConsentRequired: true,
    wardenNewLeaveRequest: true,
    wardenParentConsent: true,
    wardenOutingOverdue: true,
    wardenScanFailure: true,
    deanLeaveRequest: true,
    deanParentConsent: true,
    deanSecurityAlert: true,
    deanOutingOverdue: true
  });

  const [isUpdatingSettings, setIsUpdatingSettings] = useState(false);
  const [leaveApprovalMethod, setLeaveApprovalMethod] = useState("app"); // ⚡ NEW: Leave Approval Method
  const fetchHostelsRef = useRef<(force?: boolean) => Promise<any>>(async () => {});
  const fetchBankSettingsRef = useRef<() => Promise<any>>(async () => {});
  const {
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
  } = useAdminSystemSettings({
    title,
    hostels,
    fetchHostels: (force?: boolean) => fetchHostelsRef.current(force),
    showHostelSettingsModal,
    setLeaveApprovalMethod,
    setHostelLocations,
    setIsLocationsLoading,
    setBankFormData,
    setDashboardTitle,
    setNotificationSettings,
    isUpdatingSettings,
    setIsUpdatingSettings,
    showToast,
  });

  const [addStudentForm, setAddStudentForm] = useState<Record<string, any>>({});
  const [isSavingStudent, setIsSavingStudent] = useState(false);
  const [isWardenCameraOpen, setIsWardenCameraOpen] = useState(false);
  const wardenVideoRef = useRef<HTMLVideoElement>(null);
  const wardenStreamRef = useRef<MediaStream | null>(null);
  const wardenCameraCancelledRef = useRef(false);
  const [duplicateWarnings, setDuplicateWarnings] = useState<Record<string, string>>({});

  // Audit States & Selectors managed by useAdminAuditStats hook
  const {
    auditResults,
    setAuditResults,
    isAuditing,
    setIsAuditing,
    activeAuditType,
    setActiveAuditType,
    biometricAuditHostel,
    setBiometricAuditHostel,
    biometricAuditSemester,
    setBiometricAuditSemester,
    biometricAuditSearch,
    setBiometricAuditSearch,
    biometricAuditDisplayLimit,
    setBiometricAuditDisplayLimit,
    selectedBiometricStudentIds,
    setSelectedBiometricStudentIds,
    isFlaggingBiometricRetake,
    setIsFlaggingBiometricRetake,
    uniqueBiometricHostels,
    allBiometricSemesterList,
    biometricHostelCounts,
    normalizeSemesterKey,
    biometricSemesterStats,
    filteredBiometricStudents,
    selectedBiometricSet,
  } = useAdminAuditStats();

  // MERGED WARDEN ACCOUNTS STATE

  const [wardenAccounts, setWardenAccounts] = useState<{ _id?: string, username: string, password?: string, hostels: string[] }[]>([]);
  const [isCreatingAccount, setIsCreatingAccount] = useState(false);
  const [editingAccountId, setEditingAccountId] = useState<string | null>(null);
  const [newAccountForm, setNewAccountForm] = useState({ username: "", password: "", hostels: [] as string[] });

  // Student Attendance History & Camera State

  const [attendanceViewMode, setAttendanceViewMode] = useState<"daily" | "history" | "camera">("daily");
  const [attendanceHistoryStartDate, setAttendanceHistoryStartDate] = useState("");
  const [attendanceHistoryEndDate, setAttendanceHistoryEndDate] = useState("");
  const [attendanceHistoryStudentId, setAttendanceHistoryStudentId] = useState("");
  const [attendanceHistorySearchQuery, setAttendanceHistorySearchQuery] = useState("");
  const [attendanceHistoryLogs, setAttendanceHistoryLogs] = useState<any[]>([]);
  const [attendanceHistoryLoading, setAttendanceHistoryLoading] = useState(false);

  // Fetch Warden Accounts

  const fetchWardenAccounts = async () => {
    try {
      const res = await fetch("/api/admin/warden-accounts", { cache: "no-store" });
      if (!res.ok) return;
      const data = await res.json();
      if (data.wardenAccounts) setWardenAccounts(data.wardenAccounts);
    } catch (error) {
      console.warn("Silent fallback: Failed to fetch warden accounts", error);
    }
  };

  // Handle Create/Update/Delete Warden Accounts

  const handleManageWardenAccount = async (action: "create" | "update" | "delete", accountData: any) => {
    try {
      const res = await fetch("/api/admin/warden-accounts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...accountData, action }),
      });
      const data = await res.json();

      if (data.success) {
        setWardenAccounts(data.wardenAccounts);

        if (action === "create" || action === "update") {
          setIsCreatingAccount(false);
          setEditingAccountId(null);
          setNewAccountForm({ username: "", password: "", hostels: [] });
        }

        alert(`Account ${action}d successfully!`);
      } else {
        alert(data.error || "Operation failed");
      }
    } catch (error) {
      console.error(`Failed to ${action} account`, error);
      alert("Error occurred");
    }
  };

  useEffect(() => {
    if (activeSettingsTab === "password" || showHostelSettingsModal) fetchWardenAccounts();
  }, [activeSettingsTab, showHostelSettingsModal]);

  // Measurement Tool State

  const [isMeasuring, setIsMeasuring] = useState(false);
  const [measurePoints, setMeasurePoints] = useState<[number, number][]>([]);
  const [measureDistance, setMeasureDistance] = useState<number | null>(null);
  const [isLocationModalMaximized, setIsLocationModalMaximized] = useState(false);
  const [mapType, setMapType] = useState<string>('crystal');
  const [showMapSwitcher, setShowMapSwitcher] = useState(false);
  const [mapZoom, setMapZoom] = useState<number>(18);
  const mapSwitcherRef = useRef<HTMLDivElement>(null);

  // Load map type preference from localStorage

  useEffect(() => {
    try {
      const savedMapType = localStorage.getItem('hosteleaze_map_type');

      if (savedMapType && (savedMapType === 'crystal' || savedMapType === 'google_hybrid')) {
        setMapType(savedMapType);
      } else {
        setMapType('crystal');
      }
    } catch (e) { }
  }, []);

  // ⚡ AUTO-PREWARM Face Biometric AI Models & Student Gallery on App Start

  useEffect(() => {
    if (typeof window === "undefined") return;

    const prewarm = async () => {
      try {
        const { loadFaceApiModels } = await import("@/lib/faceMatching");
        loadFaceApiModels(false);

        if (!sessionStorage.getItem("hosteleaze_identifier_gallery_v6")) {
          fetch("/api/students/identifier-gallery")

            .then(res => res.json())
            .then(data => {
              if (Array.isArray(data.students)) {
                sessionStorage.setItem("hosteleaze_identifier_gallery_v6", JSON.stringify(data.students));
              }
            })

            .catch(() => {});
        }
      } catch (_) {}
    };

    if ("requestIdleCallback" in window) {
      (window as any).requestIdleCallback(prewarm, { timeout: 2000 });
    } else {
      setTimeout(prewarm, 500);
    }
  }, []);

  // Map view switcher outside click handler

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (mapSwitcherRef.current && !mapSwitcherRef.current.contains(event.target as Node)) {
        setShowMapSwitcher(false);
      }
    };

    if (showMapSwitcher) {
      document.addEventListener("mousedown", handleClickOutside);
    }

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [showMapSwitcher]);


  const currentWardenHostelConfig = hostelsConfig.find(h => {
    const nameA = String(h.name || "").toLowerCase().trim();
    const nameB = String(wardenHostelName || "").toLowerCase().trim();
    return nameA === nameB;
  });

  const canAddStudent = 
    title === "Super Admin Dashboard" || 
    (title === "Dean Dashboard" && allowDeanAddStudent) || 
    (isWarden && hostelsConfig.some(h => 
      authorizedHostels.map(auth => auth.toLowerCase().trim()).includes(String(h.name || "").toLowerCase().trim()) && 

      h.allowWardenAddStudent
    ));

  // Helper variables for editing/removing selected student (considering multi-hostels)

  const getSelectedStudentHostelConfig = () => {
    if (!selectedStudent || !selectedStudent.hostelName) return null;

    return hostelsConfig.find(h => 
      String(h.name || "").toLowerCase().trim() === String(selectedStudent.hostelName || "").toLowerCase().trim()
    );
  };

  const isWardenAuthorizedForSelectedStudent = !!(isWarden && selectedStudent && 
    authorizedHostels.map(auth => auth.toLowerCase().trim()).includes(String(selectedStudent.hostelName || "").toLowerCase().trim()));
  const canWardenEditSelectedStudent = isWardenAuthorizedForSelectedStudent && (!!getSelectedStudentHostelConfig()?.allowWardenEditProfile || allowWardenEditProfile);
  const canWardenRemoveSelectedStudent = isWardenAuthorizedForSelectedStudent && (!!getSelectedStudentHostelConfig()?.allowWardenRemoveStudent || allowWardenRemoveStudent);

  useEffect(() => {
    if (hostels.length > 0) {
      if (isWarden && authorizedHostels.length > 0) {
        if (!activeVisualHostel) {
          setActiveVisualHostel(authorizedHostels[0].toUpperCase());
        }
      } else {
        const matchesTenantHostel = hostels.some(
          (h) => h.name.toUpperCase() === activeVisualHostel.toUpperCase()
        );
        if (!activeVisualHostel || !matchesTenantHostel) {
          setActiveVisualHostel(hostels[0].name.toUpperCase());
        }
      }
    } else if (!isWarden && activeVisualHostel) {
      setActiveVisualHostel("");
    }
  }, [hostels, isWarden, authorizedHostels, activeVisualHostel]);

  const [subscriptionStatus, setSubscriptionStatus] = useState<any>(null); // ⚡ NEW: Subscription tracking
  const [billingHistory, setBillingHistory] = useState<any[]>([]); // ⚡ Billing history state
  const [loadingBillingHistory, setLoadingBillingHistory] = useState(false); // ⚡ Billing history loading
  const [showRenewalModal, setShowRenewalModal] = useState(false);
  const [selectedPlanMonths, setSelectedPlanMonths] = useState<number>(3);
  const [isProcessingPayment, setIsProcessingPayment] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<"razorpay" | "bank">("razorpay");
  const [utrNumber, setUtrNumber] = useState("");
  const [isSubmittingDirect, setIsSubmittingDirect] = useState(false);

  // Preload Razorpay Checkout SDK script in background for instant modal popup performance

  useEffect(() => {
    if (showRenewalModal && typeof window !== "undefined" && typeof (window as any).Razorpay === "undefined") {
      const script = document.createElement("script");
      script.src = "https://checkout.razorpay.com/v1/checkout.js";
      script.async = true;
      document.body.appendChild(script);
    }
  }, [showRenewalModal]);

  const handleDirectPaymentSubmit = async (finalAmount: number) => {
    if (!utrNumber.trim()) {
      alert("Please enter the Bank / UPI Payment UTR or Reference Transaction ID!");
      return;
    }

    setIsSubmittingDirect(true);

    try {
      const res = await fetch("/api/admin/submit-direct-payment", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tenantId: subscriptionStatus?.tenantId || subscriptionStatus?.id,
          utrNumber: utrNumber.trim(),
          months: selectedPlanMonths,
          amount: finalAmount,
        }),
      });
      const data = await res.json();

      if (res.ok && data.success) {
        alert("🎉 Direct Bank/UPI Payment Logged Successfully!\nYour subscription has been extended.");
        setShowRenewalModal(false);
        setUtrNumber("");
        window.location.reload();
      } else {
        alert("Submission failed: " + (data.error || "Unknown error"));
      }
    } catch (err: any) {
      alert("Error submitting payment: " + err.message);
    } finally {
      setIsSubmittingDirect(false);
    }
  };

  const handleRazorpayRenewal = async (months: number) => {
    setIsProcessingPayment(true);

    try {
      if (typeof (window as any).Razorpay === "undefined") {
        await new Promise<void>((resolve, reject) => {
          const script = document.createElement("script");
          script.src = "https://checkout.razorpay.com/v1/checkout.js";
          script.onload = () => resolve();
          script.onerror = () => reject(new Error("Failed to load Razorpay SDK"));
          document.body.appendChild(script);
        });
      }

      const res = await fetch("/api/admin/create-razorpay-order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tenantId: subscriptionStatus?.tenantId || subscriptionStatus?.id,

          months,
        }),
      });
      const data = await res.json();

      if (!res.ok || !data.success) {
        alert(data.error || "Failed to create payment order");
        setIsProcessingPayment(false);
        return;
      }

      const options = {
        key: data.keyId,
        amount: data.amount,
        currency: data.currency,
        name: "Hosteleaze Inc.",
        description: `Subscription Renewal (${months} Month${months > 1 ? 's' : ''}) - ${data.collegeName}`,
        order_id: data.orderId,
        modal: {
          ondismiss: function () {
            setIsProcessingPayment(false);
          }
        },
        handler: async function (response: any) {
          setIsProcessingPayment(true);

          try {
            const verifyRes = await fetch("/api/admin/verify-razorpay-payment", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                razorpay_payment_id: response.razorpay_payment_id,
                razorpay_order_id: response.razorpay_order_id,
                razorpay_signature: response.razorpay_signature,
                tenantId: subscriptionStatus?.tenantId || subscriptionStatus?.id,

                months,
              }),
            });
            const verifyData = await verifyRes.json();

            if (verifyData.success) {
              alert("🎉 Subscription Renewed Successfully!");
              setShowRenewalModal(false);
              window.location.reload();
            } else {
              alert("Payment verification failed: " + (verifyData.error || "Unknown error"));
            }
          } catch (err: any) {
            alert("Payment verification error: " + err.message);
          } finally {
            setIsProcessingPayment(false);
          }
        },
        prefill: {
          name: subscriptionStatus?.name || title || "",
        },
        theme: {
          color: "#2563eb",
        },
      };
      const rzp = new (window as any).Razorpay(options);

      rzp.on("payment.failed", function (response: any) {
        alert("Payment Failed: " + response.error.description);
        setIsProcessingPayment(false);
      });
      rzp.open();
    } catch (err: any) {
      alert("Error initiating payment: " + err.message);
      setIsProcessingPayment(false);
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

  const getHostelCategory = (hostelName: string): string | null => {
    if (!hostelName) return null;
    const name = hostelName.toLowerCase();

    const exactMatch = hostels.find(h => h.name.toLowerCase() === name);
    if (exactMatch) return exactMatch.name;

    const partialMatch = hostels.find(h => {
      const hLower = h.name.toLowerCase();
      return hLower.includes(name) || name.includes(hLower);
    });
    if (partialMatch) return partialMatch.name;
    return hostelName.trim().toUpperCase();
  };

  const formatHostelDisplay = (name: string) => {
    if (!name) return name;
    const n = name.toUpperCase().trim();
    if (n.includes("GUEST") || n.includes("GHB")) return "GHB HOSTEL";
    return n;
  };

  const formatDateDDMMYYYY = (dateVal: any) => {
    if (!dateVal) return "--:--";
    const str = String(dateVal).trim();
    if (!str || str === 'undefined' || str === 'null') return "--:--";

    if (/^\d{2}[-/]\d{2}[-/]\d{4}$/.test(str)) {
      return str.replace(/\//g, '-');
    }

    if (/^\d{4}-\d{2}-\d{2}$/.test(str)) {
      const [y, m, d] = str.split('-');
      return `${d}-${m}-${y}`;
    }

    try {
      const d = new Date(str);

      if (!isNaN(d.getTime())) {
        const day = String(d.getDate()).padStart(2, "0");
        const month = String(d.getMonth() + 1).padStart(2, "0");
        const year = d.getFullYear();
        return `${day}-${month}-${year}`;
      }
    } catch (e) {}

    return str;
  };

  const formatDate = (dateString: string | undefined) => {
    if (!dateString) return "N/A";
    return formatDateDDMMYYYY(dateString);
  };

  // Helper to extract clean Warden Name dynamically connected with Hostel Management

  const formatWardenDisplayName = (markedBy?: string, hostelName?: string, studentIdOrObj?: any): string => {
    let rawHostel = (hostelName || "").trim();

    if (!rawHostel && studentIdOrObj) {
      const sId = typeof studentIdOrObj === 'string' ? studentIdOrObj : (studentIdOrObj?._id || studentIdOrObj?.id || studentIdOrObj?.student_id);
      const student = students.find((s: any) => s.id === sId || s._id === sId || s.studentId === sId);

      if (student?.hostelName) {
        rawHostel = student.hostelName.trim();
      }
    }

    const category = getHostelCategory(rawHostel) || rawHostel;
    const targetHostel = (category || "").trim().toLowerCase();

    // 1. FIRST: Connect dynamically to Manage Hostel (hostelsConfig / hostels / hostelLocations)

    // Always prioritize the live/dynamic configured warden name for the student's hostel!

    if (targetHostel) {
      const list = (hostelsConfig && hostelsConfig.length > 0)

        ? hostelsConfig

        : ((hostels && hostels.length > 0) ? hostels : (hostelLocations || []));

      const matched = list.find((h: any) => {
        const hName = (h.name || "").trim().toLowerCase();
        return hName && (hName === targetHostel || targetHostel.includes(hName) || hName.includes(targetHostel));
      });

      if (matched?.wardenUsername) {
        const rawWarden = String(matched.wardenUsername).trim();
        const extracted = rawWarden.includes("_") ? rawWarden.split("_")[0].trim() : rawWarden;

        if (extracted && !/^[\d,\s+]+$/.test(extracted) && extracted.toLowerCase() !== "warden") {
          return extracted.toUpperCase();
        }
      }
    }

    // 2. SECOND: Fallback if hostel has no configured warden: extract from markedBy

    const rawMarked = (markedBy || "").trim();

    if (rawMarked.includes("_")) {
      const parts = rawMarked.split("_");
      const prefix = parts[0].trim();

      if (prefix && !/^[\d,\s+]+$/.test(prefix) && prefix.toLowerCase() !== "warden") {
        return prefix.toUpperCase();
      }
    }

    // 3. THIRD: If markedBy is already a clean name (not pure numbers, not empty, not starting with generic warden_)

    if (rawMarked) {
      if (!/^[\d,\s+]+$/.test(rawMarked) && !rawMarked.toLowerCase().startsWith("warden_")) {
        return rawMarked.toUpperCase();
      }
    }

    return "WARDEN";
  };

  // Warden Filter Initialization

  useEffect(() => {
    if (impersonateConfig) {
      if (impersonateConfig.role === "warden" && impersonateConfig.hostelName) {
        setIsWarden(true);
        setWardenHostelName(impersonateConfig.hostelName);
        const authHostels = impersonateConfig.authorizedHostels || [impersonateConfig.hostelName];
        setAuthorizedHostels(authHostels);
        const initialHostel = (getHostelCategory(impersonateConfig.hostelName) || impersonateConfig.hostelName).trim();
        setHostelFilter(initialHostel);
        setAttendanceHostelFilter(initialHostel);

        if (authHostels.length > 1) {
          setDashboardTitle(`Multi-Hostel Dashboard`);
        } else {
          setDashboardTitle(`${impersonateConfig.hostelName} Dashboard`);
        }
      } else if (impersonateConfig.role === "dean") {
        setIsWarden(false);
        setWardenHostelName(null);
        setAuthorizedHostels([]);
        setHostelFilter("all");
        setAttendanceHostelFilter("all");
        setDashboardTitle("Dean Dashboard");
      }

      return;
    }

    const type = localStorage.getItem("userType");
    const hostelName = localStorage.getItem("wardenHostelName");
    const authHostelsStr = localStorage.getItem("authorizedHostels");

    if (type === "warden" && hostelName) {
      setIsWarden(true);
      setWardenHostelName(hostelName);
      let authHostels: string[] = [hostelName];

      if (authHostelsStr) {
        try {
          authHostels = JSON.parse(authHostelsStr);
        } catch (e) {
          console.error("Failed to parse authorizedHostels:", e);
        }
      }

      setAuthorizedHostels(authHostels);
      const initialHostel = (getHostelCategory(hostelName) || hostelName).trim();
      setHostelFilter(initialHostel);
      setAttendanceHostelFilter(initialHostel);

      // Set dynamic dashboard title for wardens

      if (authHostels.length > 1) {
        setDashboardTitle(`Multi-Hostel Dashboard`);
      } else {
        setDashboardTitle(`${hostelName} Dashboard`);
      }
    } else {
      setDashboardTitle(title);
    }
  }, [title, impersonateConfig]);

  // Subscription Check

  useEffect(() => {
    const checkSubscription = async () => {
      try {
        const boot = await getSharedBootstrap();
        const data = boot?.subscription;

        if (boot?.success && data) {
          setSubscriptionStatus({ ...data, success: true });
        }
      } catch (e) {
        console.warn("Subscription check failed", e);
      }
    };
    checkSubscription();
  }, []);

  // Always fetch live tenant payment config & subscription status when opening Renewal Modal
  useEffect(() => {
    if (!showRenewalModal) return;
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch("/api/admin/subscription-status", { cache: "no-store" });
        if (!res.ok) return;
        const data = await res.json();
        if (!cancelled && data?.success) {
          setSubscriptionStatus(data);
        }
      } catch (e) {
        console.warn("Live renewal pricing refresh failed", e);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [showRenewalModal]);

  const fetchBillingHistory = async () => {
    setLoadingBillingHistory(true);

    try {
      const res = await fetch("/api/admin/billing-history");
      if (!res.ok) return;
      const data = await res.json();

      if (data && data.success) {
        setBillingHistory(data.logs || []);
      }
    } catch (e) {
      console.warn("Failed to fetch billing history:", e);
    } finally {
      setLoadingBillingHistory(false);
    }
  };

  useEffect(() => {
    if (activeSettingsTab === "subscription") {
      fetchBillingHistory();
    }
  }, [activeSettingsTab]);

  const generateInvoicePDF = (tx: any, collegeName: string) => {
    generateOfficialInvoicePDF(tx, {
      name: collegeName || tenantFormData?.name,
      address: tenantFormData?.address,
      email: tenantFormData?.email,
      phone: tenantFormData?.phone,
      contactName: tenantFormData?.contactName,
      contactPhone: tenantFormData?.contactPhone,
      gstin: tenantFormData?.gstin
    });
  };

  // Register Web Push notifications on mount

  useEffect(() => {
    if (impersonateConfig) return; // Do not register push tokens when impersonating/previewing

    const initPush = async () => {
      try {
        const type = localStorage.getItem("userType");
        const storedWarden = localStorage.getItem("wardenUsername") || sessionStorage.getItem("wardenUsername");
        const storedDeanPhone = localStorage.getItem("deanPhone") || sessionStorage.getItem("deanPhone");
        const storedWardenPhone = localStorage.getItem("wardenPhone") || sessionStorage.getItem("wardenPhone");
        let mappedType: "student" | "parent" | "warden" | "dean" | null = null;
        let userId = "admin";
        let phone = "";

        if (isWarden || type === "warden") {
          mappedType = "warden";
          userId = storedWarden || (wardenHostelName ? `${wardenHostelName.toLowerCase().replace(/ /g, "_")}_warden` : "warden");
          phone = storedWardenPhone || "";
        } else if (type === "dean" || title === "Dean Dashboard") {
          mappedType = "dean";
          userId = "admin";
          phone = storedDeanPhone || "";
        } else if (title === "Super Admin Dashboard" || type === "admin" || type === "super_admin") {
          mappedType = "dean";
          userId = "admin";
          phone = storedDeanPhone || "";
        }

        if (mappedType && userId) {
          console.log(`[PUSH] Auto-registering device for role: ${mappedType}, userId: ${userId}, phone: ${phone}`);
          await registerPushNotifications(userId, mappedType, phone);
        }
      } catch (e) {
        console.error("Failed to register admin push notifications:", e);
      }
    };
    initPush();
  }, [isWarden, title, wardenHostelName]);

  // Initialize messaging defaults for wardens

  useEffect(() => {
    if (isWarden && wardenHostelName) {
      setNewMessage(prev => ({
        ...prev,
        targetType: "hostel",
        targetHostel: wardenHostelName
      }));
    }
  }, [isWarden, wardenHostelName]);





  const startWardenCamera = async () => {
    // ⚡ Pre-warm AI biometric models in background while camera opens

    import("@/lib/faceMatching").then(m => m.loadFaceApiModels(true)).catch(() => {});

    try {
      stopWardenCamera();
      wardenCameraCancelledRef.current = false;
      setIsWardenCameraOpen(true);
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "user" } });

      if (wardenCameraCancelledRef.current) {
        stream.getTracks().forEach(track => {
          try { track.stop(); } catch {}
        });
        return;
      }

      wardenStreamRef.current = stream;

      setTimeout(() => {
        if (wardenCameraCancelledRef.current) {
          stream.getTracks().forEach(track => {
            try { track.stop(); } catch {}
          });
          wardenStreamRef.current = null;
          return;
        }
        if (wardenVideoRef.current) {
          wardenVideoRef.current.srcObject = stream;
        }
      }, 100);
    } catch (err) {
      showToast("Could not access camera: " + err, "error");
      stopWardenCamera();
    }
  };

  const stopWardenCamera = () => {
    wardenCameraCancelledRef.current = true;
    if (wardenStreamRef.current) {
      wardenStreamRef.current.getTracks().forEach(track => {
        try { track.stop(); } catch {}
      });
      wardenStreamRef.current = null;
    }
    if (wardenVideoRef.current && wardenVideoRef.current.srcObject) {
      const stream = wardenVideoRef.current.srcObject as MediaStream;
      stream.getTracks().forEach(track => {
        try { track.stop(); } catch {}
      });
      wardenVideoRef.current.srcObject = null;
    }

    setIsWardenCameraOpen(false);
  };

  useEffect(() => {
    return () => {
      stopWardenCamera();
    };
  }, []);

  const captureWardenPhoto = async (fieldId: string) => {
    if (wardenVideoRef.current) {
      const canvas = document.createElement("canvas");
      canvas.width = wardenVideoRef.current.videoWidth || 640;
      canvas.height = wardenVideoRef.current.videoHeight || 480;
      const ctx = canvas.getContext("2d");

      if (ctx) {
        ctx.drawImage(wardenVideoRef.current, 0, 0, canvas.width, canvas.height);
        showToast("Scanning photo quality & biometrics...", "info");
        await new Promise(r => setTimeout(r, 50));
        const res = await validateAndProcessBiometricPhoto(canvas);

        if (!res.valid) {
          showToast(`❌ ${res.error}`, "error");
          return;
        }

        const dataUrl = canvas.toDataURL("image/jpeg", 0.9);

        setAddStudentForm(prev => ({ 
          ...prev, 
          [fieldId]: dataUrl, 
          faceDescriptor: res.descriptor,
          ...(res.fivePoints ? { faceFivePoints: res.fivePoints, faceFivePointsDims: res.fivePointsDims } : {}),
        }));
        stopWardenCamera();
        showToast(`✅ Photo accepted! Sharpness: ${res.score}% (${res.fivePoints ? "128-D + 512-D Ready" : "128-D Vector Ready"})`, "success");
      }
    }
  };

  const checkFieldUniqueness = async (fieldId: string, value: string) => {
    const val = value.trim();

    if (!val) {
      setDuplicateWarnings(prev => {
        const updated = { ...prev };
        delete updated[fieldId];
        return updated;
      });
      return;
    }

    let checkField = "";
    if (fieldId === "phoneNumber") checkField = "phoneNumber";
    if (fieldId === "email") checkField = "email";
    if (fieldId === "erpInformation") checkField = "erpInformation";
    if (!checkField) return;

    // Length pre-validations

    if (fieldId === "phoneNumber") {
      if (val.length < 10) {
        setDuplicateWarnings(prev => ({
          ...prev,
          [fieldId]: "⚠️ Must be exactly 10 digits"
        }));
        return;
      }

      if (!/^[6-9]/.test(val)) {
        setDuplicateWarnings(prev => ({
          ...prev,
          [fieldId]: "⚠️ Must start with 6, 7, 8, or 9"
        }));
        return;
      }
    }

    if (fieldId === "email" && !val.includes("@")) return;
    if (fieldId === "erpInformation" && val.length < 3) return;

    try {
      const res = await fetch(`/api/students?checkValue=${encodeURIComponent(val)}&checkField=${checkField}`);
      const data = await res.json();

      if (res.ok && data.exists) {
        setDuplicateWarnings(prev => ({
          ...prev,
          [fieldId]: `⚠️ Already registered to student "${data.studentName || 'unnamed'}"`
        }));
      } else {
        setDuplicateWarnings(prev => {
          const updated = { ...prev };
          delete updated[fieldId];
          return updated;
        });
      }
    } catch (err) {
      console.warn("Failed to check duplicate:", err);
    }
  };

  const handleSaveManualStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSavingStudent) return;

    // Prevent saving if there are active duplicate warnings

    const hasWarnings = Object.keys(duplicateWarnings).length > 0;

    if (hasWarnings) {
      showToast("Cannot save student profile: Please resolve duplicate values first!", "error");
      return;
    }

    const email = addStudentForm.email?.trim() || "";
    const phoneNumber = addStudentForm.phoneNumber?.trim() || "";
    const hostelName = isWarden 

      ? (authorizedHostels.length > 1 ? (addStudentForm.hostelName || "") : (authorizedHostels[0] || ""))

      : (addStudentForm.hostelName || "");
    const roomNumber = addStudentForm.roomNumber?.trim() || "";
    const floorNumber = addStudentForm.floorNumber || "GND FLOOR";

    if (!email) {
      showToast("Email address is required for credentials linking!", "error");
      return;
    }

    if (!phoneNumber) {
      showToast("Phone number is required!", "error");
      return;
    }

    if (!hostelName) {
      showToast("Hostel name is required!", "error");
      return;
    }

    if (!roomNumber) {
      showToast("Room number is required!", "error");
      return;
    }

    // 🛡️ Strict Biometric Gatekeeper Check for profile photo & vector

    const photoValue = addStudentForm.profilePicture || addStudentForm.profilephoto || Object.entries(addStudentForm).find(([k, v]) => k.toLowerCase().includes('photo') && typeof v === 'string')?.[1];

    if (photoValue && typeof photoValue === 'string' && photoValue.length > 50) {
      if (!addStudentForm.faceDescriptor || !Array.isArray(addStudentForm.faceDescriptor) || addStudentForm.faceDescriptor.length !== 128) {
        showToast("Biometric face vector missing or incomplete. Please recapture/reselect a clear photo.", "error");
        return;
      }
    }

    try {
      setIsSavingStudent(true);
      const dummyUid = `temp_admin_added_${email.toLowerCase().replace(/[^a-z0-9]/g, "_")}`;
      const payload = {
        ...addStudentForm,
        firebaseUID: dummyUid,

        hostelName,

        roomNumber,

        floorNumber,

        email,

        phoneNumber
      };

      const operatorNameForAdd = typeof window !== 'undefined'

        ? (localStorage.getItem("wardenUsername") || localStorage.getItem("userName") || localStorage.getItem("userType") || "Admin")

        : "Admin";

      const res = await fetch("/api/students", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-admin-email": operatorNameForAdd,
        },
        body: JSON.stringify(payload)
      });
      const data = await res.json();

      if (res.ok && data.success) {
        showToast(`Student "${addStudentForm.name || 'new profile'}" manually registered successfully!`, "success");
        setAddStudentForm({});
        setCurrentTab("permissions");
      } else {
        showToast(data.error || "Failed to register student", "error");
      }
    } catch (err: any) {
      showToast("Network error: " + err.message, "error");
    } finally {
      setIsSavingStudent(false);
    }
  };

  const handleToggleNotificationSetting = async (key: string, value: boolean) => {
    // 🚀 Optimistic UI update: instantly update state for 0ms lag

    const previous = { ...notificationSettings };
    const updated = { ...notificationSettings, [key]: value };
    setNotificationSettings(updated);

    try {
      const res = await fetch("/api/admin/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ notificationSettings: updated })
      });
      const data = await res.json();

      if (!data.success) {
        setNotificationSettings(previous); // Revert on failure

        alert("Failed to update setting: " + (data.error || "Unknown error"));
      }
    } catch (e: any) {
      console.error("Failed to update notification setting", e);

      setNotificationSettings(previous); // Revert on network error

      alert("Error: " + (e.message || "Network error"));
    }
  };
  const [isNotifyingAbsentees, setIsNotifyingAbsentees] = useState(false);
  const handleNotifyAbsentees = async () => {
    if (displayedAbsentees.length === 0) return;
    if (!await showConfirm(`Are you sure you want to send Web Push Alerts to parents of all ${displayedAbsentees.length} absent students?`)) return;

    try {
      setIsNotifyingAbsentees(true);

      const res = await fetch("/api/admin/notify-absentees", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          studentIds: displayedAbsentees.map(s => s.id),
          date: selectedDate
        })
      });
      let data: any = {};

      try {
        data = await res.json();
      } catch (jsonErr) {
        throw new Error(`Server returned status ${res.status} (${res.statusText || "Request Timeout"}). Please try again.`);
      }

      if (data.success) {
        showToast(`Web Push Alerts sent to ${data.notifiedCount} registered parents!`, "success");
      } else {
        showToast("Failed to send alerts: " + (data.error || "Unknown error"), "error");
      }
    } catch (e: any) {
      console.error(e);
      showToast("Error: " + (e.message || "Network error"), "error");
    } finally {
      setIsNotifyingAbsentees(false);
    }
  };
  const [isNotifyingAnomalies, setIsNotifyingAnomalies] = useState(false);
  const handleNotifyAnomalies = async () => {
    if (anomalyAlerts.length === 0) return;
    if (!await showConfirm(`Are you sure you want to send Web Push Anomaly Alerts to parents of all ${anomalyAlerts.length} long-absent students?`)) return;

    try {
      setIsNotifyingAnomalies(true);

      const res = await fetch("/api/admin/notify-absentees", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          studentIds: anomalyAlerts.map(a => a.studentId),
          customMessage: "⚠️ Parent Alert: Your ward {name} has been absent from daily night curfew attendance for 3+ consecutive days. Please contact the hostel administration."
        })
      });
      let data: any = {};

      try {
        data = await res.json();
      } catch (jsonErr) {
        throw new Error(`Server returned status ${res.status} (${res.statusText || "Request Timeout"}). Please try again.`);
      }

      if (data.success) {
        showToast(`Web Push anomaly alerts sent to ${data.notifiedCount} parents!`, "success");
      } else {
        showToast("Failed to send alerts: " + (data.error || "Unknown error"), "error");
      }
    } catch (e: any) {
      console.error(e);
      showToast("Error: " + (e.message || "Network error"), "error");
    } finally {
      setIsNotifyingAnomalies(false);
    }
  };
  const [excelTemplate, setExcelTemplate] = useState<any>(null);
  const downloadExcelSample = async () => {
    try {
      const XLSX = await import("xlsx");

      // Get the currently selected template reference dynamically

      const activeTpl = selectedTemplateId === "custom-excel-template"

        ? excelTemplate

        : getFormTemplatesForTenant({
            tenantSlug: typeof window !== "undefined"
              ? (new URLSearchParams(window.location.search).get("tenant") || localStorage.getItem("lastTenantSlug"))
              : null
          }).find(t => t.id === selectedTemplateId) || baseFormTemplates.find(t => t.id === selectedTemplateId);
      let exportData: any[] = [];
      let filename = "hosteleaze_form_template_sample.xlsx";

      if (activeTpl && Array.isArray(activeTpl.fields) && activeTpl.fields.length > 0) {
        exportData = activeTpl.fields.map((f: any) => ({
          "Field ID": f.id,
          "Field Label": f.label,
          "Field Type": f.type,
          "Required": f.required ? "TRUE" : "FALSE",
          "Visible": f.visible ? "TRUE" : "FALSE",
          "Section": f.section || "Personal",
          "Options": Array.isArray(f.options) ? f.options.join(", ") : (f.options || "")
        }));

        // Clean name for the filename

        const cleanName = activeTpl.name.toLowerCase().replace(/[^a-z0-9]/g, "_");
        filename = `hosteleaze_${cleanName}_template.xlsx`;
      } else {
        // Fallback default sample fields

        exportData = [
          { "Field ID": "profilePicture", "Field Label": "Profile Photo", "Field Type": "image", "Required": "TRUE", "Visible": "TRUE", "Section": "Personal", "Options": "" },
          { "Field ID": "name", "Field Label": "Full Name", "Field Type": "text", "Required": "TRUE", "Visible": "TRUE", "Section": "Personal", "Options": "" },
          { "Field ID": "phoneNumber", "Field Label": "Phone Number", "Field Type": "tel", "Required": "TRUE", "Visible": "TRUE", "Section": "Personal", "Options": "" },
          { "Field ID": "gender", "Field Label": "Gender", "Field Type": "select", "Required": "TRUE", "Visible": "TRUE", "Section": "Personal", "Options": "MALE, FEMALE, OTHER" },
          { "Field ID": "dob", "Field Label": "Date of Birth", "Field Type": "date", "Required": "TRUE", "Visible": "TRUE", "Section": "Personal", "Options": "" },
          { "Field ID": "erpInformation", "Field Label": "ERP ID", "Field Type": "text", "Required": "TRUE", "Visible": "TRUE", "Section": "Academic", "Options": "" },
          { "Field ID": "custom_department", "Field Label": "Department", "Field Type": "select", "Required": "FALSE", "Visible": "TRUE", "Section": "Academic", "Options": "Engineering, Pharmacy, Management" }
        ];
      }

      const worksheet = XLSX.utils.json_to_sheet(exportData);
      const workbook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(workbook, worksheet, "Form Template");
      XLSX.writeFile(workbook, filename);
      showToast(`Exported ${activeTpl ? `"${activeTpl.name}"` : "default sample"} template to Excel!`, "success");
    } catch (e: any) {
      showToast("Error generating template: " + e.message, "error");
    }
  };

  const handleExcelUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      const XLSX = await import("xlsx");
      const reader = new FileReader();

      reader.onload = async (evt) => {
        try {
          const buffer = evt.target?.result as ArrayBuffer;

          if (!buffer) {
            showToast("Failed to read Excel file data", "error");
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

          // Case-insensitive key lookup helper to support custom capitalizations or formatting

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
          const fields: any[] = [];

          for (let i = 0; i < rows.length; i++) {
            const row = rows[i];
            const label = findValue(row, ["Field Label", "label", "FieldLabel", "Name", "FieldName"]);
            const type = findValue(row, ["Field Type", "type", "FieldType", "InputType"]);
            const section = findValue(row, ["Section", "section", "Group"]) || "Personal";

            if (!label || !type) {
              showToast(`Row ${i + 2} is missing "Field Label" or "Field Type"!`, "error");
              return;
            }

            let fieldId = findValue(row, ["Field ID", "id", "FieldID", "key"]);

            if (!fieldId) {
              fieldId = "custom_" + label.toLowerCase().replace(/[^a-z0-9]/g, "_");
            }

            const requiredVal = String(findValue(row, ["Required", "required"]) || "FALSE").toUpperCase();
            const visibleVal = String(findValue(row, ["Visible", "visible"]) || "TRUE").toUpperCase();
            const optionsStr = String(findValue(row, ["Options", "options"]) || "");
            const options = optionsStr ? optionsStr.split(",").map((s: string) => s.trim()).filter(s => s !== "") : undefined;

            fields.push({
              id: fieldId,
              label: label,
              type: type.toLowerCase(),
              required: requiredVal === "TRUE" || requiredVal === "YES",
              visible: visibleVal === "TRUE" || visibleVal === "YES",
              section: section,
              options: options
            });
          }

          const customTemplate = {
            id: "custom-excel-template",
            name: "Imported Excel Template",
            description: `Custom fields imported from ${file.name}.`,
            icon: "📊",
            fields: fields
          };
          setExcelTemplate(customTemplate);
          setSelectedTemplateId("custom-excel-template");
          showToast("Excel form template imported successfully!", "success");
        } catch (err: any) {
          showToast("Error parsing excel: " + err.message, "error");
        }
      };
      reader.readAsArrayBuffer(file);

      e.target.value = ""; // Clear file input so that re-uploading the same file triggers change handler again
    } catch (err: any) {
      showToast("Error loading XLSX parser: " + err.message, "error");
    }
  };

  const {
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
  } = useAdminHostelAndFormSettings({
    showToast,
    hostels,
    setHostels,
    hostelsConfig,
    setHostelsConfig,
    bankFormData,
    setBankFormData,
    registrationFields,
    setRegistrationFields,
    formBuilderFields,
    setFormBuilderFields,
    savedFormBuilderConfig,
    setSavedFormBuilderConfig,
    pendingFormBuilderChanges,
    setPendingFormBuilderChanges,
    setShowChangePreviewModal,
    setIsSavingSystemSettings,
    setRequireUndertaking,
    setUndertakingText,
    setShowDBExportModal,
    setIsExportingDB,
    setIsUpdatingSettings,
    setIsAuditing,
    setActiveAuditType,
    setAuditResults,
    setIsFlaggingBiometricRetake,
    setSelectedBiometricStudentIds,
    setBiometricAuditDisplayLimit,
    setBiometricAuditSearch,
    setBiometricAuditHostel,
    setBiometricAuditSemester,
    draggedColumnIndex,
    setDraggedColumnIndex,
    students,
    fetchHostels: (force?: boolean) => fetchHostelsRef.current(force),
    fetchBankSettings: () => fetchBankSettingsRef.current(),
    fetchSystemSettings,
    requireUndertaking,
    undertakingText,
    selectedBiometricStudentIds,
  });

  const {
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
  } = useAdminPaymentsAndLocations({
    showToast,
    hostelLocations,
    setHostelLocations,
    locationForm,
    setLocationForm,
    editingLocationIndex,
    setEditingLocationIndex,
    setShowLocationModal,
    setMapZoom,
    payments,
    setPayments,
    setPaymentsLoading,
    paymentStatusFilter,
    paymentHostelFilter,
    paymentStartDate,
    paymentEndDate,
    paymentSearch,
    fetchHostelLocations,
    setBankFormData,
    hostels,
    setHostels,
    setHostelsConfig,
    students,
    setUpdatingHostelId,
    setIsReconciling,
    setIsUpdatingSettings,
  });
  fetchBankSettingsRef.current = fetchBankSettings;



  const absentees = useMemo(() => {
    let list = students.filter(s => !presentStudentIds.includes(s.id));

    // Filter by authorized hostels for wardens

    if (isWarden && authorizedHostels.length > 0) {
      list = list.filter(s => {
        const rawName = s.hostelName || (s as any).hostel_name || "";
        const studentHostel = getHostelCategory(rawName) || rawName;
        return authorizedHostels.some(h => h && studentHostel && h.toLowerCase() === studentHostel.toLowerCase());
      });
    }

    // Further filter by attendance hostel filter if not "all"

    if (currentTab === "attendance" && attendanceHostelFilter !== "all") {
      list = list.filter(s => {
        const rawName = s.hostelName || (s as any).hostel_name || "";
        const hName = (getHostelCategory(rawName) || rawName).trim().toLowerCase();
        return hName === attendanceHostelFilter.trim().toLowerCase();
      });
    }

    return list;
  }, [students, presentStudentIds, attendanceHostelFilter, currentTab, hostels, isWarden, authorizedHostels]);

  // Filter attendance logs for wardens to only show their authorized hostels

  const filteredAttendanceLogs = useMemo(() => {
    if (!isWarden || authorizedHostels.length === 0) {
      return attendanceLogs; // Admin/Developer sees all
    }

    return attendanceLogs.filter(log => {
      const rawHostel = log.hostelName || (typeof log.studentId === 'object' ? log.studentId?.hostelName : null) || "";
      const studentHostel = getHostelCategory(rawHostel) || rawHostel;
      return authorizedHostels.some(h => h && studentHostel && h.toLowerCase() === studentHostel.toLowerCase());
    });
  }, [attendanceLogs, isWarden, authorizedHostels]);

  const handleCameraAttendanceRecorded = useCallback((record: any, isNewToday: boolean) => {
    if (!record) return;
    const revertTempId = record._revertTempId;
    const targetStudentId = String(record.studentId || "");

    if (revertTempId) {
      setAttendanceLogs((prev) => prev.filter((l: any) => (l._id || l.id) !== revertTempId));
      if (targetStudentId) {
        setPresentStudentIds((prev) => prev.filter((id) => id !== targetStudentId));
      }
      return;
    }

    const tempIdToReplace = record._replaceTempId;
    const cleanRecord = tempIdToReplace ? { ...record } : record;
    if (tempIdToReplace) delete cleanRecord._replaceTempId;

    setAttendanceLogs((prev) => {
      if (tempIdToReplace) {
        const idx = prev.findIndex((l: any) => (l._id || l.id) === tempIdToReplace);
        if (idx >= 0) {
          const next = [...prev];
          next[idx] = cleanRecord;
          return next;
        }
      }
      const alreadyInLogs = prev.some((l: any) => {
        const lSid = typeof l.studentId === "string" ? l.studentId : (l.studentId?._id || l.studentId?.id || "");
        return targetStudentId && String(lSid) === targetStudentId;
      });
      if (alreadyInLogs) return prev;
      return [cleanRecord, ...prev];
    });

    if (isNewToday && targetStudentId) {
      setPresentStudentIds((prev) => (prev.includes(targetStudentId) ? prev : [...prev, targetStudentId]));
    }
  }, []);

  // Calculate filtered present count (backend already filters this by user scope)

  const filteredPresentCount = useMemo(() => {
    return presentStudentIds.length;
  }, [presentStudentIds]);

  // Filter absentees based on selected hostel card

  const displayedAbsentees = useMemo(() => {
    if (!selectedAttendanceHostel) return absentees;

    return absentees.filter(s => {
      const rawName = s.hostelName || (s as any).hostel_name || "";
      const studentHostel = (getHostelCategory(rawName) || rawName).trim();
      return studentHostel.toLowerCase() === selectedAttendanceHostel.trim().toLowerCase();
    });
  }, [absentees, selectedAttendanceHostel]);

  // ⚡ DYNAMIC ATTENDANCE WINDOW VISIBILITY

  // Controls visibility for the Anomaly Alert banner & Today's Absentee List

  // Visible during admin-set attendance hours (e.g. 9:00 PM – 11:59 PM or 2:00 PM – 5:00 PM), or always for past dates.

  const isAttendanceWindowActive = useMemo(() => {
    // 1. If viewing a past date, always show so wardens/admins can audit history

    const now = new Date();
    const istNow = new Date(now.getTime() + (5.5 * 60 * 60 * 1000));
    const todayIST = istNow.toISOString().split('T')[0];

    if (selectedDate !== todayIST) {
      return true;
    }

    // 2. Compute current IST minutes of the day (0 to 1439)

    const currentMinutes = istNow.getUTCHours() * 60 + istNow.getUTCMinutes();
    const [startH, startM] = (attendanceTimeSettings.startTime || "21:00").split(":").map(Number);
    const [endH, endM] = (attendanceTimeSettings.endTime || "22:00").split(":").map(Number);
    const startMinutes = (startH || 0) * 60 + (startM || 0);
    const endMinutes = (endH || 0) * 60 + (endM || 0);

    // If attendance starts in evening/night (>= 18:00 / 6:00 PM),
    // keep it visible from startTime all the way until midnight (11:59 PM = 1439 mins)

    // If admin set daytime window (e.g. 2 PM to 5 PM / 14:00 to 17:00),

    // it appears between startTime and endTime!

    if (startMinutes >= 18 * 60) {
      return currentMinutes >= startMinutes && currentMinutes <= 1439;
    } else {
      if (endMinutes < startMinutes) {
        // Window crosses midnight

        return currentMinutes >= startMinutes || currentMinutes <= endMinutes;
      }

      return currentMinutes >= startMinutes && currentMinutes <= endMinutes;
    }
  }, [selectedDate, attendanceTimeSettings.startTime, attendanceTimeSettings.endTime]);

  // Filter present students based on selected hostel card

  const presentStudentsForSelectedHostel = useMemo(() => {
    if (!selectedAttendanceHostel) return [];

    return filteredAttendanceLogs.filter(log => {
      const sId = typeof log.studentId === 'string' ? log.studentId : (log.studentId?._id || log.studentId?.id || (log as any).student_id);
      const matchedStudent = students.find(s => s.id === sId || s._id === sId || s.studentId === sId || (s.firebaseUID && s.firebaseUID === (log.firebaseUID || (log as any).firebaseUid)));
      const rawHostel = log.hostelName || (typeof log.studentId === 'object' ? log.studentId?.hostelName : null) || matchedStudent?.hostelName || "";
      const studentHostel = (getHostelCategory(rawHostel) || rawHostel).trim();
      return studentHostel.toLowerCase() === selectedAttendanceHostel.trim().toLowerCase();
    });
  }, [filteredAttendanceLogs, selectedAttendanceHostel, students]);

  // Reset showAllPresent when selectedHostel changes

  useEffect(() => {
    setShowAllPresent(false);
  }, [selectedAttendanceHostel]);

  // ⚡ OPTIMIZATION: On-demand fetching for large data in modals

  useEffect(() => {
    if (reviewingLog && !reviewingLog.flaggedPhotoUrl) {
      const fetchFullLog = async () => {
        try {
          const res = await fetch(`/api/admin/attendance?id=${reviewingLog._id}`);
          const data = await res.json();

          if (data.record) {
            setReviewingLog(data.record);
          }
        } catch (e) {
          console.error("Failed to fetch full attendance log:", e);
        }
      };
      fetchFullLog();
    }
  }, [reviewingLog]);

  // Handle click outside to deselect hostel

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (!selectedAttendanceHostel) return;
      const target = event.target as Node;

      // Don't deselect if clicking inside specific areas

      if (selectionButtonsRef.current?.contains(target)) return;
      if (studentsPresentRef.current?.contains(target)) return;
      if (absenteesRef.current?.contains(target)) return;

      // Note: absenteesRef is defined elsewhere in the file but accessible here

      // But if it's not defined in scope, we might need to check.

      // Assuming absenteesRef exists globally in component scope.

      // If TypeScript complains, we'll fix it.

      // Checking local ref names...

      // Actually, if absenteesRef is NOT defined in this scope, let's skip checking it for now

      // and rely on the fact that clicking it is "outside" for now?

      // NO, clicking Absentee List MUST NOT deselect.

      // Let's assume absenteesRef is defined.

      // Use explicit any cast if needed to avoid build error? No.

      // I'll try to find it.

      // If I can't find it, I'll add logic to check className? container?

      // Or just add a new ref to the wrapper div of absent list?

      // Let's check entryLogsRef too.

      // if (entryLogsRef.current?.contains(target)) return;
      setSelectedAttendanceHostel(null);
    }

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [selectedAttendanceHostel]);

  const {
    fetchHostels,
    fetchStudents,
    fetchPermissions,
    fetchAttendanceSummary,
    fetchAttendanceLogs,
    fetchAnomalyAlertsInBackground,
    fetchAnomalyAlerts,
    fetchStudentHistory,
    fetchAdminNotifications,
    handleImageUpload,
    handleSendMessage,
    handleDeleteNotification,
    handleCleanup,
  } = useAdminDataLoaders({
    currentTab,
    filter,
    setFilter,
    students,
    setStudents,
    permissions,
    setPermissions,
    attendanceLogs,
    setAttendanceLogs,
    adminNotifications,
    setAdminNotifications,
    anomalyAlerts,
    setAnomalyAlerts,
    newMessage,
    setNewMessage,
    isWarden,
    wardenHostelName,
    title,
    authorizedHostels,
    isAttendanceWindowActive,
    showAllEntryLogs,
    setShowAllEntryLogs,
    showAllAbsentees,
    setShowAllAbsentees,
    attendanceHistoryStudentId,
    attendanceHistoryStartDate,
    attendanceHistoryEndDate,
    showGatepassOverlay,
    setShowGatepassOverlay,
    paymentStatusFilter,
    paymentSearch,
    selectedDate,
    editingNotificationId,
    setEditingNotificationId,
    entryLogsRef,
    absenteesRef,
    setHostels,
    setHostelsConfig,
    setStudentsLoading,
    setIsPermissionsLoading,
    setIsLoadingAllPermissions,
    setIsShowingAllPermissions,
    setTotalPermissionsCount,
    setPendingPermissionsCount,
    setAttendanceSummary,
    setAttendanceLogsLoading,
    setAnomalyAlertsLoading,
    setAttendanceHistoryLogs,
    setAttendanceHistoryLoading,
    setSendingMessage,
    setDashboardStats,
    setHostelStats,
    setPresentStudentIds,
    presentStudentIds,
    setSelectedRoomStudents,
    setSelectedStudent,
    setLastUpdated,
    setShowSetupWizard,
    setIsListExpanded,
    setEnableGateCameraScan,
    setEnableManualAttendance,
    setEnableVideoVoiceCall,
    setQrScanCooldownMinutes,
    superAdminNotifications,
    deanNotifications,
    isListExpanded,
    showSetupWizard,
    hostelFilter,
    attendanceHostelFilter,
    fetchBankSettings,
    fetchAttendanceTimeSettings,
    fetchHostelLocations,
    fetchSystemSettings,
    allowBulkPermissionManagement,
    showAllStudents,
    studentsLoading,
    payments,
    fetchAdminPayments,
  });
  fetchHostelsRef.current = fetchHostels;

  const {
    selectedPermissionIds,
    setSelectedPermissionIds,
    isDeletingPermissions,
    setIsDeletingPermissions,
    isHidingPermissions,
    setIsHidingPermissions,
    showHomeLeaveModal,
    setShowHomeLeaveModal,
    homeLeaveModalStudent,
    setHomeLeaveModalStudent,
    homeLeaveFromDate,
    setHomeLeaveFromDate,
    homeLeaveToDate,
    setHomeLeaveToDate,
    homeLeaveReason,
    setHomeLeaveReason,
    homeLeaveReasonCategory,
    setHomeLeaveReasonCategory,
    homeLeaveCustomReason,
    setHomeLeaveCustomReason,
    isLeaveReasonDropdownOpen,
    setIsLeaveReasonDropdownOpen,
    isSubmittingHomeLeave,
    setIsSubmittingHomeLeave,
    editLeaveModalData,
    setEditLeaveModalData,
    isSubmittingEditLeave,
    setIsSubmittingEditLeave,
    openHomeLeaveModal,
    handleConfirmHomeLeave,
    handleUnmarkHomeLeave,
    openEditLeaveModal,
    openEditLeaveModalForStudent,
    handleSaveEditedLeave,
    handleBulkDeletePermissions,
    handleBulkHidePermissions,
  } = useAdminHomeLeave({
    students,
    setStudents,
    permissions,
    setPermissions,
    fetchPermissions,
    filter,
    showToast,
    setSelectedRoomStudents,
    userType,
  });

  const {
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
  } = useAdminBulkStudents({
    students,
    showToast,
    fetchAttendanceLogs,
    fetchAttendanceSummary,
    fetchStudents,
    setPresentStudentIds,
    setAttendanceLogs,
    selectedDate,
  });



  const calculateDistance = (lat1: number, lon1: number, lat2: number, lon2: number) => {
    const R = 6371e3;
    const φ1 = lat1 * Math.PI / 180;
    const φ2 = lat2 * Math.PI / 180;
    const Δφ = (lat2 - lat1) * Math.PI / 180;
    const Δλ = (lon2 - lon1) * Math.PI / 180;
    const a = Math.sin(Δφ / 2) * Math.sin(Δφ / 2) + Math.cos(φ1) * Math.cos(φ2) * Math.sin(Δλ / 2) * Math.sin(Δλ / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
  };

  const getAccurateLocation = (mode: 'test' | 'form' = 'test') => {
    if (!navigator.geolocation) {
      alert("Geolocation is not supported by your browser");
      return;
    }

    setIsLocationChecking(true);
    setGpsLockStatus('locking');
    setLockProgress(0);
    setGpsAccuracy(null);
    console.log("Starting High-Speed Admin Location Lock...");
    let watchId: number | null = null;
    let isCompleted = false;
    let bestPosition: GeolocationPosition | null = null;
    let lockTimer: NodeJS.Timeout | null = null;
    const performVerification = (position: GeolocationPosition) => {
      const { latitude, longitude, accuracy } = position.coords;
      const finalAccuracy = Math.round(accuracy);
      setLastCheckAccuracy(finalAccuracy);

      if (mode === 'form') {
        const lat = parseFloat(latitude.toFixed(8));
        const lng = parseFloat(longitude.toFixed(8));
        setLocationForm(prev => ({ ...prev, lat, lng }));
        setIsLocationChecking(false);
        setGpsLockStatus('idle');
        return;
      }

      // Proximity Test Mode

      const locationsToTest = hostelLocations;
      const results = locationsToTest.map(loc => {
        const dist = calculateDistance(latitude, longitude, loc.lat, loc.lng);
        const offset = Math.min(finalAccuracy, 50);
        const isVerified = dist <= loc.radius;
        return { ...loc, distance: dist, isVerified: isVerified, appliedOffset: offset };
      });
      setLocationVerificationResults(results);
      setIsLocationChecking(false);
      setGpsLockStatus('idle');
    };

    const cleanup = () => {
      if (watchId !== null) navigator.geolocation.clearWatch(watchId);
      if (lockTimer !== null) clearTimeout(lockTimer);
    };

    const finishLock = () => {
      if (isCompleted || !bestPosition) return;
      isCompleted = true;
      const finalPosition = bestPosition;
      cleanup();
      setGpsLockStatus('locked');
      setLockProgress(100);

      setTimeout(() => {
        performVerification(finalPosition);
      }, 500);
    };

    const hardTimeoutId = setTimeout(() => {
      if (!isCompleted) {
        isCompleted = true;
        cleanup();
        setIsLocationChecking(false);
        setGpsLockStatus('error');
        alert("Location Error: Please ensure GPS is enabled and try again.");
      }
    }, 15000);

    watchId = navigator.geolocation.watchPosition(
      (position) => {
        if (isCompleted) return;
        const { accuracy } = position.coords;
        setGpsAccuracy(Math.round(accuracy));

        if (!bestPosition) {
          bestPosition = position;
          lockTimer = setTimeout(finishLock, 2500);
          setLockProgress(40);
        } else if (accuracy < bestPosition.coords.accuracy) {
          bestPosition = position;
          setLockProgress((prev) => Math.min(95, prev + 15));
        }

        if (accuracy <= 30) {
          clearTimeout(hardTimeoutId);
          finishLock();
        }
      },

      (error) => {
        console.warn("Admin GPS Lock Search:", error.message);
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 10000 }
    );
  };

  const handleLogout = async () => {
    if (impersonateConfig && onCloseImpersonate) {
      onCloseImpersonate();
      return;
    }

    const activeSlug = getActiveTenantSlug();
    const tenantSuffix = activeSlug ? `&tenant=${encodeURIComponent(activeSlug)}` : "";

    try {
      // Fire session & Firebase signOut non-blockingly for instant logout on 2G
      fetch("/api/auth/session", { method: "DELETE", keepalive: true }).catch(() => {});
      signOut(auth).catch(() => {});

      // ⚡ CLEAR ALL CACHES ON LOGOUT
      const tenantKeys = getTenantCacheKeys(activeSlug);
      localStorage.removeItem("userType");
      localStorage.removeItem("firebaseUID");
      localStorage.removeItem(tenantKeys.STUDENTS);
      localStorage.removeItem(tenantKeys.HOSTELS);
      localStorage.removeItem(tenantKeys.TIMESTAMP);
      localStorage.removeItem(tenantKeys.PERMISSIONS);
      localStorage.removeItem(tenantKeys.PERMISSIONS_TOTAL);
      sessionStorage.removeItem(tenantKeys.PERMISSIONS);
      router.replace(`/login?logout=success${tenantSuffix}`);
    } catch (error) {
      console.error("Logout error:", error);
      fetch("/api/auth/session", { method: "DELETE", keepalive: true }).catch(() => {});
      router.replace(`/login?logout=success${tenantSuffix}`);
    }
  };

  const {
    deletingStudentId,
    setDeletingStudentId,
    isTogglingStatus,
    setIsTogglingStatus,
    updatingAttendanceMode,
    setUpdatingAttendanceMode,
    handleToggleProfileLock,
    handleManualToggle,
    handleBulkProfileLock,
    handleResetPassword,
    handleDeleteStudent,
    handleUpdateAttendanceMode,
    handleResetDeviceID,
    handleStatusChange,
  } = useAdminStudentActions({
    students,
    setStudents,
    permissions,
    setPermissions,
    showToast,
    fetchStudents,
    fetchPermissions,
    filter,
    selectedStudent,
    setSelectedStudent,
    setShowDeleteConfirm,
    setShowAttendanceModeSelector,
    setShowPasswordResetModal,
    title,
    authorizedHostels,
    currentTab,
    fetchAttendanceLogs,
    isWarden,
    setIsUpdatingPassword,
    setIsUpdatingSettings,
  });






  const handleProfileClick = async (studentId: string) => {
    let student = students.find((s) => (s.id || (s as any)._id) === studentId || s.email === studentId || s.registrationId === studentId);

    // If not found in local students array, try fetching from API

    if (!student && studentId) {
      try {
        const queryParam = studentId.includes('@') ? `email=${encodeURIComponent(studentId)}` : `search=${encodeURIComponent(studentId)}`;
        const res = await fetch(`/api/students?${queryParam}`);
        const data = await res.json();

        if (data.student) {
          student = data.student;
        } else if (Array.isArray(data.students) && data.students.length > 0) {
          student = data.students[0];
        }
      } catch (err) {
        console.error("Failed to fetch student by id/email in handleProfileClick", err);
      }
    }

    // If student is in light mode (e.g. registrationId or fatherName is missing or profilePicture is missing), fetch full details on demand

    if (student && (student.registrationId === undefined || student.fatherName === undefined || !student.profilePicture)) {
      try {
        // Fetch full student details on demand using email

        const res = await fetch(`/api/students?email=${student.email}`);
        const data = await res.json();

        if (data.student) {
          // Merge full details

          student = {
            ...student,
            profilePicture: data.student.profilePicture,
            fatherName: data.student.fatherName,
            fatherNumber: data.student.fatherNumber,
            motherName: data.student.motherName,
            motherNumber: data.student.motherNumber,
            homePinCode: data.student.homePinCode,
            floorNumber: data.student.floorNumber,
            erpInformation: data.student.erpInformation,
            joiningDate: data.student.joiningDate,
            localGuardianAddress: data.student.localGuardianAddress,
            localGuardianPhoneNumber: data.student.localGuardianPhoneNumber,
            homeState: data.student.homeState,
            studentStatus: data.student.studentStatus || "in",
            outingType: data.student.outingType,
            registrationId: data.student.registrationId,
            deviceId: data.student.deviceId,
            webAuthnCredentials: data.student.webAuthnCredentials || [],
            deviceResetCount: data.student.deviceResetCount || 0,
            deviceHistory: data.student.deviceHistory || [],
            attendanceMode: data.student.attendanceMode || "default",
            dob: data.student.dob,
            category: data.student.category,
            branch: data.student.branch,
            collegeName: data.student.collegeName,
            year: data.student.year,
            semester: data.student.semester,
            section: data.student.section,
          };
        }
      } catch (e) {
        console.error("Failed to fetch full student details", e);
      }
    }

    // Fallback: Use partial data from permissions if full student list isn't loaded yet

    if (!student) {
      const permissionWithStudent = permissions.find(p =>
        typeof p.studentId === 'object' && ((p.studentId as any)._id === studentId || (p.studentId as any).id === studentId)
      );

      if (permissionWithStudent && typeof permissionWithStudent.studentId === 'object') {
        const s = permissionWithStudent.studentId;

        student = {
          id: s._id || s.id || studentId,
          name: s.name,
          email: s.email,
          phoneNumber: s.phoneNumber,
          hostelName: s.hostelName,
          roomNumber: s.roomNumber,
          profilePicture: s.profilePicture,
          permissions: [],
          fatherName: "",
          fatherNumber: "",
          motherName: "",
          motherNumber: "",
          homePinCode: "",
          floorNumber: "",
          erpInformation: "",
          joiningDate: "",
          branch: "",
          collegeName: "",
          year: "",
          semester: "",
          section: "",
          localGuardianAddress: "",
          localGuardianPhoneNumber: "",
          homeState: "",
          studentStatus: s.studentStatus || "in",
          outingType: (s as any).outingType || null,
          registrationId: (s as any).registrationId || "",
        };
      }
    }

    if (student) {
      const sId = student.id || (student as any)._id;
      const studentPermissions = permissions.filter((p) => {
        const pSid = typeof p.studentId === 'object' ? (p.studentId?._id || p.studentId?.id) : p.studentId;
        if (pSid && sId && pSid.toString() === sId.toString()) return true;
        if (p.firebaseUID && student.firebaseUID && p.firebaseUID === student.firebaseUID) return true;
        if (p.studentId?.firebaseUID && student.firebaseUID && p.studentId.firebaseUID === student.firebaseUID) return true;
        if (p.registrationId && student.registrationId && p.registrationId.toUpperCase() === student.registrationId.toUpperCase()) return true;
        if (p.studentId?.registrationId && student.registrationId && p.studentId.registrationId.toUpperCase() === student.registrationId.toUpperCase()) return true;
        if (p.name && student.name && p.name.trim().toLowerCase() === student.name.trim().toLowerCase()) return true;
        if (p.studentId?.name && student.name && p.studentId.name.trim().toLowerCase() === student.name.trim().toLowerCase()) return true;
        return false;
      });

      setSelectedStudent({
        ...student,
        permissions: studentPermissions.map((p): SimplePermission => ({
          id: p._id || p.id || String(Math.random()),
          fromDateTime: p.fromDateTime,
          toDateTime: p.toDateTime,
          reason: p.reason,
          status: p.status,
          wardenStatus: p.wardenStatus,
          deanStatus: p.deanStatus,
          parentStatus: p.parentStatus,
          parentConsentUrl: p.parentConsentUrl || (p as any).consentVideoUrl || (p as any).videoUrl || (p as any).parentVideoUrl || null,
        })),
      });
    }
  };

  const getPermissionDateKey = (value: string | Date | null | undefined) => {
    if (!value) return null;
    const date = parseFlexibleDate(value);
    if (!date) return null;

    return date.toLocaleDateString("en-IN", {
      timeZone: "Asia/Kolkata",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).split("/").reverse().join("-");
  };

  const filteredPermissions = useMemo(() => {
    return permissions.filter((p) => {
      const student = (typeof p.studentId === "object" && p.studentId !== null)

        ? p.studentId

        : (p.student || (p as any).students || (students.find(s => (s.id || (s as any)._id) === p.studentId)) || {
            name: p.name || "Student",
            hostelName: p.hostelName || "",
            roomNumber: p.roomNumber || "",
            registrationId: p.registrationId || "",
            email: p.email || "",
            phoneNumber: p.phoneNumber || p.parentMobile || "",
          });
      if (!student) return false;
      const isCancelled = p.status === 'cancelled' || p.wardenStatus === 'cancelled' || p.deanStatus === 'cancelled';
      const isApproved = p.status === 'allowed' || p.status === 'approved' || p.deanStatus === 'allowed' || p.deanStatus === 'approved';
      const isRejected = p.status === 'rejected' || p.wardenStatus === 'rejected' || p.deanStatus === 'rejected';
      const isExpired = p.status === 'expired' || p.wardenStatus === 'expired' || p.deanStatus === 'expired' || (!isApproved && !isRejected && !isCancelled && p.toDateTime ? Date.now() > new Date(p.toDateTime).getTime() : false);
      let matchesStatus = false;

      if (filter === "hidden") {
        matchesStatus = Boolean(p.isHidden);
      } else if (filter === "all") {
        // 🚫 Hide cancelled and expired leaves from the main UI

        matchesStatus = !p.isHidden && !isCancelled && !isExpired;
      } else if (filter === "pending") {
        const isRolePending = isWarden
          ? (p.wardenStatus ? p.wardenStatus === 'pending' && p.status === 'pending' : !isApproved)
          : (p.deanStatus ? p.deanStatus === 'pending' : !isApproved);
        matchesStatus = !isCancelled && !isExpired && !isRejected && !p.isHidden && isRolePending;
      } else if (filter === "allowed") {
        matchesStatus = isApproved && !p.isHidden && (isWarden || p.deanStatus !== 'pending');
      } else if (filter === "rejected") {
        matchesStatus = isRejected && !p.isHidden;
      } else {
        matchesStatus = p.status === filter && !p.isHidden;
      }

      // 🔍 UNIVERSAL SEARCH: Match against all fields from registration form  

      const matchesSearch = searchQuery === "" ||

        student.name.toLowerCase().includes(searchQuery.toLowerCase()) ||

        student.email.toLowerCase().includes(searchQuery.toLowerCase()) ||

        student.phoneNumber?.toLowerCase().includes(searchQuery.toLowerCase()) ||

        (student as any).registrationId?.toLowerCase().includes(searchQuery.toLowerCase()) ||

        student.semester?.toLowerCase().includes(searchQuery.toLowerCase()) ||

        student.branch?.toLowerCase().includes(searchQuery.toLowerCase()) ||

        student.section?.toLowerCase().includes(searchQuery.toLowerCase()) ||

        (student as any).fatherName?.toLowerCase().includes(searchQuery.toLowerCase()) ||

        (student as any).fatherNumber?.toLowerCase().includes(searchQuery.toLowerCase()) ||

        (student as any).motherName?.toLowerCase().includes(searchQuery.toLowerCase()) ||

        (student as any).motherNumber?.toLowerCase().includes(searchQuery.toLowerCase()) ||

        (student as any).homeState?.toLowerCase().includes(searchQuery.toLowerCase()) ||

        (student as any).homePinCode?.toLowerCase().includes(searchQuery.toLowerCase()) ||

        student.roomNumber?.toLowerCase().includes(searchQuery.toLowerCase()) ||

        (student as any).erpInformation?.toLowerCase().includes(searchQuery.toLowerCase()) ||

        (student as any).localGuardianAddress?.toLowerCase().includes(searchQuery.toLowerCase()) ||

        (student as any).localGuardianPhoneNumber?.toLowerCase().includes(searchQuery.toLowerCase());

      // For wardens, always filter by their hostel

      let matchesHostel = hostelFilter === "all";

      if (!matchesHostel) {
        const studentHostel = getHostelCategory(student.hostelName) || student.hostelName;
        matchesHostel = studentHostel === hostelFilter || studentHostel.toLowerCase() === hostelFilter.toLowerCase();
      } else if (isWarden && authorizedHostels.length > 0) {
        // For wardens, if 'all' is selected, must be within authorized hostels

        const studentHostel = getHostelCategory(student.hostelName) || student.hostelName;
        matchesHostel = authorizedHostels.some(h => h === studentHostel || h.toLowerCase() === studentHostel.toLowerCase());
      }

      const matchesCollege = collegeFilter === "all" || student.collegeName === collegeFilter;
      const matchesSemester = semesterFilter === "all" || student.semester?.toUpperCase() === semesterFilter.toUpperCase();
      const matchesBranch = branchFilter === "all" || student.branch === branchFilter;
      const matchesSection = sectionFilter === "all" || student.section?.toUpperCase() === sectionFilter.toUpperCase();
      const matchesFloor = floorFilter === "all" || normalizeFloorName(student.floorNumber) === floorFilter;
      const matchesRoom = roomFilter === "all" || student.roomNumber === roomFilter;
      const permissionDateKey = getPermissionDateKey(p.fromDateTime || p.createdAt);
      const matchesDateFrom = !appliedPermissionDateFrom || (!!permissionDateKey && permissionDateKey >= appliedPermissionDateFrom);
      const matchesDateTo = !appliedPermissionDateTo || (!!permissionDateKey && permissionDateKey <= appliedPermissionDateTo);
      if (!matchesStatus || !matchesSearch || !matchesHostel || !matchesCollege || !matchesSemester || !matchesBranch || !matchesSection || !matchesFloor || !matchesRoom || !matchesDateFrom || !matchesDateTo) return false;
      if (statusFilter === "all") return true;
      return student.studentStatus === statusFilter;
    });
  }, [permissions, filter, statusFilter, searchQuery, hostelFilter, collegeFilter, semesterFilter, branchFilter, sectionFilter, floorFilter, roomFilter, isWarden, authorizedHostels, appliedPermissionDateFrom, appliedPermissionDateTo]);

  const sortedFilteredPermissions = useMemo(() => [...filteredPermissions].sort((left, right) => {
    const leftCreated = parseFlexibleDate(left.createdAt || left.fromDateTime)?.getTime() || 0;
    const rightCreated = parseFlexibleDate(right.createdAt || right.fromDateTime)?.getTime() || 0;
    if (rightCreated !== leftCreated) return rightCreated - leftCreated;
    const leftFrom = parseFlexibleDate(left.fromDateTime)?.getTime() || 0;
    const rightFrom = parseFlexibleDate(right.fromDateTime)?.getTime() || 0;
    return rightFrom - leftFrom;
  }), [filteredPermissions]);
  const [permissionPageSize, setPermissionPageSize] = useState<number>(5);
  useEffect(() => {
    if (typeof window === "undefined") return;
    const mq = window.matchMedia("(min-width: 1024px)");
    setPermissionPageSize(mq.matches ? 8 : 5);
    const onChange = () => {
      setPermissionPageSize(mq.matches ? 8 : 5);
      setPermissionPage(0);
      fetchPermissionsRef.current(undefined, true, false, undefined, 0);
    };
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);
  const hasClientPermissionFilter = Boolean(
    searchQuery.trim() ||
    statusFilter !== "all" ||
    hostelFilter !== "all" ||
    collegeFilter !== "all" ||
    semesterFilter !== "all" ||
    branchFilter !== "all" ||
    sectionFilter !== "all" ||
    floorFilter !== "all" ||
    roomFilter !== "all" ||
    appliedPermissionDateFrom ||
    appliedPermissionDateTo ||
    (isWarden && authorizedHostels.length > 0)
  );
  const rawServerPageCount = permissions.length;
  const hasClientReduction = hasClientPermissionFilter && sortedFilteredPermissions.length < rawServerPageCount;
  const isSinglePageResult = permissionPage === 0 && rawServerPageCount < permissionPageSize && totalPermissionsCount <= rawServerPageCount;
  const permissionResultCount = isShowingAllPermissions
    ? sortedFilteredPermissions.length
    : (hasClientReduction || isSinglePageResult
        ? permissionPage * permissionPageSize + sortedFilteredPermissions.length
        : (filter === "pending" && !hasClientPermissionFilter && pendingPermissionsCount !== null
            ? pendingPermissionsCount
            : Math.max(totalPermissionsCount, permissionPage * permissionPageSize + sortedFilteredPermissions.length)));
  const permissionPageCount = Math.max(1, Math.ceil(permissionResultCount / permissionPageSize));
  const activePermissionPage = Math.min(permissionPage, permissionPageCount - 1);
  const pagedPermissions = isShowingAllPermissions

    ? sortedFilteredPermissions.slice(activePermissionPage * permissionPageSize, (activePermissionPage + 1) * permissionPageSize)

    : sortedFilteredPermissions.slice(0, permissionPageSize);
  const permissionPageStart = permissionResultCount === 0 ? 0 : activePermissionPage * permissionPageSize + 1;
  const permissionPageEnd = isShowingAllPermissions
    ? Math.min((activePermissionPage + 1) * permissionPageSize, permissionResultCount)
    : Math.min(activePermissionPage * permissionPageSize + sortedFilteredPermissions.length, permissionResultCount);
  const fetchPermissionsRef = useRef(fetchPermissions);
  fetchPermissionsRef.current = fetchPermissions;

  useEffect(() => {
    setPermissionPage(0);
  }, [filter, statusFilter, searchQuery, hostelFilter, collegeFilter, semesterFilter, branchFilter, sectionFilter, floorFilter, roomFilter, appliedPermissionDateFrom, appliedPermissionDateTo]);

  useEffect(() => {
    if (!searchQuery.trim() || isShowingAllPermissions || isLoadingAllPermissions) return;

    const timer = window.setTimeout(() => {
      fetchPermissionsRef.current(filter, true, true);
    }, 250);
    return () => window.clearTimeout(timer);
  }, [searchQuery, filter, hostelFilter, isShowingAllPermissions, isLoadingAllPermissions]);

  // Dynamic lists for Floor and Room dropdown filters based on authorized hostels/students

  const availableFloors = useMemo(() => {
    const floorsSet = new Set<string>(["GND FLOOR", "1ST FLOOR", "2ND FLOOR", "3RD FLOOR", "4TH FLOOR"]);

    students.forEach((s) => {
      if (isWarden && authorizedHostels.length > 0) {
        const studentHostel = getHostelCategory(s.hostelName) || s.hostelName;
        const isAuthorized = authorizedHostels.some(h =>
          h === studentHostel || h.toLowerCase() === studentHostel.toLowerCase()
        );
        if (!isAuthorized) return;
      }

      if (s.floorNumber) {
        floorsSet.add(normalizeFloorName(s.floorNumber));
      }
    });
    const floorOrder = ["GND FLOOR", "1ST FLOOR", "2ND FLOOR", "3RD FLOOR", "4TH FLOOR"];
    const getFloorIndex = (name: string) => {
      const idx = floorOrder.indexOf(name.toUpperCase());
      return idx !== -1 ? idx : 999;
    };

    return Array.from(floorsSet).sort((a, b) => {
      const idxA = getFloorIndex(a);
      const idxB = getFloorIndex(b);

      if (idxA !== idxB) {
        return idxA - idxB;
      }

      return a.localeCompare(b, undefined, { numeric: true });
    });
  }, [students, isWarden, authorizedHostels]);

  const availableRooms = useMemo(() => {
    const roomsSet = new Set<string>();

    students.forEach((s) => {
      if (isWarden && authorizedHostels.length > 0) {
        const studentHostel = getHostelCategory(s.hostelName) || s.hostelName;
        const isAuthorized = authorizedHostels.some(h =>
          h === studentHostel || h.toLowerCase() === studentHostel.toLowerCase()
        );
        if (!isAuthorized) return;
      }

      if (floorFilter !== "all" && normalizeFloorName(s.floorNumber) !== floorFilter) {
        return;
      }

      if (s.roomNumber) {
        roomsSet.add(s.roomNumber.trim());
      }
    });
    return Array.from(roomsSet).sort((a, b) => a.localeCompare(b, undefined, { numeric: true, sensitivity: 'base' }));
  }, [students, floorFilter, isWarden, authorizedHostels]);

  // Base list filtered by Search, College, Semester, Branch, and Section

  const totalHostelStudents = useMemo(() => {
    return students.filter((student) => {
      if (isWarden && authorizedHostels.length > 0) {
        const studentHostel = getHostelCategory(student.hostelName) || student.hostelName;
        return authorizedHostels.some(h => h === studentHostel || h.toLowerCase() === studentHostel.toLowerCase());
      }

      return true;
    });
  }, [students, isWarden, authorizedHostels]);

  const dropdownFilteredStudents = useMemo(() => {
    return students.filter((student) => {
      // For wardens, always restrict to their authorized hostels at the base level

      if (isWarden && authorizedHostels.length > 0) {
        const studentHostel = getHostelCategory(student.hostelName) || student.hostelName;
        const isAuthorized = authorizedHostels.some(h =>
          h === studentHostel || h.toLowerCase() === studentHostel.toLowerCase()
        );
        if (!isAuthorized) return false;
      }

      // 🔍 UNIVERSAL SEARCH: Match against all student fields from registration form

      const matchesSearch = searchQuery === "" ||

        student.name.toLowerCase().includes(searchQuery.toLowerCase()) ||

        student.email.toLowerCase().includes(searchQuery.toLowerCase()) ||

        student.phoneNumber?.toLowerCase().includes(searchQuery.toLowerCase()) ||

        (student as any).registrationId?.toLowerCase().includes(searchQuery.toLowerCase()) ||

        student.semester?.toLowerCase().includes(searchQuery.toLowerCase()) ||

        student.branch?.toLowerCase().includes(searchQuery.toLowerCase()) ||

        student.section?.toLowerCase().includes(searchQuery.toLowerCase()) ||

        (student as any).fatherName?.toLowerCase().includes(searchQuery.toLowerCase()) ||

        (student as any).fatherNumber?.toLowerCase().includes(searchQuery.toLowerCase()) ||

        (student as any).motherName?.toLowerCase().includes(searchQuery.toLowerCase()) ||

        (student as any).motherNumber?.toLowerCase().includes(searchQuery.toLowerCase()) ||

        (student as any).homeState?.toLowerCase().includes(searchQuery.toLowerCase()) ||

        (student as any).homePinCode?.toLowerCase().includes(searchQuery.toLowerCase()) ||

        student.roomNumber?.toLowerCase().includes(searchQuery.toLowerCase()) ||

        (student as any).erpInformation?.toLowerCase().includes(searchQuery.toLowerCase()) ||

        (student as any).localGuardianAddress?.toLowerCase().includes(searchQuery.toLowerCase()) ||

        (student as any).localGuardianPhoneNumber?.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesCollege = collegeFilter === "all" || student.collegeName === collegeFilter;
      const matchesSemester = semesterFilter === "all" || student.semester?.toUpperCase() === semesterFilter.toUpperCase();
      const matchesBranch = branchFilter === "all" || student.branch === branchFilter;
      const matchesSection = sectionFilter === "all" || student.section?.toUpperCase() === sectionFilter.toUpperCase();
      const matchesFloor = floorFilter === "all" || normalizeFloorName(student.floorNumber) === floorFilter;
      const matchesRoom = roomFilter === "all" || student.roomNumber === roomFilter;
      return matchesSearch && matchesCollege && matchesSemester && matchesBranch && matchesSection && matchesFloor && matchesRoom;
    });
  }, [students, searchQuery, collegeFilter, semesterFilter, branchFilter, sectionFilter, floorFilter, roomFilter, isWarden, wardenHostelName]);

  const filteredStudents = useMemo(() => {
    const result = dropdownFilteredStudents.filter((student) => {
      let matchesHostel = hostelFilter === "all";

      if (!matchesHostel) {
        const studentHostel = getHostelCategory(student.hostelName) || student.hostelName;
        matchesHostel = studentHostel === hostelFilter || studentHostel.toLowerCase() === hostelFilter.toLowerCase();
      } else if (isWarden && authorizedHostels.length > 0) {
        const studentHostel = getHostelCategory(student.hostelName) || student.hostelName;
        matchesHostel = authorizedHostels.some(h => h === studentHostel || h.toLowerCase() === studentHostel.toLowerCase());
      }

      const matchesStatus = statusFilter === "all" || student.studentStatus === statusFilter;
      return matchesHostel && matchesStatus;
    });

    if (floorFilter !== "all") {
      return [...result].sort((a, b) => {
        const roomA = String(a.roomNumber || "").trim();
        const roomB = String(b.roomNumber || "").trim();
        if (!roomA && roomB) return 1;
        if (roomA && !roomB) return -1;
        const roomCmp = roomA.localeCompare(roomB, undefined, { numeric: true, sensitivity: "base" });
        if (roomCmp !== 0) return roomCmp;
        return String(a.name || "").localeCompare(String(b.name || ""), undefined, { sensitivity: "base" });
      });
    }

    return result;
  }, [dropdownFilteredStudents, hostelFilter, statusFilter, floorFilter, isWarden, authorizedHostels]);

  const {
    showExportPreview,
    setShowExportPreview,
    exportPreviewData,
    setExportPreviewData,
    exportType,
    setExportType,
    exportOption,
    setExportOption,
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
  } = useAdminAttendanceExports({
    students,
    filteredStudents,
    isWarden,
    authorizedHostels,
    getHostelCategory,
    permissions,
    attendanceLogs,
    filteredAttendanceLogs,
    absentees,
    wardenHostelName,
    tenantFormData,
    selectedDate,
    selectedEndDate,
    selectedAttendanceDate,
    attendanceHostelFilter,
    formatDateDDMMYYYY,
    formatDateTimeDDMMYYYY,
    formatHostelDisplay,
    title,
    filter,
    hostelFilter,
    showToast,
    draggedColumnIndex,
    setDraggedColumnIndex,
  });


  // Optimized counts for status buttons

  const statusCounts = useMemo(() => {
    const baseList = dropdownFilteredStudents.filter(student => {
      let matchesHostel = hostelFilter === "all";

      if (!matchesHostel) {
        const studentHostel = getHostelCategory(student.hostelName) || student.hostelName;
        matchesHostel = studentHostel === hostelFilter || studentHostel.toLowerCase() === hostelFilter.toLowerCase();
      } else if (isWarden && authorizedHostels.length > 0) {
        const studentHostel = getHostelCategory(student.hostelName) || student.hostelName;
        matchesHostel = authorizedHostels.some(h => h === studentHostel || h.toLowerCase() === studentHostel.toLowerCase());
      }

      return matchesHostel;
    });
    const outStudents = baseList.filter(s => s.studentStatus === 'out');

    // ⚡ BANDWIDTH OPTIMIZATION: Use dashboardStats if student list is not loaded

    if (students.length === 0 && dashboardStats.totalStudents > 0) {
      return {
        all: dashboardStats.totalStudents,
        in: dashboardStats.totalIn,
        out: dashboardStats.totalOut,
        leave: 0, // Simplified for now
        shortLeave: 0,
        pass: 0   // Simplified for now
      };
    }

    return {
      all: baseList.length,
      in: baseList.filter(s => s.studentStatus === 'in').length,
      out: outStudents.length,
      leave: outStudents.filter(s => classifyOutingBadge(s.outingType) === 'leave').length,
      shortLeave: outStudents.filter(s => classifyOutingBadge(s.outingType) === 'short_leave').length,
      pass: outStudents.filter(s => classifyOutingBadge(s.outingType) === 'outing').length
    };
  }, [students, dropdownFilteredStudents, hostelFilter, isWarden, authorizedHostels, dashboardStats]);

  // 2. Roommate Status Helper

  const getRoommateStatus = (student: StudentDetails) => {
    if (student.studentStatus === 'out') {
      const sIdStr = (student.id || student._id)?.toString();
      const perm = permissions.find((p: any) => {
        const isAllowed = p.status === 'allowed' || ((p.wardenStatus === 'allowed' || p.wardenStatus === 'approved' || p.deanStatus === 'allowed' || p.deanStatus === 'approved') && p.status !== 'completed' && p.status !== 'cancelled' && p.status !== 'rejected');
        if (!isAllowed) return false;
        const pSid = typeof p.studentId === 'object' ? (p.studentId?._id || p.studentId?.id) : p.studentId;
        if (pSid && sIdStr && pSid.toString() === sIdStr) return true;
        if (p.registrationId && student.registrationId && p.registrationId === student.registrationId) return true;
        if (p.name && student.name && p.name.trim().toLowerCase() === student.name.trim().toLowerCase()) return true;
        return false;
      });
      const rawOuting = student.outingType || perm?.requestType || perm?.type || (perm ? 'leave' : '');
      const outingCat = classifyOutingBadge(rawOuting);
      const isHomeLeaveType = outingCat === 'leave' || outingCat === 'short_leave';

      if (isHomeLeaveType) {
        const leaveTo = perm?.toDateTime || student.leaveTo || (student as any).expectedReturnDate || (student as any).expectedReturnIstDate;

        if (leaveTo) {
          const toDate = parseFlexibleDate(leaveTo);

          if (toDate && Date.now() > toDate.getTime()) {
            return 'overdue';
          }
        }

        return 'hleave';
      }

      // Gate-Pass students always remain 'gpass'

      return 'gpass';
    }

    return 'in';
  };

  // 3. Room Card Style Resolver

  const getRoomStatusClass = (roommates: StudentDetails[]) => {
    const statuses = roommates.map(getRoommateStatus);
    if (statuses.includes('overdue')) return { bg: 'bg-red-50/60 border-red-250 hover:bg-red-100/50', border: 'border-red-400', text: 'text-red-700', badge: 'bg-red-600 text-white', color: '#ef4444' };
    if (statuses.includes('hleave')) return { bg: 'bg-purple-50/60 border-purple-250 hover:bg-purple-100/50', border: 'border-purple-400', text: 'text-purple-700', badge: 'bg-purple-600 text-white', color: '#9333ea' };
    if (statuses.includes('gpass')) return { bg: 'bg-yellow-50/50 border-yellow-250 hover:bg-yellow-100/50', border: 'border-yellow-400', text: 'text-yellow-800', badge: 'bg-yellow-500 text-white', color: '#eab308' };
    return { bg: 'bg-emerald-50 border-emerald-250 hover:bg-emerald-100/50', border: 'border-emerald-400', text: 'text-emerald-700', badge: 'bg-emerald-600 text-white', color: '#10b981' };
  };

  // Present students today check for visual room dot indicators

  const presentStudentIdsToday = useMemo(() => {
    const ids = new Set<string>();

    attendanceLogs.forEach((log: any) => {
      if (log.status === "present") {
        const sId = typeof log.studentId === "string" ? log.studentId : log.studentId?._id || log.studentId?.id;
        if (sId) ids.add(sId.toString());
      }
    });
    return ids;
  }, [attendanceLogs]);

  // Attendance timing window check (for marking / active window checks)

  const isWithinAttendanceTime = useMemo(() => {
    const start = attendanceTimeSettings.startTime || "21:00";
    const end = attendanceTimeSettings.endTime || "22:00";
    const now = new Date();

    // Accurate current time in Indian Standard Time (IST) "HH:MM"

    const istTimeStr = now.toLocaleTimeString("en-GB", { timeZone: "Asia/Kolkata", hour12: false }).substring(0, 5);

    if (start <= end) {
      return istTimeStr >= start && istTimeStr <= end;
    } else {
      // Handles overnight windows (e.g., 21:00 to 02:00)

      return istTimeStr >= start || istTimeStr <= end;
    }
  }, [attendanceTimeSettings]);

  // Attendance status visibility until midnight (12:00 AM) regardless of configured window duration

  const showAttendanceStatusUntilMidnight = useMemo(() => {
    const start = attendanceTimeSettings.startTime || "21:00";
    const end = attendanceTimeSettings.endTime || "22:00";
    const now = new Date();

    // Accurate current time in Indian Standard Time (IST) "HH:MM"

    const istTimeStr = now.toLocaleTimeString("en-GB", { timeZone: "Asia/Kolkata", hour12: false }).substring(0, 5);

    if (start <= end) {
      // Visible from start time until midnight (23:59:59 IST)

      return istTimeStr >= start && istTimeStr <= "23:59";
    } else {
      // Handles overnight windows (e.g., 21:00 to 02:00)

      return (istTimeStr >= start && istTimeStr <= "23:59") || (istTimeStr >= "00:00" && istTimeStr <= end);
    }
  }, [attendanceTimeSettings.startTime, attendanceTimeSettings.endTime]);

  // Matches visual attendance indicators until midnight

  const showFlashingBlueDot = showAttendanceStatusUntilMidnight;

  // 4. Room Data Grouping

  const visualRoomsData = useMemo(() => {
    if (!activeVisualHostel) return [];
    const targetName = (getHostelCategory(activeVisualHostel) || activeVisualHostel).trim().toLowerCase();
    const hostelStudents = students.filter(s => {
      const rawHostel = s.hostelName || "";
      const sHostel = (getHostelCategory(rawHostel) || rawHostel).trim().toLowerCase();
      return sHostel === targetName || rawHostel.trim().toLowerCase() === targetName;
    });
    const roomGroups: Record<string, StudentDetails[]> = {};

    hostelStudents.forEach(student => {
      const room = (student.roomNumber || "Unassigned").trim();

      if (!roomGroups[room]) {
        roomGroups[room] = [];
      }

      roomGroups[room].push(student);
    });
    const floorGroups: Record<string, { roomNumber: string; roommates: StudentDetails[] }[]> = {};

    Object.entries(roomGroups).forEach(([roomNumber, roommates]) => {
      const firstRoommate = roommates[0];
      const floor = normalizeFloorName(firstRoommate.floorNumber, roomNumber);

      if (!floorGroups[floor]) {
        floorGroups[floor] = [];
      }

      floorGroups[floor].push({ roomNumber, roommates });
    });

    Object.keys(floorGroups).forEach(floor => {
      floorGroups[floor].sort((a, b) => a.roomNumber.localeCompare(b.roomNumber, undefined, { numeric: true }));
    });
    const floorOrder = ["GND FLOOR", "1ST FLOOR", "2ND FLOOR", "3RD FLOOR", "4TH FLOOR"];
    const getFloorIndex = (name: string) => {
      const idx = floorOrder.indexOf(name.toUpperCase());
      return idx !== -1 ? idx : 999;
    };

    return Object.entries(floorGroups)

      .map(([floorName, rooms]) => ({ floorName, rooms }))
      .sort((a, b) => {
        const idxA = getFloorIndex(a.floorName);
        const idxB = getFloorIndex(b.floorName);

        if (idxA !== idxB) {
          return idxA - idxB;
        }

        return a.floorName.localeCompare(b.floorName, undefined, { numeric: true });
      });
  }, [students, activeVisualHostel]);

  // 5. Disciplinary & Alerts Console Data

  const disciplinaryAlerts = useMemo(() => {
    const alertsList: {
      type: "face" | "gps" | "device" | "curfew";
      title: string;
      description: string;
      studentName: string;
      hostelName: string;
      roomNumber: string;
      studentId: string;
      date: string;
      details: string;
      isProfileLocked?: boolean;
    }[] = [];

    attendanceLogs.forEach(log => {
      const sId = typeof log.studentId === 'object' ? log.studentId?._id : log.studentId;
      const sName = log.name || (typeof log.studentId === 'object' ? log.studentId?.name : null) || "Unknown";
      const hName = log.hostelName || (typeof log.studentId === 'object' ? log.studentId?.hostelName : null) || "Unknown";
      const rNum = log.roomNumber || (typeof log.studentId === 'object' ? log.studentId?.roomNumber : null) || "Unknown";
      const isManualOverride = log.faceMatchStatus === 'manual-override';
      const isAuthorityMarked = Boolean(
        log.markedBy || 

        log.deviceId === 'marked-by-warden' || 
        log.deviceId === 'marked-by-dean' || 
        log.deviceId === 'marked-by-admin' || 
        log.deviceId === 'admin-override'
      );

      const faceScore = typeof log.faceMatchPercentage === 'number' && log.faceMatchPercentage !== null 

        ? log.faceMatchPercentage 

        : (typeof log.faceScore === 'number' && log.faceScore !== null ? Math.round(log.faceScore * 100) : null);

      // 1. Face Failures / Biometric matching issues (Strictly < 75% per Rule 4)

      const hasFaceIssue = (
        log.faceMatchStatus === "flagged" || 
        log.needsReview === true || 
        (faceScore !== null && faceScore < 75)
      );

      if (hasFaceIssue && !isManualOverride) {
        alertsList.push({
          type: "face",
          title: log.faceMatchStatus === 'flagged' ? "Flagged Biometric Match" : "Failed Face Matching",
          description: faceScore !== null 

            ? `Selfie matched at only ${faceScore}%. Needs manual visual audit or face recapture.`

            : `Biometric presentation attack detection or face match failed.`,
          studentName: sName,
          hostelName: hName,
          roomNumber: rNum,
          studentId: sId || "",
          date: log.istDate || "Today",
          details: log.flaggedPhotoUrl || ""
        });
      }

      // 2. GPS Inaccuracies / Geofence violations / Location issues

      if (!isAuthorityMarked && !isManualOverride && log.location && typeof log.location === 'object') {
        const loc: any = log.location;
        const rawHostel = log.hostelName || (typeof log.studentId === 'object' ? log.studentId?.hostelName : null) || "";
        const hostel = hostelLocations.find(l => l.name.toLowerCase() === (getHostelCategory(rawHostel) || rawHostel).toLowerCase());
        let dist = 0;
        const hasCoords = typeof loc.lat === 'number' && typeof loc.lng === 'number' && loc.lat !== 0 && loc.lng !== 0;

        if (hostel && hasCoords) {
          dist = calculateDistance(loc.lat, loc.lng, hostel.lat, hostel.lng);
        }

        const isGpsMethod = log.verificationMethod === 'gps' || log.verifiedBy === 'gps';
        const isMissingGps = isGpsMethod && !hasCoords;
        const isGeofenceViolation = hasCoords && hostel && dist > Math.max(100, (hostel.radius || 80) + 30);
        const isHighInaccuracy = typeof loc.accuracy === 'number' && loc.accuracy > 80;

        if (isMissingGps || isGeofenceViolation || isHighInaccuracy) {
          let gpsTitle = "GPS Inaccuracy";
          let gpsDesc = "";

          if (isMissingGps) {
            gpsTitle = "GPS Fix Failed";
            gpsDesc = "Check-in recorded without GPS coordinates (location service disabled or satellite fix failed).";
          } else if (isGeofenceViolation) {
            gpsTitle = "Geofence Boundary Violation";
            gpsDesc = `Check-in recorded ${Math.round(dist)}m away from ${hostel?.name || 'hostel'} (outside allowed geofence perimeter).`;
          } else {
            gpsTitle = "Poor GPS Location Accuracy";
            gpsDesc = `Check-in recorded with high GPS inaccuracy of ${Math.round(loc.accuracy)} meters. Possibility of location spoofing or weak signal.`;
          }

          alertsList.push({
            type: "gps",
            title: gpsTitle,
            description: gpsDesc,
            studentName: sName,
            hostelName: hName,
            roomNumber: rNum,
            studentId: sId || "",
            date: log.istDate || "Today",
            details: isGeofenceViolation ? `${Math.round(dist)}m away` : `Accuracy: ${Math.round(loc.accuracy || 0)}m`
          });
        }
      }
    });

    students.forEach(student => {
      if (student.deviceResetCount && student.deviceResetCount >= 2) {
        alertsList.push({
          type: "device",
          title: "Excessive Device ID Resets",
          description: `Account reset its device mapping ${student.deviceResetCount} times. Potential credential swapping.`,
          studentName: student.name,
          hostelName: student.hostelName,
          roomNumber: student.roomNumber,
          studentId: student.id,
          date: "Ongoing",
          details: `Reset Count: ${student.deviceResetCount}`,
          isProfileLocked: student.isProfileLocked
        });
      }

      if (student.dynamicFields?.requiresFaceRecapture) {
        alertsList.push({
          type: "face",
          title: "Face Recapture Required",
          description: "Student face descriptor was invalidated or flagged by warden/admin. Recapture required.",
          studentName: student.name,
          hostelName: student.hostelName,
          roomNumber: student.roomNumber,
          studentId: student.id,
          date: "Pending",
          details: "",
          isProfileLocked: student.isProfileLocked
        });
      }

      const activeGatePass = student.activeGatePass;

      if (student.studentStatus === 'out' && activeGatePass?.status === 'out') {
        const now = new Date();
        const nowTimeStr = now.toLocaleTimeString("en-GB", { timeZone: "Asia/Kolkata", hour12: false }).substring(0, 5);
        const isPastCurfew = nowTimeStr > (attendanceTimeSettings.endTime || "22:30");
        const checkedOutAt = parseFlexibleDate(activeGatePass.checkOutTime || activeGatePass.fromDateTime || activeGatePass.checkOutIstDate);
        const istDateKey = (date: Date) => {
          const parts = new Intl.DateTimeFormat("en-GB", {
            timeZone: "Asia/Kolkata",
            year: "numeric",
            month: "2-digit",
            day: "2-digit",
          }).formatToParts(date);
          const part = (type: string) => parts.find(item => item.type === type)?.value || "";
          return `${part("year")}-${part("month")}-${part("day")}`;
        };
        const wasCheckedOutToday = !!checkedOutAt && istDateKey(checkedOutAt) === istDateKey(now);

        if (isPastCurfew && wasCheckedOutToday && !activeGatePass.hasApprovedPermission) {
          const checkoutLabel = checkedOutAt ? formatDateTimeDDMMYYYY(checkedOutAt) : "time unavailable";

          alertsList.push({
            type: "curfew",
            title: "Overnight Curfew Violation",
            description: `Today's gate checkout at ${checkoutLabel} is still open past curfew (${attendanceTimeSettings.endTime || "22:30"}) with no approved permission covering this time.`,
            studentName: student.name,
            hostelName: student.hostelName,
            roomNumber: student.roomNumber,
            studentId: student.id,
            date: "Today",
            details: `Checked out ${checkoutLabel}`,
            isProfileLocked: student.isProfileLocked
          });
        }
      }
    });
    return alertsList;
  }, [attendanceLogs, students, attendanceTimeSettings.endTime]);

  const handleLockStudentProfile = async (studentId: string, lock: boolean) => {
    if (!await showConfirm(`Are you sure you want to ${lock ? "lock" : "unlock"} this student's profile?`)) return;

    try {
      const userTypeHeader = (typeof window !== "undefined" ? localStorage.getItem("userType") : null) || "admin";
      const res = await fetch(`/api/students/${studentId}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          "x-user-type": userTypeHeader,
        },
        body: JSON.stringify({ isProfileLocked: lock })
      });
      const data = await res.json().catch(() => null);

      if (data?.success) {
        showToast(`Profile ${lock ? "locked" : "unlocked"} successfully!`, "success");
        setStudents(prev => prev.map(s => s.id === studentId ? { ...s, isProfileLocked: lock } : s));
      } else {
        showToast("Error updating profile lock: " + (data?.error || "Request failed"), "error");
      }
    } catch (e: any) {
      showToast("Error locking profile: " + e.message, "error");
    }
  };


  // ⚡ Manual Mobile Pull-to-Refresh for Warden, Dean & Campus Super Admin

  const handleManualPullRefresh = useCallback(async () => {
    try {
      const promises: Promise<any>[] = [
        fetchStudents(true),

        fetchPermissions(filter, true, true),

        fetchAttendanceSummary(),

        fetchAdminNotifications(),

        fetchHostels(),

        fetchBankSettings(),

        fetchSystemSettings(),

        fetchAttendanceTimeSettings()
      ];

      if (currentTab === "attendance" || currentTab === "rooms") {
        promises.push(fetchAttendanceLogs());
      }

      if (title === "Super Admin Dashboard") {
        promises.push(fetchHostelLocations());
      }

      await Promise.allSettled(promises);
      setLastUpdated(new Date());
      showToast("Dashboard updated from server ✔️", "info", { duration: 2000 });
    } catch (err) {
      console.error("Admin dashboard pull refresh error:", err);
    }
  }, [filter, currentTab, title]);

  const { touchHandlers: adminTouchHandlers, PullIndicator: AdminPullIndicator } = usePullToRefresh({
    onRefresh: handleManualPullRefresh,
  });

  return (
    <div className="min-h-screen bg-white relative flex flex-col justify-between overflow-x-clip" {...adminTouchHandlers}>

      <AdminPullIndicator />

      <div className="flex-1 w-full lg:flex lg:items-start">
        <AdminDesktopSidebar
          title={title}
          dashboardTitle={dashboardTitle}
          lastUpdated={lastUpdated}
          studentsLoading={studentsLoading}
          students={students}
          filteredStudents={filteredStudents}
          dashboardStats={dashboardStats}
          currentTab={currentTab}
          setCurrentTab={setCurrentTab}
          showAllStudents={showAllStudents}
          setShowAllStudents={setShowAllStudents}
          fetchStudents={fetchStudents}
          isWarden={isWarden}
          canAddStudent={canAddStudent}
          impersonateConfig={impersonateConfig}
          bankFormData={bankFormData}
          showViewAsDropdown={showViewAsDropdown}
          setShowViewAsDropdown={setShowViewAsDropdown}
          setShowGatepassOverlay={setShowGatepassOverlay}
          fetchAttendanceLogs={fetchAttendanceLogs}
          handleToggleNotification={handleToggleNotification}
          isTogglingNotification={isTogglingNotification}
          isNotificationEnabled={isNotificationEnabled}
          showSetupWizard={showSetupWizard}
          setShowSetupWizard={setShowSetupWizard}
          guideDismissed={guideDismissed}
          setGuideDismissed={setGuideDismissed}
          handleLogout={handleLogout}
        />

      <main className="flex-1 min-w-0 w-full max-w-4xl lg:max-w-[1600px] 2xl:max-w-[1800px] mx-auto">

        <AdminSubscriptionAndGuide
          subscriptionStatus={subscriptionStatus}
          setShowRenewalModal={setShowRenewalModal}
          title={title}
          showSetupWizard={showSetupWizard}
          setShowSetupWizard={setShowSetupWizard}
          activeGuideTab={activeGuideTab}
          setActiveGuideTab={setActiveGuideTab}
          guideDismissed={guideDismissed}
          setGuideDismissed={setGuideDismissed}
          setShowDBExportModal={setShowDBExportModal}
          setShowHostelSettingsModal={setShowHostelSettingsModal}
          setShowGatepassManagementModal={setShowGatepassManagementModal}
          setShowAttendanceTimeModal={setShowAttendanceTimeModal}
          setShowIdentifierModal={setShowIdentifierModal}
          setShowSystemSettingsModal={setShowSystemSettingsModal}
          students={students}
          fetchStudents={fetchStudents}
          setShowAllStudents={setShowAllStudents}
        />

        <div className="px-4 pt-4 pb-2 md:px-6 md:pt-6 md:pb-3 lg:px-5 space-y-4 md:space-y-6">
          {!showAllStudents ? (
            <>
              <AdminMainHeader
                title={title}
                dashboardTitle={dashboardTitle}
                userType={userType}
                tenantFormData={tenantFormData}
                lastUpdated={lastUpdated}
                studentsLoading={studentsLoading}
                setShowAllStudents={setShowAllStudents}
                students={students}
                fetchStudents={fetchStudents}
                handleLogout={handleLogout}
                showSetupWizard={showSetupWizard}
                setShowSetupWizard={setShowSetupWizard}
                guideDismissed={guideDismissed}
                setGuideDismissed={setGuideDismissed}
                handleToggleNotification={handleToggleNotification}
                isTogglingNotification={isTogglingNotification}
                isNotificationEnabled={isNotificationEnabled}
                filteredStudents={filteredStudents}
                dashboardStats={dashboardStats}
                setShowSystemSettingsModal={setShowSystemSettingsModal}
                setShowIdentifierModal={setShowIdentifierModal}
                handleFixCampusSettings={handleFixCampusSettings}
                isUpdatingSettings={isUpdatingSettings}
                setShowAttendanceTimeModal={setShowAttendanceTimeModal}
                setShowHostelSettingsModal={setShowHostelSettingsModal}
                setShowGatepassManagementModal={setShowGatepassManagementModal}
                setShowDBExportModal={setShowDBExportModal}
                isSyncingData={isSyncingData}
                setIsSyncingData={setIsSyncingData}
                fetchPermissions={fetchPermissions}
                fetchHostels={fetchHostels}
                fetchAttendanceSummary={fetchAttendanceSummary}
                fetchAttendanceLogs={fetchAttendanceLogs}
                fetchAdminNotifications={fetchAdminNotifications}
                fetchAdminPayments={fetchAdminPayments}
                fetchBankSettings={fetchBankSettings}
                currentTab={currentTab}
                showToast={showToast}
                setLastUpdated={setLastUpdated}
              />
              {title === "Super Admin Dashboard" && (
                <SuperAdminCampusLocationsPanel
                  hostelLocations={hostelLocations}
                  isLocationChecking={isLocationChecking}
                  lockProgress={lockProgress}
                  lastCheckAccuracy={lastCheckAccuracy}
                  getAccurateLocation={getAccurateLocation}
                  handleEditLocation={handleEditLocation}
                  handleDeleteLocation={handleDeleteLocation}
                  expandedLocations={expandedLocations}
                  setExpandedLocations={setExpandedLocations}
                  gpsAccuracy={gpsAccuracy}
                  locationVerificationResults={locationVerificationResults}
                  expandedVerificationResults={expandedVerificationResults}
                  setExpandedVerificationResults={setExpandedVerificationResults}
                  wifiWhitelist={wifiWhitelist}
                  showToast={showToast}
                />
              )}

              <AdminNavTabsBar
                currentTab={currentTab}
                setCurrentTab={setCurrentTab}
                title={title}
                isWarden={isWarden}
                canAddStudent={canAddStudent}
                impersonateConfig={impersonateConfig}
                bankFormData={bankFormData}
                showViewAsDropdown={showViewAsDropdown}
                setShowViewAsDropdown={setShowViewAsDropdown}
                setShowGatepassOverlay={setShowGatepassOverlay}
                fetchAttendanceLogs={fetchAttendanceLogs}
              />

              <div className="min-w-0">
              <AdminPermissionsTab
                currentTab={currentTab}
                filter={filter}
                setFilter={setFilter}
                hostelFilter={hostelFilter}
                setHostelFilter={setHostelFilter}
                permissionDateFrom={permissionDateFrom}
                setPermissionDateFrom={setPermissionDateFrom}
                permissionDateTo={permissionDateTo}
                setPermissionDateTo={setPermissionDateTo}
                appliedPermissionDateFrom={appliedPermissionDateFrom}
                setAppliedPermissionDateFrom={setAppliedPermissionDateFrom}
                appliedPermissionDateTo={appliedPermissionDateTo}
                setAppliedPermissionDateTo={setAppliedPermissionDateTo}
                searchQuery={searchQuery}
                setSearchQuery={setSearchQuery}
                permissionPage={permissionPage}
                setPermissionPage={setPermissionPage}
                selectedPermissionIds={selectedPermissionIds}
                setSelectedPermissionIds={setSelectedPermissionIds}
                permissions={permissions}
                students={students}
                hostels={hostels}
                isWarden={isWarden}
                isPermissionsLoading={isPermissionsLoading}
                isLoadingAllPermissions={isLoadingAllPermissions}
                isShowingAllPermissions={isShowingAllPermissions}
                allowBulkPermissionManagement={allowBulkPermissionManagement}
                isDeletingPermissions={isDeletingPermissions}
                isHidingPermissions={isHidingPermissions}
                loading={loading}
                filteredPermissions={filteredPermissions}
                pagedPermissions={pagedPermissions}
                permissionPageCount={permissionPageCount}
                permissionPageStart={permissionPageStart}
                permissionPageEnd={permissionPageEnd}
                permissionResultCount={permissionResultCount}
                permissionPageSize={permissionPageSize}
                pendingPermissionsCount={pendingPermissionsCount}
                fetchPermissions={fetchPermissions}
                fetchStudents={fetchStudents}
                handleBulkDeletePermissions={handleBulkDeletePermissions}
                handleBulkHidePermissions={handleBulkHidePermissions}
                handleStatusChange={handleStatusChange}
                handleManualToggle={handleManualToggle}
                handleProfileClick={handleProfileClick}
                openEditLeaveModal={openEditLeaveModal}
                setActiveConsentVideoUrl={setActiveConsentVideoUrl}
                formatToDDMMYYYY={formatToDDMMYYYY}
                formatDateDDMMYYYY={formatDateDDMMYYYY}
                getInitials={getInitials}
                prefetchVideo={prefetchVideo}
                prefetchedVideoUrls={prefetchedVideoUrls}
                userType={userType}
              />

              {(visitedTabs.has("attendance") || currentTab === "attendance") && (
              <div className={currentTab === "attendance" ? "" : "hidden"}>
              <AdminAttendanceTab
                currentTab={currentTab}
                attendanceViewMode={attendanceViewMode}
                setAttendanceViewMode={setAttendanceViewMode}
                attendanceSummary={attendanceSummary}
                dashboardStats={dashboardStats}
                hostelStats={hostelStats}
                authorizedHostels={authorizedHostels}
                hostels={hostels}
                isWarden={isWarden}
                attendanceHostelFilter={attendanceHostelFilter}
                setAttendanceHostelFilter={setAttendanceHostelFilter}
                selectedDate={selectedDate}
                setSelectedDate={setSelectedDate}
                selectedEndDate={selectedEndDate}
                setSelectedEndDate={setSelectedEndDate}
                attendanceTimeSettings={attendanceTimeSettings}
                attendanceLogsLoading={attendanceLogsLoading}
                filteredAttendanceLogs={filteredAttendanceLogs}
                exportAttendanceToExcel={exportAttendanceToExcel}
                handleNotifyAnomalies={handleNotifyAnomalies}
                isNotifyingAnomalies={isNotifyingAnomalies}
                anomalyAlerts={anomalyAlerts}
                showAllPresent={showAllPresent}
                setShowAllPresent={setShowAllPresent}
                showAllEntryLogs={showAllEntryLogs}
                setShowAllEntryLogs={setShowAllEntryLogs}
                showAllAbsentees={showAllAbsentees}
                setShowAllAbsentees={setShowAllAbsentees}
                handleNotifyAbsentees={handleNotifyAbsentees}
                isNotifyingAbsentees={isNotifyingAbsentees}
                displayedAbsentees={displayedAbsentees}
                studentsPresentRef={studentsPresentRef}
                entryLogsRef={entryLogsRef}
                absenteesRef={absenteesRef}
                selectionButtonsRef={selectionButtonsRef}
                hostelLocations={hostelLocations}
                calculateDistance={calculateDistance}
                setReviewingLog={setReviewingLog}
                formatDateDDMMYYYY={formatDateDDMMYYYY}
                formatWardenDisplayName={formatWardenDisplayName}
                getHostelCategory={getHostelCategory}
                getInitials={getInitials}
                normalizeFloorName={normalizeFloorName}
                handleManualToggle={handleManualToggle}
                handleUnmarkAttendance={handleUnmarkAttendance}
                handleCleanup={handleCleanup}
                students={students}
                loading={loading}
                presentStudentIds={presentStudentIds}
                presentStudentsForSelectedHostel={presentStudentsForSelectedHostel}
                filteredPresentCount={filteredPresentCount}
                isAttendanceWindowActive={isAttendanceWindowActive}
                attendanceHistoryStudentId={attendanceHistoryStudentId}
                setAttendanceHistoryStudentId={setAttendanceHistoryStudentId}
                attendanceHistoryStartDate={attendanceHistoryStartDate}
                setAttendanceHistoryStartDate={setAttendanceHistoryStartDate}
                attendanceHistoryEndDate={attendanceHistoryEndDate}
                setAttendanceHistoryEndDate={setAttendanceHistoryEndDate}
                attendanceHistorySearchQuery={attendanceHistorySearchQuery}
                setAttendanceHistorySearchQuery={setAttendanceHistorySearchQuery}
                attendanceHistoryLogs={attendanceHistoryLogs}
                setAttendanceHistoryLogs={setAttendanceHistoryLogs}
                attendanceHistoryLoading={attendanceHistoryLoading}
                fetchStudentHistory={fetchStudentHistory}
                selectedAttendanceHostel={selectedAttendanceHostel}
                setSelectedAttendanceHostel={setSelectedAttendanceHostel}
                filter={filter}
                userType={userType}
                onCameraAttendanceRecorded={handleCameraAttendanceRecorded}
              />
              </div>
              )}

              {(visitedTabs.has("settings") || currentTab === "settings") && (
              <div className={currentTab === "settings" ? "block space-y-6" : "hidden"}>

                  {/* Settings Sub-Navigation */}

                  <div className="flex border-b border-gray-200 overflow-x-auto [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
                    {title === "Super Admin Dashboard" && (
                      <button
                        onClick={() => setSettingsTab("fieldEnforcement")}
                        className={`px-2.5 sm:px-3 md:px-4 py-2 md:py-3 text-[11px] sm:text-xs md:text-sm font-bold border-b-2 transition-colors whitespace-nowrap cursor-pointer ${
                          settingsTab === "fieldEnforcement" 

                            ? "border-blue-600 text-blue-600" 

                            : "border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300"
                        }`}

                      >

                        Field Enforcement

                      </button>
                    )}

                    <button
                      onClick={() => setSettingsTab("profile")}
                      className={`px-2.5 sm:px-3 md:px-4 py-2 md:py-3 text-[11px] sm:text-xs md:text-sm font-bold border-b-2 transition-colors whitespace-nowrap cursor-pointer ${
                        settingsTab === "profile" 

                          ? "border-blue-600 text-blue-600" 

                          : "border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300"
                        }`}

                    >

                      👤 Profile

                    </button>

                    <button
                      onClick={() => setSettingsTab("subscription")}
                      className={`px-2.5 sm:px-3 md:px-4 py-2 md:py-3 text-[11px] sm:text-xs md:text-sm font-bold border-b-2 transition-colors whitespace-nowrap cursor-pointer ${
                        settingsTab === "subscription" 

                          ? "border-blue-600 text-blue-600" 

                          : "border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300"
                      }`}

                    >

                      💳 Subscription & Billing

                    </button>

                  </div>

                  {/* Settings Content */}

                  <div className="pt-2">
                    {title === "Super Admin Dashboard" && (visitedSettingsTabs.has("fieldEnforcement") || settingsTab === "fieldEnforcement") && (
                      <div className={settingsTab === "fieldEnforcement" ? "" : "hidden"}>
                        <FieldEnforcementComponent hostels={hostels.map(h => h.name)} students={students} />
                      </div>
                    )}

                    {(visitedSettingsTabs.has("profile") || visitedSettingsTabs.has("subscription") || settingsTab !== "fieldEnforcement") && (
                      <div className={settingsTab !== "fieldEnforcement" ? "" : "hidden"}>
                        <TenantSettingsView 
                          mode={settingsTab === "subscription" ? "subscription" : "profile"} 
                          onRenew={() => setShowRenewalModal(true)} 
                          generateInvoicePDF={generateInvoicePDF} 
                        />
                      </div>
                    )}

                  </div>

              </div>
              )}

              {(visitedTabs.has("wifi_sync") || currentTab === "wifi_sync") && (
              <div className={currentTab === "wifi_sync" ? "" : "hidden"}>
              <AdminWifiSyncTab
                currentTab={currentTab}
                wifiWhitelist={wifiWhitelist}
                setWifiWhitelist={setWifiWhitelist}
                hostels={hostels}
                isWarden={isWarden}
                wardenHostelName={wardenHostelName}
                filter={filter}
                fetchSystemSettings={fetchSystemSettings}
                handleUpdateSettings={handleUpdateSettings}
                students={students}
              />
              </div>
              )}

              {(visitedTabs.has("messaging") || currentTab === "messaging") && (
              <div className={currentTab === "messaging" ? "" : "hidden"}>
              <AdminMessagingTab
                currentTab={currentTab}
                isWarden={isWarden}
                wardenHostelName={wardenHostelName}
                authorizedHostels={authorizedHostels}
                hostels={hostels}
                students={students}
                adminNotifications={adminNotifications}
                newMessage={newMessage}
                setNewMessage={setNewMessage}
                sendingMessage={sendingMessage}
                editingNotificationId={editingNotificationId}
                setEditingNotificationId={setEditingNotificationId}
                handleCleanup={handleCleanup}
                handleImageUpload={handleImageUpload}
                handleSendMessage={handleSendMessage}
                handleDeleteNotification={handleDeleteNotification}
                formatDateDDMMYYYY={formatDateDDMMYYYY}
              />
              </div>
              )}

              {(visitedTabs.has("payments") || currentTab === "payments") && (
              <div className={currentTab === "payments" ? "" : "hidden"}>
              <AdminPaymentsTab
                currentTab={currentTab}
                hostels={hostels}
                students={students}
                payments={payments}
                paymentsLoading={paymentsLoading}
                paymentSearch={paymentSearch}
                setPaymentSearch={setPaymentSearch}
                paymentHostelFilter={paymentHostelFilter}
                setPaymentHostelFilter={setPaymentHostelFilter}
                paymentStatusFilter={paymentStatusFilter}
                setPaymentStatusFilter={setPaymentStatusFilter}
                paymentStartDate={paymentStartDate}
                setPaymentStartDate={setPaymentStartDate}
                paymentEndDate={paymentEndDate}
                setPaymentEndDate={setPaymentEndDate}
                isReconciling={isReconciling}
                setShowBankSettingsModal={setShowBankSettingsModal}
                setSelectedStudent={setSelectedStudent}
                handleCSVUpload={handleCSVUpload}
                exportPaymentsToExcel={exportPaymentsToExcel}
                handleManualPaymentAction={handleManualPaymentAction}
                formatDateDDMMYYYY={formatDateDDMMYYYY}
              />
              </div>
              )}

              {(visitedTabs.has("rooms") || currentTab === "rooms") && (
              <div className={currentTab === "rooms" ? "" : "hidden"}>
              <AdminRoomsTab
                currentTab={currentTab}
                isWarden={isWarden}
                authorizedHostels={authorizedHostels}
                hostels={hostels}
                students={students}
                studentsLoading={studentsLoading}
                permissions={permissions}
                presentStudentIds={presentStudentIds}
                presentStudentIdsToday={presentStudentIdsToday}
                activeVisualHostel={activeVisualHostel}
                setActiveVisualHostel={setActiveVisualHostel}
                selectedRoom={selectedRoom}
                setSelectedRoom={setSelectedRoom}
                selectedRoomStudents={selectedRoomStudents}
                setSelectedRoomStudents={setSelectedRoomStudents}
                attendanceTimeSettings={attendanceTimeSettings}
                visualRoomsData={visualRoomsData}
                handleProfileClick={handleProfileClick}
                handleUnmarkHomeLeave={handleUnmarkHomeLeave}
                openEditLeaveModalForStudent={openEditLeaveModalForStudent}
                openHomeLeaveModal={openHomeLeaveModal}
                getRoomStatusClass={getRoomStatusClass}
                getRoommateStatus={getRoommateStatus}
                formatToDDMMYYYY={formatToDDMMYYYY}
                showAttendanceStatusUntilMidnight={showAttendanceStatusUntilMidnight}
                showFlashingBlueDot={showFlashingBlueDot}
              />
              </div>
              )}

              {(visitedTabs.has("alerts") || currentTab === "alerts") && (
              <div className={currentTab === "alerts" ? "" : "hidden"}>
              <DeanDisciplinaryAlertsConsole
                currentTab={currentTab}
                alertsConsoleFilter={alertsConsoleFilter}
                setAlertsConsoleFilter={setAlertsConsoleFilter}
                disciplinaryAlerts={disciplinaryAlerts}
                handleLockStudentProfile={handleLockStudentProfile}
              />
              </div>
              )}

              {currentTab === "add_student" && (
              <AdminAddStudentTab
                currentTab={currentTab}
                setCurrentTab={setCurrentTab}
                isWarden={isWarden}
                authorizedHostels={authorizedHostels}
                hostels={hostels}
                formBuilderFields={formBuilderFields}
                addStudentForm={addStudentForm}
                setAddStudentForm={setAddStudentForm}
                duplicateWarnings={duplicateWarnings}
                setDuplicateWarnings={setDuplicateWarnings}
                checkFieldUniqueness={checkFieldUniqueness}
                isSavingStudent={isSavingStudent}
                handleSaveManualStudent={handleSaveManualStudent}
                isWardenCameraOpen={isWardenCameraOpen}
                wardenVideoRef={wardenVideoRef}
                startWardenCamera={startWardenCamera}
                stopWardenCamera={stopWardenCamera}
                captureWardenPhoto={captureWardenPhoto}
                validateAndProcessBiometricPhoto={validateAndProcessBiometricPhoto}
              />
              )}
              </div>

            </>
          ) : (
            <AdminAllStudentsView
              setShowAllStudents={setShowAllStudents}
              setSearchQuery={setSearchQuery}
              searchQuery={searchQuery}
              hostels={hostels}
              hostelFilter={hostelFilter}
              setHostelFilter={setHostelFilter}
              floorFilter={floorFilter}
              setFloorFilter={setFloorFilter}
              roomFilter={roomFilter}
              setRoomFilter={setRoomFilter}
              statusFilter={statusFilter}
              setStatusFilter={setStatusFilter}
              collegeFilter={collegeFilter}
              setCollegeFilter={setCollegeFilter}
              branchFilter={branchFilter}
              setBranchFilter={setBranchFilter}
              semesterFilter={semesterFilter}
              setSemesterFilter={setSemesterFilter}
              sectionFilter={sectionFilter}
              setSectionFilter={setSectionFilter}
              isListExpanded={isListExpanded}
              setIsListExpanded={setIsListExpanded}
              selectedStudentIds={selectedStudentIds}
              setSelectedStudentIds={setSelectedStudentIds}
              students={students}
              studentsLoading={studentsLoading}
              isWarden={isWarden}
              authorizedHostels={authorizedHostels}
              permissions={permissions}
              presentStudentIds={presentStudentIds}
              allowBulkStudentUpdates={allowBulkStudentUpdates}
              enableManualAttendance={enableManualAttendance}
              isBulkMarking={isBulkMarking}
              filter={filter}
              filteredStudents={filteredStudents}
              dropdownFilteredStudents={dropdownFilteredStudents}
              statusCounts={statusCounts}
              availableFloors={availableFloors}
              availableRooms={availableRooms}
              totalHostelStudents={totalHostelStudents}
              exportToExcel={exportToExcel}
              handleProfileClick={handleProfileClick}
              handleBulkManualToggle={handleBulkManualToggle}
              handleMarkBulkAttendance={handleMarkBulkAttendance}
              handleUnmarkBulkAttendance={handleUnmarkBulkAttendance}
              setBulkStudentsEditList={setBulkStudentsEditList}
              setShowBulkUpdateModal={setShowBulkUpdateModal}
              formatHostelDisplay={formatHostelDisplay}
              getHostelCategory={getHostelCategory}
              getInitials={getInitials}
              normalizeFloorName={normalizeFloorName}
              handleLogout={handleLogout}
            />
          )}

        </div>

      </main>
      </div>

      <AdminOverlays
        selectedStudent={selectedStudent}
        setSelectedStudent={setSelectedStudent}
        allowDeanEditProfile={allowDeanEditProfile}
        allowDeanRemoveStudent={allowDeanRemoveStudent}
        canWardenEditSelectedStudent={canWardenEditSelectedStudent}
        canWardenRemoveSelectedStudent={canWardenRemoveSelectedStudent}
        title={title}
        showRemoveButton={showRemoveButton}
        normalizeFloorName={normalizeFloorName}
        attendanceCalendarMonth={attendanceCalendarMonth}
        setAttendanceCalendarMonth={setAttendanceCalendarMonth}
        deletingStudentId={deletingStudentId}
        filter={filter}
        gatePassCalendarMonth={gatePassCalendarMonth}
        setGatePassCalendarMonth={setGatePassCalendarMonth}
        gatePassViewMode={gatePassViewMode}
        setGatePassViewMode={setGatePassViewMode}
        homeLeaveCalendarMonth={homeLeaveCalendarMonth}
        setHomeLeaveCalendarMonth={setHomeLeaveCalendarMonth}
        homeLeaveViewMode={homeLeaveViewMode}
        setHomeLeaveViewMode={setHomeLeaveViewMode}
        hostelLocations={hostelLocations}
        isLoadingStudentHistory={isLoadingStudentHistory}
        isTogglingStatus={isTogglingStatus}
        permissions={permissions}
        presentStudentIds={presentStudentIds}
        savedFormBuilderConfig={savedFormBuilderConfig}
        selectedAttendanceDate={selectedAttendanceDate}
        setSelectedAttendanceDate={setSelectedAttendanceDate}
        selectedGatePassDate={selectedGatePassDate}
        setSelectedGatePassDate={setSelectedGatePassDate}
        selectedHomeLeaveDate={selectedHomeLeaveDate}
        setSelectedHomeLeaveDate={setSelectedHomeLeaveDate}
        setActiveConsentVideoUrl={setActiveConsentVideoUrl}
        setEditErrors={setEditErrors}
        setEditStudentForm={setEditStudentForm}
        setShowAttendanceModeSelector={setShowAttendanceModeSelector}
        setShowDeleteConfirm={setShowDeleteConfirm}
        setShowEditStudentModal={setShowEditStudentModal}
        setShowMonthAttendance={setShowMonthAttendance}
        setShowMonthHomeLeaves={setShowMonthHomeLeaves}
        setShowMonthOutings={setShowMonthOutings}
        setStudentAttendanceViewMode={setStudentAttendanceViewMode}
        setStudentHistoryTab={setStudentHistoryTab}
        setZoomedImage={setZoomedImage}
        showAttendanceModeSelector={showAttendanceModeSelector}
        showMonthAttendance={showMonthAttendance}
        showMonthHomeLeaves={showMonthHomeLeaves}
        showMonthOutings={showMonthOutings}
        studentAttendanceViewMode={studentAttendanceViewMode}
        studentAttendances={studentAttendances}
        studentGatePasses={studentGatePasses}
        studentHistoryTab={studentHistoryTab}
        studentHomeLeaves={studentHomeLeaves}
        studentPermissionsList={studentPermissionsList}
        handleManualToggle={handleManualToggle}
        handleResetDeviceID={handleResetDeviceID}
        handleToggleProfileLock={handleToggleProfileLock}
        handleUpdateAttendanceMode={handleUpdateAttendanceMode}
        openEditLeaveModal={openEditLeaveModal}
        formatWardenDisplayName={formatWardenDisplayName}
        getHostelCategory={getHostelCategory}
        formatGateDisplayName={formatGateDisplayName}
        showDeleteConfirm={showDeleteConfirm}
        handleDeleteStudent={handleDeleteStudent}
        showMarkBulkConfirm={showMarkBulkConfirm}
        setShowMarkBulkConfirm={setShowMarkBulkConfirm}
        bulkMarkStudentIds={bulkMarkStudentIds}
        setBulkMarkStudentIds={setBulkMarkStudentIds}
        executeMarkBulkAttendance={executeMarkBulkAttendance}
        showUnmarkConfirm={showUnmarkConfirm}
        setShowUnmarkConfirm={setShowUnmarkConfirm}
        unmarkTarget={unmarkTarget}
        setUnmarkTarget={setUnmarkTarget}
        executeUnmarkBulkAttendance={executeUnmarkBulkAttendance}
        executeUnmarkAttendance={executeUnmarkAttendance}
        showExportOptionsModal={showExportOptionsModal}
        setShowExportOptionsModal={setShowExportOptionsModal}
        selectedExportColumns={selectedExportColumns}
        setSelectedExportColumns={setSelectedExportColumns}
        EXPORT_COLUMNS={EXPORT_COLUMNS}
        exportType={exportType}
        handleExportOption={handleExportOption}
        showExportPreview={showExportPreview}
        setShowExportPreview={setShowExportPreview}
        exportPreviewData={exportPreviewData}
        selectedDate={selectedDate}
        selectedEndDate={selectedEndDate}
        attendanceHostelFilter={attendanceHostelFilter}
        hostelFilter={hostelFilter}
        handlePillDragStart={handlePillDragStart}
        handlePillDragOver={handlePillDragOver}
        handlePillDrop={handlePillDrop}
        setReviewingLog={setReviewingLog}
        fetchAttendanceLogs={fetchAttendanceLogs}
        setQrScanCooldownMinutes={setQrScanCooldownMinutes}
        handleBulkProfileLock={handleBulkProfileLock}
        hostels={hostels}
        handleUpdateSettings={handleUpdateSettings}
        setEnableGateCameraScan={setEnableGateCameraScan}
        confirmDownload={confirmDownload}
        showLocationModal={showLocationModal}
        setShowLocationModal={setShowLocationModal}
        isLocationModalMaximized={isLocationModalMaximized}
        setIsLocationModalMaximized={setIsLocationModalMaximized}
        locationForm={locationForm}
        setLocationForm={setLocationForm}
        mapType={mapType}
        setMapType={setMapType}
        mapZoom={mapZoom}
        setMapZoom={setMapZoom}
        isMeasuring={isMeasuring}
        setIsMeasuring={setIsMeasuring}
        measurePoints={measurePoints}
        setMeasurePoints={setMeasurePoints}
        measureDistance={measureDistance}
        setMeasureDistance={setMeasureDistance}
        gpsAccuracy={gpsAccuracy}
        isLocationChecking={isLocationChecking}
        lockProgress={lockProgress}
        editingLocationIndex={editingLocationIndex}
        handleSaveLocation={handleSaveLocation}
        getAccurateLocation={getAccurateLocation}
        fillWithCurrentLocation={fillWithCurrentLocation}
        showMapSwitcher={showMapSwitcher}
        setShowMapSwitcher={setShowMapSwitcher}
        showEditStudentModal={showEditStudentModal}
        editStudentForm={editStudentForm}
        validateAndProcessBiometricPhoto={validateAndProcessBiometricPhoto}
        fetchStudents={fetchStudents}
        setStudents={setStudents}
        showToast={showToast}
        reviewingLog={reviewingLog}
        handleResetPassword={handleResetPassword}
        showAttendanceTimeModal={showAttendanceTimeModal}
        setShowAttendanceTimeModal={setShowAttendanceTimeModal}
        attendanceTimeSettings={attendanceTimeSettings}
        setAttendanceTimeSettings={setAttendanceTimeSettings}
        isUpdatingAttendanceTime={isUpdatingAttendanceTime}
        handleSaveAttendanceTime={handleSaveAttendanceTime}
        showPasswordResetModal={showPasswordResetModal}
        setShowPasswordResetModal={setShowPasswordResetModal}
        newPassword={newPassword}
        setNewPassword={setNewPassword}
        showPassword={showPassword}
        setShowPassword={setShowPassword}
        isUpdatingPassword={isUpdatingPassword}
        handleChangePassword={handleChangePassword}
        showBulkUpdateModal={showBulkUpdateModal}
        setShowBulkUpdateModal={setShowBulkUpdateModal}
        bulkStudentsEditList={bulkStudentsEditList}
        setBulkStudentsEditList={setBulkStudentsEditList}
        isBulkUpdating={isBulkUpdating}
        bulkFillColumn={bulkFillColumn}
        setBulkFillColumn={setBulkFillColumn}
        bulkFillValue={bulkFillValue}
        setBulkFillValue={setBulkFillValue}
        handleBulkUpdateStudents={handleBulkUpdateStudents}
        exportBulkStudentsToExcel={exportBulkStudentsToExcel}
        handleBulkStudentsExcelUpload={handleBulkStudentsExcelUpload}
        showIdentifierModal={showIdentifierModal}
        setShowIdentifierModal={setShowIdentifierModal}
        students={students}
        showSystemSettingsModal={showSystemSettingsModal}
        setShowSystemSettingsModal={setShowSystemSettingsModal}
        activeSettingsTab={activeSettingsTab}
        setActiveSettingsTab={setActiveSettingsTab}
        deanName={deanName}
        setDeanName={setDeanName}
        deanEmail={deanEmail}
        setDeanEmail={setDeanEmail}
        deanPhone={deanPhone}
        setDeanPhone={setDeanPhone}
        superAdminPhone={superAdminPhone}
        setSuperAdminPhone={setSuperAdminPhone}
        isUpdatingSuperAdmin={isUpdatingSuperAdmin}
        handleUpdateSuperAdminCredentials={handleUpdateSuperAdminCredentials}
        tenantFormData={tenantFormData}
        setTenantFormData={setTenantFormData}
        isUpdatingTenant={isUpdatingTenant}
        handleUpdateTenantConfig={handleUpdateTenantConfig}
        undertakingText={undertakingText}
        setUndertakingText={setUndertakingText}
        requireUndertaking={requireUndertaking}
        setRequireUndertaking={setRequireUndertaking}
        saveUndertakingSettings={saveUndertakingSettings}
        wifiWhitelist={wifiWhitelist}
        setWifiWhitelist={setWifiWhitelist}
        developerPassword={developerPassword}
        setDeveloperPassword={setDeveloperPassword}
        newDeveloperPassword={newDeveloperPassword}
        setNewDeveloperPassword={setNewDeveloperPassword}
        showDeveloperPassword={showDeveloperPassword}
        setShowDeveloperPassword={setShowDeveloperPassword}
        globalWardenPassword={globalWardenPassword}
        getpassPassword={getpassPassword}
        handleManageWardenAccount={handleManageWardenAccount}
        wardenAccounts={wardenAccounts}
        formatHostelDisplay={formatHostelDisplay}
        isUpdatingSettings={isUpdatingSettings}
        handleToggleDeveloperSetting={handleToggleDeveloperSetting}
        handleUpdateQrCooldown={handleUpdateQrCooldown}
        enforceUniqueErpId={enforceUniqueErpId}
        enforceUniquePhone={enforceUniquePhone}
        enforceUniqueEmail={enforceUniqueEmail}
        enforceUniqueFace={enforceUniqueFace}
        aadhaarVerificationMode={aadhaarVerificationMode}
        qrScanCooldownMinutes={qrScanCooldownMinutes}
        allowEmergencyExitWithoutCooldown={allowEmergencyExitWithoutCooldown}
        enableGateCameraScan={enableGateCameraScan}
        allowWardenAddStudent={allowWardenAddStudent}
        allowDeanAddStudent={allowDeanAddStudent}
        allowWardenEditProfile={allowWardenEditProfile}
        allowWardenRemoveStudent={allowWardenRemoveStudent}
        allowBulkStudentUpdates={allowBulkStudentUpdates}
        allowBulkPermissionManagement={allowBulkPermissionManagement}
        superAdminNotifications={superAdminNotifications}
        deanNotifications={deanNotifications}
        parentNotifications={parentNotifications}
        studentNotifications={studentNotifications}
        enableVideoVoiceCall={enableVideoVoiceCall}
        overlapRadius={overlapRadius}
        prioritizeAssignedHostel={prioritizeAssignedHostel}
        enableManualAttendance={enableManualAttendance}
        notificationSettings={notificationSettings}
        handleToggleNotificationSetting={handleToggleNotificationSetting}
        handleAudit={handleAudit}
        isAuditing={isAuditing}
        activeAuditType={activeAuditType}
        auditResults={auditResults}
        handleToggleBiometricRetake={handleToggleBiometricRetake}
        isFlaggingBiometricRetake={isFlaggingBiometricRetake}
        selectedBiometricStudentIds={selectedBiometricStudentIds}
        setSelectedBiometricStudentIds={setSelectedBiometricStudentIds}
        biometricAuditSearch={biometricAuditSearch}
        setBiometricAuditSearch={setBiometricAuditSearch}
        biometricAuditHostel={biometricAuditHostel}
        setBiometricAuditHostel={setBiometricAuditHostel}
        biometricAuditSemester={biometricAuditSemester}
        setBiometricAuditSemester={setBiometricAuditSemester}
        biometricAuditDisplayLimit={biometricAuditDisplayLimit}
        setBiometricAuditDisplayLimit={setBiometricAuditDisplayLimit}
        formBuilderFields={formBuilderFields}
        setFormBuilderFields={setFormBuilderFields}
        formBuilderVersions={formBuilderVersions}
        setShowVersionHistoryModal={setShowVersionHistoryModal}
        setShowTemplateModal={setShowTemplateModal}
        formTemplates={getFormTemplatesForTenant({
          tenantSlug: typeof window !== "undefined"
            ? (new URLSearchParams(window.location.search).get("tenant") || localStorage.getItem("lastTenantSlug"))
            : null
        })}
        selectedTemplateId={selectedTemplateId}
        setSelectedTemplateId={setSelectedTemplateId}
        filteredBiometricStudents={filteredBiometricStudents}
        selectedBiometricSet={selectedBiometricSet}
        uniqueBiometricHostels={uniqueBiometricHostels}
        biometricHostelCounts={biometricHostelCounts}
        biometricSemesterStats={biometricSemesterStats}
        allBiometricSemesterList={allBiometricSemesterList}
        handleUpdateFormBuilder={handleUpdateFormBuilder}
        handleFormBuilderDragStart={handleFormBuilderDragStart}
        handleFormBuilderDragOver={handleFormBuilderDragOver}
        handleFormBuilderDrop={handleFormBuilderDrop}
        handlePreviewFormBuilderHub={handlePreviewFormBuilderHub}
        draggedColumnIndex={draggedColumnIndex}
        isSavingSystemSettings={isSavingSystemSettings}
        showBankSettingsModal={showBankSettingsModal}
        setShowBankSettingsModal={setShowBankSettingsModal}
        bankFormData={bankFormData}
        setBankFormData={setBankFormData}
        handleUpdateBankSettings={handleUpdateBankSettings}
        showGatepassManagementModal={showGatepassManagementModal}
        setShowGatepassManagementModal={setShowGatepassManagementModal}
        showHostelSettingsModal={showHostelSettingsModal}
        setShowHostelSettingsModal={setShowHostelSettingsModal}
        hostelsConfig={hostelsConfig}
        setHostelsConfig={setHostelsConfig}
        handleCreateHostel={handleCreateHostel}
        handleDeleteHostelConfig={handleDeleteHostelConfig}
        handleUpdateHostelConfig={handleUpdateHostelConfig}
        handleUpdateHostelMode={handleUpdateHostelMode}
        updatingHostelId={updatingHostelId}
        handleSyncAllStudents={handleSyncAllStudents}
        showDBExportModal={showDBExportModal}
        setShowDBExportModal={setShowDBExportModal}
        isExportingDB={isExportingDB}
        handleDBExport={handleDBExport}
        showTemplateModal={showTemplateModal}
        showVersionHistoryModal={showVersionHistoryModal}
        showChangePreviewModal={showChangePreviewModal}
        setShowChangePreviewModal={setShowChangePreviewModal}
        setPendingFormBuilderChanges={setPendingFormBuilderChanges}
        pendingFormBuilderChanges={pendingFormBuilderChanges}
        confirmUpdateFormBuilder={confirmUpdateFormBuilder}
        showRenewalModal={showRenewalModal}
        setShowRenewalModal={setShowRenewalModal}
        paymentMethod={paymentMethod}
        setPaymentMethod={setPaymentMethod}
        selectedPlanMonths={selectedPlanMonths}
        setSelectedPlanMonths={setSelectedPlanMonths}
        utrNumber={utrNumber}
        setUtrNumber={setUtrNumber}
        subscriptionStatus={subscriptionStatus}
        isProcessingPayment={isProcessingPayment}
        isSubmittingDirect={isSubmittingDirect}
        handleRazorpayRenewal={handleRazorpayRenewal}
        handleDirectPaymentSubmit={handleDirectPaymentSubmit}
        showHomeLeaveModal={showHomeLeaveModal}
        homeLeaveModalStudent={homeLeaveModalStudent}
        selectedRoom={selectedRoom}
        homeLeaveFromDate={homeLeaveFromDate}
        setHomeLeaveFromDate={setHomeLeaveFromDate}
        homeLeaveToDate={homeLeaveToDate}
        setHomeLeaveToDate={setHomeLeaveToDate}
        homeLeaveReasonCategory={homeLeaveReasonCategory}
        setHomeLeaveReasonCategory={setHomeLeaveReasonCategory}
        homeLeaveCustomReason={homeLeaveCustomReason}
        setHomeLeaveCustomReason={setHomeLeaveCustomReason}
        setReason={setHomeLeaveReason}
        isLeaveReasonDropdownOpen={isLeaveReasonDropdownOpen}
        setIsLeaveReasonDropdownOpen={setIsLeaveReasonDropdownOpen}
        isSubmittingHomeLeave={isSubmittingHomeLeave}
        setShowHomeLeaveModal={setShowHomeLeaveModal}
        setHomeLeaveModalStudent={setHomeLeaveModalStudent}
        handleConfirmHomeLeave={handleConfirmHomeLeave}
        editLeaveModalData={editLeaveModalData}
        setEditLeaveModalData={setEditLeaveModalData}
        isSubmittingEditLeave={isSubmittingEditLeave}
        handleSaveEditedLeave={handleSaveEditedLeave}
        activeConsentVideoUrl={activeConsentVideoUrl}
        payments={payments}
        excelTemplate={excelTemplate}
        downloadExcelSample={downloadExcelSample}
        handleExcelUpload={handleExcelUpload}
        formatDateDDMMYYYY={formatDateDDMMYYYY}
        formatDateTimeDDMMYYYY={formatDateTimeDDMMYYYY}
        isWarden={isWarden}
        wardenHostelName={wardenHostelName}
        loading={loading}
        zoomedImage={zoomedImage}
        setSearchQuery={setSearchQuery}
      />

      <footer className="mt-auto py-3 sm:py-5 border-t border-gray-100/50">

        <div className="flex flex-col items-center gap-0.5 sm:gap-1 text-center px-4">

          <p className="text-[8.5px] sm:text-[11px] font-bold tracking-widest text-gray-400/80 uppercase">

            &copy; 2026 HOSTELEAZE. All Rights Reserved.

          </p>

          <p className="text-[7.5px] sm:text-[9px] font-medium text-gray-300 uppercase tracking-[0.15em] opacity-60">

            Unauthorized copying, modification, or distribution is strictly prohibited

          </p>

        </div>

      </footer>

      {/* ⚡ SUPER ADMIN "VIEW AS" SELECTION POPUP / DROPDOWN */}

      {showViewAsDropdown && (
        <SuperAdminViewAsModal
          isOpen={showViewAsDropdown}
          onClose={() => setShowViewAsDropdown(false)}
          activeViewAsTarget={activeViewAsTarget}
          setActiveViewAsTarget={setActiveViewAsTarget}
          filter={filter}
          permissions={permissions}
          hostelsConfig={hostelsConfig}
          hostels={hostels}
          hostelLocations={hostelLocations}
          formatHostelDisplay={formatHostelDisplay}
        />
      )}

      {activeViewAsTarget && (
        <div className="fixed inset-0 z-[99999] bg-[#0b0f19] flex flex-col overflow-hidden animate-in fade-in duration-200">

          {/* Header Bar with ONE CLOSE BUTTON */}

          <div className="bg-slate-900/95 backdrop-blur-md border-b border-slate-700/80 px-3 sm:px-6 py-2.5 sm:py-3.5 flex items-center justify-between text-white shadow-2xl shrink-0 z-50">

            <div className="flex items-center gap-2.5 sm:gap-4 min-w-0">

              <span className="flex h-3 w-3 relative shrink-0">

                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>

                <span className="relative inline-flex rounded-full h-3 w-3 bg-emerald-500"></span>

              </span>

              <div className="min-w-0">

                <div className="flex items-center gap-2 flex-wrap">

                  <span className="text-[10px] sm:text-xs font-black px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 uppercase tracking-wider whitespace-nowrap">

                    LIVE PREVIEW

                  </span>

                  <h2 className="text-xs sm:text-sm md:text-base font-extrabold text-white truncate">
                    Viewing as: {activeViewAsTarget.role === 'warden' ? `${activeViewAsTarget.hostelName} Warden` : 'Dean'}

                  </h2>

                </div>

                <p className="text-[10px] sm:text-[11px] text-slate-400 hidden sm:block truncate mt-0.5">

                  Super Admin View-As • Full access to permissions, attendance & rooms without phone SIM or OTP

                </p>

              </div>

            </div>

            {/* ONE CLOSE BUTTON */}

            <button
              onClick={() => setActiveViewAsTarget(null)}
              className="px-3.5 sm:px-5 py-2 sm:py-2.5 bg-rose-600 hover:bg-rose-500 active:scale-95 text-white font-extrabold text-xs sm:text-sm rounded-xl flex items-center gap-1.5 sm:gap-2 shadow-lg shadow-rose-600/30 transition-all border border-rose-400/30 shrink-0 cursor-pointer"
            >

              <svg className="w-4 h-4 sm:w-5 sm:h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">

                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M6 18L18 6M6 6l12 12" />

              </svg>

              <span className="whitespace-nowrap">Close Dashboard</span>

            </button>

          </div>

          {/* Full Dialog Content */}

          <div className="flex-1 overflow-y-auto bg-white">

            <AdminDashboard
              key={`${activeViewAsTarget.role}-${activeViewAsTarget.hostelName || 'main'}`}
              title={activeViewAsTarget.role === 'warden' ? 'Campus Dashboard' : 'Dean Dashboard'}
              impersonateConfig={activeViewAsTarget}
              onCloseImpersonate={() => setActiveViewAsTarget(null)}
            />

          </div>

        </div>
      )}

      {showGatepassOverlay && (
        <div className="fixed inset-0 z-[9999] bg-[#0a0a1a] overflow-y-auto touch-pan-y animate-in fade-in duration-300 [webkit-overflow-scrolling:touch]">

          <GatepassView onClose={() => window.history.back()} initialScannerMode={enableGateCameraScan ? "camera" : "qr"} />

        </div>
      )}



    </div >
  );
}

