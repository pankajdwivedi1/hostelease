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
  setShowDBExportModal,
  setShowHostelSettingsModal,
  setShowGatepassManagementModal,
  setShowAttendanceTimeModal,
  setShowIdentifierModal,
  setShowAllStudents,
  students,
  fetchStudents,
  setShowSystemSettingsModal,
}: AdminSetupWizardProps) {
  if (!isOpen) return null;

  return (
    <div 
      onClick={(e) => e.stopPropagation()} 
      className="m-4 p-6 bg-gradient-to-br from-blue-600 to-indigo-700 rounded-[24px] text-white shadow-2xl shadow-blue-200 relative overflow-hidden animate-in zoom-in-95 duration-500"
    >

            {/* Background Decoration */}

            <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full -mr-16 -mt-16 blur-2xl" />

            <div className="absolute bottom-0 left-0 w-24 h-24 bg-blue-400/20 rounded-full -ml-12 -mb-12 blur-xl" />

            <div className="relative z-10">

              <div className="flex flex-col sm:flex-row justify-between items-start gap-4 mb-6">

                <div className="flex items-center gap-3">

                  <div className="w-12 h-12 bg-white/20 backdrop-blur-md rounded-2xl flex items-center justify-center text-2xl shadow-inner">

                    🚀

                  </div>

                  <div>

                    <h2 className="ui-page-title font-black tracking-tight">Hosteleaze System Guide</h2>

                    <div className="flex flex-wrap gap-1.5 mt-2">

                      <button
                        onClick={() => setActiveGuideTab('admin')}
                        className={`px-2 py-1 rounded text-[9px] font-bold uppercase tracking-wider transition-all ${activeGuideTab === 'admin' ? 'bg-white text-blue-700 shadow-sm' : 'bg-white/10 text-white hover:bg-white/20'}`}
                      >

                        Super Admin

                      </button>

                      <button
                        onClick={() => setActiveGuideTab('warden')}
                        className={`px-2 py-1 rounded text-[9px] font-bold uppercase tracking-wider transition-all ${activeGuideTab === 'warden' ? 'bg-white text-blue-700 shadow-sm' : 'bg-white/10 text-white hover:bg-white/20'}`}
                      >

                        Warden

                      </button>

                      <button
                        onClick={() => setActiveGuideTab('student')}
                        className={`px-2 py-1 rounded text-[9px] font-bold uppercase tracking-wider transition-all ${activeGuideTab === 'student' ? 'bg-white text-blue-700 shadow-sm' : 'bg-white/10 text-white hover:bg-white/20'}`}
                      >

                        Student

                      </button>

                      <button
                        onClick={() => setActiveGuideTab('parent')}
                        className={`px-2 py-1 rounded text-[9px] font-bold uppercase tracking-wider transition-all ${activeGuideTab === 'parent' ? 'bg-white text-blue-700 shadow-sm' : 'bg-white/10 text-white hover:bg-white/20'}`}
                      >

                        Parent

                      </button>

                    </div>

                  </div>

                </div>

                <button 
                  onClick={onClose}
                  className="p-1 hover:bg-white/10 rounded-full transition-colors self-end sm:self-start"
                >

                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>

                </button>

              </div>
              {activeGuideTab === 'admin' && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 animate-in fade-in duration-300">

                  <div className="bg-white/10 backdrop-blur-sm p-4 rounded-2xl border border-white/10 flex items-start gap-3 group hover:bg-white/15 transition-all">

                    <div className="w-8 h-8 rounded-full bg-white text-blue-600 flex items-center justify-center font-black text-sm shrink-0 shadow-lg">1</div>

                    <div>

                      <p className="text-xs font-black uppercase tracking-wider mb-1">Security First</p>

                      <p className="text-[11px] text-blue-50 font-medium leading-normal">Go to <span className="underline decoration-blue-300 font-bold">System Settings &rarr; Pass &rarr; Super Admin Power Settings</span> to change your default master key.</p>

                    </div>

                  </div>

                  <div className="bg-white/10 backdrop-blur-sm p-4 rounded-2xl border border-white/10 flex items-start gap-3 group hover:bg-white/15 transition-all">

                    <div className="w-8 h-8 rounded-full bg-white text-blue-600 flex items-center justify-center font-black text-sm shrink-0 shadow-lg">2</div>

                    <div>

                      <p className="text-xs font-black uppercase tracking-wider mb-1">Dean Credentials</p>

                      <p className="text-[11px] text-blue-50 font-medium leading-normal">Go to <span className="underline decoration-blue-300 font-bold">System Settings &rarr; Pass &rarr; Admin Pass</span> to set a secure custom Dean account key.</p>

                    </div>

                  </div>

                  <div className="bg-white/10 backdrop-blur-sm p-4 rounded-2xl border border-white/10 flex items-start gap-3 group hover:bg-white/15 transition-all">

                    <div className="w-8 h-8 rounded-full bg-white text-blue-600 flex items-center justify-center font-black text-sm shrink-0 shadow-lg">3</div>

                    <div>

                      <p className="text-xs font-black uppercase tracking-wider mb-1">Infrastructure</p>

                      <p className="text-[11px] text-blue-50 font-medium leading-normal">Go to <span className="underline decoration-blue-300 font-bold">System Settings &rarr; Locations</span> to register your first Building or Hostel coordinates.</p>

                    </div>

                  </div>

                  <div className="bg-white/10 backdrop-blur-sm p-4 rounded-2xl border border-white/10 flex items-start gap-3 group hover:bg-white/15 transition-all">

                    <div className="w-8 h-8 rounded-full bg-white text-blue-600 flex items-center justify-center font-black text-sm shrink-0 shadow-lg">4</div>

                    <div>

                      <p className="text-xs font-black uppercase tracking-wider mb-1">Warden Setup</p>

                      <p className="text-[11px] text-blue-50 font-medium leading-normal">Go to <span className="underline decoration-blue-300 font-bold">Manage Hostels</span> to create Warden accounts and assign them to respective hostels.</p>

                    </div>

                  </div>

                  <div className="bg-white/10 backdrop-blur-sm p-4 rounded-2xl border border-white/10 flex items-start gap-3 group hover:bg-white/15 transition-all">

                    <div className="w-8 h-8 rounded-full bg-white text-blue-600 flex items-center justify-center font-black text-sm shrink-0 shadow-lg">5</div>

                    <div>

                      <p className="text-xs font-black uppercase tracking-wider mb-1">WiFi Whitelist</p>

                      <p className="text-[11px] text-blue-50 font-medium leading-normal">Go to <span className="underline decoration-blue-300 font-bold">System Settings &rarr; WiFi</span> to whitelist router IP/BSSID as backup validation.</p>

                    </div>

                  </div>

                  <div className="bg-white/10 backdrop-blur-sm p-4 rounded-2xl border border-white/10 flex items-start gap-3 group hover:bg-white/15 transition-all">

                    <div className="w-8 h-8 rounded-full bg-white text-blue-600 flex items-center justify-center font-black text-sm shrink-0 shadow-lg">6</div>

                    <div>

                      <p className="text-xs font-black uppercase tracking-wider mb-1">Time Syncing</p>

                      <p className="text-[11px] text-blue-50 font-medium leading-normal">Go to <span className="underline decoration-blue-300 font-bold">Set Attendance Time</span> to define the night check-in window (e.g., 21:00 to 22:30).</p>

                    </div>

                  </div>

                </div>
              )}

              {activeGuideTab === 'warden' && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 animate-in fade-in duration-300">

                  <div className="bg-white/10 backdrop-blur-sm p-4 rounded-2xl border border-white/10 flex items-start gap-3 group hover:bg-white/15 transition-all">

                    <div className="w-8 h-8 rounded-full bg-white text-blue-600 flex items-center justify-center font-black text-sm shrink-0 shadow-lg">1</div>

                    <div>

                      <p className="text-xs font-black uppercase tracking-wider mb-1">Hostel Allocation</p>

                      <p className="text-[11px] text-blue-50 font-medium leading-normal">Log in using warden credentials and select your assigned hostel block dashboard.</p>

                    </div>

                  </div>

                  <div className="bg-white/10 backdrop-blur-sm p-4 rounded-2xl border border-white/10 flex items-start gap-3 group hover:bg-white/15 transition-all">

                    <div className="w-8 h-8 rounded-full bg-white text-blue-600 flex items-center justify-center font-black text-sm shrink-0 shadow-lg">2</div>

                    <div>

                      <p className="text-xs font-black uppercase tracking-wider mb-1">Student Approval</p>

                      <p className="text-[11px] text-blue-50 font-medium leading-normal">Review pending student registrations. Verify profile info and tap approve to unlock access.</p>

                    </div>

                  </div>

                  <div className="bg-white/10 backdrop-blur-sm p-4 rounded-2xl border border-white/10 flex items-start gap-3 group hover:bg-white/15 transition-all">

                    <div className="w-8 h-8 rounded-full bg-white text-blue-600 flex items-center justify-center font-black text-sm shrink-0 shadow-lg">3</div>

                    <div>

                      <p className="text-xs font-black uppercase tracking-wider mb-1">Manual Override</p>

                      <p className="text-[11px] text-blue-50 font-medium leading-normal">If a student has a legitimate device/GPS issue, use the dashboard override to mark them present.</p>

                    </div>

                  </div>

                  <div className="bg-white/10 backdrop-blur-sm p-4 rounded-2xl border border-white/10 flex items-start gap-3 group hover:bg-white/15 transition-all">

                    <div className="w-8 h-8 rounded-full bg-white text-blue-600 flex items-center justify-center font-black text-sm shrink-0 shadow-lg">4</div>

                    <div>

                      <p className="text-xs font-black uppercase tracking-wider mb-1">Gatepass Review</p>

                      <p className="text-[11px] text-blue-50 font-medium leading-normal">Review incoming Out-Pass or overnight Leave requests from hostel residents to approve/reject them.</p>

                    </div>

                  </div>

                </div>
              )}

              {activeGuideTab === 'student' && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 animate-in fade-in duration-300">

                  <div className="bg-white/10 backdrop-blur-sm p-4 rounded-2xl border border-white/10 flex items-start gap-3 group hover:bg-white/15 transition-all">

                    <div className="w-8 h-8 rounded-full bg-white text-blue-600 flex items-center justify-center font-black text-sm shrink-0 shadow-lg">1</div>

                    <div>

                      <p className="text-xs font-black uppercase tracking-wider mb-1">Account Creation</p>

                      <p className="text-[11px] text-blue-50 font-medium leading-normal">Go to registration page, fill in registration details, and submit for warden verification.</p>

                    </div>

                  </div>

                  <div className="bg-white/10 backdrop-blur-sm p-4 rounded-2xl border border-white/10 flex items-start gap-3 group hover:bg-white/15 transition-all">

                    <div className="w-8 h-8 rounded-full bg-white text-blue-600 flex items-center justify-center font-black text-sm shrink-0 shadow-lg">2</div>

                    <div>

                      <p className="text-xs font-black uppercase tracking-wider mb-1">Device Activation</p>

                      <p className="text-[11px] text-blue-50 font-medium leading-normal">The first mobile device used to log in will be locked to your account to prevent proxy attendance.</p>

                    </div>

                  </div>

                  <div className="bg-white/10 backdrop-blur-sm p-4 rounded-2xl border border-white/10 flex items-start gap-3 group hover:bg-white/15 transition-all">

                    <div className="w-8 h-8 rounded-full bg-white text-blue-600 flex items-center justify-center font-black text-sm shrink-0 shadow-lg">3</div>

                    <div>

                      <p className="text-xs font-black uppercase tracking-wider mb-1">Verify Presence</p>

                      <p className="text-[11px] text-blue-50 font-medium leading-normal">During check-in hours, open the app, ensure GPS and WiFi are active, and tap "Verify Presence".</p>

                    </div>

                  </div>

                  <div className="bg-white/10 backdrop-blur-sm p-4 rounded-2xl border border-white/10 flex items-start gap-3 group hover:bg-white/15 transition-all">

                    <div className="w-8 h-8 rounded-full bg-white text-blue-600 flex items-center justify-center font-black text-sm shrink-0 shadow-lg">4</div>

                    <div>

                      <p className="text-xs font-black uppercase tracking-wider mb-1">Leave Requests</p>

                      <p className="text-[11px] text-blue-50 font-medium leading-normal">Request Out-Pass or Leave permissions directly. Alerts will be sent to parents and wardens for review.</p>

                    </div>

                  </div>

                </div>
              )}

              {activeGuideTab === 'parent' && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 animate-in fade-in duration-300">

                  <div className="bg-white/10 backdrop-blur-sm p-4 rounded-2xl border border-white/10 flex items-start gap-3 group hover:bg-white/15 transition-all">

                    <div className="w-8 h-8 rounded-full bg-white text-blue-600 flex items-center justify-center font-black text-sm shrink-0 shadow-lg">1</div>

                    <div>

                      <p className="text-xs font-black uppercase tracking-wider mb-1">Passwordless Access</p>

                      <p className="text-[11px] text-blue-50 font-medium leading-normal">Log in instantly by entering your registered mobile number and submitting the received OTP.</p>

                    </div>

                  </div>

                  <div className="bg-white/10 backdrop-blur-sm p-4 rounded-2xl border border-white/10 flex items-start gap-3 group hover:bg-white/15 transition-all">

                    <div className="w-8 h-8 rounded-full bg-white text-blue-600 flex items-center justify-center font-black text-sm shrink-0 shadow-lg">2</div>

                    <div>

                      <p className="text-xs font-black uppercase tracking-wider mb-1">Track Activity</p>

                      <p className="text-[11px] text-blue-50 font-medium leading-normal">View child's daily presence status, gatepass approvals, and general campus logs in real-time.</p>

                    </div>

                  </div>

                  <div className="bg-white/10 backdrop-blur-sm p-4 rounded-2xl border border-white/10 flex items-start gap-3 group hover:bg-white/15 transition-all">

                    <div className="w-8 h-8 rounded-full bg-white text-blue-600 flex items-center justify-center font-black text-sm shrink-0 shadow-lg">3</div>

                    <div>

                      <p className="text-xs font-black uppercase tracking-wider mb-1">Pass Approvals</p>

                      <p className="text-[11px] text-blue-50 font-medium leading-normal">Get notified and tap to approve overnight leave or gatepass requests requested by your child.</p>

                    </div>

                  </div>

                  <div className="bg-white/10 backdrop-blur-sm p-4 rounded-2xl border border-white/10 flex items-start gap-3 group hover:bg-white/15 transition-all">

                    <div className="w-8 h-8 rounded-full bg-white text-blue-600 flex items-center justify-center font-black text-sm shrink-0 shadow-lg">4</div>

                    <div>

                      <p className="text-xs font-black uppercase tracking-wider mb-1">Notification Center</p>

                      <p className="text-[11px] text-blue-50 font-medium leading-normal">Receive immediate automated alerts if your child is marked absent or goes outside geofenced zones.</p>

                    </div>

                  </div>

                </div>
              )}

              <div className="mt-6 flex items-center gap-3 text-[9px] font-black uppercase tracking-[0.2em] text-blue-200">

                <span className="w-2 h-2 bg-green-400 rounded-full animate-pulse shadow-[0_0_8px_rgba(74,222,128,0.5)]"></span>

                System is live and awaiting initialization

              </div>

            </div>

          </div>

  );
}
