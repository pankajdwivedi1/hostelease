"use client";

import { useEffect, useMemo, useState } from "react";
import {
  getBirthdayFirstName,
  getISTDateParts,
  isBirthdayToday,
  msUntilNextISTMidnight,
} from "@/lib/birthday";

interface BirthdayCelebrationProps {
  studentId?: string | null;
  studentName?: string | null;
  dob?: Date | string | null;
  hostelName?: string | null;
  isParentView?: boolean;
}

const CONFETTI_COLORS = ["#fde047", "#fb7185", "#c084fc", "#34d399", "#60a5fa", "#fbbf24"];

export default function BirthdayCelebration({
  studentId,
  studentName,
  dob,
  hostelName,
  isParentView = false,
}: BirthdayCelebrationProps) {
  const [todayKey, setTodayKey] = useState<string>(() => getISTDateParts().dateKey);

  // Live auto-switch at exact 12:00:00 AM IST (+05:30) and whenever the phone unlocks / tab refocuses
  useEffect(() => {
    if (isParentView || typeof window === "undefined") return;

    let timer: ReturnType<typeof setTimeout> | null = null;
    const scheduleNextMidnight = () => {
      if (timer) clearTimeout(timer);
      const delay = msUntilNextISTMidnight();
      // +150ms buffer so the clock is safely past 00:00:00.000 IST
      timer = setTimeout(() => {
        setTodayKey(getISTDateParts().dateKey);
        scheduleNextMidnight();
      }, delay + 150);
    };

    const syncNow = () => {
      const latestKey = getISTDateParts().dateKey;
      setTodayKey((prev) => (prev === latestKey ? prev : latestKey));
      scheduleNextMidnight();
    };

    const onVisibility = () => {
      if (document.visibilityState === "visible") syncNow();
    };

    scheduleNextMidnight();
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("focus", syncNow);

    return () => {
      if (timer) clearTimeout(timer);
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("focus", syncNow);
    };
  }, [isParentView]);

  const { isBday, firstName } = useMemo(() => {
    const refDate = new Date(`${todayKey}T12:00:00+05:30`);
    return {
      isBday: isBirthdayToday(dob, refDate),
      firstName: getBirthdayFirstName(studentName),
    };
  }, [dob, studentName, todayKey]);

  const seenKey = studentId ? `hosteleaze_bday_seen_${studentId}_${todayKey}` : "";
  const minKey = studentId ? `hosteleaze_bday_min_${studentId}_${todayKey}` : "";

  const [showPopup, setShowPopup] = useState(false);
  const [isMinimized, setIsMinimized] = useState(false);

  useEffect(() => {
    if (!isBday || isParentView || typeof window === "undefined") {
      setShowPopup(false);
      setIsMinimized(false);
      return;
    }
    try {
      setIsMinimized(Boolean(minKey && localStorage.getItem(minKey) === "1"));
      setShowPopup(!(seenKey && localStorage.getItem(seenKey) === "1"));
    } catch {
      setShowPopup(true);
    }
  }, [isBday, isParentView, seenKey, minKey]);

  if (!isBday || isParentView) return null;

  const handleClosePopup = () => {
    setShowPopup(false);
    try {
      if (seenKey) localStorage.setItem(seenKey, "1");
    } catch {}
  };

  const handleMinimize = () => {
    setIsMinimized(true);
    try {
      if (minKey) localStorage.setItem(minKey, "1");
    } catch {}
  };

  const handleExpand = () => {
    setIsMinimized(false);
    try {
      if (minKey) localStorage.removeItem(minKey);
    } catch {}
  };

  const fromLabel = hostelName ? `${hostelName} Family` : "HostelEaze Family";

  return (
    <>
      <style jsx>{`
        @keyframes bdaySheen {
          0% { transform: translateX(-140%) skewX(-20deg); }
          100% { transform: translateX(260%) skewX(-20deg); }
        }
        @keyframes bdayFloat {
          0%, 100% { transform: translateY(0) rotate(0deg); }
          50% { transform: translateY(-5px) rotate(12deg); }
        }
        @keyframes bdayPop {
          0% { transform: scale(0.92); opacity: 0; }
          100% { transform: scale(1); opacity: 1; }
        }
        @keyframes bdayConfetti {
          0% { transform: translateY(-12px) rotate(0deg); opacity: 1; }
          100% { transform: translateY(220px) rotate(320deg); opacity: 0; }
        }
        .bday-glossy {
          background: linear-gradient(135deg, #1e1b4b 0%, #4c1d95 48%, #831843 100%);
        }
        .bday-sheen {
          position: absolute;
          inset: 0;
          width: 45%;
          background: linear-gradient(90deg, transparent, rgba(255, 255, 255, 0.22), transparent);
          animation: bdaySheen 3.8s ease-in-out infinite;
          pointer-events: none;
        }
        .bday-gold {
          background: linear-gradient(90deg, #fef08a 0%, #fbbf24 52%, #fde68a 100%);
          -webkit-background-clip: text;
          background-clip: text;
          color: transparent;
        }
        .bday-float {
          animation: bdayFloat 2.8s ease-in-out infinite;
        }
        .bday-pop {
          animation: bdayPop 0.28s ease-out both;
        }
        .bday-dot {
          position: absolute;
          width: 6px;
          height: 6px;
          border-radius: 2px;
          animation: bdayConfetti 2.5s ease-out infinite;
          pointer-events: none;
        }
      `}</style>

      {/* One-time glossy celebration popup (mobile-first) */}
      {showPopup && (
        <div
          className="fixed inset-0 z-[120] flex items-center justify-center p-4 bg-black/65 backdrop-blur-sm"
          onClick={handleClosePopup}
          role="dialog"
          aria-modal="true"
          aria-label={`Happy Birthday, Dear ${firstName}`}
        >
          <div
            className="bday-glossy bday-pop relative overflow-hidden w-full max-w-[330px] rounded-3xl p-5 text-center border border-white/25 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="bday-sheen" />
            <div className="absolute inset-0 overflow-hidden pointer-events-none" aria-hidden="true">
              {Array.from({ length: 14 }).map((_, i) => (
                <span
                  key={i}
                  className="bday-dot"
                  style={{
                    left: `${5 + ((i * 7) % 90)}%`,
                    top: `${(i % 3) * 8}%`,
                    backgroundColor: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
                    animationDelay: `${((i * 0.22) % 1.8).toFixed(2)}s`,
                    animationDuration: `${(2.0 + (i % 4) * 0.28).toFixed(2)}s`,
                  }}
                />
              ))}
            </div>

            <div className="relative z-10 flex flex-col items-center gap-2.5">
              <div className="bday-float w-14 h-14 rounded-2xl flex items-center justify-center text-3xl border border-amber-300/40 bg-white/15 backdrop-blur-md shadow-inner">
                🎂
              </div>
              <span className="text-[10px] font-black uppercase tracking-[0.18em] text-amber-200/90">
                Special Day Celebration
              </span>
              <h2 className="bday-gold text-xl font-black leading-tight">
                Happy Birthday,
                <br />
                Dear {firstName}!
              </h2>
              <p className="text-xs text-purple-100/90 leading-relaxed max-w-[260px]">
                Wishing you happiness, good health, and a bright year ahead — from your{" "}
                <strong className="text-white">{fromLabel}</strong> ✨
              </p>
              <button
                type="button"
                onClick={handleClosePopup}
                className="mt-1 px-5 py-2 rounded-xl text-xs font-black text-slate-900 shadow-lg active:scale-95 transition-transform cursor-pointer"
                style={{ background: "linear-gradient(90deg, #fde047, #fbbf24)" }}
              >
                🎉 Thank You!
              </button>
            </div>
          </div>
        </div>
      )}

      {/* All-day compact glossy mobile-first banner OR minimized pill */}
      {isMinimized ? (
        <div className="mb-2 flex items-center">
          <button
            type="button"
            onClick={handleExpand}
            className="bday-glossy relative overflow-hidden inline-flex items-center gap-1.5 px-3 py-1 rounded-full border border-amber-300/40 shadow-md active:scale-95 transition-transform cursor-pointer"
          >
            <div className="bday-sheen" />
            <span className="relative z-10 text-xs leading-none">🎂</span>
            <span className="relative z-10 text-[11px] font-extrabold text-amber-200 leading-none">
              Happy Birthday, {firstName}!
            </span>
          </button>
        </div>
      ) : (
        <div className="bday-glossy relative overflow-hidden rounded-2xl px-3 py-2.5 sm:px-4 sm:py-3 mb-2.5 sm:mb-4 border border-white/20 shadow-lg flex items-center justify-between gap-2.5">
          <div className="bday-sheen" />
          <div className="relative z-10 flex items-center gap-2.5 min-w-0">
            <span className="bday-float w-9 h-9 sm:w-10 sm:h-10 rounded-xl shrink-0 flex items-center justify-center text-lg sm:text-xl border border-amber-300/40 bg-white/15">
              🎂
            </span>
            <div className="min-w-0">
              <div className="bday-gold text-[13px] sm:text-sm font-black leading-tight truncate">
                Happy Birthday, Dear {firstName}! ✨
              </div>
              <div className="text-[10.5px] sm:text-xs text-purple-100/90 leading-snug truncate">
                Warm wishes from {fromLabel}
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={handleMinimize}
            aria-label="Minimize birthday banner"
            className="relative z-10 w-7 h-7 rounded-lg text-white/85 hover:text-white bg-white/10 hover:bg-white/20 border border-white/15 flex items-center justify-center text-sm font-bold shrink-0 active:scale-95 transition-all cursor-pointer"
          >
            ×
          </button>
        </div>
      )}
    </>
  );
}
