/**
 * Shared IST-aware birthday helpers (zero dependencies, zero extra RAM).
 */

export interface ISTDateParts {
  year: number;
  month: number; // 1-12
  day: number; // 1-31
  dateKey: string; // YYYY-MM-DD
}

export function getISTDateParts(now: Date = new Date()): ISTDateParts {
  const istDateStr = now.toLocaleDateString("en-IN", {
    timeZone: "Asia/Kolkata",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
  const [dRaw, mRaw, yRaw] = istDateStr.split("/");
  const day = Number(dRaw);
  const month = Number(mRaw);
  const year = Number(yRaw);
  const dateKey = `${String(year).padStart(4, "0")}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
  return { year, month, day, dateKey };
}

function isLeapYear(year: number): boolean {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

/**
 * Parses a student's dob value (Date, ISO string, YYYY-MM-DD, or DD-MM-YYYY)
 * into { month, day } without timezone shift bugs.
 */
export function parseDobMonthDay(dob: Date | string | null | undefined): { month: number; day: number } | null {
  if (!dob) return null;

  if (typeof dob === "string") {
    const trimmed = dob.trim();
    if (!trimmed) return null;

    // YYYY-MM-DD (or ISO starting with YYYY-MM-DD)
    const isoMatch = /^(\d{4})-(\d{1,2})-(\d{1,2})/.exec(trimmed);
    if (isoMatch) {
      const month = Number(isoMatch[2]);
      const day = Number(isoMatch[3]);
      if (month >= 1 && month <= 12 && day >= 1 && day <= 31) {
        return { month, day };
      }
    }

    // DD-MM-YYYY or DD/MM/YYYY
    const dmyMatch = /^(\d{1,2})[-/](\d{1,2})[-/](\d{4})$/.exec(trimmed);
    if (dmyMatch) {
      const day = Number(dmyMatch[1]);
      const month = Number(dmyMatch[2]);
      if (month >= 1 && month <= 12 && day >= 1 && day <= 31) {
        return { month, day };
      }
    }
  }

  const parsed = dob instanceof Date ? dob : new Date(dob);
  if (isNaN(parsed.getTime())) return null;

  // Use UTC parts for date-only DB values so IST (+05:30) or negative offsets don't shift a day
  return {
    month: parsed.getUTCMonth() + 1,
    day: parsed.getUTCDate(),
  };
}

/**
 * Returns true if the given DOB matches today's date in IST (Asia/Kolkata).
 * Handles Feb 29 birthdays on Feb 28 during non-leap years.
 */
export function isBirthdayToday(dob: Date | string | null | undefined, now: Date = new Date()): boolean {
  const dobParts = parseDobMonthDay(dob);
  if (!dobParts) return false;

  const today = getISTDateParts(now);
  if (dobParts.month === today.month && dobParts.day === today.day) {
    return true;
  }
  if (dobParts.month === 2 && dobParts.day === 29 && !isLeapYear(today.year)) {
    return today.month === 2 && today.day === 28;
  }
  return false;
}

/**
 * Returns milliseconds remaining until the next 12:00:00 AM IST (+05:30).
 * Always returns at least 1000ms to prevent tight loops right at midnight.
 */
export function msUntilNextISTMidnight(now: Date = new Date()): number {
  const ist = getISTDateParts(now);
  const startOfTodayIST = new Date(`${ist.dateKey}T00:00:00+05:30`).getTime();
  const nextMidnightIST = startOfTodayIST + 24 * 60 * 60 * 1000;
  return Math.max(1000, nextMidnightIST - now.getTime());
}

/**
 * Returns a clean title-cased first name (e.g. "AARADHNA SIRORIYA" -> "Aaradhna").
 */
export function getBirthdayFirstName(fullName: string | null | undefined): string {
  const first = String(fullName || "").trim().split(/\s+/)[0] || "Student";
  return first.charAt(0).toUpperCase() + first.slice(1).toLowerCase();
}
