"use client";

import React from "react";

interface AcademicPromotionModalProps {
  isOpen: boolean;
  onClose: () => void;
  pendingPromotionPlan: any;
  isPromoting: boolean;
  handleExecutePromotion: () => void;
}

export function AcademicPromotionModal({
  isOpen,
  onClose,
  pendingPromotionPlan,
  isPromoting,
  handleExecutePromotion,
}: AcademicPromotionModalProps) {
  if (!isOpen || !pendingPromotionPlan) return null;

  return (
    <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-[9999] flex items-center justify-center p-3 sm:p-4">
      <div className="bg-white rounded-2xl sm:rounded-3xl w-full max-w-md shadow-2xl overflow-hidden animate-in fade-in zoom-in duration-300">
        {/* Header */}
        <div className="bg-gradient-to-br from-indigo-600 to-blue-700 p-4 sm:p-6 text-center text-white">
          <div className="w-10 h-10 sm:w-14 sm:h-14 bg-white/20 rounded-xl sm:rounded-2xl flex items-center justify-center mx-auto mb-2 sm:mb-3">
            <span className="text-2xl sm:text-3xl">🎓</span>
          </div>
          <h2 className="text-base sm:text-lg font-black tracking-wider sm:tracking-widest uppercase">Confirm Academic Promotion</h2>
          <p className="text-indigo-100 text-[11px] sm:text-xs mt-0.5 sm:mt-1 font-medium">
            {pendingPromotionPlan.affectedCount} student{pendingPromotionPlan.affectedCount === 1 ? '' : 's'} will be promoted
          </p>
        </div>

        <div className="p-4 sm:p-6 space-y-3 sm:space-y-4">
          <div className="bg-indigo-50 border border-indigo-200 rounded-xl sm:rounded-2xl p-3 sm:p-4">
            <p className="text-[11px] sm:text-xs font-black text-indigo-900 uppercase tracking-tight mb-1.5 sm:mb-2">{pendingPromotionPlan.title}</p>
            <p className="text-[10px] sm:text-[11px] text-indigo-700 font-semibold mb-2 sm:mb-3">{pendingPromotionPlan.description}</p>
            <div className="space-y-1 pt-2 border-t border-indigo-200/60">
              {pendingPromotionPlan.details.map((d: string, idx: number) => (
                <p key={idx} className="text-[10px] sm:text-[11px] text-indigo-950 font-bold leading-snug">{d}</p>
              ))}
            </div>
          </div>

          <div className="flex gap-2 sm:gap-3 pt-1 sm:pt-2">
            <button
              type="button"
              onClick={onClose}
              disabled={isPromoting}
              className="flex-1 py-2.5 sm:py-3.5 rounded-lg sm:rounded-xl border-2 border-gray-200 text-gray-600 font-black text-[11px] sm:text-xs uppercase tracking-wider sm:tracking-widest hover:bg-gray-50 transition-all disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleExecutePromotion}
              disabled={isPromoting}
              className="flex-[2] py-2.5 sm:py-3.5 rounded-lg sm:rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-black text-[11px] sm:text-xs uppercase tracking-wider sm:tracking-widest transition-all shadow-md shadow-indigo-500/20 disabled:opacity-50 flex items-center justify-center gap-1.5"
            >
              {isPromoting ? (
                <>
                  <div className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  <span>Promoting...</span>
                </>
              ) : (
                <span>🚀 Confirm & Promote Now</span>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

interface BulkDeleteOtpModalProps {
  isOpen: boolean;
  onClose: () => void;
  selectedStudentCount: number;
  bulkDeleteOtp: string;
  bulkDeleteOtpInput: string;
  setBulkDeleteOtpInput: (val: string) => void;
  bulkDeleteOtpError: string;
  setBulkDeleteOtpError: (val: string) => void;
  handleBulkDeleteConfirm: () => void;
}

export function BulkDeleteOtpModal({
  isOpen,
  onClose,
  selectedStudentCount,
  bulkDeleteOtp,
  bulkDeleteOtpInput,
  setBulkDeleteOtpInput,
  bulkDeleteOtpError,
  setBulkDeleteOtpError,
  handleBulkDeleteConfirm,
}: BulkDeleteOtpModalProps) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-[9999] flex items-center justify-center p-3 sm:p-4">
      <div className="bg-white rounded-2xl sm:rounded-3xl w-full max-w-sm shadow-2xl overflow-hidden animate-in fade-in zoom-in duration-300">
        {/* Header */}
        <div className="bg-gradient-to-br from-rose-600 to-red-700 p-4 sm:p-6 text-center">
          <div className="w-10 h-10 sm:w-14 sm:h-14 bg-white/20 rounded-xl sm:rounded-2xl flex items-center justify-center mx-auto mb-2 sm:mb-3">
            <span className="text-2xl sm:text-3xl">🔐</span>
          </div>
          <h2 className="text-base sm:text-lg font-black text-white tracking-wider sm:tracking-widest uppercase">Confirm Delete</h2>
          <p className="text-rose-100 text-[11px] sm:text-xs mt-0.5 sm:mt-1 font-medium">
            {selectedStudentCount} student{selectedStudentCount > 1 ? 's' : ''} will be permanently removed
          </p>
        </div>

        <div className="p-4 sm:p-6 space-y-3 sm:space-y-4">
          {/* OTP Display */}
          <div className="bg-rose-50 border-2 border-rose-200 rounded-xl sm:rounded-2xl p-3 sm:p-4 text-center">
            <p className="text-[8.5px] sm:text-[9px] font-black text-rose-500 uppercase tracking-widest mb-1.5 sm:mb-2">Your One-Time Confirmation Code</p>
            <p className="text-3xl sm:text-4xl font-black text-rose-700 tracking-[0.3em] sm:tracking-[0.4em]">{bulkDeleteOtp}</p>
            <p className="text-[8.5px] sm:text-[9px] text-rose-400 mt-1.5 sm:mt-2">Type this code below to confirm deletion</p>
          </div>

          {/* OTP Input */}
          <div>
            <label className="block text-[8.5px] sm:text-[9px] font-black text-gray-500 uppercase tracking-widest mb-1">Enter Code to Confirm</label>
            <input
              type="text"
              maxLength={6}
              value={bulkDeleteOtpInput}
              onChange={(e) => {
                setBulkDeleteOtpInput(e.target.value.replace(/\D/g, ''));
                setBulkDeleteOtpError("");
              }}
              placeholder="------"
              autoFocus
              className="w-full text-center text-xl sm:text-2xl font-black tracking-[0.4em] sm:tracking-[0.5em] py-2.5 sm:py-3 bg-gray-50 border-2 border-gray-200 rounded-lg sm:rounded-xl focus:border-rose-500 focus:bg-white outline-none transition-all"
            />
            {bulkDeleteOtpError && (
              <p className="text-[9px] sm:text-[10px] text-red-600 font-black uppercase tracking-widest mt-1 text-center animate-pulse">{bulkDeleteOtpError}</p>
            )}
          </div>

          <div className="flex gap-2 sm:gap-3 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-2.5 sm:py-3 rounded-lg sm:rounded-xl border-2 border-gray-200 text-gray-600 font-black text-[11px] sm:text-xs uppercase tracking-wider sm:tracking-widest hover:bg-gray-50 transition-all"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleBulkDeleteConfirm}
              disabled={bulkDeleteOtpInput.length < 6}
              className="flex-[2] py-2.5 sm:py-3 rounded-lg sm:rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-black text-[11px] sm:text-xs uppercase tracking-wider sm:tracking-widest transition-all shadow-md shadow-rose-500/20 disabled:opacity-40 disabled:cursor-not-allowed"
            >
              Confirm & Remove
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
