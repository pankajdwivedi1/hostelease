"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { getActiveTenantSlug } from "@/lib/adminConstants";

interface SuperAdminCampusLocationsPanelProps {
  hostelLocations: any[];
  isLocationChecking: boolean;
  lockProgress: number;
  lastCheckAccuracy: number | null;
  getAccurateLocation: (mode?: "test" | "form") => Promise<any> | void;
  handleEditLocation: (index: number) => void;
  handleDeleteLocation: (index: number) => void;
  expandedLocations: Record<number, boolean>;
  setExpandedLocations: React.Dispatch<React.SetStateAction<Record<number, boolean>>>;
  gpsAccuracy?: number | null;
  locationVerificationResults?: any[];
  expandedVerificationResults?: Record<number, boolean>;
  setExpandedVerificationResults?: React.Dispatch<React.SetStateAction<Record<number, boolean>>>;
  wifiWhitelist?: any[];
  showToast?: (msg: string, type?: "success" | "error" | "info" | "warning") => void;
}

function normalizeIpAddress(raw: string): string {
  const s = String(raw || "").trim();
  return s.startsWith("::ffff:") ? s.substring(7) : s;
}

function findMatchingWifiEntry(ip: string, whitelist: any[]): { name?: string; ip?: string } | null {
  const cleanIp = normalizeIpAddress(ip);
  if (!cleanIp || cleanIp === "127.0.0.1" || cleanIp === "::1" || cleanIp === "localhost") {
    return null;
  }
  for (const w of Array.isArray(whitelist) ? whitelist : []) {
    if (!w) continue;
    const target = typeof w === "string" ? w : (w?.ip || w?.name);
    if (!target) continue;
    if (normalizeIpAddress(String(target)) === cleanIp) {
      return typeof w === "object"
        ? { name: w.name || "Campus WiFi", ip: cleanIp }
        : { name: "Campus WiFi", ip: cleanIp };
    }
  }
  return null;
}

function resolveTenantSlug(): string {
  return getActiveTenantSlug();
}

function resolveTenantQuery(includeQuestionMark = true): string {
  if (typeof window === "undefined") return "";
  const tenant = getActiveTenantSlug();
  if (!tenant) return "";
  return includeQuestionMark
    ? `?tenant=${encodeURIComponent(tenant)}`
    : `&tenant=${encodeURIComponent(tenant)}`;
}

export default function SuperAdminCampusLocationsPanel({
  hostelLocations = [],
  isLocationChecking = false,
  lockProgress = 0,
  lastCheckAccuracy = null,
  getAccurateLocation = () => {},
  handleEditLocation = () => {},
  handleDeleteLocation = () => {},
  expandedLocations = {},
  setExpandedLocations = () => {},
  gpsAccuracy = null,
  locationVerificationResults = [],
  expandedVerificationResults = {},
  setExpandedVerificationResults = () => {},
  wifiWhitelist = [],
  showToast,
}: SuperAdminCampusLocationsPanelProps) {
  const [isOnCampusWifi, setIsOnCampusWifi] = useState<boolean | null>(null);
  const [isWifiChecking, setIsWifiChecking] = useState(false);
  const [matchedWifiName, setMatchedWifiName] = useState<string>("");
  const [detectedPublicIp, setDetectedPublicIp] = useState<string>("");
  const hadNonEmptyWhitelistRef = useRef(false);
  const resolvedIpRef = useRef<string>("");
  const hasCompletedLiveCheckRef = useRef(false);
  const inFlightCheckRef = useRef(false);
  const lastCheckAtRef = useRef(0);
  const wifiWhitelistRef = useRef(wifiWhitelist);
  wifiWhitelistRef.current = wifiWhitelist;

  const whitelistKey = JSON.stringify(Array.isArray(wifiWhitelist) ? wifiWhitelist : []);

  const persistWifiCache = (connected: boolean, matchedName: string, ip: string) => {
    if (typeof window === "undefined") return;
    try {
      const slug = resolveTenantSlug();
      sessionStorage.setItem(
        `cached_admin_wifi_status_${slug}`,
        JSON.stringify({ connected, matchedName, ip, ts: Date.now() })
      );
    } catch {}
  };

  // ⚡ Instant 0ms initial hydration from last verified network check while live check runs
  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      const slug = resolveTenantSlug();
      const raw = sessionStorage.getItem(`cached_admin_wifi_status_${slug}`);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && Date.now() - Number(parsed.ts || 0) < 5 * 60 * 1000 && typeof parsed.connected === "boolean") {
          setIsOnCampusWifi(parsed.connected);
          setMatchedWifiName(parsed.matchedName || "");
          if (parsed.ip) {
            setDetectedPublicIp(parsed.ip);
            resolvedIpRef.current = parsed.ip;
          }
        }
      }
    } catch {}
  }, []);

  const checkCampusWifiStatus = useCallback(async (isManualRefresh = false) => {
    if (typeof window === "undefined") return;

    if (typeof navigator !== "undefined" && !navigator.onLine) {
      setIsOnCampusWifi(false);
      setMatchedWifiName("");
      persistWifiCache(false, "", resolvedIpRef.current || "");
      if (isManualRefresh && showToast) {
        showToast("📶 No internet connection detected. Campus WiFi: OFFLINE", "warning");
      }
      return;
    }

    if (inFlightCheckRef.current && !isManualRefresh) return;
    inFlightCheckRef.current = true;
    lastCheckAtRef.current = Date.now();
    setIsWifiChecking(true);

    try {
      const currentList = Array.isArray(wifiWhitelistRef.current) ? wifiWhitelistRef.current : [];
      if (currentList.length > 0) {
        hadNonEmptyWhitelistRef.current = true;
      }

      // Same verification pipeline as Student Dashboard:
      // 1) Direct /api/check-network -> 2) api.ipify.org IPv4 check whenever server check is not whitelisted
      //    (crucial on Railway/Cloudflare where incoming proxy IP may be IPv6 while saved whitelist is IPv4)
      let serverData: any = null;
      let serverIp = "";
      let resolvedIp = "";

      try {
        const res = await fetch(`/api/check-network${resolveTenantQuery(true)}`, {
          cache: "no-store",
          signal: AbortSignal.timeout(12000),
        });
        if (res.ok) {
          serverData = await res.json();
          if (serverData?.ip && !["127.0.0.1", "::1", "localhost"].includes(String(serverData.ip))) {
            serverIp = normalizeIpAddress(serverData.ip);
            resolvedIp = serverIp;
          }
        }
      } catch {}

      const locallyMatchedServerIp = serverIp ? findMatchingWifiEntry(serverIp, currentList) : null;

      if (!serverData?.isWhitelisted && !locallyMatchedServerIp) {
        try {
          const ipRes = await fetch("https://api.ipify.org?format=json", {
            cache: "no-store",
            signal: AbortSignal.timeout(4000),
          });
          if (ipRes.ok) {
            const ipData = await ipRes.json();
            const clientIp = normalizeIpAddress(ipData?.ip || "");
            if (clientIp) {
              resolvedIp = clientIp;
              if (clientIp !== serverIp || !serverData) {
                const verifyRes = await fetch(
                  `/api/check-network?ip=${encodeURIComponent(clientIp)}${resolveTenantQuery(false)}`,
                  {
                    cache: "no-store",
                    signal: AbortSignal.timeout(4000),
                  }
                );
                if (verifyRes.ok) {
                  serverData = await verifyRes.json();
                }
              }
            }
          }
        } catch {}
      }

      if (resolvedIp) {
        resolvedIpRef.current = resolvedIp;
      }
      setDetectedPublicIp(resolvedIp);
      hasCompletedLiveCheckRef.current = true;

      // Re-read latest whitelist ref in case fetchSystemSettings completed while /api/check-network was in flight
      const latestList = Array.isArray(wifiWhitelistRef.current) ? wifiWhitelistRef.current : [];
      if (latestList.length > 0) {
        hadNonEmptyWhitelistRef.current = true;
      }

      let connected = false;
      let matchedName = "";

      if (latestList.length > 0) {
        const localMatch = findMatchingWifiEntry(resolvedIp, latestList);
        if (localMatch) {
          connected = true;
          matchedName = localMatch.name || "Campus WiFi";
        } else if (serverData?.success && serverData?.isWhitelisted && !resolvedIp) {
          connected = true;
          matchedName = serverData.hostelName || "Campus WiFi";
        }
      } else if (!hadNonEmptyWhitelistRef.current && serverData?.success && serverData?.isWhitelisted) {
        connected = true;
        matchedName = serverData.hostelName || "Campus WiFi";
      }

      setIsOnCampusWifi(connected);
      setMatchedWifiName(matchedName);
      persistWifiCache(connected, matchedName, resolvedIp);

      if (isManualRefresh && showToast) {
        if (connected) {
          showToast(
            `📶 Campus WiFi Connected (${matchedName || "Hostel WiFi"}${resolvedIp ? ` • IP: ${resolvedIp}` : ""})`,
            "success"
          );
        } else {
          showToast(
            `📶 Campus WiFi Not Connected${resolvedIp ? ` (Current IP: ${resolvedIp})` : ""}`,
            "info"
          );
        }
      }
    } catch {
      setIsOnCampusWifi(false);
      setMatchedWifiName("");
    } finally {
      inFlightCheckRef.current = false;
      setIsWifiChecking(false);
    }
  }, [showToast]);

  useEffect(() => {
    const currentList = Array.isArray(wifiWhitelistRef.current) ? wifiWhitelistRef.current : [];
    if (currentList.length > 0) {
      hadNonEmptyWhitelistRef.current = true;
    }

    // If a live IP was already resolved in this session, re-evaluate whitelist in 0ms without another network request
    if (hasCompletedLiveCheckRef.current && resolvedIpRef.current && (currentList.length > 0 || hadNonEmptyWhitelistRef.current)) {
      const localMatch = currentList.length > 0 ? findMatchingWifiEntry(resolvedIpRef.current, currentList) : null;
      const connected = Boolean(localMatch);
      const matchedName = localMatch?.name || (connected ? "Campus WiFi" : "");
      setIsOnCampusWifi(connected);
      setMatchedWifiName(matchedName);
      persistWifiCache(connected, matchedName, resolvedIpRef.current);
      return;
    }

    checkCampusWifiStatus(false);
  }, [whitelistKey, checkCampusWifiStatus]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const handleOnline = () => checkCampusWifiStatus(false);
    const handleOffline = () => {
      setIsOnCampusWifi(false);
      setMatchedWifiName("");
    };
    const handleVisibilityOrFocus = () => {
      if (document.visibilityState === "visible" && Date.now() - lastCheckAtRef.current > 60000) {
        checkCampusWifiStatus(false);
      }
    };
    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);
    window.addEventListener("focus", handleVisibilityOrFocus);
    document.addEventListener("visibilitychange", handleVisibilityOrFocus);
    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
      window.removeEventListener("focus", handleVisibilityOrFocus);
      document.removeEventListener("visibilitychange", handleVisibilityOrFocus);
    };
  }, [checkCampusWifiStatus]);

  return (
                <div className="mb-6 space-y-4">

                  <div className="bg-white px-2.5 py-2.5 sm:px-4 sm:py-4 md:p-6 rounded-2xl border border-dashed border-gray-300 font-sans shadow-sm">

                    {/* Unified Header Row (Mobile & Desktop): Locations Count + Campus WiFi Status on Left + "🔍 Test Current Location" on Right */}

                    <div className="flex items-start justify-between gap-2 pb-2 sm:pb-3.5 mb-2 sm:mb-4 border-b border-dashed border-gray-200">

                      <div className="flex flex-col items-start gap-1.5 sm:gap-2 min-w-0">

                        <p className="font-bold text-gray-600 sm:text-gray-700 tracking-tight sm:tracking-normal text-[8.5px] sm:text-xs md:text-sm leading-tight whitespace-nowrap pt-0.5">
                          You have added {hostelLocations.length} location{hostelLocations.length !== 1 ? "s" : ""}

                        </p>

                        {/* 📶 Inline Campus WiFi Status (matches Student Dashboard detection & badge colors) */}
                        <button
                          type="button"
                          onClick={() => checkCampusWifiStatus(true)}
                          disabled={isWifiChecking}
                          title={
                            isOnCampusWifi
                              ? `Campus WiFi: ONLINE - Connected${matchedWifiName ? ` (${matchedWifiName})` : ""}${detectedPublicIp ? ` • IP: ${detectedPublicIp}` : ""} (Click to refresh)`
                              : `Campus WiFi: OFFLINE - Not connected${detectedPublicIp ? ` • Current IP: ${detectedPublicIp}` : ""} (Click to re-check)`
                          }
                          className="inline-flex flex-wrap items-center gap-1 sm:gap-1.5 text-left text-[8.5px] sm:text-xs leading-tight cursor-pointer hover:opacity-85 active:scale-[0.99] transition-opacity disabled:opacity-80"
                        >
                          <span className="font-bold text-gray-600 sm:text-gray-700 whitespace-nowrap">
                            Campus WiFi:
                          </span>
                          {isOnCampusWifi === null ? (
                            <span className="text-[7px] sm:text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded-md bg-slate-100 text-slate-600 border border-slate-200 whitespace-nowrap">
                              CHECKING...
                            </span>
                          ) : (
                            <>
                              <span
                                className={`text-[7px] sm:text-[9px] font-black uppercase tracking-wider sm:tracking-widest px-1 sm:px-1.5 py-0.5 rounded-md whitespace-nowrap ${
                                  isOnCampusWifi
                                    ? "bg-emerald-200/80 text-emerald-950 border border-emerald-300"
                                    : "bg-red-100 text-red-700 border border-red-200"
                                }`}
                              >
                                {isOnCampusWifi ? "ONLINE" : "OFFLINE"}
                              </span>
                              <span
                                className={`font-semibold whitespace-nowrap inline-flex items-center gap-1 ${
                                  isOnCampusWifi ? "text-emerald-700" : "text-red-600"
                                }`}
                              >
                                - {isOnCampusWifi ? "Connected" : "Not connected"}
                                {isWifiChecking && (
                                  <span
                                    className="inline-block w-2 h-2 border border-current border-t-transparent rounded-full animate-spin opacity-60"
                                    aria-label="Refreshing WiFi status"
                                  />
                                )}
                              </span>
                            </>
                          )}
                        </button>

                      </div>

                      <button
                        onClick={() => getAccurateLocation('test')}
                        disabled={isLocationChecking}
                        className="h-7 sm:h-8 px-2.5 sm:px-3 bg-indigo-50 text-indigo-700 rounded-lg font-bold border border-indigo-200 hover:bg-indigo-100 transition-all shadow-xs active:scale-95 disabled:opacity-80 text-[8.5px] sm:text-xs flex items-center justify-center gap-1 sm:gap-1.5 shrink-0 whitespace-nowrap cursor-pointer"
                        title="Test Current Location"
                      >

                        {isLocationChecking ? (
                          <div className="flex items-center gap-1 sm:gap-1.5">

                            <div className="w-2.5 h-2.5 sm:w-3.5 sm:h-3.5 border-2 border-indigo-600/20 border-t-indigo-600 rounded-full animate-spin" />

                            <span className="text-[7.5px] sm:text-[11px] uppercase tracking-wider font-bold">Locking... {gpsAccuracy ? `${gpsAccuracy}m` : ''}</span>

                          </div>
                        ) : (
                          "🔍 Test Current Location"
                        )}

                      </button>

                    </div>

                    {/* Location Checking Progress */}

                    {isLocationChecking && (
                      <div className="px-1 flex flex-col gap-1 mb-2.5 sm:mb-4 animate-in fade-in slide-in-from-top-1 duration-300">

                        <div className="w-full h-1 bg-gray-100 rounded-full overflow-hidden">

                          <div
                            className="h-full bg-indigo-500 transition-all duration-500"
                            style={{ width: `${lockProgress}%` }}
                          />

                        </div>

                        <p className="text-[8px] sm:text-[10px] text-gray-400 font-bold uppercase tracking-widest text-center">

                          {gpsAccuracy && gpsAccuracy > 100 ? "📍 Move for better signal" : "Synchronizing..."}

                        </p>

                      </div>
                    )}

                    <div className="space-y-0.5 lg:space-y-0 lg:grid lg:grid-cols-2 xl:grid-cols-3 lg:gap-2 mb-2 text-gray-600">

                      {hostelLocations.length > 0 ? (
                        hostelLocations.map((loc, index) => {
                          const isExpanded = !!expandedLocations[index];

                          return (
                            <div key={index} className="flex flex-col group relative py-0.5 px-1 lg:px-2.5 lg:py-1.5 lg:bg-gray-50/70 lg:border lg:border-gray-100 rounded-lg hover:bg-gray-50 transition-colors">

                              <div className="flex items-center justify-between gap-1 flex-nowrap w-full text-[9px] sm:text-xs md:text-[13px] leading-normal font-sans">

                                <span className="truncate flex-1">

                                  <span className="font-bold text-gray-900 mr-1">{index + 1}.</span>

                                  <span className="font-medium text-gray-600">Location name: </span>

                                  <span
                                    onClick={() => setExpandedLocations(prev => ({ ...prev, [index]: !prev[index] }))}
                                    className="cursor-pointer text-blue-600 hover:text-blue-800 font-bold uppercase transition-colors underline-offset-1 hover:underline"
                                  >

                                    {loc.name?.trim()}

                                  </span>

                                  <span className="font-medium text-gray-600">, Radius: </span>

                                  <span className="font-bold text-gray-800">{loc.radius}</span>

                                </span>

                                <div className="flex items-center gap-1 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity flex-shrink-0">

                                  <button
                                    onClick={() => handleEditLocation(index)}
                                    className="p-1 text-blue-600 hover:bg-blue-100 rounded transition-colors"
                                    title="Edit location"
                                  >

                                    <svg className="w-3.5 h-3.5 sm:w-4 sm:h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" /></svg>

                                  </button>

                                  <button
                                    onClick={() => handleDeleteLocation(index)}
                                    className="p-1 text-red-600 hover:bg-red-100 rounded transition-colors"
                                    title="Delete location"
                                  >

                                    <svg className="w-3.5 h-3.5 sm:w-4 sm:h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>

                                  </button>

                                </div>

                              </div>

                              {isExpanded && (
                                <div className="pl-4 text-gray-400 text-[8.5px] sm:text-[10px] md:text-xs font-medium">

                                  Lat: {loc.lat}, Lng: {loc.lng}

                                </div>
                              )}

                            </div>
                          );
                        })
                      ) : (
                        <div className="text-center py-2 text-gray-400 italic text-[9.5px] sm:text-xs">

                          No locations configured. Click "New Location" to add one.

                        </div>
                      )}

                    </div>

                    {locationVerificationResults.length > 0 ? (
                      <>

                        <div className="text-center mb-2.5 sm:mb-4 pt-3 sm:pt-4 border-t border-dashed border-gray-200">

                          <p className="font-bold text-gray-900 tracking-wider uppercase text-[9.5px] sm:text-xs">CURRENTLY YOU ARE ON</p>

                        </div>

                        <div className="space-y-0.5 md:space-y-1.5 lg:space-y-0 lg:grid lg:grid-cols-2 lg:gap-2">
                          {locationVerificationResults.map((result, index) => {
                            const isResultExpanded = !!expandedVerificationResults[index];

                            return (
                              <div key={index} className="flex flex-col md:flex-row md:items-center md:gap-2 group relative p-1 md:py-1 md:px-2 rounded bg-gray-50/50">

                                <div
                                  onClick={() => setExpandedVerificationResults(prev => ({ ...prev, [index]: !prev[index] }))}
                                  className="flex items-center gap-1.5 sm:gap-2 shrink-0 cursor-pointer md:cursor-default select-none"
                                >

                                  <span className="font-bold text-gray-500 text-[10px] sm:text-xs md:text-[13px]">{index + 1}.</span>

                                  {result.isVerified ? (
                                    <span className="text-green-600 font-bold flex items-center gap-1 text-[10px] sm:text-xs md:text-[13px] whitespace-nowrap">

                                      <svg className="w-3 h-3 sm:w-4 sm:h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" /></svg>

                                      Verification Success:

                                    </span>
                                  ) : (
                                    <span className="text-red-500 font-bold flex items-center gap-1 text-[10px] sm:text-xs md:text-[13px] whitespace-nowrap">

                                      <svg className="w-3 h-3 sm:w-4 sm:h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M6 18L18 6M6 6l12 12" /></svg>

                                      Verification Failed:

                                    </span>
                                  )}

                                  {lastCheckAccuracy && (
                                    <span
                                      className={`sm:hidden text-[9px] hover:underline underline-offset-1 font-medium transition-all ${lastCheckAccuracy > 50 ? "text-orange-600 font-bold" : "text-gray-500"}`}
                                      title="Click to view full information"
                                    >

                                      (GPS Accuracy: {lastCheckAccuracy}m) <span className="text-[7.5px] text-gray-400 font-normal">{isResultExpanded ? "▲" : "▼"}</span>

                                    </span>
                                  )}

                                </div>

                                <div className={`${isResultExpanded ? "block" : "hidden sm:block"} w-full md:w-auto pt-0.5 md:pt-0`}>

                                  <p className="text-gray-700 leading-tight sm:leading-relaxed text-[10px] sm:text-xs md:text-[13px] flex items-center flex-wrap md:flex-nowrap gap-1 md:whitespace-nowrap">

                                    <span>You are <strong className="text-gray-900">{Math.round(result.distance)} meters</strong> away from <strong className="text-gray-900">{result.name}</strong></span>

                                    {lastCheckAccuracy && (
                                      <span className={`text-[8.5px] sm:text-[10px] md:text-[11px] whitespace-nowrap ${lastCheckAccuracy > 50 ? "text-orange-600 font-bold" : "text-gray-400"}`}>

                                        (GPS Accuracy: {lastCheckAccuracy}m)

                                      </span>
                                    )}

                                    {Math.round(result.distance) > result.radius && (
                                      <span className="text-[8px] sm:text-[9.5px] md:text-[10.5px] px-1 sm:px-1.5 py-0.5 bg-indigo-50 text-indigo-600 rounded border border-indigo-100 font-bold whitespace-nowrap">

                                        Offset Applied: -{result.appliedOffset ?? Math.min(lastCheckAccuracy ?? 50, 50)}m

                                      </span>
                                    )}

                                  </p>

                                  {isResultExpanded && (
                                    <div className="sm:hidden text-[8.5px] text-gray-400 mt-0.5 font-mono">

                                      Radius: {result.radius}m • Coordinates: {result.lat}, {result.lng}

                                    </div>
                                  )}

                                </div>

                              </div>
                            );
                          })}

                        </div>

                      </>
                    ) : (
                      <p className="text-center text-gray-400 italic py-1 border-b border-dashed border-gray-200 mb-1 text-[7.5px] sm:text-[9.5px]">Click the GPS test button above to verify proximity</p>
                    )}

                  </div>

                </div>

  );
}
