"use client";

import React from "react";

interface StudentPasswordResetModalProps {
  isOpen: boolean;
  onClose: () => void;
  isUpdatingPassword: boolean;
  handleResetPassword: (type: "dean" | "warden") => void;
}

export default function StudentPasswordResetModal({
  isOpen,
  onClose,
  isUpdatingPassword,
  handleResetPassword,
}: StudentPasswordResetModalProps) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-300">
      <div className="bg-white rounded-[32px] w-full max-w-sm overflow-hidden shadow-2xl transition-all duration-300 scale-100 p-8">
        <div className="flex items-center justify-between mb-8">
          <h2 className="ui-page-title font-black text-gray-900 uppercase tracking-tight">
            Change Password
          </h2>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full hover:bg-gray-100 flex items-center justify-center transition-colors"
          >
            <svg className="w-5 h-5 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <p className="text-sm text-gray-500 font-medium mb-6">
          Select the account you want to reset the password for:
        </p>

        <div className="space-y-4">
          <button
            onClick={() => handleResetPassword("dean")}
            disabled={isUpdatingPassword}
            className="w-full flex items-center justify-between p-4 bg-blue-50 hover:bg-blue-100 border-2 border-blue-100 rounded-2xl transition-all group active:scale-95 disabled:opacity-50"
          >
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-blue-600 flex items-center justify-center text-white shadow-lg shadow-blue-200 group-hover:rotate-6 transition-transform">
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" /></svg>
              </div>
              <div className="text-left">
                <p className="font-black text-blue-900 uppercase text-sm tracking-tight">Dean Account</p>
                <p className="text-[10px] text-blue-600 font-bold uppercase tracking-widest">Main Admin Access</p>
              </div>
            </div>
            <svg className="w-5 h-5 text-blue-300 group-hover:translate-x-1 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M9 5l7 7-7 7" /></svg>
          </button>

          <button
            onClick={() => handleResetPassword("warden")}
            disabled={isUpdatingPassword}
            className="w-full flex items-center justify-between p-4 bg-indigo-50 hover:bg-indigo-100 border-2 border-indigo-100 rounded-2xl transition-all group active:scale-95 disabled:opacity-50"
          >
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-indigo-600 flex items-center justify-center text-white shadow-lg shadow-indigo-200 group-hover:-rotate-6 transition-transform">
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" /></svg>
              </div>
              <div className="text-left">
                <p className="font-black text-indigo-900 uppercase text-sm tracking-tight">Campus Account</p>
                <p className="text-[10px] text-indigo-600 font-bold uppercase tracking-widest">Campus Management</p>
              </div>
            </div>
            <svg className="w-5 h-5 text-indigo-300 group-hover:translate-x-1 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M9 5l7 7-7 7" /></svg>
          </button>
        </div>

        <button
          onClick={onClose}
          className="w-full mt-6 py-3 text-sm font-bold text-gray-500 hover:text-gray-900 transition-colors uppercase tracking-widest"
        >
          Cancel
        </button>
      </div>
    </div>
  );
}
