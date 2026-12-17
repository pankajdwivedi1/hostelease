"use client";

import React, { useEffect, useState } from "react";
import { formatDateDDMMYYYY, parseFlexibleDate } from "@/lib/dateFormat";

const SHORT_MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

function parsePeriodMonths(billingPeriod?: string): number {
  const raw = String(billingPeriod || "").toLowerCase();
  if (!raw) return 1;
  const numMatch = raw.match(/(\d+)/);
  const count = numMatch ? parseInt(numMatch[1], 10) : 1;
  if (raw.includes("year")) return count * 12;
  if (raw.includes("month")) return count;
  return 1;
}

function formatShortMonthDay(date: Date): { label: string; year: number } {
  const istMs = date.getTime() + 5.5 * 60 * 60 * 1000;
  const ist = new Date(istMs);
  return {
    label: `${SHORT_MONTHS[ist.getUTCMonth()]} ${ist.getUTCDate()}`,
    year: ist.getUTCFullYear(),
  };
}

export function formatBillingCycleLabel(tx: any): string {
  if (!tx) return "N/A";
  const startDate = parseFlexibleDate(tx.date || tx.createdAt);
  if (!startDate) return formatDateDDMMYYYY(tx.date || tx.createdAt) || "N/A";

  const months = parsePeriodMonths(tx.billingPeriod);
  const explicitEnd = parseFlexibleDate(tx.newEndDate || tx.subscriptionEndDate);
  const endDate =
    explicitEnd && explicitEnd.getTime() > startDate.getTime()
      ? explicitEnd
      : (() => {
          const d = new Date(startDate.getTime());
          d.setMonth(d.getMonth() + months);
          return d;
        })();

  const startPart = formatShortMonthDay(startDate);
  const endPart = formatShortMonthDay(endDate);

  if (startPart.year === endPart.year) {
    return `${startPart.label} - ${endPart.label}, ${endPart.year}`;
  }
  return `${startPart.label}, ${startPart.year} - ${endPart.label}, ${endPart.year}`;
}

export function useBillingCycleSelection<T>(records: T[]) {
  const [selectedIndex, setSelectedIndex] = useState(0);

  useEffect(() => {
    if (!Array.isArray(records) || records.length === 0) {
      setSelectedIndex(0);
      return;
    }
    setSelectedIndex((prev) => (prev >= records.length ? 0 : Math.max(0, prev)));
  }, [records.length]);

  const safeIndex =
    Array.isArray(records) && records.length > 0
      ? Math.min(Math.max(0, selectedIndex), records.length - 1)
      : 0;

  const selectedRecord =
    Array.isArray(records) && records.length > 0 ? records[safeIndex] : null;

  return {
    selectedIndex: safeIndex,
    setSelectedIndex,
    selectedRecord,
  };
}

interface SubscriptionDateSelectorProps {
  records: any[];
  selectedIndex: number;
  onSelectIndex: (index: number) => void;
  variant?: "light" | "dark";
  includeTenantInOptions?: boolean;
  className?: string;
}

export default function SubscriptionDateSelector({
  records,
  selectedIndex,
  onSelectIndex,
  variant = "light",
  includeTenantInOptions = false,
  className = "",
}: SubscriptionDateSelectorProps) {
  if (!Array.isArray(records) || records.length === 0) {
    return null;
  }

  const safeIndex = Math.min(Math.max(0, selectedIndex), records.length - 1);
  const currentRecord = records[safeIndex];
  // List is newest-first: "<" moves back in time (index + 1), ">" moves forward in time (index - 1)
  const canGoOlder = safeIndex < records.length - 1;
  const canGoNewer = safeIndex > 0;
  const isDark = variant === "dark";

  return (
    <div
      className={`inline-flex items-center rounded-lg sm:rounded-xl border px-0.5 sm:px-1.5 py-0.5 sm:py-1 shadow-xs select-none shrink-0 ${
        isDark
          ? "bg-white/10 border-white/15 text-white"
          : "bg-white border-slate-200/90 text-slate-800"
      } ${className}`}
    >
      <button
        type="button"
        onClick={() => canGoOlder && onSelectIndex(safeIndex + 1)}
        disabled={!canGoOlder}
        aria-label="Previous billing cycle"
        title="Older billing cycle"
        className={`w-5 h-5 sm:w-6 sm:h-6 rounded-md sm:rounded-lg flex items-center justify-center transition-colors shrink-0 ${
          canGoOlder
            ? isDark
              ? "hover:bg-white/15 text-white cursor-pointer"
              : "hover:bg-slate-100 text-slate-700 cursor-pointer"
            : isDark
            ? "text-white/25 cursor-not-allowed"
            : "text-slate-300 cursor-not-allowed"
        }`}
      >
        <svg className="w-3 h-3 sm:w-3.5 sm:h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.4} d="M15 19l-7-7 7-7" />
        </svg>
      </button>

      <div className="relative px-1 sm:px-2.5 flex items-center justify-center min-w-0 sm:min-w-[156px]">
        <span
          className={`text-[8.5px] sm:text-xs font-extrabold tracking-tight whitespace-nowrap pointer-events-none ${
            isDark ? "text-white" : "text-slate-800"
          }`}
        >
          {formatBillingCycleLabel(currentRecord)}
        </span>
        <select
          aria-label="Select billing cycle date"
          value={safeIndex}
          onChange={(e) => onSelectIndex(Number(e.target.value))}
          className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
        >
          {records.map((rec: any, idx: number) => {
            const label = formatBillingCycleLabel(rec);
            const dateStr = formatDateDDMMYYYY(rec.date || rec.createdAt);
            const tenantPart = includeTenantInOptions && rec.tenantName ? ` • ${rec.tenantName}` : "";
            return (
              <option
                key={rec.id || rec.utr || idx}
                value={idx}
                className="text-slate-900 bg-white"
              >
                {`${label} (${dateStr})${tenantPart}`}
              </option>
            );
          })}
        </select>
      </div>

      <button
        type="button"
        onClick={() => canGoNewer && onSelectIndex(safeIndex - 1)}
        disabled={!canGoNewer}
        aria-label="Next billing cycle"
        title="Newer billing cycle"
        className={`w-5 h-5 sm:w-6 sm:h-6 rounded-md sm:rounded-lg flex items-center justify-center transition-colors shrink-0 ${
          canGoNewer
            ? isDark
              ? "hover:bg-white/15 text-white cursor-pointer"
              : "hover:bg-slate-100 text-slate-700 cursor-pointer"
            : isDark
            ? "text-white/25 cursor-not-allowed"
            : "text-slate-300 cursor-not-allowed"
        }`}
      >
        <svg className="w-3 h-3 sm:w-3.5 sm:h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.4} d="M9 5l7 7-7 7" />
        </svg>
      </button>
    </div>
  );
}
