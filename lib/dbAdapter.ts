import crypto from 'crypto';
import { getCurrentTenantId } from './tenant';
import { prisma } from './prisma';
import { getSupabaseAdmin } from '@/lib/supabaseServer';

export const supabase = getSupabaseAdmin();

// ⚡ PRISMA MODEL FILTERS (Sanitizes data to prevent relationship/read-only write errors)
const filterStudentForPrisma = (raw: any, isUpdate = false) => {
    const data = raw?.$set ? { ...raw, ...raw.$set } : (raw || {});
    const studentFields = [
        'id', 'tenantId', 'firebaseUid', 'name', 'email', 'phoneNumber',
        'hostelName', 'roomNumber', 'dob', 'category', 'profilePicture',
        'studentStatus', 'fatherName', 'fatherNumber', 'motherName', 'motherNumber',
        'permanentAddress', 'homeState', 'erpInformation', 'erpId', 'joiningDate',
        'branch', 'collegeName', 'year', 'semester', 'section', 'floorNumber',
        'localGuardianAddress', 'localGuardianPhoneNumber', 'deviceId',
        'registrationId', 'isProfileLocked', 'faceDescriptor', 'faceDescriptor512', 'thumbImpressionId',
        'attendanceMode', 'deviceResetCount', 'lastCheckInLocation',
        'webAuthnCredentials', 'dynamicFields', 'deviceHistory', 'supabaseId',
        'authProvider', 'createdByErpId'
    ];
    const filtered: any = {};
    for (const key of studentFields) {
        if (data[key] !== undefined) {
            if ((key === 'dob' || key === 'joiningDate') && data[key]) {
                const d = new Date(data[key]);
                filtered[key] = isNaN(d.getTime()) ? null : d;
            } else {
                filtered[key] = data[key];
            }
        }
    }

    // Standardize firebaseUid alias for Prisma schema
    if (data.firebaseUID && !filtered.firebaseUid) {
        filtered.firebaseUid = data.firebaseUID;
    }

    // ⚡ FIX: Remove immutable/relational fields from update payload
    if (isUpdate) {
        delete filtered.tenantId;
        delete filtered.id;
        delete filtered.firebaseUID;
        delete filtered.supabaseId;
    }
    return filtered;
};

const filterAttendanceForPrisma = (data: any) => {
    const attendanceFields = [
        'id', 'tenantId', 'studentId', 'firebaseUid', 'name', 'hostelName',
        'roomNumber', 'date', 'timestamp', 'istTime', 'istDate', 'location',
        'deviceId', 'status', 'faceMatchPercentage', 'faceMatchStatus',
        'flaggedPhotoUrl', 'needsReview', 'isTest', 'markedBy', 'faceScore', 'gps',
        'verificationMethod', 'verifiedBy', 'isWifiVerified'
    ];
    const filtered: any = {};
    for (const key of attendanceFields) {
        if (key === 'firebaseUid') {
            const uid = data.firebaseUid || data.firebaseUID || data.firebase_uid || data.studentId || "manual_override";
            filtered.firebaseUid = String(uid);
            continue;
        }
        if (data[key] !== undefined) {
            if (key === 'timestamp' && data[key]) {
                const d = new Date(data[key]);
                filtered[key] = isNaN(d.getTime()) ? null : d;
            } else {
                filtered[key] = data[key];
            }
        }
    }
    if (!filtered.firebaseUid) {
        filtered.firebaseUid = data.studentId || "manual_override";
    }
    return filtered;
};

const filterSettingsForPrisma = (data: any) => {
    const settingsFields = [
        'id', 'activeDatabaseSource', 'attendanceStartTime', 'attendanceEndTime',
        'adminPassword', 'wardenPassword', 'getpassPassword', 'hostelFeeAmount',
        'paymentInstructions', 'isPaymentEnabled', 'overlapRadius',
        'prioritizeAssignedHostel', 'hostelLocations', 'wardenAccounts',
        'registrationFieldsConfig', 'formBuilderConfig', 'universityBankDetails',
        'wifiWhitelist', 'hostelPrefixMap', 'enableManualAttendance', 'tenantId',
        'developerPassword', 'leaveApprovalMethod', 'notificationSettings',
        'enforceUniqueErpId', 'enforceUniquePhone', 'enforceUniqueEmail', 'enforceUniqueFace',
        'allowWardenAddStudent', 'allowDeanAddStudent', 'allowWardenEditProfile', 'allowDeanEditProfile',
        'allowWardenRemoveStudent', 'allowDeanRemoveStudent', 'allowBulkStudentUpdates', 'allowBulkPermissionManagement',
        'qrScanCooldownMinutes', 'allowEmergencyExitWithoutCooldown'
    ];
    const filtered: any = {};
    for (const key of settingsFields) {
        if (data[key] !== undefined) {
            filtered[key] = data[key];
        }
    }
    return filtered;
};

const filterGatePassForPrisma = (data: any) => {
    const gatePassFields = [
        'id', 'studentId', 'firebaseUid', 'studentName', 'hostelName', 'roomNumber',
        'registrationId', 'checkOutTime', 'checkOutIstTime', 'checkOutIstDate',
        'checkInTime', 'checkInIstTime', 'checkInIstDate', 'status',
        'durationMinutes', 'gateName', 'inGateName', 'qrTokenUsedOut', 'qrTokenUsedIn',
        'type', 'reason', 'destination', 'parentMobile', 'permissionId',
        'phoneNumber', 'tenantId'
    ];
    const filtered: any = {};
    for (const key of gatePassFields) {
        if (key === 'firebaseUid') {
            if (data.firebaseUid !== undefined || data.firebaseUID !== undefined || data.firebase_uid !== undefined) {
                filtered.firebaseUid = String(data.firebaseUid || data.firebaseUID || data.firebase_uid || "");
            }
            continue;
        }
        if (key === 'checkOutIstTime') {
            const val = data.checkOutIstTime || data.checkOutISTTime;
            if (val !== undefined) filtered.checkOutIstTime = val;
            continue;
        }
        if (key === 'checkOutIstDate') {
            const val = data.checkOutIstDate || data.checkOutISTDate;
            if (val !== undefined) filtered.checkOutIstDate = val;
            continue;
        }
        if (key === 'checkInIstTime') {
            const val = data.checkInIstTime || data.checkInISTTime;
            if (val !== undefined) filtered.checkInIstTime = val;
            continue;
        }
        if (key === 'checkInIstDate') {
            const val = data.checkInIstDate || data.checkInISTDate;
            if (val !== undefined) filtered.checkInIstDate = val;
            continue;
        }
        if (data[key] !== undefined) {
            if ((key === 'checkOutTime' || key === 'checkInTime') && data[key]) {
                const d = new Date(data[key]);
                filtered[key] = isNaN(d.getTime()) ? null : d;
            } else {
                filtered[key] = data[key];
            }
        }
    }
    // ⚡ GLOBAL INTEGRITY: Always guarantee clean type when provided
    if (filtered.type !== undefined) {
        if (filtered.type) {
            const rawT = String(filtered.type).toLowerCase().trim();
            if (rawT.includes('leave') || rawT === 'hleave' || rawT === 'home') {
                filtered.type = 'HOME-LEAVE';
            } else if (rawT.includes('outing') || rawT.includes('gate-pass') || rawT.includes('gatepass')) {
                filtered.type = 'outing';
            }
        } else {
            filtered.type = 'outing';
        }
    }
    return filtered;
};

const filterGatePassTokenForPrisma = (data: any) => {
    const fields = ['id', 'token', 'gateName', 'expiresAt', 'isUsed'];
    const filtered: any = {};
    for (const key of fields) {
        if (data[key] !== undefined) {
            if (key === 'expiresAt' && data[key]) {
                const d = new Date(data[key]);
                filtered[key] = isNaN(d.getTime()) ? null : d;
            } else {
                filtered[key] = data[key];
            }
        }
    }
    return filtered;
};

const filterHostelForPrisma = (data: any) => {
    const fields = [
        'id', 'name', 'totalRooms', 'wardenUsername', 'wardenPassword',
        'attendanceMode', 'tenantId', 'registrationFormat',
        'allowWardenAddStudent', 'allowWardenEditProfile', 'allowWardenRemoveStudent',
        'allowWardenNotification', 'allowStudentNotification'
    ];
    const filtered: any = {};
    for (const key of fields) {
        if (data[key] !== undefined) {
            filtered[key] = data[key];
        }
    }
    return filtered;
};

const filterPermissionForPrisma = (data: any) => {
    const fields = [
        'id', 'studentId', 'fromDateTime', 'toDateTime', 'reason', 'status',
        'wardenStatus', 'deanStatus', 'requestType', 'parentStatus', 'parentConsentUrl', 'isHidden'
    ];
    const filtered: any = {};
    for (const key of fields) {
        if (data[key] !== undefined) {
            if ((key === 'fromDateTime' || key === 'toDateTime') && data[key]) {
                const d = new Date(data[key]);
                filtered[key] = isNaN(d.getTime()) ? null : d;
            } else {
                filtered[key] = data[key];
            }
        }
    }
    // ⚡ PRESERVE ROLE INDEPENDENCE: Keep wardenStatus and deanStatus separate without auto-overwriting
    if (filtered.status === 'rejected') {
        if (!filtered.wardenStatus && !filtered.deanStatus) {
            filtered.wardenStatus = 'rejected';
            filtered.deanStatus = 'rejected';
        }
    }
    return filtered;
};

const filterTransactionForPrisma = (data: any) => {
    const fields = [
        'id', 'studentId', 'registrationId', 'utrNumber', 'amount',
        'paymentSource', 'screenshot', 'status', 'adminRemarks', 'verifiedAt',
        'reconciledViaCSV'
    ];
    const filtered: any = {};
    for (const key of fields) {
        if (data[key] !== undefined) {
            if (key === 'verifiedAt' && data[key]) {
                const d = new Date(data[key]);
                filtered[key] = isNaN(d.getTime()) ? null : d;
            } else {
                filtered[key] = data[key];
            }
        }
    }
    return filtered;
};

const filterNotificationForPrisma = (data: any) => {
    const rawData = data?.$set || data || {};
    const fields = [
        'id', 'tenantId', 'senderId', 'targetType', 'targetHostel', 'targetStudentId',
        'message', 'image', 'priority', 'expiresAt', 'acknowledgedBy'
    ];
    const filtered: any = {};
    for (const key of fields) {
        if (rawData[key] !== undefined) {
            if (key === 'expiresAt' && rawData[key]) {
                const d = new Date(rawData[key]);
                filtered[key] = isNaN(d.getTime()) ? null : d;
            } else {
                filtered[key] = rawData[key];
            }
        }
    }
    return filtered;
};

const filterFieldEnforcementForPrisma = (data: any) => {
    const fields = [
        'id', 'hostelName', 'enforcedFields', 'isActive', 'notificationPriority',
        'successMessage', 'autoCloseNotification', 'tenantId'
    ];
    const filtered: any = {};
    for (const key of fields) {
        if (data[key] !== undefined) {
            filtered[key] = data[key];
        }
    }
    return filtered;
};

const filterStudentFieldProgressForPrisma = (data: any) => {
    const fields = [
        'id', 'studentId', 'firebaseUid', 'hostelName', 'fieldId', 'fieldLabel',
        'isCompleted', 'completedAt', 'notificationId'
    ];
    const filtered: any = {};
    for (const key of fields) {
        if (data[key] !== undefined) {
            if (key === 'completedAt' && data[key]) {
                const d = new Date(data[key]);
                filtered[key] = isNaN(d.getTime()) ? null : d;
            } else {
                filtered[key] = data[key];
            }
        }
    }
    if (!filtered.firebaseUid) {
        filtered.firebaseUid = data.firebaseUID || data.firebase_uid || data.studentId || "student";
    }
    return filtered;
};

/**
 * Normalizes hostel names for consistency
 */
export const formatHostelName = (name: string) => {
    if (!name) return name;
    const n = name.toUpperCase().trim();
    if (n.includes("GUEST") || n.includes("GHB")) return "GHB HOSTEL";
    return n;
};

/**
 * Maps student data for frontend compatibility
 */
export const mapStudentToCamelCase = (s: any) => {
    if (!s) return null;

    const profile = Array.isArray(s.student_profiles) ? s.student_profiles[0] : (s.student_profiles || s.profile);
    const security = Array.isArray(s.student_security) ? s.student_security[0] : (s.student_security || s.security);

    return {
        id: s._id || s.id,
        _id: s._id || s.id,
        firebaseUID: s.firebase_uid || s.firebaseUid || s.firebaseUID,
        name: s.name,
        email: s.email,
        phoneNumber: s.phone_number || s.phoneNumber,
        hostelName: formatHostelName(s.hostel_name || s.hostelName),
        roomNumber: s.room_number || s.roomNumber,
        profilePicture: s.profile_picture || s.profilePicture,
        studentStatus: s.student_status || s.studentStatus,
        supabaseId: s.supabase_id || s.supabaseId,
        createdAt: s.created_at || s.createdAt,
        updatedAt: s.updated_at || s.updatedAt,
        tenantId: s.tenant_id || s.tenantId,
        gender: (() => {
            const rawG = s.gender || profile?.gender;
            if (rawG && typeof rawG === 'string' && rawG.trim()) return rawG.trim();
            const df = s.dynamic_fields || s.dynamicFields || security?.dynamic_fields || security?.dynamicFields || {};
            if (df.gender && typeof df.gender === 'string' && df.gender.trim()) return df.gender.trim();
            const genderKey = Object.keys(df).find(k => k.startsWith('name_copy_1782065596117') || k.toLowerCase().includes('gender') || k.toLowerCase().includes('sex') || k.startsWith('name_copy_'));
            if (genderKey && df[genderKey] && String(df[genderKey]).trim()) return String(df[genderKey]).trim();
            
            const h = (s.hostel_name || s.hostelName || "").toLowerCase();
            if (h.includes("boy") || h.includes("ghb") || h.startsWith("bh")) return "MALE";
            if (h.includes("girl") || h.includes("gangotri") || h.includes("gaytri") || h.includes("gayatri") || h.includes("female") || h.includes("women") || h.startsWith("gh")) return "FEMALE";
            return "MALE";
        })(),
        dob: profile?.dob !== undefined ? profile.dob : s.dob,
        category: profile?.category !== undefined ? profile.category : s.category,
        fatherName: profile?.father_name !== undefined ? profile.father_name : (s.father_name || s.fatherName),
        fatherNumber: profile?.father_number !== undefined ? profile.father_number : (s.father_number || s.fatherNumber),
        motherName: profile?.mother_name !== undefined ? profile.mother_name : (s.mother_name || s.motherName),
        motherNumber: profile?.mother_number !== undefined ? profile.mother_number : (s.mother_number || s.motherNumber),
        permanentAddress: profile?.permanent_address || s.permanent_address || s.permanentAddress || s.address || s.homePinCode || s.home_pin_code || (s.dynamicFields && (s.dynamicFields.permanentAddress || s.dynamicFields.address || s.dynamicFields.homePinCode)) || "",
        homePinCode: profile?.permanent_address || s.permanent_address || s.permanentAddress || s.address || s.homePinCode || s.home_pin_code || (s.dynamicFields && (s.dynamicFields.permanentAddress || s.dynamicFields.address || s.dynamicFields.homePinCode)) || "",
        homeState: profile?.home_state !== undefined ? profile.home_state : (s.home_state || s.homeState),
        erpInformation: profile?.erp_id !== undefined ? profile.erp_id : (s.erp_id || s.erpInformation),
        branch: profile?.branch !== undefined ? profile.branch : s.branch,
        collegeName: profile?.college_name !== undefined ? profile.college_name : (s.college_name || s.collegeName),
        year: profile?.year !== undefined ? profile.year : s.year,
        semester: profile?.semester !== undefined ? profile.semester : s.semester,
        section: profile?.section !== undefined ? profile.section : s.section,
        floorNumber: profile?.floor_number !== undefined ? profile.floor_number : (s.floor_number || s.floorNumber),
        joiningDate: profile?.joining_date !== undefined ? profile.joining_date : (s.joining_date || s.joiningDate),
        localGuardianAddress: profile?.local_guardian_address !== undefined ? profile.local_guardian_address : (s.local_guardian_address || s.localGuardianAddress),
        localGuardianPhoneNumber: profile?.local_guardian_phone_number !== undefined ? profile.local_guardian_phone_number : (s.local_guardian_phone_number || s.localGuardianPhoneNumber),
        registrationId: profile?.registration_id !== undefined ? profile.registration_id : (s.registration_id || s.registrationId),
        createdByErpId: profile?.created_by_erp_id !== undefined ? profile.created_by_erp_id : (s.created_by_erp_id || s.createdByErpId),

        deviceId: security?.device_id !== undefined ? security.device_id : (s.device_id || s.deviceId),
        isProfileLocked: security?.is_profile_locked !== undefined ? security.is_profile_locked : (s.is_profile_locked || s.isProfileLocked),
        faceDescriptor: security?.face_descriptor !== undefined ? security.face_descriptor : (s.face_descriptor || s.faceDescriptor),
        ...(Array.isArray(s.face_descriptor_512 || s.faceDescriptor512) && (s.face_descriptor_512 || s.faceDescriptor512).length === 512
            ? { faceDescriptor512: s.face_descriptor_512 || s.faceDescriptor512 }
            : {}),
        attendanceMode: security?.attendance_mode !== undefined ? security.attendance_mode : (s.attendance_mode || s.attendanceMode),
        webAuthnCredentials: security?.web_authn_credentials !== undefined ? security.web_authn_credentials : (s.web_authn_credentials || s.webAuthnCredentials),
        deviceResetCount: security?.device_reset_count !== undefined ? security.device_reset_count : (s.device_reset_count || s.deviceResetCount),
        deviceHistory: security?.device_history !== undefined ? security.device_history : (s.device_history || s.deviceHistory),
        thumbImpressionId: security?.thumb_impression_id !== undefined ? security.thumb_impression_id : (s.thumb_impression_id || s.thumbImpressionId),
        faceEnrolled: security?.face_enrolled !== undefined ? security.face_enrolled : (s.face_enrolled || s.faceEnrolled),
        dynamicFields: security?.dynamic_fields !== undefined ? security.dynamic_fields : (s.dynamic_fields || s.dynamicFields || {}),
        authProvider: security?.auth_provider !== undefined ? security.auth_provider : (s.auth_provider || s.authProvider)
    };
};

export const mapStudentToSnakeCase = (data: any) => {
    return filterStudentForPrisma(data);
};

export const mapAttendanceToCamelCase = (a: any) => {
    if (!a) return null;
    return {
        id: a._id || a.id,
        _id: a._id || a.id,
        studentId: a.student_id || a.studentId,
        firebaseUID: a.firebase_uid || a.firebaseUid || a.firebaseUID,
        name: a.name,
        hostelName: a.hostel_name || a.hostelName,
        roomNumber: a.room_number || a.roomNumber,
        date: a.date,
        timestamp: a.timestamp,
        istTime: a.ist_time || a.istTime,
        istDate: a.ist_date || a.istDate,
        location: a.location,
        deviceId: a.device_id || a.deviceId,
        status: a.status,
        faceMatchPercentage: a.face_match_percentage || a.faceMatchPercentage,
        faceMatchStatus: a.face_match_status || a.faceMatchStatus,
        flaggedPhotoUrl: a.flagged_photo_url || a.flaggedPhotoUrl,
        needsReview: a.needs_review !== undefined ? a.needs_review : a.needsReview,
        isTest: a.is_test !== undefined ? a.is_test : a.isTest,
        markedBy: a.marked_by || a.markedBy,
        faceScore: a.face_score || a.faceScore,
        gps: a.gps,
        verificationMethod: a.verification_method || a.verificationMethod,
        verifiedBy: a.verified_by || a.verifiedBy,
        isWifiVerified: a.is_wifi_verified !== undefined ? a.is_wifi_verified : a.isWifiVerified,
        createdAt: a.created_at || a.createdAt,
        updatedAt: a.updated_at || a.updatedAt,
        tenantId: a.tenant_id || a.tenantId
    };
};

export const mapAttendanceToSnakeCase = (data: any) => {
    return filterAttendanceForPrisma(data);
};

export const mapSettingsToCamelCase = (s: any) => {
    if (!s) return null;
    return {
        id: s._id || s.id,
        _id: s._id || s.id,
        activeDatabaseSource: s.active_database_source || s.activeDatabaseSource || 'RAILWAY',
        attendanceStartTime: s.attendance_start_time || s.attendanceStartTime || '21:00',
        attendanceEndTime: s.attendance_end_time || s.attendanceEndTime || '22:00',
        adminPassword: s.admin_password || s.adminPassword || undefined,
        wardenPassword: s.warden_password || s.wardenPassword || undefined,
        getpassPassword: s.getpass_password || s.getpassPassword || undefined,
        developerPassword: s.developer_password || s.developerPassword || undefined,
        hostelFeeAmount: s.hostel_fee_amount !== undefined ? s.hostel_fee_amount : (s.hostelFeeAmount || 0),
        paymentInstructions: s.payment_instructions || s.paymentInstructions || '',
        isPaymentEnabled: s.is_payment_enabled !== undefined ? s.is_payment_enabled : (s.isPaymentEnabled || false),
        overlapRadius: s.overlap_radius !== undefined ? s.overlap_radius : (s.overlapRadius || false),
        prioritizeAssignedHostel: s.prioritize_assigned_hostel !== undefined ? s.prioritize_assigned_hostel : (s.prioritizeAssignedHostel || false),
        hostelLocations: s.hostel_locations || s.hostelLocations || [],
        wardenAccounts: s.warden_accounts || s.wardenAccounts || [],
        registrationFieldsConfig: s.registration_fields_config || s.registrationFieldsConfig || {},
        formBuilderConfig: s.form_builder_config || s.formBuilderConfig || [],
        universityBankDetails: s.university_bank_details || s.universityBankDetails || {},
        deanPhone: (s.university_bank_details || s.universityBankDetails)?.deanPhone || s.dean_phone || s.deanPhone || '',
        superAdminPhone: (s.university_bank_details || s.universityBankDetails)?.superAdminPhone || s.super_admin_phone || s.superAdminPhone || '',
        wifiWhitelist: s.wifi_whitelist || s.wifiWhitelist || [],
        hostelPrefixMap: s.hostel_prefix_map || s.hostelPrefixMap || [],
        enableManualAttendance: s.enable_manual_attendance !== undefined ? s.enable_manual_attendance : (s.enableManualAttendance || false),
        leaveApprovalMethod: s.leave_approval_method || s.leaveApprovalMethod || 'app',
        notificationSettings: s.notification_settings || s.notificationSettings || {},
        enforceUniqueErpId: s.enforce_unique_erp_id !== undefined ? s.enforce_unique_erp_id : (s.enforceUniqueErpId || false),
        enforceUniquePhone: s.enforce_unique_phone !== undefined ? s.enforce_unique_phone : (s.enforceUniquePhone || false),
        enforceUniqueEmail: s.enforce_unique_email !== undefined ? s.enforce_unique_email : (s.enforceUniqueEmail || false),
        enforceUniqueFace: s.enforce_unique_face !== undefined ? s.enforce_unique_face : (s.enforceUniqueFace || false),
        allowWardenAddStudent: s.allow_warden_add_student !== undefined ? s.allow_warden_add_student : (s.allowWardenAddStudent || false),
        allowDeanAddStudent: s.allow_dean_add_student !== undefined ? s.allow_dean_add_student : (s.allowDeanAddStudent || false),
        allowWardenEditProfile: s.allow_warden_edit_profile !== undefined ? s.allow_warden_edit_profile : (s.allowWardenEditProfile || false),
        allowDeanEditProfile: s.allow_dean_edit_profile !== undefined ? s.allow_dean_edit_profile : (s.allowDeanEditProfile || false),
        allowWardenRemoveStudent: s.allow_warden_remove_student !== undefined ? s.allow_warden_remove_student : (s.allowWardenRemoveStudent || false),
        allowDeanRemoveStudent: s.allow_dean_remove_student !== undefined ? s.allow_dean_remove_student : (s.allowDeanRemoveStudent || false),
        allowBulkStudentUpdates: s.allow_bulk_student_updates !== undefined ? s.allow_bulk_student_updates : (s.allowBulkStudentUpdates || false),
        allowBulkPermissionManagement: s.allow_bulk_permission_management !== undefined ? s.allow_bulk_permission_management : (s.allowBulkPermissionManagement !== undefined ? s.allowBulkPermissionManagement : true),
        qrScanCooldownMinutes: s.qr_scan_cooldown_minutes !== undefined ? s.qr_scan_cooldown_minutes : (s.qrScanCooldownMinutes || 5),
        tenantId: s.tenant_id || s.tenantId,
        createdAt: s.created_at || s.createdAt,
        updatedAt: s.updated_at || s.updatedAt
    };
};

export const mapSettingsToSnakeCase = (data: any) => {
    return filterSettingsForPrisma(data);
};

export const mapGatePassToCamelCase = (g: any) => {
    if (!g) return null;
    return {
        id: g._id || g.id,
        _id: g._id || g.id,
        studentId: g.student_id || g.studentId,
        firebaseUID: g.firebase_uid || g.firebaseUid || g.firebaseUID,
        studentName: g.student_name || g.studentName || g.student?.name,
        hostelName: g.hostel_name || g.hostelName || g.student?.hostelName,
        roomNumber: g.room_number || g.roomNumber || g.student?.roomNumber,
        registrationId: g.registration_id || g.registrationId || g.student?.registrationId,
        erpId: g.erp_id || g.erpId || g.student?.erpInformation || g.student?.erpId,
        erpInformation: g.erp_information || g.student?.erpInformation || g.student?.erpId,
        fatherName: g.father_name || g.fatherName || g.student?.fatherName,
        fatherNumber: g.father_number || g.fatherNumber || g.student?.fatherNumber,
        motherName: g.mother_name || g.motherName || g.student?.motherName,
        motherNumber: g.mother_number || g.motherNumber || g.student?.motherNumber,
        collegeName: g.college_name || g.collegeName || g.student?.collegeName,
        branch: g.branch || g.student?.branch,
        year: g.year || g.student?.year,
        semester: g.semester || g.student?.semester,
        email: g.email || g.student?.email,
        permanentAddress: g.permanent_address || g.permanentAddress || g.student?.permanentAddress,
        homeState: g.home_state || g.homeState || g.student?.homeState,
        profilePicture: g.profile_picture || g.profilePicture || g.student?.profilePicture,
        photo: g.photo || g.student?.profilePicture,
        checkOutTime: g.check_out_time || g.checkOutTime,
        checkOutIstTime: g.check_out_ist_time || g.checkOutIstTime || g.checkOutISTTime,
        checkOutISTTime: g.check_out_ist_time || g.checkOutIstTime || g.checkOutISTTime,
        checkOutIstDate: g.check_out_ist_date || g.checkOutIstDate || g.checkOutISTDate,
        checkOutISTDate: g.check_out_ist_date || g.checkOutIstDate || g.checkOutISTDate,
        checkInTime: g.check_in_time || g.checkInTime,
        checkInIstTime: g.check_in_ist_time || g.checkInIstTime || g.checkInISTTime,
        checkInISTTime: g.check_in_ist_time || g.checkInIstTime || g.checkInISTTime,
        checkInIstDate: g.check_in_ist_date || g.checkInIstDate || g.checkInISTDate,
        checkInISTDate: g.check_in_ist_date || g.checkInIstDate || g.checkInISTDate,
        status: g.status,
        durationMinutes: g.duration_minutes !== undefined ? g.duration_minutes : g.durationMinutes,
        gateName: g.gate_name || g.gateName,
        inGateName: g.in_gate_name || g.inGateName || null,
        qrTokenUsedOut: g.qr_token_used_out || g.qrTokenUsedOut,
        qrTokenUsedIn: g.qr_token_used_in || g.qrTokenUsedIn,
        type: g.type,
        reason: g.reason,
        destination: g.destination,
        parentMobile: g.parent_mobile || g.parentMobile || g.student?.fatherNumber || g.student?.motherNumber,
        permissionId: g.permission_id || g.permissionId,
        phoneNumber: g.phone_number || g.phoneNumber || g.student?.phoneNumber,
        createdAt: g.created_at || g.createdAt,
        updatedAt: g.updated_at || g.updatedAt,
        tenantId: g.tenant_id || g.tenantId,
        student: g.student || undefined
    };
};

export const mapGatePassToSnakeCase = (data: any) => {
    return filterGatePassForPrisma(data);
};

export const mapPermissionToCamelCase = (p: any) => {
    if (!p) return null;
    const rawStudent = p.student || p.students || (typeof p.studentId === 'object' ? p.studentId : null);
    const populatedStudent = rawStudent ? mapStudentToCamelCase(rawStudent) : null;
    return {
        id: p._id || p.id,
        _id: p._id || p.id,
        studentId: populatedStudent || p.student_id || p.studentId,
        name: populatedStudent?.name || p.students?.name || p.student?.name || p.name || "",
        roomNumber: populatedStudent?.roomNumber || p.students?.room_number || p.student?.roomNumber || p.roomNumber || "",
        hostelName: populatedStudent?.hostelName || p.students?.hostel_name || p.student?.hostelName || p.hostelName || "",
        registrationId: populatedStudent?.registrationId || p.students?.registration_id || p.student?.registrationId || p.registrationId || "",
        fromDateTime: p.from_date_time || p.fromDateTime,
        toDateTime: p.to_date_time || p.toDateTime,
        reason: p.reason,
        status: p.status,
        wardenStatus: p.warden_status || p.wardenStatus || 'pending',
        deanStatus: p.dean_status || p.deanStatus || 'pending',
        requestType: p.request_type || p.requestType || 'leave',
        parentStatus: p.parent_status || p.parentStatus || 'pending',
        parentConsentUrl: p.parent_consent_url || p.parentConsentUrl || null,
        parentMobile: populatedStudent?.fatherNumber || populatedStudent?.motherNumber || p.students?.father_number || p.student?.fatherNumber || p.parentMobile || "",
        isHidden: p.is_hidden !== undefined ? p.is_hidden : (p.isHidden || false),
        createdAt: p.created_at || p.createdAt,
        updatedAt: p.updated_at || p.updatedAt,
        students: populatedStudent || p.students || p.student || undefined,
        student: populatedStudent || p.student || p.students || undefined
    };
};

export const mapPermissionToSnakeCase = (data: any) => {
    return filterPermissionForPrisma(data);
};

export const mapTransactionToCamelCase = (t: any) => {
    if (!t) return null;
    return {
        id: t._id || t.id,
        _id: t._id || t.id,
        studentId: t.student_id || t.studentId,
        registrationId: t.registration_id || t.registrationId,
        utrNumber: t.utr_number || t.utrNumber,
        amount: t.amount,
        paymentSource: t.payment_source || t.paymentSource,
        screenshot: t.screenshot,
        status: t.status,
        adminRemarks: t.admin_remarks || t.adminRemarks,
        verifiedAt: t.verified_at || t.verifiedAt,
        reconciledViaCSV: t.reconciled_via_csv !== undefined ? t.reconciled_via_csv : t.reconciledViaCSV,
        createdAt: t.created_at || t.createdAt,
        updatedAt: t.updated_at || t.updatedAt,
        students: t.students || t.student
    };
};

export const mapTransactionToSnakeCase = (data: any) => {
    return filterTransactionForPrisma(data);
};

export const mapNotificationToCamelCase = (n: any) => {
    if (!n) return null;
    return {
        id: n._id || n.id,
        _id: n._id || n.id,
        tenantId: n.tenant_id || n.tenantId,
        senderId: n.sender_id || n.senderId,
        targetType: n.target_type || n.targetType,
        targetHostel: n.target_hostel || n.targetHostel,
        targetStudentId: n.target_student_id || n.targetStudentId,
        message: n.message,
        image: n.image,
        priority: n.priority,
        expiresAt: n.expires_at || n.expiresAt,
        acknowledgedBy: n.acknowledged_by || n.acknowledgedBy || [],
        createdAt: n.created_at || n.createdAt,
        updatedAt: n.updated_at || n.updatedAt
    };
};

export const mapNotificationToSnakeCase = (data: any) => {
    return filterNotificationForPrisma(data);
};

export const mapFieldEnforcementToCamelCase = (f: any) => {
    if (!f) return null;
    return {
        id: f._id || f.id,
        _id: f._id || f.id,
        hostelName: f.hostel_name || f.hostelName,
        enforcedFields: f.enforced_fields || f.enforcedFields || [],
        isActive: f.is_active !== undefined ? f.is_active : f.isActive,
        notificationPriority: f.notification_priority || f.notificationPriority || 'medium',
        successMessage: f.success_message || f.successMessage || 'Profile details completed successfully!',
        autoCloseNotification: f.auto_close_notification !== undefined ? f.auto_close_notification : (f.autoCloseNotification ?? true),
        durationDays: f.duration_days !== undefined ? f.duration_days : f.durationDays,
        tenantId: f.tenant_id || f.tenantId,
        createdAt: f.created_at || f.createdAt,
        updatedAt: f.updated_at || f.updatedAt
    };
};

export const mapFieldEnforcementToSnakeCase = (data: any) => {
    return filterFieldEnforcementForPrisma(data);
};

export const mapStudentFieldProgressToCamelCase = (p: any) => {
    if (!p) return null;
    return {
        id: p._id || p.id,
        _id: p._id || p.id,
        studentId: p.student_id || p.studentId,
        firebaseUID: p.firebase_uid || p.firebaseUid || p.firebaseUID,
        hostelName: p.hostel_name || p.hostelName,
        fieldId: p.field_id || p.fieldId,
        fieldLabel: p.field_label || p.fieldLabel,
        isCompleted: p.is_completed !== undefined ? p.is_completed : p.isCompleted,
        completedAt: p.completed_at || p.completedAt,
        notificationId: p.notification_id || p.notificationId,
        createdAt: p.created_at || p.createdAt,
        updatedAt: p.updated_at || p.updatedAt
    };
};

export const mapStudentFieldProgressToSnakeCase = (data: any) => {
    return filterStudentFieldProgressForPrisma(data);
};

// ⚡ SETTINGS & HOSTELS CACHE: 30s/15s in-memory cache + singleflight per tenant (prevents DB pool stampedes)
const cachedSettingsMap = new Map<string, { data: any; expiresAt: number }>();
const settingsPendingMap = new Map<string, Promise<any>>();
let settingsCacheGeneration = 0;
const SETTINGS_CACHE_TTL = 30000;
const cachedHostelsMap = new Map<string, { data: any[]; expiresAt: number }>();
const hostelsPendingMap = new Map<string, Promise<any[]>>();
let hostelsCacheGeneration = 0;
const HOSTELS_CACHE_TTL = 15000;

export const clearSettingsCache = (tenantId?: string) => {
    settingsCacheGeneration++;
    if (tenantId) {
        cachedSettingsMap.delete(`PRISMA_${tenantId}`);
        settingsPendingMap.delete(`PRISMA_${tenantId}`);
    } else {
        cachedSettingsMap.clear();
        settingsPendingMap.clear();
    }
};

export const clearHostelsCache = (tenantId?: string) => {
    hostelsCacheGeneration++;
    if (tenantId) {
        cachedHostelsMap.delete(`HOSTELS_${tenantId}`);
        hostelsPendingMap.delete(`HOSTELS_${tenantId}`);
    } else {
        cachedHostelsMap.clear();
        hostelsPendingMap.clear();
    }
};

export const clearDbSourceCache = () => {};

export const getTenantIdOrThrow = async () => {
    const tid = await getCurrentTenantId();
    if (!tid) {
        throw new Error("Multi-Tenant Context Missing: Please access through your college portal link (e.g., hosteleaze.com?tenant=college)");
    }
    return tid;
};

// Fixed to always return PRISMA (100% Railway PostgreSQL)
const getDbSource = async (): Promise<string> => {
    return 'PRISMA';
};

const isUuidString = (str: string) => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(str);

/**
 * Main Database Adapter - 100% Railway PostgreSQL via Prisma ORM
 */
export const db = {
    getSource: getDbSource,
    clearSettingsCache,
    clearHostelsCache,
    clearDbSourceCache,
    getTenantIdOrThrow,
    supabase,
    mapStudentToCamelCase,
    mapStudentToSnakeCase,
    mapAttendanceToCamelCase,
    mapAttendanceToSnakeCase,
    mapSettingsToCamelCase,
    mapSettingsToSnakeCase,
    mapGatePassToCamelCase,
    mapGatePassToSnakeCase,
    mapPermissionToCamelCase,
    mapPermissionToSnakeCase,
    mapTransactionToCamelCase,
    mapTransactionToSnakeCase,
    mapNotificationToCamelCase,
    mapNotificationToSnakeCase,
    mapFieldEnforcementToCamelCase,
    mapFieldEnforcementToSnakeCase,
    mapStudentFieldProgressToCamelCase,
    mapStudentFieldProgressToSnakeCase,

    pushSubscription: {
        create: async (subData: any) => {
            const tenantId = subData.tenantId || (await getCurrentTenantId().catch(() => null)) || null;
            const data = await (prisma.pushSubscription as any).create({
                data: {
                    tenantId,
                    userId: subData.userId,
                    userType: subData.userType,
                    subscription: subData.subscription
                }
            });
            return data;
        },
        findMany: async (query: any) => {
            const tenantId = query?.tenantId || (await getCurrentTenantId().catch(() => null)) || null;
            const whereClause: any = { ...(query || {}) };
            if (tenantId) {
                whereClause.tenantId = tenantId;
            }
            const data = await prisma.pushSubscription.findMany({
                where: whereClause
            });
            return data;
        },
        deleteMany: async (query: any) => {
            const tenantId = query?.tenantId || (await getCurrentTenantId().catch(() => null)) || null;
            const whereClause: any = {};
            if (query.userId) whereClause.userId = query.userId;
            if (query.userType) whereClause.userType = query.userType;
            if (query.id) whereClause.id = query.id;
            if (tenantId && Object.keys(whereClause).length > 0 && !query.id) {
                whereClause.tenantId = tenantId;
            }

            if (query.endpoint) {
                try {
                    const allSubs = await prisma.pushSubscription.findMany({
                        where: tenantId ? ({ tenantId } as any) : undefined
                    });
                    const matched = allSubs.filter((s: any) => s.subscription && (s.subscription as any).endpoint === query.endpoint).map((s: any) => s.id);
                    if (matched.length > 0) {
                        await prisma.pushSubscription.deleteMany({
                            where: { id: { in: matched } }
                        });
                    }
                } catch (e) {}
            }

            if (Object.keys(whereClause).length > 0) {
                await prisma.pushSubscription.deleteMany({
                    where: whereClause
                });
            }
            return { success: true };
        }
    },

    settings: {
        get: async () => {
            const tenantId = await getTenantIdOrThrow();

            const tenantKey = `PRISMA_${tenantId}`;
            const now = Date.now();
            const cached = cachedSettingsMap.get(tenantKey);
            if (cached && cached.expiresAt > now) {
                return cached.data;
            }

            const pending = settingsPendingMap.get(tenantKey);
            if (pending) {
                return pending;
            }

            const genAtStart = settingsCacheGeneration;
            const fetchPromise = (async () => {
                const data = await prisma.adminSettings.findFirst({
                    where: { tenantId }
                });

                const result = data ? mapSettingsToCamelCase(data) : null;
                if (result && genAtStart === settingsCacheGeneration) {
                    cachedSettingsMap.set(tenantKey, { data: result, expiresAt: Date.now() + SETTINGS_CACHE_TTL });
                }
                return result;
            })();

            settingsPendingMap.set(tenantKey, fetchPromise);
            try {
                return await fetchPromise;
            } finally {
                if (settingsPendingMap.get(tenantKey) === fetchPromise) {
                    settingsPendingMap.delete(tenantKey);
                }
            }
        },

        update: async (updateData: any) => {
            const tenantId = await getTenantIdOrThrow();
            clearSettingsCache(tenantId);

            const prismaData = { ...filterSettingsForPrisma(updateData), tenantId };
            const existing = await prisma.adminSettings.findFirst({
                where: { tenantId }
            });

            if (!existing) {
                const data = await prisma.adminSettings.create({
                    data: prismaData
                });
                return mapSettingsToCamelCase(data);
            }

            const data = await prisma.adminSettings.update({
                where: { id: existing.id },
                data: prismaData
            });

            return mapSettingsToCamelCase(data);
        }
    },

    students: {
        getById: async (id: string, useSupabaseOverride = false) => {
            if (!id || typeof id !== 'string') return null;
            const tenantId = await getTenantIdOrThrow();
            const cleanId = id.trim();
            const searchOR: any[] = [
                { id: cleanId },
                { firebaseUid: cleanId },
                { supabaseId: cleanId },
                { registrationId: { equals: cleanId, mode: 'insensitive' } },
                { erpId: { equals: cleanId, mode: 'insensitive' } },
                { erpInformation: { equals: cleanId, mode: 'insensitive' } },
                { phoneNumber: cleanId },
                { email: { equals: cleanId, mode: 'insensitive' } },
                { name: { equals: cleanId, mode: 'insensitive' } }
            ];

            const student = await prisma.student.findFirst({
                where: {
                    tenantId,
                    OR: searchOR
                }
            });
            return student ? mapStudentToCamelCase(student) : null;
        },

        getByCredentialId: async (credentialId: string) => {
            const tenantId = await getTenantIdOrThrow();
            const data = await prisma.$queryRawUnsafe<any[]>(
                `SELECT * FROM students WHERE tenant_id = $1::uuid AND web_authn_credentials::jsonb @> $2::jsonb LIMIT 1`,
                tenantId,
                JSON.stringify([{ credentialID: credentialId }])
            );
            return data && data.length > 0 ? mapStudentToCamelCase(data[0]) : null;
        },

        findOne: async (filter: any, options: { minimal?: boolean } = {}) => {
            const tenantId = await getTenantIdOrThrow();

            // ⚡ FAST-PATH: Direct unique index seek (sub-millisecond) strictly verified against tenantId
            try {
                let s = null;
                if (filter.firebaseUID || filter.firebaseUid) {
                    const uid = String(filter.firebaseUID || filter.firebaseUid).trim();
                    s = await prisma.student.findUnique({ where: { firebaseUid: uid } });
                } else if (filter._id || filter.id) {
                    const idVal = String(filter._id || filter.id).trim();
                    s = await prisma.student.findUnique({ where: { id: idVal } });
                } else if (filter.registrationId) {
                    const reg = String(filter.registrationId).trim();
                    s = await prisma.student.findFirst({ where: { tenantId, registrationId: { equals: reg, mode: 'insensitive' } } });
                } else if (filter.email) {
                    const cleanEmail = String(filter.email).toLowerCase().trim();
                    s = await prisma.student.findUnique({ where: { email: cleanEmail } });
                }
                if (s) {
                    if (s.tenantId !== tenantId) return null;
                    const mapped: any = mapStudentToCamelCase(s);
                    if (mapped && options.minimal) {
                        delete mapped.faceDescriptor;
                        delete mapped.faceDescriptor512;
                        delete mapped.webAuthnCredentials;
                        delete mapped.deviceHistory;
                    }
                    return mapped;
                }
            } catch (fastErr) {}

            const searchOR: any[] = [];
            if (filter.firebaseUID || filter.firebaseUid) {
                const uid = String(filter.firebaseUID || filter.firebaseUid).trim();
                searchOR.push(
                    { id: uid },
                    { firebaseUid: uid },
                    { supabaseId: uid },
                    { email: { equals: uid, mode: 'insensitive' } }
                );
            }
            if (filter.supabaseId) {
                const sid = String(filter.supabaseId).trim();
                searchOR.push(
                    { id: sid },
                    { supabaseId: sid },
                    { firebaseUid: sid },
                    { email: { equals: sid, mode: 'insensitive' } }
                );
            }
            if (filter._id || filter.id) {
                const idVal = String(filter._id || filter.id).trim();
                searchOR.push(
                    { id: idVal },
                    { firebaseUid: idVal },
                    { email: { equals: idVal, mode: 'insensitive' } },
                    { registrationId: { equals: idVal, mode: 'insensitive' } }
                );
            }
            if (filter.name) {
                searchOR.push({ name: { equals: String(filter.name).trim(), mode: 'insensitive' } });
            }
            if (filter.email) {
                const cleanEmail = String(filter.email).toLowerCase().trim();
                searchOR.push({ email: { equals: cleanEmail, mode: 'insensitive' } });
            }
            if (filter.phoneNumber) searchOR.push({ phoneNumber: String(filter.phoneNumber).trim() });
            if (filter.registrationId) searchOR.push({ registrationId: { equals: String(filter.registrationId).trim(), mode: 'insensitive' } });
            if (filter.erpInformation || filter.erpId) {
                const erp = String(filter.erpInformation || filter.erpId).trim();
                searchOR.push({ erpId: { equals: erp, mode: 'insensitive' } }, { erpInformation: { equals: erp, mode: 'insensitive' } });
            }

            if (searchOR.length === 0) return null;

            const student = await prisma.student.findFirst({
                where: {
                    tenantId,
                    OR: searchOR
                }
            });

            if (!student) return null;
            const mapped: any = mapStudentToCamelCase(student);
            if (mapped && options.minimal) {
                delete mapped.faceDescriptor;
                delete mapped.faceDescriptor512;
                delete mapped.webAuthnCredentials;
                delete mapped.deviceHistory;
            }
            return mapped;
        },

        findOneFast: async (filter: { firebaseUID?: string; email?: string; phoneNumber?: string }, options: { minimal?: boolean } = {}) => {
            let student = null;
            const cleanEmail = filter.email ? String(filter.email).toLowerCase().trim() : "";

            // Rule #3: NEVER let Firebase UID match a different student's email.
            // When email is provided, match strictly by email first.
            if (cleanEmail) {
                try {
                    student = await prisma.student.findUnique({
                        where: { email: cleanEmail }
                    });
                } catch (e) {}
                if (!student) {
                    try {
                        student = await prisma.student.findFirst({
                            where: { email: { equals: cleanEmail, mode: 'insensitive' } }
                        });
                    } catch (e) {}
                }
            } else {
                if (filter.firebaseUID) {
                    const uid = String(filter.firebaseUID).trim();
                    try {
                        student = await prisma.student.findUnique({
                            where: { firebaseUid: uid }
                        });
                    } catch (e) {}
                    if (!student) {
                        try {
                            student = await prisma.student.findUnique({
                                where: { id: uid }
                            });
                        } catch (e) {}
                    }
                }
                if (!student && filter.phoneNumber) {
                    const cleanPhone = String(filter.phoneNumber).trim();
                    try {
                        student = await prisma.student.findFirst({
                            where: { phoneNumber: cleanPhone }
                        });
                    } catch (e) {}
                }
                if (!student) {
                    const conditions: any[] = [];
                    if (filter.firebaseUID) {
                        const uid = String(filter.firebaseUID).trim();
                        conditions.push({ id: uid }, { firebaseUid: uid }, { supabaseId: uid });
                    }
                    if (filter.phoneNumber) {
                        conditions.push({ phoneNumber: String(filter.phoneNumber).trim() });
                    }
                    if (conditions.length > 0) {
                        try {
                            student = await prisma.student.findFirst({
                                where: { OR: conditions }
                            });
                        } catch (e) {}
                    }
                }
            }

            if (!student) return null;
            const mappedFast: any = mapStudentToCamelCase(student);
            if (mappedFast && options.minimal) {
                delete mappedFast.faceDescriptor;
                delete mappedFast.faceDescriptor512;
                delete mappedFast.webAuthnCredentials;
                delete mappedFast.deviceHistory;
            }
            return mappedFast;
        },

        list: async (filter: any = {}, options: { light?: boolean; limit?: number; offset?: number; select?: string; includeBiometrics?: boolean } = {}) => {
            const tenantId = await getTenantIdOrThrow();

            const whereClause: any = { tenantId };
            if (filter.id) {
                if (Array.isArray(filter.id)) {
                    whereClause.id = { in: filter.id };
                } else if (filter.id.$in) {
                    whereClause.id = { in: filter.id.$in };
                } else if (filter.id.in) {
                    whereClause.id = { in: filter.id.in };
                } else {
                    whereClause.id = filter.id;
                }
            }
            if (filter._id) {
                const idVal = filter._id.$in || filter._id.in || filter._id;
                if (Array.isArray(idVal)) {
                    whereClause.id = { in: idVal };
                } else {
                    whereClause.id = idVal;
                }
            }

            if (filter.hostelName) {
                if (typeof filter.hostelName === 'string') {
                    whereClause.hostelName = { equals: filter.hostelName, mode: 'insensitive' };
                } else if (filter.hostelName.$in) {
                    whereClause.hostelName = { in: filter.hostelName.$in };
                } else if (Array.isArray(filter.hostelName)) {
                    whereClause.hostelName = { in: filter.hostelName };
                }
            }

            if (filter.collegeName) {
                whereClause.collegeName = { contains: filter.collegeName, mode: 'insensitive' };
            }
            if (filter.branch) {
                whereClause.branch = { contains: filter.branch, mode: 'insensitive' };
            }
            if (filter.semester) {
                whereClause.semester = String(filter.semester);
            }
            if (filter.section) {
                whereClause.section = { equals: filter.section, mode: 'insensitive' };
            }
            if (filter.studentStatus) {
                whereClause.studentStatus = filter.studentStatus;
            }

            if (filter.gatepassSearch || filter.search) {
                const searchStr = String(filter.gatepassSearch || filter.search).trim();
                const cleanDigits = searchStr.replace(/\D/g, '');
                const spaceDigits = cleanDigits.length === 10 ? `${cleanDigits.slice(0, 5)} ${cleanDigits.slice(5)}` : null;

                whereClause.OR = [
                    { registrationId: { equals: searchStr, mode: 'insensitive' } },
                    { erpId: { equals: searchStr, mode: 'insensitive' } },
                    { erpInformation: { equals: searchStr, mode: 'insensitive' } },
                    { name: { equals: searchStr, mode: 'insensitive' } },
                    { id: searchStr },
                    { firebaseUid: searchStr },
                    { name: { contains: searchStr, mode: 'insensitive' } },
                    { registrationId: { contains: searchStr, mode: 'insensitive' } },
                    { erpId: { contains: searchStr, mode: 'insensitive' } },
                    { erpInformation: { contains: searchStr, mode: 'insensitive' } },
                    { phoneNumber: { contains: searchStr } },
                    { email: { contains: searchStr, mode: 'insensitive' } },
                    { roomNumber: { contains: searchStr, mode: 'insensitive' } },
                    { fatherNumber: { contains: searchStr } },
                    { motherNumber: { contains: searchStr } },
                    { localGuardianPhoneNumber: { contains: searchStr } },
                    ...(spaceDigits ? [
                        { fatherNumber: { contains: spaceDigits } },
                        { motherNumber: { contains: spaceDigits } },
                        { localGuardianPhoneNumber: { contains: spaceDigits } }
                    ] : [])
                ];
            }

            // ⚡ BANDWIDTH OPTIMIZATION: Always exclude heavy face vectors and device histories from list queries!
            // Face vectors are only fetched on-demand when a camera is actively scanning.
            const selectFields = {
                id: true,
                name: true,
                email: true,
                phoneNumber: true,
                hostelName: true,
                roomNumber: true,
                floorNumber: true,
                registrationId: true,
                erpInformation: true,
                erpId: true,
                studentStatus: true,
                fatherName: true,
                fatherNumber: true,
                motherName: true,
                motherNumber: true,
                collegeName: true,
                branch: true,
                year: true,
                semester: true,
                section: true,
                permanentAddress: true,
                homeState: true,
                dob: true,
                category: true,
                joiningDate: true,
                localGuardianAddress: true,
                localGuardianPhoneNumber: true,
                isProfileLocked: true,
                deviceId: true,
                deviceResetCount: true,
                attendanceMode: true,
                profilePicture: true,
                firebaseUid: true,
                supabaseId: true,
                tenantId: true,
                createdAt: true,
                updatedAt: true,
                ...(options.includeBiometrics ? { faceDescriptor: true } : {}),
            };


            const students = await prisma.student.findMany({
                where: whereClause,
                select: selectFields,
                take: options.limit || undefined,
                skip: options.offset || undefined,
                orderBy: { name: 'asc' }
            });

            return students.map(mapStudentToCamelCase);
        },

        find: async (filter: any = {}, options: { limit?: number; offset?: number; select?: string } = {}) => {
            return db.students.list(filter, options);
        },

        getAll: async (limit?: number) => {
            return db.students.list({}, { limit });
        },

        save: async (firebaseUID: string, updateData: any) => {
            const tenantId = await getTenantIdOrThrow();
            const cleanIncomingEmail = updateData.email ? String(updateData.email).toLowerCase().trim() : "";

            // Rule #3: Match by email / registrationId first so a colliding Firebase UID never overwrites another student.
            let existing: any = null;
            if (updateData.registrationId) {
                existing = await db.students.findOne({ registrationId: updateData.registrationId });
            }
            if (!existing && cleanIncomingEmail) {
                existing = await db.students.findOne({ email: cleanIncomingEmail });
            }
            if (!existing && !cleanIncomingEmail) {
                existing = await db.students.findOne({
                    firebaseUID,
                    phoneNumber: updateData.phoneNumber,
                    supabaseId: updateData.supabaseId || updateData.supabase_id
                });
            }

            if (existing) {
                const targetId = existing.id || existing._id;
                const prismaData = filterStudentForPrisma(updateData, true);
                // Prevent hijacking another row's unique firebaseUid column
                if (prismaData.firebaseUid && prismaData.firebaseUid !== existing.firebaseUID) {
                    const uidOwner = await prisma.student.findUnique({
                        where: { firebaseUid: prismaData.firebaseUid },
                        select: { id: true }
                    }).catch(() => null);
                    if (uidOwner && uidOwner.id !== targetId) {
                        delete prismaData.firebaseUid;
                    }
                }
                const updated = await prisma.student.update({
                    where: { id: targetId },
                    data: prismaData
                });
                return mapStudentToCamelCase(updated);
            } else {
                const id = updateData.id || updateData._id || crypto.randomUUID();
                let safeFirebaseUid = firebaseUID || updateData.firebaseUid || updateData.firebaseUID || id;
                const uidConflict = await prisma.student.findUnique({
                    where: { firebaseUid: safeFirebaseUid },
                    select: { id: true }
                }).catch(() => null);
                if (uidConflict) {
                    safeFirebaseUid = `uid_${id}`;
                }
                const prismaData = {
                    ...filterStudentForPrisma(updateData),
                    id,
                    tenantId,
                    firebaseUid: safeFirebaseUid
                };
                const created = await prisma.student.create({
                    data: prismaData
                });
                return mapStudentToCamelCase(created);
            }
        },

        create: async (studentData: any) => {
            const tenantId = await getTenantIdOrThrow();

            const id = studentData.id || studentData._id || crypto.randomUUID();
            const prismaData = {
                ...filterStudentForPrisma(studentData),
                id,
                tenantId
            };

            const student = await prisma.student.create({
                data: prismaData
            });

            return mapStudentToCamelCase(student);
        },

        update: async (id: string, updateData: any) => {
            const tenantId = await getTenantIdOrThrow();
            const prismaData = filterStudentForPrisma(updateData, true);
            let targetId = id;

            const existing = await prisma.student.findFirst({ where: { id, tenantId } }).catch(() => null);
            if (!existing) {
                const found = await db.students.getById(id);
                if (!found) {
                    throw new Error("Student not found in this tenant");
                }
                targetId = found.id || found._id;
            }

            const student = await prisma.student.update({
                where: { id: targetId },
                data: prismaData
            });
            return mapStudentToCamelCase(student);
        },

        updateOne: async (filter: any, updateData: any) => {
            const prismaData = filterStudentForPrisma(updateData, true);
            const existing = await db.students.findOne(filter);
            if (!existing) return null;

            const targetId = existing.id || existing._id;
            const student = await prisma.student.update({
                where: { id: targetId },
                data: prismaData
            });
            return mapStudentToCamelCase(student);
        },

        findByIdAndUpdate: async (id: string, updateData: any) => {
            return db.students.update(id, updateData);
        },

        bulkUpdate: async (filter: any = {}, updateData: any) => {
            const tenantId = await getTenantIdOrThrow();

            const whereClause: any = { tenantId };
            if (filter.ids && Array.isArray(filter.ids)) whereClause.id = { in: filter.ids };
            if (filter.hostelName) whereClause.hostelName = filter.hostelName;

            const prismaData = filterStudentForPrisma(updateData, true);
            const res = await prisma.student.updateMany({
                where: whereClause,
                data: prismaData
            });
            return { modifiedCount: res.count, count: res.count };
        },

        delete: async (id: string) => {
            const tenantId = await getTenantIdOrThrow();
            let targetId = id;
            const existing = await prisma.student.findFirst({ where: { id, tenantId } }).catch(() => null);
            if (!existing) {
                const found = await db.students.getById(id);
                if (!found) {
                    throw new Error("Student not found in this tenant");
                }
                targetId = found.id || found._id;
            }
            await prisma.student.delete({
                where: { id: targetId }
            });
            return true;
        },

        deleteOne: async (filter: any) => {
            const existing = await db.students.findOne(filter);
            if (existing) {
                const targetId = existing.id || existing._id;
                await prisma.student.delete({ where: { id: targetId } });
            }
            return true;
        },

        deleteMany: async (filter: any) => {
            const tenantId = await getTenantIdOrThrow();

            const whereClause: any = { tenantId };
            if (filter.hostelName) whereClause.hostelName = filter.hostelName;
            if (filter.id && filter.id.$in) whereClause.id = { in: filter.id.$in };
            if (filter._id && filter._id.$in) whereClause.id = { in: filter._id.$in };

            const res = await prisma.student.deleteMany({ where: whereClause });
            return { deletedCount: res.count };
        },

        countDocuments: async (filter: any = {}) => {
            const tenantId = await getTenantIdOrThrow();

            const whereClause: any = { tenantId };
            if (filter.hostelName) whereClause.hostelName = filter.hostelName;
            if (filter.studentStatus) whereClause.studentStatus = filter.studentStatus;

            return await prisma.student.count({ where: whereClause });
        },

        count: async (filter: any = {}) => {
            return db.students.countDocuments(filter);
        },

        bulkWrite: async (operations: any[]) => {
            const tenantId = await getTenantIdOrThrow();

            let count = 0;
            for (const op of operations) {
                if (op.updateOne) {
                    const filter = op.updateOne.filter;
                    const update = filterStudentForPrisma(op.updateOne.update, true);
                    const whereClause: any = { tenantId };
                    if (filter.id) whereClause.id = filter.id;
                    else if (filter._id) whereClause.id = filter._id;
                    else if (filter.firebaseUID) whereClause.firebaseUid = filter.firebaseUID;

                    await prisma.student.updateMany({
                        where: whereClause,
                        data: update
                    });
                    count++;
                } else if (op.insertOne) {
                    const data = {
                        ...filterStudentForPrisma(op.insertOne.document),
                        id: crypto.randomUUID(),
                        tenantId
                    };
                    await prisma.student.create({ data });
                    count++;
                }
            }
            return { modifiedCount: count };
        },

        audit: async (action: string) => {
            const tenantId = await getTenantIdOrThrow();

            const whereClause: any = { tenantId };

            if (action === "face-audit") {
                const totalCount = await prisma.student.count({ where: whereClause });
                if (totalCount === 0) return [];

                const chunkSize = 150;
                const numChunks = Math.ceil(totalCount / chunkSize);
                const students: any[] = [];
                const CONCURRENCY = 2;

                // Bounded concurrency prevents exhausting the Prisma connection pool on large campuses
                for (let start = 0; start < numChunks; start += CONCURRENCY) {
                    const batchPromises = [];
                    const end = Math.min(start + CONCURRENCY, numChunks);
                    for (let i = start; i < end; i++) {
                        batchPromises.push(
                            prisma.student.findMany({
                                where: whereClause,
                                skip: i * chunkSize,
                                take: chunkSize,
                                orderBy: { name: "asc" },
                                select: {
                                    id: true,
                                    name: true,
                                    registrationId: true,
                                    hostelName: true,
                                    roomNumber: true,
                                    profilePicture: true,
                                    faceDescriptor: true,
                                    isProfileLocked: true,
                                    email: true,
                                    phoneNumber: true,
                                    studentStatus: true,
                                    dynamicFields: true,
                                    semester: true,
                                    year: true,
                                    branch: true,
                                    section: true
                                }
                            })
                        );
                    }
                    const batchResults = await Promise.all(batchPromises);
                    for (const chunk of batchResults) {
                        students.push(...chunk);
                    }
                }

                return students.map((s: any) => {
                    const dyn = typeof s.dynamicFields === 'object' && s.dynamicFields !== null ? s.dynamicFields : {};
                    const isRetakeFlagged = Boolean(dyn.requiresFaceRecapture || dyn.dynamicFields?.requiresFaceRecapture || s.requiresFaceRecapture);
                    const pic = (s.profilePicture || "").trim();
                    const hasPhoto = Boolean(pic && pic !== "null" && pic !== "undefined" && pic !== "data:," && pic.length > 20);
                    const hasVector = Array.isArray(s.faceDescriptor) && s.faceDescriptor.length > 0;

                    return {
                        id: s.id,
                        _id: s.id,
                        name: s.name,
                        registrationId: s.registrationId,
                        hostelName: s.hostelName,
                        roomNumber: s.roomNumber,
                        profilePicture: s.profilePicture,
                        hasPhoto,
                        hasVector,
                        isFlagged: isRetakeFlagged,
                        semester: s.semester,
                        dynamicFields: {
                            semester: dyn.semester || dyn.Semester || ""
                        },
                        phoneNumber: s.phoneNumber,
                        email: s.email
                    };
                });
            }

            if (action === "duplicates-phone") {
                const students = await prisma.student.findMany({
                    where: whereClause,
                    select: { id: true, name: true, phoneNumber: true, hostelName: true, roomNumber: true, registrationId: true }
                });
                const phoneMap = new Map<string, any[]>();
                students.forEach(s => {
                    const phone = (s.phoneNumber || "").trim();
                    if (phone && phone !== "N/A") {
                        if (!phoneMap.has(phone)) phoneMap.set(phone, []);
                        phoneMap.get(phone)!.push({
                            id: s.id,
                            name: s.name,
                            hostel: s.hostelName,
                            room: s.roomNumber,
                            regId: s.registrationId,
                            phone: s.phoneNumber
                        });
                    }
                });
                const duplicates: any[] = [];
                phoneMap.forEach((group, phone) => {
                    if (group.length > 1) {
                        duplicates.push({ _id: phone, count: group.length, students: group });
                    }
                });
                return duplicates;
            }

            if (action === "duplicates-regid") {
                const students = await prisma.student.findMany({
                    where: whereClause,
                    select: { id: true, name: true, registrationId: true, hostelName: true, roomNumber: true, phoneNumber: true }
                });
                const regMap = new Map<string, any[]>();
                students.forEach(s => {
                    const regId = (s.registrationId || "").trim();
                    if (regId && regId !== "N/A") {
                        const key = regId.toUpperCase();
                        if (!regMap.has(key)) regMap.set(key, []);
                        regMap.get(key)!.push({
                            id: s.id,
                            name: s.name,
                            hostel: s.hostelName,
                            room: s.roomNumber,
                            regId: s.registrationId,
                            phone: s.phoneNumber
                        });
                    }
                });
                const duplicates: any[] = [];
                regMap.forEach((group, regId) => {
                    if (group.length > 1) {
                        duplicates.push({ _id: regId, count: group.length, students: group });
                    }
                });
                return duplicates;
            }

            if (action === "duplicates-erpid") {
                const students = await prisma.student.findMany({
                    where: whereClause,
                    select: { id: true, name: true, erpInformation: true, erpId: true, hostelName: true, roomNumber: true, registrationId: true, phoneNumber: true }
                });
                const erpMap = new Map<string, any[]>();
                students.forEach(s => {
                    const erp = (s.erpInformation || s.erpId || "").trim();
                    if (erp && erp !== "N/A") {
                        const key = erp.toUpperCase();
                        if (!erpMap.has(key)) erpMap.set(key, []);
                        erpMap.get(key)!.push({
                            id: s.id,
                            name: s.name,
                            hostel: s.hostelName,
                            room: s.roomNumber,
                            regId: s.registrationId,
                            phone: s.phoneNumber,
                            erp: erp
                        });
                    }
                });
                const duplicates: any[] = [];
                erpMap.forEach((group, erp) => {
                    if (group.length > 1) {
                        duplicates.push({ _id: erp, count: group.length, students: group });
                    }
                });
                return duplicates;
            }

            if (action === "gibberish-names") {
                const students = await prisma.student.findMany({
                    where: whereClause,
                    select: { id: true, name: true, hostelName: true, roomNumber: true, phoneNumber: true, registrationId: true }
                });
                const invalid: any[] = [];
                const isGibberish = (name: string) => {
                    const clean = (name || "").trim();
                    if (!clean || clean.length < 3) return true;
                    if (/\d/.test(clean)) return true;
                    if (/[^a-zA-Z\s\.]/.test(clean)) return true;
                    if (!/[aeiouAEIOU]/.test(clean)) return true;
                    if (/(.)\1{3,}/.test(clean)) return true;
                    return false;
                };
                students.forEach(s => {
                    if (isGibberish(s.name)) {
                        invalid.push(mapStudentToCamelCase(s));
                    }
                });
                return invalid;
            }

            const students = await prisma.student.findMany({
                where: whereClause,
                select: {
                    id: true,
                    name: true,
                    registrationId: true,
                    hostelName: true,
                    roomNumber: true,
                    profilePicture: true,
                    faceDescriptor: true,
                    isProfileLocked: true
                }
            });
            return students;
        }
    },

    attendance: {
        mark: async (attendanceData: any) => {
            const sid = attendanceData.studentId;
            const tenantId = await getTenantIdOrThrow();

            const finalData = { ...filterAttendanceForPrisma(attendanceData), tenantId };
            if (!finalData.id) finalData.id = crypto.randomUUID();

            // ⚡ PARALLEL WRITES: Execute student sync, gatePass sync, and attendance record creation concurrently
            const studentSyncPromise = prisma.student.updateMany({
                where: { id: sid, tenantId },
                data: { studentStatus: 'in' }
            }).catch(err => {
                console.warn("⚠️ Post-attendance student sync update warning:", err?.message);
            });

            const gatePassSyncPromise = prisma.gatePass.updateMany({
                where: { studentId: sid, status: 'out', tenantId },
                data: { status: 'in', checkInIstTime: attendanceData.istTime, qrTokenUsedIn: 'ATTENDANCE_OVERRIDE' }
            }).catch(err => {
                console.warn("⚠️ Post-attendance gatepass sync update warning:", err?.message);
            });

            const attendanceCreatePromise = prisma.attendance.create({
                data: finalData
            }).catch(async (createErr: any) => {
                if (createErr.code === 'P2002') {
                    const updated = await prisma.attendance.updateMany({
                        where: { studentId: sid, date: attendanceData.date, tenantId },
                        data: finalData
                    });
                    return { success: true, updated };
                }
                throw createErr;
            });

            const [, , record] = await Promise.all([
                studentSyncPromise,
                gatePassSyncPromise,
                attendanceCreatePromise
            ]);

            return (record && (record as any).success) ? record : mapAttendanceToCamelCase(record);
        },

        markBulk: async (records: any[]) => {
            const tenantId = await getTenantIdOrThrow();

            let count = 0;
            for (const item of records) {
                const finalData = {
                    ...filterAttendanceForPrisma(item),
                    id: item.id || item._id || crypto.randomUUID(),
                    tenantId
                };
                await prisma.attendance.create({ data: finalData }).catch(async () => {
                    await prisma.attendance.updateMany({
                        where: { studentId: item.studentId, date: item.date, tenantId },
                        data: finalData
                    });
                });
                count++;
            }
            return { count };
        },

        unmarkBulk: async (studentIds: string[], date: string) => {
            const tenantId = await getTenantIdOrThrow();

            const res = await prisma.attendance.deleteMany({
                where: {
                    tenantId,
                    studentId: { in: studentIds },
                    date
                }
            });
            return { deletedCount: res.count };
        },

        checkToday: async (studentId: string, date: string) => {
            const tenantId = await getTenantIdOrThrow();

            const record = await prisma.attendance.findFirst({
                where: {
                    tenantId,
                    studentId,
                    date
                }
            });
            return record ? mapAttendanceToCamelCase(record) : null;
        },

        summary: async (date: string) => {
            const tenantId = await getTenantIdOrThrow();

            const whereClause: any = { date, tenantId };

            const records = await prisma.attendance.findMany({
                where: whereClause,
                select: { studentId: true, hostelName: true, status: true }
            });

            const presentStudentIds = records
                .filter(r => r.status === 'present' || !r.status)
                .map(r => r.studentId);

            // Group count by hostel
            const hostelMap = new Map<string, number>();
            records.forEach(r => {
                const h = r.hostelName || 'Unknown';
                hostelMap.set(h, (hostelMap.get(h) || 0) + 1);
            });

            const summaryList = Array.from(hostelMap.entries()).map(([hostelName, count]) => ({
                _id: hostelName,
                count
            }));

            return {
                presentStudentIds,
                summary: summaryList,
                count: presentStudentIds.length
            };
        },

        getById: async (id: string) => {
            const tenantId = await getTenantIdOrThrow();
            const record = await prisma.attendance.findFirst({
                where: { id, tenantId }
            });
            return record ? mapAttendanceToCamelCase(record) : null;
        },

        findOne: async (filter: any) => {
            const tenantId = await getTenantIdOrThrow();

            const whereClause: any = { tenantId };
            if (filter.studentId) whereClause.studentId = filter.studentId;
            if (filter.date) whereClause.date = filter.date;
            if (filter.firebaseUID) whereClause.firebaseUid = filter.firebaseUID;

            const record = await prisma.attendance.findFirst({
                where: whereClause
            });
            return record ? mapAttendanceToCamelCase(record) : null;
        },

        list: async (filter: any = {}, options: { limit?: number; offset?: number } = {}) => {
            const tenantId = await getTenantIdOrThrow();

            const whereClause: any = { tenantId };
            if (filter.studentId) whereClause.studentId = filter.studentId;
            if (filter.date) whereClause.date = filter.date;
            if (filter.hostelName && filter.hostelName !== 'all') {
                whereClause.hostelName = { equals: filter.hostelName, mode: 'insensitive' };
            }
            if (filter.status) whereClause.status = filter.status;

            const records = await prisma.attendance.findMany({
                where: whereClause,
                take: options.limit || undefined,
                skip: options.offset || undefined,
                orderBy: { timestamp: 'desc' }
            });

            const mapped = records.map(mapAttendanceToCamelCase);
            (mapped as any).records = mapped;
            (mapped as any).total = mapped.length;
            return mapped;
        },

        find: async (filter: any = {}, options: { limit?: number; offset?: number } = {}) => {
            return db.attendance.list(filter, options);
        },

        findMany: async (filter: any = {}) => {
            return db.attendance.list(filter);
        },

        create: async (attendanceData: any) => {
            return db.attendance.mark(attendanceData);
        },

        upsert: async (filter: any, attendanceData: any) => {
            const tenantId = await getTenantIdOrThrow();

            const data = {
                ...filterAttendanceForPrisma(attendanceData),
                tenantId
            };

            const existing = await prisma.attendance.findFirst({
                where: {
                    tenantId,
                    studentId: filter.studentId || data.studentId,
                    date: filter.date || data.date
                }
            });

            if (existing) {
                const updated = await prisma.attendance.update({
                    where: { id: existing.id },
                    data
                });
                return mapAttendanceToCamelCase(updated);
            } else {
                const created = await prisma.attendance.create({
                    data: { ...data, id: crypto.randomUUID() }
                });
                return mapAttendanceToCamelCase(created);
            }
        },

        update: async (id: string, updateData: any) => {
            const tenantId = await getTenantIdOrThrow();
            const existing = await prisma.attendance.findFirst({ where: { id, tenantId } });
            if (!existing) throw new Error("Attendance record not found in this tenant");
            const prismaData = filterAttendanceForPrisma(updateData);
            const record = await prisma.attendance.update({
                where: { id },
                data: prismaData
            });
            return mapAttendanceToCamelCase(record);
        },

        updateOne: async (filter: any, updateData: any) => {
            const tenantId = await getTenantIdOrThrow();

            const prismaData = filterAttendanceForPrisma(updateData);
            await prisma.attendance.updateMany({
                where: {
                    tenantId,
                    studentId: filter.studentId,
                    date: filter.date
                },
                data: prismaData
            });
            return true;
        },

        delete: async (id: string) => {
            const tenantId = await getTenantIdOrThrow();
            await prisma.attendance.deleteMany({ where: { id, tenantId } });
            return true;
        },

        deleteMany: async (filter: any) => {
            const tenantId = await getTenantIdOrThrow();

            const whereClause: any = { tenantId };
            if (filter.studentId) whereClause.studentId = filter.studentId;
            if (filter.date) whereClause.date = filter.date;
            if (filter.hostelName) whereClause.hostelName = filter.hostelName;

            const res = await prisma.attendance.deleteMany({ where: whereClause });
            return { deletedCount: res.count };
        },

        countDocuments: async (filter: any = {}) => {
            const tenantId = await getTenantIdOrThrow();

            const whereClause: any = { tenantId };
            if (filter.date) whereClause.date = filter.date;
            if (filter.hostelName) whereClause.hostelName = filter.hostelName;
            if (filter.status) whereClause.status = filter.status;

            return await prisma.attendance.count({ where: whereClause });
        }
    },

    hostels: {
        getAll: async () => {
            const tenantId = await getTenantIdOrThrow();
            const cacheKey = `HOSTELS_${tenantId}`;
            const cached = cachedHostelsMap.get(cacheKey);
            if (cached && cached.expiresAt > Date.now()) {
                return cached.data.map(h => ({ ...h }));
            }

            const pending = hostelsPendingMap.get(cacheKey);
            if (pending) {
                const shared = await pending;
                return shared.map(h => ({ ...h }));
            }

            const genAtStart = hostelsCacheGeneration;
            const fetchPromise = (async () => {
                const records = await prisma.hostel.findMany({
                    where: { tenantId }
                });

                const mapped = records.map(h => ({
                    id: h.id,
                    _id: h.id,
                    name: h.name,
                    totalRooms: h.totalRooms,
                    wardenUsername: h.wardenUsername,
                    wardenPassword: h.wardenPassword,
                    attendanceMode: h.attendanceMode,
                    registrationFormat: h.registrationFormat || "",
                    allowWardenAddStudent: h.allowWardenAddStudent,
                    allowWardenEditProfile: h.allowWardenEditProfile,
                    allowWardenRemoveStudent: h.allowWardenRemoveStudent,
                    allowWardenNotification: h.allowWardenNotification !== false,
                    allowStudentNotification: h.allowStudentNotification !== false,
                    tenantId: h.tenantId
                }));
                if (genAtStart === hostelsCacheGeneration) {
                    cachedHostelsMap.set(cacheKey, { data: mapped, expiresAt: Date.now() + HOSTELS_CACHE_TTL });
                }
                return mapped;
            })();

            hostelsPendingMap.set(cacheKey, fetchPromise);
            try {
                const mapped = await fetchPromise;
                return mapped.map(h => ({ ...h }));
            } finally {
                if (hostelsPendingMap.get(cacheKey) === fetchPromise) {
                    hostelsPendingMap.delete(cacheKey);
                }
            }
        },

        getById: async (id: string) => {
            const tenantId = await getTenantIdOrThrow();
            const h = await prisma.hostel.findFirst({
                where: isUuidString(id)
                    ? { id, tenantId }
                    : { name: { equals: id, mode: 'insensitive' }, tenantId }
            });
            if (!h) return null;
            return {
                id: h.id,
                _id: h.id,
                name: h.name,
                totalRooms: h.totalRooms,
                wardenUsername: h.wardenUsername,
                wardenPassword: h.wardenPassword,
                attendanceMode: h.attendanceMode,
                registrationFormat: h.registrationFormat || "",
                allowWardenAddStudent: h.allowWardenAddStudent,
                allowWardenEditProfile: h.allowWardenEditProfile,
                allowWardenRemoveStudent: h.allowWardenRemoveStudent,
                allowWardenNotification: h.allowWardenNotification !== false,
                allowStudentNotification: h.allowStudentNotification !== false,
                tenantId: h.tenantId
            };
        },

        getByName: async (name: string) => {
            const tenantId = await getTenantIdOrThrow();
            const h = await prisma.hostel.findFirst({
                where: { name: { equals: name, mode: 'insensitive' }, tenantId }
            });
            if (!h) return null;
            return {
                id: h.id,
                _id: h.id,
                name: h.name,
                totalRooms: h.totalRooms,
                wardenUsername: h.wardenUsername,
                wardenPassword: h.wardenPassword,
                attendanceMode: h.attendanceMode,
                registrationFormat: h.registrationFormat || "",
                allowWardenAddStudent: h.allowWardenAddStudent,
                allowWardenEditProfile: h.allowWardenEditProfile,
                allowWardenRemoveStudent: h.allowWardenRemoveStudent,
                allowWardenNotification: h.allowWardenNotification !== false,
                allowStudentNotification: h.allowStudentNotification !== false,
                tenantId: h.tenantId
            };
        },

        find: async (filter: any = {}) => {
            const tenantId = await getTenantIdOrThrow();
            const records = await prisma.hostel.findMany({
                where: { ...filter, tenantId }
            });
            return records;
        },

        findOne: async (filter: any) => {
            const tenantId = await getTenantIdOrThrow();
            const whereClause: any = { tenantId };
            if (filter.name) whereClause.name = { equals: filter.name, mode: 'insensitive' };
            if (filter.id) whereClause.id = filter.id;

            const record = await prisma.hostel.findFirst({
                where: whereClause
            });
            return record;
        },

        create: async (hostelData: any) => {
            const tenantId = await getTenantIdOrThrow();

            const data = {
                ...filterHostelForPrisma(hostelData),
                id: crypto.randomUUID(),
                tenantId
            };
            const record = await prisma.hostel.create({ data });
            clearHostelsCache(tenantId);
            return record;
        },

        update: async (idOrName: string, updateData: any) => {
            const tenantId = await getTenantIdOrThrow();
            const prismaData = filterHostelForPrisma(updateData);
            const isUuid = isUuidString(idOrName);
            const existing = await prisma.hostel.findFirst({
                where: isUuid
                    ? { id: idOrName, tenantId }
                    : { name: { equals: idOrName, mode: 'insensitive' }, tenantId }
            });
            if (!existing) return null;

            const record = await prisma.hostel.update({
                where: { id: existing.id },
                data: prismaData
            });
            clearHostelsCache(tenantId);
            return record;
        },

        bulkUpdate: async (filter: any = {}, updateData: any) => {
            const tenantId = await getTenantIdOrThrow();

            const prismaData = filterHostelForPrisma(updateData);
            const whereClause: any = { tenantId };
            if (filter.name) whereClause.name = filter.name;

            const res = await prisma.hostel.updateMany({
                where: whereClause,
                data: prismaData
            });
            clearHostelsCache(tenantId);
            return { modifiedCount: res.count };
        },

        delete: async (idOrName: string) => {
            const tenantId = await getTenantIdOrThrow();
            const isUuid = isUuidString(idOrName);
            const existing = await prisma.hostel.findFirst({
                where: isUuid
                    ? { id: idOrName, tenantId }
                    : { name: { equals: idOrName, mode: 'insensitive' }, tenantId }
            });
            if (existing) {
                await prisma.hostel.delete({ where: { id: existing.id } });
                clearHostelsCache(tenantId);
            }
            return true;
        },

        deleteMany: async (filter: any) => {
            const tenantId = await getTenantIdOrThrow();
            await prisma.hostel.deleteMany({ where: { ...filter, tenantId } });
            clearHostelsCache(tenantId);
            return true;
        }
    },

    gatePasses: {
        getById: async (id: string) => {
            const tenantId = await getTenantIdOrThrow();
            const record = await prisma.gatePass.findFirst({
                where: { id, tenantId }
            });
            return record ? mapGatePassToCamelCase(record) : null;
        },

        findOne: async (filter: any) => {
            const tenantId = await getTenantIdOrThrow();

            const whereClause: any = { tenantId };
            if (filter.studentId) whereClause.studentId = filter.studentId;
            if (filter.status) whereClause.status = filter.status;
            if (filter.firebaseUID) whereClause.firebaseUid = filter.firebaseUID;

            const record = await prisma.gatePass.findFirst({
                where: whereClause,
                orderBy: { checkOutTime: 'desc' }
            });
            return record ? mapGatePassToCamelCase(record) : null;
        },

        find: async (filter: any = {}, options: { limit?: number; offset?: number } = {}) => {
            return db.gatePasses.list(filter, options);
        },

        list: async (filter: any = {}, options: { page?: number; limit?: number; offset?: number; countOnly?: boolean; skipCount?: boolean; sortField?: string; sortOrder?: 'asc' | 'desc'; populate?: boolean; light?: boolean } = {}) => {
            const tenantId = await getTenantIdOrThrow();

            const whereClause: any = { tenantId };

            // ⚡ DIRECT INDEXED SEEK: Use direct indexed columns on gate_passes instead of heavy OR joins
            if (filter.studentId) {
                whereClause.studentId = filter.studentId;
            } else if (Array.isArray(filter.studentIds) && filter.studentIds.length > 0) {
                whereClause.studentId = { in: filter.studentIds.map(String) };
            } else if (filter.registrationId) {
                whereClause.registrationId = { equals: filter.registrationId, mode: 'insensitive' };
            } else if (filter.firebaseUID) {
                whereClause.firebaseUid = filter.firebaseUID;
            } else if (filter.email) {
                whereClause.student = { email: { equals: filter.email, mode: 'insensitive' } };
            }

            if (filter.status) whereClause.status = filter.status;
            if (filter.type) {
                const rawT = String(filter.type).toLowerCase().trim();
                if (rawT === 'leave' || rawT === 'home-leave' || rawT === 'hleave') {
                    whereClause.type = {
                        in: ['leave', 'HOME-LEAVE', 'home-leave', 'hleave', 'LEAVE', 'Home-Leave', 'Home Leave', 'home', 'SHORT-LEAVE', 'short-leave', 'short_leave', 'short', 'sleave']
                    };
                } else if (rawT === 'short_leave' || rawT === 'short-leave' || rawT === 'short' || rawT === 'sleave') {
                    whereClause.type = {
                        in: ['SHORT-LEAVE', 'short-leave', 'short_leave', 'short', 'sleave']
                    };
                } else if (rawT === 'outing' || rawT === 'gate-pass' || rawT === 'gatepass') {
                    whereClause.type = {
                        in: ['outing', 'GATE-PASS', 'gate-pass', 'gatepass', 'OUTING', 'Gate-Pass', 'Gate Pass']
                    };
                } else {
                    whereClause.type = { equals: filter.type, mode: 'insensitive' };
                }
            }
            if (filter.hostelName && filter.hostelName !== 'all') {
                whereClause.hostelName = { equals: filter.hostelName, mode: 'insensitive' };
            }

            if (filter.startDate || filter.endDate || filter.startTime || filter.endTime) {
                const dateCondition: any = {};
                const todayIso = new Date().toISOString().split('T')[0];
                const sDate = filter.startDate || todayIso;
                const eDate = filter.endDate || sDate;

                if (filter.startDate || filter.startTime) {
                    const sTime = filter.startTime ? `${filter.startTime}:00` : '00:00:00';
                    const s = filter.startDate && filter.startDate.includes('T') 
                        ? new Date(filter.startDate) 
                        : new Date(`${sDate}T${sTime}+05:30`);
                    if (!isNaN(s.getTime())) {
                        dateCondition.gte = s;
                    }
                }
                if (filter.endDate || filter.endTime) {
                    const eTime = filter.endTime ? `${filter.endTime}:59.999` : '23:59:59.999';
                    const e = filter.endDate && filter.endDate.includes('T') 
                        ? new Date(filter.endDate) 
                        : new Date(`${eDate}T${eTime}+05:30`);
                    if (!isNaN(e.getTime())) {
                        dateCondition.lte = e;
                    }
                }
                if (dateCondition.gte || dateCondition.lte) {
                    const timeField = filter.timeMode === 'in' ? 'checkInTime' : 'checkOutTime';
                    whereClause[timeField] = dateCondition;
                    if (filter.timeMode === 'in') {
                        whereClause.status = 'in';
                    }
                }
            }

            if (filter.since) {
                const sinceDate = new Date(filter.since);
                if (!isNaN(sinceDate.getTime())) {
                    whereClause.updatedAt = { gt: sinceDate };
                }
            }

            if (filter.collegeName && filter.collegeName !== 'all') {
                whereClause.student = {
                    ...(whereClause.student || {}),
                    collegeName: { equals: filter.collegeName, mode: 'insensitive' }
                };
            }

            if (filter.semester && filter.semester !== 'all') {
                whereClause.student = {
                    ...(whereClause.student || {}),
                    semester: { contains: filter.semester.trim(), mode: 'insensitive' }
                };
            }

            if (filter.search && filter.search.trim()) {
                const term = filter.search.trim();
                whereClause.OR = [
                    { studentName: { contains: term, mode: 'insensitive' } },
                    { registrationId: { contains: term, mode: 'insensitive' } },
                    { student: { erpInformation: { contains: term, mode: 'insensitive' } } },
                    { student: { phoneNumber: { contains: term, mode: 'insensitive' } } },
                    { student: { name: { contains: term, mode: 'insensitive' } } }
                ];
            }

            if (options.countOnly) {
                const total = await prisma.gatePass.count({ where: whereClause });
                const resObj: any = [];
                resObj.records = [];
                resObj.total = total;
                return { records: [], total };
            }

            const take = options.limit || 100;
            const skip = options.offset !== undefined ? options.offset : (options.page ? (options.page - 1) * take : undefined);
            let sortField = options.sortField || (filter.timeMode === 'in' ? 'checkInTime' : 'checkOutTime');
            if (sortField === 'check_in_time') sortField = 'checkInTime';
            if (sortField === 'check_out_time') sortField = 'checkOutTime';
            if (sortField === 'updated_at') sortField = 'updatedAt';
            if (sortField === 'created_at') sortField = 'createdAt';

            // ⚡ CONCURRENT EXECUTION: Run count and findMany in parallel
            const [total, records] = await Promise.all([
                options.skipCount ? Promise.resolve(0) : prisma.gatePass.count({ where: whereClause }),
                prisma.gatePass.findMany({
                    where: whereClause,
                    take,
                    skip,
                    orderBy: { [sortField]: (options.sortOrder || 'desc') as any },
                    ...(options.populate ? {
                        include: {
                            student: {
                                select: {
                                    id: true,
                                    name: true,
                                    registrationId: true,
                                    erpInformation: true,
                                    erpId: true,
                                    phoneNumber: true,
                                    email: true,
                                    fatherName: true,
                                    fatherNumber: true,
                                    motherName: true,
                                    motherNumber: true,
                                    hostelName: true,
                                    roomNumber: true,
                                    collegeName: true,
                                    branch: true,
                                    year: true,
                                    semester: true,
                                    permanentAddress: true,
                                    homeState: true,
                                    studentStatus: true,
                                    profilePicture: true,
                                    ...(!options.light ? { dynamicFields: true } : {})
                                }
                            }
                        }
                    } : {})
                })
            ]);

            const mapped = records.map(mapGatePassToCamelCase);
            const result: any = {
                records: mapped,
                total
            };
            return result;
        },

        create: async (gatePassData: any) => {
            let tenantId: string | null = gatePassData.tenantId || null;
            if (!tenantId) {
                try {
                    tenantId = await getTenantIdOrThrow();
                } catch (err) {}
            }
            if (!tenantId && gatePassData.studentId) {
                try {
                    const st = await prisma.student.findUnique({
                        where: { id: gatePassData.studentId },
                        select: { tenantId: true }
                    });
                    if (st?.tenantId) tenantId = st.tenantId;
                } catch (e) {}
            }
            if (!tenantId) {
                throw new Error("Multi-Tenant Context Missing for GatePass creation");
            }

            const filteredPrisma = filterGatePassForPrisma(gatePassData);
            if (!filteredPrisma.type) filteredPrisma.type = 'outing';
            const data = {
                ...filteredPrisma,
                id: crypto.randomUUID(),
                tenantId: tenantId
            };
            const record = await prisma.gatePass.create({ data });
            return mapGatePassToCamelCase(record);
        },

        update: async (id: string, updateData: any) => {
            const tenantId = await getTenantIdOrThrow();
            const existing = await prisma.gatePass.findFirst({ where: { id, tenantId } });
            if (!existing) throw new Error("GatePass not found in this tenant");
            const prismaData = filterGatePassForPrisma(updateData);
            const record = await prisma.gatePass.update({
                where: { id },
                data: prismaData
            });
            return mapGatePassToCamelCase(record);
        },

        updateOne: async (filter: any, updateData: any) => {
            const tenantId = await getTenantIdOrThrow();
            const prismaData = filterGatePassForPrisma(updateData);
            await prisma.gatePass.updateMany({
                where: { ...filter, tenantId },
                data: prismaData
            });
            return true;
        },

        delete: async (id: string) => {
            const tenantId = await getTenantIdOrThrow();
            await prisma.gatePass.deleteMany({ where: { id, tenantId } });
            return true;
        },

        deleteMany: async (filter: any) => {
            const tenantId = await getTenantIdOrThrow();

            const whereClause: any = { ...filter, tenantId };

            const res = await prisma.gatePass.deleteMany({ where: whereClause });
            return { deletedCount: res.count };
        },

        countDocuments: async (filter: any = {}) => {
            const tenantId = await getTenantIdOrThrow();

            const whereClause: any = { ...filter, tenantId };

            return await prisma.gatePass.count({ where: whereClause });
        },

        count: async (filter: any = {}) => {
            return db.gatePasses.countDocuments(filter);
        }
    },

    gatePassTokens: {
        getByToken: async (token: string) => {
            const record = await prisma.gatePassToken.findUnique({
                where: { token }
            });
            return record;
        },

        create: async (data: any) => {
            const prismaData = {
                ...filterGatePassTokenForPrisma(data),
                id: crypto.randomUUID()
            };
            const record = await prisma.gatePassToken.create({ data: prismaData });
            return record;
        },

        markAsUsed: async (token: string) => {
            await prisma.gatePassToken.update({
                where: { token },
                data: { isUsed: true }
            });
            return true;
        },

        deleteExpired: async () => {
            await prisma.gatePassToken.deleteMany({
                where: { expiresAt: { lt: new Date() } }
            });
            return true;
        },

        deleteMany: async (filter: any = {}) => {
            const res = await prisma.gatePassToken.deleteMany({ where: filter });
            return { deletedCount: res.count };
        }
    },

    fieldEnforcement: {
        find: async (filter: any) => {
            const tenantId = await getTenantIdOrThrow();

            const whereClause: any = { tenantId };
            if (filter.hostelName) {
                if (typeof filter.hostelName === 'object' && filter.hostelName.$regex) {
                    const rawRegex = String(filter.hostelName.$regex);
                    const isExact = rawRegex.startsWith('^') && rawRegex.endsWith('$');
                    const pattern = rawRegex.replace(/^\^|\$$/g, '');
                    whereClause.hostelName = isExact
                        ? { equals: pattern, mode: 'insensitive' }
                        : { contains: pattern, mode: 'insensitive' };
                } else {
                    whereClause.hostelName = { equals: String(filter.hostelName).trim(), mode: 'insensitive' };
                }
            }

            const data = await prisma.fieldEnforcement.findMany({ where: whereClause });
            return data.map(mapFieldEnforcementToCamelCase);
        },

        findOneAndUpdate: async (filter: any, update: any, options: { upsert?: boolean; new?: boolean } = {}) => {
            const tenantId = await getTenantIdOrThrow();

            const prismaData = filterFieldEnforcementForPrisma(update.$set || update);
            const hostelName = filter.hostelName?.$regex ? filter.hostelName.$regex.replace(/^\^|\$$/g, '') : (typeof filter.hostelName === 'string' ? filter.hostelName : null);

            if (!hostelName) return null;

            const existing = await prisma.fieldEnforcement.findFirst({
                where: { tenantId, hostelName: { equals: hostelName, mode: 'insensitive' } }
            });

            if (existing) {
                const data = await prisma.fieldEnforcement.update({
                    where: { id: existing.id },
                    data: { ...prismaData, tenantId }
                });
                return mapFieldEnforcementToCamelCase(data);
            } else if (options.upsert) {
                const data = await prisma.fieldEnforcement.create({
                    data: {
                        ...prismaData,
                        id: crypto.randomUUID(),
                        hostelName,
                        tenantId
                    }
                });
                return mapFieldEnforcementToCamelCase(data);
            }
            return null;
        },

        findOneAndDelete: async (filter: any) => {
            const tenantId = await getTenantIdOrThrow();
            const hostelName = filter.hostelName?.$regex ? filter.hostelName.$regex.replace(/^\^|\$$/g, '') : (typeof filter.hostelName === 'string' ? filter.hostelName : null);
            if (!hostelName) return null;

            const existing = await prisma.fieldEnforcement.findFirst({
                where: { tenantId, hostelName: { equals: hostelName, mode: 'insensitive' } }
            });
            if (existing) {
                await prisma.fieldEnforcement.delete({ where: { id: existing.id } });
            }
            return true;
        },

        deleteMany: async (filter: any) => {
            const tenantId = await getTenantIdOrThrow();
            await prisma.fieldEnforcement.deleteMany({ where: { ...filter, tenantId } });
            return true;
        }
    },

    notifications: {
        list: async (filters: any = {}, options: { limit?: number } = {}) => {
            const tenantId = await getTenantIdOrThrow();
            const limit = options.limit || 50;
            const whereClause: any = { tenantId };

            if (filters.$or) {
                whereClause.OR = filters.$or.map((part: any) => {
                    const partClause: any = {};
                    if (part.targetType) partClause.targetType = part.targetType;
                    if (part.targetHostel) partClause.targetHostel = part.targetHostel;
                    if (part.targetStudentId) partClause.targetStudentId = part.targetStudentId;
                    return partClause;
                });
            } else {
                if (filters.targetStudentId) whereClause.targetStudentId = filters.targetStudentId;
                if (filters.targetType) whereClause.targetType = filters.targetType;
                if (filters.targetHostel) whereClause.targetHostel = filters.targetHostel;
            }

            if (filters.createdAt && filters.createdAt.$gte) {
                whereClause.createdAt = { gte: new Date(filters.createdAt.$gte) };
            }

            const records = await prisma.notification.findMany({
                where: whereClause,
                orderBy: { createdAt: 'desc' },
                take: limit
            });

            const studentIds = records
                .map(n => n.targetStudentId)
                .filter((id): id is string => !!id);

            const students = studentIds.length > 0
                ? await prisma.student.findMany({
                    where: { tenantId, id: { in: studentIds } },
                    select: { id: true, name: true, registrationId: true }
                })
                : [];

            const studentMap = new Map(students.map((s: any) => [s.id, { name: s.name, registration_id: s.registrationId }]));

            return records.map((n: any) => {
                const studentInfo = n.targetStudentId ? studentMap.get(n.targetStudentId) : null;
                const formatted = {
                    ...n,
                    target_student_id: studentInfo || n.targetStudentId
                };
                return {
                    ...mapNotificationToCamelCase(formatted),
                    targetStudentId: formatted.target_student_id
                };
            });
        },

        getById: async (id: string) => {
            const tenantId = await getTenantIdOrThrow();
            const record = await prisma.notification.findFirst({
                where: { id, tenantId }
            });
            return record ? mapNotificationToCamelCase(record) : null;
        },

        create: async (data: any) => {
            const tenantId = await getTenantIdOrThrow();
            const prismaData = {
                ...filterNotificationForPrisma(data),
                id: crypto.randomUUID(),
                tenantId
            };
            const record = await prisma.notification.create({ data: prismaData });
            return mapNotificationToCamelCase(record);
        },

        update: async (id: string, data: any) => {
            const tenantId = await getTenantIdOrThrow();
            const existing = await prisma.notification.findFirst({ where: { id, tenantId } });
            if (!existing) throw new Error("Notification not found in this tenant");
            const prismaData = filterNotificationForPrisma(data);
            delete prismaData.tenantId;
            const record = await prisma.notification.update({
                where: { id },
                data: prismaData
            });
            return mapNotificationToCamelCase(record);
        },

        delete: async (id: string) => {
            const tenantId = await getTenantIdOrThrow();
            await prisma.notification.deleteMany({ where: { id, tenantId } });
            return true;
        },

        acknowledge: async (notificationId: string, studentId: string) => {
            const tenantId = await getTenantIdOrThrow();
            const notif = await prisma.notification.findFirst({ where: { id: notificationId, tenantId } });
            if (!notif) return null;

            const acknowledged = Array.isArray(notif.acknowledgedBy) ? (notif.acknowledgedBy as any[]) : [];
            if (!acknowledged.includes(studentId)) {
                acknowledged.push(studentId);
                await prisma.notification.update({
                    where: { id: notificationId },
                    data: { acknowledgedBy: acknowledged }
                });
            }
            return true;
        },

        deleteMany: async (filter: any) => {
            const tenantId = await getTenantIdOrThrow();
            const whereClause: any = { tenantId };
            if (filter.id) whereClause.id = filter.id;
            if (filter._id) whereClause.id = filter._id;
            if (filter.createdAt) {
                if (filter.createdAt.$lt) whereClause.createdAt = { lt: filter.createdAt.$lt };
                else if (filter.createdAt.lt) whereClause.createdAt = { lt: filter.createdAt.lt };
                else whereClause.createdAt = filter.createdAt;
            }
            if (filter.targetStudentId) {
                if (filter.targetStudentId.$in) whereClause.targetStudentId = { in: filter.targetStudentId.$in };
                else if (filter.targetStudentId.in) whereClause.targetStudentId = { in: filter.targetStudentId.in };
                else whereClause.targetStudentId = filter.targetStudentId;
            }
            if (filter.targetHostel) whereClause.targetHostel = filter.targetHostel;
            if (filter.message) whereClause.message = filter.message;
            return await prisma.notification.deleteMany({ where: whereClause });
        }
    },

    transactions: {
        list: async (filters: any = {}, options: { limit?: number } = {}) => {
            const tenantId = await getTenantIdOrThrow();

            const limit = options.limit || 100;
            const whereClause: any = {
                student: { tenantId }
            };

            if (filters.status && filters.status !== 'all') whereClause.status = filters.status;
            if (filters.studentId) whereClause.studentId = filters.studentId;

            if (filters.search) {
                whereClause.OR = [
                    { registrationId: { contains: filters.search, mode: 'insensitive' } },
                    { utrNumber: { contains: filters.search, mode: 'insensitive' } }
                ];
            }

            if (filters.utrNumber) whereClause.utrNumber = filters.utrNumber;

            const records = await prisma.transaction.findMany({
                where: whereClause,
                orderBy: { createdAt: 'desc' },
                take: limit,
                include: {
                    student: {
                        select: {
                            name: true,
                            hostelName: true,
                            roomNumber: true,
                            email: true
                        }
                    }
                }
            });

            return records.map((t: any) => {
                const formatted = {
                    ...t,
                    students: t.student
                };
                return mapTransactionToCamelCase(formatted);
            });
        },

        findOne: async (filter: any) => {
            const tenantId = await getTenantIdOrThrow();

            const whereClause: any = { student: { tenantId } };
            if (filter.utrNumber) whereClause.utrNumber = filter.utrNumber;
            if (filter.status && filter.status.$ne) whereClause.status = { not: filter.status.$ne };
            if (filter.status && typeof filter.status === 'string') whereClause.status = filter.status;

            const data = await prisma.transaction.findFirst({
                where: whereClause
            });
            return data ? mapTransactionToCamelCase(data) : null;
        },

        update: async (id: string, updateData: any) => {
            const tenantId = await getTenantIdOrThrow();
            const existing = await prisma.transaction.findFirst({
                where: { id, student: { tenantId } }
            });
            if (!existing) throw new Error("Transaction not found in this tenant");
            const prismaData = filterTransactionForPrisma(updateData.$set || updateData);
            const data = await prisma.transaction.update({
                where: { id },
                data: prismaData
            });
            return mapTransactionToCamelCase(data);
        },

        findById: async (id: string) => {
            const tenantId = await getTenantIdOrThrow();
            const record = await prisma.transaction.findFirst({
                where: { id, student: { tenantId } }
            });
            return record ? mapTransactionToCamelCase(record) : null;
        },

        delete: async (id: string) => {
            const tenantId = await getTenantIdOrThrow();
            await prisma.transaction.deleteMany({ where: { id, student: { tenantId } } });
            return true;
        },

        create: async (transactionData: any) => {
            const prismaData = filterTransactionForPrisma(transactionData);
            if (!prismaData.id) {
                prismaData.id = crypto.randomUUID();
            }
            const data = await prisma.transaction.create({
                data: prismaData
            });
            return mapTransactionToCamelCase(data);
        }
    },

    permissions: {
        list: async (filters: any = {}, options: { limit?: number; offset?: number; populate?: boolean; skipCount?: boolean; countOnly?: boolean } = {}) => {
            const tenantId = await getTenantIdOrThrow();

            const whereClause: any = {};
            const andConditions: any[] = [{ student: { tenantId } }];

            // ⚡ DIRECT INDEX SEEK: If studentId is known, query directly on permissions.student_id
            if (filters.studentId) {
                andConditions.push({ studentId: filters.studentId });
            } else if (filters.registrationId) {
                andConditions.push({ student: { registrationId: { equals: filters.registrationId, mode: 'insensitive' } } });
            } else if (filters.email) {
                andConditions.push({ student: { email: { equals: filters.email, mode: 'insensitive' } } });
            } else if (filters.firebaseUID || filters.firebaseUid) {
                andConditions.push({
                    student: {
                        firebaseUid: filters.firebaseUID || filters.firebaseUid
                    }
                });
            }

            if (filters.status && filters.status !== 'all' && filters.status !== 'hidden') {
                if (filters.status === 'allowed') {
                    andConditions.push({
                        OR: [
                            { status: 'allowed' },
                            { deanStatus: 'allowed' },
                            { status: 'approved' },
                            { deanStatus: 'approved' }
                        ]
                    });
                    if (!filters.isWardenView) {
                        andConditions.push({
                            OR: [
                                { deanStatus: null },
                                { deanStatus: { not: 'pending' } }
                            ]
                        });
                    }
                } else if (filters.status === 'approved_any') {
                    andConditions.push({
                        OR: [
                            { status: 'allowed' },
                            { deanStatus: 'allowed' },
                            { wardenStatus: 'allowed' },
                            { status: 'approved' },
                            { deanStatus: 'approved' },
                            { wardenStatus: 'approved' }
                        ]
                    });
                } else if (filters.status === 'pending' && filters.pendingRole === 'warden') {
                    andConditions.push({
                        wardenStatus: 'pending',
                        status: 'pending',
                        deanStatus: { notIn: ['rejected', 'cancelled', 'expired'] },
                        toDateTime: { gt: new Date() }
                    });
                } else if (filters.status === 'pending' && filters.pendingRole === 'dean') {
                    andConditions.push({
                        deanStatus: 'pending',
                        status: { notIn: ['rejected', 'cancelled', 'expired'] },
                        wardenStatus: { notIn: ['rejected', 'cancelled', 'expired'] },
                        toDateTime: { gt: new Date() }
                    });
                } else {
                    andConditions.push({ status: filters.status });
                }
            }

            if (filters.excludeInactive) {
                const nowDate = new Date();
                andConditions.push(
                    { status: { notIn: ['cancelled', 'expired'] } },
                    { OR: [{ wardenStatus: null }, { wardenStatus: { notIn: ['cancelled', 'expired'] } }] },
                    { OR: [{ deanStatus: null }, { deanStatus: { notIn: ['cancelled', 'expired'] } }] },
                    {
                        OR: [
                            { toDateTime: { gt: nowDate } },
                            { status: { in: ['allowed', 'approved', 'rejected', 'completed'] } },
                            { deanStatus: { in: ['allowed', 'approved', 'rejected'] } },
                            { wardenStatus: { in: ['rejected'] } }
                        ]
                    }
                );
            }

            if (andConditions.length > 0) {
                whereClause.AND = andConditions;
            }

            // Exclude artificial manual toggle records
            whereClause.NOT = {
                OR: [
                    {
                        reason: {
                            contains: 'Manual Management Override',
                            mode: 'insensitive'
                        }
                    },
                    {
                        reason: {
                            contains: 'Manual Leave — By ',
                            mode: 'insensitive'
                        }
                    }
                ]
            };

            if (filters.status === 'hidden') {
                whereClause.isHidden = true;
            } else {
                whereClause.isHidden = false;
            }

            if (filters.authorizedHostels && filters.authorizedHostels.length > 0) {
                const hostelVariations = filters.authorizedHostels.flatMap((h: string) => [
                    h,
                    h.toUpperCase(),
                    h.toLowerCase()
                ]);
                whereClause.student = { ...(whereClause.student || {}), hostelName: { in: hostelVariations } };
            } else if (filters.hostelName && filters.hostelName !== 'all') {
                const hostelVariations = [
                    filters.hostelName,
                    filters.hostelName.toUpperCase(),
                    filters.hostelName.toLowerCase()
                ];
                whereClause.student = { ...(whereClause.student || {}), hostelName: { in: hostelVariations } };
            }

            if (options.countOnly) {
                const total = await prisma.permission.count({ where: whereClause }).catch(() => 0);
                return { records: [], total };
            }

            let total = 0;
            let records: any[] = [];
            try {
                // ⚡ CONCURRENT EXECUTION: Run count and findMany in parallel
                const [countRes, recordsRes] = await Promise.all([
                    options.skipCount ? Promise.resolve(0) : prisma.permission.count({ where: whereClause }),
                    prisma.permission.findMany({
                        where: whereClause,
                        orderBy: { createdAt: 'desc' },
                        take: options.limit || undefined,
                        skip: options.offset || undefined,
                        include: options.populate !== false ? {
                            student: {
                                select: {
                                    id: true,
                                    name: true,
                                    registrationId: true,
                                    erpInformation: true,
                                    erpId: true,
                                    phoneNumber: true,
                                    email: true,
                                    fatherName: true,
                                    fatherNumber: true,
                                    motherName: true,
                                    motherNumber: true,
                                    hostelName: true,
                                    roomNumber: true,
                                    collegeName: true,
                                    branch: true,
                                    year: true,
                                    semester: true,
                                    studentStatus: true,
                                    profilePicture: true
                                }
                            }
                        } : undefined
                    })
                ]);
                total = countRes;
                records = recordsRes;
            } catch (dbErr) {
                console.error("Error in db.permissions.list:", dbErr);
                total = 0;
                records = [];
            }

            const mappedRecords = records.map((p: any) => {
                const formatted = {
                    ...p,
                    students: p.student
                };
                return mapPermissionToCamelCase(formatted);
            });

            return {
                records: mappedRecords,
                total
            };
        },

        count: async (filters: any = {}) => {
            const tenantId = await getTenantIdOrThrow();

            const whereClause: any = {
                student: { tenantId }
            };
            if (filters.studentId) whereClause.studentId = filters.studentId;
            if (filters.firebaseUID || filters.firebaseUid) {
                whereClause.student = {
                    ...(whereClause.student || {}),
                    firebaseUid: filters.firebaseUID || filters.firebaseUid
                };
            }
            if (filters.registrationId) {
                whereClause.student = {
                    ...(whereClause.student || {}),
                    registrationId: filters.registrationId
                };
            }

            if (filters.status && filters.status !== 'all' && filters.status !== 'hidden') {
                if (filters.status === 'allowed') {
                    whereClause.OR = [{ status: 'allowed' }, { deanStatus: 'allowed' }];
                } else {
                    whereClause.status = filters.status;
                }
            }

            // Exclude artificial manual toggle records
            whereClause.NOT = {
                OR: [
                    {
                        reason: {
                            contains: 'Manual Management Override',
                            mode: 'insensitive'
                        }
                    },
                    {
                        reason: {
                            contains: 'Manual Leave — By ',
                            mode: 'insensitive'
                        }
                    }
                ]
            };

            if (filters.status === 'hidden') {
                whereClause.isHidden = true;
            } else {
                whereClause.isHidden = false;
            }

            if (filters.authorizedHostels && filters.authorizedHostels.length > 0) {
                const hostelVariations = filters.authorizedHostels.flatMap((h: string) => [
                    h,
                    h.toUpperCase(),
                    h.toLowerCase()
                ]);
                whereClause.student = { ...(whereClause.student || {}), hostelName: { in: hostelVariations } };
            } else if (filters.hostelName && filters.hostelName !== 'all') {
                const hostelVariations = [
                    filters.hostelName,
                    filters.hostelName.toUpperCase(),
                    filters.hostelName.toLowerCase()
                ];
                whereClause.student = { ...(whereClause.student || {}), hostelName: { in: hostelVariations } };
            }

            return await prisma.permission.count({ where: whereClause });
        },

        countDocuments: async (filters: any = {}) => {
            return db.permissions.count(filters);
        },

        getById: async (id: string, options: { populate?: boolean } = {}) => {
            const tenantId = await getTenantIdOrThrow();
            const record = await prisma.permission.findFirst({
                where: { id, student: { tenantId } },
                include: options.populate !== false ? { student: true } : undefined
            });
            if (!record) return null;
            const formatted = {
                ...record,
                students: (record as any).student
            };
            return mapPermissionToCamelCase(formatted);
        },

        create: async (permissionData: any) => {
            const permissionWithDefaults = {
                wardenStatus: 'pending',
                deanStatus: 'pending',
                parentStatus: 'pending',
                ...permissionData
            };
            const prismaData = filterPermissionForPrisma(permissionWithDefaults);
            if (!prismaData.id) {
                prismaData.id = crypto.randomUUID();
            }
            const record = await prisma.permission.create({
                data: prismaData
            });
            return mapPermissionToCamelCase(record);
        },

        update: async (id: string, updateData: any) => {
            const tenantId = await getTenantIdOrThrow();
            const existing = await prisma.permission.findFirst({
                where: { id, student: { tenantId } }
            });
            if (!existing) throw new Error("Permission not found in this tenant");
            const prismaData = filterPermissionForPrisma(updateData.$set || updateData);
            const record = await prisma.permission.update({
                where: { id },
                data: prismaData
            });
            return mapPermissionToCamelCase(record);
        },

        deleteMany: async (filters: any) => {
            const tenantId = await getTenantIdOrThrow();

            const whereClause: any = {
                student: { tenantId }
            };
            if (filters.studentId) {
                whereClause.studentId = filters.studentId;
            }
            if (filters.hostelName) {
                whereClause.student.hostelName = { contains: filters.hostelName, mode: 'insensitive' };
            }
            if (filters.beforeDate) {
                whereClause.fromDateTime = { lte: new Date(filters.beforeDate) };
            }
            await prisma.permission.deleteMany({
                where: whereClause
            });
            return true;
        },

        deleteByIds: async (ids: string[]) => {
            if (!ids || ids.length === 0) return true;
            const tenantId = await getTenantIdOrThrow();
            await prisma.permission.deleteMany({
                where: { id: { in: ids }, student: { tenantId } }
            });
            return true;
        },

        hideByIds: async (ids: string[], isHidden: boolean = true) => {
            if (!ids || ids.length === 0) return true;
            const tenantId = await getTenantIdOrThrow();
            await (prisma.permission as any).updateMany({
                where: { id: { in: ids }, student: { tenantId } },
                data: { isHidden }
            });
            return true;
        }
    },

    studentFieldProgress: {
        find: async (filter: any) => {
            const tenantId = await getTenantIdOrThrow();

            const whereClause: any = {
                student: { tenantId }
            };
            if (filter.hostelName) {
                whereClause.hostelName = { equals: String(filter.hostelName).trim(), mode: 'insensitive' };
            }
            if (filter.studentId) {
                whereClause.studentId = String(filter.studentId).trim();
            }
            if (filter.fieldId) {
                whereClause.fieldId = String(filter.fieldId).trim();
            }
            // Guard: never return every student's progress in the tenant if an unsupported filter was passed
            if (!filter.hostelName && !filter.studentId && !filter.fieldId) {
                return [];
            }

            const records = await prisma.studentFieldProgress.findMany({
                where: whereClause
            });
            return records.map(mapStudentFieldProgressToCamelCase);
        },

        upsert: async (recordData: any) => {
            const cleanStudentId = String(recordData.studentId).trim();
            const cleanFieldId = String(recordData.fieldId).trim();
            const cleanHostelName = String(recordData.hostelName || "").trim();
            const prismaData = filterStudentFieldProgressForPrisma({
                ...recordData,
                studentId: cleanStudentId,
                fieldId: cleanFieldId,
                hostelName: cleanHostelName,
                firebaseUid: cleanStudentId,
            });
            const existing = await prisma.studentFieldProgress.findFirst({
                where: {
                    studentId: cleanStudentId,
                    fieldId: cleanFieldId,
                    hostelName: { equals: cleanHostelName, mode: 'insensitive' },
                }
            });
            if (existing) {
                const data = await prisma.studentFieldProgress.update({
                    where: { id: existing.id },
                    data: prismaData
                });
                return mapStudentFieldProgressToCamelCase(data);
            } else {
                prismaData.id = crypto.randomUUID();
                const data = await prisma.studentFieldProgress.create({
                    data: prismaData
                });
                return mapStudentFieldProgressToCamelCase(data);
            }
        },

        deleteMany: async (filter: any) => {
            const tenantId = await getTenantIdOrThrow();

            const whereClause: any = {
                student: { tenantId }
            };
            if (filter.hostelName) {
                whereClause.hostelName = { equals: String(filter.hostelName).trim(), mode: 'insensitive' };
            }
            if (filter.studentId) {
                if (typeof filter.studentId === 'object' && Array.isArray(filter.studentId.$in)) {
                    whereClause.studentId = { in: filter.studentId.$in.map(String) };
                } else {
                    whereClause.studentId = String(filter.studentId).trim();
                }
            }

            const result = await prisma.studentFieldProgress.deleteMany({
                where: whereClause
            });
            return { deletedCount: result.count };
        }
    }
};

export default db;
