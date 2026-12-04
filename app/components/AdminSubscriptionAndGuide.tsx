"use client";

import React from "react";
import AdminSetupWizard from "./AdminSetupWizard";
import { formatDateDDMMYYYY } from "@/lib/dateFormat";

interface AdminSubscriptionAndGuideProps {
  subscriptionStatus?: any;
  setShowRenewalModal?: (v: boolean) => void;
  title?: string;
  showSetupWizard?: boolean;
  setShowSetupWizard?: (v: boolean) => void;
  activeGuideTab?: "admin" | "warden" | "student" | "parent";
  setActiveGuideTab?: (tab: "admin" | "warden" | "student" | "parent") => void;
  guideDismissed?: boolean;
  setGuideDismissed?: (v: boolean) => void;
  setShowDBExportModal?: (v: boolean) => void;
  setShowHostelSettingsModal?: (v: boolean) => void;
  setShowGatepassManagementModal?: (v: boolean) => void;
  setShowAttendanceTimeModal?: (v: boolean) => void;
  setShowIdentifierModal?: (v: boolean) => void;
  setShowSystemSettingsModal?: (v: boolean) => void;
  students?: any[];
  fetchStudents?: (silent?: boolean) => Promise<void> | void;
  setShowAllStudents?: (v: boolean) => void;
}

export default function AdminSubscriptionAndGuide({
  subscriptionStatus,
  setShowRenewalModal = () => {},
  title,
  showSetupWizard = false,
  setShowSetupWizard = () => {},
  activeGuideTab = "admin",
  setActiveGuideTab = () => {},
  guideDismissed = false,
  setGuideDismissed = () => {},
  setShowDBExportModal = () => {},
  setShowHostelSettingsModal = () => {},
  setShowGatepassManagementModal = () => {},
  setShowAttendanceTimeModal = () => {},
  setShowIdentifierModal = () => {},
  setShowSystemSettingsModal = () => {},
  students = [],
  fetchStudents = () => {},
  setShowAllStudents = () => {},
}: AdminSubscriptionAndGuideProps) {
  return (
    <>
        {/* ⚡ SUBSCRIPTION WARNING BANNER */}

        {subscriptionStatus && (subscriptionStatus.isWarning || subscriptionStatus.isExpired || (subscriptionStatus.daysRemaining !== null && subscriptionStatus.daysRemaining <= 7)) && (
          <div className={`m-1.5 sm:m-4 p-2 sm:p-3.5 rounded-xl sm:rounded-2xl border flex items-center justify-between gap-1.5 sm:gap-3.5 animate-in slide-in-from-top duration-500 ${subscriptionStatus.isExpired

            ? "bg-red-50 border-red-100 text-red-700"

            : "bg-amber-50 border-amber-100 text-amber-700"
            }`}>

            <div className="flex items-center gap-1.5 sm:gap-3 min-w-0 flex-1 overflow-hidden">

              <div className={`w-6 h-6 sm:w-9 sm:h-9 rounded-lg sm:rounded-xl flex items-center justify-center shrink-0 text-xs sm:text-base animate-pulse ${subscriptionStatus.isExpired ? "bg-red-100" : "bg-amber-100"
                }`}>

                {subscriptionStatus.isExpired ? "🚨" : "⏳"}

              </div>

              <div className="min-w-0 flex-1 overflow-hidden">

                <style>{`

                  @keyframes digitalBlink {
                    0%, 49% { opacity: 1; }

                    50%, 100% { opacity: 0.15; }
                  }

                `}</style>

                <p className="text-[11px] sm:text-xs font-black tracking-tight leading-tight truncate">

                  {subscriptionStatus.isExpired ? "Subscription Expired" : "Subscription Expiring Soon"}

                </p>

                <p 
                  className="text-[7.5px] min-[360px]:text-[8.2px] min-[400px]:text-[9px] sm:text-[9.5px] font-bold text-red-600 sm:text-amber-900 mt-0.5 whitespace-nowrap leading-tight"
                  style={{ animation: "digitalBlink 1s steps(2, start) infinite" }}
                >

                  {subscriptionStatus.isExpired

                    ? "Access Restricted - Contact Hosteleaze HQ"

                    : `Subscription ends in ${subscriptionStatus.daysRemaining} days (${subscriptionStatus.endDate ? `${formatDateDDMMYYYY(subscriptionStatus.endDate)}, 11:59:59 PM` : '11:59:59 PM'})`}

                </p>

              </div>

            </div>

            <button
              onClick={() => setShowRenewalModal(true)}
              className="px-2 py-1 sm:px-3.5 sm:py-2 bg-white/90 hover:bg-white backdrop-blur-sm border border-current rounded-lg sm:rounded-xl text-[9px] sm:text-xs font-bold transition-all shadow-sm active:scale-95 text-slate-800 whitespace-nowrap shrink-0 ml-1"
            >

              Renew Now ⚡

            </button>

          </div>
        )}

        {showSetupWizard && title === "Super Admin Dashboard" && (
          <AdminSetupWizard
            isOpen={showSetupWizard && title === "Super Admin Dashboard"}
            onClose={() => {
              setShowSetupWizard(false);
              localStorage.setItem("hosteleaze_setup_dismissed", "true");
              setGuideDismissed(true);
            }}
            activeGuideTab={activeGuideTab}
            setActiveGuideTab={setActiveGuideTab}
            setShowDBExportModal={setShowDBExportModal}
            setShowHostelSettingsModal={setShowHostelSettingsModal}
            setShowGatepassManagementModal={setShowGatepassManagementModal}
            setShowAttendanceTimeModal={setShowAttendanceTimeModal}
            setShowIdentifierModal={setShowIdentifierModal}
            setShowAllStudents={setShowAllStudents}
            students={students}
            fetchStudents={fetchStudents}
            setShowSystemSettingsModal={setShowSystemSettingsModal}
          />
        )}
    </>
  );
}
