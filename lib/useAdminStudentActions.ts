"use client";

import React, { useState } from "react";
import { auth } from "@/lib/firebase";
import { showToast, showConfirm, showPrompt } from "@/lib/toast";
import { isOgiTenantSession } from "@/lib/adminConstants";

interface UseAdminStudentActionsProps {
  students: any[];
  setStudents: React.Dispatch<React.SetStateAction<any[]>>;
  permissions: any[];
  setPermissions: React.Dispatch<React.SetStateAction<any[]>>;
  showToast: (msg: string, type?: "success" | "error" | "info" | "warning") => void;
  fetchStudents?: (silent?: boolean) => Promise<any> | void;
  fetchPermissions?: (filter?: any, silent?: boolean) => Promise<any> | void;
  filter?: any;
  selectedStudent?: any;
  setSelectedStudent?: React.Dispatch<React.SetStateAction<any>>;
  setShowDeleteConfirm?: React.Dispatch<React.SetStateAction<boolean>>;
  setShowAttendanceModeSelector?: React.Dispatch<React.SetStateAction<boolean>>;
  setShowPasswordResetModal?: React.Dispatch<React.SetStateAction<boolean>>;
  title?: string;
  currentTab?: string;
  fetchAttendanceLogs?: () => void;
  setIsUpdatingSettings?: React.Dispatch<React.SetStateAction<boolean>>;
  setIsUpdatingPassword?: React.Dispatch<React.SetStateAction<boolean>>;
  isWarden?: boolean;
  authorizedHostels?: any[];
}

export function useAdminStudentActions({
  students,
  setStudents,
  permissions,
  setPermissions,
  showToast,
  fetchStudents = () => {},
  fetchPermissions = () => {},
  filter = "all",
  selectedStudent,
  setSelectedStudent = () => {},
  setShowDeleteConfirm = () => {},
  setShowAttendanceModeSelector = () => {},
  setShowPasswordResetModal = () => {},
  title = "Admin Dashboard",
  currentTab = "all",
  fetchAttendanceLogs = () => {},
  setIsUpdatingSettings = () => {},
  setIsUpdatingPassword = () => {},
  isWarden = false,
  authorizedHostels = [],
}: UseAdminStudentActionsProps) {
  const [deletingStudentId, setDeletingStudentId] = useState<string | null>(null);
  const [isTogglingStatus, setIsTogglingStatus] = useState(false);
  const [updatingAttendanceMode, setUpdatingAttendanceMode] = useState(false);

  const handleToggleProfileLock = async (studentId: string, currentStatus: boolean) => {
    try {
      const userTypeHeader = (typeof window !== "undefined" ? localStorage.getItem("userType") : null) || "admin";
      const response = await fetch(`/api/students/${studentId}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          "x-user-type": userTypeHeader,
        },
        body: JSON.stringify({ isProfileLocked: !currentStatus }),
      });
      const data = await response.json().catch(() => null);

      if (!response.ok || !data?.success) {
        throw new Error(data?.error || "Failed to update lock status");
      }

      // Update local state

      setStudents(prev => prev.map(s => s.id === studentId ? { ...s, isProfileLocked: !currentStatus } : s));

      if (selectedStudent && selectedStudent.id === studentId) {
        setSelectedStudent({ ...selectedStudent, isProfileLocked: !currentStatus });
      }

      alert(`Profile ${!currentStatus ? 'Locked' : 'Unlocked'} successfully!`);

      // 🔄 REFRESH CACHE

      fetchStudents(true);
    } catch (error: any) {
      console.error("Error toggling profile lock:", error);
      alert(error.message || "Failed to update profile lock status");
    }
  };

  const handleManualToggle = async (studentId: string, currentStatus: "in" | "out", requestType = "HOME-LEAVE", customReason?: string) => {
    if (!studentId) return;

    // Auto-detect user type from local storage

    const storedUserType = localStorage.getItem("userType") || "warden";
    const actionLabel = currentStatus === 'out' ? "Mark RETURNED (IN)" : `Mark ${requestType}`;
    let reason = customReason;

    if (currentStatus === 'in' && !reason) {
      const matchingPerm = (permissions || []).find((p: any) => {
        const pSid = (typeof p.studentId === 'object' ? (p.studentId?._id || p.studentId?.id) : p.studentId)?.toString();
        const matches = (pSid === studentId?.toString());
        const rType = String(p.requestType || '').toLowerCase();
        return matches && (rType.includes('leave') || rType === 'hleave') && p.status !== 'rejected' && p.status !== 'cancelled';
      });

      if (matchingPerm?.reason) {
        reason = matchingPerm.reason;
      } else {
        const input = window.prompt(`Enter reason for marking ${requestType} (e.g. Medical leave, Emergency leave approved verbally):`, "Management Override");
        if (input === null) return;
        reason = input || "Management Override";
      }
    }

    try {
      setIsTogglingStatus(true);

      const res = await fetch("/api/getpass/manual-toggle", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          studentId,
          userType: storedUserType,
          action: currentStatus === 'out' ? 'in' : 'out',

          requestType,
          reason: reason || "Manual Override",
          operator: (typeof window !== "undefined" ? (localStorage.getItem("adminEmail") || localStorage.getItem("wardenEmail") || auth.currentUser?.email || "") : "") || storedUserType
        }),
      });
      const data = await res.json();

      if (data.success) {
        alert(data.message || `Successfully updated status for student.`);

        // Refresh students and permissions

        fetchStudents(true);
        fetchPermissions();
        if (currentTab === "attendance") fetchAttendanceLogs();

        // If profile details are open, update them

        if (selectedStudent && selectedStudent.id === studentId) {
          setSelectedStudent({ ...selectedStudent, studentStatus: currentStatus === 'out' ? 'in' : 'out' });
        }
      } else {
        alert(data.error || "Failed to update status");
      }
    } catch (err) {
      alert("Error: Failed to update status");
    } finally {
      setIsTogglingStatus(false);
    }
  };

  const handleBulkProfileLock = async (lock: boolean) => {
    const action = lock ? "LOCK" : "UNLOCK";
    if (!await showConfirm(`Are you sure you want to ${action} ALL student profiles?`)) return;

    try {
      setIsUpdatingSettings(true);

      const response = await fetch("/api/admin/students/bulk-lock", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ lock }),
      });
      const data = await response.json();

      if (data.success) {
        alert(data.message);

        fetchStudents(true); // Refresh student list
      } else {
        throw new Error(data.error || "Failed to update profiles");
      }
    } catch (error: any) {
      console.error("Bulk lock error:", error);
      alert(error.message || "Failed to perform bulk action");
    } finally {
      setIsUpdatingSettings(false);
    }
  };

  const handleResetPassword = async (type: "dean" | "warden") => {
    const newPassword = await showPrompt(`Enter new password for ${type}:`);

    if (!newPassword || newPassword.trim().length < 4) {
      if (newPassword !== null) showToast("Password must be at least 4 characters long.", "warning");
      return;
    }

    try {
      setIsUpdatingPassword(true);

      const response = await fetch("/api/admin/passwords", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type, newPassword: newPassword.trim() }),
      });
      const data = await response.json();

      if (data.success) {
        alert(`${type.toUpperCase()} password changed successfully!`);
      } else {
        throw new Error(data.error || "Failed to update password");
      }
    } catch (error: any) {
      console.error("Password reset error:", error);
      alert(error.message || "Something went wrong while resetting password.");
    } finally {
      setIsUpdatingPassword(false);
      setShowPasswordResetModal(false);
    }
  };



  const handleDeleteStudent = async (studentId: string) => {
    try {
      setDeletingStudentId(studentId);

      const operatorName = typeof window !== 'undefined'

        ? (localStorage.getItem("wardenUsername") || localStorage.getItem("userName") || localStorage.getItem("userType") || "admin")

        : "admin";

      const response = await fetch(`/api/students/${studentId}`, {
        method: "DELETE",
        headers: {
          "x-admin-email": operatorName,
          "x-user-type": typeof window !== 'undefined' ? (localStorage.getItem("userType") || (isWarden ? "warden" : "admin")) : "admin",
          "x-warden-hostel": typeof window !== 'undefined' ? (localStorage.getItem("wardenHostelName") || (authorizedHostels || []).join(",")) : "",
        },
      });

      if (!response.ok) {
        const text = await response.text();
        throw new Error(`Failed to delete student: ${response.status} - ${text}`);
      }

      const studentName = selectedStudent?.name || "Student";
      setSelectedStudent(null);
      setShowDeleteConfirm(false);
      await Promise.all([fetchPermissions(undefined, true), fetchStudents(true)]);
      showToast(`${studentName} has been removed from database`, "success");
    } catch (error: any) {
      console.error("Error deleting student:", error);
      alert(error.message || "Failed to delete student. Please try again.");

      // ⚡ NEW: If the error is 'Student not found' (404), refresh the list anyway 

      // as it means the UI is out of sync with the database

      if (error.message?.includes("404") || error.message?.includes("not found")) {
        await Promise.all([fetchPermissions(), fetchStudents(true)]);
        setSelectedStudent(null);
        setShowDeleteConfirm(false);
      }
    } finally {
      setDeletingStudentId(null);
    }
  };

  const handleUpdateAttendanceMode = async (studentId: string, mode: "default" | "strict" | "gps-only" | "biometric") => {
    try {
      setUpdatingAttendanceMode(true);

      const response = await fetch(`/api/students/${studentId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ attendanceMode: mode }),
      });
      if (!response.ok) throw new Error("Failed to update mode");

      // Update local state

      setStudents((prev: any[]) => prev.map((s: any) => s.id === studentId ? { ...s, attendanceMode: mode } : s));

      if (selectedStudent?.id === studentId) {
        setSelectedStudent((prev: any) => prev ? { ...prev, attendanceMode: mode } : null);
      }

      setShowAttendanceModeSelector(false);
      alert(`Attendance Mode Updated to: ${mode}`);

      // 🔄 REFRESH CACHE: Ensure the updated mode is stored locally

      fetchStudents(true);
    } catch (error) {
      console.error("Error updating attendance mode:", error);
      alert("Failed to update attendance mode");
    } finally {
      setUpdatingAttendanceMode(false);
    }
  };

  const handleResetDeviceID = async (studentId: string) => {
    if (!await showConfirm("Are you sure you want to reset this student's device registration? This will allow them to register a new phone.")) return;

    try {
      const response = await fetch(`/api/students/${studentId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "resetDevice" })
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || "Failed to reset device ID on server");
      }

      // Update local state immediately for instant feedback

      if (selectedStudent && selectedStudent.id === studentId) {
        setSelectedStudent({
          ...selectedStudent,
          deviceId: "",
          webAuthnCredentials: [],
          deviceResetCount: (selectedStudent.deviceResetCount || 0) + 1,
          deviceHistory: [
            ...(selectedStudent.deviceHistory || []),

            ...(selectedStudent.deviceId ? [{
              deviceId: selectedStudent.deviceId,
              action: "reset" as const,
              timestamp: new Date().toISOString()
            }] : [])
          ]
        });
      }

      showToast("Device registration reset successfully!", "success");

      // 🔄 BACKGROUND REFRESH: Let it happen in the background

      fetchStudents(true);
    } catch (error: any) {
      console.error("Error resetting device ID:", error);
      showToast(`Failed to reset device ID: ${error.message || "Unknown error"}`, "error");
    }
  };

  const handleStatusChange = async (id: string, newStatus: "allowed" | "rejected", targetRole?: "warden" | "dean") => {
    try {
      const userType = localStorage.getItem("userType");
      const userTypeHeader = (typeof window !== "undefined" ? localStorage.getItem("userType") : null) || (title === "Super Admin Dashboard" ? "superadmin" : "admin");
      const updateData: any = { permissionId: id };
      const isWardenTarget = targetRole === "warden" || (!targetRole && userType === "warden");
      const isDeanTarget = targetRole === "dean" || (!targetRole && (userType === "admin" || userType === "superadmin" || userType === "dean"));

      if (isWardenTarget) {
        updateData.wardenStatus = newStatus;
        if (newStatus === "rejected") updateData.status = "rejected";
      } else if (isDeanTarget) {
        updateData.deanStatus = newStatus;
        if (newStatus === "rejected") updateData.status = "rejected";
        else updateData.status = "allowed";
      } else {
        updateData.status = newStatus;
      }

      setPermissions((prevPermissions) =>
        prevPermissions.map((perm) =>
          perm._id === id ? {
            ...perm,
            status: newStatus === "rejected" ? "rejected" : "allowed",
            wardenStatus: isWardenTarget ? newStatus : perm.wardenStatus,
            deanStatus: isDeanTarget ? newStatus : perm.deanStatus,
          } : perm
        )
      );

      const response = await fetch("/api/permissions", {
        method: "PATCH",
        headers: { 
          "Content-Type": "application/json",
          "x-user-type": userTypeHeader || "admin"
        },
        credentials: "include",
        body: JSON.stringify(updateData),
      });

      if (!response.ok) {
        throw new Error(`Update failed: ${response.status}`);
      }

      const data = await response.json();

      if (response.ok && data.permission) {
        setPermissions((prevPermissions) =>
          prevPermissions.map((perm) =>
            perm._id === id ? { ...perm, ...data.permission, studentId: (data.permission.studentId && typeof data.permission.studentId === 'object') ? data.permission.studentId : perm.studentId } : perm
          )
        );

        // Refresh students to update their in/out status in the directory

        fetchStudents(true);
      } else {
        fetchPermissions(filter);
      }
    } catch (error) {
      console.error("Error updating permission:", error);
      fetchPermissions(filter);
    }
  };



  return {
    deletingStudentId,
    setDeletingStudentId,
    isTogglingStatus,
    setIsTogglingStatus,
    updatingAttendanceMode,
    setUpdatingAttendanceMode,
    handleToggleProfileLock,
    handleManualToggle,
    handleBulkProfileLock,
    handleResetPassword,
    handleDeleteStudent,
    handleUpdateAttendanceMode,
    handleResetDeviceID,
    handleStatusChange,
  };
}
