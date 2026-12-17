import { formatDateTimeDDMMYYYY } from "@/lib/dateFormat";

export interface Permission {
    _id: string;
    id?: string;
    fromDateTime: string | Date;
    toDateTime: string | Date;
    reason: string;
    status: "pending" | "allowed" | "rejected" | "approved" | "accepted" | "cancelled" | string;
    wardenStatus: "pending" | "allowed" | "rejected" | "approved" | "accepted" | "cancelled" | string;
    deanStatus: "pending" | "allowed" | "rejected" | "approved" | "accepted" | "cancelled" | string;
    parentStatus?: "pending" | "allowed" | "rejected" | "approved" | "accepted" | "cancelled" | "no_response" | string | null;
    parentConsentUrl?: string | null;
    requestType?: string;
    createdAt?: string;
    updatedAt?: string;
}

export interface StudentProfile {
    _id: string;
    id?: string;
    name: string;
    email: string;
    phoneNumber: string;
    parentPhone?: string;
    hostelName: string;
    roomNumber: string;
    profilePicture?: string;
    gender?: string;
    studentStatus?: "in" | "out";
    outingType?: string;
    fatherName?: string;
    fatherNumber?: string;
    motherName?: string;
    motherNumber?: string;
    permanentAddress?: string;
    erpInformation?: string;
    joiningDate?: string;
    leaveTo?: string;
    branch?: string;
    collegeName?: string;
    year?: string;
    semester?: string;
    studentEmail?: string;
    studentPhone?: string;
    homeState?: string;
    homestate?: string;
    socialCategory?: string;
    dateOfBirth?: string;
    deviceId?: string;
    isProfileLocked?: boolean;
    webAuthnCredentials?: any[];
    faceDescriptor?: number[];
    firebaseUID?: string;
    registrationId?: string;
    room?: string;
    hostel?: string;
    dynamicFields?: Record<string, any>;
    [key: string]: any;
}

export interface HostelLocation {
    _id?: string;
    name: string;
    latitude: number;
    longitude: number;
    radiusMeters: number;
    isActive: boolean;
    type?: string;
}

export interface StudentCampusStatusDisplay {
    cardClass: string;
    labelClass: string;
    dotClass: string;
    textClass: string;
    statusText: string;
}

export function getStudentCampusStatusDisplay(
    studentProfile: any,
    latestPermission: any
): StudentCampusStatusDisplay {
    if (studentProfile?.studentStatus !== "out") {
        return {
            cardClass: "bg-gradient-to-br from-emerald-50 via-teal-50 to-emerald-100 border-emerald-200",
            labelClass: "text-emerald-800",
            dotClass: "bg-emerald-500 ring-2 ring-emerald-200",
            textClass: "text-emerald-950",
            statusText: "🏠 IN CAMPUS",
        };
    }

    const isCurrentHomeLeave =
        String(studentProfile?.outingType || "").toLowerCase().includes("leave") ||
        studentProfile?.rStatus === "hleave";
    const activePerm =
        latestPermission &&
        (latestPermission.status === "allowed" ||
            ((latestPermission.wardenStatus === "allowed" ||
                latestPermission.wardenStatus === "approved") &&
                latestPermission.status !== "completed" &&
                latestPermission.status !== "cancelled" &&
                latestPermission.status !== "rejected"))
            ? latestPermission
            : null;
    const leaveTo = isCurrentHomeLeave ? activePerm?.toDateTime || studentProfile?.leaveTo : null;
    const toDate = leaveTo ? new Date(leaveTo) : null;
    const isOverdue = Boolean(toDate && !isNaN(toDate.getTime()) && Date.now() > toDate.getTime());

    if (isOverdue) {
        return {
            cardClass: "bg-gradient-to-br from-red-50 via-rose-50 to-red-100 border-red-300 ring-2 ring-red-200",
            labelClass: "text-red-800",
            dotClass: "bg-red-500 ring-2 ring-red-300 animate-pulse",
            textClass: "text-red-950",
            statusText: "🚨 LATE / OVERDUE",
        };
    }

    if (isCurrentHomeLeave) {
        return {
            cardClass: "bg-gradient-to-br from-blue-50 via-indigo-50 to-blue-100 border-blue-200",
            labelClass: "text-blue-800",
            dotClass: "bg-blue-500 ring-2 ring-blue-200 animate-pulse",
            textClass: "text-blue-950",
            statusText: "🏠 HOME-LEAVE",
        };
    }

    return {
        cardClass: "bg-gradient-to-br from-amber-50 via-orange-50 to-amber-100 border-amber-200",
        labelClass: "text-amber-800",
        dotClass: "bg-amber-500 ring-2 ring-amber-200 animate-pulse",
        textClass: "text-amber-950",
        statusText: "🚪 GATE-PASS",
    };
}

export const formatPermDate = (item: any, isOut: boolean) => {
    if (!item) return "N/A";
    const raw = isOut
        ? (item.fromDateTime || item.from_date_time || (item.outDate ? `${item.outDate} ${item.outTime || ''}` : item.createdAt))
        : (item.toDateTime || item.to_date_time || (item.inDate ? `${item.inDate} ${item.inTime || ''}` : null));
    if (!raw) return "N/A";
    return formatDateTimeDDMMYYYY(raw) || String(raw);
};

export const getPermDurationStr = (item: any) => {
    if (!item) return "";
    const outRaw = item.fromDateTime || item.from_date_time || (item.outDate ? `${item.outDate} ${item.outTime || ''}` : item.createdAt);
    const inRaw = item.toDateTime || item.to_date_time || (item.inDate ? `${item.inDate} ${item.inTime || ''}` : null);
    if (!outRaw || !inRaw) return "";
    try {
        const fromMs = new Date(outRaw).getTime();
        const toMs = new Date(inRaw).getTime();
        const diffMs = toMs - fromMs;
        if (isNaN(diffMs) || diffMs <= 0) return "";
        const totalHours = Math.round(diffMs / (1000 * 60 * 60));
        const days = Math.floor(totalHours / 24);
        const hours = totalHours % 24;
        if (days > 0 && hours > 0) return `${days}d ${hours}h`;
        if (days > 0) return `${days}d`;
        if (hours > 0) return `${hours}h`;
        return `${Math.round(diffMs / 60000)}m`;
    } catch {
        return "";
    }
};

export const DEFAULT_UNDERTAKING_TEXT = `I, {name}, S/o / D/o {parent}, student of {college} (Email: {email}, Mobile: {phone}), hereby undertake that I shall abide by the following terms and conditions governing my stay in the hostel:
1. I shall maintain discipline, decorum, and good conduct at all times within the hostel premises and shall not indulge in any act of indiscipline or misconduct.
2. I shall not leave the hostel premises without obtaining prior permission from the competent authority, wherever applicable.
3. I shall not keep or use any prohibited electrical or electronic appliances in the hostel. Any violation of this provision shall render me liable to disciplinary action as recommended by the Discipline Committee.
4. I shall neither possess, consume, nor distribute any intoxicating substances, alcoholic beverages, tobacco, cigarettes, vaping devices, or any other smoking materials within the hostel premises. Violation of this condition may result in disciplinary action, including expulsion from the hostel.
5. I shall neither engage in nor encourage ragging or any other form of harassment, bullying, or in disciplinary activity. I further undertake to immediately report any such incident to the hostel administration or the appropriate institutional authority.
6. I shall strictly comply with all the rules, regulations, instructions, and guidelines issued by the hostel administration and the mess management from time to time.
7. I shall not permit any unauthorized person or non-hosteller to stay in or occupy my hostel room without prior written permission from the hostel administration.
8. I shall be solely responsible for the safety and security of my personal belongings, valuables, cash, electronic gadgets, and laptops. The hostel administration shall not be held liable for any loss, theft, or damage under any circumstances.
9. I understand that the hostel fee structure is for a complete session/semester and that no refund shall be granted in case of expulsion, suspension, or withdrawal from the hostel mid-session.
10. I shall return to the hostel premises strictly before the curfew/gate closing hours as notified by the management. Repeated late entry shall invite severe disciplinary action including cancellation of hostel seat.

I have read and fully understood all the rules and regulations stated above and agree to abide by them unconditionally. In the event of any violation or breach on my part, I shall accept whatever penalty or disciplinary action the institute/hostel authorities deem appropriate.

Signature of the Student: {name}
Date: {date}

I certify that my ward will abide by the above undertaking.

Name of the Parent: {parent}          Signature: {parent}
Place: {place}                          Date: {date}

For hostel related enquiry please contact:
{dean_contact}

{warden_contact}`;

export function parseWardenInfo(wardenUsername?: string) {
    if (!wardenUsername) return null;
    const str = String(wardenUsername).trim();
    const phoneMatch = str.match(/(\d{10,12})$/);
    const phone = phoneMatch ? phoneMatch[1] : '';
    let name = phone ? str.slice(0, str.lastIndexOf(phone)).replace(/[_\s-]+$/, '').trim() : str;
    name = name.replace(/_+/g, ' ').trim();
    return { name, phone };
}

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

export const SHORT_LEAVE_REASONS = [
    "Market / Personal Shopping",
    "Doctor / Clinic / Medical Checkup",
    "Library / Study Material / Books",
    "Coaching / Class / Project Work",
    "Bank / ATM / Official Document Work",
    "Family Meet (Local)",
    "Emergency / Urgent Work",
    "Other (Please Specify)"
];

export const formatGateDisplayName = (gate?: string | null): string => {
    if (typeof window !== 'undefined') {
        const active = localStorage.getItem('activeGateName');
        if (active && (!gate || gate === 'Not Checked Out Yet' || /^main\s*gate$/i.test(gate))) {
            return active;
        }
    }
    if (!gate || gate === 'Not Checked Out Yet') return 'GATE-1';
    const trimmed = gate.trim();
    if (/^main\s*gate$/i.test(trimmed)) {
        return 'GATE-1';
    }
    return trimmed;
};
