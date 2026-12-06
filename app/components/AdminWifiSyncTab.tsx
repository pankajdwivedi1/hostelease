"use client";

import React from "react";
import { showToast, showConfirm, showPrompt } from "@/lib/toast";
import { getActiveTenantSlug } from "@/lib/adminConstants";

interface AdminWifiSyncTabProps {
  currentTab: string;
  wifiWhitelist: any[];
  setWifiWhitelist: React.Dispatch<React.SetStateAction<any[]>>;
  hostels: any[];
  isWarden: boolean;
  wardenHostelName: string | null;
  filter: any;
  fetchSystemSettings: () => Promise<void> | void;
  handleUpdateSettings?: any;
  students?: any[];
}

export default function AdminWifiSyncTab({
  currentTab,
  wifiWhitelist,
  setWifiWhitelist,
  hostels,
  isWarden,
  wardenHostelName,
  filter,
  fetchSystemSettings,
  handleUpdateSettings,
  students = [],
}: AdminWifiSyncTabProps) {
  const persistWhitelist = async (updated: any[]): Promise<boolean> => {
    const previous = Array.isArray(wifiWhitelist) ? wifiWhitelist : [];
    setWifiWhitelist(updated);
    if (!handleUpdateSettings) return true;
    const result = await handleUpdateSettings({ wifiWhitelist: updated });
    if (result === false) {
      setWifiWhitelist(previous);
      return false;
    }
    return true;
  };

  return (
    <div className={currentTab === 'wifi_sync' ? 'block space-y-6' : 'hidden'}>

                  {/* Header */}

                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">

                    <div>

                      <h2 className="text-xs sm:text-sm md:text-sm font-bold text-gray-900 tracking-tight leading-snug">📶 Campus WiFi Network Verification</h2>

                      <p className="text-xs text-gray-500 mt-1 font-medium">

                        Sync and verify your hostel's public IP. Once verified, students connected to your WiFi will be automatically verified without GPS.

                      </p>

                    </div>

                  </div>



                  {/* Detect & Test Current IP */}

                  <div className="bg-gradient-to-br from-green-50 to-emerald-50 border-2 border-green-200 rounded-2xl p-5">

                    <div className="flex items-start gap-4 mb-4">

                      <div className="w-7 h-7 sm:w-8 sm:h-8 bg-green-500 rounded-lg flex items-center justify-center text-white text-sm shrink-0">📡</div>

                      <div>

                        <h3 className="font-bold text-green-900 text-xs sm:text-sm">Step 1: Detect Your Hostel IP</h3>

                        <p className="text-xs text-green-700 font-medium mt-0.5">Make sure you are connected to your <strong>hostel's WiFi</strong>, then click the button below.</p>

                      </div>

                    </div>



                    {/* IP Detect + Test + Save buttons side-by-side */}

                    <div className="grid grid-cols-2 gap-2 sm:gap-3">

                      <button

                        onClick={async () => {

                          try {

                            const ipRes = await fetch("https://api.ipify.org?format=json");

                            const ipData = await ipRes.json();

                            const ip = ipData.ip;

                            if (ip) {

                              if (ip === "127.0.0.1" || ip === "::1") {

                                showToast("⚠️ Detected IP is localhost. Access this app from the live URL on campus WiFi.", "warning");

                                return;

                              }

                              const targetName = wardenHostelName || "Campus Hostel";

                              const confirmResult = await showConfirm(

                                `Your detected public IP is:\n\n${ip}\n\nThis is your live public IP address. Do you want to verify it is correct, then save it to the server for ${targetName}?`

                              );

                              if (confirmResult) {

                                const wl = Array.isArray(wifiWhitelist) ? wifiWhitelist : [];

                                const hostelEntry = wl.find((w: any) =>

                                  w && typeof w === 'object' && w.name && typeof w.name === 'string' && w.name.toLowerCase().includes((targetName || "").toLowerCase())

                                );

                                const updated = hostelEntry

                                  ? wl.map((w: any) =>

                                      w && typeof w === 'object' && w.name && typeof w.name === 'string' && w.name.toLowerCase().includes((targetName || "").toLowerCase())

                                        ? { ...w, ip, name: `${targetName} IP (${isWarden ? 'Warden' : 'Admin'} Synced)` }

                                        : w

                                    )

                                  : [...wl, { name: `${targetName} IP (${isWarden ? 'Warden' : 'Admin'} Synced)`, ip }];

                                const ok = await persistWhitelist(updated);

                                if (ok) {
                                  showToast(`✅ IP ${ip} saved successfully for ${targetName}!`, "success");
                                }

                              }

                            } else {

                              showToast("Could not detect IP.", "error");

                            }

                          } catch (e: any) {

                            showToast("Error detecting IP: " + e.message, "error");

                          }

                        }}

                        className="flex items-center justify-center gap-1 px-1.5 py-2 sm:px-4 sm:py-2.5 bg-green-600 text-white font-bold text-[8.5px] xs:text-[9.5px] sm:text-xs rounded-lg hover:bg-green-700 transition-all shadow-md leading-tight text-center tracking-tighter whitespace-nowrap"

                      >

                        ⚡ Detect & Save My Hostel IP

                      </button>



                      <button

                        onClick={async () => {

                          try {

                            let clientIp = "";

                            try {

                              const ipRes = await fetch("https://api.ipify.org?format=json");

                              const ipData = await ipRes.json();

                              clientIp = ipData?.ip || "";

                            } catch (e) {

                              const res = await fetch(`/api/check-network?tenant=${encodeURIComponent(getActiveTenantSlug())}`);

                              const data = await res.json();

                              clientIp = data?.ip || "";

                            }



                            if (!clientIp) {

                              showToast("Could not detect current network IP.", "error");

                              return;

                            }



                            const wl = Array.isArray(wifiWhitelist) ? wifiWhitelist : [];

                            const matchedEntry = wl.find((w: any) => {

                              if (!w) return false;

                              const targetIp = typeof w === 'string' ? w : (w?.ip || w?.name);

                              if (!targetIp) return false;

                              let cleanW = String(targetIp).trim();

                              if (cleanW.startsWith("::ffff:")) cleanW = cleanW.substring(7);

                              return cleanW === clientIp.trim() || clientIp === "127.0.0.1" || clientIp === "::1";

                            });



                            if (matchedEntry) {

                              const entryName = typeof matchedEntry === 'object' && matchedEntry.name ? matchedEntry.name : "Campus Network";

                              showToast(`✅ TEST PASSED! Your IP (${clientIp}) is whitelisted for: ${entryName}`, "success");

                            } else {

                              showToast(`❌ TEST FAILED: Your IP (${clientIp}) is NOT whitelisted yet. Click "Detect & Save" to add it.`, "error");

                            }

                          } catch (e: any) {

                            showToast("Test failed: " + e.message, "error");

                          }

                        }}

                        className="flex items-center justify-center gap-1 px-1.5 py-2 sm:px-4 sm:py-2.5 bg-blue-600 text-white font-bold text-[8.5px] xs:text-[9.5px] sm:text-xs rounded-lg hover:bg-blue-700 transition-all shadow-md leading-tight text-center tracking-tighter whitespace-nowrap"

                      >

                        🔍 Test Current Network

                      </button>

                    </div>

                  </div>



                  {/* All Hostels WiFi IP & BSSID Network Status */}

                  {!isWarden && (

                    <div className="space-y-4">

                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-3.5 sm:p-4 rounded-lg border border-slate-100 shadow-sm">

                        <div>

                          <h3 className="font-bold text-gray-900 text-xs sm:text-sm">All Hostel IP Whitelist Status</h3>

                          <p className="text-[10px] text-gray-500 font-medium mt-0.5">Campus-wide connectivity verification</p>

                        </div>

                        <button

                          onClick={async () => {

                            try {

                              let ip = "";

                              try {

                                const ipRes = await fetch("https://api.ipify.org?format=json");

                                const ipData = await ipRes.json();

                                ip = ipData?.ip || "";

                              } catch (e) {

                                const res = await fetch(`/api/check-network?tenant=${encodeURIComponent(getActiveTenantSlug())}`);

                                const data = await res.json();

                                ip = data?.ip || "";

                              }



                              if (ip) {

                                const label = await showPrompt("Enter label for this IP:", `Admin Synced IP`);

                                if (label) {

                                  const updated = [...wifiWhitelist, { name: label, ip }];

                                  const ok = await persistWhitelist(updated);

                                  if (ok) {
                                    showToast(`✅ IP ${ip} added: ${label}`, "success");
                                  }

                                }

                              } else {

                                showToast("Could not detect current IP.", "error");

                              }

                            } catch (e: any) {

                              showToast("Error: " + e.message, "error");

                            }

                          }}

                          className="w-full sm:w-auto px-3.5 py-2 bg-green-600 hover:bg-green-700 text-white font-bold text-[10px] sm:text-xs rounded-lg transition-all shadow-sm flex items-center justify-center gap-1.5"

                        >

                          ⚡ Sync My Current IP

                        </button>

                      </div>



                      {/* Hostel IP Cards */}

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">

                        {hostels.length > 0 ? hostels.map((hostel: any) => {

                          const wl = Array.isArray(wifiWhitelist) ? wifiWhitelist : [];



                          const matchHostelEntry = (w: any, hostelName: string, requireBssids = false) => {

                            if (!w || typeof w !== 'object') return false;

                            if (requireBssids && (!Array.isArray(w.bssids) || w.bssids.length === 0)) return false;

                            if (!requireBssids && !w.ip) return false;



                            const hName = (hostelName || "").toLowerCase().trim();

                            const wHostelName = (w.hostelName || "").toLowerCase().trim();

                            const wName = (w.name || "").toLowerCase().trim();



                            const getCoreKey = (str: string) => {

                              if (str.includes("gangotri")) return "gangotri";

                              if (str.includes("gaytri") || str.includes("gayatri")) return "gaytri";

                              if (str.includes("boys") || str.includes(" bh")) return "boys";

                              if (str.includes("ghb") || str.includes("guest")) return "ghb";

                              return str.replace(/hostel|ip|bssid|\(.*?\)/gi, "").trim();

                            };



                            const coreH = getCoreKey(hName);

                            const coreWH = getCoreKey(wHostelName);

                            const coreWN = getCoreKey(wName);



                            if (wHostelName && (wHostelName === hName || coreWH === coreH || wHostelName.includes(hName) || hName.includes(wHostelName))) {

                              return true;

                            }

                            if (wName && (wName === hName || coreWN === coreH || wName.includes(hName) || hName.includes(wName))) {

                              return true;

                            }

                            return false;

                          };



                          const hostelIpEntry = wl.find((w: any) => matchHostelEntry(w, hostel.name, false));

                          const hostelBssidEntry = wl.find((w: any) => matchHostelEntry(w, hostel.name, true));

                          const hasIp = !!hostelIpEntry;

                          const hasBssid = !!hostelBssidEntry;

                          

                          let badgeText = "⚠️ Not Set";

                          let badgeStyle = "bg-orange-100 text-orange-800 border-orange-200";

                          let cardStyle = "border-orange-200 bg-orange-50/60";



                          if (hasIp && hasBssid) {

                            badgeText = "✅ IP & BSSID Set";

                            badgeStyle = "bg-green-100 text-green-800 border-green-200";

                            cardStyle = "border-green-200 bg-green-50/60";

                          } else if (hasIp) {

                            badgeText = "✅ IP Set";

                            badgeStyle = "bg-green-100 text-green-800 border-green-200";

                            cardStyle = "border-green-200 bg-green-50/60";

                          } else if (hasBssid) {

                            badgeText = "📡 BSSID Only";

                            badgeStyle = "bg-amber-100 text-amber-800 border-amber-200";

                            cardStyle = "border-amber-200 bg-amber-50/60";

                          }



                          return (

                            <div key={hostel._id} className={`p-3.5 sm:p-4 rounded-2xl border-2 transition-all ${cardStyle}`}>

                              <div className="flex flex-wrap items-center justify-between gap-2 mb-3">

                                <div className="flex items-center gap-2">

                                  <span className="text-lg">🏢</span>

                                  <div>

                                    <p className="font-bold text-gray-900 text-xs sm:text-sm">{hostel.name}</p>

                                    <p className="text-[10px] font-medium text-gray-500">

                                      {hostel.attendanceMode === 'gps-only' ? '📍 GPS Only' : hostel.attendanceMode === 'biometric' ? '👆 Biometric' : '📸 Camera'}

                                    </p>

                                  </div>

                                </div>

                                <span className={`px-2 py-0.5 rounded-lg text-[9px] font-bold border ${badgeStyle}`}>

                                  {badgeText}

                                </span>

                              </div>



                              {/* Unified IP & BSSID Configuration Card (Side-by-Side 2 Columns on Mobile & Desktop) */}

                              <div className="bg-white rounded-xl p-2.5 sm:p-3 border border-slate-200 shadow-sm space-y-3">

                                <div className="grid grid-cols-2 gap-2 sm:gap-3 items-stretch">

                                  {/* 1. Whitelisted IP Section (Left Column) */}

                                  <div className="flex flex-col justify-between h-full space-y-1.5">

                                    <div>

                                      <p className="text-[9px] sm:text-[9.5px] font-bold text-green-700 mb-0.5">🌐 Whitelisted IP</p>

                                      {hostelIpEntry ? (

                                        <>

                                          <p className="text-[10.5px] sm:text-[12px] font-mono font-bold text-gray-800 break-all">IP: {hostelIpEntry.ip}</p>

                                          <p className="text-[8.5px] sm:text-[9px] text-gray-500 mt-0.5">

                                            {typeof hostelIpEntry.name === 'string'

                                              ? hostelIpEntry.name.replace(new RegExp(hostel.name, 'gi'), '').replace(/\s+/g, ' ').trim()

                                              : hostelIpEntry.name}

                                          </p>

                                        </>

                                      ) : (

                                        <p className="text-[9.5px] sm:text-[10px] text-slate-400 font-medium">No Whitelisted IP Set</p>

                                      )}

                                    </div>



                                    <div className="grid grid-cols-2 gap-1.5 sm:gap-2 mt-auto pt-2 w-full">

                                      {hostelIpEntry ? (

                                        <>

                                          <button

                                            onClick={async () => {

                                              const ipVal = await showPrompt(`Edit whitelisted IP for ${hostel.name}:`, hostelIpEntry.ip);

                                              if (ipVal !== null && ipVal.trim()) {

                                                const wl = Array.isArray(wifiWhitelist) ? wifiWhitelist : [];

                                                const existingIdx = wl.findIndex((w: any) => matchHostelEntry(w, hostel.name, false));

                                                let updated;

                                                if (existingIdx >= 0) {

                                                  updated = wl.map((w: any, idx: number) =>

                                                    idx === existingIdx ? { ...w, ip: ipVal.trim(), hostelName: hostel.name, name: `${hostel.name} IP (Manual)` } : w

                                                  );

                                                } else {

                                                  updated = [...wl, { name: `${hostel.name} IP (Manual)`, hostelName: hostel.name, ip: ipVal.trim(), bssids: [] }];

                                                }

                                                const ok = await persistWhitelist(updated);

                                                if (ok) {
                                                  await fetchSystemSettings();

                                                  showToast(`IP updated for ${hostel.name}`, "success");
                                                }

                                              }

                                            }}

                                            className="w-full flex items-center justify-center gap-1 px-2 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-[9.5px] sm:text-[11px] font-bold transition-all border border-slate-200"

                                          >

                                            ✏️ Edit

                                          </button>

                                          <button

                                            onClick={async () => {

                                              if (await showConfirm(`Are you sure you want to remove the whitelisted IP for ${hostel.name}?`)) {

                                                const wl = Array.isArray(wifiWhitelist) ? wifiWhitelist : [];

                                                const updated = wl.map((w: any) => {

                                                  if (matchHostelEntry(w, hostel.name, false)) {

                                                    return { ...w, ip: undefined };

                                                  }

                                                  return w;

                                                }).filter((w: any) => w.ip || (Array.isArray(w.bssids) && w.bssids.length > 0));

                                                

                                                const ok = await persistWhitelist(updated);

                                                if (ok) {
                                                  await fetchSystemSettings();

                                                  showToast(`IP removed for ${hostel.name}`, "success");
                                                }

                                              }

                                            }}

                                            className="w-full flex items-center justify-center gap-1 px-2 py-1.5 bg-red-50 hover:bg-red-100 text-red-600 rounded-lg text-[9.5px] sm:text-[11px] font-bold transition-all border border-red-100"

                                          >

                                            🗑️ Delete

                                          </button>

                                        </>

                                      ) : (

                                        <button

                                          onClick={async () => {

                                            const ipVal = await showPrompt(`Enter whitelisted IP address for ${hostel.name} (e.g. 152.58.56.104):`, "");

                                            if (ipVal && ipVal.trim()) {

                                              const wl = Array.isArray(wifiWhitelist) ? wifiWhitelist : [];

                                              const existingIdx = wl.findIndex((w: any) => matchHostelEntry(w, hostel.name, false));

                                              let updated;

                                              if (existingIdx >= 0) {

                                                updated = wl.map((w: any, idx: number) =>

                                                  idx === existingIdx ? { ...w, ip: ipVal.trim(), hostelName: hostel.name, name: `${hostel.name} IP (Manual)` } : w

                                                );

                                              } else {

                                                updated = [...wl, { name: `${hostel.name} IP (Manual)`, hostelName: hostel.name, ip: ipVal.trim(), bssids: [] }];

                                              }

                                              const ok = await persistWhitelist(updated);

                                              if (ok) {
                                                await fetchSystemSettings();

                                                showToast(`IP configured for ${hostel.name}`, "success");
                                              }

                                            }

                                          }}

                                          className="col-span-2 w-full flex items-center justify-center gap-1 px-2 py-1.5 bg-green-50 text-green-700 border border-green-200 hover:bg-green-100 rounded-lg text-[9.5px] sm:text-[11px] font-bold transition-all"

                                        >

                                          ➕ Configure IP

                                        </button>

                                      )}

                                    </div>

                                  </div>



                                  {/* 2. BSSID Config Section (Right Column - Mobile & Desktop) */}

                                  <div className="flex flex-col justify-between h-full space-y-1.5 border-l border-slate-100 pl-2 sm:pl-3">

                                    <div>

                                      <p className="text-[9.5px] font-bold text-amber-700 mb-0.5">📡 BSSID Config</p>

                                      {hostelBssidEntry ? (

                                        <p className="text-[10px] font-medium text-gray-700">{hostelBssidEntry.bssids?.length || 0} routers configured</p>

                                      ) : (

                                        <p className="text-[10px] text-slate-400 font-medium">No BSSIDs Configured</p>

                                      )}

                                    </div>



                                    <div className="grid grid-cols-2 gap-1.5 sm:gap-2 mt-auto pt-2 w-full">

                                      {hostelBssidEntry ? (

                                        <>

                                          <button

                                            onClick={async () => {

                                              const current = hostelBssidEntry.bssids?.join(", ") || "";

                                              const bssidVal = await showPrompt(`Edit BSSIDs for ${hostel.name} (comma-separated):`, current);

                                              if (bssidVal !== null) {

                                                const bssids = bssidVal.split(",").map((s) => s.trim().toLowerCase()).filter((s) => s !== "");

                                                const wl = Array.isArray(wifiWhitelist) ? wifiWhitelist : [];

                                                const updated = wl.map((w: any) =>

                                                  w === hostelBssidEntry ? { ...w, bssids } : w

                                                );

                                                const ok = await persistWhitelist(updated);

                                                if (ok) {
                                                  showToast(`BSSIDs updated for ${hostel.name}`, "success");
                                                }

                                              }

                                            }}

                                            className="w-full flex items-center justify-center gap-1 px-2 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-[9.5px] sm:text-[11px] font-bold transition-all border border-slate-200"

                                          >

                                            ✏️ Edit

                                          </button>

                                          <button

                                            onClick={async () => {

                                              if (await showConfirm(`Are you sure you want to remove the BSSIDs for ${hostel.name}?`)) {

                                                const wl = Array.isArray(wifiWhitelist) ? wifiWhitelist : [];

                                                const updated = wl.map((w: any) => {

                                                  if (w === hostelBssidEntry) {

                                                    return { ...w, bssids: [] };

                                                  }

                                                  return w;

                                                }).filter((w: any) => w.ip || (Array.isArray(w.bssids) && w.bssids.length > 0));

                                                

                                                const ok = await persistWhitelist(updated);

                                                if (ok) {
                                                  showToast(`BSSIDs removed for ${hostel.name}`, "success");
                                                }

                                              }

                                            }}

                                            className="w-full flex items-center justify-center gap-1 px-2 py-1.5 bg-red-50 hover:bg-red-100 text-red-600 rounded-lg text-[9.5px] sm:text-[11px] font-bold transition-all border border-red-100"

                                          >

                                            🗑️ Delete

                                          </button>

                                        </>

                                      ) : (

                                        <button

                                          onClick={async () => {

                                            const bssidVal = await showPrompt(`Enter BSSID (MAC addresses) for ${hostel.name} (comma-separated):`, "");

                                            if (bssidVal) {

                                              const bssids = bssidVal.split(",").map((s) => s.trim().toLowerCase()).filter((s) => s !== "");

                                              const wl = Array.isArray(wifiWhitelist) ? wifiWhitelist : [];

                                              const existingIdx = wl.findIndex((w: any) =>

                                                w && typeof w === 'object' && (

                                                  (w.hostelName && w.hostelName.toLowerCase() === hostel.name.toLowerCase()) ||

                                                  (w.name && w.name.toLowerCase().includes(hostel.name.toLowerCase()))

                                                )

                                              );

                                              let updated;

                                              if (existingIdx >= 0) {

                                                updated = [...wl];

                                                updated[existingIdx] = { ...updated[existingIdx], bssids, hostelName: hostel.name };

                                              } else {

                                                updated = [...wl, { name: `${hostel.name} IP`, hostelName: hostel.name, bssids, ip: undefined }];

                                              }

                                              const ok = await persistWhitelist(updated);

                                              if (ok) {
                                                showToast(`BSSIDs configured for ${hostel.name}`, "success");
                                              }

                                            }

                                          }}

                                          className="col-span-2 w-full flex items-center justify-center gap-1 px-2 py-1.5 bg-amber-50 text-amber-700 border border-amber-200 hover:bg-amber-100 rounded-lg text-[9.5px] sm:text-[11px] font-bold transition-all"

                                        >

                                          ➕ Configure BSSIDs

                                        </button>

                                      )}

                                    </div>

                                  </div>

                                </div>



                                {/* Synced Student Badge (if present) */}

                                {hostelIpEntry?.syncedByStudent && typeof hostelIpEntry.name === 'string' && !hostelIpEntry.name.toLowerCase().includes("warden") && (

                                  <div className="flex bg-blue-50/70 border border-blue-200 rounded-lg px-2 py-1 items-center gap-1.5 w-max border-t border-slate-100 pt-2 mt-1">

                                    <span className="text-[8px] font-bold text-blue-800 truncate" title={hostelIpEntry.syncedByStudent}>

                                      👤 {hostelIpEntry.syncedByStudent}

                                    </span>

                                    {hostelIpEntry.syncedAt && (

                                      <span className="text-[7px] font-medium text-blue-400 shrink-0">({hostelIpEntry.syncedAt})</span>

                                    )}

                                  </div>

                                )}

                              </div>



                            </div>

                          );

                        }) : (

                          <p className="text-sm text-gray-400 text-center py-8 col-span-2">No hostels configured yet.</p>

                        )}

                      </div>

                    </div>

                  )}

              </div>
  );
}
