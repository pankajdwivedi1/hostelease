export const CACHE_KEYS = {
  STUDENTS: 'hosteleaze_students_cache_v4',
  HOSTELS: 'hosteleaze_hostels_cache_v4',
  TIMESTAMP: 'hosteleaze_cache_timestamp'
};

export const CACHE_DURATION = 1800000; // ⚡ CACHE ENABLED: 30-minute TTL to save bandwidth across tab switches

export const DEFAULT_UNDERTAKING_TEXT = `I, {name}, S/o / D/o {parent}, student of {college} (Email: {email}, Mobile: {phone}), hereby undertake that I shall abide by the following terms and conditions governing my stay in the hostel:

1. I shall maintain discipline, decorum, and good conduct at all times within the hostel premises and shall not indulge in any act of indiscipline or misconduct.

2. I shall not leave the hostel premises without obtaining prior permission from the competent authority, wherever applicable.

3. I shall not keep or use any prohibited electrical or electronic appliances in the hostel. Any violation of this provision shall render me liable to disciplinary action as recommended by the Discipline Committee.

4. I shall neither possess, consume, nor distribute any intoxicating substances, alcoholic beverages, tobacco, cigarettes, vaping devices, or any other smoking materials within the hostel premises. Violation of this condition may result in disciplinary action, including expulsion from the hostel.

5. I shall neither engage in nor encourage ragging or any other form of harassment, bullying, or in disciplinary activity. I further undertake to immediately report any such incident to the hostel administration or the appropriate institutional authority.

6. I shall strictly comply with all the rules, regulations, instructions, and guidelines issued by the hostel administration and the mess management from time to time.

7. I shall not permit any unauthorized person or non-hosteller to stay in or occupy my hostel room without prior written permission from the hostel administration.

8. I acknowledge that I am solely responsible for the safety and security of my personal belongings, cash, valuables, and other possessions. The institution and hostel administration shall not be held liable for any loss, theft, or damage to the same.

9. I undertake to promptly inform the institution of any change in my residential address, contact details, or the contact details of my parent(s)/guardian(s).

10. A student securing less than 75% attendance in any two semesters shall not be eligible for hostel admission or renewal of hostel accommodation for the subsequent academic session.

11. The hostel allotment shall remain valid only up to 30 June of the respective academic session unless otherwise notified by the institution.

12. In the event of vacating the hostel before the completion of the academic session, I shall be liable to pay the full hostel fee for the entire academic year and mess charges up to the month in which I vacate the hostel. The hostel fee shall be non-refundable under any circumstances.

13. The hostel administration reserves the absolute right to change, shift, or reassign my hostel room at any time in the interest of administration, discipline, maintenance, or any other institutional requirement.

14. I understand and agree that the hostel fee is subject to revision from the subsequent academic session as determined by the competent authority of the institution.

15. I further undertake to comply with any additional rules, regulations, or instructions issued by the institution or hostel administration from time to time. Failure to comply with any of the above conditions may result in disciplinary action, including suspension or cancellation of hostel accommodation, without prejudice to any other action deemed appropriate by the institution.

16. I will not remain in hostel room during the class hours, without any valid reason. In case there is a reason, the warden will be informed by me. In case I fail to do so, action may be taken against me.

I hereby declare that I have carefully read, understood, and accepted all the above terms and conditions. I agree to abide by them throughout my stay in the hostel.

Name of Student: {name}                Signature of Student: {name}

Place: {place}                          Date: {date}

I certify that my ward will abide by the above undertaking.

Name of the Parent: {parent}          Signature: {parent}

Place: {place}                          Date: {date}`;

export const DEFAULT_REGISTRATION_FIELDS = {
  erpInformation: { label: "ERP ID", visible: true, required: true },
  fatherName: { label: "Father's Name", visible: true, required: true },
  fatherNumber: { label: "Father's Phone", visible: true, required: true },
  motherName: { label: "Mother's Name", visible: true, required: true },
  motherNumber: { label: "Mother's Phone", visible: true, required: true },
  homePinCode: { label: "Address & Pincode", visible: true, required: true },
  homeState: { label: "Home State", visible: true, required: true },
  branch: { label: "Branch", visible: true, required: true },
  collegeName: { label: "College Name", visible: true, required: true },
  year: { label: "Year", visible: true, required: true },
  semester: { label: "Semester", visible: true, required: true },
  section: { label: "Section", visible: true, required: true },
  localGuardianAddress: { label: "Local Guardian Address", visible: true, required: true },
  localGuardianPhoneNumber: { label: "Local Guardian Phone", visible: true, required: true },
  dob: { label: "Date of Birth", visible: true, required: true },
  category: { label: "Category", visible: true, required: true },
};

export const HOME_LEAVE_REASONS = [
  "Going Home / Visiting Family",
  "Festival Celebration / Holidays",
  "Family Function / Marriage Ceremony",
  "Medical Treatment / Health Issue",
  "Academic / Competitive Examination",
  "Internship / Job Interview / Placement Drive",
  "Educational Seminar / Workshop / College Event",
  "Urgent Family Emergency",
  "Semester Break / Vacation Leave",
  "Government Document / Official Work",
  "Other (Please Specify)"
];

const normalizeTenantSlug = (raw: string | null | undefined): string => {
  const clean = (raw || "").trim().toLowerCase();
  if (!clean || clean === "default" || clean === "www" || clean === "localhost" || clean === "hosteleaze" || clean.includes(":")) {
    return "";
  }
  return clean === "oist" ? "ogi" : clean;
};

export const getActiveTenantSlug = (): string => {
  if (typeof window === "undefined") return "ogi";

  try {
    const urlSlug = normalizeTenantSlug(new URLSearchParams(window.location.search).get("tenant"));
    if (urlSlug) return urlSlug;

    const proxySlug = normalizeTenantSlug(sessionStorage.getItem("bossProxyTenant"));
    if (proxySlug) return proxySlug;

    const cookieMatch = document.cookie.match(/(?:^|;\s*)tenant-slug=([^;]+)/);
    const cookieSlug = normalizeTenantSlug(cookieMatch?.[1] ? decodeURIComponent(cookieMatch[1]) : "");
    if (cookieSlug) return cookieSlug;

    const storedSlug = normalizeTenantSlug(localStorage.getItem("lastTenantSlug"));
    if (storedSlug) return storedSlug;
  } catch (e) {}

  return "ogi";
};

// Strictly isolate cache keys per tenant slug so every campus gets instant 0ms caching with zero cross-tenant bleed.
export const getTenantCacheKeys = (slugOverride?: string) => {
  const activeSlug = normalizeTenantSlug(slugOverride) || getActiveTenantSlug();
  if (!activeSlug || activeSlug === "ogi") {
    return {
      STUDENTS: CACHE_KEYS.STUDENTS,
      HOSTELS: CACHE_KEYS.HOSTELS,
      TIMESTAMP: CACHE_KEYS.TIMESTAMP,
      PERMISSIONS: "hosteleaze_permissions_cache",
      PERMISSIONS_TOTAL: "hosteleaze_permissions_total",
    };
  }
  return {
    STUDENTS: `${CACHE_KEYS.STUDENTS}_${activeSlug}`,
    HOSTELS: `${CACHE_KEYS.HOSTELS}_${activeSlug}`,
    TIMESTAMP: `${CACHE_KEYS.TIMESTAMP}_${activeSlug}`,
    PERMISSIONS: `hosteleaze_permissions_cache_${activeSlug}`,
    PERMISSIONS_TOTAL: `hosteleaze_permissions_total_${activeSlug}`,
  };
};

// Kept for backward compatibility with existing callers
export const isOgiTenantSession = (): boolean => {
  if (typeof window === "undefined") return true;
  return getActiveTenantSlug() === "ogi";
};
