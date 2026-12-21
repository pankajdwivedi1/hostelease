"use client";



import { useState, useEffect, useCallback } from "react";

import { usePullToRefresh } from "./PullToRefresh";

import { showToast, showConfirm, showPrompt } from "@/lib/toast";

import {

    Building2,

    Users,

    ShieldCheck,

    Plus,

    ArrowRight,

    Settings,

    Globe,

    CreditCard,

    MoreVertical,

    AlertCircle,

    CheckCircle2,

    Clock,

    Trash2,

    LogIn,

    LogOut,

    Activity,

    X,

    TrendingUp,

    BarChart3,

    ArrowUpRight,

    Lock,

    Zap,

    Database,

    Loader2,

    Edit3,

    FileText,

    Cloud,

    ArrowUp,

    ArrowDown,

    ArrowUpDown,

    GripVertical,

    Bell,

    Receipt,

    Eye,

    EyeOff,

    ScanFace,

    Laptop,

    Wrench,

    Search

} from "lucide-react";

import SuperAdminBillingAndAuditViews from "./SuperAdminBillingAndAuditViews";
import SuperAdminTenantModals from "./SuperAdminTenantModals";
import SuperAdminSettingsModals from "./SuperAdminSettingsModals";
import SuperAdminInvoiceAndHistoryModals, {
    resolveInvoiceTenantPricing,
    resolveTenantCollegeDetails,
} from "./SuperAdminInvoiceAndHistoryModals";
import BossFaceModal from "./BossFaceModal";

import { generateOfficialInvoicePDF } from "@/lib/invoicePdfGenerator";
import { getExistingInvoiceSequence } from "@/lib/invoiceNumber";

import { formatToDDMMYYYY, formatDateDDMMYYYY, formatDateTimeDDMMYYYY } from "@/lib/dateFormat";



interface Tenant {

    _id: string;

    name: string;

    slug: string;

    campusCode?: string | null;

    adminEmail: string;

    isActive: boolean;

    subscriptionStatus: "active" | "expired" | "trial" | "disabled";

    subscriptionEndDate?: string;

    primaryColor?: string;

    createdAt: string;

    studentCount?: number;

    liveTraffic?: number;

    renewalUtr?: string | null;

    renewalStatus?: string | null;

    renewalSubmittedAt?: string | null;

    totalHostelars?: number;

    features?: {

        smsEnabled?: boolean;

        biometricEnabled?: boolean;

        advancedAnalytics?: boolean;

    };

    storageBytes?: number;

    storageQuotaMb?: number;

    contactName?: string;

    contactPhone?: string;

    officialEmail?: string | null;

    address?: string | null;

    phone?: string | null;

    gstin?: string | null;

    isDeleted?: boolean;

    healthScore?: number;

    logoUrl?: string | null;

    logo?: string | null;

    customPricing?: {

        enabled: boolean;

        pricePerStudentPerMonth?: number | null;

        discount1Month?: number | null;

        discount3Month?: number | null;

        discount6Month?: number | null;

        discount12Month?: number | null;

    } | null;

}



export default function SuperAdminDashboard() {
    const [tenants, setTenants] = useState<Tenant[]>([]);

    const [campusSearchQuery, setCampusSearchQuery] = useState<string>("");

    const [isSavingTenant, setIsSavingTenant] = useState<boolean>(false);

    const [viewMode, setViewMode] = useState<"active" | "recycle" | "audit" | "billing" | "expired">("active");

    const [globalStats, setGlobalStats] = useState<any>(null);

    const [loading, setLoading] = useState(true);

    const [showExpiredAlert, setShowExpiredAlert] = useState(true);



    const [auditLogs, setAuditLogs] = useState<any[]>([]);

    const [loadingLogs, setLoadingLogs] = useState(false);

    const [selectedAuditTimestamps, setSelectedAuditTimestamps] = useState<string[]>([]);

    const [isDeletingLogs, setIsDeletingLogs] = useState(false);



    const fetchAuditLogs = async () => {

        setLoadingLogs(true);

        try {

            const res = await fetch("/api/super-admin/audit-logs");

            const data = await res.json();

            if (data.success) {

                setAuditLogs(data.logs);

                setSelectedAuditTimestamps([]);

            }

        } catch (error) {

            console.error("Failed to fetch audit logs", error);

        } finally {

            setLoadingLogs(false);

        }

    };



    const handleToggleAuditLog = (timestamp: string) => {

        setSelectedAuditTimestamps(prev => 

            prev.includes(timestamp) ? prev.filter(t => t !== timestamp) : [...prev, timestamp]

        );

    };



    const handleSelectAllAuditLogs = () => {

        if (selectedAuditTimestamps.length === auditLogs.length && auditLogs.length > 0) {

            setSelectedAuditTimestamps([]);

        } else {

            setSelectedAuditTimestamps(auditLogs.map(l => l.timestamp));

        }

    };



    const handleDeleteSelectedAuditLogs = async () => {

        if (selectedAuditTimestamps.length === 0) return;

        if (!confirm(`Are you sure you want to delete ${selectedAuditTimestamps.length} selected audit log(s) permanently from Supabase server?`)) return;



        setIsDeletingLogs(true);

        try {

            const res = await fetch("/api/super-admin/audit-logs", {

                method: "DELETE",

                headers: { "Content-Type": "application/json" },

                body: JSON.stringify({ timestamps: selectedAuditTimestamps })

            });

            const data = await res.json();

            if (data.success) {

                setAuditLogs(data.logs || []);

                setSelectedAuditTimestamps([]);

                alert(`Successfully deleted ${selectedAuditTimestamps.length} audit logs from Supabase server!`);

            } else {

                alert("Failed to delete logs: " + data.error);

            }

        } catch (e: any) {

            alert("Failed to delete selected audit logs");

        } finally {

            setIsDeletingLogs(false);

        }

    };



    const handleClearAllAuditLogs = async () => {

        if (auditLogs.length === 0) return;

        if (!confirm("⚠️ WARNING: Are you sure you want to PERMANENTLY PURGE ALL audit logs from Supabase server? This will free up memory and cannot be undone.")) return;



        setIsDeletingLogs(true);

        try {

            const res = await fetch("/api/super-admin/audit-logs", {

                method: "DELETE",

                headers: { "Content-Type": "application/json" },

                body: JSON.stringify({ clearAll: true })

            });

            const data = await res.json();

            if (data.success) {

                setAuditLogs([]);

                setSelectedAuditTimestamps([]);

                alert("All audit logs successfully purged from Supabase server!");

            } else {

                alert("Failed to clear logs: " + data.error);

            }

        } catch (e: any) {

            alert("Failed to clear audit logs");

        } finally {

            setIsDeletingLogs(false);

        }

    };



    const logAdminAction = async (action: string, details: string) => {

        try {

            const res = await fetch("/api/super-admin/audit-logs", {

                method: "POST",

                body: JSON.stringify({

                    action,

                    details,

                    user: "Super Admin"

                }),

                headers: { "Content-Type": "application/json" }

            });

            const data = await res.json();

            if (data.success) {

                setAuditLogs(data.logs);

            }

        } catch (error) {

            console.error("Failed to write audit log", error);

        }

    };

    const [showAddModal, setShowAddModal] = useState(false);

    const [isCreating, setIsCreating] = useState(false);

    const [registrationSuccessData, setRegistrationSuccessData] = useState<any | null>(null);



    // Auth state

    const [isAuthorized, setIsAuthorized] = useState(false);

    const [isMounted, setIsMounted] = useState(false);

    const [password, setPassword] = useState("");

    const [showFaceModal, setShowFaceModal] = useState(false);

    const [faceModalMode, setFaceModalMode] = useState<"login" | "enroll">("login");

    const [hasFaceEnrolled, setHasFaceEnrolled] = useState(false);

    const [isDesktopBound, setIsDesktopBound] = useState(false);



    const getDesktopDeviceId = () => {

        if (typeof window === "undefined") return "";

        let id = localStorage.getItem("boss_desktop_device_id");

        if (!id) {

            id = "desktop_" + Math.random().toString(36).substring(2, 12) + "_" + Date.now().toString(36);

            localStorage.setItem("boss_desktop_device_id", id);

        }

        return id;

    };

    const [showPassword, setShowPassword] = useState(false);

    const [showDesktopPasswordForm, setShowDesktopPasswordForm] = useState(false);



    const [editingTenant, setEditingTenant] = useState<Tenant | null>(null);

    const [deletingTenant, setDeletingTenant] = useState<Tenant | null>(null);

    const [softDeletingTenant, setSoftDeletingTenant] = useState<Tenant | null>(null);

    const [deleteConfirmText, setDeleteConfirmText] = useState("");

    const [isDeleting, setIsDeleting] = useState(false);

    const [calculatingStorageFor, setCalculatingStorageFor] = useState<string | null>(null);



    const [showBroadcastModal, setShowBroadcastModal] = useState(false);

    const [broadcastMessage, setBroadcastMessage] = useState("");

    const [broadcastType, setBroadcastType] = useState<"info"|"warning"|"alert">("info");

    const [isBroadcasting, setIsBroadcasting] = useState(false);



    const [showMaintenanceModal, setShowMaintenanceModal] = useState(false);

    const [isSavingMaintenance, setIsSavingMaintenance] = useState(false);

    const [maintenanceConfig, setMaintenanceConfig] = useState({

        enabled: false,

        message: "",

        estimatedTime: ""

    });



    const [showPaymentSettingsModal, setShowPaymentSettingsModal] = useState(false);

    const [isSavingPaymentSettings, setIsSavingPaymentSettings] = useState(false);

    const [showNotificationSettingsModal, setShowNotificationSettingsModal] = useState(false);

    const [isSavingNotificationSettings, setIsSavingNotificationSettings] = useState(false);

    const [paymentSettings, setPaymentSettings] = useState({

        bankName: "PNB Bank",

        accountName: "DR. PANKAJ DWIVEDI",

        accountNumber: "06102413001048",

        ifsc: "PUNB0061010",

        upiId: "pankaj86.dwivedi-1@okicici",

        enableRazorpay: false,

        razorpayKeyId: "",

        razorpayKeySecret: "",

        pricePerStudentPerMonth: 30,

        discount1Month: 0,

        discount3Month: 5,

        discount6Month: 10,

        discount12Month: 20,

        bankTransferDiscount: 2.5,

        supportWhatsappNumber: "8269418956",

        customQrCodeUrl: "",

        globalPushEnabled: true,

        parentCurfewAbsentEnabled: true,

        parentGateScanInOutEnabled: true,

        wardenLeaveRequestEnabled: true,

        deanLeaveRequestEnabled: true,

        studentLeaveDecisionEnabled: true,

        curfewStart: "21:30",

        curfewEnd: "22:30",

        gracePeriodMinutes: 15,

        parentConsentVideoUploadedEnabled: true,

        outingOverdueEnabled: true,

        paymentVerifiedEnabled: true,

        leaveDecisionEnabled: true,

        outingGracePeriod: 30,

        absoluteOutingCutoff: "20:30",

        enforceMandatoryPush: false

    });



    const [newTenant, setNewTenant] = useState({

        name: "",

        slug: "",

        adminEmail: "",

        contactName: "",

        contactPhone: "",

        subscriptionStatus: "trial" as const,

        primaryColor: "#3b82f6"

    });



    const [billingLogs, setBillingLogs] = useState<any[]>([]);

    const [loadingBilling, setLoadingBilling] = useState(false);

    const [selectedSubscriptionTenant, setSelectedSubscriptionTenant] = useState<any | null>(null);

    const [dnsStatus, setDnsStatus] = useState<Record<string, 'resolved' | 'pending' | 'checking'>>({});



    // Billing details states in edit modal

    const [modalBillingType, setModalBillingType] = useState<"Verified Payment" | "Complimentary" | "Deferred Billing (On Credit)">("Verified Payment");

    const [modalAmount, setModalAmount] = useState<string>("");

    const [modalUtr, setModalUtr] = useState<string>("");

    const [modalBillingPeriod, setModalBillingPeriod] = useState<string>("1 Year");

    const [modalRemarks, setModalRemarks] = useState<string>("");

    const [recordBillingEntry, setRecordBillingEntry] = useState<boolean>(true);



    const fetchBillingLedger = async () => {

        setLoadingBilling(true);

        try {

            const res = await fetch("/api/super-admin/billing-ledger");

            const data = await res.json();

            if (data.success) {

                setBillingLogs(data.logs);

            }

        } catch (error) {

            console.error("Failed to fetch billing ledger", error);

        } finally {

            setLoadingBilling(false);

        }

    };



    const [isReorderingLedger, setIsReorderingLedger] = useState(false);



    const handleReorderLedger = async (newLogs: any[]) => {

        setBillingLogs(newLogs);

        setIsReorderingLedger(true);

        try {

            const res = await fetch("/api/super-admin/billing-ledger", {

                method: "PUT",

                headers: { "Content-Type": "application/json" },

                body: JSON.stringify({ action: "reorder", logs: newLogs })

            });

            const data = await res.json();

            if (data.success) {

                showToast("Ledger transaction order updated and saved!", "success");

            } else {

                showToast(data.error || "Failed to save order", "error");

                fetchBillingLedger();

            }

        } catch (error) {

            console.error("Failed to reorder ledger", error);

            showToast("Failed to save ledger order", "error");

            fetchBillingLedger();

        } finally {

            setIsReorderingLedger(false);

        }

    };



    const handleMoveRow = (fromIndex: number, toIndex: number) => {

        if (toIndex < 0 || toIndex >= billingLogs.length || fromIndex === toIndex) return;

        const updated = [...billingLogs];

        const [moved] = updated.splice(fromIndex, 1);

        updated.splice(toIndex, 0, moved);

        handleReorderLedger(updated);

    };



    const handleQuickSort = (type: 'date-desc' | 'date-asc' | 'amount-desc') => {

        const updated = [...billingLogs];

        if (type === 'date-desc') {

            updated.sort((a, b) => new Date(b.date || b.createdAt || 0).getTime() - new Date(a.date || a.createdAt || 0).getTime());

        } else if (type === 'date-asc') {

            updated.sort((a, b) => new Date(a.date || a.createdAt || 0).getTime() - new Date(b.date || b.createdAt || 0).getTime());

        } else if (type === 'amount-desc') {

            updated.sort((a, b) => Number(b.amount || 0) - Number(a.amount || 0));

        }

        handleReorderLedger(updated);

    };



    // Manual Invoice Generation & Editing State (Boss Control)

    const [invoiceModalOpen, setInvoiceModalOpen] = useState<boolean>(false);

    const [invoiceModalMode, setInvoiceModalMode] = useState<"create" | "edit">("create");

    const [selectedInvoiceId, setSelectedInvoiceId] = useState<string | null>(null);

    const [invoiceTenantId, setInvoiceTenantId] = useState<string>("");

    const [invoiceTenantName, setInvoiceTenantName] = useState<string>("");

    const [invoiceTenantLocked, setInvoiceTenantLocked] = useState<boolean>(false);

    const [invoiceStudentCount, setInvoiceStudentCount] = useState<string>("500");

    const [invoiceRatePerStudentMonth, setInvoiceRatePerStudentMonth] = useState<string>("30");

    const [invoiceAmount, setInvoiceAmount] = useState<string>("");

    const [invoiceUtr, setInvoiceUtr] = useState<string>("");

    const [invoiceDate, setInvoiceDate] = useState<string>("");

    const [invoiceTime, setInvoiceTime] = useState<string>("");

    const [invoiceBillingType, setInvoiceBillingType] = useState<"Verified Payment" | "Complimentary" | "Deferred Billing (On Credit)">("Verified Payment");

    const [invoicePaymentSource, setInvoicePaymentSource] = useState<string>("Direct Bank / UPI Transfer (UTR Verified)");

    const [invoiceBillingPeriod, setInvoiceBillingPeriod] = useState<string>("1 Year");

    const [invoiceRemarks, setInvoiceRemarks] = useState<string>("");

    const [invoiceExtraDiscountType, setInvoiceExtraDiscountType] = useState<"percent" | "amount">("amount");

    const [invoiceExtraDiscountValue, setInvoiceExtraDiscountValue] = useState<string>("");

    const [invoiceScreenshotUrl, setInvoiceScreenshotUrl] = useState<string>("");

    const [invoiceCollegeAddress, setInvoiceCollegeAddress] = useState<string>("");

    const [invoiceCollegeEmail, setInvoiceCollegeEmail] = useState<string>("");

    const [invoiceCollegePhone, setInvoiceCollegePhone] = useState<string>("");

    const [invoiceCollegeCoordinator, setInvoiceCollegeCoordinator] = useState<string>("");

    const [invoiceCollegeCoordinatorPhone, setInvoiceCollegeCoordinatorPhone] = useState<string>("");

    const [invoiceCollegeGstin, setInvoiceCollegeGstin] = useState<string>("");

    const [isUploadingProof, setIsUploadingProof] = useState<boolean>(false);

    const [isSavingInvoice, setIsSavingInvoice] = useState<boolean>(false);

    const [isDeletingInvoiceId, setIsDeletingInvoiceId] = useState<string | null>(null);

    const [isRetrievingR2, setIsRetrievingR2] = useState<boolean>(false);



    const handleRetrieveAllInvoicesFromR2 = async () => {

        setIsRetrievingR2(true);

        try {

            const res = await fetch("/api/super-admin/billing-ledger?forceR2=true");

            const data = await res.json();

            if (data.success) {

                setBillingLogs(data.logs);

                showToast(`🎉 Cloudflare R2 Sync Complete! Retrieved ${data.totalRetrieved || data.logs.length} permanent invoices.`, "success");

            } else {

                showToast(data.error || "Failed to retrieve from Cloudflare", "error");

            }

        } catch (e: any) {

            showToast(e.message || "Failed to connect to Cloudflare R2", "error");

        } finally {

            setIsRetrievingR2(false);

        }

    };



    const handleOpenCreateInvoiceModal = (targetTenant?: Tenant) => {

        setInvoiceModalMode("create");

        setSelectedInvoiceId(null);

        const validTargetTenant =
            targetTenant && ((targetTenant as any)._id || (targetTenant as any).id || targetTenant.slug)
                ? targetTenant
                : null;
        setInvoiceTenantLocked(Boolean(validTargetTenant));

        const selectedT = validTargetTenant || (tenants.length > 0 ? tenants[0] : null);
        const defaultBillingPeriod = "1 Year";
        const defaultMonths = 12;

        if (selectedT) {

            const tid = (selectedT as any)._id || (selectedT as any).id || selectedT.slug;
            const details = resolveTenantCollegeDetails(selectedT, billingLogs);
            const pricing = resolveInvoiceTenantPricing(selectedT, paymentSettings, defaultMonths);
            const sc = Number((selectedT as any).studentCount);

            setInvoiceTenantId(tid);

            setInvoiceTenantName(selectedT.name);

            setInvoiceStudentCount(String(sc > 0 ? sc : 1));

            setInvoiceCollegeAddress(details.address);

            setInvoiceCollegeEmail(details.email);

            setInvoiceCollegePhone(details.phone);

            setInvoiceCollegeCoordinator(details.contactName);

            setInvoiceCollegeCoordinatorPhone(details.contactPhone);

            setInvoiceCollegeGstin(details.gstin);

            setInvoiceRatePerStudentMonth(String(pricing.ratePerStudentMonth));

        } else {

            setInvoiceTenantId("");

            setInvoiceTenantName("");

            setInvoiceStudentCount("500");

            setInvoiceCollegeAddress("");

            setInvoiceCollegeEmail("");

            setInvoiceCollegePhone("");

            setInvoiceCollegeCoordinator("");

            setInvoiceCollegeCoordinatorPhone("");

            setInvoiceCollegeGstin("");

            setInvoiceRatePerStudentMonth(String(paymentSettings.pricePerStudentPerMonth || 30));

        }

        setInvoiceBillingPeriod(defaultBillingPeriod);

        setInvoiceAmount("");

        setInvoiceExtraDiscountType("amount");

        setInvoiceExtraDiscountValue("");

        setInvoiceUtr("");

        const now = new Date();
        setInvoiceDate(now.toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" }));
        setInvoiceTime(
            now.toLocaleTimeString("en-GB", {
                hour: "2-digit",
                minute: "2-digit",
                hour12: false,
                timeZone: "Asia/Kolkata",
            })
        );

        setInvoiceBillingType("Verified Payment");

        setInvoicePaymentSource("Direct Bank / UPI Transfer (UTR Verified)");

        setInvoiceRemarks("");

        setInvoiceScreenshotUrl("");

        setInvoiceModalOpen(true);

    };



    const handleOpenEditInvoiceModal = (log: any) => {

        setInvoiceModalMode("edit");

        setSelectedInvoiceId(log.id);

        setInvoiceTenantLocked(true);

        setInvoiceTenantId(log.tenantId || "");

        setInvoiceTenantName(log.tenantName || "");

        setInvoiceStudentCount(String(log.studentCount || 500));

        setInvoiceRatePerStudentMonth(String(log.ratePerStudentMonth || 30));

        setInvoiceBillingPeriod(log.billingPeriod || "1 Year");

        setInvoiceAmount(log.amount !== undefined ? String(log.amount) : "");

        if (log.extraDiscountType === "amount" || (log.extraDiscountAmount && Number(log.extraDiscountAmount) > 0)) {

            setInvoiceExtraDiscountType("amount");

            setInvoiceExtraDiscountValue(String(log.extraDiscountAmount || log.extraDiscountValue || ""));

        } else if (log.extraDiscountPercent && Number(log.extraDiscountPercent) > 0) {

            setInvoiceExtraDiscountType("percent");

            setInvoiceExtraDiscountValue(String(log.extraDiscountPercent));

        } else {

            setInvoiceExtraDiscountType("amount");

            setInvoiceExtraDiscountValue("");

        }

        setInvoiceUtr(log.utr || "");

        const editDateObj = log.date ? new Date(log.date) : new Date();
        const safeEditDate = isNaN(editDateObj.getTime()) ? new Date() : editDateObj;
        setInvoiceDate(safeEditDate.toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" }));
        setInvoiceTime(
            safeEditDate.toLocaleTimeString("en-GB", {
                hour: "2-digit",
                minute: "2-digit",
                hour12: false,
                timeZone: "Asia/Kolkata",
            })
        );

        setInvoiceBillingType(log.billingType || "Verified Payment");

        setInvoicePaymentSource(log.paymentSource || "Direct Bank / UPI Transfer (UTR Verified)");

        setInvoiceRemarks(log.remarks || "");

        setInvoiceScreenshotUrl(log.screenshotUrl || "");



        const matchedTenant =
            tenants.find((t: any) => String(t._id || t.id || t.slug) === String(log.tenantId || "")) ||
            tenants.find((t: any) => t.name && log.tenantName && t.name.toLowerCase().trim() === String(log.tenantName).toLowerCase().trim()) ||
            null;

        const isOgi = String(log.tenantName || "").toLowerCase().includes("oriental") || log.id === "tx_seed_ogi";

        setInvoiceCollegeAddress(matchedTenant?.address || log.collegeDetails?.address || (isOgi ? "Oriental Campus, Raisen Road, Bhopal, MP - 462021" : ""));

        setInvoiceCollegeEmail(matchedTenant?.officialEmail || log.collegeDetails?.email || matchedTenant?.adminEmail || "");

        setInvoiceCollegePhone(matchedTenant?.phone || log.collegeDetails?.phone || (isOgi ? "+91 9981414729 / 0755-2529015" : ""));

        setInvoiceCollegeCoordinator(matchedTenant?.contactName || log.collegeDetails?.contactName || (isOgi ? "Dr Pankaj Dwivedi" : ""));

        setInvoiceCollegeCoordinatorPhone(matchedTenant?.contactPhone || log.collegeDetails?.contactPhone || (isOgi ? "7974704918" : ""));

        setInvoiceCollegeGstin(matchedTenant?.gstin || log.collegeDetails?.gstin || "");

        setInvoiceModalOpen(true);

    };



    const handleProofFileUpload = async (file: File) => {

        setIsUploadingProof(true);

        try {

            const formData = new FormData();

            formData.append("file", file);

            formData.append("invoiceId", selectedInvoiceId || `inv_${Date.now()}`);

            const res = await fetch("/api/admin/upload-payment-proof", {

                method: "POST",

                body: formData

            });

            const data = await res.json();

            if (data.success && data.url) {

                setInvoiceScreenshotUrl(data.url);

                showToast("Payment proof screenshot uploaded to Cloudflare R2!", "success");

            } else {

                showToast(data.error || "Upload failed", "error");

            }

        } catch (e: any) {

            showToast(e.message || "Failed to upload screenshot", "error");

        } finally {

            setIsUploadingProof(false);

        }

    };



    const handleSaveInvoice = async (e: React.FormEvent) => {

        e.preventDefault();

        if (!invoiceTenantId) {

            showToast("Please select a college / tenant", "error");

            return;

        }



        setIsSavingInvoice(true);

        try {

            const discountNum = Number(invoiceExtraDiscountValue) || 0;

            const months = invoiceBillingPeriod.includes("1 Month") ? 1 :

                invoiceBillingPeriod.includes("3") ? 3 :

                invoiceBillingPeriod.includes("6") ? 6 :

                invoiceBillingPeriod.includes("2 Year") ? 24 :

                invoiceBillingPeriod.includes("3 Year") ? 36 : 12;



            const matchedTenant =
                tenants.find((t: any) => String(t._id || t.id || t.slug) === String(invoiceTenantId)) ||
                tenants.find((t: any) => t.name && invoiceTenantName && t.name.toLowerCase().trim() === invoiceTenantName.toLowerCase().trim()) ||
                null;

            const tenantPricing = resolveInvoiceTenantPricing(matchedTenant, paymentSettings, months);

            const studentCount = Number(invoiceStudentCount) || 500;

            const ratePerStudentMonth = Number(invoiceRatePerStudentMonth) || tenantPricing.ratePerStudentMonth;

            const grossBase = studentCount * ratePerStudentMonth * months;

            // Use tenant-specific custom discount when enabled, otherwise global setting
            const stdDiscPct = tenantPricing.discountPercent;



            const stdDiscAmount = Math.round(grossBase * (stdDiscPct / 100));



            const collegeDetails = {

                name: invoiceTenantName,

                address: invoiceCollegeAddress,

                email: invoiceCollegeEmail,

                phone: invoiceCollegePhone,

                contactName: invoiceCollegeCoordinator,

                contactPhone: invoiceCollegeCoordinatorPhone,

                gstin: invoiceCollegeGstin

            };



            const payload = {

                id: selectedInvoiceId,

                tenantId: invoiceTenantId,

                tenantName: invoiceTenantName,

                studentCount,

                ratePerStudentMonth,

                billingPeriod: invoiceBillingPeriod,

                months,

                grossBase,

                standardDiscountPercent: stdDiscPct,

                standardDiscountAmount: stdDiscAmount,

                amount: invoiceAmount ? Number(invoiceAmount) : undefined,

                extraDiscountType: invoiceExtraDiscountType,

                extraDiscountValue: discountNum,

                extraDiscountPercent: invoiceExtraDiscountType === "percent" ? discountNum : 0,

                extraDiscountAmount: invoiceExtraDiscountType === "amount" ? discountNum : 0,

                utr: invoiceUtr,

                date: (() => {
                    if (!invoiceDate) return new Date().toISOString();
                    const timePart = invoiceTime && /^\d{2}:\d{2}/.test(invoiceTime)
                        ? invoiceTime.slice(0, 5)
                        : new Date().toLocaleTimeString("en-GB", {
                              hour: "2-digit",
                              minute: "2-digit",
                              hour12: false,
                              timeZone: "Asia/Kolkata",
                          });
                    const secPart = new Date().toLocaleTimeString("en-GB", {
                        second: "2-digit",
                        hour12: false,
                        timeZone: "Asia/Kolkata",
                    });
                    const parsed = new Date(`${invoiceDate}T${timePart}:${secPart}+05:30`);
                    return isNaN(parsed.getTime()) ? new Date().toISOString() : parsed.toISOString();
                })(),

                billingType: invoiceBillingType,

                paymentSource: invoicePaymentSource,

                remarks: invoiceRemarks,

                screenshotUrl: invoiceScreenshotUrl,

                collegeDetails

            };



            const method = invoiceModalMode === "create" ? "POST" : "PUT";

            const res = await fetch("/api/super-admin/billing-ledger", {

                method,

                headers: { "Content-Type": "application/json" },

                body: JSON.stringify(payload)

            });



            const data = await res.json();

            if (data.success) {

                setBillingLogs(data.logs);

                showToast(

                    invoiceModalMode === "create"

                        ? "New invoice generated and permanently saved to Cloudflare R2!"

                        : "Invoice successfully updated on Cloudflare R2 & live PDF!",

                    "success"

                );

                setInvoiceModalOpen(false);

            } else {

                showToast(data.error || "Failed to save invoice", "error");

            }

        } catch (error: any) {

            showToast(error.message || "Failed to save invoice", "error");

        } finally {

            setIsSavingInvoice(false);

        }

    };



    const handleViewInvoicePDF = (log: any) => {

        const matchedTenant =
            tenants.find((t: any) => String(t._id || t.id || t.slug) === String(log.tenantId || "")) ||
            tenants.find((t: any) => t.name && log.tenantName && t.name.toLowerCase().trim() === String(log.tenantName).toLowerCase().trim()) ||
            null;

        const mergedCollegeDetails = {
            ...(log.collegeDetails || {}),
            ...(matchedTenant?.officialEmail ? { email: matchedTenant.officialEmail } : {}),
            ...(matchedTenant?.address ? { address: matchedTenant.address } : {}),
            ...(matchedTenant?.phone ? { phone: matchedTenant.phone } : {}),
            ...(matchedTenant?.contactName ? { contactName: matchedTenant.contactName } : {}),
            ...(matchedTenant?.contactPhone ? { contactPhone: matchedTenant.contactPhone } : {}),
            ...(matchedTenant?.gstin ? { gstin: matchedTenant.gstin } : {}),
            ...(matchedTenant?.campusCode ? { campusCode: matchedTenant.campusCode } : {}),
            ...(matchedTenant?.slug ? { tenantSlug: matchedTenant.slug } : {}),
            sequence: getExistingInvoiceSequence(billingLogs, log),
        };

        generateOfficialInvoicePDF(
            { ...log, collegeDetails: mergedCollegeDetails },
            mergedCollegeDetails
        );

    };



    const handleDeleteInvoice = async (id: string, tenantName: string) => {

        if (!confirm(`Are you sure you want to permanently delete this invoice for ${tenantName}? It will immediately be removed from the tenant portal.`)) {

            return;

        }



        setIsDeletingInvoiceId(id);

        try {

            const res = await fetch(`/api/super-admin/billing-ledger?id=${encodeURIComponent(id)}`, {

                method: "DELETE"

            });

            const data = await res.json();

            if (data.success) {

                setBillingLogs(data.logs);

                showToast("Invoice permanently removed from ledger & tenant view", "success");

            } else {

                showToast(data.error || "Failed to delete invoice", "error");

            }

        } catch (error: any) {

            showToast(error.message || "Failed to delete invoice", "error");

        } finally {

            setIsDeletingInvoiceId(null);

        }

    };



    const checkTenantDns = async (slug: string, isManual = false) => {

        const currentHost = typeof window !== 'undefined' ? window.location.hostname : "hosteleaze.com";

        const domain = currentHost.includes("localhost") ? "localhost" : "hosteleaze.com";

        setDnsStatus(prev => ({ ...prev, [slug]: 'checking' }));

        try {

            const res = await fetch("/api/super-admin/tenants/dns", {

                method: "POST",

                headers: { "Content-Type": "application/json" },

                body: JSON.stringify({ domain })

            });

            const data = await res.json();

            if (data.resolved) {

                setDnsStatus(prev => ({ ...prev, [slug]: 'resolved' }));

                if (isManual) {

                    showToast(`Domain & Node operational for ${slug} (${getTenantDisplayUrl(slug)})`, "success");

                }

            } else {

                setDnsStatus(prev => ({ ...prev, [slug]: 'pending' }));

                if (isManual) {

                    showToast(`DNS check failed for ${slug}`, "error");

                }

            }

        } catch (error: any) {

            setDnsStatus(prev => ({ ...prev, [slug]: 'pending' }));

            if (isManual) {

                showToast(`DNS check error: ${error?.message || "Unknown error"}`, "error");

            }

        }

    };



    useEffect(() => {

        if (tenants.length > 0) {

            tenants.forEach(tenant => {

                if (!dnsStatus[tenant.slug]) {

                    checkTenantDns(tenant.slug);

                }

            });

        }

    }, [tenants]);



    useEffect(() => {

        if (editingTenant) {

            const count = editingTenant.studentCount || 0;

            const price = paymentSettings.pricePerStudentPerMonth || 30;

            const calculatedYearly = count * price * 12;



            setModalBillingType("Verified Payment");

            setModalAmount(calculatedYearly > 0 ? String(calculatedYearly) : "");

            setModalUtr(editingTenant.renewalUtr || "");

            setModalBillingPeriod("1 Year");

            setModalRemarks("");

            setRecordBillingEntry(editingTenant.subscriptionStatus !== 'active');

        }

    }, [editingTenant, paymentSettings]);



    useEffect(() => {

        setIsMounted(true);

        fetch("/api/super-admin/auth", { cache: "no-store" })

            .then((response) => response.json())

            .then((data) => {

                if (data.authenticated) setIsAuthorized(true);

                else localStorage.removeItem("superadmin_session");

                if (data.hasFaceEnrolled) setHasFaceEnrolled(true);

                if (data.isDesktopBound) setIsDesktopBound(true);

            })

            .catch(() => localStorage.removeItem("superadmin_session"));

    }, []);



    const getTenantDisplayUrl = (slug: string) => {

        if (!isMounted) return `www.hosteleaze.com?tenant=${slug}`;

        const hostname = window.location.hostname;

        if (hostname === "localhost") {

            return `localhost:3000?tenant=${slug}`;

        } else if (hostname.includes("hosteleaze.com")) {

            return `www.hosteleaze.com?tenant=${slug}`;

        } else {

            return `${window.location.host}/?tenant=${slug}`;

        }

    };



    const getTenantUrl = (slug: string) => {

        if (!isMounted) return `https://www.hosteleaze.com?tenant=${slug}`;

        const hostname = window.location.hostname;

        if (hostname === "localhost") {

            return `http://localhost:3000?tenant=${slug}`;

        } else if (hostname.includes("hosteleaze.com")) {

            return `https://www.hosteleaze.com?tenant=${slug}`;

        } else {

            return `${window.location.protocol}//${window.location.host}/?tenant=${slug}`;

        }

    };



    const [tenantsError, setTenantsError] = useState<string | null>(null);

    const fetchTenants = async (modeOverride?: "active" | "recycle" | "audit" | "billing" | "expired") => {

        try {

            setTenantsError(null);

            const activeMode = modeOverride ?? viewMode;

            const isExpiredView = activeMode === 'expired';

            const isRecycleView = activeMode === 'recycle';

            const res = await fetch(`/api/super-admin/tenants${isRecycleView ? '?deleted=true' : ''}`, { cache: 'no-store' });

            const data = await res.json().catch(() => null);

            if (!res.ok || !data?.success) {

                setTenantsError(data?.error || `Failed to load nodes (HTTP ${res.status})`);

                return;

            }

            if (data.success) {

                // Compute a health score (0–100) per tenant

                const tenantsWithHealth = data.tenants.map((t: any) => {

                    let score = 0;

                    // 30pts: subscription active

                    if (t.subscriptionStatus === 'active') score += 30;

                    else if (t.subscriptionStatus === 'trial') score += 15;

                    // 30pts: has students registered

                    if ((t.studentCount || 0) > 50) score += 30;

                    else if ((t.studentCount || 0) > 0) score += 15;

                    // 20pts: has contact details

                    if (t.contactName && t.contactPhone) score += 20;

                    // 10pts: is active/online

                    if (t.isActive) score += 10;

                    // 10pts: storage not critical (< 80% of 100MB)

                    if (!t.storageBytes || t.storageBytes < 80 * 1024 * 1024) score += 10;

                    return { ...t, healthScore: score };

                });

                // Filter for expired view

                const filtered = isExpiredView

                    ? tenantsWithHealth.filter((t: any) => t.subscriptionStatus === 'expired' && !t.isDeleted)

                    : tenantsWithHealth;

                setTenants(filtered);

                if (data.globalStats) {

                    setGlobalStats(data.globalStats);

                }

            }

        } catch (error: any) {

            console.error("Failed to fetch tenants", error);

            setTenantsError(error?.message || "Network error while loading nodes");

        } finally {

            setLoading(false);

        }

    };





    const fetchPaymentSettings = async () => {

        try {

            const res = await fetch('/api/super-admin/settings');

            const data = await res.json();

            if (data.success) {

                setPaymentSettings(prev => ({

                    ...prev,

                    ...data.settings,

                    razorpayKeyId: data.settings.razorpayKeyId || "",

                    razorpayKeySecret: data.settings.razorpayKeySecret || "",

                    pricePerStudentPerMonth: data.settings.pricePerStudentPerMonth || 30,

                    customQrCodeUrl: data.settings.customQrCodeUrl || "",

                    globalPushEnabled: data.settings.globalPushEnabled !== false,

                    parentCurfewAbsentEnabled: data.settings.parentCurfewAbsentEnabled !== false,

                    parentGateScanInOutEnabled: data.settings.parentGateScanInOutEnabled !== false,

                    wardenLeaveRequestEnabled: data.settings.wardenLeaveRequestEnabled !== false,

                    deanLeaveRequestEnabled: data.settings.deanLeaveRequestEnabled !== false,

                    studentLeaveDecisionEnabled: data.settings.studentLeaveDecisionEnabled !== false,

                    curfewStart: data.settings.curfewStart || "21:30",

                    curfewEnd: data.settings.curfewEnd || "22:30",

                    gracePeriodMinutes: data.settings.gracePeriodMinutes ?? 15,

                    parentConsentVideoUploadedEnabled: data.settings.parentConsentVideoUploadedEnabled !== false,

                    outingOverdueEnabled: data.settings.outingOverdueEnabled !== false,

                    paymentVerifiedEnabled: data.settings.paymentVerifiedEnabled !== false,

                    leaveDecisionEnabled: data.settings.leaveDecisionEnabled !== false,

                    outingGracePeriod: data.settings.outingGracePeriod ?? 30,

                    absoluteOutingCutoff: data.settings.absoluteOutingCutoff || "20:30",

                    enforceMandatoryPush: data.settings.enforceMandatoryPush === true

                }));

            }

        } catch (error) {

            console.error("Failed to fetch settings", error);

        }

    };



    const savePaymentSettings = async (e: React.FormEvent) => {

        e.preventDefault();

        setIsSavingPaymentSettings(true);

        try {

            const res = await fetch('/api/super-admin/settings', {

                method: 'POST',

                headers: { 'Content-Type': 'application/json' },

                body: JSON.stringify(paymentSettings)

            });

            const data = await res.json();

            if (data.success) {

                logAdminAction("UPDATE_PAYMENT_CONFIG", `Updated global payment configuration (Price/Student: $${paymentSettings.pricePerStudentPerMonth}, Razorpay: ${paymentSettings.enableRazorpay ? 'ENABLED' : 'DISABLED'})`);

                alert("Payment Settings updated successfully!");

                setShowPaymentSettingsModal(false);

            } else {

                alert("Failed to save settings: " + data.error);

            }

        } catch (error) {

            alert("Error saving settings");

        } finally {

            setIsSavingPaymentSettings(false);

        }

    };



    const saveNotificationSettings = async (e: React.FormEvent) => {

        e.preventDefault();

        setIsSavingNotificationSettings(true);

        try {

            const res = await fetch('/api/super-admin/settings', {

                method: 'POST',

                headers: { 'Content-Type': 'application/json' },

                body: JSON.stringify(paymentSettings)

            });

            const data = await res.json();

            if (data.success) {

                logAdminAction("UPDATE_NOTIFICATION_RULES", `Updated global notification rules and curfew scheduler settings`);

                alert("Notification & Scheduler Rules updated successfully!");

                setShowNotificationSettingsModal(false);

            } else {

                alert("Failed to save rules: " + data.error);

            }

        } catch (error) {

            alert("Error saving notification rules");

        } finally {

            setIsSavingNotificationSettings(false);

        }

    };



    const fetchMaintenanceSettings = async () => {

        try {

            const res = await fetch("/api/super-admin/maintenance");

            const data = await res.json();

            if (data.success) {

                setMaintenanceConfig({

                    enabled: Boolean(data.enabled),

                    message: data.message || "",

                    estimatedTime: data.estimatedTime || ""

                });

            }

        } catch (err) {

            console.error("Failed to fetch maintenance config", err);

        }

    };



    const handleSaveMaintenance = async (e?: React.FormEvent) => {

        if (e) e.preventDefault();

        setIsSavingMaintenance(true);

        try {

            const res = await fetch("/api/super-admin/maintenance", {

                method: "POST",

                headers: { "Content-Type": "application/json" },

                body: JSON.stringify(maintenanceConfig)

            });

            const data = await res.json();

            if (data.success) {

                showToast(

                    maintenanceConfig.enabled

                        ? "🚨 Platform-wide Maintenance Mode is now ACTIVE!"

                        : "✅ Maintenance Mode turned OFF. All services restored.",

                    "success"

                );

                setShowMaintenanceModal(false);

            } else {

                showToast(data.error || "Failed to update maintenance mode", "error");

            }

        } catch (err: any) {

            showToast("Error updating maintenance mode: " + err.message, "error");

        } finally {

            setIsSavingMaintenance(false);

        }

    };



    useEffect(() => {

        if (isAuthorized && isMounted) {

            fetchPaymentSettings();

            fetchMaintenanceSettings();

            fetchAuditLogs();

            fetchBillingLedger();

        }

    }, [isAuthorized, isMounted]);

    useEffect(() => {

        if (isAuthorized && isMounted && (viewMode === 'active' || viewMode === 'recycle' || viewMode === 'expired')) {

            setLoading(true);

            setTenants([]);

            fetchTenants(viewMode);

        }

    }, [isAuthorized, isMounted, viewMode]);

    useEffect(() => {

        // Auto-refresh stats every 30 seconds for live traffic when active tab is visible

        const interval = setInterval(() => {

            if (isAuthorized && isMounted && viewMode === 'active' && document.visibilityState === 'visible') {

                fetchTenants();

            }

        }, 30000);

        return () => clearInterval(interval);

    }, [isAuthorized, isMounted, viewMode]);



    const handleLogin = async (e: React.FormEvent) => {

        e.preventDefault();

        try {

            const deviceId = getDesktopDeviceId();

            const response = await fetch("/api/super-admin/auth", {

                method: "POST",

                headers: { "Content-Type": "application/json" },

                body: JSON.stringify({ 

                    password: password.trim(),

                    deviceId: deviceId

                }),

            });

            const data = await response.json();

            if (!response.ok) {

                throw new Error(data.error || "Invalid SuperAdmin Password");

            }

            setIsAuthorized(true);

            setIsDesktopBound(true);

            localStorage.setItem("superadmin_session", "true");

        } catch (error) {

            alert(error instanceof Error ? error.message : "Super admin authentication failed");

        }

    };



    const handleCreateTenant = async (e: React.FormEvent) => {

        e.preventDefault();

        setIsCreating(true);

        try {

            const res = await fetch("/api/super-admin/tenants", {

                method: "POST",

                headers: { "Content-Type": "application/json" },

                body: JSON.stringify(newTenant)

            });

            const data = await res.json();

            if (data.success) {

                logAdminAction("PROVISION_NODE", `Provisioned new university node '${data.tenant.slug}' (${data.tenant.name})`);

                setTenants([data.tenant, ...tenants]);

                setShowAddModal(false);

                setRegistrationSuccessData({

                    ...data.tenant,

                    defaultAdminPass: data.defaultAdminPass || null,

                    defaultDevPass: data.defaultDevPass || null,

                    note: "Set ADMIN_LOGIN_PASSWORD / DEVELOPER_LOGIN_PASSWORD in the server environment (never NEXT_PUBLIC_*)."

                });

                setNewTenant({ name: "", slug: "", adminEmail: "", contactName: "", contactPhone: "", subscriptionStatus: "trial", primaryColor: "#3b82f6" });

            } else {

                alert(data.error);

            }

        } catch (error) {

            alert("Registration failed");

        } finally {

            setIsCreating(false);

        }

    };



    const toggleTenantStatus = async (id: string, currentStatus: boolean) => {

        try {

            const res = await fetch("/api/super-admin/tenants", {

                method: "PATCH",

                headers: { "Content-Type": "application/json" },

                body: JSON.stringify({ id, is_active: !currentStatus })

            });

            const data = await res.json();

            if (data.success) {

                logAdminAction("TOGGLE_STATUS", `Toggled active state of university node ID: ${id} to ${!currentStatus ? 'ACTIVE' : 'DEACTIVE'}`);

                setTenants(tenants.map(t => t._id === id ? { ...t, isActive: !currentStatus } : t));

                alert(`University Node successfully ${!currentStatus ? 'activated' : 'deactivated'}.`);

            }

        } catch (error) {

            alert("Status update failed");

        }

    };



    const handleDeletePurge = async () => {

        if (!deletingTenant) return;

        

        const normalizedExpected = `DELETE ${deletingTenant.name.toUpperCase()}`.trim().replace(/\s+/g, ' ');

        const normalizedInput = deleteConfirmText.trim().toUpperCase().replace(/\s+/g, ' ');



        if (normalizedInput !== normalizedExpected) {

            alert("Confirmation text mismatch. Please type the name exactly as shown.");

            return;

        }



        setIsDeleting(true);

        try {

            const res = await fetch(`/api/super-admin/tenants?id=${deletingTenant._id}&purge=true`, { method: "DELETE" });

            const data = await res.json();

            if (data.success) {

                logAdminAction("DESTROY_PURGE_NODE", `Permanently destroyed university node '${deletingTenant.slug}' (${deletingTenant.name})`);

                setTenants(tenants.filter(t => t._id !== deletingTenant._id));

                setDeletingTenant(null);

                setDeleteConfirmText("");

                alert("University Node permanently destroyed and purged from disk.");

            } else {

                alert(`Purge failed: ${data.error || "Unknown error"}`);

            }

        } catch (error: any) {

            alert(`Purge failed: ${error.message}`);

        } finally {

            setIsDeleting(false);

        }

    };



    const handleSoftDelete = async (id: string) => {

        try {

            const res = await fetch(`/api/super-admin/tenants?id=${id}`, { method: "DELETE" });

            const data = await res.json();

            if (data.success) {

                const t = tenants.find(x => x._id === id);

                logAdminAction("SOFT_DELETE_NODE", `Moved university node '${t?.slug || id}' to Recycle Bin`);

                setTenants(tenants.filter(t => t._id !== id));

                alert("University Node successfully moved to the Recycle Bin.");

            }

        } catch (error) {

            alert("Soft-delete failed.");

        }

    };



    const handleRestore = async (id: string) => {

        try {

            const res = await fetch('/api/super-admin/tenants', {

                method: "POST",

                headers: { "Content-Type": "application/json" },

                body: JSON.stringify({ action: "restore", id })

            });

            const data = await res.json();

            if (data.success) {

                logAdminAction("RESTORE_NODE", `Restored university node ID: ${id} to active network`);

                alert("University Node successfully restored to the network.");

                fetchTenants();

            }

        } catch (error) {

            alert("Restoration failed.");

        }

    };



    const handleImpersonateAdmin = (slug: string) => {

        logAdminAction("IMPERSONATE_ADMIN", `Logged in to proxy console for tenant '${slug}'`);

        // Always open on the exact same origin/host/port so the authenticated hosteleaze-session cookie is preserved
        const impersonateUrl = `${window.location.protocol}//${window.location.host}/auth/impersonate?type=admin&token=BOSS_PROXY_${Date.now()}&tenant=${slug}`;

        window.open(impersonateUrl, "_blank");

    };



    const handleUpdateTenant = async (e: React.FormEvent) => {

        e.preventDefault();

        if (!editingTenant || isSavingTenant) return;

        setIsSavingTenant(true);

        try {

            const originalTenant = tenants.find((t) => t._id === editingTenant._id);
            const originalLogo = originalTenant?.logoUrl || originalTenant?.logo || null;
            const nextLogo = editingTenant.logoUrl || editingTenant.logo || null;

            const payload: Record<string, any> = {
                id: editingTenant._id,
                name: editingTenant.name,
                subscriptionStatus: editingTenant.subscriptionStatus,
                is_active: editingTenant.isActive,
                subscriptionEndDate: editingTenant.subscriptionEndDate || null,
                createdAt: editingTenant.createdAt || null,
                contactName: editingTenant.contactName,
                contactPhone: editingTenant.contactPhone,
                totalHostelars: editingTenant.totalHostelars,
                features: editingTenant.features,
                storageQuotaMb: editingTenant.storageQuotaMb || 100,
                customPricing: editingTenant.customPricing || null
            };

            // Only transmit logoUrl when actually changed/removed to avoid re-uploading large base64 strings
            if (nextLogo !== originalLogo) {
                payload.logoUrl = nextLogo;
            }

            const res = await fetch("/api/super-admin/tenants", {

                method: "PATCH",

                headers: { "Content-Type": "application/json" },

                body: JSON.stringify(payload)

            });

            const data = await res.json();

            if (data.success) {

                logAdminAction("CONFIGURE_NODE", `Updated settings and details for university node '${editingTenant.slug}'`);

                setTenants(prev => prev.map(t => t._id === editingTenant._id ? { ...t, ...data.tenant } : t));

                setEditingTenant(null);

                showToast("Campus configuration saved!", "success");

                if (recordBillingEntry && editingTenant.subscriptionStatus === 'active') {

                    await fetch("/api/super-admin/billing-ledger", {

                        method: "POST",

                        headers: { "Content-Type": "application/json" },

                        body: JSON.stringify({

                            tenantId: editingTenant._id,

                            tenantName: editingTenant.name,

                            amount: modalBillingType === 'Verified Payment' ? Number(modalAmount) || 0 : 0,

                            utr: modalBillingType === 'Verified Payment' ? modalUtr : "",

                            billingType: modalBillingType,

                            billingPeriod: modalBillingPeriod,

                            remarks: modalRemarks || `Subscription Activated (${modalBillingType})`

                        })

                    });

                    fetchBillingLedger();

                }

            } else {

                showToast(data.error || "Failed to update campus configuration.", "error");

            }

        } catch (error: any) {

            showToast(error?.message || "Failed to update campus configuration.", "error");

        } finally {

            setIsSavingTenant(false);

        }

    };



    const handleCalculateStorage = async (tenantId: string) => {

        setCalculatingStorageFor(tenantId);

        try {

            const res = await fetch("/api/super-admin/tenants/storage", {

                method: "POST",

                headers: { "Content-Type": "application/json" },

                body: JSON.stringify({ tenantId })

            });

            const data = await res.json();

            if (data.success) {

                const t = tenants.find(x => x._id === tenantId);

                logAdminAction("CALCULATE_STORAGE", `Recalculated exact storage sizes for '${t?.slug || tenantId}'`);

                setTenants(tenants.map(t => t._id === tenantId ? { ...t, storageBytes: data.storageBytes } : t));

            }

        } catch (error) {

            console.error(error);

        } finally {

            setCalculatingStorageFor(null);

        }

    };



    const handleBroadcast = async (e: React.FormEvent) => {

        e.preventDefault();

        setIsBroadcasting(true);

        try {

            const res = await fetch("/api/super-admin/broadcast", {

                method: "POST",

                headers: { "Content-Type": "application/json" },

                body: JSON.stringify({ message: broadcastMessage, type: broadcastType })

            });

            const data = await res.json();

            if (data.success) {

                logAdminAction("BROADCAST", broadcastMessage ? `Dispatched global platform broadcast alert (${broadcastType}): "${broadcastMessage}"` : "Cleared active global platform broadcast");

                alert(broadcastMessage ? "Broadcast sent successfully!" : "Broadcast cleared.");

                setShowBroadcastModal(false);

                setBroadcastMessage("");

            }

        } catch (error) {

            alert("Failed to send broadcast.");

        } finally {

            setIsBroadcasting(false);

        }

    };



    // ⚡ Manual Mobile Pull-to-Refresh for Super Admin

    // NOTE: Hooks MUST be above all conditional early returns (Rules of Hooks)

    const handleManualPullRefresh = useCallback(async () => {

        try {

            await Promise.allSettled([

                fetchTenants(),

                fetchAuditLogs(),

                fetchPaymentSettings(),

                fetchMaintenanceSettings(),

                fetchBillingLedger()

            ]);

            showToast("Boss Control updated from server ✔️", "info", { duration: 2000 });

        } catch (err) {

            console.error("Super Admin pull refresh error:", err);

        }

    // eslint-disable-next-line react-hooks/exhaustive-deps

    }, []);



    const { touchHandlers: superAdminTouchHandlers, PullIndicator: SuperAdminPullIndicator } = usePullToRefresh({

        onRefresh: handleManualPullRefresh,

    });



    if (!isMounted) return null;



    if (!isAuthorized) {

        return (

            <div className="min-h-screen bg-[#050510] flex items-center justify-center p-6 bg-[radial-gradient(circle_at_top,_var(--tw-gradient-stops))] from-blue-900/20 via-black to-black">

                <div className="w-full max-w-md space-y-6 text-center animate-in fade-in zoom-in duration-500">

                    <div className="relative inline-block">

                        <div className="w-20 h-20 rounded-2xl overflow-hidden border border-blue-500/30 mx-auto shadow-2xl shadow-blue-500/20 bg-black flex items-center justify-center">

                            <img src="/uvw_logo.jpg" alt="UVW Logo" className="w-full h-full object-cover" />

                        </div>

                        <div className="absolute -top-2 -right-2 w-6 h-6 bg-red-500 rounded-full flex items-center justify-center border-4 border-[#050510] animate-pulse">

                            <div className="w-1.5 h-1.5 bg-white rounded-full"></div>

                        </div>

                    </div>



                    <div>

                        <p className="text-xs sm:text-sm font-black text-blue-400 uppercase tracking-widest mb-1.5">

                            Welcome Dr. Pankaj Dwivedi

                        </p>

                        <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tighter uppercase mb-1">Hosteleaze Boss Control</h1>

                        <p className="text-gray-400 text-xs font-bold tracking-widest uppercase">Biometric & Hardware Protected</p>

                    </div>



                    {/* Unified Security Access Card: Side-by-Side Action Buttons */}

                    <div className="p-4 sm:p-5 rounded-3xl bg-blue-950/20 border border-blue-500/30 shadow-2xl shadow-blue-500/10 text-center space-y-3.5">

                        <div className="flex items-center justify-center gap-2 text-blue-400 font-black text-xs uppercase tracking-wider">

                            <ScanFace className="w-4 h-4" />

                            <span>Boss Security Access</span>

                        </div>



                        {/* Side-by-Side Split Buttons */}

                        <div className="grid grid-cols-2 gap-2">

                            {/* Left Button: Scan Face */}

                            <button

                                type="button"

                                onClick={() => {

                                    setFaceModalMode("login");

                                    setShowFaceModal(true);

                                }}

                                className="w-full bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-black py-3 px-2 rounded-xl shadow-lg shadow-blue-600/30 uppercase tracking-wider text-[10px] sm:text-xs flex items-center justify-center gap-1.5 active:scale-95 transition-all cursor-pointer"

                            >

                                <ScanFace className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />

                                <span className="truncate">Scan Face to Open</span>

                            </button>



                            {/* Right Button: Unlock by Desktop */}

                            <button

                                type="button"

                                onClick={() => setShowDesktopPasswordForm(!showDesktopPasswordForm)}

                                className={`w-full py-3 px-2 rounded-xl font-black uppercase tracking-wider text-[10px] sm:text-xs flex items-center justify-center gap-1.5 active:scale-95 transition-all cursor-pointer border ${

                                    showDesktopPasswordForm

                                        ? 'bg-amber-500/20 text-amber-300 border-amber-500/40 shadow-md'

                                        : 'bg-white/5 hover:bg-white/10 text-gray-300 hover:text-white border-white/10'

                                }`}

                            >

                                <Laptop className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0 text-amber-400" />

                                <span className="truncate">Unlock by Desktop</span>

                            </button>

                        </div>



                        {/* Collapsible Master Password Form (Opens when 'Unlock by Desktop' is clicked) */}

                        {showDesktopPasswordForm && (

                            <form onSubmit={handleLogin} className="pt-3 border-t border-blue-500/20 space-y-3 animate-in fade-in duration-300">

                                <div className="flex items-center justify-between text-[10px] text-gray-400 font-bold uppercase tracking-wider px-1">

                                    <span className="flex items-center gap-1 text-amber-400 font-black">

                                        <Lock className="w-3 h-3" /> Master Password

                                    </span>

                                    <span className="text-[9px] px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/30 font-black">

                                        Desktop Only

                                    </span>

                                </div>

                                <div className="relative">

                                    <input

                                        type={showPassword ? "text" : "password"}

                                        value={password}

                                        onChange={(e) => setPassword(e.target.value)}

                                        autoCapitalize="none"

                                        autoCorrect="off"

                                        autoComplete="off"

                                        spellCheck={false}

                                        suppressHydrationWarning

                                        className="w-full bg-black/60 border border-white/15 p-3 pr-10 rounded-xl text-white font-bold text-center tracking-[0.3em] focus:ring-2 focus:ring-blue-500/40 outline-none transition-all placeholder:tracking-normal placeholder:font-medium placeholder:text-gray-500 text-xs sm:text-sm"

                                        placeholder="MASTER PASSWORD"

                                        autoFocus

                                    />

                                    <button

                                        type="button"

                                        onClick={() => setShowPassword(!showPassword)}

                                        className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-white transition-colors p-1"

                                        title={showPassword ? "Hide password" : "Show password"}

                                    >

                                        {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}

                                    </button>

                                </div>

                                <button 

                                    suppressHydrationWarning

                                    className="w-full bg-white/10 hover:bg-white/20 text-white font-black py-2.5 rounded-xl uppercase tracking-widest text-xs active:scale-95 transition-all cursor-pointer border border-white/10"

                                >

                                    Unlock via Desktop

                                </button>

                            </form>

                        )}

                    </div>



                    <p className="text-[10px] text-gray-500 uppercase font-black tracking-widest">

                        Restricted Access • Hosteleaze Boss Control

                    </p>

                </div>



                <BossFaceModal

                    isOpen={showFaceModal}

                    mode={faceModalMode}

                    onClose={() => setShowFaceModal(false)}

                    onSuccess={() => {

                        setShowFaceModal(false);

                        if (faceModalMode === "login") {

                            setIsAuthorized(true);

                            localStorage.setItem("superadmin_session", "true");

                        } else {

                            setHasFaceEnrolled(true);

                            showToast("Boss Face ID successfully enrolled!", "success");

                        }

                    }}

                />

            </div>

        );

    }



    return (

        <div className="min-h-screen bg-[#fcfcfd] flex flex-col font-sans relative overflow-x-hidden" {...superAdminTouchHandlers}>

            <SuperAdminPullIndicator />

            {/* Header */}

            <header className="bg-white/70 backdrop-blur-md border-b border-gray-100 flex flex-col sm:flex-row items-start sm:items-center justify-between px-3 sm:px-6 py-2.5 sm:py-3.5 sticky top-0 z-40 transition-shadow gap-2.5 sm:gap-0">

                <div className="flex items-center gap-2.5 sm:gap-3 w-full sm:w-auto">

                    <div className="w-8 h-8 sm:w-10 sm:h-10 bg-white rounded-lg sm:rounded-xl flex items-center justify-center shadow-md shadow-gray-200 shrink-0 overflow-hidden border border-gray-100">

                        <img src="/logo.jpeg" alt="Hosteleaze Logo" className="w-full h-full object-cover" />

                    </div>

                    <div className="min-w-0">

                        <h2 className="text-sm sm:text-base font-black text-gray-900 uppercase tracking-tight truncate">Hosteleaze Boss Control</h2>

                        <div className="flex items-center gap-1.5 sm:gap-2">

                            <div className="flex gap-0.5 shrink-0">

                                <span className="w-1 h-2 sm:w-1 sm:h-2.5 bg-blue-500 rounded-full animate-bounce"></span>

                                <span className="w-1 h-2 sm:w-1 sm:h-2.5 bg-blue-400 rounded-full animate-bounce delay-75"></span>

                                <span className="w-1 h-2 sm:w-1 sm:h-2.5 bg-blue-300 rounded-full animate-bounce delay-150"></span>

                            </div>

                            <span className="text-[7.5px] sm:text-[9px] text-gray-400 font-black uppercase tracking-wider sm:tracking-widest truncate">SuperAdmin Authorization Active</span>

                        </div>

                    </div>

                </div>



                <div className="grid grid-cols-2 sm:flex sm:flex-wrap sm:items-center gap-1.5 sm:gap-2 w-full sm:w-auto">

                    <div className="h-7 sm:h-11 px-2 sm:px-4 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-lg sm:rounded-xl flex items-center gap-1 sm:gap-1.5 text-[10px] sm:text-xs font-black uppercase tracking-wider sm:tracking-widest shadow-xs justify-center text-center w-full sm:w-auto">

                        <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-pulse shrink-0"></span>

                        <span>Pulse: {globalStats?.totalActiveTraffic || 0} <span className="text-[8.5px] sm:text-[8px] font-bold opacity-60 italic">Att/M</span></span>

                    </div>



                    <button

                        type="button"

                        onClick={() => {

                            setFaceModalMode("enroll");

                            setShowFaceModal(true);

                        }}

                        className={`h-7 sm:h-11 px-2.5 sm:px-4 rounded-lg sm:rounded-xl flex items-center justify-center text-center gap-1.5 text-[10px] sm:text-xs font-black uppercase tracking-wider sm:tracking-widest shadow-xs transition-all cursor-pointer w-full sm:w-auto ${

                            hasFaceEnrolled 

                                ? "bg-blue-50 text-blue-700 border border-blue-200 hover:bg-blue-100" 

                                : "bg-amber-50 text-amber-700 border border-amber-200 hover:bg-amber-100 animate-pulse"

                        }`}

                        title="Enroll or Update Boss Face ID"

                    >

                        <ScanFace className="w-3.5 h-3.5 shrink-0" />

                        <span>{hasFaceEnrolled ? "Boss Face Active" : "Enroll Face ID"}</span>

                    </button>

                    {isDesktopBound && (

                        <button

                            type="button"

                            onClick={async () => {

                                const confirmReset = confirm("Unbind this desktop? After unbinding, the next laptop/desktop to log in with the password will become the authorized device.");

                                if (!confirmReset) return;

                                try {

                                    const res = await fetch("/api/super-admin/auth", { method: "DELETE" });

                                    const d = await res.json();

                                    if (res.ok) {

                                        setIsDesktopBound(false);

                                        localStorage.removeItem("boss_desktop_device_id");

                                        showToast("Desktop unbound. Next desktop password login will rebind.", "success");

                                    } else {

                                        showToast(d.error || "Failed to unbind desktop", "error");

                                    }

                                } catch {

                                    showToast("Failed to unbind desktop", "error");

                                }

                            }}

                            className="h-7 sm:h-11 px-2.5 sm:px-4 rounded-lg sm:rounded-xl flex items-center justify-center text-center gap-1.5 text-[10px] sm:text-xs font-black uppercase tracking-wider sm:tracking-widest bg-slate-50 text-slate-700 border border-slate-200 hover:bg-slate-100 transition-all cursor-pointer shadow-xs w-full sm:w-auto"

                            title="Click to unbind or change authorized laptop"

                        >

                            <Laptop className="w-3.5 h-3.5 shrink-0 text-emerald-600" />

                            <span>Laptop Bound</span>

                        </button>

                    )}

                    {/* Obsolete buttons (LiveDbSwitch, SyncDbButton, GenerateEmbeddingsButton, Migration) removed for clean production header */}



                    <button

                        onClick={() => {

                            fetch("/api/auth/session", { method: "DELETE", keepalive: true }).catch(() => {});

                            localStorage.removeItem("superadmin_session");

                            setIsAuthorized(false);

                        }}

                        className="h-7 sm:h-11 px-2 sm:px-4 bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200/50 rounded-lg sm:rounded-xl font-black flex items-center gap-1 sm:gap-1.5 transition-all active:scale-95 text-[10px] sm:text-xs uppercase tracking-wider sm:tracking-widest justify-center text-center w-full sm:w-auto"

                    >

                        <LogOut className="w-2.5 h-2.5 sm:w-3.5 sm:h-3.5 text-rose-500" />

                        <span>Log Out</span>

                    </button>



                    <button

                        onClick={() => setShowAddModal(true)}

                        className="h-8 sm:h-11 col-span-2 sm:col-auto px-3 sm:px-6 bg-blue-600 hover:bg-blue-700 text-white rounded-lg sm:rounded-xl font-black flex items-center gap-1.5 transition-all shadow-md shadow-blue-500/20 active:scale-95 text-[11px] sm:text-xs uppercase tracking-wider sm:tracking-widest justify-center text-center w-full sm:w-auto"

                    >

                        <Plus className="w-3 h-3 sm:w-4 sm:h-4" />

                        <span className="whitespace-nowrap">Provision Node</span>

                    </button>

                </div>

            </header>



            {/* ⚠️ EXPIRED TENANTS ALERT BANNER */}

            {showExpiredAlert && (() => {

                const expiredCount = tenants.filter(t => t.subscriptionStatus === 'expired' && !t.isDeleted).length;

                if (expiredCount === 0) return null;

                return (

                    <div className="mx-4 sm:mx-8 mt-4 bg-gradient-to-r from-rose-500 to-red-600 text-white px-4 py-3 rounded-2xl flex items-center justify-between gap-3 shadow-lg shadow-rose-200 animate-in slide-in-from-top">

                        <div className="flex items-center gap-3">

                            <div className="w-8 h-8 rounded-xl bg-white/20 flex items-center justify-center shrink-0">

                                <AlertCircle className="w-4 h-4 text-white" />

                            </div>

                            <div>

                                <p className="text-xs font-black uppercase tracking-widest">

                                    ⚠️ {expiredCount} Tenant{expiredCount > 1 ? 's' : ''} with Expired Subscription

                                </p>

                                <p className="text-[10px] text-rose-100 font-medium">

                                    These institutions may have lost access. Review and renew their subscriptions.

                                </p>

                            </div>

                        </div>

                        <div className="flex items-center gap-2 shrink-0">

                            <button

                                onClick={() => setViewMode('expired')}

                                className="px-3 py-1.5 bg-white text-rose-600 rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-rose-50 transition-all"

                            >

                                View All

                            </button>

                            <button

                                onClick={() => setShowExpiredAlert(false)}

                                className="w-6 h-6 rounded-lg bg-white/20 hover:bg-white/30 flex items-center justify-center text-white text-xs font-black transition-all"

                            >✕</button>

                        </div>

                    </div>

                );

            })()}



            <div className="px-3 sm:px-6 pt-3 sm:pt-5">

                <div className="grid grid-cols-6 lg:grid-cols-5 gap-1.5 sm:gap-3.5">

                    {[

                        { icon: Users, label: "Total Students", value: tenants.reduce((acc, t) => acc + (t.studentCount || 0), 0), sub: "Across nodes", trend: "+12.4%", color: "blue" },

                        { icon: Zap, label: "Active Nodes", value: globalStats?.revenueSummary?.active || 0, sub: "Subscribed", trend: "Stable", color: "amber" },

                        { icon: TrendingUp, label: "Trial Nodes", value: globalStats?.revenueSummary?.trial || 0, sub: "Evaluation", trend: "Future", color: "indigo" },

                        { 

                            icon: CreditCard, 

                            label: "Projected MRR", 

                            value: `₹${(tenants.filter(t => t.subscriptionStatus === 'active' && !t.isDeleted).reduce((acc, t) => acc + (t.studentCount || 0), 0) * (paymentSettings.pricePerStudentPerMonth || 30)).toLocaleString("en-IN")}`, 

                            sub: `₹${paymentSettings.pricePerStudentPerMonth || 30}/student monthly rate`, 

                            trend: "Expected", 

                            color: "emerald" 

                        },

                        {

                            icon: Database,

                            label: "Total Storage",

                            value: `${(tenants.reduce((acc, t) => acc + (t.storageBytes || 0), 0) / (1024 * 1024)).toFixed(2)} MB`,

                            sub: "Global disk usage",

                            trend: `${((tenants.reduce((acc, t) => acc + (t.storageBytes || 0), 0) / (10 * 1024 * 1024 * 1024)) * 100).toFixed(2)}% of 10GB`,

                            color: "purple"

                        }

                    ].map((stat, i) => (

                        <div key={i} className={`bg-white p-1.5 sm:p-4 rounded-xl border-2 border-dotted border-blue-400 hover:border-blue-600 shadow-2xs hover:shadow-xl hover:shadow-blue-500/10 transition-all duration-500 group ${

                            i < 3 ? 'col-span-2 lg:col-span-1' : 'col-span-3 lg:col-span-1'

                        }`}>

                            {/* Mobile Layout: Number & Trend Badge Straight Inline */}

                            <div className="sm:hidden w-full">

                                <div className="flex items-center justify-between gap-1 w-full">

                                    <div className="flex items-center gap-1.5 min-w-0">

                                        <div className={`w-5.5 h-5.5 rounded-md flex items-center justify-center bg-${stat.color}-50 text-${stat.color}-600 shrink-0`}>

                                            <stat.icon className="w-3 h-3" />

                                        </div>

                                        <h3 className="text-xs font-black text-gray-900 leading-none tracking-tight truncate">{stat.value}</h3>

                                    </div>

                                    {/* Trend Badge: Straight in line with number */}

                                    <div className={`text-[6.5px] font-black px-1 py-0.5 rounded-md bg-${stat.color}-50 text-${stat.color}-600 uppercase tracking-tighter leading-none shrink-0`}>

                                        {stat.trend}

                                    </div>

                                </div>

                                <p className="text-[6.5px] text-gray-400 font-bold uppercase tracking-wider truncate mt-1">{stat.label}</p>

                            </div>



                            {/* Desktop Layout: Standard Balanced Card */}

                            <div className="hidden sm:block w-full">

                                <div className="flex justify-between items-center mb-2.5">

                                    <div className={`w-9 h-9 rounded-xl flex items-center justify-center bg-${stat.color}-50 text-${stat.color}-600 group-hover:bg-${stat.color}-600 group-hover:text-white transition-colors`}>

                                        <stat.icon className="w-4.5 h-4.5" />

                                    </div>

                                    <div className={`text-[9px] font-black px-2 py-0.5 rounded-lg bg-${stat.color}-50 text-${stat.color}-600 uppercase tracking-tighter leading-none`}>

                                        {stat.trend}

                                    </div>

                                </div>

                                <div>

                                    <h3 className="text-xl font-black text-gray-900 leading-tight tracking-tight truncate">{stat.value}</h3>

                                    <p className="text-[9px] text-gray-400 font-bold uppercase tracking-widest mt-0.5">{stat.label}</p>

                                    <p className="text-[8.5px] text-gray-300 font-medium italic mt-1 truncate">{stat.sub}</p>

                                </div>

                            </div>

                        </div>

                    ))}

                </div>

            </div>



            {/* Main Content Area */}

            <main className="px-3 sm:px-6 py-2 sm:py-5 grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-6">

                

                {/* View Switcher & Header */}

                <div className="lg:col-span-12 flex flex-col md:flex-row md:items-center justify-between gap-2.5 sm:gap-3 mb-2 sm:mb-5 mt-2 sm:mt-6 border-t border-gray-100 pt-3 sm:pt-5">

                    <div className="flex items-center gap-2 shrink-0">

                        <Activity className="w-4 h-4 text-blue-600 shrink-0" />

                        <h2 className="text-base sm:text-sm font-black text-gray-900 uppercase tracking-tight whitespace-nowrap">Infrastructure Control</h2>

                    </div>



                    <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-1.5 sm:gap-1 bg-gray-100 p-1.5 rounded-xl sm:rounded-2xl border border-gray-200 w-full sm:w-auto">

                        {/* Line 1 on Mobile: Config Actions */}

                        <div className="grid grid-cols-4 sm:flex sm:items-center gap-1 sm:gap-1 w-full sm:w-auto">

                            <button 

                                onClick={() => setShowPaymentSettingsModal(true)}

                                className="px-1.5 sm:px-4 py-1.5 sm:py-2 rounded-lg sm:rounded-xl text-[8.5px] sm:text-[10px] font-black uppercase tracking-tight sm:tracking-widest transition-all bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-200/80 flex items-center justify-center gap-1 whitespace-nowrap active:scale-95 shadow-xs w-full sm:w-auto"

                            >

                                <CreditCard className="w-2.5 h-2.5 sm:w-3.5 sm:h-3.5 shrink-0 text-emerald-600" />

                                <span className="hidden sm:inline">Payment Config</span>

                                <span className="sm:hidden">Payment</span>

                            </button>

                            <button 

                                onClick={() => setShowNotificationSettingsModal(true)}

                                className="px-1.5 sm:px-4 py-1.5 sm:py-2 rounded-lg sm:rounded-xl text-[8.5px] sm:text-[10px] font-black uppercase tracking-tight sm:tracking-widest transition-all bg-amber-50 text-amber-800 hover:bg-amber-100 border border-amber-200/80 flex items-center justify-center gap-1 whitespace-nowrap active:scale-95 shadow-xs w-full sm:w-auto"

                            >

                                <Bell className="w-2.5 h-2.5 sm:w-3.5 sm:h-3.5 shrink-0 text-amber-600" />

                                <span className="hidden sm:inline">Rules & Alerts</span>

                                <span className="sm:hidden">Rules</span>

                            </button>

                            <button 

                                onClick={() => setShowBroadcastModal(true)}

                                className="px-1.5 sm:px-4 py-1.5 sm:py-2 rounded-lg sm:rounded-xl text-[8.5px] sm:text-[10px] font-black uppercase tracking-tight sm:tracking-widest transition-all bg-indigo-50 text-indigo-700 hover:bg-indigo-100 border border-indigo-200/80 flex items-center justify-center gap-1 whitespace-nowrap active:scale-95 shadow-xs w-full sm:w-auto"

                            >

                                <ArrowUpRight className="w-2.5 h-2.5 sm:w-3.5 sm:h-3.5 shrink-0 text-indigo-600" />

                                <span className="hidden sm:inline">Global Alert</span>

                                <span className="sm:hidden">Broadcast</span>

                            </button>

                            <button 

                                onClick={() => setShowMaintenanceModal(true)}

                                className={`px-1.5 sm:px-3.5 py-1.5 sm:py-2 rounded-lg sm:rounded-xl text-[8.5px] sm:text-[10px] font-black uppercase tracking-tight sm:tracking-widest transition-all border flex items-center justify-center gap-1 whitespace-nowrap active:scale-95 shadow-xs w-full sm:w-auto ${

                                    maintenanceConfig.enabled

                                        ? 'bg-rose-50 text-rose-700 hover:bg-rose-100 border-rose-300 ring-2 ring-rose-500/30 animate-pulse'

                                        : 'bg-slate-50 text-slate-700 hover:bg-slate-100 border-slate-200'

                                }`}

                                title="Master Platform Maintenance Switch"

                            >

                                <Wrench className={`w-2.5 h-2.5 sm:w-3.5 sm:h-3.5 shrink-0 ${maintenanceConfig.enabled ? 'text-rose-600' : 'text-slate-500'}`} />

                                <span className="hidden sm:inline">Maintenance: {maintenanceConfig.enabled ? 'ACTIVE' : 'OFF'}</span>

                                <span className="sm:hidden">{maintenanceConfig.enabled ? 'Maint: ON' : 'Maint: OFF'}</span>

                            </button>

                        </div>



                        <div className="hidden sm:block w-px h-5 bg-gray-300 shrink-0 mx-0.5"></div>



                        {/* Line 2 on Mobile: View Switcher Tabs (Non-scrollable, all 5 visible) */}

                        <div className="grid grid-cols-5 sm:flex sm:items-center gap-1 w-full sm:w-auto bg-gray-200/50 sm:bg-transparent p-0.5 sm:p-0 rounded-lg sm:rounded-none">

                            <button 

                                onClick={() => setViewMode('active')}

                                className={`px-1 sm:px-4 py-1.5 sm:py-2 rounded-md sm:rounded-xl text-[9.5px] sm:text-[10px] font-black uppercase tracking-tight sm:tracking-widest transition-all whitespace-nowrap text-center ${viewMode === 'active' ? 'bg-white text-blue-600 shadow-xs border border-gray-200' : 'text-gray-500 hover:text-gray-700'}`}

                            >

                                <span className="sm:hidden">Active</span>

                                <span className="hidden sm:inline">Active Nodes</span>

                            </button>

                            <button 

                                onClick={() => setViewMode('recycle')}

                                className={`px-1 sm:px-4 py-1.5 sm:py-2 rounded-md sm:rounded-xl text-[9.5px] sm:text-[10px] font-black uppercase tracking-tight sm:tracking-widest transition-all whitespace-nowrap text-center ${viewMode === 'recycle' ? 'bg-white text-red-600 shadow-xs border border-gray-200' : 'text-gray-500 hover:text-red-500'}`}

                            >

                                <span className="sm:hidden">Trash</span>

                                <span className="hidden sm:inline">Recycle Bin</span>

                            </button>

                            <button 

                                onClick={() => setViewMode('audit')}

                                className={`px-1 sm:px-4 py-1.5 sm:py-2 rounded-md sm:rounded-xl text-[9.5px] sm:text-[10px] font-black uppercase tracking-tight sm:tracking-widest transition-all whitespace-nowrap text-center ${viewMode === 'audit' ? 'bg-white text-purple-600 shadow-xs border border-gray-200' : 'text-gray-500 hover:text-purple-500'}`}

                            >

                                <span className="sm:hidden">Audit</span>

                                <span className="hidden sm:inline">Audit Logs</span>

                            </button>

                            <button 

                                onClick={() => setViewMode('billing')}

                                className={`px-1 sm:px-4 py-1.5 sm:py-2 rounded-md sm:rounded-xl text-[9.5px] sm:text-[10px] font-black uppercase tracking-tight sm:tracking-widest transition-all whitespace-nowrap text-center ${viewMode === 'billing' ? 'bg-white text-emerald-600 shadow-xs border border-gray-200' : 'text-gray-500 hover:text-emerald-500'}`}

                            >

                                <span className="sm:hidden">Billing</span>

                                <span className="hidden sm:inline">Billing Ledger</span>

                            </button>

                            <button 

                                onClick={() => setViewMode('expired')}

                                className={`px-1 sm:px-4 py-1.5 sm:py-2 rounded-md sm:rounded-xl text-[9.5px] sm:text-[10px] font-black uppercase tracking-tight sm:tracking-widest transition-all whitespace-nowrap flex items-center justify-center gap-0.5 sm:gap-1 ${viewMode === 'expired' ? 'bg-white text-rose-600 shadow-xs border border-gray-200' : 'text-gray-500 hover:text-rose-500'}`}

                            >

                                {globalStats?.revenueSummary?.expired > 0 && viewMode !== 'expired' && (

                                    <span className="w-3 h-3 sm:w-4 sm:h-4 rounded-full bg-rose-500 text-white text-[7.5px] sm:text-[7px] font-black flex items-center justify-center shrink-0">{globalStats.revenueSummary.expired}</span>

                                )}

                                <span>Expired</span>

                            </button>

                        </div>

                    </div>

                </div>



                <div className="lg:col-span-12 space-y-3 sm:space-y-5">

                    {(() => {
                        const q = campusSearchQuery.trim().toLowerCase();
                        const filteredTenants = !q
                            ? tenants
                            : tenants.filter((t) =>
                                  [
                                      t.campusCode || "",
                                      t.name || "",
                                      t.slug || "",
                                      t.officialEmail || "",
                                      t.adminEmail || "",
                                      t.contactName || "",
                                      t.contactPhone || "",
                                  ].some((f) => f.toLowerCase().includes(q))
                              );
                        const isTenantListMode = viewMode !== "billing" && viewMode !== "audit";
                        const desktopBadgeText =
                            viewMode === "active"
                                ? q
                                    ? `Active Nodes: ${filteredTenants.length}/${tenants.length}`
                                    : `Total Active Nodes: ${tenants.length}`
                                : viewMode === "recycle"
                                ? q
                                    ? `Deleted Nodes: ${filteredTenants.length}/${tenants.length}`
                                    : `Deleted Nodes: ${tenants.length}`
                                : viewMode === "audit"
                                ? `Audit Records: ${auditLogs.length}`
                                : viewMode === "expired"
                                ? q
                                    ? `Expired Nodes: ${filteredTenants.length}/${tenants.length}`
                                    : `Expired Nodes: ${tenants.length}`
                                : `Ledger Transactions: ${billingLogs.length}`;
                        const mobileBadgeText =
                            viewMode === "active"
                                ? q
                                    ? `Active Nodes: ${filteredTenants.length}/${tenants.length}`
                                    : `Active Nodes: ${tenants.length}`
                                : viewMode === "recycle"
                                ? `Deleted Nodes: ${q ? `${filteredTenants.length}/${tenants.length}` : tenants.length}`
                                : viewMode === "audit"
                                ? `Audit Records: ${auditLogs.length}`
                                : viewMode === "expired"
                                ? `Expired Nodes: ${q ? `${filteredTenants.length}/${tenants.length}` : tenants.length}`
                                : `Ledger: ${billingLogs.length}`;

                        return (
                            <>
                                <div className="flex items-center justify-between gap-2 sm:gap-3">

                                    <div className="flex items-center gap-2 sm:gap-3 min-w-0">

                                        {/* Desktop: Section Title */}
                                        <p className="hidden sm:block text-[10px] font-black text-gray-400 uppercase tracking-[0.2em] whitespace-nowrap">

                                            {viewMode === 'active' ? 'Operational Hub' : viewMode === 'recycle' ? 'Trash Registry' : viewMode === 'audit' ? 'HQ Security Logs' : viewMode === 'expired' ? '⚠️ Expired Subscriptions' : 'Subscription Billing Ledger'}

                                        </p>

                                        {/* Mobile: Active Nodes badge moved to left (no Operational Hub, no Total) */}
                                        <div className="sm:hidden px-2 py-1 bg-white rounded-md border border-gray-100 text-[9.5px] font-black text-gray-500 uppercase tracking-wider whitespace-nowrap shrink-0">

                                            {mobileBadgeText}

                                        </div>

                                    </div>

                                    <div className="flex items-center gap-2 min-w-0 shrink-0">

                                        {isTenantListMode && (
                                            <div className="relative flex items-center w-[155px] sm:w-56">
                                                <Search className="w-3 h-3 text-gray-400 absolute left-2.5 pointer-events-none shrink-0" />
                                                <input
                                                    type="text"
                                                    value={campusSearchQuery}
                                                    onChange={(e) => setCampusSearchQuery(e.target.value)}
                                                    placeholder="Search Campus"
                                                    aria-label="Search Campus"
                                                    className="w-full h-7 sm:h-7.5 pl-7 pr-6 bg-white border border-gray-200 rounded-lg text-[10.5px] sm:text-xs font-semibold text-gray-800 placeholder:text-gray-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15 outline-none transition-all"
                                                />
                                                {campusSearchQuery && (
                                                    <button
                                                        type="button"
                                                        onClick={() => setCampusSearchQuery("")}
                                                        title="Clear search"
                                                        className="absolute right-1.5 p-0.5 text-gray-400 hover:text-gray-700 cursor-pointer"
                                                    >
                                                        <X className="w-3 h-3" />
                                                    </button>
                                                )}
                                            </div>
                                        )}

                                        {/* Desktop: Node Count Badge */}
                                        <div className="hidden sm:block px-3 py-1 bg-white rounded-lg border border-gray-100 text-[9px] font-black text-gray-400 uppercase tracking-widest whitespace-nowrap shrink-0">

                                            {desktopBadgeText}

                                        </div>

                                    </div>

                                </div>

                                <div className="w-full">

                        {viewMode === 'billing' || viewMode === 'audit' ? (
                            <SuperAdminBillingAndAuditViews
                                viewMode={viewMode}
                                billingLogs={billingLogs}
                                loadingBilling={loadingBilling}
                                fetchBillingLedger={fetchBillingLedger}
                                handleRetrieveAllInvoicesFromR2={handleRetrieveAllInvoicesFromR2}
                                isRetrievingR2={isRetrievingR2}
                                handleOpenCreateInvoiceModal={handleOpenCreateInvoiceModal}
                                handleOpenEditInvoiceModal={handleOpenEditInvoiceModal}
                                handleViewInvoicePDF={handleViewInvoicePDF}
                                handleDeleteInvoice={handleDeleteInvoice}
                                isDeletingInvoiceId={isDeletingInvoiceId}
                                handleMoveRow={handleMoveRow}
                                handleQuickSort={handleQuickSort}
                                isReorderingLedger={isReorderingLedger}
                                auditLogs={auditLogs}
                                loadingLogs={loadingLogs}
                                fetchAuditLogs={fetchAuditLogs}
                                selectedAuditTimestamps={selectedAuditTimestamps}
                                handleSelectAllAuditLogs={handleSelectAllAuditLogs}
                                handleToggleAuditLog={handleToggleAuditLog}
                                handleDeleteSelectedAuditLogs={handleDeleteSelectedAuditLogs}
                                handleClearAllAuditLogs={handleClearAllAuditLogs}
                                isDeletingLogs={isDeletingLogs}
                            />
                        ) : (

                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-6">

                                {loading ? (

                                    <div className="col-span-full bg-white p-8 sm:p-12 rounded-2xl sm:rounded-[32px] border border-gray-100 text-center flex flex-col items-center gap-4">

                                         <div className="w-10 h-10 sm:w-12 sm:h-12 border-4 border-gray-100 border-t-blue-600 rounded-full animate-spin"></div>

                                         <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Syncing Nodes...</p>

                                    </div>

                                ) : tenantsError ? (

                                    <div className="col-span-full bg-white p-6 sm:p-8 rounded-2xl sm:rounded-[32px] border border-rose-100 text-center flex flex-col items-center gap-3">

                                        <p className="text-rose-600 text-xs font-bold">{tenantsError}</p>

                                        <button

                                            onClick={() => { setLoading(true); fetchTenants(viewMode); }}

                                            className="px-4 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-600 text-[10px] font-black uppercase tracking-widest transition-all"

                                        >

                                            Retry

                                        </button>

                                    </div>

                                ) : tenants.length === 0 ? (

                                    <div className="col-span-full bg-white p-6 sm:p-8 rounded-2xl sm:rounded-[32px] border border-gray-100 text-center flex flex-col items-center gap-3">

                                        <Globe className="w-8 h-8 text-gray-200 mx-auto" />

                                        <p className="text-gray-400 text-[10px] italic font-bold">
                                            {viewMode === 'recycle' ? 'Recycle Bin is empty.' : viewMode === 'expired' ? 'No expired nodes found.' : 'No global nodes provisioned yet.'}
                                        </p>

                                    </div>

                                ) : filteredTenants.length === 0 ? (

                                    <div className="col-span-full bg-white p-6 sm:p-8 rounded-2xl border border-gray-100 text-center flex flex-col items-center gap-2.5">

                                        <Search className="w-7 h-7 text-gray-200 mx-auto" />

                                        <p className="text-gray-500 text-xs font-bold">
                                            No campuses match &ldquo;{campusSearchQuery.trim()}&rdquo;
                                        </p>

                                        <button
                                            type="button"
                                            onClick={() => setCampusSearchQuery("")}
                                            className="px-3 py-1 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-600 text-[10px] font-bold transition-colors cursor-pointer"
                                        >
                                            Clear search
                                        </button>

                                    </div>

                                ) : filteredTenants.map((tenant) => {

                                    const selId = tenant._id;

                                    const selSlug = tenant.slug?.toLowerCase();

                                    const selName = tenant.name?.toLowerCase().trim();

                                    const tenantBillingCount = billingLogs.filter(log => {

                                        if (log.tenantId && selId && log.tenantId === selId) return true;

                                        if (log.tenantSlug && selSlug && log.tenantSlug.toLowerCase() === selSlug) return true;

                                        if (log.tenantName && selName) {

                                            const logName = log.tenantName.toLowerCase().trim();

                                            if (logName === selName || logName.includes(selName) || selName.includes(logName)) return true;

                                        }

                                        return false;

                                    }).length;



                                    return (

                                    <div key={tenant._id} className="bg-white rounded-xl sm:rounded-xl p-2.5 sm:px-3 sm:py-3.5 shadow-xs sm:shadow-sm border-2 border-dotted border-blue-400 hover:border-blue-600 hover:shadow-2xl hover:shadow-blue-500/10 hover:-translate-y-1 transition-all duration-300 flex flex-col group">

                                        <div className="flex items-start gap-1.5 sm:gap-2 min-w-0 w-full">

                                                {(tenant.logoUrl || tenant.logo) && (

                                                    <div className="w-5 h-5 sm:w-5.5 sm:h-5.5 rounded-md bg-slate-100 border border-slate-200 overflow-hidden shrink-0 flex items-center justify-center p-0.5 mt-0.5">

                                                        <img src={tenant.logoUrl || tenant.logo || ""} alt={tenant.name} className="w-full h-full object-contain" />

                                                    </div>

                                                )}

                                                <div className="flex flex-col min-w-0 flex-1">

                                                    {/* Row 1: College Name aligned with compact Settings & Delete icons */}

                                                    <div className="flex items-center justify-between gap-1.5 min-w-0">

                                                        <h3 

                                                            className="font-black text-gray-900 uppercase tracking-tight text-[11px] sm:text-[10.5px] leading-tight truncate whitespace-nowrap min-w-0 flex-1"

                                                            title={tenant.name}

                                                        >

                                                            {tenant.name}

                                                        </h3>

                                                        <div className="flex items-center gap-0.5 shrink-0">

                                                            {viewMode === 'active' ? (

                                                                <>

                                                                    <button 

                                                                        onClick={() => setEditingTenant(tenant)} 

                                                                        className="p-0.5 bg-transparent text-slate-500 hover:text-slate-800 flex items-center justify-center active:scale-95 transition-all cursor-pointer"

                                                                        title={`Settings for ${tenant.name}`}

                                                                    >

                                                                        <Settings className="w-3 h-3 sm:w-3.5 sm:h-3.5" />

                                                                    </button>

                                                                    <button 

                                                                        onClick={() => setSoftDeletingTenant(tenant)} 

                                                                        className="p-0.5 bg-transparent text-red-500/80 hover:text-red-600 flex items-center justify-center active:scale-95 transition-all cursor-pointer"

                                                                        title={`Delete ${tenant.name}`}

                                                                    >

                                                                        <Trash2 className="w-3 h-3 sm:w-3.5 sm:h-3.5" />

                                                                    </button>

                                                                </>

                                                            ) : (

                                                                <button 

                                                                    onClick={() => setDeletingTenant(tenant)} 

                                                                    className="p-0.5 bg-transparent text-red-500/80 hover:text-red-600 flex items-center justify-center active:scale-95 transition-all cursor-pointer"

                                                                    title={`Permanently Delete ${tenant.name}`}

                                                                >

                                                                    <Trash2 className="w-3 h-3 sm:w-3.5 sm:h-3.5" />

                                                                </button>

                                                            )}

                                                        </div>

                                                    </div>



                                                    {/* Row 2: Campus Code + Active Tab + Operational Status + Live Blinking Dot right next to Operational */}

                                                    <div className="flex items-center gap-1 flex-nowrap overflow-x-auto no-scrollbar mt-0.5 sm:mt-1">

                                                        {tenant.campusCode && (

                                                            <span

                                                                className="text-[8.5px] sm:text-[6.5px] font-black uppercase tracking-widest px-1.5 py-0.5 rounded border border-emerald-100 bg-emerald-50 text-emerald-600 select-none leading-none shrink-0 whitespace-nowrap"

                                                                title={`Campus ID: ${tenant.campusCode}`}

                                                            >

                                                                Campus ID: {tenant.campusCode}

                                                            </span>

                                                        )}

                                                        <span className={`text-[8.5px] sm:text-[6.5px] font-black uppercase tracking-widest px-1.5 py-0.5 rounded border select-none leading-none shrink-0 whitespace-nowrap ${

                                                            tenant.subscriptionStatus === 'trial' ? 'bg-indigo-50 text-indigo-600 border-indigo-100' :

                                                            tenant.subscriptionStatus === 'active' ? 'bg-emerald-50 text-emerald-600 border-emerald-100' :

                                                            tenant.subscriptionStatus === 'expired' ? 'bg-rose-50 text-rose-600 border-rose-100' :

                                                            'bg-slate-50 text-slate-500 border-slate-150'

                                                        }`}>

                                                            {tenant.subscriptionStatus}

                                                        </span>

                                                        {viewMode === 'active' ? (

                                                            <div className="flex items-center gap-1 shrink-0">

                                                                <button

                                                                    onClick={() => toggleTenantStatus(tenant._id, tenant.isActive)}

                                                                    className={`shrink-0 text-[8.5px] sm:text-[6.5px] font-black uppercase tracking-wider sm:tracking-widest flex items-center gap-1 px-1.5 py-0.5 rounded border transition-colors cursor-pointer leading-none whitespace-nowrap ${tenant.isActive ? 'text-emerald-600 border-emerald-100 bg-emerald-50 hover:bg-emerald-100' : 'text-red-500 border-red-100 bg-red-50 hover:bg-red-100'}`}

                                                                >

                                                                    <span className={`w-1 h-1 sm:w-1.5 sm:h-1.5 rounded-full ${tenant.isActive ? 'bg-emerald-500 shadow-emerald-500 shadow-sm' : 'bg-red-500 animate-pulse'}`}></span>

                                                                    {tenant.isActive ? 'OPERATIONAL' : 'OFFLINE'}

                                                                </button>

                                                                {tenant.liveTraffic && tenant.liveTraffic > 0 ? (

                                                                    <span className="inline-flex h-1.5 w-1.5 rounded-full bg-emerald-500 animate-ping shrink-0" title="Live active traffic" />

                                                                ) : null}

                                                            </div>

                                                        ) : (

                                                            <span className="shrink-0 text-[8.5px] sm:text-[6.5px] font-black text-red-500/60 uppercase tracking-wider sm:tracking-widest px-1.5 py-0.5 bg-red-50/50 rounded border border-red-100/50 leading-none whitespace-nowrap">

                                                                Deleted

                                                            </span>

                                                        )}

                                                    </div>

                                                    {/* Row 3: Custom Rate + Subscription History side-by-side */}

                                                    <div className="flex items-center gap-1.5 flex-wrap mt-1">

                                                        {tenant.customPricing?.enabled && (

                                                            <span

                                                                className="text-[8.5px] sm:text-[6.5px] font-black uppercase tracking-wider px-1.5 py-0.5 rounded border border-amber-200 bg-amber-50 text-amber-700 select-none leading-none shrink-0"

                                                                title="Custom negotiated campus subscription rate"

                                                            >

                                                                Custom: ₹{tenant.customPricing.pricePerStudentPerMonth ?? paymentSettings.pricePerStudentPerMonth}/mo

                                                            </span>

                                                        )}

                                                        <button

                                                            type="button"

                                                            onClick={() => setSelectedSubscriptionTenant(tenant)}

                                                            className="flex items-center gap-1 px-1.5 py-0.5 bg-blue-50/90 hover:bg-blue-100 active:scale-95 text-blue-700 border border-blue-200/80 rounded text-[8.5px] sm:text-[6.5px] font-black uppercase tracking-wider transition-all cursor-pointer shrink-0 shadow-2xs group"

                                                            title={`View subscription & billing history for ${tenant.name}`}

                                                        >

                                                            <Receipt className="w-2.5 h-2.5 text-blue-600 shrink-0" />

                                                            <span>Subscription History</span>

                                                            {tenantBillingCount > 0 && (

                                                                <span className="text-[8px] sm:text-[6px] bg-white px-1 py-0.2 rounded border border-blue-200 text-blue-600 font-extrabold group-hover:bg-blue-600 group-hover:text-white transition-colors">

                                                                    {tenantBillingCount}

                                                                </span>

                                                            )}

                                                        </button>

                                                    </div>



                                                    {/* Row 4: Email on left + Storage Quota bar on right */}

                                                    <div className="flex items-center justify-between gap-2 mt-1 min-w-0">

                                                        <p className="text-[10px] sm:text-[8px] text-slate-400 font-bold italic opacity-70 truncate min-w-0" title={tenant.officialEmail || tenant.adminEmail}>{tenant.officialEmail || tenant.adminEmail}</p>

                                                        {tenant.storageBytes !== null && tenant.storageBytes !== undefined && (() => {

                                                            const quotaMb = tenant.storageQuotaMb || 100;

                                                            const quotaBytes = quotaMb * 1024 * 1024;

                                                            const percent = ((tenant.storageBytes / quotaBytes) * 100);

                                                            return (

                                                                <div className="shrink-0 w-[44%] max-w-[140px] space-y-0.5">

                                                                    <div className="flex justify-between items-center gap-1 text-[7.5px] sm:text-[6px] font-black uppercase text-slate-400 tracking-wide whitespace-nowrap">

                                                                        <span className="flex items-center gap-0.5">

                                                                            <Database className="w-2 h-2 text-indigo-400 shrink-0" />

                                                                            <span>Storage Quota</span>

                                                                        </span>

                                                                        <span>{percent.toFixed(1)}% of {quotaMb}MB</span>

                                                                    </div>

                                                                    <div className="w-full h-1 bg-slate-100 rounded-full overflow-hidden border border-slate-200/50">

                                                                        <div 

                                                                            className={`h-full rounded-full transition-all duration-500 ${

                                                                                (tenant.storageBytes / quotaBytes) > 0.8 ? 'bg-red-500 animate-pulse' :

                                                                                (tenant.storageBytes / quotaBytes) > 0.5 ? 'bg-amber-500' :

                                                                                'bg-blue-500'

                                                                            }`}

                                                                            style={{ width: `${Math.min(100, percent)}%` }}

                                                                        ></div>

                                                                    </div>

                                                                </div>

                                                            );

                                                        })()}

                                                    </div>

                                                </div>

                                        </div>

                                        <div className="mt-1.5 sm:mt-2 flex flex-col gap-1.5 border-t border-slate-100 pt-1.5 w-full">



                                            {/* Badges Row: Content-adjusted text-wise tabs */}

                                            <div className="flex items-center gap-1 w-full">

                                                {/* Tab 1: Students */}

                                                <div className="flex-1 min-w-0 flex items-center justify-center gap-1 px-1 py-0.5 bg-blue-50 border border-blue-100 rounded h-4.5 sm:h-[18px]" title={`${(tenant.studentCount || 0).toLocaleString()} Students`}>

                                                    <Users className="w-2.5 h-2.5 text-blue-500 shrink-0" />

                                                    <span className="text-[8.5px] sm:text-[6.5px] font-black text-blue-700 leading-none truncate">{(tenant.studentCount || 0).toLocaleString()} Students</span>

                                                </div>



                                                {/* Tab 2: Health Score */}

                                                {(() => {

                                                    const score = tenant.healthScore ?? 0;

                                                    const color = score >= 70 ? 'emerald' : score >= 40 ? 'amber' : 'rose';

                                                    const label = score >= 70 ? 'Healthy' : score >= 40 ? 'Fair' : 'Critical';

                                                    return (

                                                        <div className={`shrink-0 flex items-center justify-center gap-1 px-1.5 py-0.5 bg-${color}-50 border border-${color}-100 rounded h-4.5 sm:h-[18px]`} title={`Health: ${label} ${score}%`}>

                                                            <span className={`text-[8.5px] sm:text-[6.5px] font-black text-${color}-700 leading-none whitespace-nowrap`}>{label} {score}%</span>

                                                        </div>

                                                    );

                                                })()}



                                                {/* Tab 3: Subscription Period Badge */}

                                                {(() => {

                                                    if (!tenant.subscriptionEndDate) {

                                                        return (

                                                            <div className="flex-1 min-w-0 flex items-center justify-center gap-1 px-1 py-0.5 bg-emerald-50 border border-emerald-100 rounded h-4.5 sm:h-[18px]">

                                                                <Clock className="w-2.5 h-2.5 text-emerald-500 shrink-0" />

                                                                <span className="text-[8.5px] sm:text-[6.5px] font-black text-emerald-700 leading-none truncate">Unlimited</span>

                                                            </div>

                                                        );

                                                    }

                                                    const now = new Date();

                                                    const rawEnd = new Date(tenant.subscriptionEndDate);

                                                    const istDateStr = !isNaN(rawEnd.getTime()) ? rawEnd.toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" }) : "";

                                                    const endOfDay = istDateStr ? new Date(`${istDateStr}T23:59:59.999+05:30`) : rawEnd;

                                                    const diffTime = endOfDay.getTime() - now.getTime();

                                                    const daysRemaining = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

                                                    

                                                    if (daysRemaining < 0) {

                                                        return (

                                                            <div className="flex-1 min-w-0 flex items-center justify-center gap-1 px-1 py-0.5 bg-rose-50 border border-rose-100 rounded h-4.5 sm:h-[18px]" title={`Expired ${Math.abs(daysRemaining)} days ago`}>

                                                                <Clock className="w-2.5 h-2.5 text-rose-500 shrink-0" />

                                                                <span className="text-[8.5px] sm:text-[6.5px] font-black text-rose-700 leading-none truncate">Expired ({Math.abs(daysRemaining)}d)</span>

                                                            </div>

                                                        );

                                                    } else if (daysRemaining <= 7) {

                                                        return (

                                                            <div className="flex-1 min-w-0 flex items-center justify-center gap-1 px-1 py-0.5 bg-amber-50 border border-amber-100 rounded animate-pulse h-4.5 sm:h-[18px]" title={`${daysRemaining} Days Left`}>

                                                                <Clock className="w-2.5 h-2.5 text-amber-500 shrink-0" />

                                                                <span className="text-[8.5px] sm:text-[6.5px] font-black text-amber-700 leading-none truncate">{daysRemaining} Days Left</span>

                                                            </div>

                                                        );

                                                    } else {

                                                        return (

                                                            <div className="flex-1 min-w-0 flex items-center justify-center gap-1 px-1 py-0.5 bg-emerald-50 border border-emerald-100 rounded h-4.5 sm:h-[18px]" title={`${daysRemaining} Days Left`}>

                                                                <Clock className="w-2.5 h-2.5 text-emerald-500 shrink-0" />

                                                                <span className="text-[8.5px] sm:text-[6.5px] font-black text-emerald-700 leading-none truncate">{daysRemaining} Days Left</span>

                                                            </div>

                                                        );

                                                    }

                                                })()}



                                                {/* Tab 4: Shifted Marked Items (DNS, Storage MB, Live Traffic) - Text-wise fitted */}

                                                <div className="shrink-0 flex items-center justify-center gap-1 px-1.5 py-0.5 bg-slate-900 text-white rounded shadow-2xs h-4.5 sm:h-[18px] whitespace-nowrap">

                                                    {(() => {

                                                        const status = dnsStatus[tenant.slug];

                                                        if (status === 'checking') {

                                                            return (

                                                                <div className="flex items-center text-amber-400 animate-pulse shrink-0" title="Resolving DNS...">

                                                                    <Clock className="w-2 h-2 sm:w-2.5 sm:h-2.5" />

                                                                </div>

                                                            );

                                                        } else if (status === 'resolved') {

                                                            return (

                                                                <div className="flex items-center text-emerald-400 shrink-0" title="🟢 DNS Resolved">

                                                                    <CheckCircle2 className="w-2 h-2 sm:w-2.5 sm:h-2.5" />

                                                                </div>

                                                            );

                                                        } else {

                                                            return (

                                                                <button 

                                                                    onClick={() => checkTenantDns(tenant.slug, true)}

                                                                    className="flex items-center text-red-400 cursor-pointer hover:text-red-300 transition-colors shrink-0" 

                                                                    title="🔴 DNS Unresolved (Click to retry)"

                                                                >

                                                                    <AlertCircle className="w-2 h-2 sm:w-2.5 sm:h-2.5" />

                                                                </button>

                                                            );

                                                        }

                                                    })()}

                                                    <button 

                                                        onClick={() => handleCalculateStorage(tenant._id)}

                                                        disabled={calculatingStorageFor === tenant._id}

                                                        className="flex items-center gap-0.5 hover:text-indigo-300 transition-colors cursor-pointer disabled:opacity-50 shrink-0" 

                                                        title="Click to calculate exact storage from database"

                                                    >

                                                        {calculatingStorageFor === tenant._id ? (

                                                            <Loader2 className="w-2 h-2 sm:w-2.5 sm:h-2.5 text-indigo-400 animate-spin shrink-0" />

                                                        ) : (

                                                            <Database className="w-2 h-2 sm:w-2.5 sm:h-2.5 text-indigo-400 shrink-0" />

                                                        )}

                                                        <span className="text-[8.5px] sm:text-[6.5px] font-black whitespace-nowrap">

                                                            {tenant.storageBytes !== null && tenant.storageBytes !== undefined ? `${(tenant.storageBytes / (1024 * 1024)).toFixed(2)}MB` : "CALC"}

                                                        </span>

                                                    </button>

                                                    <div className="flex items-center gap-0.5 shrink-0" title="Active Connections">

                                                        <Activity className="w-2 h-2 sm:w-2.5 sm:h-2.5 text-emerald-400" />

                                                        <span className="text-[8.5px] sm:text-[6.5px] font-black whitespace-nowrap">{tenant.liveTraffic || 0}</span>

                                                    </div>

                                                </div>

                                            </div>



                                            {/* Contact Details - Justified Left & Right */}

                                            <div className="flex items-center justify-between gap-1 text-[9px] sm:text-[8px] font-bold text-slate-600 w-full min-w-0">

                                                {tenant.contactName && (

                                                    <div className="flex items-center gap-1 min-w-0 shrink truncate">

                                                        <span className="text-slate-400 uppercase tracking-wider text-[8.5px] sm:text-[6.5px] font-black shrink-0">Contact:</span>

                                                        <span className="text-slate-700 truncate" title={tenant.contactName}>{tenant.contactName}</span>

                                                    </div>

                                                )}

                                                {tenant.contactPhone && (

                                                    <div className="flex items-center gap-1 shrink-0">

                                                        <span className="text-slate-400 uppercase tracking-wider text-[8.5px] sm:text-[6.5px] font-black shrink-0">Phone:</span>

                                                        <span className="text-slate-700 font-mono text-[9px] sm:text-[8px]">{tenant.contactPhone}</span>

                                                    </div>

                                                )}

                                                {tenant.totalHostelars && (

                                                    <div className="flex items-center gap-1 shrink-0">

                                                        <span className="text-slate-400 uppercase tracking-wider text-[8.5px] sm:text-[6.5px] font-black shrink-0">Hostelars:</span>

                                                        <span className="text-slate-700">{tenant.totalHostelars}</span>

                                                    </div>

                                                )}

                                                {!tenant.contactName && !tenant.contactPhone && !tenant.totalHostelars && (

                                                    <p className="text-[9px] sm:text-[8px] text-slate-400 italic">No college details provided.</p>

                                                )}

                                            </div>





                                        </div>



                                        {/* Renewal Alert (if pending) */}

                                        {tenant.renewalStatus === 'pending' && (

                                            <div className="mt-1.5 sm:mt-2 glowing-border-blue p-2 sm:p-2.5 text-[11px] sm:text-[9px] font-bold text-amber-900 space-y-0.5">

                                                <div className="relative z-10 space-y-0.5">

                                                    <span className="uppercase text-[9.5px] sm:text-[7.5px] tracking-wider font-black text-amber-700 block">Renewal Requested</span>

                                                    <div className="flex justify-between items-center font-mono text-[10px] sm:text-[10px]">

                                                        <span className="select-all font-extrabold">UTR: {tenant.renewalUtr}</span>

                                                        <span className="text-[9.5px] sm:text-[7.5px] text-amber-600 font-sans">

                                                            {tenant.renewalSubmittedAt ? formatDateTimeDDMMYYYY(tenant.renewalSubmittedAt) : "N/A"}

                                                        </span>

                                                    </div>

                                                </div>

                                            </div>

                                        )}



                                        {/* Dates & Action Row: Side-by-side on mobile, stacked just below on desktop */}

                                        <div className="mt-1.5 sm:mt-2.5 flex flex-row sm:flex-col items-center sm:items-stretch justify-between sm:justify-start gap-1.5 sm:gap-2.5 border-t border-slate-100 pt-1.5 sm:pt-2.5 w-full">

                                            {/* Row 1: Start Date & End Date */}

                                            <div className="flex items-center gap-2 sm:gap-3 shrink-0">

                                                <div>

                                                    <p className="text-[8px] sm:text-[6px] font-black text-slate-400 uppercase tracking-widest">Start Date</p>

                                                    <p className="text-[11px] sm:text-[9px] font-extrabold text-left">{tenant.createdAt ? formatDateDDMMYYYY(tenant.createdAt) : "N/A"}</p>

                                                </div>

                                                <div className="h-3 sm:h-4 w-px bg-slate-200" />

                                                <div>

                                                    <p className="text-[8px] sm:text-[6px] font-black text-slate-400 uppercase tracking-widest">End Date</p>

                                                    <p className="text-[11px] sm:text-[9px] font-extrabold text-left">{tenant.subscriptionEndDate ? formatDateDDMMYYYY(tenant.subscriptionEndDate) : "Unlimited"}</p>

                                                </div>

                                            </div>



                                            {/* Row 2 on Desktop (Moved just below dates into red box area): Tenant Link Tab & Sign In Tab */}

                                            <div className="flex items-center gap-1 sm:gap-1.5 shrink-0 sm:shrink ml-auto sm:ml-0 min-w-0 max-w-[58%] sm:max-w-none sm:w-full">

                                                <div className="flex-1 min-w-0 flex items-center gap-1 sm:gap-1.5 bg-slate-900 text-white px-1.5 sm:px-2 rounded h-5.5 sm:h-[22px] min-w-0">

                                                    <Globe className="w-2.5 h-2.5 sm:w-3 sm:h-3 text-blue-400 shrink-0" />

                                                    <a 

                                                        href={getTenantUrl(tenant.slug)} 

                                                        target="_blank" 

                                                        rel="noopener noreferrer" 

                                                        className="text-[8.5px] sm:text-[7.5px] font-bold tracking-tight leading-none truncate hover:text-blue-400 hover:underline transition-colors"

                                                    >

                                                        {getTenantDisplayUrl(tenant.slug)}

                                                    </a>

                                                </div>



                                                {viewMode === 'active' ? (

                                                    <button 

                                                        onClick={() => handleImpersonateAdmin(tenant.slug)} 

                                                        className="shrink-0 h-5.5 sm:h-[22px] px-2 sm:px-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded flex items-center justify-center gap-1 font-black text-[8px] sm:text-[7.5px] uppercase tracking-wider leading-none active:scale-95 transition-all shadow-sm shadow-blue-500/10 cursor-pointer whitespace-nowrap"

                                                    >

                                                        <LogIn className="w-2.5 h-2.5 sm:w-3 sm:h-3" /> Sign In

                                                    </button>

                                                ) : (

                                                    <button 

                                                        onClick={() => handleRestore(tenant._id)} 

                                                        className="shrink-0 h-5.5 sm:h-[22px] px-2 sm:px-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded flex items-center justify-center gap-1 font-black text-[8px] sm:text-[7.5px] uppercase tracking-wider leading-none active:scale-95 transition-all shadow-sm shadow-blue-500/10 cursor-pointer whitespace-nowrap"

                                                    >

                                                        Restore Node

                                                    </button>

                                                )}

                                            </div>

                                        </div>

                                    </div>

                                    );

                                })}

                            </div>

                        )}

                        </div>

                            </>
                        );
                    })()}

                    </div>

                



                {/* Boss Overrides Section */}

                <div className="lg:col-span-12 mt-3 sm:mt-4">

                    <div className="bg-gradient-to-br from-slate-900 via-slate-900 to-slate-800 rounded-2xl p-3 sm:p-5 text-white relative overflow-hidden border border-slate-700/60 shadow-lg shadow-slate-900/15">

                        {/* Subtle decorative glow */}

                        <div className="absolute top-0 right-0 w-48 h-48 bg-blue-500/10 rounded-full blur-[60px] -mr-20 -mt-20 pointer-events-none"></div>

                        <div className="absolute bottom-0 left-0 w-40 h-40 bg-indigo-500/10 rounded-full blur-[50px] -ml-16 -mb-16 pointer-events-none"></div>



                        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-2.5 sm:gap-4 lg:gap-8">

                            <div className="min-w-0 flex-1">

                                <div className="inline-flex items-center gap-1.5 px-2 sm:px-2.5 py-0.5 rounded-full bg-blue-500/15 border border-blue-400/25 mb-1.5 sm:mb-2">

                                    <ShieldCheck className="w-2.5 h-2.5 sm:w-3 sm:h-3 text-blue-300 shrink-0" />

                                    <span className="text-[8.5px] sm:text-[10px] font-bold text-blue-300">Boss overrides management</span>

                                </div>

                                <h3 className="text-sm sm:text-lg font-bold tracking-tight leading-snug text-white mb-2 sm:mb-0">

                                    Global network <span className="text-blue-400">infrastructure</span>

                                </h3>

                                <p className="hidden sm:block text-slate-300/85 font-normal text-xs mt-1 mb-3 leading-relaxed max-w-xl">

                                    Maintain total control over the registration ecosystem. Force system-wide updates, push core maintenance flags, and broadcast alerts across all university nodes simultaneously.

                                </p>

                                <button

                                    type="button"

                                    onClick={() => setShowBroadcastModal(true)}

                                    className="inline-flex items-center gap-1.5 sm:gap-2.5 bg-blue-600 hover:bg-blue-500 border border-blue-400/30 px-2.5 py-1.5 sm:px-3.5 sm:py-2 rounded-lg sm:rounded-xl transition-all group cursor-pointer shadow-sm shadow-blue-900/30 active:scale-95"

                                >

                                    <ArrowUpRight className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-blue-100 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform shrink-0" />

                                    <div className="text-left leading-tight">

                                        <p className="text-[7.5px] sm:text-[8.5px] font-semibold text-blue-100/80">System comms active</p>

                                        <p className="font-bold text-[10.5px] sm:text-xs text-white">Broadcast global platform alert</p>

                                    </div>

                                </button>

                            </div>



                            <div className="w-full lg:w-[300px] xl:w-[320px] shrink-0">

                                <div className="bg-white/5 border border-white/10 p-2.5 sm:p-3.5 rounded-lg sm:rounded-xl backdrop-blur-sm">

                                    <h4 className="text-[9px] sm:text-[10px] font-bold text-blue-300 mb-1.5 sm:mb-2.5 flex items-center gap-1 sm:gap-1.5">

                                        <Activity className="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0" />

                                        Infrastructure capacity

                                    </h4>

                                    <div className="space-y-1.5 sm:space-y-2.5">

                                        {[

                                            { label: "Total network nodes", val: `${tenants.length}`, color: "blue", percent: Math.min((tenants.length / 50) * 100, 100) },

                                            { label: "Active connections", val: `${tenants.reduce((acc, t) => acc + (t.liveTraffic || 0), 0)}`, color: "emerald", percent: 80 },

                                            { label: "Database persistence", val: `${tenants.reduce((acc, t) => acc + (t.studentCount || 0) + (t.liveTraffic || 0) * 15, 0).toLocaleString()} rows`, color: "blue", percent: 60 },

                                        ].map((stat, i) => (

                                            <div key={i} className="flex flex-col gap-0.5 sm:gap-1">

                                                <div className="flex justify-between items-center gap-2">

                                                    <span className="text-[9px] sm:text-[10px] font-medium text-slate-300">{stat.label}</span>

                                                    <span className="text-[10px] sm:text-[11px] font-bold text-white tabular-nums">{stat.val}</span>

                                                </div>

                                                <div className="w-full h-1 sm:h-1.5 bg-white/10 rounded-full overflow-hidden">

                                                    <div 

                                                        className={`h-full rounded-full ${stat.color === 'blue' ? 'bg-blue-500' : 'bg-emerald-400'} transition-all duration-1000 ease-out`} 

                                                        style={{ width: `${stat.percent}%` }} 

                                                    />

                                                </div>

                                            </div>

                                        ))}

                                    </div>

                                </div>

                            </div>

                        </div>

                    </div>

                </div>

            </main>



            <SuperAdminTenantModals
                showAddModal={showAddModal}
                setShowAddModal={setShowAddModal}
                registrationSuccessData={registrationSuccessData}
                setRegistrationSuccessData={setRegistrationSuccessData}
                newTenant={newTenant}
                setNewTenant={setNewTenant}
                handleCreateTenant={handleCreateTenant}
                isCreating={isCreating}
                handleImpersonateAdmin={handleImpersonateAdmin}
                editingTenant={editingTenant}
                setEditingTenant={setEditingTenant}
                handleUpdateTenant={handleUpdateTenant}
                isSavingTenant={isSavingTenant}
                modalBillingType={modalBillingType}
                setModalBillingType={setModalBillingType}
                modalBillingPeriod={modalBillingPeriod}
                setModalBillingPeriod={setModalBillingPeriod}
                modalAmount={modalAmount}
                setModalAmount={setModalAmount}
                modalUtr={modalUtr}
                setModalUtr={setModalUtr}
                modalRemarks={modalRemarks}
                setModalRemarks={setModalRemarks}
                recordBillingEntry={recordBillingEntry}
                setRecordBillingEntry={setRecordBillingEntry}
                paymentSettings={paymentSettings}
                deletingTenant={deletingTenant}
                setDeletingTenant={setDeletingTenant}
                deleteConfirmText={deleteConfirmText}
                setDeleteConfirmText={setDeleteConfirmText}
                handleDeletePurge={handleDeletePurge}
                isDeleting={isDeleting}
                softDeletingTenant={softDeletingTenant}
                setSoftDeletingTenant={setSoftDeletingTenant}
                handleSoftDelete={handleSoftDelete}
                showBroadcastModal={showBroadcastModal}
                setShowBroadcastModal={setShowBroadcastModal}
                broadcastMessage={broadcastMessage}
                setBroadcastMessage={setBroadcastMessage}
                broadcastType={broadcastType}
                setBroadcastType={setBroadcastType}
                handleBroadcast={handleBroadcast}
                isBroadcasting={isBroadcasting}
            />



            <SuperAdminSettingsModals
                showMaintenanceModal={showMaintenanceModal}
                setShowMaintenanceModal={setShowMaintenanceModal}
                maintenanceConfig={maintenanceConfig}
                setMaintenanceConfig={setMaintenanceConfig}
                handleSaveMaintenance={handleSaveMaintenance}
                isSavingMaintenance={isSavingMaintenance}
                showPaymentSettingsModal={showPaymentSettingsModal}
                setShowPaymentSettingsModal={setShowPaymentSettingsModal}
                paymentSettings={paymentSettings}
                setPaymentSettings={setPaymentSettings}
                savePaymentSettings={savePaymentSettings}
                isSavingPaymentSettings={isSavingPaymentSettings}
                showNotificationSettingsModal={showNotificationSettingsModal}
                setShowNotificationSettingsModal={setShowNotificationSettingsModal}
                saveNotificationSettings={saveNotificationSettings}
                isSavingNotificationSettings={isSavingNotificationSettings}
            />



            <SuperAdminInvoiceAndHistoryModals
                invoiceModalOpen={invoiceModalOpen}
                setInvoiceModalOpen={setInvoiceModalOpen}
                invoiceModalMode={invoiceModalMode}
                selectedInvoiceId={selectedInvoiceId}
                invoiceTenantId={invoiceTenantId}
                setInvoiceTenantId={setInvoiceTenantId}
                invoiceTenantName={invoiceTenantName}
                setInvoiceTenantName={setInvoiceTenantName}
                invoiceTenantLocked={invoiceTenantLocked}
                invoiceStudentCount={invoiceStudentCount}
                setInvoiceStudentCount={setInvoiceStudentCount}
                invoiceRatePerStudentMonth={invoiceRatePerStudentMonth}
                setInvoiceRatePerStudentMonth={setInvoiceRatePerStudentMonth}
                invoiceBillingPeriod={invoiceBillingPeriod}
                setInvoiceBillingPeriod={setInvoiceBillingPeriod}
                invoiceBillingType={invoiceBillingType}
                setInvoiceBillingType={setInvoiceBillingType}
                invoiceDate={invoiceDate}
                setInvoiceDate={setInvoiceDate}
                invoiceTime={invoiceTime}
                setInvoiceTime={setInvoiceTime}
                invoiceExtraDiscountType={invoiceExtraDiscountType}
                setInvoiceExtraDiscountType={setInvoiceExtraDiscountType}
                invoiceExtraDiscountValue={invoiceExtraDiscountValue}
                setInvoiceExtraDiscountValue={setInvoiceExtraDiscountValue}
                invoiceAmount={invoiceAmount}
                setInvoiceAmount={setInvoiceAmount}
                invoicePaymentSource={invoicePaymentSource}
                setInvoicePaymentSource={setInvoicePaymentSource}
                invoiceUtr={invoiceUtr}
                setInvoiceUtr={setInvoiceUtr}
                invoiceScreenshotUrl={invoiceScreenshotUrl}
                setInvoiceScreenshotUrl={setInvoiceScreenshotUrl}
                invoiceRemarks={invoiceRemarks}
                setInvoiceRemarks={setInvoiceRemarks}
                invoiceCollegeGstin={invoiceCollegeGstin}
                setInvoiceCollegeGstin={setInvoiceCollegeGstin}
                invoiceCollegeAddress={invoiceCollegeAddress}
                setInvoiceCollegeAddress={setInvoiceCollegeAddress}
                invoiceCollegeCoordinator={invoiceCollegeCoordinator}
                setInvoiceCollegeCoordinator={setInvoiceCollegeCoordinator}
                invoiceCollegeCoordinatorPhone={invoiceCollegeCoordinatorPhone}
                setInvoiceCollegeCoordinatorPhone={setInvoiceCollegeCoordinatorPhone}
                invoiceCollegeEmail={invoiceCollegeEmail}
                setInvoiceCollegeEmail={setInvoiceCollegeEmail}
                invoiceCollegePhone={invoiceCollegePhone}
                setInvoiceCollegePhone={setInvoiceCollegePhone}
                handleProofFileUpload={handleProofFileUpload}
                handleSaveInvoice={handleSaveInvoice}
                isSavingInvoice={isSavingInvoice}
                isUploadingProof={isUploadingProof}
                paymentSettings={paymentSettings}
                tenants={tenants}
                selectedSubscriptionTenant={selectedSubscriptionTenant}
                setSelectedSubscriptionTenant={setSelectedSubscriptionTenant}
                invoices={billingLogs}
                billingLogs={billingLogs}
                handleDeleteInvoice={handleDeleteInvoice}
                handleOpenCreateInvoiceModal={handleOpenCreateInvoiceModal}
                handleOpenEditInvoiceModal={handleOpenEditInvoiceModal}
                handleViewInvoicePDF={handleViewInvoicePDF}
                isDeletingInvoiceId={isDeletingInvoiceId}
                handleRetrieveAllInvoicesFromR2={handleRetrieveAllInvoicesFromR2}
                isRetrievingR2={isRetrievingR2}
            />


            {/* Boss Face Modal for Enrollment & Auth */}

            <BossFaceModal

                isOpen={showFaceModal}

                mode={faceModalMode}

                onClose={() => setShowFaceModal(false)}

                onSuccess={() => {

                    setShowFaceModal(false);

                    if (faceModalMode === "login") {

                        setIsAuthorized(true);

                        localStorage.setItem("superadmin_session", "true");

                    } else {

                        setHasFaceEnrolled(true);

                        showToast("Boss Face ID successfully enrolled and active on all devices!", "success");

                    }

                }}

            />

        </div>

    );

}

