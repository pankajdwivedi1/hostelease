import React from "react";

export interface BulkMarkConfirmModalProps {
  isOpen: boolean;
  studentCount: number;
  onClose: () => void;
  onConfirm: () => Promise<void> | void;
}

export function BulkMarkConfirmModal({
  isOpen,
  studentCount,
  onClose,
  onConfirm,
}: BulkMarkConfirmModalProps) {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-[100] p-4 animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md bg-[#0f2d1f] border-[1.5px] border-[rgba(0,255,136,0.35)] rounded-2xl p-6 shadow-[0_8px_32px_rgba(0,0,0,0.6),_0_0_0_1px_rgba(255,255,255,0.04)] backdrop-blur-md relative overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top decorative line/accent bar */}
        <div className="absolute top-0 left-0 right-0 h-1 bg-[#00ff88]" />

        <div className="flex gap-4 items-start">
          {/* Green Icon Container */}
          <div className="w-12 h-12 rounded-full bg-[#143d2a] border border-[rgba(0,255,136,0.25)] flex items-center justify-center text-[#00ff88] shrink-0 shadow-[0_0_15px_rgba(0,255,136,0.2)]">
            <svg
              width="24"
              height="24"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
              <polyline points="22 4 12 14.01 9 11.01" />
            </svg>
          </div>

          <div className="flex-1 min-w-0">
            <h3 className="ui-page-title font-bold text-[#e8fff5] mb-2 font-sans tracking-wide">
              Confirm Attendance
            </h3>
            <p className="text-sm text-[#a3d5be] leading-relaxed font-medium mb-6">
              Are you sure you want to mark attendance for{" "}
              <span className="font-extrabold text-[#00ff88] underline underline-offset-4">
                {studentCount}
              </span>{" "}
              {studentCount === 1 ? "student" : "students"}?
            </p>

            <div className="flex gap-3 justify-end">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-xl border border-[rgba(0,255,136,0.25)] bg-[#143d2a] text-[#a3d5be] font-bold text-xs uppercase tracking-wider transition-all hover:bg-[#1a4f37] hover:text-[#e8fff5] active:scale-95"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={onConfirm}
                className="px-5 py-2 rounded-xl bg-[#00ff88] text-[#0f2d1f] font-bold text-xs uppercase tracking-wider transition-all hover:bg-[#2eff9e] hover:shadow-[0_0_20px_rgba(0,255,136,0.4)] active:scale-95 flex items-center gap-1.5"
              >
                Confirm & Mark
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export interface UnmarkConfirmModalProps {
  isOpen: boolean;
  unmarkTarget: {
    attendanceId?: string;
    studentId?: string;
    studentIds?: string[];
  } | null;
  onClose: () => void;
  onConfirm: () => Promise<void> | void;
}

export function UnmarkConfirmModal({
  isOpen,
  unmarkTarget,
  onClose,
  onConfirm,
}: UnmarkConfirmModalProps) {
  if (!isOpen || !unmarkTarget) return null;

  return (
    <div
      className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-[100] p-4 animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md bg-[#2d0f0f] border-[1.5px] border-[rgba(255,80,80,0.35)] rounded-2xl p-6 shadow-[0_8px_32px_rgba(0,0,0,0.6),_0_0_0_1px_rgba(255,255,255,0.04)] backdrop-blur-md relative overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top decorative line/accent bar */}
        <div className="absolute top-0 left-0 right-0 h-1 bg-[#ff5050]" />

        <div className="flex gap-4 items-start">
          {/* Red/Rose Warning Icon Container */}
          <div className="w-12 h-12 rounded-full bg-[#401515] border border-[rgba(255,80,80,0.25)] flex items-center justify-center text-[#ff5050] shrink-0 shadow-[0_0_15px_rgba(255,80,80,0.2)]">
            <svg
              width="24"
              height="24"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
              <line x1="12" y1="9" x2="12" y2="13" />
              <line x1="12" y1="17" x2="12.01" y2="17" />
            </svg>
          </div>

          <div className="flex-1 min-w-0">
            <h3 className="ui-page-title font-bold text-[#fff0f0] mb-2 font-sans tracking-wide">
              Confirm Unmark Attendance
            </h3>
            <p className="text-sm text-[#f5c2c2] leading-relaxed font-medium mb-6 font-sans">
              {unmarkTarget.attendanceId ? (
                <>
                  Are you sure you want to unmark this student? They will be
                  marked as <span className="font-extrabold text-[#ff5050]">absent</span>.
                </>
              ) : (
                <>
                  Are you sure you want to unmark{" "}
                  <span className="font-extrabold text-[#ff5050] underline underline-offset-4">
                    {unmarkTarget.studentIds?.length || 0}
                  </span>{" "}
                  {unmarkTarget.studentIds?.length === 1
                    ? "student"
                    : "students"}
                  ? They will be marked as{" "}
                  <span className="font-extrabold text-[#ff5050]">absent</span>.
                </>
              )}
            </p>

            <div className="flex gap-3 justify-end">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-xl border border-[rgba(255,80,80,0.25)] bg-[#3d1414] text-[#f5c2c2] font-bold text-xs uppercase tracking-wider transition-all hover:bg-[#4f1a1a] hover:text-[#fff0f0] active:scale-95"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={onConfirm}
                className="px-5 py-2 rounded-xl bg-[#ff5050] text-white font-bold text-xs uppercase tracking-wider transition-all hover:bg-[#ff7373] hover:shadow-[0_0_20px_rgba(255,80,80,0.4)] active:scale-95 flex items-center gap-1.5"
              >
                Confirm & Unmark
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
