import React from "react";

export interface DatabaseExportModalProps {
  isOpen: boolean;
  onClose: () => void;
  isExportingDB: boolean;
  handleDBExport: (format: "json" | "xlsx" | "csv") => void;
}

export default function DatabaseExportModal({
  isOpen,
  onClose,
  isExportingDB,
  handleDBExport,
}: DatabaseExportModalProps) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-sm overflow-hidden animate-in fade-in zoom-in duration-200">
        <div className="p-4 border-b bg-gray-50 flex justify-between items-center">
          <h3 className="font-bold text-gray-800">Export Database</h3>
          <button
            type="button"
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600"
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
                strokeWidth={2}
                d="M6 18L18 6M6 6l12 12"
              />
            </svg>
          </button>
        </div>
        <div className="p-6 space-y-4">
          <p className="text-sm text-gray-600 mb-4">
            Select the format to download all database collections.
            <br />
            <span className="text-xs text-gray-400 italic">
              Includes Students, Attendance, Permissions, Settings, etc.
            </span>
          </p>

          <div className="grid gap-3">
            <button
              type="button"
              onClick={() => handleDBExport("json")}
              disabled={isExportingDB}
              className="w-full flex items-center justify-between p-3 rounded-xl border border-gray-200 hover:bg-blue-50 hover:border-blue-200 transition-all group disabled:opacity-50"
            >
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-blue-100 text-blue-600 flex items-center justify-center font-bold text-xs">
                  J
                </div>
                <div className="text-left">
                  <span className="block text-sm font-bold text-gray-800 group-hover:text-blue-700">
                    JSON Format
                  </span>
                  <span className="block text-[10px] text-gray-500">
                    Best for backup & migration (Raw Data)
                  </span>
                </div>
              </div>
              {isExportingDB && (
                <span className="animate-spin text-blue-600">⏳</span>
              )}
            </button>

            <button
              type="button"
              onClick={() => handleDBExport("xlsx")}
              disabled={isExportingDB}
              className="w-full flex items-center justify-between p-3 rounded-xl border border-gray-200 hover:bg-green-50 hover:border-green-200 transition-all group disabled:opacity-50"
            >
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-green-100 text-green-600 flex items-center justify-center font-bold text-xs">
                  X
                </div>
                <div className="text-left">
                  <span className="block text-sm font-bold text-gray-800 group-hover:text-green-700">
                    Excel (XLSX)
                  </span>
                  <span className="block text-[10px] text-gray-500">
                    Readable spreadsheet with multiple sheets
                  </span>
                </div>
              </div>
              {isExportingDB && (
                <span className="animate-spin text-green-600">⏳</span>
              )}
            </button>

            <button
              type="button"
              onClick={() => handleDBExport("csv")}
              disabled={isExportingDB}
              className="w-full flex items-center justify-between p-3 rounded-xl border border-gray-200 hover:bg-orange-50 hover:border-orange-200 transition-all group disabled:opacity-50"
            >
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-orange-100 text-orange-600 flex items-center justify-center font-bold text-xs">
                  C
                </div>
                <div className="text-left">
                  <span className="block text-sm font-bold text-gray-800 group-hover:text-orange-700">
                    CSV Format
                  </span>
                  <span className="block text-[10px] text-gray-500">
                    Students List Only (Flat File)
                  </span>
                </div>
              </div>
              {isExportingDB && (
                <span className="animate-spin text-orange-600">⏳</span>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
