import React from "react";

export interface ExportOptionsModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectOption: (option: "present" | "absent" | "all") => void;
}

export function ExportOptionsModal({
  isOpen,
  onClose,
  onSelectOption,
}: ExportOptionsModalProps) {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 bg-black/50 backdrop-blur-sm z-[60] flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-2xl w-full max-w-sm p-6 shadow-2xl relative"
        onClick={(e) => e.stopPropagation()}
      >
        <h3 className="ui-page-title font-bold text-foreground mb-4">Export Options</h3>

        <div className="space-y-3">
          <button
            type="button"
            onClick={() => onSelectOption("present")}
            className="w-full px-4 py-3 bg-blue-50 text-blue-700 rounded-xl font-bold flex items-center justify-between hover:bg-blue-100 transition-colors"
          >
            <span>Export Presentees List</span>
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
                d="M9 5l7 7-7 7"
              />
            </svg>
          </button>

          <button
            type="button"
            onClick={() => onSelectOption("absent")}
            className="w-full px-4 py-3 bg-red-50 text-red-700 rounded-xl font-bold flex items-center justify-between hover:bg-red-100 transition-colors"
          >
            <span>Export Absentees List</span>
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
                d="M9 5l7 7-7 7"
              />
            </svg>
          </button>

          <button
            type="button"
            onClick={() => onSelectOption("all")}
            className="w-full px-4 py-3 bg-green-50 text-green-700 rounded-xl font-bold flex items-center justify-between hover:bg-green-100 transition-colors"
          >
            <span>Export All Students List</span>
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
                d="M9 5l7 7-7 7"
              />
            </svg>
          </button>

          <button
            type="button"
            onClick={onClose}
            className="w-full px-4 py-2 text-center text-sm font-medium text-secondary hover:text-foreground transition-colors mt-2"
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
}

export interface ExportPreviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  exportPreviewData: any[];
  exportType: string;
  isWarden: boolean;
  wardenHostelName?: string | null;
  attendanceHostelFilter: string;
  hostelFilter: string;
  formatHostelDisplay: (name?: string | null) => string;
  formatDateDDMMYYYY: (d: any) => string;
  selectedDate: any;
  selectedEndDate: any;
  EXPORT_COLUMNS: any[];
  selectedExportColumns: string[];
  setSelectedExportColumns: React.Dispatch<React.SetStateAction<string[]>>;
  draggedColumnIndex: number | null;
  handlePillDragStart: (e: React.DragEvent, index: number) => void;
  handlePillDragOver: (e: React.DragEvent) => void;
  handlePillDrop: (e: React.DragEvent, dropIndex: number) => void;
  confirmDownload: () => void;
}

export function ExportPreviewModal({
  isOpen,
  onClose,
  exportPreviewData,
  exportType,
  isWarden,
  wardenHostelName,
  attendanceHostelFilter,
  hostelFilter,
  formatHostelDisplay,
  formatDateDDMMYYYY,
  selectedDate,
  selectedEndDate,
  EXPORT_COLUMNS,
  selectedExportColumns,
  setSelectedExportColumns,
  draggedColumnIndex,
  handlePillDragStart,
  handlePillDragOver,
  handlePillDrop,
  confirmDownload,
}: ExportPreviewModalProps) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/80 backdrop-blur-md z-[9999] flex items-center justify-center p-3 sm:p-5 animate-in fade-in duration-200">
      <div className="bg-[#0b0f19] border border-slate-800 rounded-2xl sm:rounded-3xl w-full max-w-5xl max-h-[92vh] flex flex-col shadow-2xl overflow-hidden text-white">
        {/* Header Bar */}
        <div className="p-3 sm:p-5 border-b border-slate-800 flex items-center justify-between bg-[#0e1424] shrink-0 gap-2">
          <div className="min-w-0 flex-1">
            <h3 className="ui-page-title font-black tracking-tight text-white flex items-center gap-1.5 truncate">
              <span>🕹️</span> Export Data Preview
            </h3>
            <p className="text-[10px] sm:text-xs text-slate-400 font-medium truncate mt-0.5">
              Reviewing {exportPreviewData.length} records
            </p>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={onClose}
              className="hidden sm:block px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-xs transition-all active:scale-95"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={confirmDownload}
              className="px-3 sm:px-5 py-1.5 sm:py-2 rounded-xl bg-gradient-to-r from-blue-600 via-indigo-600 to-blue-500 hover:from-blue-500 hover:to-indigo-500 text-white font-black text-[10px] sm:text-xs uppercase tracking-wider shadow-lg shadow-blue-600/30 transition-all flex items-center gap-1 active:scale-95"
            >
              <span>🔥 CONFIRM & DOWNLOAD</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="w-7 h-7 sm:w-8 sm:h-8 rounded-xl bg-slate-800/80 hover:bg-slate-700 text-slate-400 hover:text-white flex items-center justify-center text-xs sm:text-sm transition-all"
              title="Close"
            >
              ✕
            </button>
          </div>
        </div>

        {/* Informative Hostel & Summary Metadata Bar */}
        <div className="bg-[#0e172a] px-3 sm:px-4 py-2 sm:py-2.5 border-b border-slate-800 flex items-center justify-between gap-1.5 sm:gap-2 flex-wrap text-xs shrink-0">
          <div className="flex items-center gap-1.5 sm:gap-3 flex-wrap">
            <div className="flex items-center gap-1 bg-blue-950/80 border border-blue-800/60 px-2 sm:px-2.5 py-0.5 sm:py-1 rounded-lg text-blue-300 font-bold text-[9px] sm:text-[11px]">
              <span className="hidden sm:inline">🏢 HOSTEL:</span>
              <span className="sm:hidden">🏢</span>
              <span className="text-white font-black">
                {isWarden && wardenHostelName
                  ? formatHostelDisplay(wardenHostelName).toUpperCase()
                  : (exportType === "attendance" || exportType === "attendance_matrix"
                      ? attendanceHostelFilter
                      : hostelFilter) &&
                    (exportType === "attendance" || exportType === "attendance_matrix"
                      ? attendanceHostelFilter
                      : hostelFilter) !== "all"
                  ? formatHostelDisplay(
                      exportType === "attendance" || exportType === "attendance_matrix"
                        ? attendanceHostelFilter
                        : hostelFilter
                    ).toUpperCase()
                  : "ALL HOSTELS"}
              </span>
            </div>
            <div className="flex items-center gap-1 bg-emerald-950/80 border border-emerald-800/60 px-2 sm:px-2.5 py-0.5 sm:py-1 rounded-lg text-emerald-300 font-bold text-[9px] sm:text-[11px]">
              <span className="hidden sm:inline">👥 RECORDS:</span>
              <span className="sm:hidden">👥</span>
              <span className="text-white font-black">
                {exportPreviewData.length} STUDENTS
              </span>
            </div>
            <div className="flex items-center gap-1 bg-purple-950/80 border border-purple-800/60 px-2 sm:px-2.5 py-0.5 sm:py-1 rounded-lg text-purple-300 font-bold text-[9px] sm:text-[11px]">
              <span className="hidden sm:inline">
                📅 {exportType === "attendance_matrix" ? "PERIOD:" : "DATE:"}
              </span>
              <span className="sm:hidden">📅</span>
              <span className="text-white font-black">
                {exportType === "attendance_matrix"
                  ? `${formatDateDDMMYYYY(selectedDate)} to ${formatDateDDMMYYYY(selectedEndDate)}`
                  : formatDateDDMMYYYY(new Date())}
              </span>
            </div>
          </div>
          <div className="text-[10px] text-slate-400 font-semibold uppercase tracking-wider hidden md:block">
            {exportType === "attendance_matrix"
              ? "MULTI-DAY ATTENDANCE REGISTER MATRIX"
              : exportType === "attendance"
              ? "DAILY ATTENDANCE MONITORING EXPORT"
              : "HOSTELEAZE DIRECTORY EXPORT"}
          </div>
        </div>

        {/* Column Selector Section */}
        {exportType === "attendance_matrix" ? (
          <div className="p-2 sm:p-3.5 bg-[#0e1424] border-b border-slate-800 shrink-0 flex items-center justify-between gap-1.5 flex-wrap text-[9px] sm:text-xs text-blue-300">
            <span className="font-bold flex items-center gap-1">
              <span>📅</span>{" "}
              <span className="hidden sm:inline">
                Dynamic Date Matrix Auto-Generated for Period:{" "}
              </span>
              <span className="sm:hidden">Matrix: </span>
              <strong className="text-white font-black">
                {formatDateDDMMYYYY(selectedDate)}
              </strong>{" "}
              to{" "}
              <strong className="text-white font-black">
                {formatDateDDMMYYYY(selectedEndDate)}
              </strong>
            </span>
            <div className="flex items-center gap-1.5 text-[8px] sm:text-[10px] font-bold">
              <span className="px-1.5 sm:px-2 py-0.5 rounded bg-emerald-950 text-emerald-400 border border-emerald-800">
                P = Present
              </span>
              <span className="px-1.5 sm:px-2 py-0.5 rounded bg-red-950 text-red-400 border border-red-800">
                A = Absent
              </span>
            </div>
          </div>
        ) : (
          <div className="p-4 bg-[#0e1424]/60 border-b border-slate-800 shrink-0 space-y-2.5">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <label className="text-[10px] font-black uppercase text-slate-400 tracking-wider flex items-center gap-1.5">
                <span>1. SELECT & REORDER COLUMNS (DRAG PILLS TO REORDER)</span>
              </label>
              <span className="text-[9px] text-slate-500 font-semibold italic">
                Tip: Click to toggle • Drag & drop pills to reorder table columns in real time
              </span>
            </div>

            <div className="flex flex-wrap gap-1.5 sm:gap-2 max-h-[120px] overflow-y-auto custom-scrollbar p-1">
              {EXPORT_COLUMNS.map((col, idx) => {
                const isChecked = selectedExportColumns.includes(col.id);
                const isDragging = draggedColumnIndex === idx;

                return (
                  <button
                    key={col.id}
                    type="button"
                    draggable={true}
                    onDragStart={(e) => handlePillDragStart(e, idx)}
                    onDragOver={handlePillDragOver}
                    onDrop={(e) => handlePillDrop(e, idx)}
                    onClick={() => {
                      if (isChecked) {
                        if (selectedExportColumns.length > 1) {
                          setSelectedExportColumns(
                            selectedExportColumns.filter((id) => id !== col.id)
                          );
                        }
                      } else {
                        setSelectedExportColumns([
                          ...selectedExportColumns,
                          col.id,
                        ]);
                      }
                    }}
                    className={`px-3 py-1.5 rounded-xl border text-[10px] font-bold uppercase tracking-wider flex items-center gap-1.5 transition-all cursor-grab active:cursor-grabbing active:scale-95 ${
                      isDragging
                        ? "opacity-40 border-dashed border-blue-400 bg-blue-900/40"
                        : isChecked
                        ? "bg-blue-600 border-blue-500 text-white shadow-md shadow-blue-600/30 ring-1 ring-blue-400/50"
                        : "bg-slate-800/80 border-slate-700/80 text-slate-400 hover:bg-slate-800 hover:text-slate-200"
                    }`}
                    title="Drag to reorder column position"
                  >
                    <span className="text-slate-400 hover:text-white text-[11px] font-black cursor-grab">
                      ⋮⋮
                    </span>
                    <span
                      className={`w-3.5 h-3.5 rounded flex items-center justify-center text-[9px] font-black ${
                        isChecked
                          ? "bg-white text-blue-700"
                          : "bg-slate-700 text-slate-400"
                      }`}
                    >
                      {isChecked ? "✓" : ""}
                    </span>
                    <span>{col.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Dynamic Live Preview Table */}
        <div className="flex-1 overflow-auto p-4 bg-[#070a12] custom-scrollbar">
          <div className="border border-slate-800/90 rounded-2xl overflow-x-auto custom-scrollbar shadow-2xl bg-[#0b0f19]">
            <table className="min-w-max w-full text-center text-xs border-collapse">
              <thead className="bg-[#111728] sticky top-0 z-10 border-b border-slate-800">
                <tr>
                  {exportType === "students" || exportType === "attendance" ? (
                    EXPORT_COLUMNS.filter((col) =>
                      selectedExportColumns.includes(col.id)
                    ).map((col) => (
                      <th
                        key={col.id}
                        className="px-4 py-3 text-[10px] font-black uppercase text-slate-400 tracking-wider whitespace-nowrap border-r border-slate-800/50 last:border-r-0 text-center"
                      >
                        {col.label}
                      </th>
                    ))
                  ) : (
                    exportPreviewData.length > 0 &&
                    Object.keys(exportPreviewData[0]).map((header) => (
                      <th
                        key={header}
                        className={`px-4 py-3 text-[10px] font-black uppercase tracking-wider whitespace-nowrap border-r border-slate-800/50 last:border-r-0 text-center ${
                          header.includes("/")
                            ? "bg-blue-950/40 text-blue-300"
                            : "text-slate-400"
                        }`}
                      >
                        {header}
                      </th>
                    ))
                  )}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60 font-medium">
                {exportPreviewData.map((row, idx) => (
                  <tr
                    key={idx}
                    className="hover:bg-slate-800/30 transition-colors"
                  >
                    {exportType === "students" || exportType === "attendance" ? (
                      EXPORT_COLUMNS.filter((col) =>
                        selectedExportColumns.includes(col.id)
                      ).map((col) => {
                        const val = row[col.label] ?? "N/A";
                        return (
                          <td
                            key={col.id}
                            className="px-4 py-2.5 whitespace-nowrap border-r border-slate-800/30 last:border-r-0 text-center"
                          >
                            {col.id === "sno" ? (
                              <span className="font-mono text-emerald-400 font-bold">
                                {val}
                              </span>
                            ) : col.id === "studentName" ? (
                              <span className="font-bold text-white uppercase">
                                {val}
                              </span>
                            ) : col.id === "mobile" ? (
                              <span className="font-mono text-blue-400 font-bold">
                                {val}
                              </span>
                            ) : col.id === "regId" ? (
                              <span className="font-mono text-slate-300 font-bold">
                                {val}
                              </span>
                            ) : col.id === "erpId" ? (
                              <span className="font-mono text-indigo-400 font-black">
                                {val}
                              </span>
                            ) : col.id === "hostel" ? (
                              <span className="text-slate-300 font-semibold">
                                {val}
                              </span>
                            ) : col.id === "status" ? (
                              <span
                                className={`px-2 py-0.5 rounded text-[10px] font-black uppercase ${
                                  val === "Present"
                                    ? "bg-emerald-950/80 text-emerald-400 border border-emerald-800/60"
                                    : "bg-red-950/80 text-red-400 border border-red-800/60"
                                }`}
                              >
                                {val}
                              </span>
                            ) : col.id === "time" ? (
                              <span className="font-mono text-cyan-400 font-bold">
                                {val}
                              </span>
                            ) : (
                              <span className="text-slate-400">{val}</span>
                            )}
                          </td>
                        );
                      })
                    ) : exportType === "attendance_matrix" ? (
                      Object.entries(row).map(([k, val]: [string, any], j) => (
                        <td
                          key={j}
                          className="px-3 py-2 text-center whitespace-nowrap border-r border-slate-800/30 last:border-r-0 text-center"
                        >
                          {val === "P" ? (
                            <span className="px-2 py-0.5 rounded text-[10px] font-black bg-emerald-950/90 text-emerald-400 border border-emerald-800/70 shadow-sm">
                              P
                            </span>
                          ) : val === "A" ? (
                            <span className="px-2 py-0.5 rounded text-[10px] font-black bg-red-950/90 text-red-400 border border-red-800/70 shadow-sm">
                              A
                            </span>
                          ) : val === "L" ? (
                            <span className="px-2 py-0.5 rounded text-[10px] font-black bg-amber-950/90 text-amber-400 border border-amber-800/70 shadow-sm">
                              L
                            </span>
                          ) : k === "TOTAL PRESENT" ? (
                            <span className="font-bold text-emerald-400">
                              {val}
                            </span>
                          ) : k === "TOTAL ABSENT" ? (
                            <span className="font-bold text-red-400">
                              {val}
                            </span>
                          ) : k === "ATTENDANCE %" ? (
                            <span className="font-bold text-cyan-400">
                              {val}
                            </span>
                          ) : (
                            <span className="text-slate-300 text-xs font-semibold">
                              {val}
                            </span>
                          )}
                        </td>
                      ))
                    ) : (
                      Object.values(row).map((val: any, j) => (
                        <td
                          key={j}
                          className="px-4 py-2.5 text-slate-300 whitespace-nowrap border-r border-slate-800/30 last:border-r-0 text-center"
                        >
                          {val}
                        </td>
                      ))
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
