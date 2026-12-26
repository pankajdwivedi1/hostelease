import React from "react";

export interface FaceVerificationReviewModalProps {
  isOpen: boolean;
  reviewingLog: any;
  students: any[];
  onClose: () => void;
  showConfirm: (msg: string) => Promise<boolean>;
  onApproved: () => void;
}

export default function FaceVerificationReviewModal({
  isOpen,
  reviewingLog,
  students,
  onClose,
  showConfirm,
  onApproved,
}: FaceVerificationReviewModalProps) {
  if (!isOpen || !reviewingLog) return null;

  const handleApprove = async () => {
    if (!await showConfirm("Are you sure you want to manually approve this attendance?")) return;
    try {
      const res = await fetch("/api/admin/attendance/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          attendanceId: reviewingLog._id,
          status: "manual-override",
        }),
      });
      if (res.ok) {
        alert("Attendance approved manually.");
        onApproved();
      }
    } catch (e) {
      alert("Verification failed");
    }
  };

  const sId =
    typeof reviewingLog.studentId === "string"
      ? reviewingLog.studentId
      : reviewingLog.studentId?._id ||
        reviewingLog.studentId?.id ||
        (reviewingLog as any).student_id;

  const student = students.find(
    (s) =>
      s.id === sId ||
      s._id === sId ||
      s.studentId === sId ||
      (s.firebaseUID &&
        s.firebaseUID ===
          (reviewingLog.firebaseUID || (reviewingLog as any).firebaseUid))
  );

  const pic =
    (reviewingLog as any).profilePicture ||
    (typeof reviewingLog.studentId === "object"
      ? reviewingLog.studentId?.profilePicture
      : null) ||
    student?.profilePicture;

  const studentName =
    reviewingLog.name ||
    (reviewingLog as any).studentName ||
    (typeof reviewingLog.studentId === "object"
      ? reviewingLog.studentId?.name
      : null) ||
    student?.name ||
    "Student";

  const hostelDisplay =
    reviewingLog.hostelName ||
    (typeof reviewingLog.studentId === "object"
      ? reviewingLog.studentId?.hostelName
      : null) ||
    student?.hostelName ||
    "N/A";

  return (
    <div className="fixed inset-0 z-[150] bg-slate-950/90 backdrop-blur-md flex items-center justify-center p-4 animate-in fade-in duration-300">
      <div className="bg-white rounded-[2rem] w-full max-w-2xl shadow-2xl overflow-hidden border border-white/20 flex flex-col max-h-[90vh]">
        <div className="p-6 border-b flex items-center justify-between">
          <div>
            <h3 className="ui-page-title font-black text-gray-900 tracking-tight">
              Review Flagged Face Match
            </h3>
            <p className="text-xs text-red-500 font-bold uppercase tracking-widest mt-1">
              Found only {reviewingLog.faceMatchPercentage}% match
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-10 h-10 rounded-full hover:bg-gray-100 flex items-center justify-center transition-colors"
          >
            <svg
              className="w-6 h-6 text-gray-400"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2.5}
                d="M6 18L18 6M6 6l12 12"
              />
            </svg>
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 custom-scrollbar">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {/* Profile Photo */}
            <div className="space-y-3">
              <div className="flex items-center justify-between px-1">
                <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest">
                  Profile Photo
                </span>
                <span className="px-2 py-0.5 bg-blue-50 text-blue-600 rounded text-[9px] font-black uppercase">
                  Registered
                </span>
              </div>
              <div className="aspect-square rounded-2xl overflow-hidden bg-gray-100 border-2 border-dashed border-gray-200 shadow-inner">
                {pic ? (
                  <img
                    src={pic}
                    alt="Profile"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-gray-300">
                    No Photo
                  </div>
                )}
              </div>
              <p className="text-center font-bold text-sm text-gray-900">
                {studentName}
              </p>
            </div>

            {/* Flagged Photo */}
            <div className="space-y-3">
              <div className="flex items-center justify-between px-1">
                <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest">
                  Attendance Photo
                </span>
                <span className="px-2 py-0.5 bg-red-50 text-red-600 rounded text-[9px] font-black uppercase">
                  Suspicious
                </span>
              </div>
              <div className="aspect-square rounded-2xl overflow-hidden bg-gray-100 border-2 border-red-200 shadow-xl shadow-red-100/50">
                {reviewingLog.flaggedPhotoUrl ? (
                  <img
                    src={reviewingLog.flaggedPhotoUrl}
                    alt="Flagged"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-gray-300">
                    No Photo Saved
                  </div>
                )}
              </div>
              <p className="text-center font-bold text-sm text-red-600">
                {reviewingLog.istTime} @ {hostelDisplay}
              </p>
            </div>
          </div>

          <div className="mt-8 bg-gray-50 rounded-2xl p-4 border border-gray-100">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 bg-amber-100 text-amber-600 rounded-full flex items-center justify-center flex-shrink-0">
                <svg
                  className="w-5 h-5"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                  />
                </svg>
              </div>
              <div>
                <h4 className="text-sm font-black text-gray-900">
                  Review Decision Required
                </h4>
                <p className="text-xs text-gray-500 mt-1 leading-relaxed">
                  This entry was flagged because the face matching score (
                  {reviewingLog.faceMatchPercentage}%) fell below the 70%
                  confidence threshold. Please verify if the person in the
                  attendance photo is indeed <strong>{studentName}</strong>.
                </p>
              </div>
            </div>
          </div>
        </div>

        <div className="p-6 border-t bg-gray-50 flex gap-4">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 py-4 rounded-2xl border border-gray-200 bg-white text-gray-600 font-bold hover:bg-gray-100 transition-all shadow-sm"
          >
            Close Review
          </button>
          <button
            type="button"
            onClick={handleApprove}
            className="flex-[2] py-4 rounded-2xl bg-green-600 text-white font-black hover:bg-green-700 transition-all shadow-lg shadow-green-100 flex items-center justify-center gap-2"
          >
            <svg
              className="w-5 h-5"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2.5}
                d="M5 13l4 4L19 7"
              />
            </svg>
            Approve Attendance
          </button>
        </div>
      </div>
    </div>
  );
}
