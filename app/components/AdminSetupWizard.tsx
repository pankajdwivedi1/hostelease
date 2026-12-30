"use client";

import React from "react";

interface AdminSetupWizardProps {
  isOpen: boolean;
  onClose: () => void;
  activeGuideTab: "admin" | "warden" | "student" | "parent";
  setActiveGuideTab: (tab: "admin" | "warden" | "student" | "parent") => void;
  setShowDBExportModal: (v: boolean) => void;
  setShowHostelSettingsModal: (v: boolean) => void;
  setShowGatepassManagementModal: (v: boolean) => void;
  setShowAttendanceTimeModal: (v: boolean) => void;
  setShowIdentifierModal: (v: boolean) => void;
  setShowAllStudents: (v: boolean) => void;
  students: any[];
  fetchStudents: (silent?: boolean) => Promise<void> | void;
  setShowSystemSettingsModal: (v: boolean) => void;
}

export default function AdminSetupWizard({
  isOpen,
  onClose,
  activeGuideTab,
  setActiveGuideTab,
}: AdminSetupWizardProps) {
  if (!isOpen) return null;

  const cardClass =
    "bg-white/10 backdrop-blur-sm p-2.5 sm:p-4 rounded-xl sm:rounded-2xl border border-white/10 flex items-start gap-2 sm:gap-3 group hover:bg-white/15 transition-all";
  const badgeClass =
    "w-5 h-5 sm:w-8 sm:h-8 rounded-full bg-white text-blue-600 flex items-center justify-center font-black text-[10px] sm:text-sm shrink-0 shadow-md sm:shadow-lg mt-0.5 sm:mt-0";
  const titleClass =
    "text-[10px] sm:text-xs font-black uppercase tracking-wider leading-tight mb-0.5 sm:mb-1";
  const bodyClass =
    "text-[9.5px] sm:text-[11px] text-blue-50 font-medium leading-snug sm:leading-normal";
  const tabClass = (active: boolean) =>
    `px-1.5 py-0.5 sm:px-2 sm:py-1 rounded text-[7.5px] sm:text-[9px] leading-none sm:leading-normal font-bold uppercase tracking-tight sm:tracking-wider whitespace-nowrap shrink-0 transition-all ${
      active
        ? "bg-white text-blue-700 shadow-sm"
        : "bg-white/10 text-white hover:bg-white/20"
    }`;

  return (
    <div
      onClick={(e) => e.stopPropagation()}
      className="m-2 p-3.5 sm:m-4 sm:p-6 bg-gradient-to-br from-blue-600 to-indigo-700 rounded-2xl sm:rounded-[24px] text-white shadow-2xl shadow-blue-200 relative overflow-hidden animate-in zoom-in-95 duration-500"
    >
      {/* Background Decoration */}
      <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full -mr-16 -mt-16 blur-2xl" />
      <div className="absolute bottom-0 left-0 w-24 h-24 bg-blue-400/20 rounded-full -ml-12 -mb-12 blur-xl" />

      <div className="relative z-10">
        {/* Header Row: Icon + Title + Close pinned neatly top-right on mobile */}
        <div className="flex flex-row justify-between items-start gap-2 sm:gap-4 mb-2.5 sm:mb-2">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <div className="w-8 h-8 sm:w-12 sm:h-12 bg-white/20 backdrop-blur-md rounded-xl sm:rounded-2xl flex items-center justify-center text-base sm:text-2xl shadow-inner shrink-0">
              🚀
            </div>
            <div className="min-w-0">
              <h2 className="text-[13px] sm:text-lg font-black tracking-tight leading-tight truncate">
                Hosteleaze System Guide
              </h2>
              <div className="hidden sm:flex flex-wrap gap-1.5 mt-2">
                <button onClick={() => setActiveGuideTab("admin")} className={tabClass(activeGuideTab === "admin")}>
                  Super Admin
                </button>
                <button onClick={() => setActiveGuideTab("warden")} className={tabClass(activeGuideTab === "warden")}>
                  Warden
                </button>
                <button onClick={() => setActiveGuideTab("student")} className={tabClass(activeGuideTab === "student")}>
                  Student
                </button>
                <button onClick={() => setActiveGuideTab("parent")} className={tabClass(activeGuideTab === "parent")}>
                  Parent
                </button>
              </div>
            </div>
          </div>

          <button
            onClick={onClose}
            aria-label="Close System Guide"
            className="p-1 hover:bg-white/10 rounded-full transition-colors self-start shrink-0"
          >
            <svg className="w-4 h-4 sm:w-6 sm:h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Mobile-only compact single-row role tabs */}
        <div className="flex sm:hidden items-center gap-1 mb-3 overflow-x-auto no-scrollbar">
          <button onClick={() => setActiveGuideTab("admin")} className={tabClass(activeGuideTab === "admin")}>
            Super Admin
          </button>
          <button onClick={() => setActiveGuideTab("warden")} className={tabClass(activeGuideTab === "warden")}>
            Warden
          </button>
          <button onClick={() => setActiveGuideTab("student")} className={tabClass(activeGuideTab === "student")}>
            Student
          </button>
          <button onClick={() => setActiveGuideTab("parent")} className={tabClass(activeGuideTab === "parent")}>
            Parent
          </button>
        </div>

        <div className="hidden sm:block mb-4" />

        {activeGuideTab === "admin" && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2 sm:gap-4 animate-in fade-in duration-300">
            <div className={cardClass}>
              <div className={badgeClass}>1</div>
              <div>
                <p className={titleClass}>Security First</p>
                <p className={bodyClass}>
                  Go to <span className="underline decoration-blue-300 font-bold">System Settings &rarr; Pass &rarr; Super Admin Power Settings</span> to change your default master key.
                </p>
              </div>
            </div>

            <div className={cardClass}>
              <div className={badgeClass}>2</div>
              <div>
                <p className={titleClass}>Dean Credentials</p>
                <p className={bodyClass}>
                  Go to <span className="underline decoration-blue-300 font-bold">System Settings &rarr; Pass &rarr; Admin Pass</span> to set a secure custom Dean account key.
                </p>
              </div>
            </div>

            <div className={cardClass}>
              <div className={badgeClass}>3</div>
              <div>
                <p className={titleClass}>Infrastructure</p>
                <p className={bodyClass}>
                  Go to <span className="underline decoration-blue-300 font-bold">System Settings &rarr; Locations</span> to register your first Building or Hostel coordinates.
                </p>
              </div>
            </div>

            <div className={cardClass}>
              <div className={badgeClass}>4</div>
              <div>
                <p className={titleClass}>Warden Setup</p>
                <p className={bodyClass}>
                  Go to <span className="underline decoration-blue-300 font-bold">Manage Hostels</span> to create Warden accounts and assign them to respective hostels.
                </p>
              </div>
            </div>

            <div className={cardClass}>
              <div className={badgeClass}>5</div>
              <div>
                <p className={titleClass}>WiFi Whitelist</p>
                <p className={bodyClass}>
                  Go to <span className="underline decoration-blue-300 font-bold">System Settings &rarr; WiFi</span> to whitelist router IP/BSSID as backup validation.
                </p>
              </div>
            </div>

            <div className={cardClass}>
              <div className={badgeClass}>6</div>
              <div>
                <p className={titleClass}>Time Syncing</p>
                <p className={bodyClass}>
                  Go to <span className="underline decoration-blue-300 font-bold">Set Attendance Time</span> to define the night check-in window (e.g., 21:00 to 22:30).
                </p>
              </div>
            </div>
          </div>
        )}

        {activeGuideTab === "warden" && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2 sm:gap-4 animate-in fade-in duration-300">
            <div className={cardClass}>
              <div className={badgeClass}>1</div>
              <div>
                <p className={titleClass}>Hostel Allocation</p>
                <p className={bodyClass}>
                  Log in using warden credentials and select your assigned hostel block dashboard.
                </p>
              </div>
            </div>

            <div className={cardClass}>
              <div className={badgeClass}>2</div>
              <div>
                <p className={titleClass}>Student Approval</p>
                <p className={bodyClass}>
                  Review pending student registrations. Verify profile info and tap approve to unlock access.
                </p>
              </div>
            </div>

            <div className={cardClass}>
              <div className={badgeClass}>3</div>
              <div>
                <p className={titleClass}>Manual Override</p>
                <p className={bodyClass}>
                  If a student has a legitimate device/GPS issue, use the dashboard override to mark them present.
                </p>
              </div>
            </div>

            <div className={cardClass}>
              <div className={badgeClass}>4</div>
              <div>
                <p className={titleClass}>Gatepass Review</p>
                <p className={bodyClass}>
                  Review incoming Out-Pass or overnight Leave requests from hostel residents to approve/reject them.
                </p>
              </div>
            </div>
          </div>
        )}

        {activeGuideTab === "student" && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2 sm:gap-4 animate-in fade-in duration-300">
            <div className={cardClass}>
              <div className={badgeClass}>1</div>
              <div>
                <p className={titleClass}>Account Creation</p>
                <p className={bodyClass}>
                  Go to registration page, fill in registration details, and submit for warden verification.
                </p>
              </div>
            </div>

            <div className={cardClass}>
              <div className={badgeClass}>2</div>
              <div>
                <p className={titleClass}>Device Activation</p>
                <p className={bodyClass}>
                  The first mobile device used to log in will be locked to your account to prevent proxy attendance.
                </p>
              </div>
            </div>

            <div className={cardClass}>
              <div className={badgeClass}>3</div>
              <div>
                <p className={titleClass}>Verify Presence</p>
                <p className={bodyClass}>
                  During check-in hours, open the app, ensure GPS and WiFi are active, and tap &quot;Verify Presence&quot;.
                </p>
              </div>
            </div>

            <div className={cardClass}>
              <div className={badgeClass}>4</div>
              <div>
                <p className={titleClass}>Leave Requests</p>
                <p className={bodyClass}>
                  Request Out-Pass or Leave permissions directly. Alerts will be sent to parents and wardens for review.
                </p>
              </div>
            </div>
          </div>
        )}

        {activeGuideTab === "parent" && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2 sm:gap-4 animate-in fade-in duration-300">
            <div className={cardClass}>
              <div className={badgeClass}>1</div>
              <div>
                <p className={titleClass}>Passwordless Access</p>
                <p className={bodyClass}>
                  Log in instantly by entering your registered mobile number and submitting the received OTP.
                </p>
              </div>
            </div>

            <div className={cardClass}>
              <div className={badgeClass}>2</div>
              <div>
                <p className={titleClass}>Track Activity</p>
                <p className={bodyClass}>
                  View child&apos;s daily presence status, gatepass approvals, and general campus logs in real-time.
                </p>
              </div>
            </div>

            <div className={cardClass}>
              <div className={badgeClass}>3</div>
              <div>
                <p className={titleClass}>Pass Approvals</p>
                <p className={bodyClass}>
                  Get notified and tap to approve overnight leave or gatepass requests requested by your child.
                </p>
              </div>
            </div>

            <div className={cardClass}>
              <div className={badgeClass}>4</div>
              <div>
                <p className={titleClass}>Notification Center</p>
                <p className={bodyClass}>
                  Receive immediate automated alerts if your child is marked absent or goes outside geofenced zones.
                </p>
              </div>
            </div>
          </div>
        )}

        <div className="mt-3 sm:mt-6 flex items-center gap-2 sm:gap-3 text-[7.5px] sm:text-[9px] font-black uppercase tracking-[0.12em] sm:tracking-[0.2em] text-blue-200">
          <span className="w-1.5 h-1.5 sm:w-2 sm:h-2 bg-green-400 rounded-full animate-pulse shadow-[0_0_8px_rgba(74,222,128,0.5)] shrink-0"></span>
          System is live and awaiting initialization
        </div>
      </div>
    </div>
  );
}
