/**
 * Multi-Tenant ERP ID Validation & Optional College Prefix Resolver
 */

export interface CollegeInfo {
  college: string;
  prefix: string;
  placeholder: string;
}

export const OGI_COLLEGE_CONFIG: Record<string, CollegeInfo> = {
  OIST: { college: "OIST", prefix: "STOIST", placeholder: "Enter your official College ERP ID" },
  OCT: { college: "OCT", prefix: "STOCT", placeholder: "Enter your official College ERP ID" },
  OCP: { college: "OCP", prefix: "STOCP", placeholder: "Enter your official College ERP ID" },
  OPM: { college: "OPM", prefix: "STOPM", placeholder: "Enter your official College ERP ID" },
  OIPR: { college: "OIPR", prefix: "STOIPR", placeholder: "Enter your official College ERP ID" },
};

/**
 * Determine the student's college and expected ERP prefix based on their profile data.
 * Returns empty prefix for non-OGI colleges so any campus ERP ID format is accepted.
 */
export function resolveCollegeAndErpPrefix(studentOrProfile: any): CollegeInfo {
  if (!studentOrProfile) {
    return { college: "", prefix: "", placeholder: "Enter your official College ERP ID" };
  }

  const explicitCollege = String(studentOrProfile.collegeName || studentOrProfile.college || "").trim();
  const raw = [
    explicitCollege,
    studentOrProfile.registrationId || "",
    JSON.stringify(studentOrProfile.dynamicFields || {}),
  ]
    .join(" ")
    .toUpperCase();

  if (raw.includes("0108") || /\bOCT\b/.test(raw)) {
    return OGI_COLLEGE_CONFIG.OCT;
  }
  if (raw.includes("0107") || /\bOCP\b/.test(raw)) {
    return OGI_COLLEGE_CONFIG.OCP;
  }
  if (raw.includes("0109") || /\bOPM\b/.test(raw)) {
    return OGI_COLLEGE_CONFIG.OPM;
  }
  if (/\bOIPR\b/.test(raw)) {
    return OGI_COLLEGE_CONFIG.OIPR;
  }
  if (raw.includes("0105") || /\bOIST\b/.test(raw)) {
    return OGI_COLLEGE_CONFIG.OIST;
  }

  return {
    college: explicitCollege,
    prefix: "",
    placeholder: "Enter your official College ERP ID",
  };
}

/**
 * Check if a given field is an ERP ID / College Registration field
 */
export function isErpField(fieldId: string = "", fieldLabel: string = ""): boolean {
  const fid = (fieldId || "").toLowerCase();
  const flbl = (fieldLabel || "").toLowerCase();

  return (
    fid === "erpinformation" ||
    fid === "erpid" ||
    fid === "erp_id" ||
    fid === "registrationid" ||
    fid === "registration_id" ||
    flbl.includes("erp") ||
    flbl === "erp id" ||
    flbl === "college erp id"
  );
}

export interface ErpValidationResult {
  isValid: boolean;
  error: string | null;
  cleanedValue: string;
}

/**
 * Comprehensive Anti-Dummy / Anti-Fake ERP ID Validator
 *
 * Rules:
 *   1. ADMIN / GUEST EXEMPTION: Admins and Guest accounts are never blocked.
 *   2. Reject blank / empty
 *   3. Reject 10-digit mobile numbers (e.g., 7804856308, 9171586074)
 *   4. Require valid OGI prefix (STOIST, STOCT, STOCP, STOPM, STOIPR)
 *   5. Require prefix to match student's college if college is known
 *   6. Check length: prefix + 2 to 8 digits (supports 2, 3, 4, 5, 6, 7 digits)
 *   7. Reject all zeros (e.g., STOIST00, STOIST000000)
 *   8. Reject dummy all-same digits (e.g., STOIST111111, STOIST999999)
 *   9. Reject sequential digits for 4+ digits (e.g., STOIST123456, STOIST654321)
 */
export function validateErpId(
  value: string = "",
  expectedCollege?: string,
  options?: { isAdmin?: boolean }
): ErpValidationResult {
  const cleaned = (value || "").toString().trim().toUpperCase().replace(/\s+/g, "");

  // 0. ADMIN EXEMPTION: Never restrict admin accounts
  if (options?.isAdmin) {
    return { isValid: true, error: null, cleanedValue: cleaned };
  }

  if (!cleaned) {
    return { isValid: false, error: "ERP ID is required.", cleanedValue: "" };
  }

  // 1. Mobile number check (10 digits starting with 6, 7, 8, or 9, or standard 10 digits)
  if (/^[6-9]\d{9}$/.test(cleaned) || /^\d{10}$/.test(cleaned)) {
    return {
      isValid: false,
      error: "Mobile numbers are not allowed. Please enter your College ERP ID.",
      cleanedValue: cleaned,
    };
  }

  // 2. Room number or short serial number without letters
  if (/^\d{1,4}$/.test(cleaned)) {
    return {
      isValid: false,
      error: "Room numbers or short digits are not allowed. Must start with your college prefix.",
      cleanedValue: cleaned,
    };
  }

  // 3. Optional OGI College Prefix check (only when student's college matches an OGI unit)
  const ogiPrefixes = ["STOIST", "STOCT", "STOCP", "STOPM", "STOIPR"];
  let expectedPrefix = "";
  if (expectedCollege) {
    const exp = expectedCollege.toUpperCase();
    if (exp.includes("0108") || /\bOCT\b/.test(exp)) expectedPrefix = "STOCT";
    else if (exp.includes("0107") || /\bOCP\b/.test(exp)) expectedPrefix = "STOCP";
    else if (exp.includes("0109") || /\bOPM\b/.test(exp)) expectedPrefix = "STOPM";
    else if (/\bOIPR\b/.test(exp)) expectedPrefix = "STOIPR";
    else if (exp.includes("0105") || /\bOIST\b/.test(exp)) expectedPrefix = "STOIST";
  }

  const matchedOgiPrefix = ogiPrefixes.find((p) => cleaned.startsWith(p));
  if (expectedPrefix) {
    if (!matchedOgiPrefix) {
      return {
        isValid: false,
        error: `Your registered college is ${expectedPrefix.replace("ST", "")}. Your ERP ID must start with "${expectedPrefix}".`,
        cleanedValue: cleaned,
      };
    }
    if (matchedOgiPrefix !== expectedPrefix) {
      return {
        isValid: false,
        error: `Your registered college is ${expectedPrefix.replace("ST", "")}. Your ERP ID must start with "${expectedPrefix}".`,
        cleanedValue: cleaned,
      };
    }
  }

  // Generic validation for all other colleges
  let body = "";
  if (matchedOgiPrefix) {
    body = cleaned.slice(matchedOgiPrefix.length);
    if (!body || body.length < 2) {
      return {
        isValid: false,
        error: `ERP ID number is too short. Please check your College ID Card / Fee Receipt.`,
        cleanedValue: cleaned,
      };
    }
    if (body.length > 9) {
      return {
        isValid: false,
        error: `ERP ID has too many digits. Check your ID card / fee receipt.`,
        cleanedValue: cleaned,
      };
    }
    if (!/^\d+$/.test(body)) {
      return {
        isValid: false,
        error: `Characters after ${matchedOgiPrefix} must be numbers only. Check your ID card / Fee receipt.`,
        cleanedValue: cleaned,
      };
    }
  } else {
    if (!/^[A-Z0-9][A-Z0-9\-/]{3,29}$/.test(cleaned)) {
      return {
        isValid: false,
        error: "Enter a valid College ERP / Enrollment ID (at least 4 alphanumeric characters).",
        cleanedValue: cleaned,
      };
    }
    const digitRun = cleaned.match(/\d+/g);
    body = digitRun ? digitRun[digitRun.length - 1] : "";
    if (!body || body.length < 2) {
      return {
        isValid: false,
        error: "ERP ID must include your numeric roll / enrollment digits.",
        cleanedValue: cleaned,
      };
    }
  }

  const displayPrefix = matchedOgiPrefix || cleaned.slice(0, Math.max(0, cleaned.length - body.length));

  // 6. Anti-Dummy Check: Reject all zeros
  const uniqueChars = new Set(body.split(""));
  if (uniqueChars.size === 1 && body[0] === "0") {
    return {
      isValid: false,
      error: `All-zero numbers like ${displayPrefix}${body} are strictly not acceptable.`,
      cleanedValue: cleaned,
    };
  }

  // Reject repeated digits for 4 or more digits (e.g. 1111, 999999)
  if (body.length >= 4 && uniqueChars.size <= 1) {
    return {
      isValid: false,
      error: `Dummy numbers like ${displayPrefix}${body} are strictly not acceptable.`,
      cleanedValue: cleaned,
    };
  }

  // 7. Anti-Sequential Check: Ascending / Descending sequences for 4 or more digits
  if (body.length >= 4) {
    let isAscending = true;
    let isDescending = true;
    for (let i = 1; i < body.length; i++) {
      const prev = parseInt(body[i - 1], 10);
      const curr = parseInt(body[i], 10);
      if (curr !== prev + 1) isAscending = false;
      if (curr !== prev - 1) isDescending = false;
    }
    if (isAscending || isDescending) {
      return {
        isValid: false,
        error: `Sequential fake numbers like ${displayPrefix}${body} are not acceptable.`,
        cleanedValue: cleaned,
      };
    }
  }

  // 8. Anti-Repetitive Pattern: e.g., 121212 or 123123
  if (
    (body.length === 6 && (body.slice(0, 3) === body.slice(3) || body.slice(0, 2).repeat(3) === body)) ||
    (body.length === 8 && body.slice(0, 4) === body.slice(4))
  ) {
    return {
      isValid: false,
      error: `Repeated pattern like ${displayPrefix}${body} is not acceptable.`,
      cleanedValue: cleaned,
    };
  }

  return {
    isValid: true,
    error: null,
    cleanedValue: cleaned,
  };
}
