import React from "react";

export interface FormTemplateModalProps {
  isOpen: boolean;
  onClose: () => void;
  formTemplates: any[];
  excelTemplate: any;
  selectedTemplateId: string;
  setSelectedTemplateId: (id: string) => void;
  handleExcelUpload: (e: React.ChangeEvent<HTMLInputElement>) => void;
  downloadExcelSample: () => void;
  formBuilderFields: any[];
  showConfirm: (msg: string) => Promise<boolean>;
  handleUpdateFormBuilder: (fields: any[]) => void;
}

export function FormTemplateModal({
  isOpen,
  onClose,
  formTemplates,
  excelTemplate,
  selectedTemplateId,
  setSelectedTemplateId,
  handleExcelUpload,
  downloadExcelSample,
  formBuilderFields,
  showConfirm,
  handleUpdateFormBuilder,
}: FormTemplateModalProps) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[210] flex items-center justify-center p-3 sm:p-6 bg-black/70 backdrop-blur-md animate-in fade-in">
      <div className="bg-white rounded-3xl w-full max-w-5xl max-h-[92vh] overflow-hidden shadow-2xl flex flex-col">
        {/* Header */}
        <div className="p-4 sm:p-6 border-b border-gray-100 flex items-center justify-between bg-gradient-to-r from-violet-600 to-purple-700">
          <div>
            <h2 className="text-base sm:text-xl font-black text-white">
              📋 Choose a Registration Template
            </h2>
            <p className="text-violet-200 text-xs mt-0.5">
              Select the template that fits your institution. Preview it live, then apply.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-white/20 hover:bg-white/30 text-white flex items-center justify-center text-sm font-black transition-all"
          >
            ✕
          </button>
        </div>

        {/* Body — two-column layout */}
        <div className="flex flex-col lg:flex-row flex-1 min-h-0 overflow-hidden">
          {/* LEFT: Template Cards */}
          <div className="lg:w-[42%] p-4 sm:p-6 border-b lg:border-b-0 lg:border-r border-gray-100 overflow-y-auto flex flex-col gap-3">
            <p className="text-xs font-black text-gray-400 uppercase tracking-widest mb-1">
              Select a template
            </p>
            {(() => {
              const templatesToRender = [...formTemplates];
              if (excelTemplate) {
                templatesToRender.push(excelTemplate);
              }
              return templatesToRender.map((tpl) => {
                const isActive = selectedTemplateId === tpl.id;
                return (
                  <button
                    key={tpl.id}
                    type="button"
                    onClick={() => setSelectedTemplateId(tpl.id)}
                    className={`w-full text-left p-4 rounded-2xl border-2 transition-all group ${
                      isActive
                        ? "border-purple-500 bg-purple-50 shadow-md shadow-purple-100"
                        : "border-gray-100 hover:border-purple-200 hover:bg-gray-50"
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <div
                        className={`w-11 h-11 rounded-xl flex items-center justify-center text-xl shrink-0 transition-all ${
                          isActive
                            ? "bg-gradient-to-br from-violet-500 to-purple-600 shadow-lg shadow-purple-200"
                            : "bg-gray-100"
                        }`}
                      >
                        {tpl.icon}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p
                          className={`text-sm font-black leading-tight mb-1 ${
                            isActive ? "text-purple-700" : "text-gray-800"
                          }`}
                        >
                          {tpl.name}
                        </p>
                        <p className="text-xs text-gray-400 leading-snug">
                          {tpl.description}
                        </p>
                        <div className="flex flex-wrap gap-1 mt-2">
                          {Array.from(
                            new Set(tpl.fields.map((f: any) => f.section))
                          ).map((sec: any) => (
                            <span
                              key={String(sec)}
                              className={`px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wide ${
                                isActive
                                  ? "bg-purple-100 text-purple-600"
                                  : "bg-gray-100 text-gray-500"
                              }`}
                            >
                              {String(sec)}
                            </span>
                          ))}
                        </div>
                        <p
                          className={`text-[10px] mt-2 font-bold ${
                            isActive ? "text-purple-500" : "text-gray-400"
                          }`}
                        >
                          {tpl.fields.length} fields total
                        </p>
                      </div>
                      {isActive && (
                        <div className="w-5 h-5 rounded-full bg-purple-600 flex items-center justify-center shrink-0 mt-0.5">
                          <svg
                            className="w-3 h-3 text-white"
                            fill="none"
                            stroke="currentColor"
                            viewBox="0 0 24 24"
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeWidth={3}
                              d="M5 13l4 4L19 7"
                            />
                          </svg>
                        </div>
                      )}
                    </div>
                  </button>
                );
              });
            })()}

            {/* Import from Excel Button Card */}
            <div className="relative border-2 border-dashed border-purple-300 hover:border-purple-500 rounded-2xl p-4 bg-purple-50/30 hover:bg-purple-50/60 transition-all flex flex-col items-center justify-center text-center gap-2">
              <div className="w-10 h-10 rounded-xl bg-purple-100 flex items-center justify-center text-purple-600 font-black text-lg">
                📥
              </div>
              <div>
                <p className="text-xs font-black text-purple-950 uppercase tracking-wide">
                  Import from Excel
                </p>
                <p className="text-[10px] text-purple-500 font-bold mt-0.5 uppercase tracking-tight">
                  Upload .xlsx sheet with fields schema
                </p>
              </div>
              <div className="flex gap-2 mt-1">
                <label className="px-3 py-1.5 bg-purple-600 text-white rounded-lg text-[9px] font-black uppercase tracking-wider hover:bg-purple-700 cursor-pointer transition-all">
                  Choose File
                  <input
                    type="file"
                    accept=".xlsx,.xls"
                    className="hidden"
                    onChange={handleExcelUpload}
                  />
                </label>
                <button
                  type="button"
                  onClick={downloadExcelSample}
                  className="px-3 py-1.5 bg-white text-purple-600 border border-purple-200 rounded-lg text-[9px] font-black uppercase tracking-wider hover:bg-purple-50 transition-all"
                >
                  Download Sample
                </button>
              </div>
            </div>
          </div>

          {/* RIGHT: Live Mobile Preview */}
          <div className="lg:w-[58%] p-4 sm:p-6 overflow-y-auto bg-gradient-to-br from-gray-50 to-slate-100 flex flex-col items-center">
            <p className="text-xs font-black text-gray-400 uppercase tracking-widest mb-4 self-start">
              Live Preview — Student View
            </p>
            <div className="relative w-[260px] sm:w-[280px] shrink-0">
              <div className="relative bg-gray-900 rounded-[36px] p-[10px] shadow-2xl border-4 border-gray-800">
                <div className="absolute top-0 left-1/2 -translate-x-1/2 w-24 h-5 bg-gray-900 rounded-b-2xl z-10 flex items-center justify-center gap-1">
                  <div className="w-2 h-2 rounded-full bg-gray-700"></div>
                  <div className="w-8 h-1.5 rounded-full bg-gray-700"></div>
                </div>
                <div
                  className="bg-white rounded-[28px] overflow-hidden"
                  style={{ height: "520px" }}
                >
                  <div className="bg-gradient-to-r from-violet-600 to-purple-700 px-4 py-2 flex justify-between items-center">
                    <span className="text-white text-[8px] font-black">9:41</span>
                    <div className="flex gap-1">
                      <div className="w-3 h-1.5 bg-white/60 rounded-sm"></div>
                      <div className="w-2 h-1.5 bg-white/60 rounded-sm"></div>
                      <div className="w-2 h-1.5 bg-white rounded-sm"></div>
                    </div>
                  </div>
                  <div className="bg-gradient-to-r from-violet-600 to-purple-700 px-4 pb-3">
                    <p className="text-white text-[10px] font-black">
                      Student Registration
                    </p>
                    <p className="text-violet-200 text-[7px]">
                      {selectedTemplateId === "custom-excel-template"
                        ? excelTemplate?.name
                        : formTemplates.find((t) => t.id === selectedTemplateId)
                            ?.name}
                    </p>
                  </div>
                  <div
                    className="overflow-y-auto px-3 py-2 flex flex-col gap-2"
                    style={{ height: "420px" }}
                  >
                    {(() => {
                      const tpl =
                        selectedTemplateId === "custom-excel-template"
                          ? excelTemplate
                          : formTemplates.find(
                              (t) => t.id === selectedTemplateId
                            );
                      if (!tpl) return null;
                      const sections = Array.from(
                        new Set(tpl.fields.map((f: any) => f.section))
                      );
                      return sections.map((sec: any) => (
                        <div key={String(sec)}>
                          <div className="flex items-center gap-1 mb-1.5 mt-1">
                            <div className="flex-1 h-px bg-purple-100"></div>
                            <span className="text-[7px] font-black text-purple-400 uppercase tracking-wider px-1">
                              {String(sec)}
                            </span>
                            <div className="flex-1 h-px bg-purple-100"></div>
                          </div>
                          {tpl.fields
                            .filter((f: any) => f.section === sec)
                            .map((field: any) => (
                              <div key={field.id} className="mb-1.5">
                                <p className="text-[7px] font-black text-gray-500 uppercase tracking-wide mb-0.5">
                                  {field.label}
                                  {field.required && (
                                    <span className="text-red-400 ml-0.5">*</span>
                                  )}
                                </p>
                                {field.type === "image" ? (
                                  <div className="h-8 rounded-lg border border-dashed border-purple-200 bg-purple-50 flex items-center justify-center gap-1">
                                    <span className="text-[8px]">📷</span>
                                    <span className="text-[7px] text-purple-400 font-bold">
                                      Tap to upload photo
                                    </span>
                                  </div>
                                ) : field.type === "textarea" ? (
                                  <div className="h-8 rounded-lg border border-gray-200 bg-gray-50 px-2 flex items-start pt-1">
                                    <span className="text-[7px] text-gray-300">
                                      Type here...
                                    </span>
                                  </div>
                                ) : field.type === "select" ? (
                                  <div className="h-6 rounded-lg border border-gray-200 bg-gray-50 px-2 flex items-center justify-between">
                                    <span className="text-[7px] text-gray-300">
                                      {field.options?.[0] || "Select option"}
                                    </span>
                                    <svg
                                      className="w-2 h-2 text-gray-300"
                                      fill="none"
                                      stroke="currentColor"
                                      viewBox="0 0 24 24"
                                    >
                                      <path
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                        strokeWidth={2}
                                        d="M19 9l-7 7-7-7"
                                      />
                                    </svg>
                                  </div>
                                ) : field.type === "date" ? (
                                  <div className="h-6 rounded-lg border border-gray-200 bg-gray-50 px-2 flex items-center justify-between">
                                    <span className="text-[7px] text-gray-300">
                                      DD / MM / YYYY
                                    </span>
                                    <span className="text-[8px] text-gray-300">
                                      📅
                                    </span>
                                  </div>
                                ) : (
                                  <div className="h-6 rounded-lg border border-gray-200 bg-gray-50 px-2 flex items-center">
                                    <span className="text-[7px] text-gray-300">
                                      Enter {field.label.toLowerCase()}...
                                    </span>
                                  </div>
                                )}
                              </div>
                            ))}
                        </div>
                      ));
                    })()}
                    <div className="mt-2 h-8 rounded-xl bg-gradient-to-r from-violet-500 to-purple-600 flex items-center justify-center">
                      <span className="text-white text-[8px] font-black uppercase tracking-widest">
                        Submit Registration
                      </span>
                    </div>
                    <div className="h-4"></div>
                  </div>
                </div>
              </div>
              <div className="flex justify-center mt-2">
                <div className="w-20 h-1 bg-gray-300 rounded-full"></div>
              </div>
            </div>
            <p className="text-[10px] text-gray-400 mt-3 text-center max-w-xs">
              This is how your students will see the registration form. All fields can be edited after applying.
            </p>
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 sm:p-5 border-t border-gray-100 flex flex-col sm:flex-row items-center justify-between gap-3 bg-gray-50/50">
          <div>
            <p className="text-xs font-bold text-gray-600">
              {formBuilderFields.length > 0
                ? "⚠️ This will replace your current form configuration."
                : "✅ Your form is currently empty — safe to apply."}
            </p>
            <p className="text-[10px] text-gray-400">
              You can modify all fields in the Form Builder after applying.
            </p>
          </div>
          <div className="flex gap-3 shrink-0">
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2.5 rounded-xl border-2 border-gray-200 text-gray-500 text-xs font-black hover:bg-gray-100 transition-all"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={async () => {
                const tpl =
                  selectedTemplateId === "custom-excel-template"
                    ? excelTemplate
                    : formTemplates.find((t) => t.id === selectedTemplateId);
                if (!tpl) return;
                if (
                  formBuilderFields.length > 0 &&
                  !(await showConfirm(
                    `This will replace your current ${formBuilderFields.length} fields with the "${tpl.name}" template (${tpl.fields.length} fields). Continue?`
                  ))
                )
                  return;
                handleUpdateFormBuilder(tpl.fields);
                onClose();
              }}
              className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-violet-500 to-purple-600 text-white text-xs font-black hover:from-violet-600 hover:to-purple-700 transition-all shadow-lg shadow-purple-200 flex items-center gap-2"
            >
              <span>✅</span> Apply Template
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export interface FormVersionHistoryModalProps {
  isOpen: boolean;
  onClose: () => void;
  formBuilderVersions: any[];
  formatDateTimeDDMMYYYY: (d: any) => string;
  showConfirm: (msg: string) => Promise<boolean>;
  handleUpdateFormBuilder: (config: any[]) => void;
  showToast: (msg: string, type?: "success" | "error" | "info") => void;
}

export function FormVersionHistoryModal({
  isOpen,
  onClose,
  formBuilderVersions,
  formatDateTimeDDMMYYYY,
  showConfirm,
  handleUpdateFormBuilder,
  showToast,
}: FormVersionHistoryModalProps) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[210] flex items-center justify-center p-3 sm:p-6 bg-black/70 backdrop-blur-md animate-in fade-in">
      <div className="bg-white rounded-3xl w-full max-w-4xl max-h-[85vh] overflow-hidden shadow-2xl flex flex-col">
        {/* Header */}
        <div className="p-4 sm:p-6 border-b border-gray-100 flex items-center justify-between bg-gradient-to-r from-purple-600 to-indigo-700">
          <div>
            <h2 className="text-base sm:text-lg font-black text-white flex items-center gap-2">
              <span>⌛</span> Form Version History Snapshots
            </h2>
            <p className="text-purple-200 text-[10px] sm:text-xs mt-0.5">
              Every time you save the form config, a snapshot is saved automatically. Roll back to any previous version.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-white/20 hover:bg-white/30 text-white flex items-center justify-center text-sm font-black transition-all"
          >
            ✕
          </button>
        </div>

        {/* Body */}
        <div className="flex flex-col md:flex-row flex-1 min-h-0 overflow-hidden">
          {/* Left Panel: Versions list */}
          <div className="md:w-[45%] border-r border-gray-100 overflow-y-auto p-4 flex flex-col gap-2.5">
            <p className="text-[9px] font-black text-gray-400 uppercase tracking-widest px-1">
              Available Snapshots
            </p>
            {formBuilderVersions.length === 0 ? (
              <div className="py-12 text-center text-gray-400 text-xs">
                No snapshots saved yet. Save the form configuration first.
              </div>
            ) : (
              formBuilderVersions.map((ver: any, i: number) => {
                const date = formatDateTimeDDMMYYYY(ver.timestamp);
                return (
                  <div
                    key={ver.id || i}
                    className="p-3.5 rounded-2xl border-2 border-gray-50 bg-gray-50/50 hover:bg-purple-50/20 hover:border-purple-200 transition-all flex flex-col gap-2 relative group"
                  >
                    <div className="flex justify-between items-start gap-2">
                      <div>
                        <p className="text-[10px] font-black text-purple-700 uppercase tracking-wider">
                          Snapshot #{formBuilderVersions.length - i}{" "}
                          {i === 0 && "(Current)"}
                        </p>
                        <p className="text-xs font-black text-gray-800 mt-1">
                          {date}
                        </p>
                      </div>
                      <span className="shrink-0 px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 text-[8px] font-black uppercase tracking-wider">
                        {ver.fieldsCount} Fields
                      </span>
                    </div>
                    <div className="flex gap-2 justify-end pt-1">
                      <button
                        type="button"
                        onClick={async () => {
                          if (
                            await showConfirm(
                              `Are you sure you want to rollback to Snapshot #${
                                formBuilderVersions.length - i
                              }?\n\nThis will load its ${
                                ver.fieldsCount
                              } fields into your form builder config.`
                            )
                          ) {
                            handleUpdateFormBuilder(ver.config);
                            onClose();
                            showToast(
                              `Rolled back to Snapshot #${
                                formBuilderVersions.length - i
                              } successfully!`,
                              "success"
                            );
                          }
                        }}
                        className="px-3.5 py-1.5 bg-purple-600 hover:bg-purple-700 text-white rounded-lg text-[9px] font-black uppercase tracking-wider transition-all shadow-sm active:scale-95"
                      >
                        Rollback
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Right Panel: Fields Preview */}
          <div className="flex-1 bg-gray-50/30 overflow-y-auto p-4 flex flex-col gap-3">
            <p className="text-[9px] font-black text-gray-400 uppercase tracking-widest">
              Fields Preview (Snapshot #1)
            </p>
            {formBuilderVersions.length > 0 ? (
              <div className="grid grid-cols-1 gap-2">
                {formBuilderVersions[0]?.config?.map((f: any) => (
                  <div
                    key={f.id}
                    className="p-3 bg-white rounded-xl border border-gray-150 flex items-center justify-between text-xs font-bold text-gray-800 shadow-sm"
                  >
                    <div>
                      <p className="font-extrabold text-gray-900">{f.label}</p>
                      <p className="text-[8px] text-gray-400 uppercase tracking-wider mt-0.5">
                        Section: {f.section} • Type: {f.type}
                      </p>
                    </div>
                    {f.required && (
                      <span className="px-2 py-0.5 bg-red-50 text-red-600 rounded-full text-[8px] font-black uppercase tracking-wider">
                        Required
                      </span>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-gray-400 text-xs italic text-center py-12">
                Select a version snapshot to preview fields
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export interface FormChangePreviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  savedFormBuilderConfig: any[];
  pendingFormBuilderChanges: any[] | null;
  isSavingSystemSettings: boolean;
  confirmUpdateFormBuilder: () => void;
}

export function FormChangePreviewModal({
  isOpen,
  onClose,
  savedFormBuilderConfig,
  pendingFormBuilderChanges,
  isSavingSystemSettings,
  confirmUpdateFormBuilder,
}: FormChangePreviewModalProps) {
  if (!isOpen || !pendingFormBuilderChanges) return null;

  return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in">
      <div className="bg-white rounded-3xl w-full max-w-5xl h-[90vh] overflow-hidden shadow-2xl flex flex-col">
        <div className="p-4 sm:p-6 border-b border-gray-100 flex justify-between items-center bg-gray-50/50">
          <div>
            <h2 className="text-sm sm:text-xl font-bold text-gray-900 mb-1">
              Review Configuration Changes
            </h2>
            <p className="text-xs sm:text-sm text-gray-500">
              Please review the differences before saving everything to the database.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-gray-100 hover:bg-gray-200 flex items-center justify-center text-gray-500 transition-colors"
          >
            ✕
          </button>
        </div>

        <div className="flex-1 overflow-auto p-4 sm:p-6 bg-gray-50/30">
          <div className="grid grid-cols-2 gap-4 sm:gap-8 h-full">
            {/* Original */}
            <div className="flex flex-col h-full">
              <div className="mb-3 sm:mb-4 font-black text-xs text-gray-400 uppercase tracking-widest flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-gray-400"></span>
                Current / Original
              </div>
              <div className="flex-1 bg-gray-50 rounded-2xl border-2 border-dashed border-gray-200 p-3 sm:p-4 overflow-y-auto space-y-2 sm:space-y-3">
                {savedFormBuilderConfig.length === 0 ? (
                  <p className="text-gray-400 italic text-xs sm:text-sm text-center py-10">
                    No existing configuration
                  </p>
                ) : (
                  savedFormBuilderConfig.map((field, i) => (
                    <div
                      key={field.id || i}
                      className="bg-white p-2 sm:p-3 rounded-xl border border-gray-100 shadow-sm opacity-60 grayscale"
                    >
                      <div className="flex justify-between items-start mb-1">
                        <span className="font-bold text-xs text-gray-800">
                          {field.label}
                        </span>
                        <span className="text-[9px] sm:text-[10px] font-mono bg-gray-100 px-1.5 py-0.5 rounded text-gray-500">
                          {field.type}
                        </span>
                      </div>
                      <div className="flex gap-2 text-[8px] sm:text-[10px] text-gray-400">
                        <span>ID: {field.id}</span>
                        <span>•</span>
                        <span>{field.required ? "Required*" : "Optional"}</span>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* New */}
            <div className="flex flex-col h-full">
              <div className="mb-3 sm:mb-4 font-black text-xs text-blue-600 uppercase tracking-widest flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-blue-500 animate-pulse"></span>
                New / Pending Save
              </div>
              <div className="flex-1 bg-blue-50/30 rounded-2xl border-2 border-blue-100 p-3 sm:p-4 overflow-y-auto space-y-2 sm:space-y-3 shadow-inner">
                {pendingFormBuilderChanges.map((field, i) => {
                  const originalIndex = savedFormBuilderConfig.findIndex(
                    (f) => f.id === field.id
                  );
                  const originalField =
                    originalIndex !== -1
                      ? savedFormBuilderConfig[originalIndex]
                      : null;

                  let isChanged = false;
                  let changeType = "unchanged";

                  if (!originalField) {
                    isChanged = true;
                    changeType = "new";
                  } else {
                    if (
                      originalIndex !== i ||
                      originalField.label !== field.label ||
                      originalField.required !== field.required ||
                      originalField.type !== field.type ||
                      JSON.stringify(originalField.options) !==
                        JSON.stringify(field.options)
                    ) {
                      isChanged = true;
                      changeType = "modified";
                    }
                  }

                  return (
                    <div
                      key={field.id || i}
                      className={`bg-white p-2 sm:p-3 rounded-xl border-l-4 shadow-sm relative overflow-hidden group hover:shadow-md transition-all ${
                        isChanged
                          ? "border-emerald-500 ring-2 ring-emerald-100 bg-emerald-50/10"
                          : "border-blue-200 opacity-60 grayscale-[0.3]"
                      }`}
                    >
                      {isChanged && (
                        <div className="absolute top-2 right-2 flex gap-1">
                          {changeType === "new" && (
                            <span className="bg-emerald-500 text-white text-[7px] sm:text-[8px] font-black uppercase tracking-wider px-1.5 py-0.5 rounded shadow-sm">
                              NEW
                            </span>
                          )}
                          {changeType === "modified" && (
                            <span className="bg-emerald-500 text-white text-[7px] sm:text-[8px] font-black uppercase tracking-wider px-1.5 py-0.5 rounded shadow-sm">
                              UPDATED
                            </span>
                          )}
                        </div>
                      )}

                      <div className="flex justify-between items-start mb-1">
                        <span
                          className={`font-bold text-xs ${
                            isChanged ? "text-emerald-600" : "text-gray-900"
                          }`}
                        >
                          {field.label}
                        </span>
                        <span
                          className={`text-[9px] sm:text-[10px] font-mono px-1.5 py-0.5 rounded font-bold ${
                            field.type === "select"
                              ? "bg-amber-100 text-amber-700"
                              : "bg-gray-100 text-gray-600"
                          }`}
                        >
                          {field.type}
                        </span>
                      </div>
                      <div className="flex gap-2 text-[8px] sm:text-[10px] text-gray-500 mb-2">
                        <span className="font-mono text-gray-400">
                          {field.id}
                        </span>
                        <span className="text-gray-300">•</span>
                        <span
                          className={
                            field.required
                              ? "text-red-500 font-bold"
                              : "text-gray-400"
                          }
                        >
                          {field.required ? "Required*" : "Optional"}
                        </span>
                      </div>
                      {field.options && field.options.length > 0 && (
                        <div className="mt-2 pt-2 border-t border-gray-50 grid grid-cols-2 gap-1">
                          {field.options.slice(0, 6).map((opt: string) => (
                            <span
                              key={opt}
                              className="text-[9px] bg-gray-50 px-1.5 py-0.5 rounded text-gray-500 truncate border border-gray-100"
                            >
                              {opt}
                            </span>
                          ))}
                          {field.options.length > 6 && (
                            <span className="text-[9px] text-gray-400 px-1 italic">
                              +{field.options.length - 6} more...
                            </span>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        <div className="p-3 sm:p-6 border-t border-gray-100 bg-white flex justify-end gap-2 sm:gap-3 z-10">
          <button
            type="button"
            onClick={onClose}
            className="px-4 sm:px-6 py-2 sm:py-3 rounded-xl border border-gray-200 text-gray-600 font-bold hover:bg-gray-50 transition-colors text-sm sm:text-base"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={confirmUpdateFormBuilder}
            disabled={isSavingSystemSettings}
            className="px-6 sm:px-8 py-2 sm:py-3 rounded-xl bg-blue-600 text-white font-bold hover:bg-blue-700 shadow-lg shadow-blue-200 transition-all flex items-center gap-2 text-sm sm:text-base"
          >
            {isSavingSystemSettings ? (
              <>
                <span className="animate-spin">⏳</span> Saving...
              </>
            ) : (
              <>
                <span>Confirm & Save Changes</span>
                <svg
                  className="w-4 h-4"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M5 13l4 4L19 7"
                  />
                </svg>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
