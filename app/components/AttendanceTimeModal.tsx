import React from "react";

export interface AttendanceTimeModalProps {
  isOpen: boolean;
  onClose: () => void;
  attendanceTimeSettings: {
    startTime: string;
    endTime: string;
    [key: string]: any;
  };
  setAttendanceTimeSettings: React.Dispatch<React.SetStateAction<any>>;
  isUpdatingAttendanceTime: boolean;
  onSave: () => void;
}

export default function AttendanceTimeModal({
  isOpen,
  onClose,
  attendanceTimeSettings,
  setAttendanceTimeSettings,
  isUpdatingAttendanceTime,
  onSave,
}: AttendanceTimeModalProps) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[60] bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-200">
      <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full p-6 animate-in zoom-in-95 duration-200">
        <div className="flex items-center justify-between mb-6">
          <h3 className="ui-page-title font-black text-gray-900 tracking-tight">
            ⏰ SET ATTENDANCE TIME
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full hover:bg-gray-100 flex items-center justify-center transition-colors"
          >
            <svg
              className="w-5 h-5 text-gray-600"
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

        <div className="space-y-5">
          <div>
            <label className="block text-sm font-bold text-gray-700 mb-2">
              Start Time
            </label>
            <input
              type="time"
              value={attendanceTimeSettings.startTime}
              onChange={(e) =>
                setAttendanceTimeSettings({
                  ...attendanceTimeSettings,
                  startTime: e.target.value,
                })
              }
              className="w-full px-4 py-3 rounded-xl border-2 border-gray-300 focus:ring-4 focus:ring-green-500/20 focus:border-green-500 font-bold text-lg transition-all"
            />
          </div>

          <div>
            <label className="block text-sm font-bold text-gray-700 mb-2">
              End Time
            </label>
            <input
              type="time"
              value={attendanceTimeSettings.endTime}
              onChange={(e) =>
                setAttendanceTimeSettings({
                  ...attendanceTimeSettings,
                  endTime: e.target.value,
                })
              }
              className="w-full px-4 py-3 rounded-xl border-2 border-gray-300 focus:ring-4 focus:ring-green-500/20 focus:border-green-500 font-bold text-lg transition-all"
            />
          </div>

          <div className="bg-green-50 border-2 border-green-200 p-4 rounded-xl">
            <p className="text-sm text-green-800 font-medium mb-1">
              📌 Students will be able to mark attendance between:
            </p>
            <p className="font-black text-lg text-green-900">
              {attendanceTimeSettings.startTime} to{" "}
              {attendanceTimeSettings.endTime}
            </p>
          </div>

          <div className="flex gap-3 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 px-4 py-3 rounded-xl border-2 border-gray-300 text-gray-700 font-bold hover:bg-gray-50 transition-colors"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={onSave}
              disabled={isUpdatingAttendanceTime}
              className="flex-[2] px-4 py-3 rounded-xl bg-green-600 text-white font-black hover:bg-green-700 transition-colors disabled:opacity-50 shadow-lg shadow-green-200"
            >
              {isUpdatingAttendanceTime ? "SAVING..." : "SAVE TIME"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
