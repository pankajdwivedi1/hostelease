import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/dbAdapter";
import { createCachedResponse } from "@/lib/cacheHelper";

export const dynamic = "force-dynamic";

// GET all field enforcement rules or for a specific hostel
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const hostelName = searchParams.get("hostelName");

    let filter: any = {};
    if (hostelName) {
      filter.hostelName = { $regex: `^${hostelName.trim()}$` };
    }

    const enforcementRules = await db.fieldEnforcement.find(filter);

    return createCachedResponse({
      success: true,
      data: enforcementRules,
    }, request, 30);
  } catch (error: any) {
    console.error("Error fetching field enforcement rules:", error);
    return NextResponse.json(
      { error: error.message || "Failed to fetch field enforcement rules" },
      { status: 500 }
    );
  }
}

// Helper: detect whether an enforced field represents the student profile photo / live selfie
function isProfilePhotoEnforcedField(field: any): boolean {
  const id = String(field?.fieldId || "").trim().toLowerCase();
  const label = String(field?.fieldLabel || "").trim().toLowerCase();
  return id === "profilepicture" || label === "profile photo";
}

// Helper: surgically sync ONLY dynamicFields.requiresFaceRecapture without touching any other field
async function syncFaceRecaptureForStudents(studentIds: string[], requiresFaceRecapture: boolean) {
  const uniqueIds = Array.from(new Set((studentIds || []).map((id) => String(id || "").trim()).filter(Boolean)));
  for (const id of uniqueIds) {
    try {
      const student = await db.students.getById(id);
      if (!student) continue;

      const dynamicFields =
        typeof student.dynamicFields === "object" && student.dynamicFields !== null
          ? { ...student.dynamicFields }
          : {};

      dynamicFields.requiresFaceRecapture = !!requiresFaceRecapture;
      if (dynamicFields.dynamicFields && typeof dynamicFields.dynamicFields === "object") {
        dynamicFields.dynamicFields = {
          ...dynamicFields.dynamicFields,
          requiresFaceRecapture: !!requiresFaceRecapture,
        };
      }

      await db.students.update(id, {
        dynamicFields,
        updatedAt: new Date().toISOString(),
      });
    } catch (err) {
      console.warn(`[FieldEnforcement API] Failed to sync requiresFaceRecapture for student ${id}:`, err);
    }
  }
}

// Helper: resolve target student IDs for a rule's profile photo field
async function resolvePhotoEnforcementTargetIds(
  hostelName: string,
  enforcedFields: any[],
  ruleTargetStudentIds?: any[],
  ruleTargetSemesters?: any[],
  ruleExcludedStudentIds?: any[]
): Promise<string[]> {
  const photoField = (enforcedFields || []).find(isProfilePhotoEnforcedField);
  if (!photoField) return [];

  const excludedSet = new Set(
    [
      ...(Array.isArray(ruleExcludedStudentIds) ? ruleExcludedStudentIds : []),
      ...(Array.isArray(photoField.excludedStudentIds) ? photoField.excludedStudentIds : []),
    ]
      .map((id) => String(id || "").trim())
      .filter(Boolean)
  );

  const explicitTargets = Array.isArray(photoField.targetStudentIds) && photoField.targetStudentIds.length > 0
    ? photoField.targetStudentIds
    : (Array.isArray(ruleTargetStudentIds) ? ruleTargetStudentIds : []);

  if (explicitTargets.length > 0) {
    return Array.from(
      new Set(
        explicitTargets
          .map((id) => String(id || "").trim())
          .filter((id) => id && !excludedSet.has(id))
      )
    );
  }

  const targetSemesters = Array.isArray(photoField.targetSemesters) && photoField.targetSemesters.length > 0
    ? photoField.targetSemesters.map((s: any) => String(s).trim())
    : (Array.isArray(ruleTargetSemesters) ? ruleTargetSemesters.map((s: any) => String(s).trim()) : []);

  const students = await db.students.list({ hostelName });
  const ids: string[] = [];
  for (const s of students || []) {
    if (!s) continue;
    const sId = String(s._id || s.id || "").trim();
    if (!sId || excludedSet.has(sId)) continue;
    if (targetSemesters.length > 0) {
      const sSem = String(s.semester || s.dynamicFields?.semester || s.dynamicFields?.Semester || "").trim();
      if (!targetSemesters.includes(sSem)) continue;
    }
    ids.push(sId);
  }
  return ids;
}

// Helper to deactivate enforcement for specific students
async function deactivateStudentsEnforcement(hostelList: string[], studentIds: string[]) {
  const cleanStudentIds = (studentIds || []).map(id => String(id).trim()).filter(Boolean);
  if (cleanStudentIds.length === 0) {
    return { success: false, error: "studentIds array must not be empty" };
  }

  // Determine target hostels
  let targetHostels = (hostelList || []).map(h => String(h).trim()).filter(Boolean);
  if (targetHostels.length === 0) {
    const activeRules = await db.fieldEnforcement.find({ isActive: true });
    targetHostels = (activeRules || []).map((r: any) => r.hostelName).filter(Boolean);
  }

  if (targetHostels.length === 0) {
    const allRules = await db.fieldEnforcement.find({});
    targetHostels = (allRules || []).filter((r: any) => {
      const ids = Array.isArray(r.targetStudentIds) ? r.targetStudentIds : [];
      return ids.some((id: string) => cleanStudentIds.includes(String(id)));
    }).map((r: any) => r.hostelName).filter(Boolean);
  }

  console.log(`[FieldEnforcement API] Deactivating ${cleanStudentIds.length} students across hostels:`, targetHostels);

  const updatedRules = [];
  const studentsToClearFaceRecapture = new Set<string>();

  for (const hostel of targetHostels) {
    const rules = await db.fieldEnforcement.find({
      hostelName: { $regex: `^${hostel.trim()}$` }
    });
    const rule = rules && rules.length > 0 ? rules[0] : null;
    if (!rule) continue;

    if (Array.isArray(rule.enforcedFields) && rule.enforcedFields.some(isProfilePhotoEnforcedField)) {
      for (const sId of cleanStudentIds) {
        studentsToClearFaceRecapture.add(sId);
      }
    }

    const currentRuleTargets = Array.isArray(rule.targetStudentIds) ? rule.targetStudentIds.map(String) : [];
    const hadSpecificRuleTargets = currentRuleTargets.length > 0;
    const updatedRuleTargets = currentRuleTargets.filter(id => !cleanStudentIds.includes(id));

    const currentRuleExclusions = Array.isArray(rule.excludedStudentIds) ? rule.excludedStudentIds.map(String) : [];
    const updatedRuleExclusions = Array.from(new Set([...currentRuleExclusions, ...cleanStudentIds]));

    const updatedFields = (rule.enforcedFields || []).map((f: any) => {
      const fieldTargets = Array.isArray(f.targetStudentIds) ? f.targetStudentIds.map(String) : [];
      const newFieldTargets = fieldTargets.filter(id => !cleanStudentIds.includes(id));

      const fieldExclusions = Array.isArray(f.excludedStudentIds) ? f.excludedStudentIds.map(String) : [];
      const newFieldExclusions = Array.from(new Set([...fieldExclusions, ...cleanStudentIds]));

      return {
        ...f,
        targetStudentIds: newFieldTargets,
        excludedStudentIds: newFieldExclusions,
      };
    });

    let isActive = rule.isActive;
    const anyFieldHasTargets = updatedFields.some((f: any) => Array.isArray(f.targetStudentIds) && f.targetStudentIds.length > 0);
    if (hadSpecificRuleTargets && updatedRuleTargets.length === 0 && !anyFieldHasTargets) {
      isActive = false;
    }

    const updated = await db.fieldEnforcement.findOneAndUpdate(
      { hostelName: rule.hostelName },
      {
        $set: {
          targetStudentIds: updatedRuleTargets,
          excludedStudentIds: updatedRuleExclusions,
          enforcedFields: updatedFields,
          isActive,
          updatedAt: new Date(),
        }
      },
      { new: true }
    );
    updatedRules.push(updated);

    // Mark studentFieldProgress as completed/exempted
    for (const studentId of cleanStudentIds) {
      for (const f of rule.enforcedFields || []) {
        try {
          await db.studentFieldProgress.upsert({
            studentId,
            hostelName: rule.hostelName,
            fieldId: f.fieldId,
            fieldLabel: f.fieldLabel || f.fieldId,
            isCompleted: true,
            completedAt: new Date(),
          });
        } catch (progErr) {
          console.warn("[FieldEnforcement API] Error updating studentFieldProgress on deactivation:", progErr);
        }
      }
    }
  }

  // Sync Biometric Audit & Gatepass flag off for students deactivated from a photo enforcement rule
  if (studentsToClearFaceRecapture.size > 0) {
    await syncFaceRecaptureForStudents(Array.from(studentsToClearFaceRecapture), false);
  }

  // Clear any pending enforcement notifications for deactivated students
  try {
    for (const sId of cleanStudentIds) {
      await db.notifications.deleteMany({
        targetStudentId: sId,
        message: { $regex: "Please update your", $options: "i" }
      });
    }
  } catch (notifErr) {
    console.warn("[FieldEnforcement API] Error clearing notifications:", notifErr);
  }

  return {
    success: true,
    message: `Enforcement deactivated for ${cleanStudentIds.length} student(s) successfully`,
    data: updatedRules,
  };
}

// POST - Create or update field enforcement rules for a hostel
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    // Check if this is a request to deactivate enforcement for specific students
    if (body.action === "deactivateStudents") {
      const studentIds = body.studentIds || (body.studentId ? [body.studentId] : []);
      const hostelList = body.hostelNames || (body.hostelName ? [body.hostelName] : []);
      const result = await deactivateStudentsEnforcement(hostelList, studentIds);
      if (!result.success) {
        return NextResponse.json({ error: result.error || "Failed to deactivate students" }, { status: 400 });
      }
      return NextResponse.json(result);
    }

    const {
      hostelName,
      enforcedFields,
      isActive,
      notificationPriority,
      successMessage,
      autoCloseNotification,
      targetSemesters,
      targetStudentIds,
      excludedStudentIds,
    } = body;

    if (!hostelName) {
      return NextResponse.json(
        { error: "hostelName is required" },
        { status: 400 }
      );
    }

    if (!enforcedFields || !Array.isArray(enforcedFields)) {
      return NextResponse.json(
        { error: "enforcedFields must be an array" },
        { status: 400 }
      );
    }

    const normalizedHostelName = hostelName.trim();

    const sortedFields = enforcedFields.map((f: any) => ({
      ...f,
      targetSemesters: Array.isArray(f.targetSemesters) ? f.targetSemesters : (Array.isArray(targetSemesters) ? targetSemesters : []),
      targetStudentIds: Array.isArray(f.targetStudentIds) ? f.targetStudentIds : (Array.isArray(targetStudentIds) ? targetStudentIds : []),
      excludedStudentIds: Array.isArray(f.excludedStudentIds) ? f.excludedStudentIds : (Array.isArray(excludedStudentIds) ? excludedStudentIds : []),
    })).sort(
      (a: any, b: any) => (a.order || 0) - (b.order || 0)
    );

    const updateData = {
      hostelName: normalizedHostelName,
      enforcedFields: sortedFields,
      isActive: isActive ?? false,
      notificationPriority: notificationPriority || "normal",
      successMessage: successMessage || "All required fields have been completed! Thank you.",
      autoCloseNotification: autoCloseNotification ?? true,
      targetSemesters: Array.isArray(targetSemesters) ? targetSemesters : [],
      targetStudentIds: Array.isArray(targetStudentIds) ? targetStudentIds : [],
      excludedStudentIds: Array.isArray(excludedStudentIds) ? excludedStudentIds : [],
      updatedAt: new Date(),
    };

    console.log(`[FieldEnforcement API] Saving rules for ${normalizedHostelName}...`);
    const enforcement = await db.fieldEnforcement.findOneAndUpdate(
      { hostelName: { $regex: `^${normalizedHostelName}$` } },
      { $set: updateData },
      { upsert: true, new: true }
    );
    console.log(`[FieldEnforcement API] Success for ${normalizedHostelName}`);

    // If active rules are applied, reset progress records for this hostel so all students get prompted
    if (isActive && sortedFields.length > 0) {
      try {
        if (Array.isArray(targetStudentIds) && targetStudentIds.length > 0) {
          await db.studentFieldProgress.deleteMany({
            hostelName: normalizedHostelName,
            studentId: { $in: targetStudentIds }
          });
          console.log(`[FieldEnforcement API] Cleared old progress for ${targetStudentIds.length} targeted students in ${normalizedHostelName}`);
        } else {
          await db.studentFieldProgress.deleteMany({ hostelName: normalizedHostelName });
          console.log(`[FieldEnforcement API] Cleared old progress for ${normalizedHostelName}`);
        }
      } catch (delErr) {
        console.warn("[FieldEnforcement API] Could not clear old studentFieldProgress:", delErr);
      }

      // 🔄 Sync Biometric Audit & Gatepass: when Profile Photo is enforced, flag requiresFaceRecapture = true
      if (sortedFields.some(isProfilePhotoEnforcedField)) {
        try {
          const photoTargetIds = await resolvePhotoEnforcementTargetIds(
            normalizedHostelName,
            sortedFields,
            targetStudentIds,
            targetSemesters,
            excludedStudentIds
          );
          if (photoTargetIds.length > 0) {
            await syncFaceRecaptureForStudents(photoTargetIds, true);
            console.log(`[FieldEnforcement API] Synced requiresFaceRecapture=true for ${photoTargetIds.length} student(s) in ${normalizedHostelName}`);
          }
        } catch (syncErr) {
          console.warn("[FieldEnforcement API] Could not sync requiresFaceRecapture on POST:", syncErr);
        }
      }

      // ⚡ INSTANT PUSH NOTIFICATION DISPATCH (Lock Screen Banner + Live Dashboard Modal)
      (async () => {
        try {
          const { sendPushNotification } = await import("@/lib/pushNotification");
          const fieldNames = sortedFields.map((f: any) => f.fieldLabel || f.fieldId).join(", ");
          const pushTitle = "⚠️ Profile Update Required";
          const pushBody = `Admin has enforced: ${fieldNames}. Tap here to update your student profile.`;
          const payload = {
            title: pushTitle,
            body: pushBody,
            url: "/",
            tag: `enforcement_${Date.now()}`
          };

          if (Array.isArray(targetStudentIds) && targetStudentIds.length > 0) {
            for (const sId of targetStudentIds) {
              if (!sId) continue;
              const std = await db.students.getById(sId).catch(() => null);
              const pushId = std?._id || std?.id || sId;
              sendPushNotification(String(pushId), "student", "studentFieldEnforcement", payload).catch(err => {
                console.warn(`[FieldEnforcement Push] Failed for student ${pushId}:`, err.message);
              });
              if (std?.phoneNumber) {
                sendPushNotification(String(std.phoneNumber), "student", "studentFieldEnforcement", payload).catch(() => {});
              }
            }
          } else {
            const students = await db.students.list({ hostelName: normalizedHostelName });
            const targetSems = Array.isArray(targetSemesters) && targetSemesters.length > 0 ? targetSemesters.map(String) : [];

            for (const s of (students || [])) {
              if (!s) continue;
              const sId = s._id || s.id;
              if (!sId) continue;

              if (targetSems.length > 0) {
                const sSem = String(s.semester || s.dynamicFields?.semester || s.dynamicFields?.Semester || "").trim();
                if (!targetSems.includes(sSem)) continue;
              }

              sendPushNotification(String(sId), "student", "studentFieldEnforcement", payload).catch(err => {
                console.warn(`[FieldEnforcement Push] Failed for student ${sId}:`, err.message);
              });
              if (s.phoneNumber) {
                sendPushNotification(String(s.phoneNumber), "student", "studentFieldEnforcement", payload).catch(() => {});
              }
            }
          }
        } catch (pushErr: any) {
          console.warn("[FieldEnforcement API] Error sending push notification:", pushErr.message);
        }
      })();
    }

    return NextResponse.json({
      success: true,
      data: enforcement,
    });
  } catch (error: any) {
    console.error("[FieldEnforcement API] CRITICAL ERROR:", error);
    return NextResponse.json(
      { error: error.message || "Failed to save field enforcement rules" },
      { status: 500 }
    );
  }
}

// PUT - Update specific hostel enforcement rules
export async function PUT(request: NextRequest) {
  try {
    const body = await request.json();
    const { hostelName, ...updateData } = body;

    const normalizedHostelName = hostelName.trim();
    // Sort fields by order if enforcedFields is provided
    if (updateData.enforcedFields && Array.isArray(updateData.enforcedFields)) {
      updateData.enforcedFields = updateData.enforcedFields.sort(
        (a: any, b: any) => (a.order || 0) - (b.order || 0)
      );
    }

    const existingRules = await db.fieldEnforcement.find({
      hostelName: { $regex: `^${normalizedHostelName}$` }
    });
    const existingRule = existingRules && existingRules.length > 0 ? existingRules[0] : null;

    const enforcement = await db.fieldEnforcement.findOneAndUpdate(
      { hostelName: { $regex: `^${normalizedHostelName}$` } },
      { $set: updateData },
      { new: true }
    );

    if (!enforcement) {
      return NextResponse.json(
        { error: "Hostel enforcement rules not found" },
        { status: 404 }
      );
    }

    // 🔄 Sync Biometric Audit & Gatepass flag on rule updates
    try {
      const effectiveFields = Array.isArray(enforcement.enforcedFields) ? enforcement.enforcedFields : [];
      const hasPhotoFieldNow = effectiveFields.some(isProfilePhotoEnforcedField);
      if (enforcement.isActive && hasPhotoFieldNow) {
        const photoTargetIds = await resolvePhotoEnforcementTargetIds(
          normalizedHostelName,
          effectiveFields,
          enforcement.targetStudentIds,
          enforcement.targetSemesters,
          enforcement.excludedStudentIds
        );
        if (photoTargetIds.length > 0) {
          await syncFaceRecaptureForStudents(photoTargetIds, true);
        }
      } else if (
        existingRule &&
        Array.isArray(existingRule.enforcedFields) &&
        existingRule.enforcedFields.some(isProfilePhotoEnforcedField) &&
        (updateData.isActive === false || !hasPhotoFieldNow)
      ) {
        const clearTargetIds = await resolvePhotoEnforcementTargetIds(
          normalizedHostelName,
          existingRule.enforcedFields,
          existingRule.targetStudentIds,
          existingRule.targetSemesters,
          existingRule.excludedStudentIds
        );
        if (clearTargetIds.length > 0) {
          await syncFaceRecaptureForStudents(clearTargetIds, false);
        }
      }
    } catch (syncErr) {
      console.warn("[FieldEnforcement API PUT] Could not sync requiresFaceRecapture:", syncErr);
    }

    if (updateData.isActive && Array.isArray(updateData.enforcedFields) && updateData.enforcedFields.length > 0) {
      (async () => {
        try {
          const { sendPushNotification } = await import("@/lib/pushNotification");
          const fieldNames = updateData.enforcedFields.map((f: any) => f.fieldLabel || f.fieldId).join(", ");
          const pushTitle = "⚠️ Profile Update Required";
          const pushBody = `Admin has enforced: ${fieldNames}. Tap here to update your student profile.`;
          const payload = {
            title: pushTitle,
            body: pushBody,
            url: "/",
            tag: `enforcement_${Date.now()}`
          };

          const targetStudentIds = updateData.targetStudentIds;
          if (Array.isArray(targetStudentIds) && targetStudentIds.length > 0) {
            for (const sId of targetStudentIds) {
              if (!sId) continue;
              const std = await db.students.getById(sId).catch(() => null);
              const pushId = std?._id || std?.id || sId;
              sendPushNotification(String(pushId), "student", "studentFieldEnforcement", payload).catch(() => {});
              if (std?.phoneNumber) {
                sendPushNotification(String(std.phoneNumber), "student", "studentFieldEnforcement", payload).catch(() => {});
              }
            }
          } else {
            const students = await db.students.list({ hostelName: normalizedHostelName });
            for (const s of (students || [])) {
              if (!s) continue;
              const sId = s._id || s.id;
              if (sId) {
                sendPushNotification(String(sId), "student", "studentFieldEnforcement", payload).catch(() => {});
              }
              if (s.phoneNumber) {
                sendPushNotification(String(s.phoneNumber), "student", "studentFieldEnforcement", payload).catch(() => {});
              }
            }
          }
        } catch (pushErr: any) {
          console.warn("[FieldEnforcement API PUT] Error sending push notification:", pushErr.message);
        }
      })();
    }

    return NextResponse.json({
      success: true,
      data: enforcement,
    });
  } catch (error: any) {
    console.error("Error updating field enforcement rules:", error);
    return NextResponse.json(
      { error: error.message || "Failed to update field enforcement rules" },
      { status: 500 }
    );
  }
}

// DELETE - Delete field enforcement rules for a hostel
export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const hostelName = searchParams.get("hostelName");

    if (!hostelName) {
      return NextResponse.json(
        { error: "hostelName is required" },
        { status: 400 }
      );
    }

    const normalizedHostelName = hostelName.trim();
    const result = await db.fieldEnforcement.findOneAndDelete({
      hostelName: { $regex: `^${normalizedHostelName}$` }
    });

    if (!result) {
      return NextResponse.json(
        { error: "Hostel enforcement rules not found" },
        { status: 404 }
      );
    }

    // 🔄 Clear synced requiresFaceRecapture when deleting a hostel rule that enforced Profile Photo
    if (Array.isArray(result.enforcedFields) && result.enforcedFields.some(isProfilePhotoEnforcedField)) {
      try {
        const clearTargetIds = await resolvePhotoEnforcementTargetIds(
          normalizedHostelName,
          result.enforcedFields,
          result.targetStudentIds,
          result.targetSemesters,
          result.excludedStudentIds
        );
        if (clearTargetIds.length > 0) {
          await syncFaceRecaptureForStudents(clearTargetIds, false);
        }
      } catch (syncErr) {
        console.warn("[FieldEnforcement API DELETE] Could not clear requiresFaceRecapture:", syncErr);
      }
    }

    return NextResponse.json({
      success: true,
      message: "Field enforcement rules deleted successfully",
    });
  } catch (error: any) {
    console.error("Error deleting field enforcement rules:", error);
    return NextResponse.json(
      { error: error.message || "Failed to delete field enforcement rules" },
      { status: 500 }
    );
  }
}

// PATCH - Deactivate enforcement for specific student(s)
export async function PATCH(request: NextRequest) {
  try {
    const body = await request.json();
    const studentIds = body.studentIds || (body.studentId ? [body.studentId] : []);
    const hostelList = body.hostelNames || (body.hostelName ? [body.hostelName] : []);

    const result = await deactivateStudentsEnforcement(hostelList, studentIds);
    if (!result.success) {
      return NextResponse.json({ error: result.error || "Failed to deactivate students" }, { status: 400 });
    }
    return NextResponse.json(result);
  } catch (error: any) {
    console.error("[FieldEnforcement API PATCH] Error:", error);
    return NextResponse.json(
      { error: error.message || "Failed to deactivate students" },
      { status: 500 }
    );
  }
}


