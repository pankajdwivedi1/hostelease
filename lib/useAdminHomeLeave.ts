"use client";

import React, { useState } from "react";
import { showToast, showConfirm } from "@/lib/toast";
import { HOME_LEAVE_REASONS } from "@/lib/adminConstants";

interface UseAdminHomeLeaveProps {
  students: any[];
  setStudents: React.Dispatch<React.SetStateAction<any[]>>;
  permissions?: any[];
  setPermissions: React.Dispatch<React.SetStateAction<any[]>>;
  fetchPermissions: (filter?: any, silent?: boolean) => Promise<any> | void;
  filter: any;
  showToast: (msg: string, type?: "success" | "error" | "info" | "warning") => void;
  setSelectedRoomStudents?: React.Dispatch<React.SetStateAction<any[]>>;
  userType?: string | null;
}

export function useAdminHomeLeave({
  students,
  setStudents,
  permissions = [],
  setPermissions,
  fetchPermissions,
  filter,
  showToast,
  setSelectedRoomStudents = () => {},
  userType = "admin",
}: UseAdminHomeLeaveProps) {
  const [selectedPermissionIds, setSelectedPermissionIds] = useState<string[]>([]);
  const [isDeletingPermissions, setIsDeletingPermissions] = useState(false);
  const [isHidingPermissions, setIsHidingPermissions] = useState(false);
  const [showHomeLeaveModal, setShowHomeLeaveModal] = useState(false);
  const [homeLeaveModalStudent, setHomeLeaveModalStudent] = useState<any>(null);
  const [homeLeaveFromDate, setHomeLeaveFromDate] = useState("");
  const [homeLeaveToDate, setHomeLeaveToDate] = useState("");
  const [homeLeaveReason, setHomeLeaveReason] = useState("Going Home / Visiting Family");
  const [homeLeaveReasonCategory, setHomeLeaveReasonCategory] = useState("Going Home / Visiting Family");
  const [homeLeaveCustomReason, setHomeLeaveCustomReason] = useState("");
  const [isLeaveReasonDropdownOpen, setIsLeaveReasonDropdownOpen] = useState(false);
  const [isSubmittingHomeLeave, setIsSubmittingHomeLeave] = useState(false);
  const [editLeaveModalData, setEditLeaveModalData] = useState<{
    permissionId?: string;
    studentId?: string;
    studentName: string;
    registrationId?: string;
    fromDateTime: string;
    toDateTime: string;
    reason: string;
  } | null>(null);
  const [isSubmittingEditLeave, setIsSubmittingEditLeave] = useState(false);

  const findExistingUnexpiredLeave = (student: any) => {
    const sId = (student?.id || student?._id)?.toString();
    const nowMs = Date.now();
    return (permissions || []).find((p: any) => {
      const pSid = (typeof p.studentId === 'object' ? (p.studentId?._id || p.studentId?.id) : p.studentId)?.toString();
      const matches = (sId && pSid === sId) || (student?.registrationId && p.registrationId === student.registrationId);
      if (!matches) return false;
      const rType = String(p.requestType || '').toLowerCase();
      if (!(rType.includes('leave') || rType === 'hleave')) return false;
      if (
        p.status === 'rejected' ||
        p.status === 'cancelled' ||
        p.status === 'expired' ||
        p.status === 'completed' ||
        p.wardenStatus === 'rejected' ||
        p.wardenStatus === 'cancelled' ||
        p.wardenStatus === 'expired' ||
        p.deanStatus === 'rejected' ||
        p.deanStatus === 'cancelled' ||
        p.deanStatus === 'expired'
      ) {
        return false;
      }
      const toTime = p.toDateTime ? new Date(p.toDateTime).getTime() : 0;
      if (toTime > 0 && toTime < nowMs) return false;
      return true;
    });
  };

  const openHomeLeaveModal = (student: any) => {
    if (findExistingUnexpiredLeave(student)) {
      showToast("Leave already applied. A new leave can only be applied if the old leave is rejected, expired, or removed by the student.", "warning");
      return;
    }

    setHomeLeaveModalStudent(student);
    const now = new Date();
    const sixDaysLater = new Date(now.getTime() + 6 * 24 * 60 * 60 * 1000);
    const formatForInputIST = (d: Date) => {
      try {
        const parts = new Intl.DateTimeFormat('en-CA', {
          timeZone: 'Asia/Kolkata',
          year: 'numeric', month: '2-digit', day: '2-digit',
          hour: '2-digit', minute: '2-digit', hour12: false
        }).formatToParts(d);
        const get = (type: string) => parts.find(p => p.type === type)?.value || '';
        return `${get('year')}-${get('month')}-${get('day')}T${get('hour')}:${get('minute')}`;
      } catch {
        return d.toISOString().slice(0, 16);
      }
    };
    const localNowStr = formatForInputIST(now);
    const sixDaysLaterStr = formatForInputIST(sixDaysLater);

    setHomeLeaveFromDate(localNowStr);
    setHomeLeaveToDate(sixDaysLaterStr);

    const rawExistingReason = student?.leaveReason || "";

    // Auto-pick reason from student or default to first category

    if (rawExistingReason) {
      if (HOME_LEAVE_REASONS.includes(rawExistingReason) && rawExistingReason !== "Other (Please Specify)") {
        setHomeLeaveReasonCategory(rawExistingReason);
        setHomeLeaveReason(rawExistingReason);
        setHomeLeaveCustomReason("");
      } else {
        setHomeLeaveReasonCategory("Other (Please Specify)");
        setHomeLeaveReason(rawExistingReason);
        setHomeLeaveCustomReason(rawExistingReason);
      }
    } else {
      setHomeLeaveReasonCategory("Going Home / Visiting Family");
      setHomeLeaveReason("Going Home / Visiting Family");
      setHomeLeaveCustomReason("");
    }

    setIsLeaveReasonDropdownOpen(false);
    setShowHomeLeaveModal(true);
  };

  const handleConfirmHomeLeave = async () => {
    if (!homeLeaveModalStudent) return;

    if (findExistingUnexpiredLeave(homeLeaveModalStudent)) {
      showToast("Leave already applied. A new leave can only be applied if the old leave is rejected, expired, or removed by the student.", "error");
      setShowHomeLeaveModal(false);
      setHomeLeaveModalStudent(null);
      return;
    }

    try {
      setIsSubmittingHomeLeave(true);
      const studentId = homeLeaveModalStudent.id || homeLeaveModalStudent._id;
      const res = await fetch("/api/getpass/manual-toggle", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          studentId: studentId.toString(),
          action: "out",
          requestType: "HOME-LEAVE",
          enforceNoExistingLeave: true,
          reason: homeLeaveReason || "Home Leave",
          fromDateTime: homeLeaveFromDate,
          toDateTime: homeLeaveToDate,
          userType: userType || "warden",
          operator: userType || "Warden"
        })
      });
      const data = await res.json();

      if (data.success) {
        // Add server-created permission into local permissions list immediately so room cards update in real time
        const createdPerm = data.permission || {
          _id: "perm-manual-" + Date.now(),
          id: "perm-manual-" + Date.now(),
          studentId: studentId.toString(),
          registrationId: homeLeaveModalStudent.registrationId,
          name: homeLeaveModalStudent.name,
          fromDateTime: homeLeaveFromDate,
          toDateTime: homeLeaveToDate,
          reason: homeLeaveReason || "Home Leave",
          status: "pending",
          wardenStatus: userType === "warden" ? "allowed" : "pending",
          deanStatus: (userType === "dean" || userType === "admin" || userType === "superadmin") ? "allowed" : "pending",
          requestType: "leave"
        };
        setPermissions(prev => [createdPerm, ...prev]);

        setSelectedRoomStudents(prev => prev.map(s => {
          const sId = s.id || s._id;

          if (sId?.toString() === studentId?.toString()) {
            return {
              ...s,
              studentStatus: "out",
              outingType: "leave",
              leaveFrom: homeLeaveFromDate,
              leaveTo: homeLeaveToDate,
              leaveReason: homeLeaveReason || "Home Leave"
            };
          }

          return s;
        }));

        setStudents(prev => prev.map(s => {
          const sId = s.id || s._id;

          if (sId?.toString() === studentId?.toString()) {
            return {
              ...s,
              studentStatus: "out",
              outingType: "leave",
              leaveFrom: homeLeaveFromDate,
              leaveTo: homeLeaveToDate,
              leaveReason: homeLeaveReason || "Home Leave"
            };
          }

          return s;
        }));
        showToast(`Marked ${homeLeaveModalStudent.name} on Home-Leave!`, "success");
        setShowHomeLeaveModal(false);
        setHomeLeaveModalStudent(null);
      } else {
        showToast(data.error || "Failed to mark home-leave", "error");
      }
    } catch (e: any) {
      console.error("Home leave error:", e);
      showToast("Error: " + (e.message || "Failed to submit"), "error");
    } finally {
      setIsSubmittingHomeLeave(false);
    }
  };

  const handleUnmarkHomeLeave = async (student: any) => {
    if (!student) return;

    try {
      const studentId = student.id || student._id;
      const res = await fetch("/api/getpass/manual-toggle", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          studentId: studentId.toString(),
          action: "in",
          reason: "Returned from Home-Leave",
          userType: userType || "warden",
          operator: userType || "Warden"
        })
      });
      const data = await res.json();

      if (data.success) {
        setSelectedRoomStudents(prev => prev.map(s => {
          const sId = s.id || s._id;

          if (sId?.toString() === studentId?.toString()) {
            return {
              ...s,
              studentStatus: "in",
              outingType: undefined,
              leaveFrom: undefined,
              leaveTo: undefined,
              leaveReason: undefined
            };
          }

          return s;
        }));

        setStudents(prev => prev.map(s => {
          const sId = s.id || s._id;

          if (sId?.toString() === studentId?.toString()) {
            return {
              ...s,
              studentStatus: "in",
              outingType: undefined,
              leaveFrom: undefined,
              leaveTo: undefined,
              leaveReason: undefined
            };
          }

          return s;
        }));
        showToast(`Marked ${student.name} as Returned (IN)!`, "success");
      } else {
        showToast("Failed to mark returned: " + (data.error || "Unknown error"), "error");
      }
    } catch (e: any) {
      console.error("Unmark home leave error:", e);
      showToast("Error: " + (e.message || "Failed to submit"), "error");
    }
  };

  const openEditLeaveModal = (permission: any) => {
    const student = (typeof permission.studentId === "object" ? permission.studentId : null) || permission.students || permission.student || null;
    const formatForInput = (dVal: any) => {
      if (!dVal) return "";
      const d = new Date(dVal);
      if (isNaN(d.getTime())) return "";
      const tzOffset = d.getTimezoneOffset() * 60000;
      return new Date(d.getTime() - tzOffset).toISOString().slice(0, 16);
    };
    const sId = student?._id || student?.id || (typeof permission.studentId === 'string' ? permission.studentId : null);
    const sName = student?.name || permission.name || permission.studentName || "Student";
    const sReg = student?.registrationId || permission.registrationId || "";

    setEditLeaveModalData({
      permissionId: permission._id || permission.id,
      studentId: sId,
      studentName: sName,
      registrationId: sReg,
      fromDateTime: formatForInput(permission.fromDateTime),
      toDateTime: formatForInput(permission.toDateTime),
      reason: permission.reason || "",
    });
  };

  const openEditLeaveModalForStudent = (student: any, existingPermission?: any) => {
    const formatForInput = (dVal: any) => {
      if (!dVal) return "";
      const d = new Date(dVal);
      if (isNaN(d.getTime())) return "";
      const tzOffset = d.getTimezoneOffset() * 60000;
      return new Date(d.getTime() - tzOffset).toISOString().slice(0, 16);
    };
    const now = new Date();
    const tzOffset = now.getTimezoneOffset() * 60000;
    const defaultFrom = new Date(now.getTime() - tzOffset).toISOString().slice(0, 16);
    const defaultTo = new Date(now.getTime() + 2 * 24 * 60 * 60 * 1000 - tzOffset).toISOString().slice(0, 16);

    setEditLeaveModalData({
      permissionId: existingPermission?._id || existingPermission?.id,
      studentId: (student._id || student.id)?.toString(),
      studentName: student.name || "Student",
      registrationId: student.registrationId || "",
      fromDateTime: formatForInput(existingPermission?.fromDateTime || student.leaveFrom) || defaultFrom,
      toDateTime: formatForInput(existingPermission?.toDateTime || student.leaveTo) || defaultTo,
      reason: existingPermission?.reason || student.leaveReason || "Home Leave",
    });
  };

  const handleSaveEditedLeave = async () => {
    if (!editLeaveModalData) return;

    if (!editLeaveModalData.fromDateTime || !editLeaveModalData.toDateTime) {
      showToast("Please provide both departure and return dates", "error");
      return;
    }

    if (new Date(editLeaveModalData.toDateTime) <= new Date(editLeaveModalData.fromDateTime)) {
      showToast("Return date must be after departure date", "error");
      return;
    }

    setIsSubmittingEditLeave(true);

    try {
      const effectiveUserType = (typeof window !== "undefined" ? localStorage.getItem("userType") : null) || userType || "warden";

      if (editLeaveModalData.permissionId) {
        const res = await fetch("/api/permissions", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            permissionId: editLeaveModalData.permissionId,
            fromDateTime: editLeaveModalData.fromDateTime,
            toDateTime: editLeaveModalData.toDateTime,
            reason: editLeaveModalData.reason,
            userType: effectiveUserType,
          }),
        });
        const data = await res.json();

        if (!res.ok || !data.success) {
          showToast(data.error || "Failed to update leave dates", "error");
          setIsSubmittingEditLeave(false);
          return;
        }
      } else if (editLeaveModalData.studentId) {
        try {
          await fetch("/api/getpass/manual-toggle", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              studentId: editLeaveModalData.studentId,
              action: "out",
              requestType: "HOME-LEAVE",
              reason: editLeaveModalData.reason,
              fromDateTime: editLeaveModalData.fromDateTime,
              toDateTime: editLeaveModalData.toDateTime,
              userType: effectiveUserType,
              operator: effectiveUserType === "dean" || effectiveUserType === "admin" ? "Admin" : "Warden",
            }),
          });
        } catch (e) {
          console.error("Failed to sync manual toggle:", e);
        }
      }

      setPermissions((prev) =>
        prev.map((p) => {
          const pId = p._id || p.id;

          if (pId === editLeaveModalData.permissionId) {
            return {
              ...p,
              fromDateTime: editLeaveModalData.fromDateTime,
              toDateTime: editLeaveModalData.toDateTime,
              reason: editLeaveModalData.reason,
            };
          }

          return p;
        })
      );

      if (editLeaveModalData.studentId) {
        setSelectedRoomStudents((prev) =>
          prev.map((s) => {
            const sId = (s.id || s._id)?.toString();

            if (sId === editLeaveModalData.studentId) {
              return {
                ...s,
                leaveFrom: editLeaveModalData.fromDateTime,
                leaveTo: editLeaveModalData.toDateTime,
                leaveReason: editLeaveModalData.reason,
              };
            }

            return s;
          })
        );

        setStudents((prev) =>
          prev.map((s) => {
            const sId = (s.id || s._id)?.toString();

            if (sId === editLeaveModalData.studentId) {
              return {
                ...s,
                leaveFrom: editLeaveModalData.fromDateTime,
                leaveTo: editLeaveModalData.toDateTime,
                leaveReason: editLeaveModalData.reason,
              };
            }

            return s;
          })
        );
      }

      showToast("Leave details and return date updated successfully!", "success");
      setEditLeaveModalData(null);
    } catch (err: any) {
      console.error("Save edited leave error:", err);
      showToast("Error: " + (err.message || "Failed to update leave"), "error");
    } finally {
      setIsSubmittingEditLeave(false);
    }
  };

  const handleBulkDeletePermissions = async () => {
    if (selectedPermissionIds.length === 0) return;
    if (!await showConfirm(`Are you sure you want to permanently delete ${selectedPermissionIds.length} selected permission record(s)? This action cannot be undone.`)) return;

    try {
      setIsDeletingPermissions(true);

      const res = await fetch("/api/permissions", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ permissionIds: selectedPermissionIds }),
      });
      const data = await res.json();

      if (data.success) {
        showToast(`Successfully deleted ${selectedPermissionIds.length} permission record(s).`, "success");
        setSelectedPermissionIds([]);
        fetchPermissions(filter, true);
      } else {
        showToast(data.error || "Failed to delete permissions.", "error");
      }
    } catch (err: any) {
      console.error(err);
      showToast(err.message || "Failed to delete permissions.", "error");
    } finally {
      setIsDeletingPermissions(false);
    }
  };

  const handleBulkHidePermissions = async (shouldHide: boolean = true) => {
    if (selectedPermissionIds.length === 0) return;
    const actionText = shouldHide ? "hide" : "unhide";
    if (!await showConfirm(`Are you sure you want to ${actionText} ${selectedPermissionIds.length} selected permission record(s)?`)) return;

    try {
      setIsHidingPermissions(true);

      const res = await fetch("/api/permissions", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          permissionIds: selectedPermissionIds,
          action: shouldHide ? "bulkHide" : "bulkUnhide",
          isHidden: shouldHide
        }),
      });
      const data = await res.json();

      if (data.success) {
        showToast(`Successfully ${shouldHide ? 'hidden' : 'unhidden'} ${selectedPermissionIds.length} permission record(s).`, "success");
        setSelectedPermissionIds([]);
        fetchPermissions(filter, true);
      } else {
        showToast(data.error || `Failed to ${actionText} permissions.`, "error");
      }
    } catch (err: any) {
      console.error(err);
      showToast(err.message || `Failed to ${actionText} permissions.`, "error");
    } finally {
      setIsHidingPermissions(false);
    }
  };

  return {
    selectedPermissionIds,
    setSelectedPermissionIds,
    isDeletingPermissions,
    setIsDeletingPermissions,
    isHidingPermissions,
    setIsHidingPermissions,
    showHomeLeaveModal,
    setShowHomeLeaveModal,
    homeLeaveModalStudent,
    setHomeLeaveModalStudent,
    homeLeaveFromDate,
    setHomeLeaveFromDate,
    homeLeaveToDate,
    setHomeLeaveToDate,
    homeLeaveReason,
    setHomeLeaveReason,
    homeLeaveReasonCategory,
    setHomeLeaveReasonCategory,
    homeLeaveCustomReason,
    setHomeLeaveCustomReason,
    isLeaveReasonDropdownOpen,
    setIsLeaveReasonDropdownOpen,
    isSubmittingHomeLeave,
    setIsSubmittingHomeLeave,
    editLeaveModalData,
    setEditLeaveModalData,
    isSubmittingEditLeave,
    setIsSubmittingEditLeave,
    openHomeLeaveModal,
    handleConfirmHomeLeave,
    handleUnmarkHomeLeave,
    openEditLeaveModal,
    openEditLeaveModalForStudent,
    handleSaveEditedLeave,
    handleBulkDeletePermissions,
    handleBulkHidePermissions,
  };
}
