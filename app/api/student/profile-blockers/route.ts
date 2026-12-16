import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/dbAdapter";
import { isErpField, validateErpId } from "@/lib/erpValidation";
import { canAccessStudent, getAuthSession, isPrivilegedSession } from "@/lib/authSession";
import { formatDateDDMMYYYY } from "@/lib/dateFormat";

export const dynamic = "force-dynamic";

/**
 * GET - Check which enforced fields still need student confirmation/update.
 *
 * DESIGN:
 *   • Active enforcement rule for student's hostel dictates mandatory fields.
 *   • If displayMode === 'on-first-incomplete': ONLY block if student is actually missing data.
 *   • If displayMode === 'on-next-login' or 'on-login':
 *       - If student has completed THIS active enforcement cycle (progressRecord.isCompleted === true and
 *         (!enforcement.updatedAt || new Date(progressRecord.completedAt) >= new Date(enforcement.updatedAt))):
 *           NOT a blocker if skipCompleted !== false.
 *       - Otherwise: It IS a blocker. The student will be prompted to confirm/update their details.
 *   • If durationDays is configured and the enforcement period has expired: Do not block.
 */
export async function GET(request: NextRequest) {
    try {
        const { searchParams } = new URL(request.url);
        const studentId = searchParams.get("studentId")?.trim() || "";
        const registrationId = searchParams.get("registrationId")?.trim() || "";
        const email = searchParams.get("email")?.trim().toLowerCase() || "";

        if (!studentId && !registrationId && !email) {
            return NextResponse.json(
                { error: "studentId, registrationId, or email is required" },
                { status: 400 }
            );
        }

        // Fetch student strictly by internal DB ID, Student Registration ID, or Student Email ID (never Firebase UID)
        let student = studentId ? await db.students.getById(studentId) : null;
        if (!student && registrationId) {
            student = await db.students.findOne({ registrationId });
        }
        if (!student && email) {
            student = await db.students.findOne({ email });
        }

        if (!student) {
            return NextResponse.json(
                { error: "Student not found" },
                { status: 404 }
            );
        }

        const session = getAuthSession(request);
        const isPrivileged = isPrivilegedSession(session) || session?.role === "warden";

        // Prevent cross-student tampering if another authenticated student's session is active
        if (session && session.role === "student" && !canAccessStudent(session, student)) {
            return NextResponse.json({ error: "You are not authorized to view this profile" }, { status: 403 });
        }

        // Fetch active enforcement rules for this student's hostel
        const studentHostel = (student.hostelName || "").trim();
        if (!studentHostel) {
            return NextResponse.json({
                hasBlockers: false,
                missingFields: [],
                enforcement: null,
                message: "Student does not have a hostel assigned",
            });
        }

        const rules = await db.fieldEnforcement.find({
            hostelName: { $regex: `^${studentHostel}$`, $options: 'i' },
        });

        const enforcement = rules.find((r: any) => r.isActive && (r.hostelName || "").toLowerCase().trim() === studentHostel.toLowerCase());

        if (!enforcement || !Array.isArray(enforcement.enforcedFields) || enforcement.enforcedFields.length === 0) {
            return NextResponse.json({
                hasBlockers: false,
                missingFields: [],
                enforcement: null,
                message: `No active field enforcement for hostel: "${studentHostel}"`,
            });
        }

        // Check global duration (in days) if specified
        if (enforcement.durationDays && enforcement.durationDays > 0 && enforcement.updatedAt) {
            const ruleTime = new Date(enforcement.updatedAt).getTime();
            const durationMs = enforcement.durationDays * 24 * 60 * 60 * 1000;
            if (Date.now() - ruleTime > durationMs) {
                return NextResponse.json({
                    hasBlockers: false,
                    missingFields: [],
                    enforcement: null,
                    message: "Enforcement duration has expired",
                });
            }
        }

        // Fetch this student's field completion progress strictly by internal studentId (never firebaseUID)
        const strId = (student._id || student.id || "").toString().trim();
        let progress = await db.studentFieldProgress.find({ studentId: strId, hostelName: studentHostel });
        if (!progress || progress.length === 0) {
            progress = await db.studentFieldProgress.find({ studentId: strId });
        }
        progress = Array.isArray(progress)
            ? progress.filter((p: any) => (p.studentId || "").toString().trim() === strId)
            : [];

        const enabledFields = enforcement.enforcedFields.filter((f: any) => f.isEnabled !== false);
        const missingFields: any[] = [];
        const ruleUpdatedAt = enforcement.updatedAt ? new Date(enforcement.updatedAt).getTime() : 0;

        const isGuestAccount = Boolean(
            student.registrationId?.toUpperCase().startsWith("GUEST") ||
            (student as any).role === "admin" ||
            (student as any).isAdmin
        );

        const getProfileValue = (field: any) => {
            const fieldId = (field.fieldId || field.id || field.key || "").toString();
            const directCandidates = [
                (student as any)[fieldId],
                (student as any)[fieldId.toLowerCase()],
                (student as any)[fieldId.toUpperCase()],
                (student as any)[field.fieldLabel],
                (student as any)[(field.fieldLabel || "").toLowerCase()],
                (student as any).dynamicFields?.[fieldId],
                (student as any).dynamicFields?.[fieldId.toLowerCase()],
                (student as any).dynamicFields?.[fieldId.toUpperCase()],
                (student as any).dynamicFields?.[(field.fieldLabel || "").toLowerCase()],
                (student as any).dynamicFields?.[(field.fieldLabel || "").toUpperCase()],
            ];
            const isDateField = fieldId === "dob" || fieldId === "joiningDate" || fieldId.toLowerCase().includes("date");
            for (const candidate of directCandidates) {
                if (candidate instanceof Date && !isNaN(candidate.getTime())) {
                    return formatDateDDMMYYYY(candidate);
                }
                if (candidate !== undefined && candidate !== null && String(candidate).trim() !== "") {
                    if (isDateField) {
                        const formatted = formatDateDDMMYYYY(candidate);
                        if (formatted) return formatted;
                    }
                    return candidate;
                }
            }
            return "";
        };

        for (const field of enabledFields) {
            // ⚡ 1. CHECK SEMESTER-LEVEL TARGETING
            const fieldTargetSemesters = field.targetSemesters || (enforcement as any).targetSemesters;
            if (Array.isArray(fieldTargetSemesters) && fieldTargetSemesters.length > 0) {
                const sSem = (student.semester || "").toString().trim().toUpperCase();
                const semMatches = fieldTargetSemesters.some((ts: string) => {
                    const cleanTs = ts.toString().trim().toUpperCase();
                    if (!cleanTs || cleanTs === "ALL") return true;
                    const sDigit = sSem.match(/\d+/)?.[0];
                    const tDigit = cleanTs.match(/\d+/)?.[0];
                    if (sDigit && tDigit) return sDigit === tDigit;
                    return sSem === cleanTs || sSem.includes(cleanTs) || cleanTs.includes(sSem);
                });
                if (!semMatches) {
                    continue; // Student's semester is not targeted
                }
            }

            // ⚡ 1.5 CHECK EXCLUDED / DEACTIVATED STUDENTS
            const fieldExcludedStudentIds = field.excludedStudentIds || (enforcement as any).excludedStudentIds;
            if (Array.isArray(fieldExcludedStudentIds) && fieldExcludedStudentIds.length > 0) {
                const sId = (student._id || student.id || "").toString().trim();
                const regId = (student.registrationId || "").toString().trim().toUpperCase();
                const studentEmail = (student.email || "").toString().trim().toLowerCase();
                const isExcluded = fieldExcludedStudentIds.some((targetId: string) => {
                    const clean = (targetId || "").toString().trim();
                    return clean === sId || (regId && clean.toUpperCase() === regId) || (studentEmail && clean.toLowerCase() === studentEmail);
                });
                if (isExcluded) {
                    continue; // Student was specifically deactivated / excluded by admin
                }
            }

            // ⚡ 2. CHECK STUDENT-WISE TARGETING
            const fieldTargetStudentIds = field.targetStudentIds || (enforcement as any).targetStudentIds;
            let isExplicitlyTargeted = false;
            if (Array.isArray(fieldTargetStudentIds) && fieldTargetStudentIds.length > 0) {
                const sId = (student._id || student.id || "").toString().trim();
                const regId = (student.registrationId || "").toString().trim().toUpperCase();
                const studentEmail = (student.email || "").toString().trim().toLowerCase();
                const studentMatches = fieldTargetStudentIds.some((targetId: string) => {
                    const clean = (targetId || "").toString().trim();
                    return clean === sId || (regId && clean.toUpperCase() === regId) || (studentEmail && clean.toLowerCase() === studentEmail);
                });
                if (!studentMatches) {
                    continue; // Student is not specifically targeted
                }
                isExplicitlyTargeted = true;
            }

            // GUEST / Admin accounts bypass generic hostel-wide rules, but ARE enforced when explicitly selected by admin
            if (isGuestAccount && !isExplicitlyTargeted) {
                continue;
            }
            const progressRecord: any = progress.find(
                (p: any) => p.fieldId === field.fieldId
            );

            // If admin explicitly exempted/deactivated this student for this field, skip
            if (progressRecord?.exemptedByAdmin) {
                continue;
            }

            // Check if student profile already has a value saved
            const profileVal = getProfileValue(field);
            const isErp = isErpField(field.fieldId, field.fieldLabel);
            const erpValid = isErp ? validateErpId(String(profileVal || ""), student.collegeName || (student as any).college).isValid : true;
            const hasValueInProfile = profileVal !== null && profileVal !== undefined && String(profileVal).trim() !== "" && (!isErp || erpValid);

            const isProgressCompleted = !!progressRecord?.isCompleted;
            const progressCompletedAt = progressRecord?.completedAt ? new Date(progressRecord.completedAt).getTime() : 0;

            // Verified completion for this cycle (completed on/after the rule was configured/applied)
            const isCompletedInCurrentCycle = isProgressCompleted && (ruleUpdatedAt === 0 || progressCompletedAt >= (ruleUpdatedAt - 10000)) && (!isErp || erpValid);

            // Check field-level durationDays if specified
            if (field.durationDays && field.durationDays > 0 && ruleUpdatedAt > 0) {
                const durationMs = field.durationDays * 24 * 60 * 60 * 1000;
                if (Date.now() - ruleUpdatedAt > durationMs) {
                    continue; // Skip this field as its duration has elapsed
                }
            }

            let isBlocker = false;

            if (field.displayMode === "on-first-incomplete") {
                // Only block if value is genuinely missing/blank in profile
                isBlocker = !hasValueInProfile;
            } else if (field.skipCompleted === false) {
                // Admin wants this re-submitted on every login
                isBlocker = true;
            } else {
                // on-next-login or on-login: Block if student hasn't completed in this cycle
                isBlocker = !isCompletedInCurrentCycle;
            }

            if (isBlocker) {
                missingFields.push({
                    fieldId: field.fieldId,
                    fieldLabel: field.fieldLabel,
                    displayMode: field.displayMode || "on-next-login",
                    durationDays: field.durationDays,
                    order: field.order || 0,
                    currentValue: profileVal !== null && profileVal !== undefined && String(profileVal).trim() !== "" ? String(profileVal) : "",
                    isExplicitlyTargeted,
                });
            }
        }

        missingFields.sort((a, b) => a.order - b.order);

        return NextResponse.json({
            hasBlockers: missingFields.length > 0,
            missingFields,
            enforcement: {
                _id: enforcement._id,
                hostelName: enforcement.hostelName,
                notificationPriority: enforcement.notificationPriority || "normal",
                successMessage: enforcement.successMessage || "All required fields have been completed! Thank you.",
                autoCloseNotification: enforcement.autoCloseNotification ?? true,
            },
            debug: {
                hostelMatched: enforcement.hostelName,
                totalFields: enabledFields.length,
                progressCount: progress.length,
                missingCount: missingFields.length,
            },
        });

    } catch (error: any) {
        console.error("Error checking profile blockers:", error);
        return NextResponse.json(
            { error: error.message || "Failed to check profile blockers" },
            { status: 500 }
        );
    }
}
