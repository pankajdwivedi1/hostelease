"use client";

import React, { useMemo, useState } from "react";
import { Cloud, FileText, Loader2, Trash2, Plus, Edit3, Search, X, RefreshCw } from "lucide-react";
import { formatDateDDMMYYYY, formatDateTimeDDMMYYYY, parseFlexibleDate } from "@/lib/dateFormat";

const MONTH_LABELS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

function getLogMonthKey(log: any): { key: string; label: string } | null {
  const dt = parseFlexibleDate(log?.date || log?.createdAt);
  if (!dt) return null;
  const ist = new Date(dt.getTime() + 5.5 * 60 * 60 * 1000);
  const year = ist.getUTCFullYear();
  const month = ist.getUTCMonth();
  return {
    key: `${year}-${String(month + 1).padStart(2, "0")}`,
    label: `${MONTH_LABELS[month]} ${year}`,
  };
}

export interface SuperAdminBillingAndAuditViewsProps {
  viewMode: string;

  // Billing View Props
  billingLogs: any[];
  loadingBilling: boolean;
  fetchBillingLedger?: () => void;
  handleRetrieveAllInvoicesFromR2?: () => void;
  isRetrievingR2?: boolean;
  handleOpenCreateInvoiceModal?: (tenant?: any) => void;
  handleOpenEditInvoiceModal?: (invoice: any) => void;
  handleViewInvoicePDF?: (invoice: any) => void;
  handleDeleteInvoice?: (id: string, tenantName: string) => Promise<void> | void;
  isDeletingInvoiceId?: string | null;
  handleMoveRow?: (fromIndex: number, toIndex: number) => void;
  handleQuickSort?: (type: "date-desc" | "date-asc" | "amount-desc") => void;
  isReorderingLedger?: boolean;

  // Audit View Props
  auditLogs: any[];
  loadingLogs: boolean;
  fetchAuditLogs?: () => void;
  selectedAuditTimestamps?: any;
  handleSelectAllAuditLogs?: () => void;
  handleToggleAuditLog?: (timestamp: string) => void;
  handleDeleteSelectedAuditLogs?: () => void;
  handleClearAllAuditLogs?: () => void;
  isDeletingLogs?: boolean;
}

export default function SuperAdminBillingAndAuditViews({
  viewMode,
  billingLogs,
  loadingBilling,
  fetchBillingLedger,
  handleRetrieveAllInvoicesFromR2,
  isRetrievingR2 = false,
  handleOpenCreateInvoiceModal,
  handleOpenEditInvoiceModal,
  handleViewInvoicePDF,
  handleDeleteInvoice,
  isDeletingInvoiceId,
  auditLogs,
  loadingLogs,
  fetchAuditLogs,
  selectedAuditTimestamps,
  handleSelectAllAuditLogs,
  handleToggleAuditLog,
  handleDeleteSelectedAuditLogs,
  handleClearAllAuditLogs,
  isDeletingLogs = false,
}: SuperAdminBillingAndAuditViewsProps) {
  const [tenantSearchInput, setTenantSearchInput] = useState("");
  const [monthFilter, setMonthFilter] = useState("all");
  const [sortOrder, setSortOrder] = useState<"date-desc" | "date-asc" | "amount-desc" | "amount-asc">("date-desc");

  const monthOptions = useMemo(() => {
    const map = new Map<string, string>();
    (billingLogs || []).forEach((log) => {
      const m = getLogMonthKey(log);
      if (m && !map.has(m.key)) {
        map.set(m.key, m.label);
      }
    });
    return Array.from(map.entries())
      .sort((a, b) => b[0].localeCompare(a[0]))
      .map(([key, label]) => ({ key, label }));
  }, [billingLogs]);

  const filteredLogs = useMemo(() => {
    const q = tenantSearchInput.trim().toLowerCase();
    const filtered = (billingLogs || []).filter((log) => {
      if (monthFilter !== "all") {
        const m = getLogMonthKey(log);
        if (!m || m.key !== monthFilter) return false;
      }
      if (q) {
        const fields = [
          log?.tenantName || "",
          log?.tenantSlug || "",
          log?.tenantId || "",
          log?.utr || "",
          log?.id || "",
          log?.remarks || "",
        ];
        if (!fields.some((f) => String(f).toLowerCase().includes(q))) return false;
      }
      return true;
    });

    const sorted = [...filtered];
    sorted.sort((a, b) => {
      const timeA = parseFlexibleDate(a?.date || a?.createdAt)?.getTime() || 0;
      const timeB = parseFlexibleDate(b?.date || b?.createdAt)?.getTime() || 0;
      const amtA = Number(a?.amount) || 0;
      const amtB = Number(b?.amount) || 0;
      if (sortOrder === "date-asc") return timeA - timeB;
      if (sortOrder === "amount-desc") return amtB - amtA;
      if (sortOrder === "amount-asc") return amtA - amtB;
      return timeB - timeA;
    });
    return sorted;
  }, [billingLogs, monthFilter, tenantSearchInput, sortOrder]);

  const summary = useMemo(() => {
    let collected = 0;
    let deferred = 0;
    let complimentary = 0;
    filteredLogs.forEach((log) => {
      const amt = Number(log?.amount) || 0;
      if (log?.billingType === "Verified Payment") {
        collected += amt;
      } else if (log?.billingType === "Complimentary") {
        complimentary += 1;
      } else {
        deferred += amt;
      }
    });
    return { collected, deferred, complimentary };
  }, [filteredLogs]);

  const hasActiveFilters = tenantSearchInput.trim().length > 0 || monthFilter !== "all";

  const clearFilters = () => {
    setTenantSearchInput("");
    setMonthFilter("all");
  };

  if (viewMode === "billing") {
    return (
      <div className="bg-white p-3 sm:p-5 rounded-2xl sm:rounded-3xl border border-slate-100 shadow-xs space-y-3">
        {/* Compact Toolbar: Tenant Search + Search Button + Month Filter + Sort + Actions */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2">
          {/* Left: Tenant Search Form + Month + Sort */}
          <div className="flex flex-wrap items-center gap-1.5 min-w-0">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                setTenantSearchInput((prev) => prev.trim());
              }}
              className="flex items-center gap-1 w-full sm:w-auto"
            >
              <div className="relative flex-1 sm:w-52">
                <Search className="w-3 h-3 text-slate-400 absolute left-2 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={tenantSearchInput}
                  onChange={(e) => setTenantSearchInput(e.target.value)}
                  placeholder="Search tenant, UTR..."
                  aria-label="Search tenant in billing ledger"
                  className="w-full h-7 pl-6.5 pr-6 bg-slate-50 border border-slate-200 rounded-lg text-[10px] font-semibold text-slate-800 placeholder:text-slate-400 focus:bg-white focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500/20 outline-none transition-all"
                />
                {tenantSearchInput && (
                  <button
                    type="button"
                    onClick={() => setTenantSearchInput("")}
                    title="Clear search"
                    className="absolute right-1.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                  >
                    <X className="w-3 h-3" />
                  </button>
                )}
              </div>
              <button
                type="submit"
                className="h-7 px-2.5 bg-slate-800 hover:bg-slate-900 text-white rounded-lg text-[9px] font-bold uppercase tracking-wider flex items-center gap-1 transition-all cursor-pointer active:scale-95 shrink-0"
              >
                <Search className="w-2.5 h-2.5" />
                Search
              </button>
            </form>

            <select
              value={monthFilter}
              onChange={(e) => setMonthFilter(e.target.value)}
              aria-label="Filter by month"
              className="h-7 bg-slate-50 hover:bg-slate-100 text-slate-700 border border-slate-200 px-2 rounded-lg text-[9px] font-bold uppercase tracking-wide cursor-pointer focus:outline-none"
            >
              <option value="all">All Months</option>
              {monthOptions.map((m) => (
                <option key={m.key} value={m.key}>
                  {m.label}
                </option>
              ))}
            </select>

            <select
              value={sortOrder}
              onChange={(e) => setSortOrder(e.target.value as any)}
              aria-label="Sort transactions"
              className="h-7 bg-slate-50 hover:bg-slate-100 text-slate-700 border border-slate-200 px-2 rounded-lg text-[9px] font-bold uppercase tracking-wide cursor-pointer focus:outline-none"
            >
              <option value="date-desc">Date: Newest</option>
              <option value="date-asc">Date: Oldest</option>
              <option value="amount-desc">Amount: High–Low</option>
              <option value="amount-asc">Amount: Low–High</option>
            </select>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={clearFilters}
                className="h-7 px-2 rounded-lg text-[9px] font-bold text-rose-600 bg-rose-50 hover:bg-rose-100 border border-rose-200 cursor-pointer transition-all"
              >
                Reset
              </button>
            )}
          </div>

          {/* Right: Action Buttons */}
          <div className="flex flex-wrap items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={handleRetrieveAllInvoicesFromR2}
              disabled={isRetrievingR2}
              className="h-7 bg-sky-600 hover:bg-sky-700 text-white px-2.5 rounded-lg text-[9px] font-bold uppercase tracking-wider active:scale-95 transition-all flex items-center gap-1 cursor-pointer disabled:opacity-50 whitespace-nowrap"
              title="Deep-scan & retrieve all permanent invoices stored on Cloudflare R2 bucket"
            >
              {isRetrievingR2 ? (
                <>
                  <Loader2 className="w-3 h-3 animate-spin" /> Syncing R2...
                </>
              ) : (
                <>
                  <Cloud className="w-3 h-3 shrink-0" /> Cloudflare R2
                </>
              )}
            </button>

            <button
              type="button"
              onClick={fetchBillingLedger}
              disabled={loadingBilling}
              className="h-7 bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100 px-2.5 rounded-lg text-[9px] font-bold uppercase tracking-wider active:scale-95 transition-all flex items-center gap-1 cursor-pointer disabled:opacity-50 whitespace-nowrap"
            >
              <RefreshCw className={`w-2.5 h-2.5 shrink-0 ${loadingBilling ? "animate-spin" : ""}`} />
              {loadingBilling ? "Syncing..." : "Refresh"}
            </button>

            <button
              type="button"
              onClick={() => handleOpenCreateInvoiceModal?.()}
              className="h-7 bg-indigo-600 hover:bg-indigo-700 text-white px-2.5 rounded-lg text-[9px] font-bold uppercase tracking-wider active:scale-95 transition-all flex items-center gap-1 cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-3 h-3 shrink-0" />
              Generate Invoice
            </button>
          </div>
        </div>

        {/* Compact Summary Strip (Updates with active filters/search) */}
        <div className="flex flex-wrap items-center gap-1.5 pb-2 border-b border-slate-100 text-[9px] font-bold">
          <span className="px-2 py-0.5 rounded-md bg-slate-50 border border-slate-200 text-slate-600">
            Showing:{" "}
            <strong className="text-slate-900">
              {hasActiveFilters ? `${filteredLogs.length}/${billingLogs.length}` : billingLogs.length}
            </strong>
          </span>
          <span className="px-2 py-0.5 rounded-md bg-emerald-50 border border-emerald-200 text-emerald-700">
            Collected: <strong>₹{summary.collected.toLocaleString("en-IN")}</strong>
          </span>
          <span className="px-2 py-0.5 rounded-md bg-amber-50 border border-amber-200 text-amber-700">
            On Credit: <strong>₹{summary.deferred.toLocaleString("en-IN")}</strong>
          </span>
          <span className="px-2 py-0.5 rounded-md bg-purple-50 border border-purple-200 text-purple-700">
            Complimentary: <strong>{summary.complimentary}</strong>
          </span>
        </div>

        {/* Mobile Multi-Row Compact Card List */}
        <div className="sm:hidden space-y-1.5">
          {filteredLogs.length === 0 ? (
            <div className="py-8 text-center text-slate-400 italic text-[10px]">
              {billingLogs.length === 0 ? "No billing records found." : "No matching invoices found."}
            </div>
          ) : (
            filteredLogs.map((log, idx) => (
              <div key={log.id || idx} className="bg-slate-50/70 border border-slate-200/70 rounded-xl p-2 space-y-1">
                <div className="flex items-center justify-between gap-1.5">
                  <div className="flex items-center gap-1 min-w-0 flex-1">
                    <span className="text-[8px] font-black px-1 py-0.2 rounded bg-white text-slate-500 border border-slate-200 shrink-0">
                      {idx + 1}
                    </span>
                    <span className="font-bold text-slate-900 text-[9.5px] leading-tight truncate" title={log.tenantName}>
                      {log.tenantName}
                    </span>
                    {log.screenshotUrl && (
                      <a
                        href={log.screenshotUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="text-indigo-600 hover:text-indigo-800 text-[7px] bg-indigo-50 px-1 py-0.2 rounded border border-indigo-200 shrink-0 font-bold"
                        title="Proof Screenshot on Cloudflare R2"
                      >
                        📷
                      </a>
                    )}
                    <span className="text-[7.5px] text-slate-400 font-medium shrink-0">
                      {formatDateDDMMYYYY(log.date)}
                    </span>
                  </div>
                  <div className="text-right shrink-0 font-black text-[10px] text-slate-900">
                    {Number(log.amount) > 0 ? `₹${Number(log.amount).toLocaleString("en-IN")}` : "₹0"}
                  </div>
                </div>

                <div className="flex items-center justify-between gap-1.5 pt-1 border-t border-slate-200/50">
                  <div className="flex items-center flex-wrap gap-1 min-w-0">
                    <span
                      className={`px-1 py-0.2 rounded text-[7px] font-black uppercase tracking-tight ${
                        log.billingType === "Verified Payment"
                          ? "bg-emerald-50 text-emerald-600 border border-emerald-100"
                          : log.billingType === "Complimentary"
                          ? "bg-purple-50 text-purple-600 border border-purple-100"
                          : "bg-amber-50 text-amber-600 border border-amber-100"
                      }`}
                    >
                      {log.billingType}
                    </span>
                    <span className="text-slate-600 font-bold text-[7.5px] bg-white px-1 py-0.2 rounded border border-slate-200">
                      {log.billingPeriod}
                    </span>
                    <span className="text-slate-500 font-semibold text-[7.5px]">
                      {log.studentCount || 500} Std
                    </span>
                    {log.utr && log.utr !== "N/A" && (
                      <span className="font-mono text-[7px] text-slate-500 truncate max-w-[75px]" title={log.utr}>
                        {log.utr}
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleViewInvoicePDF?.(log)}
                      className="px-1.5 py-0.5 bg-blue-50 text-blue-700 border border-blue-200 rounded text-[7.5px] font-bold uppercase active:scale-95 flex items-center gap-0.5"
                      title="View PDF"
                    >
                      <FileText className="w-2.5 h-2.5" /> PDF
                    </button>
                    <button
                      type="button"
                      onClick={() => handleOpenEditInvoiceModal?.(log)}
                      className="p-0.5 bg-indigo-50 text-indigo-700 border border-indigo-200 rounded active:scale-95"
                      title="Edit"
                    >
                      <Edit3 className="w-2.5 h-2.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteInvoice?.(log.id, log.tenantName)}
                      disabled={isDeletingInvoiceId === log.id}
                      className="p-0.5 bg-red-50 text-red-600 border border-red-200 rounded active:scale-95 disabled:opacity-50"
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

        {/* Desktop Multi-Row Compact Table View */}
        <div className="hidden sm:block overflow-x-auto">
          <table className="w-full text-left border-collapse text-[10px]">
            <thead>
              <tr className="border-b border-slate-100 bg-slate-50/70 text-slate-400 font-black uppercase tracking-wider text-[8.5px]">
                <th className="py-2 px-2.5 w-8">#</th>
                <th className="py-2 px-2.5 whitespace-nowrap">Date</th>
                <th className="py-2 px-2.5">Tenant / College</th>
                <th className="py-2 px-2.5 text-center">Std</th>
                <th className="py-2 px-2.5">Type</th>
                <th className="py-2 px-2.5 whitespace-nowrap">Period</th>
                <th className="py-2 px-2.5">UTR</th>
                <th className="py-2 px-2.5 text-right">Amount</th>
                <th className="py-2 px-2.5 text-center">Disc</th>
                <th className="py-2 px-2.5">Remarks</th>
                <th className="py-2 px-2.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100/80 font-semibold">
              {filteredLogs.length === 0 ? (
                <tr>
                  <td colSpan={11} className="py-8 text-center text-slate-400 italic text-[10px]">
                    {billingLogs.length === 0 ? "No billing records found." : "No matching invoices found."}
                  </td>
                </tr>
              ) : (
                filteredLogs.map((log, idx) => (
                  <tr key={log.id || idx} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-2 px-2.5 text-slate-400 text-[9px] font-bold">{idx + 1}</td>
                    <td className="py-2 px-2.5 text-slate-500 whitespace-nowrap text-[9.5px]">
                      {formatDateDDMMYYYY(log.date)}
                    </td>
                    <td className="py-2 px-2.5 text-slate-900 font-bold text-[10px]">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <span className="truncate max-w-[200px]" title={log.tenantName}>
                          {log.tenantName}
                        </span>
                        {log.screenshotUrl && (
                          <a
                            href={log.screenshotUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="text-indigo-600 hover:text-indigo-800 text-[7.5px] bg-indigo-50 px-1 py-0.2 rounded border border-indigo-200 shrink-0 font-bold"
                            title="View Payment Proof Screenshot on Cloudflare R2"
                          >
                            📷 Proof
                          </a>
                        )}
                      </div>
                    </td>
                    <td className="py-2 px-2.5 text-center">
                      <span className="px-1.5 py-0.5 bg-slate-100 rounded text-slate-700 text-[9px] font-bold">
                        {log.studentCount || 500}
                      </span>
                    </td>
                    <td className="py-2 px-2.5 whitespace-nowrap">
                      <span
                        className={`px-1.5 py-0.5 rounded text-[8px] font-black uppercase tracking-tight ${
                          log.billingType === "Verified Payment"
                            ? "bg-emerald-50 text-emerald-700 border border-emerald-100"
                            : log.billingType === "Complimentary"
                            ? "bg-purple-50 text-purple-700 border border-purple-100"
                            : "bg-amber-50 text-amber-700 border border-amber-100"
                        }`}
                      >
                        {log.billingType}
                      </span>
                    </td>
                    <td className="py-2 px-2.5 text-slate-600 whitespace-nowrap text-[9.5px]">
                      {log.billingPeriod}
                    </td>
                    <td
                      className="py-2 px-2.5 text-slate-600 font-mono text-[9px] select-all max-w-[110px] truncate"
                      title={log.utr || "N/A"}
                    >
                      {log.utr || "N/A"}
                    </td>
                    <td className="py-2 px-2.5 text-right text-slate-900 font-black text-[10px] whitespace-nowrap">
                      {Number(log.amount) > 0 ? `₹${Number(log.amount).toLocaleString("en-IN")}` : "₹0"}
                    </td>
                    <td className="py-2 px-2.5 text-center whitespace-nowrap">
                      {log.extraDiscountType === "amount" || (log.extraDiscountAmount && Number(log.extraDiscountAmount) > 0) ? (
                        <span className="px-1.5 py-0.5 rounded bg-purple-50 text-purple-700 font-bold border border-purple-200 text-[8px]">
                          -₹{(Number(log.extraDiscountAmount) || Number(log.extraDiscountValue) || 0).toLocaleString("en-IN")}
                        </span>
                      ) : log.extraDiscountPercent && Number(log.extraDiscountPercent) > 0 ? (
                        <span className="px-1.5 py-0.5 rounded bg-purple-50 text-purple-700 font-bold border border-purple-200 text-[8px]">
                          +{log.extraDiscountPercent}%
                        </span>
                      ) : (
                        <span className="text-slate-300">-</span>
                      )}
                    </td>
                    <td className="py-2 px-2.5 text-slate-500 text-[9px] max-w-[140px] truncate" title={log.remarks}>
                      {log.remarks || "-"}
                    </td>
                    <td className="py-2 px-2.5 text-right whitespace-nowrap">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          type="button"
                          onClick={() => handleViewInvoicePDF?.(log)}
                          className="px-2 py-0.5 bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 rounded text-[8.5px] font-bold uppercase tracking-wide transition-all cursor-pointer flex items-center gap-0.5 active:scale-95"
                          title="View / Print Official Tax Invoice PDF"
                        >
                          <FileText className="w-2.5 h-2.5" /> PDF
                        </button>
                        <button
                          type="button"
                          onClick={() => handleOpenEditInvoiceModal?.(log)}
                          className="px-2 py-0.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 rounded text-[8.5px] font-bold uppercase tracking-wide transition-all cursor-pointer flex items-center gap-0.5 active:scale-95"
                          title="Edit this invoice"
                        >
                          <Edit3 className="w-2.5 h-2.5" /> Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteInvoice?.(log.id, log.tenantName)}
                          disabled={isDeletingInvoiceId === log.id}
                          className="px-2 py-0.5 bg-red-50 hover:bg-red-100 text-red-600 border border-red-200 rounded text-[8.5px] font-bold uppercase tracking-wide transition-all cursor-pointer disabled:opacity-50 flex items-center gap-0.5 active:scale-95"
                          title="Delete this invoice"
                        >
                          {isDeletingInvoiceId === log.id ? (
                            <Loader2 className="w-2.5 h-2.5 animate-spin" />
                          ) : (
                            <Trash2 className="w-2.5 h-2.5" />
                          )}
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  if (viewMode === "audit") {
    return (
                            <div className="bg-white p-6 rounded-[24px] sm:rounded-[32px] border border-slate-100 shadow-sm">

                                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">

                                    <div>

                                        <h3 className="font-black text-gray-900 uppercase tracking-tight text-sm">Security Audit Trail</h3>

                                        <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest mt-0.5">

                                            Real-time log of administrative and infrastructure events • Stored in Supabase

                                        </p>

                                    </div>

                                    <div className="flex flex-wrap items-center gap-2">

                                        {selectedAuditTimestamps.length > 0 ? (

                                            <button

                                                onClick={handleDeleteSelectedAuditLogs}

                                                disabled={isDeletingLogs}

                                                className="bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-xl text-[9px] font-black uppercase tracking-widest active:scale-95 transition-all shadow-md shadow-red-500/20 disabled:opacity-50 flex items-center gap-1.5 animate-in fade-in"

                                            >

                                                🗑️ Delete Selected ({selectedAuditTimestamps.length})

                                            </button>

                                        ) : auditLogs.length > 0 ? (

                                            <button

                                                onClick={handleClearAllAuditLogs}

                                                disabled={isDeletingLogs}

                                                className="bg-slate-100 hover:bg-red-50 text-slate-600 hover:text-red-600 border border-slate-200 hover:border-red-200 px-4 py-2 rounded-xl text-[9px] font-black uppercase tracking-widest active:scale-95 transition-all disabled:opacity-50"

                                            >

                                                🧹 Clear All Logs

                                            </button>

                                        ) : null}



                                        <button 

                                            onClick={fetchAuditLogs}

                                            disabled={loadingLogs}

                                            className="bg-blue-50 text-blue-600 border border-blue-100 hover:bg-blue-100 px-4 py-2 rounded-xl text-[9px] font-black uppercase tracking-widest active:scale-95 transition-all flex items-center justify-center gap-2"

                                        >

                                            {loadingLogs ? 'Syncing...' : '🔄 Refresh Logs'}

                                        </button>

                                    </div>

                                </div>



                                <div className="overflow-x-auto">

                                    <table className="w-full text-left border-collapse text-[10px]">

                                        <thead>

                                            <tr className="border-b border-slate-100 text-slate-400 font-black uppercase tracking-wider text-[8px] bg-slate-50/50">

                                                <th className="py-3 px-4 w-10 text-center">

                                                    <input 

                                                        type="checkbox"

                                                        checked={auditLogs.length > 0 && selectedAuditTimestamps.length === auditLogs.length}

                                                        onChange={handleSelectAllAuditLogs}

                                                        className="w-3.5 h-3.5 rounded text-blue-600 focus:ring-blue-500 cursor-pointer"

                                                    />

                                                </th>

                                                <th className="py-3 px-4">Timestamp</th>

                                                <th className="py-3 px-4">Operator</th>

                                                <th className="py-3 px-4">Event Type</th>

                                                <th className="py-3 px-4">Details</th>

                                            </tr>

                                        </thead>

                                        <tbody className="divide-y divide-slate-50 font-bold">

                                            {auditLogs.length === 0 ? (

                                                <tr>

                                                    <td colSpan={5} className="py-12 text-center text-slate-400 italic">No audit records found on Supabase server.</td>

                                                </tr>

                                            ) : auditLogs.map((log: any, idx: number) => {

                                                const isSelected = selectedAuditTimestamps.includes(log.timestamp);

                                                return (

                                                    <tr key={log.timestamp || idx} className={`transition-colors ${isSelected ? 'bg-blue-50/50' : 'hover:bg-slate-50'}`}>

                                                        <td className="py-3 px-4 text-center">

                                                            <input 

                                                                type="checkbox"

                                                                checked={isSelected}

                                                                onChange={() => handleToggleAuditLog(log.timestamp)}

                                                                className="w-3.5 h-3.5 rounded text-blue-600 focus:ring-blue-500 cursor-pointer"

                                                            />

                                                        </td>

                                                        <td className="py-3 px-4 text-slate-500 whitespace-nowrap">{formatDateTimeDDMMYYYY(log.timestamp)}</td>

                                                        <td className="py-3 px-4 text-blue-600 font-black">{log.user}</td>

                                                        <td className="py-3 px-4">

                                                            <span className={`px-2 py-1 rounded-md text-[8px] font-black uppercase tracking-tighter ${

                                                                log.action?.includes('DESTROY') || log.action?.includes('DELETE') ? 'bg-red-50 text-red-600 border border-red-100' :

                                                                log.action?.includes('PROVISION') || log.action?.includes('RESTORE') ? 'bg-emerald-50 text-emerald-600 border border-emerald-100' :

                                                                log.action?.includes('SWITCH') ? 'bg-orange-50 text-orange-600 border border-orange-100' :

                                                                'bg-slate-50 text-slate-600 border border-slate-100'

                                                            }`}>

                                                                {log.action}

                                                            </span>

                                                        </td>

                                                        <td className="py-3 px-4 text-slate-700 leading-normal">{log.details}</td>

                                                    </tr>

                                                );

                                            })}

                                        </tbody>

                                    </table>

                                </div>

                            </div>
    );
  }

  return null;
}
