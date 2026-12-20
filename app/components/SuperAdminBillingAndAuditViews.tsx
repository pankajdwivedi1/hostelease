"use client";

import React from "react";
import { GripVertical, ArrowDown, Cloud, FileText, Loader2, Trash2, Plus, ArrowUp, Edit3 } from "lucide-react";
import { formatDateDDMMYYYY, formatDateTimeDDMMYYYY } from "@/lib/dateFormat";
import SubscriptionDateSelector, { useBillingCycleSelection } from "./SubscriptionDateSelector";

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
  handleMoveRow,
  handleQuickSort,
  isReorderingLedger = false,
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
  const {
    selectedIndex: selectedBillingIndex,
    setSelectedIndex: setSelectedBillingIndex,
    selectedRecord: selectedBillingLog,
  } = useBillingCycleSelection(billingLogs || []);

  if (viewMode === "billing") {
    return (
                            <div className="bg-white p-3.5 sm:p-8 rounded-2xl sm:rounded-[36px] border border-slate-100 shadow-xs sm:shadow-sm">

                                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4 mb-4 sm:mb-6">

                                    <div>

                                        <h3 className="font-black text-gray-900 uppercase tracking-tight text-xs sm:text-base">Subscription Billing Ledger</h3>

                                        <p className="text-[9px] sm:text-xs text-slate-400 font-bold uppercase tracking-wider sm:tracking-widest mt-0.5">Logs of all approved payments, complimentary setups, and deferred credits</p>

                                    </div>

                                    <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-center w-full sm:w-auto">

                                        <SubscriptionDateSelector
                                            records={billingLogs || []}
                                            selectedIndex={selectedBillingIndex}
                                            onSelectIndex={setSelectedBillingIndex}
                                            includeTenantInOptions
                                            className="col-span-2 sm:col-auto justify-between sm:justify-start"
                                        />

                                        {isReorderingLedger && (

                                            <span className="col-span-2 sm:col-auto text-[8.5px] sm:text-[9px] font-black text-indigo-600 bg-indigo-50 border border-indigo-100 px-2.5 py-1.5 rounded-lg animate-pulse flex items-center justify-center gap-1">

                                                <Loader2 className="w-3 h-3 animate-spin" /> Saving order...

                                            </span>

                                        )}

                                        <select

                                            defaultValue=""

                                            disabled={isReorderingLedger || billingLogs.length <= 1}

                                            onChange={(e) => {

                                                if (e.target.value) {

                                                    handleQuickSort(e.target.value as any);

                                                    e.target.value = "";

                                                }

                                            }}

                                            className="w-full sm:w-auto bg-slate-50 hover:bg-slate-100 text-slate-700 border border-slate-200 px-2 sm:px-3 py-2 rounded-xl text-[8.5px] sm:text-[9px] font-black uppercase tracking-wider transition-all cursor-pointer focus:outline-none truncate text-center"

                                            title="Quick sort transactions"

                                        >

                                            <option value="" disabled>↕ Sort Transactions</option>

                                            <option value="date-desc">📅 Date: Newest First</option>

                                            <option value="date-asc">📅 Date: Oldest First</option>

                                            <option value="amount-desc">💰 Amount: Highest First</option>

                                        </select>

                                        <button 

                                            onClick={handleRetrieveAllInvoicesFromR2}

                                            disabled={isRetrievingR2}

                                            className="w-full sm:w-auto bg-sky-600 hover:bg-sky-700 text-white px-2.5 sm:px-4 py-2 rounded-xl text-[8.5px] sm:text-[9px] font-black uppercase tracking-wider sm:tracking-widest active:scale-95 transition-all shadow-md shadow-sky-500/20 flex items-center justify-center gap-1 sm:gap-1.5 cursor-pointer disabled:opacity-50 whitespace-nowrap"

                                            title="Deep-scan & retrieve all permanent invoices stored on Cloudflare R2 bucket"

                                        >

                                            {isRetrievingR2 ? (

                                                <>

                                                    <Loader2 className="w-3.5 h-3.5 animate-spin" /> Retrieving...

                                                </>

                                            ) : (

                                                <>

                                                    <Cloud className="w-3.5 h-3.5 shrink-0" />

                                                    <span className="truncate">☁️ Cloudflare R2</span>

                                                </>

                                            )}

                                        </button>

                                        <button 

                                            onClick={() => handleOpenCreateInvoiceModal?.()}

                                            className="w-full sm:w-auto bg-indigo-600 hover:bg-indigo-700 text-white px-2.5 sm:px-4 py-2 rounded-xl text-[8.5px] sm:text-[9px] font-black uppercase tracking-wider sm:tracking-widest active:scale-95 transition-all shadow-md shadow-indigo-500/20 flex items-center justify-center gap-1 sm:gap-1.5 cursor-pointer whitespace-nowrap"

                                        >

                                            <Plus className="w-3.5 h-3.5 shrink-0" />

                                            <span className="truncate">Generate Invoice</span>

                                        </button>

                                        <button 

                                            onClick={fetchBillingLedger}

                                            disabled={loadingBilling}

                                            className="w-full sm:w-auto bg-emerald-50 text-emerald-600 border border-emerald-100 hover:bg-emerald-100 px-2.5 sm:px-4 py-2 rounded-xl text-[8.5px] sm:text-[9px] font-black uppercase tracking-wider sm:tracking-widest active:scale-95 transition-all flex items-center justify-center gap-1 sm:gap-2 cursor-pointer whitespace-nowrap"

                                        >

                                            <span className="truncate">{loadingBilling ? 'Syncing...' : '🔄 Refresh Ledger'}</span>

                                        </button>

                                    </div>

                                </div>



                                {/* Mobile Non-Scrollable 2-Line Header Bar */}

                                <div className="sm:hidden bg-slate-100/90 border border-slate-200/80 p-2.5 rounded-xl text-[8px] font-black uppercase tracking-wider text-slate-500 mb-2">

                                    <div className="flex justify-between items-center">

                                        <span>Institution / Tenant</span>

                                        <span>Amount</span>

                                    </div>

                                    <div className="flex justify-between items-center text-slate-400 pt-1 mt-1 border-t border-slate-200/60">

                                        <span>Billing Plan • Students • UTR</span>

                                        <span>Actions / PDF</span>

                                    </div>

                                </div>



                                {/* Mobile Non-Scrollable 2-Line Records */}

                                <div className="sm:hidden space-y-2">

                                    {billingLogs.length === 0 || !selectedBillingLog ? (

                                        <div className="py-8 text-center text-slate-400 italic text-xs">No billing records found.</div>

                                    ) : (

                                        [{ log: selectedBillingLog, idx: selectedBillingIndex }].map(({ log, idx }) => (

                                            <div key={log.id || idx} className="bg-slate-50/70 border border-slate-200/70 rounded-xl p-2 sm:p-2.5 space-y-1.5 transition-all">

                                                {/* Line 1: Order, College, Date, Proof & Amount */}

                                                <div className="flex items-center justify-between gap-1.5">

                                                    <div className="flex items-center gap-1 min-w-0 flex-1">

                                                        <span className="text-[6.5px] font-black px-1 py-0.2 rounded bg-white text-indigo-700 border border-slate-200 shrink-0">

                                                            #{idx + 1}

                                                        </span>

                                                        <span className="font-bold text-slate-900 text-[8px] sm:text-[10px] leading-tight truncate" title={log.tenantName}>

                                                            {log.tenantName}

                                                        </span>

                                                        {log.screenshotUrl && (

                                                            <a 

                                                                href={log.screenshotUrl} 

                                                                target="_blank" 

                                                                rel="noreferrer"

                                                                className="text-indigo-600 hover:text-indigo-800 text-[6.5px] bg-indigo-50 px-1 py-0.2 rounded border border-indigo-200 shrink-0 font-bold"

                                                                title="Proof Screenshot on Cloudflare R2"

                                                            >

                                                                📷

                                                            </a>

                                                        )}

                                                        <span className="text-[6.5px] text-slate-400 font-medium shrink-0">

                                                            ({formatDateDDMMYYYY(log.date)})

                                                        </span>

                                                    </div>

                                                    <div className="text-right shrink-0 font-black text-[9.5px] text-slate-900">

                                                        {log.amount > 0 ? `₹${log.amount.toLocaleString("en-IN")}` : "₹0"}

                                                    </div>

                                                </div>



                                                {/* Line 2: Plan Badge, Period, Students, UTR, Discount & Action Buttons */}

                                                <div className="flex items-center justify-between gap-1.5 pt-1 border-t border-slate-200/50">

                                                    <div className="flex items-center flex-wrap gap-1 min-w-0">

                                                        <span className={`px-1.5 py-0.5 rounded text-[7px] font-black uppercase tracking-tight ${

                                                            log.billingType === 'Verified Payment' ? 'bg-emerald-50 text-emerald-600 border border-emerald-100' :

                                                            log.billingType === 'Complimentary' ? 'bg-purple-50 text-purple-600 border border-purple-100' :

                                                            'bg-amber-50 text-amber-600 border border-amber-100'

                                                        }`}>

                                                            {log.billingType}

                                                        </span>

                                                        <span className="text-slate-600 font-bold text-[7.5px] bg-white px-1.5 py-0.5 rounded border border-slate-200">

                                                            {log.billingPeriod}

                                                        </span>

                                                        <span className="text-slate-500 font-bold text-[7.5px]">

                                                            {log.studentCount || 500} Std

                                                        </span>

                                                        {log.utr && log.utr !== "N/A" && (

                                                            <span className="font-mono text-[7px] text-slate-500 truncate max-w-[75px]" title={log.utr}>

                                                                UTR:{log.utr}

                                                            </span>

                                                        )}

                                                        {log.extraDiscountAmount && Number(log.extraDiscountAmount) > 0 && (

                                                            <span className="text-[7px] text-purple-600 font-black bg-purple-50 px-1 py-0.2 rounded border border-purple-100">

                                                                -₹{Number(log.extraDiscountAmount).toLocaleString("en-IN")}

                                                            </span>

                                                        )}

                                                    </div>

                                                    

                                                    {/* Actions */}

                                                    <div className="flex items-center gap-1 shrink-0">

                                                        <button

                                                            onClick={() => handleViewInvoicePDF(log)}

                                                            className="px-2 py-0.5 bg-blue-50 text-blue-700 border border-blue-200 rounded text-[8px] font-black uppercase tracking-wider active:scale-95 flex items-center gap-0.5"

                                                            title="View PDF"

                                                        >

                                                            <FileText className="w-2.5 h-2.5" /> PDF

                                                        </button>

                                                        <button

                                                            onClick={() => handleOpenEditInvoiceModal(log)}

                                                            className="p-1 bg-indigo-50 text-indigo-700 border border-indigo-200 rounded text-[8px] active:scale-95"

                                                            title="Edit"

                                                        >

                                                            <Edit3 className="w-2.5 h-2.5" />

                                                        </button>

                                                        <button

                                                            onClick={() => handleDeleteInvoice(log.id, log.tenantName)}

                                                            disabled={isDeletingInvoiceId === log.id}

                                                            className="p-1 bg-red-50 text-red-600 border border-red-200 rounded text-[8px] active:scale-95 disabled:opacity-50"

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



                                {/* Desktop 11-Column Table View */}

                                <div className="hidden sm:block overflow-x-auto">

                                    <table className="w-full text-left border-collapse text-[10px] sm:text-xs">

                                        <thead>

                                            <tr className="border-b border-slate-100 text-slate-400 font-black uppercase tracking-wider text-[8px] sm:text-[10px]">

                                                <th className="py-3 sm:py-4 px-3 sm:px-5 w-32">Order / Move</th>

                                                <th className="py-3 sm:py-4 px-3 sm:px-5">Date</th>

                                                <th className="py-3 sm:py-4 px-3 sm:px-5">College/University</th>

                                                <th className="py-3 sm:py-4 px-3 sm:px-5">Students</th>

                                                <th className="py-3 sm:py-4 px-3 sm:px-5">Billing Type</th>

                                                <th className="py-3 sm:py-4 px-3 sm:px-5">Billing Period</th>

                                                <th className="py-3 sm:py-4 px-3 sm:px-5">UTR Number</th>

                                                <th className="py-3 sm:py-4 px-3 sm:px-5">Amount</th>

                                                <th className="py-3 sm:py-4 px-3 sm:px-5">Extra Disc</th>

                                                <th className="py-3 sm:py-4 px-3 sm:px-5">Remarks</th>

                                                <th className="py-3 sm:py-4 px-3 sm:px-5 text-right">Actions</th>

                                            </tr>

                                        </thead>

                                        <tbody className="divide-y divide-slate-50 font-bold">

                                            {billingLogs.length === 0 || !selectedBillingLog ? (

                                                <tr>

                                                    <td colSpan={11} className="py-12 text-center text-slate-400 italic">No billing records found.</td>

                                                </tr>

                                            ) : [{ log: selectedBillingLog, idx: selectedBillingIndex }].map(({ log, idx }) => (

                                                <tr 

                                                    key={log.id || idx} 

                                                    draggable

                                                    onDragStart={(e) => { e.dataTransfer.setData("text/plain", idx.toString()); }}

                                                    onDragOver={(e) => e.preventDefault()}

                                                    onDrop={(e) => {

                                                        e.preventDefault();

                                                        const sourceIdx = parseInt(e.dataTransfer.getData("text/plain"), 10);

                                                        if (!isNaN(sourceIdx) && sourceIdx !== idx) {

                                                            handleMoveRow(sourceIdx, idx);

                                                        }

                                                    }}

                                                    className="hover:bg-slate-50 transition-colors group cursor-default"

                                                >

                                                    <td className="py-3 sm:py-4 px-3 sm:px-5 whitespace-nowrap">

                                                        <div className="flex items-center gap-1.5 bg-slate-50/80 p-1 rounded-lg border border-slate-200/60 w-fit">

                                                            <div 

                                                                className="cursor-grab active:cursor-grabbing text-slate-300 hover:text-slate-600 p-0.5" 

                                                                title="Drag to reorder row"

                                                            >

                                                                <GripVertical className="w-3.5 h-3.5" />

                                                            </div>

                                                            <div className="flex flex-col gap-0.5">

                                                                <button

                                                                    type="button"

                                                                    onClick={() => handleMoveRow(idx, idx - 1)}

                                                                    disabled={idx === 0 || isReorderingLedger}

                                                                    className="p-0.5 rounded hover:bg-slate-200 text-slate-600 disabled:opacity-20 cursor-pointer disabled:cursor-not-allowed transition-all"

                                                                    title="Move Up (Swap with row above)"

                                                                >

                                                                    <ArrowUp className="w-3 h-3" />

                                                                </button>

                                                                <button

                                                                    type="button"

                                                                    onClick={() => handleMoveRow(idx, idx + 1)}

                                                                    disabled={idx === billingLogs.length - 1 || isReorderingLedger}

                                                                    className="p-0.5 rounded hover:bg-slate-200 text-slate-600 disabled:opacity-20 cursor-pointer disabled:cursor-not-allowed transition-all"

                                                                    title="Move Down (Swap with row below)"

                                                                >

                                                                    <ArrowDown className="w-3 h-3" />

                                                                </button>

                                                            </div>

                                                            <select

                                                                value={idx + 1}

                                                                disabled={isReorderingLedger}

                                                                onChange={(e) => {

                                                                    const targetPos = parseInt(e.target.value, 10);

                                                                    if (!isNaN(targetPos)) {

                                                                        handleMoveRow(idx, targetPos - 1);

                                                                    }

                                                                }}

                                                                className="bg-white border border-slate-200 rounded px-1.5 py-0.5 text-[9px] font-black text-indigo-700 focus:outline-none focus:ring-1 focus:ring-indigo-500 cursor-pointer shadow-2xs"

                                                                title={`Change position (Currently #${idx + 1})`}

                                                            >

                                                                {billingLogs.map((_: any, pIdx: number) => (

                                                                    <option key={pIdx + 1} value={pIdx + 1}>

                                                                        #{pIdx + 1}

                                                                    </option>

                                                                ))}

                                                            </select>

                                                        </div>

                                                    </td>

                                                    <td className="py-3 sm:py-4 px-3 sm:px-5 text-slate-500 whitespace-nowrap">{formatDateDDMMYYYY(log.date)}</td>

                                                    <td className="py-3 sm:py-4 px-3 sm:px-5 text-slate-900 font-extrabold text-xs sm:text-sm">

                                                        <div className="flex items-center gap-1.5">

                                                            <span>{log.tenantName}</span>

                                                            {log.screenshotUrl && (

                                                                <a 

                                                                    href={log.screenshotUrl} 

                                                                    target="_blank" 

                                                                    rel="noreferrer"

                                                                    className="text-indigo-600 hover:text-indigo-800 text-[8px] bg-indigo-50 px-1.5 py-0.5 rounded border border-indigo-200"

                                                                    title="View Payment Proof Screenshot on Cloudflare R2"

                                                                >

                                                                    📷 Proof

                                                                </a>

                                                            )}

                                                        </div>

                                                    </td>

                                                    <td className="py-3 sm:py-4 px-3 sm:px-5 text-slate-700 font-black">

                                                        <span className="px-2 py-0.5 bg-slate-100 rounded-md text-slate-800 text-[9px]">

                                                            {log.studentCount || 500}

                                                        </span>

                                                    </td>

                                                    <td className="py-3 sm:py-4 px-3 sm:px-5">

                                                        <span className={`px-2 py-1 rounded-md text-[8px] font-black uppercase tracking-tighter ${

                                                            log.billingType === 'Verified Payment' ? 'bg-emerald-50 text-emerald-600 border border-emerald-100' :

                                                            log.billingType === 'Complimentary' ? 'bg-purple-50 text-purple-600 border border-purple-100' :

                                                            'bg-amber-50 text-amber-600 border border-amber-100'

                                                        }`}>

                                                            {log.billingType}

                                                        </span>

                                                    </td>

                                                    <td className="py-3 sm:py-4 px-3 sm:px-5 text-slate-600">{log.billingPeriod}</td>

                                                    <td className="py-3 sm:py-4 px-3 sm:px-5 text-slate-700 font-mono select-all">{log.utr || "N/A"}</td>

                                                    <td className="py-3 sm:py-4 px-3 sm:px-5 text-slate-900 font-black text-xs sm:text-sm">

                                                        {log.amount > 0 ? `₹${log.amount.toLocaleString("en-IN")}` : "₹0"}

                                                    </td>

                                                    <td className="py-3 sm:py-4 px-3 sm:px-5">

                                                        {(log.extraDiscountType === "amount" || (log.extraDiscountAmount && Number(log.extraDiscountAmount) > 0)) ? (

                                                            <span className="px-2 py-0.5 rounded bg-purple-50 text-purple-700 font-black border border-purple-200 text-[8px] whitespace-nowrap">

                                                                -₹{(Number(log.extraDiscountAmount) || Number(log.extraDiscountValue) || 0).toLocaleString("en-IN")}

                                                            </span>

                                                        ) : (log.extraDiscountPercent && Number(log.extraDiscountPercent) > 0) ? (

                                                            <span className="px-2 py-0.5 rounded bg-purple-50 text-purple-700 font-black border border-purple-200 text-[8px] whitespace-nowrap">

                                                                +{log.extraDiscountPercent}% OFF

                                                            </span>

                                                        ) : (

                                                            <span className="text-slate-300 font-bold">-</span>

                                                        )}

                                                    </td>

                                                    <td className="py-3 sm:py-4 px-3 sm:px-5 text-slate-500 leading-normal max-w-xs truncate" title={log.remarks}>{log.remarks || "-"}</td>

                                                    <td className="py-3 sm:py-4 px-3 sm:px-5 text-right whitespace-nowrap">

                                                        <div className="flex items-center justify-end gap-1.5">

                                                            <button

                                                                onClick={() => handleViewInvoicePDF(log)}

                                                                className="px-2.5 sm:px-3 py-1 sm:py-1.5 bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 rounded-lg text-[9px] sm:text-[10px] font-black uppercase tracking-wider transition-all cursor-pointer flex items-center gap-1 active:scale-95 shadow-2xs"

                                                                title="View / Print Official Tax Invoice PDF"

                                                            >

                                                                <FileText className="w-3 h-3 sm:w-3.5 sm:h-3.5" /> PDF

                                                            </button>

                                                            <button

                                                                onClick={() => handleOpenEditInvoiceModal(log)}

                                                                className="px-2.5 sm:px-3 py-1 sm:py-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 rounded-lg text-[9px] sm:text-[10px] font-black uppercase tracking-wider transition-all cursor-pointer flex items-center gap-1 active:scale-95 shadow-2xs"

                                                                title="Edit this invoice"

                                                            >

                                                                <Edit3 className="w-3 h-3 sm:w-3.5 sm:h-3.5" /> Edit

                                                            </button>

                                                            <button

                                                                onClick={() => handleDeleteInvoice(log.id, log.tenantName)}

                                                                disabled={isDeletingInvoiceId === log.id}

                                                                className="px-2.5 sm:px-3 py-1 sm:py-1.5 bg-red-50 hover:bg-red-100 text-red-600 border border-red-200 rounded-lg text-[9px] sm:text-[10px] font-black uppercase tracking-wider transition-all cursor-pointer disabled:opacity-50 flex items-center gap-1 active:scale-95 shadow-2xs"

                                                                title="Delete this invoice"

                                                            >

                                                                {isDeletingInvoiceId === log.id ? (

                                                                    <Loader2 className="w-3 h-3 sm:w-3.5 sm:h-3.5 animate-spin" />

                                                                ) : (

                                                                    <Trash2 className="w-3 h-3 sm:w-3.5 sm:h-3.5" />

                                                                )}

                                                                Delete

                                                            </button>

                                                        </div>

                                                    </td>

                                                </tr>

                                            ))}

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
