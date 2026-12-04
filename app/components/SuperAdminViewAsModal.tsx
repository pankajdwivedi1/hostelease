"use client";

import React from "react";

interface SuperAdminViewAsModalProps {
  isOpen: boolean;
  onClose: () => void;
  activeViewAsTarget: any;
  setActiveViewAsTarget: (target: any) => void;
  filter: any;
  permissions: any;
  hostelsConfig: any[];
  hostels: any[];
  hostelLocations: any[];
  formatHostelDisplay: (name: string) => string;
}

export default function SuperAdminViewAsModal({
  isOpen,
  onClose,
  activeViewAsTarget,
  setActiveViewAsTarget,
  filter,
  permissions,
  hostelsConfig,
  hostels,
  hostelLocations,
  formatHostelDisplay,
}: SuperAdminViewAsModalProps) {
  if (!isOpen) return null;

  return (
    <div 

          className="fixed inset-0 z-[99998] bg-black/50 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 animate-in fade-in duration-150"

          onClick={() => onClose()}

        >

          <div 

            className="bg-white rounded-2xl sm:rounded-3xl shadow-2xl border border-gray-200 w-full max-w-sm overflow-hidden animate-in zoom-in-95 duration-150"

            onClick={e => e.stopPropagation()}

          >

            <div className="bg-gradient-to-r from-indigo-600 to-blue-600 p-4 text-white flex items-center justify-between">

              <div className="flex items-center gap-2.5">

                <div className="w-8 h-8 rounded-xl bg-white/20 flex items-center justify-center text-lg backdrop-blur-sm">

                  👁️

                </div>

                <div>

                  <h3 className="font-extrabold text-sm tracking-tight">View Dashboard As</h3>

                  <p className="text-[10px] text-white/80">Select role to preview dashboard in 1 click</p>

                </div>

              </div>

              <button

                onClick={() => onClose()}

                className="w-7 h-7 rounded-lg bg-white/10 hover:bg-white/20 text-white flex items-center justify-center text-sm font-bold transition-colors cursor-pointer"

              >

                ✕

              </button>

            </div>



            <div className="p-3 space-y-2 max-h-[70vh] overflow-y-auto">

              {/* Dynamic Active Hostels */}

              {(() => {

                const rawList = (hostelsConfig && hostelsConfig.length > 0)

                  ? hostelsConfig

                  : (hostels && hostels.length > 0 ? hostels : (hostelLocations && hostelLocations.length > 0 ? hostelLocations : []));



                // De-duplicate by uppercase trimmed name and exclude non-hostels / removed hostels

                const seen = new Set<string>();

                const activeHostels = rawList.filter((h: any) => {

                  const name = String(h?.name || "").trim().toUpperCase();

                  if (!name) return false;

                  if (name.includes("GATE") || name.includes("LIBRARY") || name.includes("GHB")) return false;

                  if (seen.has(name)) return false;

                  seen.add(name);

                  return true;

                });



                const colorThemes: Record<string, { bg: string, hoverBg: string, border: string, hoverBorder: string, iconBg: string, iconText: string, hoverText: string, btnText: string, btnBg: string, btnHoverBg: string }> = {

                  'GAYTRI HOSTEL': {

                    bg: 'bg-gray-50', hoverBg: 'hover:bg-pink-50/60', border: 'border-gray-100', hoverBorder: 'hover:border-pink-200',

                    iconBg: 'bg-pink-100', iconText: 'text-pink-700', hoverText: 'group-hover:text-pink-700',

                    btnText: 'text-pink-600', btnBg: 'bg-pink-50', btnHoverBg: 'group-hover:bg-pink-600'

                  },

                  'GANGOTRI HOSTEL': {

                    bg: 'bg-gray-50', hoverBg: 'hover:bg-purple-50/60', border: 'border-gray-100', hoverBorder: 'hover:border-purple-200',

                    iconBg: 'bg-purple-100', iconText: 'text-purple-700', hoverText: 'group-hover:text-purple-700',

                    btnText: 'text-purple-600', btnBg: 'bg-purple-50', btnHoverBg: 'group-hover:bg-purple-600'

                  },

                  'BOYS HOSTEL': {

                    bg: 'bg-gray-50', hoverBg: 'hover:bg-emerald-50/60', border: 'border-gray-100', hoverBorder: 'hover:border-emerald-200',

                    iconBg: 'bg-emerald-100', iconText: 'text-emerald-700', hoverText: 'group-hover:text-emerald-700',

                    btnText: 'text-emerald-600', btnBg: 'bg-emerald-50', btnHoverBg: 'group-hover:bg-emerald-600'

                  }

                };



                const palette = [

                  { bg: 'bg-gray-50', hoverBg: 'hover:bg-teal-50/60', border: 'border-gray-100', hoverBorder: 'hover:border-teal-200', iconBg: 'bg-teal-100', iconText: 'text-teal-700', hoverText: 'group-hover:text-teal-700', btnText: 'text-teal-600', btnBg: 'bg-teal-50', btnHoverBg: 'group-hover:bg-teal-600' },

                  { bg: 'bg-gray-50', hoverBg: 'hover:bg-indigo-50/60', border: 'border-gray-100', hoverBorder: 'hover:border-indigo-200', iconBg: 'bg-indigo-100', iconText: 'text-indigo-700', hoverText: 'group-hover:text-indigo-700', btnText: 'text-indigo-600', btnBg: 'bg-indigo-50', btnHoverBg: 'group-hover:bg-indigo-600' },

                  { bg: 'bg-gray-50', hoverBg: 'hover:bg-cyan-50/60', border: 'border-gray-100', hoverBorder: 'hover:border-cyan-200', iconBg: 'bg-cyan-100', iconText: 'text-cyan-700', hoverText: 'group-hover:text-cyan-700', btnText: 'text-cyan-600', btnBg: 'bg-cyan-50', btnHoverBg: 'group-hover:bg-cyan-600' },

                ];



                return activeHostels.map((h: any, idx: number) => {

                  const rawName = String(h?.name || "").trim();

                  const upperName = rawName.toUpperCase();

                  const theme = colorThemes[upperName] || palette[idx % palette.length];



                  let displayTitle = upperName;

                  if (upperName.includes("GAYTRI")) displayTitle = "Gaytri";

                  else if (upperName.includes("GANGOTRI")) displayTitle = "Gangotri";

                  else if (upperName.includes("BOYS")) displayTitle = "Boys Hostel";

                  else {

                    displayTitle = rawName.replace(/hostel/gi, '').trim() || rawName;

                  }



                  let wardenSub = h.wardenName;

                  if (!wardenSub && h.wardenUsername) {

                    wardenSub = h.wardenUsername.split('_')[0].split(',')[0].trim();

                  }

                  const category = upperName.includes("BOYS") ? "Boys Hostel" : (upperName.includes("GAYTRI") || upperName.includes("GANGOTRI") ? "Girls Hostel" : "Hostel");

                  const subtitle = wardenSub ? `${wardenSub} • ${category}` : (upperName.includes("GAYTRI") ? "Anita • Girls Hostel" : upperName.includes("GANGOTRI") ? "Anjali Mishra • Girls Hostel" : upperName.includes("BOYS") ? "Rahul Yadav • Boys Hostel" : category);



                  return (

                    <button

                      key={h.id || h._id || upperName}

                      onClick={() => {

                        onClose();

                        setActiveViewAsTarget({

                          role: 'warden',

                          hostelName: upperName,

                          title: `${formatHostelDisplay(upperName)} Dashboard`

                        });

                      }}

                      className={`w-full flex items-center justify-between p-3 rounded-xl ${theme.bg} ${theme.hoverBg} border ${theme.border} ${theme.hoverBorder} transition-all text-left group cursor-pointer`}

                    >

                      <div className="flex items-center gap-3">

                        <div className={`w-9 h-9 rounded-xl ${theme.iconBg} ${theme.iconText} font-black text-xs flex items-center justify-center shadow-xs`}>

                          🏢

                        </div>

                        <div>

                          <p className={`font-bold text-xs text-slate-800 ${theme.hoverText}`}>View as {displayTitle} Warden</p>

                          <p className="text-[10px] text-gray-500">{subtitle}</p>

                        </div>

                      </div>

                      <span className={`text-xs font-bold ${theme.btnText} ${theme.btnBg} ${theme.btnHoverBg} group-hover:text-white px-2.5 py-1 rounded-lg transition-all`}>

                        Open →

                      </span>

                    </button>

                  );

                });

              })()}



              {/* Dean */}

              <button

                onClick={() => {

                  onClose();

                  setActiveViewAsTarget({ role: 'dean', title: 'Dean Dashboard' });

                }}

                className="w-full flex items-center justify-between p-3 rounded-xl bg-amber-50/80 hover:bg-amber-100/80 border border-amber-200 transition-all text-left group cursor-pointer"

              >

                <div className="flex items-center gap-3">

                  <div className="w-9 h-9 rounded-xl bg-amber-200 text-amber-900 font-black text-xs flex items-center justify-center shadow-xs">

                    🎓

                  </div>

                  <div>

                    <p className="font-bold text-xs text-amber-950 group-hover:text-amber-800">View as Dean</p>

                    <p className="text-[10px] text-amber-700">Dean of Student Affairs</p>

                  </div>

                </div>

                <span className="text-xs font-bold text-amber-800 bg-amber-100 group-hover:bg-amber-600 group-hover:text-white px-2.5 py-1 rounded-lg transition-all">

                  Open →

                </span>

              </button>

            </div>



            <div className="bg-gray-50 px-4 py-2.5 border-t border-gray-100 text-center">

              <p className="text-[10px] text-gray-400 font-semibold">

                ⚡ 1-Click Instant Preview • No OTP or phone SIM required

              </p>

            </div>

          </div>

        </div>
  );
}
