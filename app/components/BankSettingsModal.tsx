import React from "react";

interface BankSettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  bankFormData: {
    isPaymentEnabled?: boolean;
    accountName?: string;
    accountNumber?: string;
    ifscCode?: string;
    bankName?: string;
    upiId?: string;
    feeAmount?: number;
    instructions?: string;
    qrImage?: string;
    [key: string]: any;
  };
  setBankFormData: React.Dispatch<React.SetStateAction<any>>;
  onSave: () => void;
}

export default function BankSettingsModal({
  isOpen,
  onClose,
  bankFormData,
  setBankFormData,
  onSave,
}: BankSettingsModalProps) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[140] flex items-center justify-center p-4 bg-black/60 backdrop-blur-md animate-in fade-in">
      <div className="bg-white rounded-3xl w-full max-w-2xl max-h-[90vh] overflow-hidden shadow-2xl flex flex-col">
        <div className="p-6 border-b border-gray-100 flex items-center justify-between bg-indigo-600 text-white">
          <div>
            <h2 className="ui-page-title font-bold">University Bank Settings</h2>
            <p className="text-xs opacity-80 uppercase tracking-widest font-black">
              Configure payment details for students
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-2 hover:bg-white/10 rounded-full transition-colors"
          >
            <svg
              className="w-6 h-6"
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

        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* ⚡ NEW: Global Payment Toggle */}
          <div className="bg-indigo-50/50 p-4 rounded-xl border border-indigo-100 flex items-center justify-between">
            <div>
              <h3 className="text-sm font-black text-indigo-900 uppercase tracking-wide">
                Enable Student Payments
              </h3>
              <p className="text-xs text-indigo-700/80 font-medium mt-0.5">
                Allow students to view payment details and make transactions
              </p>
            </div>
            <label className="relative inline-flex items-center cursor-pointer">
              <input
                type="checkbox"
                checked={!!bankFormData.isPaymentEnabled}
                onChange={(e) =>
                  setBankFormData({
                    ...bankFormData,
                    isPaymentEnabled: e.target.checked,
                  })
                }
                className="sr-only peer"
              />
              <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-indigo-600"></div>
            </label>
          </div>

          <div className="grid grid-cols-2 gap-2 sm:gap-3.5">
            <div className="space-y-0.5">
              <label className="text-[8.5px] sm:text-[10px] font-bold text-gray-500 uppercase tracking-wider">
                Account Name
              </label>
              <input
                type="text"
                value={bankFormData.accountName || ""}
                onChange={(e) =>
                  setBankFormData({
                    ...bankFormData,
                    accountName: e.target.value,
                  })
                }
                className="w-full px-2.5 py-1.5 sm:p-3 rounded-lg sm:rounded-xl border border-gray-200 text-[11px] sm:text-sm font-bold focus:border-indigo-500 outline-none placeholder:text-[8.5px] sm:placeholder:text-xs placeholder:font-normal"
                placeholder="e.g. UNIVERSITY HOSTEL ACCOUNT"
              />
            </div>
            <div className="space-y-0.5">
              <label className="text-[8.5px] sm:text-[10px] font-bold text-gray-500 uppercase tracking-wider">
                Account Number
              </label>
              <input
                type="text"
                value={bankFormData.accountNumber || ""}
                onChange={(e) =>
                  setBankFormData({
                    ...bankFormData,
                    accountNumber: e.target.value,
                  })
                }
                className="w-full px-2.5 py-1.5 sm:p-3 rounded-lg sm:rounded-xl border border-gray-200 text-[11px] sm:text-sm font-bold focus:border-indigo-500 outline-none placeholder:text-[8.5px] sm:placeholder:text-xs placeholder:font-normal"
                placeholder="000000000000"
              />
            </div>
            <div className="space-y-0.5">
              <label className="text-[8.5px] sm:text-[10px] font-bold text-gray-500 uppercase tracking-wider">
                IFSC Code
              </label>
              <input
                type="text"
                value={bankFormData.ifscCode || ""}
                onChange={(e) =>
                  setBankFormData({ ...bankFormData, ifscCode: e.target.value })
                }
                className="w-full px-2.5 py-1.5 sm:p-3 rounded-lg sm:rounded-xl border border-gray-200 text-[11px] sm:text-sm font-bold focus:border-indigo-500 outline-none placeholder:text-[8.5px] sm:placeholder:text-xs placeholder:font-normal"
                placeholder="SYNB0000..."
              />
            </div>
            <div className="space-y-0.5">
              <label className="text-[8.5px] sm:text-[10px] font-bold text-gray-500 uppercase tracking-wider">
                Bank Name
              </label>
              <input
                type="text"
                value={bankFormData.bankName || ""}
                onChange={(e) =>
                  setBankFormData({ ...bankFormData, bankName: e.target.value })
                }
                className="w-full px-2.5 py-1.5 sm:p-3 rounded-lg sm:rounded-xl border border-gray-200 text-[11px] sm:text-sm font-bold focus:border-indigo-500 outline-none placeholder:text-[8.5px] sm:placeholder:text-xs placeholder:font-normal"
                placeholder="Canara Bank"
              />
            </div>
            <div className="space-y-0.5">
              <label className="text-[8.5px] sm:text-[10px] font-bold text-gray-500 uppercase tracking-wider">
                UPI ID (Optional)
              </label>
              <input
                type="text"
                value={bankFormData.upiId || ""}
                onChange={(e) =>
                  setBankFormData({ ...bankFormData, upiId: e.target.value })
                }
                className="w-full px-2.5 py-1.5 sm:p-3 rounded-lg sm:rounded-xl border border-gray-200 text-[11px] sm:text-sm font-bold focus:border-indigo-500 outline-none placeholder:text-[8.5px] sm:placeholder:text-xs placeholder:font-normal"
                placeholder="university@upi"
              />
            </div>
            <div className="space-y-0.5">
              <label className="text-[8.5px] sm:text-[10px] font-bold text-gray-500 uppercase tracking-wider">
                Hostel Fee (₹)
              </label>
              <input
                type="number"
                value={bankFormData.feeAmount ?? ""}
                onChange={(e) =>
                  setBankFormData({
                    ...bankFormData,
                    feeAmount: Number(e.target.value),
                  })
                }
                className="w-full px-2.5 py-1.5 sm:p-3 rounded-lg sm:rounded-xl border border-gray-200 text-[11px] sm:text-sm font-bold focus:border-indigo-500 outline-none placeholder:text-[8.5px] sm:placeholder:text-xs placeholder:font-normal"
                placeholder="45000"
              />
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest">
              Instructions for Students
            </label>
            <textarea
              value={bankFormData.instructions || ""}
              onChange={(e) =>
                setBankFormData({
                  ...bankFormData,
                  instructions: e.target.value,
                })
              }
              className="w-full p-3 rounded-xl border border-gray-200 text-sm font-bold focus:border-indigo-500 outline-none min-h-[80px]"
              placeholder="Enter step-by-step payment instructions..."
            />
          </div>

          <div className="space-y-1">
            <label className="text-[8.5px] sm:text-[10px] font-bold text-gray-500 uppercase tracking-wider text-center block mb-1">
              Upload QR Image (Required for Scan & Pay)
            </label>
            <div
              className="relative group cursor-pointer"
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                const file = e.dataTransfer.files[0];
                if (file && file.type.startsWith("image/")) {
                  const reader = new FileReader();
                  reader.onloadend = () =>
                    setBankFormData({
                      ...bankFormData,
                      qrImage: reader.result as string,
                    });
                  reader.readAsDataURL(file);
                }
              }}
              onPaste={(e) => {
                const item = e.clipboardData.items[0];
                if (item?.type.startsWith("image/")) {
                  const file = item.getAsFile();
                  if (file) {
                    const reader = new FileReader();
                    reader.onloadend = () =>
                      setBankFormData({
                        ...bankFormData,
                        qrImage: reader.result as string,
                      });
                    reader.readAsDataURL(file);
                  }
                }
              }}
            >
              <label className="flex flex-col items-center justify-center w-full h-28 sm:h-36 border-2 border-dashed border-gray-200 rounded-xl bg-gray-50/50 hover:bg-indigo-50/30 hover:border-indigo-300 transition-all group-hover:shadow-md">
                {bankFormData.qrImage ? (
                  <div className="relative group/img">
                    <img
                      src={bankFormData.qrImage}
                      alt="QR Preview"
                      className="h-24 w-24 object-contain rounded-lg"
                    />
                    <div className="absolute inset-0 bg-black/40 rounded-lg opacity-0 group-hover/img:opacity-100 flex items-center justify-center transition-opacity">
                      <p className="text-white text-[9px] font-bold">
                        CHANGE IMAGE
                      </p>
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-col items-center justify-center py-2 text-center">
                    <div className="w-8 h-8 bg-indigo-100 text-indigo-600 rounded-lg flex items-center justify-center mb-1.5 shadow-sm">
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
                          d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12"
                        />
                      </svg>
                    </div>
                    <p className="mb-0.5 text-xs text-gray-700 font-bold">
                      Click to upload or{" "}
                      <span className="text-indigo-600">Paste (Ctrl+V)</span>
                    </p>
                    <p className="text-[9px] text-gray-400 italic">
                      PNG, JPG or SVG (Max 2MB)
                    </p>
                  </div>
                )}
                <input
                  type="file"
                  className="hidden"
                  accept="image/*"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) {
                      const reader = new FileReader();
                      reader.onloadend = () =>
                        setBankFormData({
                          ...bankFormData,
                          qrImage: reader.result as string,
                        });
                      reader.readAsDataURL(file);
                    }
                  }}
                />
              </label>

              {bankFormData.qrImage && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.preventDefault();
                    setBankFormData({ ...bankFormData, qrImage: "" });
                  }}
                  className="absolute -top-2 -right-2 w-6 h-6 bg-red-500 text-white rounded-full flex items-center justify-center shadow-lg hover:bg-red-600 transition-colors"
                >
                  <svg
                    className="w-3.5 h-3.5"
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
              )}
            </div>
          </div>
        </div>

        <div className="p-6 border-t border-gray-100 bg-gray-50 flex gap-3">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 py-3 text-sm font-bold text-gray-500 bg-white border border-gray-200 rounded-xl hover:bg-gray-50 transition-colors"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onSave}
            className="flex-[2] py-3 text-sm font-bold text-white bg-indigo-600 rounded-xl hover:bg-indigo-700 transition-all shadow-lg shadow-indigo-100"
          >
            Save Bank Settings
          </button>
        </div>
      </div>
    </div>
  );
}
