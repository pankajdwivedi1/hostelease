"use client";

import React from "react";

interface DeanDisciplinaryAlertsConsoleProps {
  currentTab: string;
  alertsConsoleFilter: any;
  setAlertsConsoleFilter: (filter: any) => void;
  disciplinaryAlerts: any[];
  handleLockStudentProfile: (studentId: string, lock: boolean) => Promise<void> | void;
}

export default function DeanDisciplinaryAlertsConsole({
  currentTab,
  alertsConsoleFilter,
  setAlertsConsoleFilter,
  disciplinaryAlerts,
  handleLockStudentProfile,
}: DeanDisciplinaryAlertsConsoleProps) {
  return (
    <div className={currentTab === 'alerts' ? 'block space-y-4 md:space-y-6' : 'hidden'}>

                  <div>

                    <h2 className="text-sm sm:text-base md:text-xl font-black text-foreground tracking-tight leading-snug">Dean Disciplinary & Security Alerts Console</h2>

                    <p className="text-[10px] sm:text-xs md:text-sm text-secondary leading-tight mt-0.5">Audit system-wide security alerts, failed face matches, and device resets</p>

                  </div>



                  {/* Summary Metric widgets */}

                  <div className="grid grid-cols-2 md:grid-cols-4 gap-2 md:gap-3">

                    <div

                      onClick={() => setAlertsConsoleFilter('all')}

                      className={`px-2.5 py-2 md:px-3 md:py-2.5 bg-slate-50 border rounded-xl md:rounded-2xl shadow-sm cursor-pointer hover:shadow-md transition-all ${

                        alertsConsoleFilter === 'all' ? 'border-slate-400 ring-2 ring-slate-200' : 'border-slate-100'

                      }`}

                    >

                      <div className="flex items-center gap-1.5 md:gap-2">

                        <span className="text-sm md:text-base">🚨</span>

                        <span className="text-base md:text-xl font-black text-slate-800 leading-none">{disciplinaryAlerts.length}</span>

                      </div>

                      <span className="text-[7.5px] md:text-[8.5px] font-black uppercase tracking-wider text-slate-400 mt-1 block truncate">Total Alerts</span>

                    </div>

                    <div

                      onClick={() => setAlertsConsoleFilter('face')}

                      className={`px-2.5 py-2 md:px-3 md:py-2.5 bg-red-50/50 border rounded-xl md:rounded-2xl shadow-sm cursor-pointer hover:shadow-md transition-all ${

                        alertsConsoleFilter === 'face' ? 'border-red-400 ring-2 ring-red-200' : 'border-red-100'

                      }`}

                    >

                      <div className="flex items-center gap-1.5 md:gap-2">

                        <span className="text-sm md:text-base">👤</span>

                        <span className="text-base md:text-xl font-black text-red-600 leading-none">{disciplinaryAlerts.filter(a => a.type === 'face').length}</span>

                      </div>

                      <span className="text-[7.5px] md:text-[8.5px] font-black uppercase tracking-wider text-red-400 mt-1 block truncate">Face Failures</span>

                    </div>

                    <div

                      onClick={() => setAlertsConsoleFilter('gps')}

                      className={`px-2.5 py-2 md:px-3 md:py-2.5 bg-indigo-50/50 border rounded-xl md:rounded-2xl shadow-sm cursor-pointer hover:shadow-md transition-all ${

                        alertsConsoleFilter === 'gps' ? 'border-indigo-400 ring-2 ring-indigo-200' : 'border-indigo-100'

                      }`}

                    >

                      <div className="flex items-center gap-1.5 md:gap-2">

                        <span className="text-sm md:text-base">📡</span>

                        <span className="text-base md:text-xl font-black text-indigo-600 leading-none">{disciplinaryAlerts.filter(a => a.type === 'gps').length}</span>

                      </div>

                      <span className="text-[7.5px] md:text-[8.5px] font-black uppercase tracking-wider text-indigo-400 mt-1 block truncate">GPS Inaccuracies</span>

                    </div>

                    <div

                      onClick={() => setAlertsConsoleFilter('curfew')}

                      className={`px-2.5 py-2 md:px-3 md:py-2.5 bg-amber-50/50 border rounded-xl md:rounded-2xl shadow-sm cursor-pointer hover:shadow-md transition-all ${

                        alertsConsoleFilter === 'curfew' ? 'border-amber-400 ring-2 ring-amber-200' : 'border-amber-100'

                      }`}

                    >

                      <div className="flex items-center gap-1.5 md:gap-2">

                        <span className="text-sm md:text-base">⏳</span>

                        <span className="text-base md:text-xl font-black text-amber-600 leading-none">{disciplinaryAlerts.filter(a => a.type === 'curfew').length}</span>

                      </div>

                      <span className="text-[7.5px] md:text-[8.5px] font-black uppercase tracking-wider text-amber-500 mt-1 block truncate">Curfew Violations</span>

                    </div>

                  </div>



                  {/* Filter Toolbar */}

                  <div className="flex bg-[#F3F4F6] p-1 rounded-xl w-full max-w-lg overflow-x-auto no-scrollbar gap-0.5">

                    {(["all", "face", "gps", "device", "curfew"] as const).map(tab => (

                      <button

                        key={tab}

                        onClick={() => setAlertsConsoleFilter(tab)}

                        className={`flex-1 min-w-[58px] py-1.5 md:py-2 px-1 rounded-lg text-[9px] sm:text-[10px] md:text-xs font-black uppercase tracking-wider transition-all whitespace-nowrap text-center ${

                          alertsConsoleFilter === tab ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'

                        }`}

                      >

                        {tab === 'all' ? 'All' : tab === 'face' ? 'Face Match' : tab === 'gps' ? 'GPS' : tab === 'device' ? 'Device' : 'Curfew'}

                      </button>

                    ))}

                  </div>



                  {/* Alerts List container */}

                  <div className="space-y-2 md:space-y-4">

                    {disciplinaryAlerts.filter(a => alertsConsoleFilter === 'all' || a.type === alertsConsoleFilter).length === 0 ? (

                      <div className="text-center py-6 md:py-12 bg-slate-50 rounded-xl md:rounded-2xl border border-slate-100 font-bold text-slate-400 text-xs md:text-sm">

                        No security alerts flagged under this filter! Active security looks clean.

                      </div>

                    ) : (

                      disciplinaryAlerts

                        .filter(a => alertsConsoleFilter === 'all' || a.type === alertsConsoleFilter)

                        .map((alert, idx) => (

                          <div key={idx} className="p-2.5 md:p-5 bg-white border border-slate-100 rounded-xl md:rounded-2xl shadow-sm hover:shadow-md hover:border-slate-200 transition-all flex flex-col md:flex-row items-start md:items-center justify-between gap-1.5 md:gap-4">

                            <div className="flex items-start gap-2.5 md:gap-4 w-full">

                              {/* Icon Indicator */}

                              <div className={`w-7 h-7 md:w-11 md:h-11 rounded-lg md:rounded-xl flex items-center justify-center shrink-0 text-xs md:text-lg border ${

                                alert.type === 'face' ? 'bg-red-50 border-red-100 text-red-500' :

                                alert.type === 'gps' ? 'bg-indigo-50 border-indigo-100 text-indigo-500' :

                                alert.type === 'device' ? 'bg-amber-50 border-amber-100 text-amber-500' : 'bg-rose-50 border-rose-100 text-rose-500'

                              }`}>

                                {alert.type === 'face' ? '👤' : alert.type === 'gps' ? '📡' : alert.type === 'device' ? '📱' : '⏳'}

                              </div>



                              <div className="space-y-0.5 md:space-y-1 text-left flex-1 min-w-0">

                                <div className="flex items-center gap-1.5 flex-wrap">

                                  <h4 className="font-bold text-slate-800 text-[11px] sm:text-xs md:text-sm leading-tight">{alert.title}</h4>

                                  <span className="text-[7.5px] md:text-[9px] bg-slate-100 text-slate-500 px-1.5 py-0.2 rounded font-black uppercase tracking-wider">{alert.date}</span>

                                </div>



                                <p className="text-[9.5px] sm:text-[10px] md:text-xs text-slate-500 font-medium leading-snug line-clamp-2 md:line-clamp-none max-w-xl">

                                  {alert.description}

                                </p>



                                <div className="flex flex-wrap items-center justify-between gap-1 text-[8.5px] sm:text-[9px] md:text-[10px] font-bold text-slate-400 mt-0.5 md:mt-2">

                                  <div className="flex items-center gap-1 truncate">

                                    <span className="text-slate-800 font-extrabold">{alert.studentName}</span>

                                    <span>•</span>

                                    <span className="uppercase truncate">{alert.hostelName} (Room {alert.roomNumber})</span>

                                  </div>



                                  {/* Mobile Action Buttons placed inline to cut height in half */}

                                  <div className="flex items-center gap-1 md:hidden ml-auto">

                                    {alert.type === 'face' && alert.details && (

                                      <a

                                        href={alert.details}

                                        target="_blank"

                                        rel="noopener noreferrer"

                                        className="px-1.5 py-0.5 bg-slate-50 text-slate-700 hover:bg-slate-100 text-[7.5px] font-black uppercase tracking-wider rounded transition-all border border-slate-200"

                                      >

                                        Selfie

                                      </a>

                                    )}

                                    <button

                                      onClick={() => handleLockStudentProfile(alert.studentId, !alert.isProfileLocked)}

                                      className={`px-2 py-0.5 text-[7.5px] font-black uppercase tracking-wider rounded transition-all border ${

                                        alert.isProfileLocked

                                          ? 'bg-green-50 border-green-200 text-green-700'

                                          : 'bg-red-50 border-red-200 text-red-700'

                                      }`}

                                    >

                                      {alert.isProfileLocked ? 'Unlock Profile' : 'Lock Profile'}

                                    </button>

                                  </div>

                                </div>

                              </div>

                            </div>



                            {/* Desktop Action Buttons */}

                            <div className="hidden md:flex items-center gap-2 shrink-0">

                              {alert.type === 'face' && alert.details && (

                                <a

                                  href={alert.details}

                                  target="_blank"

                                  rel="noopener noreferrer"

                                  className="px-3 py-2 bg-slate-50 text-slate-700 hover:bg-slate-100 text-[10px] font-black uppercase tracking-wider rounded-xl transition-all border border-slate-200"

                                >

                                  View Selfie

                                </a>

                              )}

                              <button

                                onClick={() => handleLockStudentProfile(alert.studentId, !alert.isProfileLocked)}

                                className={`px-3 py-2 text-[10px] font-black uppercase tracking-wider rounded-xl transition-all border ${

                                  alert.isProfileLocked

                                    ? 'bg-green-50 border-green-200 text-green-700 hover:bg-green-100'

                                    : 'bg-red-50 border-red-200 text-red-700 hover:bg-red-100'

                                }`}

                              >

                                {alert.isProfileLocked ? 'Unlock Profile' : 'Lock Profile'}

                              </button>

                            </div>

                          </div>

                        ))

                    )}

                  </div>

              </div>
  );
}
