import React from "react";
import {
  clampShortLeaveToInput,
  getMaxShortLeaveToInput,
  isShortLeaveType,
  validateShortLeaveDuration,
} from "@/lib/leaveRules";

export const HOME_LEAVE_REASONS = [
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
  "Other (Please Specify)",
];

export interface HomeLeaveModalProps {
  isOpen: boolean;
  student: any;
  selectedRoom?: string | null;
  fromDate: string;
  setFromDate: (val: string) => void;
  toDate: string;
  setToDate: (val: string) => void;
  reasonCategory: string;
  setReasonCategory: (val: string) => void;
  customReason: string;
  setCustomReason: (val: string) => void;
  setReason: (val: string) => void;
  isDropdownOpen: boolean;
  setIsDropdownOpen: React.Dispatch<React.SetStateAction<boolean>>;
  isSubmitting: boolean;
  onClose: () => void;
  onConfirm: () => void;
}

export function HomeLeaveModal({
  isOpen,
  student,
  selectedRoom,
  fromDate,
  setFromDate,
  toDate,
  setToDate,
  reasonCategory,
  setReasonCategory,
  customReason,
  setCustomReason,
  setReason,
  isDropdownOpen,
  setIsDropdownOpen,
  isSubmitting,
  onClose,
  onConfirm,
}: HomeLeaveModalProps) {
  if (!isOpen || !student) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/50 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-white w-full max-w-md rounded-3xl p-5 sm:p-6 shadow-2xl relative animate-in zoom-in-95 duration-200 border border-slate-100 space-y-4">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-amber-50 rounded-xl text-amber-600 text-lg font-bold">
              🏠
            </div>
            <div>
              <h3 className="text-base font-black text-slate-800">
                Mark Home-Leave
              </h3>
              <p className="text-xs font-bold text-slate-400">
                {student.name} (Room {student.roomNumber || selectedRoom || "N/A"})
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 flex items-center justify-center rounded-full bg-slate-100 text-slate-400 hover:bg-slate-200 hover:text-slate-600 transition-colors"
          >
            ✕
          </button>
        </div>

        <div className="space-y-3">
          <div>
            <label className="block text-xs font-black uppercase tracking-wider text-slate-500 mb-1">
              From Date & Time
            </label>
            <input
              type="datetime-local"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-amber-500"
            />
          </div>

          <div>
            <label className="block text-xs font-black uppercase tracking-wider text-slate-500 mb-1">
              Expected Return Date & Time
            </label>
            <input
              type="datetime-local"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-amber-500"
            />
          </div>

          <div className="relative">
            <label className="block text-xs font-black uppercase tracking-wider text-slate-500 mb-1">
              Reason for Leave
            </label>
            <button
              type="button"
              onClick={() => setIsDropdownOpen((prev) => !prev)}
              className="w-full flex items-center justify-between px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-[11px] sm:text-xs font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-amber-500 transition-all text-left shadow-2xs hover:bg-slate-100/70"
            >
              <span className="truncate pr-2">
                {reasonCategory || "-- Select Reason for Leave --"}
              </span>
              <svg
                className={`w-3.5 h-3.5 text-slate-400 shrink-0 transition-transform duration-200 ${
                  isDropdownOpen ? "rotate-180 text-amber-500" : ""
                }`}
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2.5}
                  d="M19 9l-7 7-7-7"
                />
              </svg>
            </button>

            {isDropdownOpen && (
              <>
                <div
                  className="fixed inset-0 z-10"
                  onClick={() => setIsDropdownOpen(false)}
                />
                <div className="absolute left-0 right-0 top-full mt-1 z-20 max-h-48 overflow-y-auto bg-white border border-slate-200 rounded-xl shadow-xl py-1 divide-y divide-slate-100 animate-in fade-in zoom-in-95 duration-150">
                  {HOME_LEAVE_REASONS.map((r, i) => {
                    const isSelected = reasonCategory === r;
                    return (
                      <button
                        key={i}
                        type="button"
                        onClick={() => {
                          setReasonCategory(r);
                          if (r === "Other (Please Specify)") {
                            setReason(customReason || "");
                          } else {
                            setReason(r);
                          }
                          setIsDropdownOpen(false);
                        }}
                        className={`w-full flex items-center justify-between px-3 py-2 text-left text-[11px] sm:text-xs font-semibold transition-colors ${
                          isSelected
                            ? "bg-amber-50 text-amber-700 font-bold"
                            : "text-slate-700 hover:bg-slate-50 active:bg-amber-50"
                        }`}
                      >
                        <span className="leading-snug">{r}</span>
                        {isSelected && (
                          <svg
                            className="w-3.5 h-3.5 text-amber-600 shrink-0 ml-1.5"
                            fill="none"
                            stroke="currentColor"
                            viewBox="0 0 24 24"
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeWidth={3}
                              d="M5 13l4 4L19 7"
                            />
                          </svg>
                        )}
                      </button>
                    );
                  })}
                </div>
              </>
            )}
          </div>

          {reasonCategory === "Other (Please Specify)" && (
            <div className="animate-in fade-in slide-in-from-top-1 duration-200">
              <label className="block text-xs font-black uppercase tracking-wider text-slate-500 mb-1">
                Specify Reason / Remarks
              </label>
              <textarea
                rows={2}
                value={customReason}
                onChange={(e) => {
                  setCustomReason(e.target.value);
                  setReason(e.target.value);
                }}
                placeholder="Mention specific reason (e.g. Village visit, medical emergency, etc.)"
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-amber-500 resize-none"
              />
            </div>
          )}
        </div>

        <div className="flex items-center gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-xl text-xs font-black uppercase tracking-wider transition-colors"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={isSubmitting}
            onClick={onConfirm}
            className="flex-1 py-2.5 bg-amber-500 hover:bg-amber-600 disabled:opacity-50 text-white rounded-xl text-xs font-black uppercase tracking-wider transition-all shadow-md active:scale-95 flex items-center justify-center gap-1.5"
          >
            {isSubmitting ? "Saving..." : "Confirm Home-Leave"}
          </button>
        </div>
      </div>
    </div>
  );
}

export interface EditLeaveModalProps {
  isOpen: boolean;
  data: {
    studentName?: string;
    registrationId?: string;
    fromDateTime: string;
    toDateTime: string;
    reason: string;
    [key: string]: any;
  } | null;
  setData: React.Dispatch<React.SetStateAction<any>>;
  isSubmitting: boolean;
  onClose: () => void;
  onSave: () => void;
}

export function EditLeaveModal({
  isOpen,
  data,
  setData,
  isSubmitting,
  onClose,
  onSave,
}: EditLeaveModalProps) {
  if (!isOpen || !data) return null;
  const isShortLeave = isShortLeaveType(data.requestType);
  const shortLeaveCheck =
    isShortLeave && data.fromDateTime && data.toDateTime
      ? validateShortLeaveDuration(data.fromDateTime, data.toDateTime, data.requestType)
      : { valid: true };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/50 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-white w-full max-w-md rounded-3xl p-5 sm:p-6 shadow-2xl relative animate-in zoom-in-95 duration-200 border border-slate-100 space-y-4">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-blue-50 rounded-xl text-blue-600 text-lg font-bold">
              ✏️
            </div>
            <div>
              <h3 className="text-base font-black text-slate-800">
                Edit Leave / Extend Date
              </h3>
              <p className="text-xs font-bold text-slate-400">
                {data.studentName}{" "}
                {data.registrationId ? `(${data.registrationId})` : ""}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 flex items-center justify-center rounded-full bg-slate-100 text-slate-400 hover:bg-slate-200 hover:text-slate-600 transition-colors"
          >
            ✕
          </button>
        </div>

        <div className="space-y-3">
          <div>
            <label className="block text-xs font-black uppercase tracking-wider text-slate-500 mb-1">
              Departure Date & Time
            </label>
            <input
              type="datetime-local"
              value={data.fromDateTime}
              onChange={(e) => {
                const nextFrom = e.target.value;
                setData((prev: any) =>
                  prev
                    ? {
                        ...prev,
                        fromDateTime: nextFrom,
                        ...(isShortLeave
                          ? { toDateTime: clampShortLeaveToInput(nextFrom, prev.toDateTime) }
                          : {}),
                      }
                    : null
                );
              }}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="block text-xs font-black uppercase tracking-wider text-blue-700">
                Extended Return Date & Time
              </label>
              <span className={`text-[10px] font-bold px-1.5 py-0.2 rounded ${
                isShortLeave
                  ? "text-amber-700 bg-amber-50 border border-amber-200"
                  : "text-blue-600 bg-blue-50"
              }`}>
                {isShortLeave ? "Max 6 hrs" : "Extendable"}
              </span>
            </div>
            <input
              type="datetime-local"
              value={data.toDateTime}
              min={data.fromDateTime || undefined}
              max={
                isShortLeave && data.fromDateTime
                  ? getMaxShortLeaveToInput(data.fromDateTime)
                  : undefined
              }
              onChange={(e) =>
                setData((prev: any) =>
                  prev ? { ...prev, toDateTime: e.target.value } : null
                )
              }
              className="w-full px-3 py-2 bg-blue-50/50 border-2 border-blue-300 rounded-xl text-xs font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          {isShortLeave && (
            <p
              className={`text-[11px] font-bold px-2.5 py-1.5 rounded-xl border ${
                !shortLeaveCheck.valid
                  ? "bg-red-50 text-red-700 border-red-200"
                  : "bg-amber-50 text-amber-700 border-amber-200"
              }`}
            >
              {!shortLeaveCheck.valid
                ? `⚠️ ${shortLeaveCheck.error}`
                : "⏱️ Short Leave cannot exceed 6 hours."}
            </p>
          )}

          <div>
            <label className="block text-xs font-black uppercase tracking-wider text-slate-500 mb-1">
              Reason / Extension Remarks
            </label>
            <textarea
              rows={2}
              value={data.reason}
              onChange={(e) =>
                setData((prev: any) =>
                  prev ? { ...prev, reason: e.target.value } : null
                )
              }
              placeholder="e.g. Leave extended by 2 days per parent call"
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
            />
          </div>
        </div>

        <div className="flex items-center gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-xl text-xs font-black uppercase tracking-wider transition-colors"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={isSubmitting}
            onClick={onSave}
            className="flex-1 py-2.5 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white rounded-xl text-xs font-black uppercase tracking-wider transition-all shadow-md active:scale-95 flex items-center justify-center gap-1.5"
          >
            {isSubmitting ? "Saving..." : "Save Changes"}
          </button>
        </div>
      </div>
    </div>
  );
}
