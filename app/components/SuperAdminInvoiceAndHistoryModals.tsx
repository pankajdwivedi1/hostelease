"use client";

import React, { useEffect, useMemo, useState } from "react";
import { FileText, X, Building2, Loader2, Plus, Edit3, CreditCard, Trash2, Lock, Cloud, List } from "lucide-react";
import { formatDateDDMMYYYY } from "@/lib/dateFormat";
import SubscriptionDateSelector, { useBillingCycleSelection } from "./SubscriptionDateSelector";

export interface SuperAdminInvoiceAndHistoryModalsProps {
  // Invoice Modal Props
  invoiceModalOpen: boolean;
  setInvoiceModalOpen: (val: boolean) => void;
  invoiceModalMode: "create" | "edit";
  selectedInvoiceId: string | null;
  invoiceTenantId: string;
  setInvoiceTenantId: (val: string) => void;
  invoiceTenantName: string;
  setInvoiceTenantName: (val: string) => void;
  invoiceTenantLocked?: boolean;
  invoiceStudentCount: number | string;
  setInvoiceStudentCount: (val: any) => void;
  invoiceRatePerStudentMonth: number | string;
  setInvoiceRatePerStudentMonth: (val: any) => void;
  invoiceBillingPeriod: string;
  setInvoiceBillingPeriod: (val: string) => void;
  invoiceBillingType: "Verified Payment" | "Complimentary" | "Deferred Billing (On Credit)";
  setInvoiceBillingType: React.Dispatch<React.SetStateAction<"Verified Payment" | "Complimentary" | "Deferred Billing (On Credit)">>;
  invoiceDate: string;
  setInvoiceDate: (val: string) => void;
  invoiceTime?: string;
  setInvoiceTime?: (val: string) => void;
  invoiceExtraDiscountType: "percent" | "amount";
  setInvoiceExtraDiscountType: React.Dispatch<React.SetStateAction<"percent" | "amount">>;
  invoiceExtraDiscountValue: number | string;
  setInvoiceExtraDiscountValue: (val: any) => void;
  invoiceAmount: number | string;
  setInvoiceAmount: (val: any) => void;
  invoicePaymentSource: string;
  setInvoicePaymentSource: (val: string) => void;
  invoiceUtr: string;
  setInvoiceUtr: (val: string) => void;
  invoiceScreenshotUrl: string;
  setInvoiceScreenshotUrl: (val: string) => void;
  invoiceRemarks: string;
  setInvoiceRemarks: (val: string) => void;
  invoiceCollegeGstin: string;
  setInvoiceCollegeGstin: (val: string) => void;
  invoiceCollegeAddress: string;
  setInvoiceCollegeAddress: (val: string) => void;
  invoiceCollegeCoordinator: string;
  setInvoiceCollegeCoordinator: (val: string) => void;
  invoiceCollegeCoordinatorPhone: string;
  setInvoiceCollegeCoordinatorPhone: (val: string) => void;
  invoiceCollegeEmail: string;
  setInvoiceCollegeEmail: (val: string) => void;
  invoiceCollegePhone: string;
  setInvoiceCollegePhone: (val: string) => void;
  handleProofFileUpload: (file: File) => Promise<void> | void;
  handleSaveInvoice: (e: React.FormEvent) => Promise<void> | void;
  isSavingInvoice: boolean;
  isUploadingProof: boolean;
  paymentSettings: any;
  tenants: any[];

  // Subscription History Modal Props
  selectedSubscriptionTenant: any;
  setSelectedSubscriptionTenant: (val: any) => void;
  invoices: any[];
  billingLogs?: any[];
  handleDeleteInvoice: (id: string, tenantName: string) => Promise<void> | void;
  handleOpenCreateInvoiceModal: (tenant?: any) => void;
  handleOpenEditInvoiceModal: (inv: any) => void;
  handleViewInvoicePDF: (inv: any) => void;
  isDeletingInvoiceId: string | null;
  handleRetrieveAllInvoicesFromR2?: () => void;
  isRetrievingR2?: boolean;
}

export function resolveInvoiceTenantPricing(
  tenant: any,
  paymentSettings: any,
  months: number
) {
  const cp = tenant?.customPricing;
  const isCustom = Boolean(cp?.enabled);
  const globalRate = Number(paymentSettings?.pricePerStudentPerMonth || 30);
  const hasCustomRate =
    isCustom &&
    cp?.pricePerStudentPerMonth !== null &&
    cp?.pricePerStudentPerMonth !== undefined &&
    Number(cp.pricePerStudentPerMonth) > 0;
  const ratePerStudentMonth = hasCustomRate
    ? Number(cp.pricePerStudentPerMonth)
    : globalRate;

  const globalDiscount =
    months === 1
      ? paymentSettings?.discount1Month !== undefined
        ? Number(paymentSettings.discount1Month)
        : 0
      : months === 3
      ? paymentSettings?.discount3Month !== undefined
        ? Number(paymentSettings.discount3Month)
        : 15
      : months === 6
      ? paymentSettings?.discount6Month !== undefined
        ? Number(paymentSettings.discount6Month)
        : 25
      : paymentSettings?.discount12Month !== undefined
      ? Number(paymentSettings.discount12Month)
      : 30;

  const customDiscountRaw =
    months === 1
      ? cp?.discount1Month
      : months === 3
      ? cp?.discount3Month
      : months === 6
      ? cp?.discount6Month
      : cp?.discount12Month;

  const hasCustomDiscount =
    isCustom && customDiscountRaw !== null && customDiscountRaw !== undefined;
  const discountPercent = hasCustomDiscount
    ? Number(customDiscountRaw)
    : globalDiscount;

  return {
    isCustom,
    hasCustomRate,
    hasCustomDiscount,
    ratePerStudentMonth,
    discountPercent,
  };
}

export function resolveTenantCollegeDetails(tenant: any, billingLogs: any[] = []) {
  if (!tenant) {
    return {
      address: "",
      email: "",
      phone: "",
      contactName: "",
      contactPhone: "",
      gstin: "",
    };
  }

  const tid = String(tenant._id || tenant.id || "");
  const slug = String(tenant.slug || "").toLowerCase();
  const name = String(tenant.name || "").toLowerCase().trim();

  const latestTenantLog = (billingLogs || []).find((log) => {
    if (log?.tenantId && tid && String(log.tenantId) === tid) return true;
    if (log?.tenantSlug && slug && String(log.tenantSlug).toLowerCase() === slug) return true;
    if (log?.tenantName && name) {
      const logName = String(log.tenantName).toLowerCase().trim();
      if (logName === name) return true;
    }
    return false;
  });

  const savedDetails = latestTenantLog?.collegeDetails || {};
  return {
    address: tenant.address || savedDetails.address || "",
    email: tenant.officialEmail || tenant.email || savedDetails.email || tenant.adminEmail || "",
    phone: tenant.phone || savedDetails.phone || "",
    contactName: tenant.contactName || savedDetails.contactName || "",
    contactPhone: tenant.contactPhone || savedDetails.contactPhone || "",
    gstin: tenant.gstin || savedDetails.gstin || "",
  };
}

export default function SuperAdminInvoiceAndHistoryModals({
  invoiceModalOpen,
  setInvoiceModalOpen,
  invoiceModalMode,
  selectedInvoiceId,
  invoiceTenantId,
  setInvoiceTenantId,
  invoiceTenantName,
  setInvoiceTenantName,
  invoiceTenantLocked = false,
  invoiceStudentCount,
  setInvoiceStudentCount,
  invoiceRatePerStudentMonth,
  setInvoiceRatePerStudentMonth,
  invoiceBillingPeriod,
  setInvoiceBillingPeriod,
  invoiceBillingType,
  setInvoiceBillingType,
  invoiceDate,
  setInvoiceDate,
  invoiceTime = "",
  setInvoiceTime,
  invoiceExtraDiscountType,
  setInvoiceExtraDiscountType,
  invoiceExtraDiscountValue,
  setInvoiceExtraDiscountValue,
  invoiceAmount,
  setInvoiceAmount,
  invoicePaymentSource,
  setInvoicePaymentSource,
  invoiceUtr,
  setInvoiceUtr,
  invoiceScreenshotUrl,
  setInvoiceScreenshotUrl,
  invoiceRemarks,
  setInvoiceRemarks,
  invoiceCollegeGstin,
  setInvoiceCollegeGstin,
  invoiceCollegeAddress,
  setInvoiceCollegeAddress,
  invoiceCollegeCoordinator,
  setInvoiceCollegeCoordinator,
  invoiceCollegeCoordinatorPhone,
  setInvoiceCollegeCoordinatorPhone,
  invoiceCollegeEmail,
  setInvoiceCollegeEmail,
  invoiceCollegePhone,
  setInvoiceCollegePhone,
  handleProofFileUpload,
  handleSaveInvoice,
  isSavingInvoice,
  isUploadingProof,
  paymentSettings,
  tenants,
  selectedSubscriptionTenant,
  setSelectedSubscriptionTenant,
  invoices,
  billingLogs = invoices || [],
  handleDeleteInvoice,
  handleOpenCreateInvoiceModal,
  handleOpenEditInvoiceModal,
  handleViewInvoicePDF,
  isDeletingInvoiceId,
  handleRetrieveAllInvoicesFromR2,
  isRetrievingR2 = false,
}: SuperAdminInvoiceAndHistoryModalsProps) {
  const [showAllHistory, setShowAllHistory] = useState(false);
  const selectedTenantLogs = useMemo(() => {
    if (!selectedSubscriptionTenant) return [];
    const selId = selectedSubscriptionTenant._id || selectedSubscriptionTenant.id;
    const selSlug = selectedSubscriptionTenant.slug?.toLowerCase();
    const selName = selectedSubscriptionTenant.name?.toLowerCase().trim();
    return (billingLogs || []).filter((log) => {
      if (log.tenantId && selId && log.tenantId === selId) return true;
      if (log.tenantSlug && selSlug && log.tenantSlug.toLowerCase() === selSlug) return true;
      if (log.tenantName && selName) {
        const logName = log.tenantName.toLowerCase().trim();
        if (logName === selName || logName.includes(selName) || selName.includes(logName)) return true;
      }
      return false;
    });
  }, [selectedSubscriptionTenant, billingLogs]);

  const {
    selectedIndex: selectedHistoryIndex,
    setSelectedIndex: setSelectedHistoryIndex,
    selectedRecord: selectedHistoryLog,
  } = useBillingCycleSelection(selectedTenantLogs);

  const selectedTenantKey = selectedSubscriptionTenant
    ? String(selectedSubscriptionTenant._id || selectedSubscriptionTenant.id || selectedSubscriptionTenant.slug || "")
    : "";

  useEffect(() => {
    setSelectedHistoryIndex(0);
    setShowAllHistory(false);
  }, [selectedTenantKey, setSelectedHistoryIndex]);

  const selectedInvoiceTenant = useMemo(() => {
    if (!invoiceTenantId && !invoiceTenantName) return null;
    return (
      tenants.find((t: any) => {
        const tid = String(t._id || t.id || t.slug || "");
        return tid && invoiceTenantId && tid === String(invoiceTenantId);
      }) ||
      tenants.find(
        (t: any) =>
          t.name &&
          invoiceTenantName &&
          t.name.toLowerCase().trim() === invoiceTenantName.toLowerCase().trim()
      ) ||
      null
    );
  }, [tenants, invoiceTenantId, invoiceTenantName]);

  const selectedInvoiceMonths = invoiceBillingPeriod.includes("1 Month")
    ? 1
    : invoiceBillingPeriod.includes("3")
    ? 3
    : invoiceBillingPeriod.includes("6")
    ? 6
    : invoiceBillingPeriod.includes("2 Year")
    ? 24
    : invoiceBillingPeriod.includes("3 Year")
    ? 36
    : 12;

  const activeInvoicePricing = useMemo(
    () =>
      resolveInvoiceTenantPricing(
        selectedInvoiceTenant,
        paymentSettings,
        selectedInvoiceMonths
      ),
    [selectedInvoiceTenant, paymentSettings, selectedInvoiceMonths]
  );

  return (
    <>
            {/* Boss Manual Invoice Generation & Edit Modal */}

            {invoiceModalOpen && (

                <div className="fixed inset-0 z-50 flex items-center justify-center p-2.5 sm:p-4 bg-black/65 backdrop-blur-md animate-in fade-in">

                    <div className="bg-white rounded-2xl sm:rounded-[32px] w-full max-w-xl max-h-[90vh] overflow-hidden shadow-2xl flex flex-col font-sans border border-slate-100">

                        {/* Modal Header */}

                        <div className="p-3.5 sm:p-6 border-b border-gray-100 flex items-center justify-between bg-gradient-to-r from-indigo-50/70 via-white to-blue-50/50">

                            <div className="flex items-center gap-2.5 sm:gap-3">

                                <div className="w-8.5 h-8.5 sm:w-10 sm:h-10 rounded-xl sm:rounded-2xl bg-indigo-600 text-white flex items-center justify-center shadow-md shadow-indigo-500/20 shrink-0">

                                    <FileText className="w-4 h-4 sm:w-5 sm:h-5" />

                                </div>

                                <div>

                                    <h3 className="text-[13px] sm:text-base font-black text-gray-900 tracking-tight">

                                        {invoiceModalMode === "create" ? "Generate tenant invoice" : "Edit tenant invoice"}

                                    </h3>

                                    <p className="text-[9.5px] sm:text-xs text-gray-500 font-bold">

                                        {invoiceModalMode === "create" 

                                            ? "Publish an official invoice to the college's portal" 

                                            : `Editing invoice: ${selectedInvoiceId}`}

                                    </p>

                                </div>

                            </div>

                            <button 

                                onClick={() => setInvoiceModalOpen(false)} 

                                className="p-2 hover:bg-gray-200 rounded-full transition-colors bg-white shadow-sm border border-gray-100 cursor-pointer"

                            >

                                <X className="w-4 h-4 text-gray-500" />

                            </button>

                        </div>



                        {/* Modal Form */}

                        <div className="overflow-y-auto p-3.5 sm:p-7 flex-1 custom-scrollbar">

                            <form id="boss-invoice-form" onSubmit={handleSaveInvoice} className="space-y-3 sm:space-y-4">

                                {/* College / Tenant Selection */}

                                <div>

                                    <label className="block text-[9px] sm:text-[10px] font-black text-gray-500 uppercase tracking-widest mb-1 sm:mb-1.5">

                                        College / University (Client) *

                                    </label>

                                    {invoiceTenantLocked ? (
                                        <div className="w-full border-0 bg-transparent px-0 py-1 sm:border-2 sm:border-indigo-100 sm:rounded-xl sm:px-3.5 sm:py-2.5 sm:bg-indigo-50/40 flex items-center justify-between gap-2">
                                            <div className="min-w-0 flex items-center gap-1.5 sm:gap-2">
                                                <Building2 className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-indigo-600 shrink-0" />
                                                <span className="text-[11px] sm:text-xs font-black text-gray-900 truncate">
                                                    {selectedInvoiceTenant?.name || invoiceTenantName || invoiceTenantId}
                                                    {selectedInvoiceTenant?.slug ? ` (${selectedInvoiceTenant.slug})` : ""}
                                                    {selectedInvoiceTenant
                                                        ? ` — ${(selectedInvoiceTenant as any).studentCount || 0} Students`
                                                        : ""}
                                                </span>
                                            </div>
                                            <span className="inline-flex items-center gap-1 px-1.5 sm:px-2 py-0.5 rounded-md bg-white border border-indigo-200 text-[8px] sm:text-[9px] font-bold text-indigo-700 shrink-0">
                                                <Lock className="w-2.5 h-2.5" />
                                                Locked
                                            </span>
                                        </div>
                                    ) : (
                                        <select

                                            required

                                            value={invoiceTenantId}

                                            onChange={(e) => {

                                                const val = e.target.value;

                                                setInvoiceTenantId(val);

                                                const matched = tenants.find((t: any) => String(t._id || t.id || t.slug) === String(val));

                                                if (matched) {

                                                    setInvoiceTenantName(matched.name);

                                                    const details = resolveTenantCollegeDetails(matched, billingLogs);
                                                    setInvoiceCollegeAddress(details.address);
                                                    setInvoiceCollegeEmail(details.email);
                                                    setInvoiceCollegePhone(details.phone);
                                                    setInvoiceCollegeCoordinator(details.contactName);
                                                    setInvoiceCollegeCoordinatorPhone(details.contactPhone);
                                                    setInvoiceCollegeGstin(details.gstin);

                                                    if (invoiceModalMode === "create") {

                                                        const sc = Number((matched as any).studentCount);
                                                        setInvoiceStudentCount(String(sc > 0 ? sc : 1));
                                                        const pricing = resolveInvoiceTenantPricing(
                                                            matched,
                                                            paymentSettings,
                                                            selectedInvoiceMonths
                                                        );
                                                        setInvoiceRatePerStudentMonth(String(pricing.ratePerStudentMonth));

                                                    }

                                                }

                                            }}

                                            className="w-full border-2 border-gray-100 rounded-xl px-3.5 py-2.5 text-xs font-black text-gray-900 bg-white focus:border-indigo-500 outline-none transition-all cursor-pointer"

                                        >

                                            <option value="" disabled>-- Select Tenant --</option>

                                            {tenants.map((t: any) => {

                                                const tid = t._id || t.id || t.slug;

                                                return (

                                                    <option key={tid} value={tid}>

                                                        {t.name} ({t.slug}) — {(t as any).studentCount || 0} Students

                                                    </option>

                                                );

                                            })}

                                            {/* If editing an invoice whose tenantId is not in active tenants list, provide it as an option */}

                                            {invoiceTenantId && !tenants.some((t: any) => (t._id || t.id || t.slug) === invoiceTenantId) && (

                                                <option value={invoiceTenantId}>

                                                    {invoiceTenantName || invoiceTenantId} (Current)

                                                </option>

                                            )}

                                        </select>
                                    )}

                                </div>



                                {/* College Official Details for Invoice (Snapshot) */}

                                <div className="p-0 bg-transparent border-0 rounded-none sm:p-3.5 sm:bg-slate-50 sm:border sm:border-slate-200/80 sm:rounded-2xl space-y-2.5 sm:space-y-3">

                                    <div className="flex items-center justify-between gap-2">

                                        <label className="text-[10px] sm:text-[11px] font-bold text-slate-700 flex items-center gap-1.5">

                                            <Building2 className="w-3.5 h-3.5 text-indigo-600 shrink-0" />

                                            <span>College details on invoice</span>

                                        </label>

                                        <span className="text-[8.5px] sm:text-[9px] font-semibold text-slate-400 shrink-0">Prints on official PDF</span>

                                    </div>

                                    <div className="space-y-2">

                                        <div>

                                            <label className="block text-[9px] sm:text-[10px] font-semibold text-slate-500 mb-0.5 sm:mb-1">

                                                Campus full address

                                            </label>

                                            <input

                                                type="text"

                                                placeholder="Enter campus full address"

                                                value={invoiceCollegeAddress}

                                                onChange={(e) => setInvoiceCollegeAddress(e.target.value)}

                                                className="w-full border border-slate-200 rounded-xl px-2.5 sm:px-3 py-1.5 text-[10.5px] sm:text-xs font-bold text-slate-800 bg-white focus:border-indigo-500 outline-none transition-all"

                                            />

                                        </div>

                                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">

                                            <div>

                                                <label className="block text-[9px] sm:text-[10px] font-semibold text-slate-500 mb-0.5 sm:mb-1">

                                                    Official email

                                                </label>

                                                <input

                                                    type="email"

                                                    placeholder="official@college.edu"

                                                    value={invoiceCollegeEmail}

                                                    onChange={(e) => setInvoiceCollegeEmail(e.target.value)}

                                                    className="w-full border border-slate-200 rounded-xl px-2.5 sm:px-3 py-1.5 text-[10.5px] sm:text-xs font-bold text-slate-800 bg-white focus:border-indigo-500 outline-none transition-all"

                                                />

                                            </div>

                                            <div>

                                                <label className="block text-[9px] sm:text-[10px] font-semibold text-slate-500 mb-0.5 sm:mb-1">

                                                    Official phone / landline

                                                </label>

                                                <input

                                                    type="text"

                                                    placeholder="+91 XXXXXXXXXX / Landline"

                                                    value={invoiceCollegePhone}

                                                    onChange={(e) => setInvoiceCollegePhone(e.target.value)}

                                                    className="w-full border border-slate-200 rounded-xl px-2.5 sm:px-3 py-1.5 text-[10.5px] sm:text-xs font-bold text-slate-800 bg-white focus:border-indigo-500 outline-none transition-all"

                                                />

                                            </div>

                                        </div>

                                        <div className="grid grid-cols-2 gap-2">

                                            <div>

                                                <label className="block text-[9px] sm:text-[10px] font-semibold text-slate-500 mb-0.5 sm:mb-1">

                                                    Coordinator name

                                                </label>

                                                <input

                                                    type="text"

                                                    placeholder="Coordinator full name"

                                                    value={invoiceCollegeCoordinator}

                                                    onChange={(e) => setInvoiceCollegeCoordinator(e.target.value)}

                                                    className="w-full border border-slate-200 rounded-xl px-2.5 sm:px-3 py-1.5 text-[10.5px] sm:text-xs font-bold text-slate-800 bg-white focus:border-indigo-500 outline-none transition-all"

                                                />

                                            </div>

                                            <div>

                                                <label className="block text-[9px] sm:text-[10px] font-semibold text-slate-500 mb-0.5 sm:mb-1">

                                                    Coordinator phone

                                                </label>

                                                <input

                                                    type="text"

                                                    placeholder="+91 XXXXXXXXXX"

                                                    value={invoiceCollegeCoordinatorPhone}

                                                    onChange={(e) => setInvoiceCollegeCoordinatorPhone(e.target.value)}

                                                    className="w-full border border-slate-200 rounded-xl px-2.5 sm:px-3 py-1.5 text-[10.5px] sm:text-xs font-bold text-slate-800 bg-white focus:border-indigo-500 outline-none transition-all"

                                                />

                                            </div>

                                        </div>

                                    </div>

                                </div>



                                {/* GSTIN & Student Count */}

                                <div className="grid grid-cols-2 gap-2 sm:gap-3.5">

                                    <div>

                                        <label className="block text-[9px] sm:text-[10px] font-bold text-gray-500 mb-1">

                                            GSTIN (optional)

                                        </label>

                                        <input

                                            type="text"

                                            placeholder="Optional GSTIN"

                                            value={invoiceCollegeGstin}

                                            onChange={(e) => setInvoiceCollegeGstin(e.target.value)}

                                            className="w-full border-2 border-gray-100 rounded-xl px-2.5 sm:px-3.5 py-2 text-[10.5px] sm:text-xs font-mono font-bold text-gray-900 bg-white focus:border-indigo-500 outline-none transition-all uppercase placeholder:normal-case placeholder:font-sans"

                                        />

                                    </div>

                                    <div>

                                        <label className="block text-[9px] sm:text-[10px] font-bold text-gray-500 mb-1">

                                            Student count (snapshot) *

                                        </label>

                                        <input

                                            type="number"

                                            min="1"

                                            required

                                            placeholder="e.g. 500"

                                            value={invoiceStudentCount}

                                            onChange={(e) => setInvoiceStudentCount(e.target.value)}

                                            className="w-full border-2 border-gray-100 rounded-xl px-2.5 sm:px-3.5 py-2 text-[10.5px] sm:text-xs font-black text-gray-900 bg-white focus:border-indigo-500 outline-none transition-all"

                                        />

                                        <p className="text-[8px] sm:text-[9px] text-gray-400 mt-0.5 leading-tight">Locks count in this invoice</p>

                                    </div>

                                </div>



                                {/* Rate per Student Month & Subscription Period */}

                                <div className="grid grid-cols-2 gap-2 sm:gap-3.5">

                                    <div>

                                        <div className="flex items-center justify-between gap-1 mb-1">

                                            <label className="block text-[9px] sm:text-[10px] font-bold text-gray-500 truncate">

                                                <span className="sm:hidden">Rate / mo (₹) *</span>

                                                <span className="hidden sm:inline">Rate / student / month (₹) *</span>

                                            </label>

                                            <span
                                                className={`text-[7.5px] sm:text-[9px] font-bold px-1.5 py-0.5 rounded border leading-none shrink-0 whitespace-nowrap ${
                                                    activeInvoicePricing.hasCustomRate
                                                        ? "bg-amber-50 text-amber-700 border-amber-200"
                                                        : "bg-slate-50 text-slate-500 border-slate-200"
                                                }`}
                                            >
                                                {activeInvoicePricing.hasCustomRate ? "Custom rate" : "Global rate"}
                                            </span>

                                        </div>

                                        <div className="relative">

                                            <span className="absolute left-2.5 sm:left-3.5 top-2 text-xs font-black text-gray-400">₹</span>

                                            <input

                                                type="number"

                                                min="1"

                                                required

                                                placeholder={String(activeInvoicePricing.ratePerStudentMonth)}

                                                value={invoiceRatePerStudentMonth}

                                                onChange={(e) => setInvoiceRatePerStudentMonth(e.target.value)}

                                                className="w-full border-2 border-gray-100 rounded-xl pl-6 sm:pl-8 pr-2.5 sm:pr-4 py-2 text-[10.5px] sm:text-xs font-black text-gray-900 bg-white focus:border-indigo-500 outline-none transition-all"

                                            />

                                        </div>

                                    </div>

                                    {/* Billing Period */}

                                    <div>

                                        <label className="block text-[9px] sm:text-[10px] font-bold text-gray-500 mb-1">

                                            Subscription period *

                                        </label>

                                        <select

                                            value={invoiceBillingPeriod}

                                            onChange={(e) => setInvoiceBillingPeriod(e.target.value)}

                                            className="w-full border-2 border-gray-100 rounded-xl px-2.5 sm:px-3.5 py-2 text-[10.5px] sm:text-xs font-black text-gray-900 bg-white focus:border-indigo-500 outline-none transition-all cursor-pointer"

                                        >

                                            <option value="1 Month">1 Month</option>

                                            <option value="3 Months">3 Months</option>

                                            <option value="6 Months">6 Months</option>

                                            <option value="1 Year">1 Year</option>

                                            <option value="2 Years">2 Years</option>

                                            <option value="3 Years">3 Years</option>

                                        </select>

                                    </div>

                                </div>



                                {/* Merged Payment Date & Time */}

                                <div>

                                    <label className="block text-[9.5px] sm:text-[11px] font-bold text-gray-500 mb-1">

                                        Payment date &amp; time *

                                    </label>

                                    <div className="flex items-center w-full border-2 border-gray-100 rounded-xl bg-white focus-within:border-indigo-500 transition-all overflow-hidden">

                                        <input

                                            type="date"

                                            required

                                            value={invoiceDate}

                                            onChange={(e) => setInvoiceDate(e.target.value)}

                                            aria-label="Payment date"

                                            className="flex-1 min-w-0 px-2.5 sm:px-3 py-2 text-[10.5px] sm:text-xs font-black text-gray-900 bg-transparent outline-none"

                                        />

                                        <div className="h-5 w-px bg-gray-200 shrink-0" />

                                        <input

                                            type="time"

                                            value={invoiceTime}

                                            onChange={(e) => setInvoiceTime?.(e.target.value)}

                                            aria-label="Select time"

                                            className="w-[100px] sm:w-[125px] shrink-0 px-2 sm:px-3 py-2 text-[10.5px] sm:text-xs font-black text-gray-900 bg-transparent outline-none cursor-pointer"

                                        />

                                    </div>

                                </div>



                                {/* Live Auto-Calculation Breakdown Card */}

                                {(() => {

                                    const count = Number(invoiceStudentCount) || 0;

                                    const rate = Number(invoiceRatePerStudentMonth) || activeInvoicePricing.ratePerStudentMonth;

                                    const months = selectedInvoiceMonths;

                                    const gross = count * rate * months;

                                    // Use tenant-specific custom discount when enabled, otherwise global setting
                                    const stdDiscPct = activeInvoicePricing.discountPercent;

                                    const stdDiscAmount = Math.round(gross * (stdDiscPct / 100));

                                    const extraVal = Number(invoiceExtraDiscountValue) || 0;

                                    const extraAmount = invoiceExtraDiscountType === "amount" ? extraVal : Math.round(gross * (extraVal / 100));

                                    const netCalculated = Math.max(0, gross - stdDiscAmount - extraAmount);



                                    return (

                                        <div className="p-0 bg-transparent border-0 rounded-none sm:bg-indigo-50/70 sm:border sm:border-indigo-200/80 sm:p-3.5 sm:rounded-2xl text-[9.5px] sm:text-[10px] space-y-2 font-sans">

                                            <div className="flex items-center justify-between text-indigo-900 font-bold text-[10px]">

                                                <span>📊 Live plan calculation</span>

                                                <span className="text-indigo-600 font-bold">{count} students × ₹{rate} × {months} mo</span>

                                            </div>

                                            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-slate-700">

                                                <div className="bg-white p-2 rounded-xl border border-indigo-100">

                                                    <span className="text-[9px] text-slate-400 font-bold block">Gross subtotal</span>

                                                    <span className="font-black text-slate-900">₹{gross.toLocaleString("en-IN")}</span>

                                                </div>

                                                <div className="bg-white p-2 rounded-xl border border-indigo-100">

                                                    <span className="text-[9px] text-pink-600 font-bold block">{activeInvoicePricing.hasCustomDiscount ? `Custom disc (${stdDiscPct}%)` : `Plan disc (${stdDiscPct}%)`}</span>

                                                    <span className="font-black text-pink-600">-₹{stdDiscAmount.toLocaleString("en-IN")}</span>

                                                </div>

                                                <div className="bg-white p-2 rounded-xl border border-indigo-100">

                                                    <span className="text-[9px] text-purple-600 font-bold block">Extra concession</span>

                                                    <span className="font-black text-purple-600">-₹{extraAmount.toLocaleString("en-IN")}</span>

                                                </div>

                                                <div className="bg-white p-2 rounded-xl border border-indigo-100">

                                                    <span className="text-[9px] text-emerald-600 font-bold block">Net total</span>

                                                    <span className="font-black text-emerald-700">₹{netCalculated.toLocaleString("en-IN")}</span>

                                                </div>

                                            </div>

                                            <div className="flex justify-end pt-1">

                                                <button

                                                    type="button"

                                                    onClick={() => setInvoiceAmount(String(netCalculated))}

                                                    className="px-2.5 py-1 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-[10px] font-bold transition-all shadow-xs cursor-pointer active:scale-95"

                                                >

                                                    ⚡ Apply calculated net amount (₹{netCalculated.toLocaleString("en-IN")})

                                                </button>

                                            </div>

                                        </div>

                                    );

                                })()}



                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">

                                    {/* Amount */}

                                    <div>

                                        <label className="block text-[11px] font-bold text-gray-500 mb-1.5">

                                            Final total amount (₹) *

                                        </label>

                                        <div className="relative">

                                            <span className="absolute left-3.5 top-2.5 text-sm font-black text-gray-400">₹</span>

                                            <input

                                                type="number"

                                                min="0"

                                                step="1"

                                                required

                                                placeholder="0"

                                                value={invoiceAmount}

                                                onChange={(e) => setInvoiceAmount(e.target.value)}

                                                className="w-full border-2 border-gray-100 rounded-xl pl-8 pr-4 py-2 text-xs font-black text-gray-900 bg-white focus:border-indigo-500 outline-none transition-all"

                                            />

                                        </div>

                                    </div>



                                    {/* Extra / Special Discount Selector (% or Direct ₹) */}

                                    <div>

                                        <div className="flex items-center justify-between mb-1.5">

                                            <label className="text-[11px] font-bold text-gray-500">

                                                Extra discount ({invoiceExtraDiscountType === "amount" ? "Direct ₹" : "% wise"})

                                            </label>

                                            <div className="flex items-center bg-slate-100 p-0.5 rounded-lg border border-slate-200">

                                                <button

                                                    type="button"

                                                    onClick={() => setInvoiceExtraDiscountType("amount")}

                                                    className={`px-2 py-0.5 rounded text-[9px] font-bold transition-all cursor-pointer whitespace-nowrap ${

                                                        invoiceExtraDiscountType === "amount"

                                                            ? "bg-purple-600 text-white shadow-xs"

                                                            : "text-slate-500 hover:text-slate-800"

                                                    }`}

                                                >

                                                    Direct ₹

                                                </button>

                                                <button

                                                    type="button"

                                                    onClick={() => setInvoiceExtraDiscountType("percent")}

                                                    className={`px-2 py-0.5 rounded text-[9px] font-bold transition-all cursor-pointer whitespace-nowrap ${

                                                        invoiceExtraDiscountType === "percent"

                                                            ? "bg-purple-600 text-white shadow-xs"

                                                            : "text-slate-500 hover:text-slate-800"

                                                    }`}

                                                >

                                                    % wise

                                                </button>

                                            </div>

                                        </div>

                                        <div className="relative">

                                            {invoiceExtraDiscountType === "amount" ? (

                                                <>

                                                    <span className="absolute left-3.5 top-2 text-xs font-black text-purple-700">₹</span>

                                                    <input

                                                        type="number"

                                                        min="0"

                                                        step="1"

                                                        placeholder="0"

                                                        value={invoiceExtraDiscountValue}

                                                        onChange={(e) => setInvoiceExtraDiscountValue(e.target.value)}

                                                        className="w-full border-2 border-gray-100 rounded-xl pl-8 pr-4 py-2 text-xs font-black text-purple-900 bg-white focus:border-indigo-500 outline-none transition-all placeholder:text-gray-300"

                                                    />

                                                </>

                                            ) : (

                                                <>

                                                    <input

                                                        type="number"

                                                        min="0"

                                                        max="100"

                                                        step="0.1"

                                                        placeholder="e.g. 10"

                                                        value={invoiceExtraDiscountValue}

                                                        onChange={(e) => setInvoiceExtraDiscountValue(e.target.value)}

                                                        className="w-full border-2 border-gray-100 rounded-xl pl-3.5 pr-8 py-2 text-xs font-black text-purple-900 bg-white focus:border-indigo-500 outline-none transition-all placeholder:text-gray-300"

                                                    />

                                                    <span className="absolute right-3.5 top-2 text-xs font-black text-purple-700">%</span>

                                                </>

                                            )}

                                        </div>

                                    </div>

                                </div>



                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">

                                    {/* UTR / Ref ID */}

                                    <div>

                                        <label className="block text-[11px] font-bold text-gray-500 mb-1.5">

                                            UTR / transaction ref ID

                                        </label>

                                        <input

                                            type="text"

                                            placeholder="e.g. 659864589235"

                                            value={invoiceUtr}

                                            onChange={(e) => setInvoiceUtr(e.target.value)}

                                            className="w-full border-2 border-gray-100 rounded-xl px-3.5 py-2 text-xs font-mono font-black text-gray-900 bg-white focus:border-indigo-500 outline-none transition-all uppercase placeholder:normal-case placeholder:font-sans"

                                        />

                                    </div>



                                    {/* Billing Type */}

                                    <div>

                                        <label className="block text-[11px] font-bold text-gray-500 mb-1.5">

                                            Billing classification

                                        </label>

                                        <select

                                            value={invoiceBillingType}

                                            onChange={(e) => setInvoiceBillingType(e.target.value as any)}

                                            className="w-full border-2 border-gray-100 rounded-xl px-3.5 py-2 text-xs font-black text-gray-900 bg-white focus:border-indigo-500 outline-none transition-all cursor-pointer"

                                        >

                                            <option value="Verified Payment">Verified Payment</option>

                                            <option value="Complimentary">Complimentary</option>

                                            <option value="Deferred Billing (On Credit)">Deferred Billing (On Credit)</option>

                                        </select>

                                    </div>

                                </div>



                                {/* Payment Source */}

                                <div>

                                    <label className="block text-[11px] font-bold text-gray-500 mb-1.5">

                                        Payment method / source

                                    </label>

                                    <select

                                        value={invoicePaymentSource}

                                        onChange={(e) => setInvoicePaymentSource(e.target.value)}

                                        className="w-full border-2 border-gray-100 rounded-xl px-3.5 py-2 text-xs font-black text-gray-900 bg-white focus:border-indigo-500 outline-none transition-all cursor-pointer"

                                    >

                                        <option value="Direct Bank / UPI Transfer (UTR Verified)">Direct Bank / UPI Transfer (UTR Verified)</option>

                                        <option value="Online Payment Gateway (Razorpay)">Online Payment Gateway (Razorpay)</option>

                                        <option value="Direct Bank Transfer">Direct Bank Transfer</option>

                                        <option value="Complimentary License">Complimentary License</option>

                                        <option value="Offline Cheque / Cash">Offline Cheque / Cash</option>

                                    </select>

                                </div>



                                {/* Payment Proof Screenshot Upload (Cloudflare R2) */}

                                <div className="p-0 bg-transparent border-0 rounded-none sm:p-3.5 sm:bg-slate-50 sm:border sm:border-slate-200/70 sm:rounded-2xl space-y-2">

                                    <label className="text-[9.5px] sm:text-[11px] font-bold text-slate-600 flex items-center justify-between gap-2">

                                        <span className="truncate">📥 Payment proof screenshot (Cloudflare R2 CDN)</span>

                                        <span className="text-[8px] sm:text-[9px] text-emerald-600 font-bold shrink-0 whitespace-nowrap">100% permanent</span>

                                    </label>

                                    <div className="flex items-center gap-3">

                                        {invoiceScreenshotUrl && (

                                            <div className="w-12 h-12 rounded-xl border border-slate-300 overflow-hidden shrink-0 bg-white">

                                                <img src={invoiceScreenshotUrl} alt="Proof thumbnail" className="w-full h-full object-cover" />

                                            </div>

                                        )}

                                        <div className="flex-1 space-y-1.5">

                                            <input

                                                type="file"

                                                accept="image/*"

                                                disabled={isUploadingProof}

                                                onChange={(e) => {

                                                    const file = e.target.files?.[0];

                                                    if (file) handleProofFileUpload(file);

                                                }}

                                                className="w-full border border-slate-200 rounded-xl px-2.5 py-1 text-xs bg-white file:mr-3 file:py-1 file:px-2.5 file:rounded-lg file:border-0 file:text-[10px] file:font-bold file:bg-indigo-50 file:text-indigo-700 hover:file:bg-indigo-100 cursor-pointer"

                                            />

                                            {isUploadingProof && (

                                                <p className="text-[9px] text-indigo-600 font-bold animate-pulse">Uploading screenshot to Cloudflare R2...</p>

                                            )}

                                        </div>

                                        {invoiceScreenshotUrl && (

                                            <button

                                                type="button"

                                                onClick={() => setInvoiceScreenshotUrl("")}

                                                className="text-[9px] text-red-600 hover:text-red-700 font-black uppercase px-2 py-1 bg-red-50 hover:bg-red-100 rounded-lg border border-red-100 transition-all cursor-pointer"

                                            >

                                                Remove

                                            </button>

                                        )}

                                    </div>

                                </div>



                                {/* Remarks */}

                                <div>

                                    <label className="block text-[10px] font-black text-gray-500 uppercase tracking-widest mb-1.5">

                                        Remarks & Invoice Notes

                                    </label>

                                    <input

                                        type="text"

                                        placeholder="e.g. Annual renewal payment for 500 students"

                                        value={invoiceRemarks}

                                        onChange={(e) => setInvoiceRemarks(e.target.value)}

                                        className="w-full border-2 border-gray-100 rounded-xl px-3.5 py-2 text-xs font-bold text-gray-900 bg-white focus:border-indigo-500 outline-none transition-all"

                                    />

                                </div>

                            </form>

                        </div>



                        {/* Modal Footer */}

                        <div className="p-4 sm:p-5 border-t border-gray-100 bg-gray-50 flex items-center justify-between gap-3 shrink-0">

                            <button

                                type="button"

                                onClick={() => setInvoiceModalOpen(false)}

                                className="px-4 py-2.5 rounded-xl border border-gray-200 text-gray-600 font-bold text-xs hover:bg-gray-100 transition-all cursor-pointer"

                            >

                                Cancel

                            </button>

                            <button

                                type="submit"

                                form="boss-invoice-form"

                                disabled={isSavingInvoice}

                                className="px-6 py-2.5 rounded-xl bg-indigo-600 text-white font-bold text-xs hover:bg-indigo-700 active:scale-95 transition-all shadow-md shadow-indigo-500/20 disabled:opacity-50 flex items-center gap-1.5 cursor-pointer"

                            >

                                {isSavingInvoice ? (

                                    <>

                                        <Loader2 className="w-3 h-3 animate-spin" />

                                        Saving...

                                    </>

                                ) : invoiceModalMode === "create" ? (

                                    <>

                                        <Plus className="w-3.5 h-3.5" />

                                        Generate invoice

                                    </>

                                ) : (

                                    <>

                                        <Edit3 className="w-3.5 h-3.5" />

                                        Save changes

                                    </>

                                )}



                            </button>

                        </div>

                    </div>

                </div>

            )}



            {/* Subscription History Modal for Specific Tenant Node */}

            {selectedSubscriptionTenant && (() => {

                const tenantLogs = selectedTenantLogs;
                const totalApproved = tenantLogs.reduce((acc: number, curr: any) => acc + (Number(curr.amount) || 0), 0);
                const recordsToRender = showAllHistory
                    ? tenantLogs.map((log: any, idx: number) => ({ log, idx }))
                    : selectedHistoryLog
                    ? [{ log: selectedHistoryLog, idx: selectedHistoryIndex }]
                    : [];

                return (
                    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-2.5 sm:p-4 animate-in fade-in">
                        <div className="bg-white rounded-2xl sm:rounded-3xl border border-slate-200 shadow-2xl max-w-2xl w-full max-h-[88vh] flex flex-col overflow-hidden animate-in zoom-in-95 duration-200">
                            {/* Header */}
                            <div className="p-2.5 sm:p-3.5 border-b border-slate-100 bg-gradient-to-r from-slate-50 via-white to-blue-50/40 shrink-0 space-y-2 sm:space-y-0 sm:flex sm:items-center sm:justify-between sm:gap-2">
                                {/* Top row (mobile): Icon + Title/Tenant + Close X */}
                                <div className="flex items-start sm:items-center justify-between gap-2 min-w-0">
                                    <div className="flex items-center gap-2 min-w-0">
                                        <div className="w-6.5 h-6.5 sm:w-7.5 sm:h-7.5 rounded-lg sm:rounded-xl bg-blue-50 border border-blue-100 flex items-center justify-center shrink-0">
                                            <CreditCard className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-blue-600" />
                                        </div>
                                        <div className="min-w-0">
                                            <div className="flex items-center gap-1.5 min-w-0">
                                                <h3 className="text-[10px] sm:text-[11px] font-black text-slate-900 uppercase tracking-tight whitespace-nowrap">
                                                    Subscription History
                                                </h3>
                                                <span className="text-[6.5px] sm:text-[7px] font-black uppercase tracking-wider px-1.5 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200 shrink-0 whitespace-nowrap">
                                                    {tenantLogs.length} {tenantLogs.length === 1 ? "Record" : "Records"}
                                                </span>
                                            </div>
                                            <p className="text-[8px] sm:text-[9px] text-slate-500 font-semibold truncate mt-0.5">
                                                {selectedSubscriptionTenant.name}
                                            </p>
                                        </div>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={() => setSelectedSubscriptionTenant(null)}
                                        className="sm:hidden w-6 h-6 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center transition-colors cursor-pointer shrink-0"
                                        aria-label="Close"
                                    >
                                        <X className="w-3 h-3" />
                                    </button>
                                </div>

                                {/* Controls row (mobile: cleanly stacked below; desktop: right-aligned inline) */}
                                <div className="flex items-center justify-between sm:justify-end gap-1.5 shrink-0">
                                    {!showAllHistory ? (
                                        <SubscriptionDateSelector
                                            records={tenantLogs}
                                            selectedIndex={selectedHistoryIndex}
                                            onSelectIndex={setSelectedHistoryIndex}
                                        />
                                    ) : (
                                        <span className="sm:hidden text-[7.5px] font-bold text-slate-400 uppercase tracking-wider">
                                            All Payments List
                                        </span>
                                    )}
                                    {tenantLogs.length > 0 && (
                                        <button
                                            type="button"
                                            onClick={() => setShowAllHistory((prev) => !prev)}
                                            className={`h-6 sm:h-6.5 px-2 rounded-lg border text-[7.5px] sm:text-[8px] font-black uppercase tracking-wider flex items-center gap-1 transition-all cursor-pointer active:scale-95 shrink-0 whitespace-nowrap ${
                                                showAllHistory
                                                    ? "bg-indigo-600 text-white border-indigo-600 shadow-2xs"
                                                    : "bg-slate-50 hover:bg-slate-100 text-slate-700 border-slate-200"
                                            }`}
                                            title={showAllHistory ? "Switch back to single date view" : "View all payments as a list"}
                                        >
                                            <List className="w-2.5 h-2.5 shrink-0" />
                                            <span>{showAllHistory ? "Single View" : `List All (${tenantLogs.length})`}</span>
                                        </button>
                                    )}
                                    <button
                                        type="button"
                                        onClick={() => setSelectedSubscriptionTenant(null)}
                                        className="hidden sm:flex w-6.5 h-6.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 items-center justify-center transition-colors cursor-pointer shrink-0"
                                        aria-label="Close"
                                    >
                                        <X className="w-3.5 h-3.5" />
                                    </button>
                                </div>
                            </div>

                            {/* Body - Single or Full List View */}
                            <div className="p-2.5 sm:p-3.5 overflow-y-auto space-y-1.5 flex-1">
                                {tenantLogs.length === 0 ? (
                                    <div className="py-8 text-center flex flex-col items-center gap-1.5">
                                        <div className="w-9 h-9 rounded-full bg-slate-100 flex items-center justify-center text-slate-400">
                                            <CreditCard className="w-4 h-4" />
                                        </div>
                                        <p className="text-slate-500 font-bold text-[9.5px] sm:text-[10.5px]">No subscription or billing records found for this node.</p>
                                        <p className="text-[8px] text-slate-400">Approved payments, complimentary access, and custom invoices will appear here.</p>
                                    </div>
                                ) : (
                                    recordsToRender.map(({ log, idx }) => (
                                        <div key={log.id || idx} className="bg-slate-50/70 hover:bg-slate-50 border border-slate-200/80 rounded-xl p-2 sm:p-2.5 space-y-1 transition-all shadow-2xs">
                                            {/* Line 1: Order, College, Date, Proof & Amount */}
                                            <div className="flex items-center justify-between gap-1.5">
                                                <div className="flex items-center gap-1 min-w-0 flex-1">
                                                    <span className="text-[6.5px] sm:text-[7px] font-black px-1 py-0.5 rounded bg-white text-indigo-700 border border-slate-200 shrink-0">
                                                        #{idx + 1}
                                                    </span>
                                                    <span className="font-bold text-slate-900 text-[8.5px] sm:text-[9.5px] leading-tight truncate" title={log.tenantName}>
                                                        {log.tenantName}
                                                    </span>
                                                    {log.screenshotUrl && (
                                                        <a
                                                            href={log.screenshotUrl}
                                                            target="_blank"
                                                            rel="noreferrer"
                                                            className="text-indigo-600 hover:text-indigo-800 text-[6px] bg-indigo-50 px-1 py-0.5 rounded border border-indigo-200 shrink-0 font-bold"
                                                            title="Proof Screenshot on Cloudflare R2"
                                                        >
                                                            📷
                                                        </a>
                                                    )}
                                                    <span className="text-[6.5px] sm:text-[7px] text-slate-400 font-medium shrink-0">
                                                        {formatDateDDMMYYYY(log.date)}
                                                    </span>
                                                </div>
                                                <div className="text-right shrink-0 font-black text-[9px] sm:text-[10.5px] text-slate-900">
                                                    {log.amount > 0 ? `₹${log.amount.toLocaleString("en-IN")}` : "₹0"}
                                                </div>
                                            </div>

                                            {/* Line 2: Plan Badge, Period, Students, UTR, Discount & Action Buttons */}
                                            <div className="flex items-center justify-between gap-1.5 pt-1 border-t border-slate-200/50">
                                                <div className="flex items-center flex-wrap gap-1 min-w-0">
                                                    <span className={`px-1 py-0.5 rounded text-[6px] sm:text-[6.5px] font-black uppercase tracking-tight ${
                                                        log.billingType === 'Verified Payment' ? 'bg-emerald-50 text-emerald-600 border border-emerald-100' :
                                                        log.billingType === 'Complimentary' ? 'bg-purple-50 text-purple-600 border border-purple-100' :
                                                        'bg-amber-50 text-amber-600 border border-amber-100'
                                                    }`}>
                                                        {log.billingType}
                                                    </span>
                                                    <span className="text-slate-600 font-bold text-[6.5px] sm:text-[7px] bg-white px-1 py-0.5 rounded border border-slate-200">
                                                        {log.billingPeriod}
                                                    </span>
                                                    <span className="text-slate-500 font-bold text-[6.5px] sm:text-[7px]">
                                                        {log.studentCount || 500} Std
                                                    </span>
                                                    {log.utr && log.utr !== "N/A" && (
                                                        <span className="font-mono text-[6px] sm:text-[6.5px] text-slate-500 truncate max-w-[85px]" title={log.utr}>
                                                            UTR:{log.utr}
                                                        </span>
                                                    )}
                                                    {log.extraDiscountAmount && Number(log.extraDiscountAmount) > 0 && (
                                                        <span className="text-[6px] sm:text-[6.5px] text-purple-600 font-black bg-purple-50 px-1 py-0.5 rounded border border-purple-100">
                                                            -₹{Number(log.extraDiscountAmount).toLocaleString("en-IN")}
                                                        </span>
                                                    )}
                                                </div>

                                                {/* Actions */}
                                                <div className="flex items-center gap-1 shrink-0">
                                                    <button
                                                        type="button"
                                                        onClick={() => handleViewInvoicePDF(log)}
                                                        className="px-1.5 py-0.5 bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 rounded text-[6.5px] sm:text-[7px] font-black uppercase tracking-wider active:scale-95 flex items-center gap-0.5 cursor-pointer"
                                                        title="View PDF"
                                                    >
                                                        <FileText className="w-2.5 h-2.5" /> PDF
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={() => {
                                                            setSelectedSubscriptionTenant(null);
                                                            handleOpenEditInvoiceModal(log);
                                                        }}
                                                        className="p-0.5 sm:p-1 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 rounded active:scale-95 cursor-pointer"
                                                        title="Edit"
                                                    >
                                                        <Edit3 className="w-2.5 h-2.5" />
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={() => handleDeleteInvoice(log.id, log.tenantName)}
                                                        disabled={isDeletingInvoiceId === log.id}
                                                        className="p-0.5 sm:p-1 bg-red-50 hover:bg-red-100 text-red-600 border border-red-200 rounded active:scale-95 disabled:opacity-50 cursor-pointer"
                                                        title="Delete"
                                                    >
                                                        {isDeletingInvoiceId === log.id ? (
                                                            <Loader2 className="w-2.5 h-2.5 animate-spin" />
                                                        ) : (
                                                            <Trash2 className="w-2.5 h-2.5" />
                                                        )}
                                                    </button>
                                                </div>
                                            </div>
                                        </div>
                                    ))
                                )}
                            </div>

                            {/* Footer */}
                            <div className="p-2.5 sm:p-3 border-t border-slate-100 bg-slate-50 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 shrink-0">
                                <div className="flex items-center justify-between sm:block">
                                    <p className="text-[6px] sm:text-[6.5px] font-black text-slate-400 uppercase tracking-widest">Total Approved Billing</p>
                                    <p className="text-[10px] sm:text-[11px] font-black text-slate-900">₹{totalApproved.toLocaleString("en-IN")}</p>
                                </div>
                                <div className="flex items-center justify-end gap-1.5 flex-wrap">
                                    {handleRetrieveAllInvoicesFromR2 && (
                                        <button
                                            type="button"
                                            onClick={handleRetrieveAllInvoicesFromR2}
                                            disabled={isRetrievingR2}
                                            className="px-2 py-1 rounded-lg bg-sky-600 hover:bg-sky-700 text-white font-black text-[7px] sm:text-[7.5px] uppercase tracking-wider active:scale-95 transition-all shadow-2xs flex items-center gap-1 cursor-pointer disabled:opacity-50 whitespace-nowrap"
                                            title="Deep-scan & sync all permanent invoices from Cloudflare R2"
                                        >
                                            {isRetrievingR2 ? (
                                                <>
                                                    <Loader2 className="w-2.5 h-2.5 animate-spin" /> Syncing...
                                                </>
                                            ) : (
                                                <>
                                                    <Cloud className="w-2.5 h-2.5" /> Sync R2
                                                </>
                                            )}
                                        </button>
                                    )}
                                    <button
                                        type="button"
                                        onClick={() => {
                                            const tenantToInvoice = selectedSubscriptionTenant;
                                            setSelectedSubscriptionTenant(null);
                                            handleOpenCreateInvoiceModal(tenantToInvoice);
                                        }}
                                        className="px-2 py-1 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-black text-[7px] sm:text-[7.5px] uppercase tracking-wider active:scale-95 transition-all shadow-2xs flex items-center gap-1 cursor-pointer whitespace-nowrap"
                                    >
                                        <Plus className="w-2.5 h-2.5" /> New Invoice
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setSelectedSubscriptionTenant(null)}
                                        className="px-2 py-1 rounded-lg border border-slate-200 bg-white text-slate-600 font-black text-[7px] sm:text-[7.5px] uppercase tracking-wider hover:bg-slate-100 transition-all cursor-pointer"
                                    >
                                        Close
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>
                );

            })()}

    </>
  );
}
