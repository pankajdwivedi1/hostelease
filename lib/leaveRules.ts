export const MAX_SHORT_LEAVE_HOURS = 6;
export const MAX_SHORT_LEAVE_MS = MAX_SHORT_LEAVE_HOURS * 60 * 60 * 1000;

export function isShortLeaveType(requestType?: string | null): boolean {
  const raw = String(requestType || "").toLowerCase().trim();
  return (
    raw === "short_leave" ||
    raw === "short-leave" ||
    raw === "sleave" ||
    raw === "short" ||
    raw.includes("short")
  );
}

export type OutingCategory = "short_leave" | "leave" | "outing";

export function classifyOutingBadge(rawType?: string | null): OutingCategory {
  if (isShortLeaveType(rawType)) return "short_leave";
  const raw = String(rawType || "").toLowerCase().trim();
  if (raw === "leave" || raw === "home-leave" || raw === "home_leave" || raw === "hleave") {
    return "leave";
  }
  return "outing";
}

export function getOutingBadgeMeta(rawType?: string | null): {
  category: OutingCategory;
  mobileLabel: string;
  desktopLabel: string;
  className: string;
} {
  const category = classifyOutingBadge(rawType);
  if (category === "short_leave") {
    return {
      category,
      mobileLabel: "⏱ S-LEAVE",
      desktopLabel: "⏱ SHORT-LEAVE",
      className: "bg-amber-50 text-amber-700 border-amber-200",
    };
  }
  if (category === "leave") {
    return {
      category,
      mobileLabel: "🏠 H-LEAVE",
      desktopLabel: "🏠 HOME-LEAVE",
      className: "bg-orange-50 text-orange-600 border-orange-100",
    };
  }
  return {
    category,
    mobileLabel: "🚪 G-PASS",
    desktopLabel: "🚪 GATE-PASS",
    className: "bg-yellow-50 text-yellow-700 border-yellow-100",
  };
}

/** Formats a Date object as YYYY-MM-DDTHH:mm in the caller's local timezone for datetime-local inputs. */
export function toLocalDateTimeInput(date: Date): string {
  if (isNaN(date.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

/** Returns the maximum allowed datetime-local string (from + 6 hours) for a Short Leave request. */
export function getMaxShortLeaveToInput(fromDateTime: string): string {
  if (!fromDateTime) return "";
  const fromDate = new Date(fromDateTime);
  if (isNaN(fromDate.getTime())) return "";
  return toLocalDateTimeInput(new Date(fromDate.getTime() + MAX_SHORT_LEAVE_MS));
}

/** Adjusts/clamps a Short Leave end time to stay within (from, from + 6 hours]. */
export function clampShortLeaveToInput(fromDateTime: string, currentToDateTime?: string): string {
  if (!fromDateTime) return currentToDateTime || "";
  const fromDate = new Date(fromDateTime);
  if (isNaN(fromDate.getTime())) return currentToDateTime || "";

  const maxToMs = fromDate.getTime() + MAX_SHORT_LEAVE_MS;
  if (currentToDateTime) {
    const toDate = new Date(currentToDateTime);
    if (!isNaN(toDate.getTime()) && toDate.getTime() > fromDate.getTime() && toDate.getTime() <= maxToMs) {
      return currentToDateTime;
    }
  }
  return toLocalDateTimeInput(new Date(maxToMs));
}

/** Validates that a Short Leave duration does not exceed 6 hours. */
export function validateShortLeaveDuration(
  fromValue: Date | string,
  toValue: Date | string,
  requestType?: string | null
): { valid: boolean; error?: string } {
  if (!isShortLeaveType(requestType)) {
    return { valid: true };
  }

  const fromDate = fromValue instanceof Date ? fromValue : new Date(fromValue);
  const toDate = toValue instanceof Date ? toValue : new Date(toValue);

  if (isNaN(fromDate.getTime()) || isNaN(toDate.getTime())) {
    return { valid: false, error: "Invalid departure or return date and time." };
  }

  const diffMs = toDate.getTime() - fromDate.getTime();
  if (diffMs <= 0) {
    return { valid: false, error: "End date and time must be after start date and time" };
  }

  if (diffMs > MAX_SHORT_LEAVE_MS) {
    return {
      valid: false,
      error: `Short Leave is limited to a maximum of ${MAX_SHORT_LEAVE_HOURS} hours. Please choose a return time within ${MAX_SHORT_LEAVE_HOURS} hours, or switch to Home Leave for longer stays.`,
    };
  }

  return { valid: true };
}
