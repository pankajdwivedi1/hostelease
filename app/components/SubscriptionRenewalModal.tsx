"use client";

import React from "react";

interface SubscriptionRenewalModalProps {
  isOpen: boolean;
  onClose: () => void;
  paymentMethod: string;
  setPaymentMethod: (method: any) => void;
  selectedPlanMonths: number;
  setSelectedPlanMonths: (months: number) => void;
  utrNumber: string;
  setUtrNumber: (val: string) => void;
  students: any[];
  subscriptionStatus: any;
  isProcessingPayment: boolean;
  isSubmittingDirect: boolean;
  handleRazorpayRenewal: (months: number, totalAmount?: number) => Promise<void> | void;
  handleDirectPaymentSubmit: (finalAmount: number) => Promise<void> | void;
  title?: string;
}

export default function SubscriptionRenewalModal({
  isOpen,
  onClose,
  paymentMethod,
  setPaymentMethod,
  selectedPlanMonths,
  setSelectedPlanMonths,
  utrNumber,
  setUtrNumber,
  students,
  subscriptionStatus,
  isProcessingPayment,
  isSubmittingDirect,
  handleRazorpayRenewal,
  handleDirectPaymentSubmit,
  title = "Super Admin Dashboard",
}: SubscriptionRenewalModalProps) {
  const formatINR = (val: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0
    }).format(val);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[9999] bg-black/60 backdrop-blur-sm flex items-center justify-center p-1 sm:p-2.5 overflow-y-auto lg:overflow-hidden animate-in fade-in duration-200">

          <div className={`bg-white border border-slate-200 w-full rounded-2xl sm:rounded-3xl shadow-2xl overflow-hidden transition-all duration-300 animate-in zoom-in-95 max-h-[92vh] lg:h-[96vh] flex flex-col ${paymentMethod === 'bank' ? 'max-w-5xl' : 'max-w-4xl'}`}>

            {/* Sticky Modal Header (Clean & Compact) */}

            <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-blue-950 px-4 sm:px-5 py-2.5 sm:py-3 text-white flex items-center justify-between shrink-0 sticky top-0 z-20 shadow-md">

              <div className="flex items-center gap-2.5 sm:gap-3">

                <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-blue-500/20 border border-blue-400/30 flex items-center justify-center text-base sm:text-lg shadow-inner">

                  💳

                </div>

                <h3 className="font-black text-xs sm:text-base tracking-tight uppercase">Subscription Plan Renewal</h3>

              </div>

              <button

                onClick={() => onClose()}

                className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-white/20 hover:bg-white/30 text-white flex items-center justify-center font-bold text-xs sm:text-sm transition-all shrink-0 active:scale-95 shadow-md ml-2"

                title="Close Renewal Window"

              >

                ✕

              </button>

            </div>



            {/* Modal Body (Scrollable on Mobile, One-Shot with NO Scrollbar on Desktop) */}

            {(() => {

              const totalStudents = Math.max(1, students?.length || 524);

              const pricePerMonth = subscriptionStatus?.paymentSettings?.pricePerStudentPerMonth ?? 25;

              

              let baseDiscount = 0;

              if (selectedPlanMonths === 1) baseDiscount = subscriptionStatus?.paymentSettings?.discount1Month !== undefined ? Number(subscriptionStatus?.paymentSettings?.discount1Month) : 10;

              else if (selectedPlanMonths === 3) baseDiscount = subscriptionStatus?.paymentSettings?.discount3Month !== undefined ? Number(subscriptionStatus?.paymentSettings?.discount3Month) : 20;

              else if (selectedPlanMonths === 6) baseDiscount = subscriptionStatus?.paymentSettings?.discount6Month !== undefined ? Number(subscriptionStatus?.paymentSettings?.discount6Month) : 30;

              else if (selectedPlanMonths >= 12) baseDiscount = subscriptionStatus?.paymentSettings?.discount12Month !== undefined ? Number(subscriptionStatus?.paymentSettings?.discount12Month) : 40;



              const bankBonus = paymentMethod === "bank" ? (subscriptionStatus?.paymentSettings?.bankTransferDiscount !== undefined ? Number(subscriptionStatus?.paymentSettings?.bankTransferDiscount) : 3) : 0;

              const totalDiscountPercent = baseDiscount + bankBonus;



              const formatINR = (val: number) => {

                return Number.isInteger(val)

                  ? val.toLocaleString("en-IN")

                  : val.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

              };



              const baseTotal = totalStudents * pricePerMonth * selectedPlanMonths;

              const planDiscountAmount = (baseTotal * baseDiscount) / 100;

              const subtotalAfterPlanDiscount = baseTotal - planDiscountAmount;

              const bankBonusAmount = paymentMethod === "bank" ? (subtotalAfterPlanDiscount * bankBonus) / 100 : 0;

              const finalTotal = Math.max(0, subtotalAfterPlanDiscount - bankBonusAmount);



              const bankName = subscriptionStatus?.paymentSettings?.bankName || "PNB Bank";

              const accountName = subscriptionStatus?.paymentSettings?.accountName || "DR. PANKAJ DWIVEDI";

              const accountNumber = subscriptionStatus?.paymentSettings?.accountNumber || "06102413001048";

              const ifsc = subscriptionStatus?.paymentSettings?.ifsc || "PUNB0061010";

              const upiId = subscriptionStatus?.paymentSettings?.upiId || "pankaj86.dwivedi-1@okicici";

              const qrUrl = subscriptionStatus?.paymentSettings?.customQrCodeUrl || `https://api.qrserver.com/v1/create-qr-code/?size=400x400&data=${encodeURIComponent(`upi://pay?pa=${upiId}&pn=${accountName}&am=${finalTotal.toFixed(2)}&cu=INR&tn=Hosteleaze Renewal`)}`;



              const summarySection = (

                <div className="bg-slate-900 text-white p-3 sm:p-3.5 rounded-xl space-y-2 shadow-md shrink-0 w-full max-w-full">

                  <div className="flex items-center justify-between gap-1 text-[9.5px] sm:text-[12px] font-bold text-slate-300 min-w-0">

                    <span className="break-words min-w-0 flex-1">Subtotal ({totalStudents} students × {selectedPlanMonths} months)</span>

                    <span className="shrink-0 whitespace-nowrap ml-1">₹{formatINR(baseTotal)}</span>

                  </div>

                  {planDiscountAmount > 0 && (

                    <div className="flex items-center justify-between gap-1 text-[9.5px] sm:text-[12px] text-emerald-400 font-bold min-w-0">

                      <span className="break-words min-w-0 flex-1">

                        Discount ({baseDiscount}% Plan OFF)

                      </span>

                      <span className="shrink-0 whitespace-nowrap ml-1">-₹{formatINR(planDiscountAmount)}</span>

                    </div>

                  )}

                  {paymentMethod === "bank" && bankBonusAmount > 0 && (

                    <div className="flex items-center justify-between gap-1 text-[9.5px] sm:text-[12px] text-emerald-400 font-bold min-w-0">

                      <span className="break-words min-w-0 flex-1">

                        Extra Direct Bank / QR Bonus ({bankBonus}% OFF)

                      </span>

                      <span className="shrink-0 whitespace-nowrap ml-1">-₹{formatINR(bankBonusAmount)}</span>

                    </div>

                  )}



                  {/* UTR Input Field positioned directly to the RIGHT side of the label for Direct Payment */}

                  {paymentMethod === "bank" && (

                    <div className="pt-2 border-t border-slate-800 flex items-center justify-between gap-1.5 min-w-0">

                      <label className="text-[9px] sm:text-[10.5px] font-black text-emerald-400 tracking-tight shrink-0 whitespace-nowrap">

                        Enter UTR / Reference ID after transfer

                      </label>

                      <input

                        type="text"

                        placeholder="e.g. 420819385012 or UPI Ref No."

                        value={utrNumber}

                        onChange={(e) => setUtrNumber(e.target.value)}

                        className="flex-1 min-w-0 px-1.5 sm:px-2.5 py-1 border border-emerald-500/60 focus:border-emerald-400 bg-slate-950 text-white rounded-md text-[10px] sm:text-xs font-bold tracking-wider outline-none transition-all shadow-inner placeholder:text-slate-400 placeholder:text-[8.5px] sm:placeholder:text-[10px] placeholder:font-medium"

                      />

                    </div>

                  )}



                  <div className="pt-2 border-t border-slate-800 flex items-center justify-between gap-2 min-w-0">

                    <div className="shrink-0">

                      <p className="text-[8.5px] sm:text-[9px] font-black uppercase text-slate-400 tracking-wider">Total Amount Payable</p>

                      <p className="text-base sm:text-xl font-black text-emerald-400 leading-none mt-0.5">₹{formatINR(finalTotal)}</p>

                    </div>



                    {paymentMethod === "razorpay" ? (

                      <button

                        onClick={() => handleRazorpayRenewal(selectedPlanMonths)}

                        disabled={isProcessingPayment}

                        className="px-3 sm:px-5 py-1.5 sm:py-2.5 bg-gradient-to-r from-blue-500 to-indigo-600 hover:from-blue-600 hover:to-indigo-700 text-white font-black text-[10px] sm:text-xs tracking-wide rounded-lg shadow-md shadow-blue-500/25 transition-all flex items-center gap-1 active:scale-95 disabled:opacity-50 shrink-0 whitespace-nowrap"

                      >

                        {isProcessingPayment ? (

                          <>

                            <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />

                            <span>Processing...</span>

                          </>

                        ) : (

                          <>

                            <span>Pay & Renew ⚡</span>

                          </>

                        )}

                      </button>

                    ) : (

                      <button

                        onClick={() => handleDirectPaymentSubmit(finalTotal)}

                        disabled={isSubmittingDirect || !utrNumber.trim()}

                        className="px-2.5 sm:px-5 py-1.5 sm:py-2.5 bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700 text-white font-black text-[9.5px] sm:text-xs tracking-wide rounded-lg shadow-md shadow-emerald-500/25 transition-all flex items-center gap-1 active:scale-95 disabled:opacity-50 shrink-0 whitespace-nowrap"

                      >

                        {isSubmittingDirect ? (

                          <>

                            <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />

                            <span>Verifying...</span>

                          </>

                        ) : (

                          <>

                            <span>Submit Direct Payment & Renew 🚀</span>

                          </>

                        )}

                      </button>

                    )}

                  </div>

                </div>

              );



              const durationSection = (

                <div className="space-y-2.5 sm:space-y-3">

                  {/* College & Student Stats Banner */}

                  <div className="bg-slate-50 border border-slate-100 p-2.5 sm:p-3 rounded-xl flex items-center justify-between flex-wrap gap-2">

                    <div>

                      <p className="text-[9px] font-black text-slate-400 uppercase tracking-wider">Active Students Count</p>

                      <p className="text-base sm:text-lg font-black text-slate-800">{students?.length || 454} Students</p>

                    </div>

                    <div className="text-right">

                      <p className="text-[9px] font-black text-slate-400 uppercase tracking-wider">Base Tariff</p>

                      <p className="text-lg sm:text-xl font-black text-blue-600">

                        ₹{subscriptionStatus?.paymentSettings?.pricePerStudentPerMonth ?? 25} <span className="text-[10px] font-medium text-slate-500">/ student / month</span>

                      </p>

                    </div>

                  </div>



                  {/* Plan Options Selector (1M, 3M, 6M, 12M) */}

                  <div>

                    <label className="block text-[10px] font-black uppercase text-slate-500 tracking-wider mb-1">

                      Select Subscription Duration

                    </label>

                    <div className="grid grid-cols-2 gap-2">

                      {(() => {

                        const bankDiscountVal = subscriptionStatus?.paymentSettings?.bankTransferDiscount !== undefined ? Number(subscriptionStatus?.paymentSettings?.bankTransferDiscount) : 3;

                        const d1 = subscriptionStatus?.paymentSettings?.discount1Month !== undefined ? Number(subscriptionStatus?.paymentSettings?.discount1Month) : 10;

                        const d3 = subscriptionStatus?.paymentSettings?.discount3Month !== undefined ? Number(subscriptionStatus?.paymentSettings?.discount3Month) : 20;

                        const d6 = subscriptionStatus?.paymentSettings?.discount6Month !== undefined ? Number(subscriptionStatus?.paymentSettings?.discount6Month) : 30;

                        const d12 = subscriptionStatus?.paymentSettings?.discount12Month !== undefined ? Number(subscriptionStatus?.paymentSettings?.discount12Month) : 40;



                        return [

                          {

                            months: 1,

                            label: "1 MONTH",

                            tag: "Monthly",

                            discount: d1,

                            points: [

                              "Standard Base Tariff",

                              `+${bankDiscountVal}% Bank or QR Bonus`,

                              "GPS/WIFI Attendance, Gatepass Management",

                              "Warden Controls, Parents Monitoring"

                            ]

                          },

                          {

                            months: 3,

                            label: "3 MONTHS",

                            tag: "Quarterly",

                            discount: d3,

                            points: [

                              `${d3}% Plan Discount`,

                              `+${bankDiscountVal}% Bank or QR Bonus`,

                              "GPS/WIFI Attendance, Gatepass Management",

                              "Warden Controls, Parents Monitoring"

                            ]

                          },

                          {

                            months: 6,

                            label: "6 MONTHS",

                            tag: "Half-Yearly",

                            discount: d6,

                            badge: "Popular",

                            points: [

                              `${d6}% Plan Discount`,

                              `+${bankDiscountVal}% Bank or QR Bonus`,

                              "GPS/WIFI Attendance, Gatepass Management",

                              "Warden Controls, Parents Monitoring"

                            ]

                          },

                          {

                            months: 12,

                            label: "12 MONTHS",

                            tag: "Annual Plan",

                            discount: d12,

                            badge: "BEST VALUE",

                            points: [

                              `${d12}% Maximum Discount`,

                              `+${bankDiscountVal}% Bank or QR Bonus`,

                              "GPS/WIFI Attendance, Gatepass Management",

                              "Warden Controls, Parents Monitoring"

                            ]

                          },

                        ];

                      })().map((plan) => {

                        const isSelected = selectedPlanMonths === plan.months;

                        return (

                          <button

                            key={plan.months}

                            type="button"

                            onClick={() => setSelectedPlanMonths(plan.months)}

                            className={`relative p-2.5 sm:p-3 rounded-xl border-2 transition-all text-left flex flex-col justify-start gap-1 sm:gap-1.5 ${

                              isSelected

                                ? "border-blue-600 bg-blue-50/50 shadow-sm ring-1 ring-blue-600/20"

                                : "border-slate-100 bg-white hover:border-slate-200 hover:bg-slate-50/50"

                            }`}

                          >

                            {plan.badge && (

                              <span className={`absolute -top-2 left-2 px-1.5 py-0.5 text-[7px] sm:text-[8px] font-black uppercase tracking-wider rounded-md shadow-sm ${

                                plan.months === 12 ? "bg-amber-500 text-white" : "bg-blue-600 text-white"

                              }`}>

                                {plan.badge}

                              </span>

                            )}



                            <div className="flex items-start justify-between gap-1 w-full mt-0.5">

                              <div>

                                <p className={`text-xs font-black uppercase ${isSelected ? "text-blue-700" : "text-slate-800"}`}>

                                  {plan.label}

                                </p>

                                <p className="text-[8.5px] sm:text-[9px] text-slate-400 font-medium">{plan.tag}</p>

                              </div>

                              <div className="shrink-0">

                                {plan.discount > 0 ? (

                                  <span className="text-[7.5px] sm:text-[8px] font-black text-emerald-700 bg-emerald-100 px-1.5 py-0.5 rounded border border-emerald-200 uppercase tracking-wider inline-block shadow-2xs">

                                    {plan.discount}% OFF

                                  </span>

                                ) : (

                                  <span className="text-[7.5px] sm:text-[8px] font-bold text-slate-500 bg-slate-100 px-1.5 py-0.5 rounded uppercase tracking-wider inline-block">

                                    Standard

                                  </span>

                                )}

                              </div>

                            </div>



                            {/* Inner Feature Points */}

                            <ul className="space-y-0.5 text-[7.5px] sm:text-[8px] lg:text-[8.5px] font-semibold text-slate-600 leading-tight">

                              {plan.points.map((pt, idx) => (

                                <li key={idx} className="flex items-start gap-0.5">

                                  <span className="text-blue-600 font-bold shrink-0">✓</span>

                                  <span className="truncate">{pt}</span>

                                </li>

                              ))}

                            </ul>

                          </button>

                        );

                      })}

                    </div>

                  </div>



                  {/* Summary Box on Mobile View (Positioned directly ABOVE Payment Method on mobile) */}

                  <div className="lg:hidden my-2">

                    {summarySection}

                  </div>



                  {/* Payment Method Switcher (Razorpay vs Direct Transfer) */}

                  <div>

                    <label className="block text-[10px] font-black uppercase text-slate-500 tracking-wider mb-1">

                      Payment Method

                    </label>

                    <div className="grid grid-cols-2 gap-1.5 sm:gap-2">

                      <button

                        type="button"

                        onClick={() => setPaymentMethod("razorpay")}

                        className={`py-1.5 sm:py-2.5 px-1.5 sm:px-3 rounded-lg border-2 font-bold text-[9.5px] sm:text-xs flex items-center justify-center gap-1 transition-all ${

                          paymentMethod === "razorpay"

                            ? "border-blue-600 bg-blue-600 text-white shadow-sm"

                            : "border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100"

                        }`}

                      >

                        <span className="truncate">💳 Online Gateway</span>

                      </button>



                      <button

                        type="button"

                        onClick={() => setPaymentMethod("bank")}

                        className={`py-1.5 sm:py-2.5 px-1.5 sm:px-3 rounded-lg border-2 font-bold text-[9.5px] sm:text-xs flex items-center justify-center gap-1 transition-all relative flex-wrap sm:flex-nowrap ${

                          paymentMethod === "bank"

                            ? "border-emerald-600 bg-emerald-600 text-white shadow-sm"

                            : "border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100"

                        }`}

                      >

                        <span className="truncate">🏦 Direct Bank / QR</span>

                        <span className="bg-amber-400 text-slate-900 text-[7px] sm:text-[8px] font-black uppercase tracking-wider px-1 py-0.5 rounded-md shadow-sm shrink-0">

                          +{subscriptionStatus?.paymentSettings?.bankTransferDiscount ?? 2.5}% OFF

                        </span>

                      </button>

                    </div>

                  </div>

                </div>

              );



              const bankDetailsCard = (

                <div className="bg-emerald-50/60 border-2 border-emerald-200/80 p-2.5 sm:p-3.5 rounded-xl space-y-2.5 animate-in fade-in duration-300 lg:flex-1 lg:flex lg:flex-col lg:justify-between max-w-full">

                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 sm:gap-2 border-b border-emerald-100/80 pb-2 w-full">

                    <p className="text-[10.5px] sm:text-[11px] font-black text-emerald-800 uppercase tracking-wide leading-tight">

                      🏦 Direct Bank & UPI Transfer Details

                    </p>

                    <span className="text-[8.5px] sm:text-[9px] font-black bg-emerald-600 text-white px-2 py-0.5 rounded-md uppercase tracking-wider shadow-sm self-start sm:self-auto shrink-0">

                      Extra {bankBonus}% Instant Discount Applied!

                    </span>

                  </div>



                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 sm:gap-2.5 items-center lg:flex-1">

                    {/* Account Info List */}

                    <div className="space-y-1 sm:space-y-1.5 text-[10px] sm:text-[11px] font-bold text-slate-700 bg-white p-2.5 sm:p-3 rounded-lg border border-emerald-100 shadow-sm flex flex-col justify-between h-full min-w-0">

                      <div className="flex items-center justify-between border-b border-slate-100 pb-1 gap-2 min-w-0">

                        <span className="text-slate-400 font-extrabold uppercase text-[10px] shrink-0">Bank:</span>

                        <span className="text-slate-900 font-black text-[10px] sm:text-xs text-right break-words min-w-0">{bankName}</span>

                      </div>

                      <div className="flex items-center justify-between border-b border-slate-100 pb-1 gap-2 min-w-0">

                        <span className="text-slate-400 font-extrabold uppercase text-[10px] shrink-0">Account Holder:</span>

                        <span className="text-slate-900 font-black text-[10px] sm:text-xs text-right break-words min-w-0">{accountName}</span>

                      </div>

                      <div className="flex items-center justify-between border-b border-slate-100 pb-1 gap-2 min-w-0">

                        <span className="text-slate-400 font-extrabold uppercase text-[10px] shrink-0">Account No:</span>

                        <span className="font-mono font-black text-blue-700 text-[10px] sm:text-xs text-right break-all select-all min-w-0">{accountNumber}</span>

                      </div>

                      <div className="flex items-center justify-between border-b border-slate-100 pb-1 gap-2 min-w-0">

                        <span className="text-slate-400 font-extrabold uppercase text-[10px] shrink-0">IFSC:</span>

                        <span className="font-mono font-black text-blue-700 text-[10px] sm:text-xs text-right break-all select-all min-w-0">{ifsc}</span>

                      </div>

                      {(() => {

                        const upiPayeeId = upiId || "pankaj86.dwivedi-1@okicici";

                        const upiPayeeName = accountName || "Dr. Pankaj Dwivedi";

                        const upiNote = `Hosteleaze Renewal (${selectedPlanMonths}M)`;

                        const upiDeepLink = `upi://pay?pa=${encodeURIComponent(upiPayeeId)}&pn=${encodeURIComponent(upiPayeeName)}&am=${finalTotal}&cu=INR&tn=${encodeURIComponent(upiNote)}`;

                        return (

                          <div className="flex items-center justify-between gap-2 min-w-0 pt-0.5">

                            <span className="text-slate-400 font-extrabold uppercase text-[10px] shrink-0">UPI ID:</span>

                            <a

                              href={upiDeepLink}

                              className="font-mono font-black text-emerald-700 hover:text-emerald-800 text-[10px] sm:text-xs text-right break-all select-all min-w-0 leading-tight underline decoration-dashed underline-offset-2 flex items-center gap-0.5"

                              title="Tap to pay directly via GPay, PhonePe, or Paytm"

                            >

                              <span>{upiId}</span>

                              <span className="text-[10px]">📱</span>

                            </a>

                          </div>

                        );

                      })()}

                    </div>



                    {/* QR Code Container with Instant UPI Deep-Link */}

                    {(() => {

                      const upiPayeeId = upiId || "pankaj86.dwivedi-1@okicici";

                      const upiPayeeName = accountName || "Dr. Pankaj Dwivedi";

                      const upiNote = `Hosteleaze Renewal (${selectedPlanMonths}M)`;

                      const upiDeepLink = `upi://pay?pa=${encodeURIComponent(upiPayeeId)}&pn=${encodeURIComponent(upiPayeeName)}&am=${finalTotal}&cu=INR&tn=${encodeURIComponent(upiNote)}`;

                      return (

                        <a

                          href={upiDeepLink}

                          className="flex flex-col items-center justify-center p-2 sm:p-2.5 bg-white hover:bg-emerald-50/40 rounded-lg border border-emerald-100 hover:border-emerald-300 shadow-sm text-center h-full w-full transition-all group cursor-pointer"

                          title="Tap QR code to pay via installed UPI app (GPay, PhonePe, Paytm)"

                        >

                          <img

                            src={qrUrl}

                            alt="Payment QR Code"

                            className="w-full max-w-[150px] sm:max-w-[185px] lg:max-w-[210px] aspect-square rounded border p-0.5 bg-white shadow-inner object-contain group-hover:scale-[1.02] transition-transform"

                          />

                          <p className="text-[8px] sm:text-[9px] font-black text-emerald-700 group-hover:text-emerald-800 mt-1 uppercase tracking-wider flex items-center justify-center gap-1">

                            <span>📲 Tap QR to Pay via GPay / PhonePe / Paytm</span>

                          </p>

                        </a>

                      );

                    })()}

                  </div>



                  {/* Instructional Notice Line */}

                  <div className="bg-amber-50 border border-amber-200 p-2 sm:p-2.5 rounded-lg flex items-start gap-1.5 text-[10px] text-amber-900 shadow-sm">

                    <span className="text-sm leading-none">📱</span>

                    <div className="flex-1 leading-tight">

                      <p className="font-bold uppercase tracking-wide text-amber-900 text-[9px]">

                        Instructions & WhatsApp Verification:

                      </p>

                      <p className="font-medium text-amber-800 mt-0.5 text-[9px]">

                        Make payment via Bank/QR code. Enter 12-digit <strong>UTR Number</strong> below & send screenshot to{" "}

                        {(() => {

                          const planNameStr = selectedPlanMonths === 1 ? 'Monthly' : selectedPlanMonths === 3 ? 'Quarterly' : selectedPlanMonths === 6 ? 'Half-Yearly' : 'Annual Plan';

                          const collegeNameStr = subscriptionStatus?.name || title || 'Oriental Group of Institutes (OGI)';

                          const waLines = [

                            `Hello, I have completed the direct transfer payment for *${collegeNameStr}*.`,

                            ``,

                            `*Subscription Details*:`,

                            `- *College*: ${collegeNameStr}`,

                            `- *Total Active Students*: ${totalStudents} Students`,

                            `- *Selected Plan*: ${selectedPlanMonths} Month(s) (${planNameStr})`,

                            `- *Billing Formula*: ${totalStudents} students × ${selectedPlanMonths} month(s) @ ₹${pricePerMonth}/mo`,

                            `- *Subtotal*: ₹${formatINR(baseTotal)}`,

                            `- *Discount Applied*: ${paymentMethod === 'bank' && bankBonusAmount > 0 ? `${baseDiscount}% Plan OFF + ${bankBonus}% Bank Bonus` : `${baseDiscount}% Plan OFF`} (-₹${formatINR(baseTotal - finalTotal)})`,

                            `- *Total Amount Paid*: ₹${formatINR(finalTotal)}`,

                            `- *Payment UTR / Ref No*: ${utrNumber.trim() || '[Pending]'}`,

                            ``,

                            `Please verify and activate our subscription plan. Receipt screenshot attached.`

                          ];

                          const waEncodedUrl = `https://wa.me/91${(subscriptionStatus?.paymentSettings?.supportWhatsappNumber || '8269418956').replace(/[^0-9]/g, '')}?text=${waLines.map(l => encodeURIComponent(l)).join('%0A')}`;

                          return (

                            <a

                              href={waEncodedUrl}

                              target="_blank"

                              rel="noopener noreferrer"

                              className="font-black text-green-700 underline hover:text-green-800 inline-flex items-center gap-0.5 ml-0.5"

                            >

                              +91 {subscriptionStatus?.paymentSettings?.supportWhatsappNumber || '8269418956'} 💬

                            </a>

                          );

                        })()}

                      </p>

                    </div>

                  </div>

                </div>

              );



              const razorpayServicesCard = (

                <div className="bg-gradient-to-br from-blue-50/90 via-indigo-50/50 to-slate-50 border-2 border-blue-200/90 p-3.5 sm:p-4 rounded-xl space-y-3 animate-in fade-in duration-300 flex-1 flex flex-col justify-between shadow-sm">

                  {/* Header */}

                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 sm:gap-2 border-b border-blue-100 pb-2 w-full">

                    <div className="flex items-center gap-2 min-w-0">

                      <span className="w-6 h-6 rounded-lg bg-blue-600 text-white flex items-center justify-center text-xs font-black shadow-sm shrink-0">⚡</span>

                      <p className="text-[10.5px] sm:text-xs font-black text-blue-950 uppercase tracking-wide leading-tight">

                        Supported Payment Options

                      </p>

                    </div>

                    <span className="text-[8.5px] sm:text-[9px] font-black bg-blue-600 text-white px-2 py-0.5 rounded-md uppercase tracking-wider shadow-sm self-start sm:self-auto shrink-0">

                      Instant Renewal

                    </span>

                  </div>



                  {/* Services Grid (2 Columns on Mobile & Desktop) */}

                  <div className="grid grid-cols-2 gap-2 sm:gap-2.5 flex-1 items-center">

                    {/* 1. UPI */}

                    <div className="bg-white p-2 sm:p-2.5 rounded-xl border border-blue-100 shadow-sm flex items-center gap-1.5 sm:gap-2.5">

                      <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center text-xs sm:text-sm font-bold shrink-0">

                        📱

                      </div>

                      <div className="min-w-0">

                        <p className="text-[9px] sm:text-[10px] font-black uppercase text-slate-900 tracking-tight">UPI & QR</p>

                        <p className="text-[7.5px] sm:text-[8.5px] text-slate-500 font-semibold truncate">GPay, PhonePe, Paytm</p>

                      </div>

                    </div>



                    {/* 2. Cards */}

                    <div className="bg-white p-2 sm:p-2.5 rounded-xl border border-blue-100 shadow-sm flex items-center gap-1.5 sm:gap-2.5">

                      <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center text-xs sm:text-sm font-bold shrink-0">

                        💳

                      </div>

                      <div className="min-w-0">

                        <p className="text-[9px] sm:text-[10px] font-black uppercase text-slate-900 tracking-tight">Cards</p>

                        <p className="text-[7.5px] sm:text-[8.5px] text-slate-500 font-semibold truncate">Visa, Mastercard, RuPay</p>

                      </div>

                    </div>



                    {/* 3. Netbanking */}

                    <div className="bg-white p-2 sm:p-2.5 rounded-xl border border-blue-100 shadow-sm flex items-center gap-1.5 sm:gap-2.5">

                      <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center text-xs sm:text-sm font-bold shrink-0">

                        🏦

                      </div>

                      <div className="min-w-0">

                        <p className="text-[9px] sm:text-[10px] font-black uppercase text-slate-900 tracking-tight">Netbanking</p>

                        <p className="text-[7.5px] sm:text-[8.5px] text-slate-500 font-semibold truncate">SBI, HDFC, ICICI, Axis</p>

                      </div>

                    </div>



                    {/* 4. Wallet & EMI */}

                    <div className="bg-white p-2 sm:p-2.5 rounded-xl border border-blue-100 shadow-sm flex items-center gap-1.5 sm:gap-2.5">

                      <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg bg-purple-50 text-purple-600 flex items-center justify-center text-xs sm:text-sm font-bold shrink-0">

                        👛

                      </div>

                      <div className="min-w-0">

                        <p className="text-[9px] sm:text-[10px] font-black uppercase text-slate-900 tracking-tight">Wallet & EMI</p>

                        <p className="text-[7.5px] sm:text-[8.5px] text-slate-500 font-semibold truncate">Paytm, Mobikwik, EMI</p>

                      </div>

                    </div>

                  </div>



                  {/* Security Footer Note */}

                  <div className="bg-blue-100/60 border border-blue-200/70 p-2 rounded-lg flex items-center justify-between text-[9px] text-blue-900 font-bold">

                    <span className="flex items-center gap-1">

                      🔒 256-Bit SSL Encrypted & Compliant

                    </span>

                    <span className="text-blue-700 font-black">Razorpay Checkout</span>

                  </div>

                </div>

              );



              return (

                <div className="p-3 sm:p-4 overflow-y-auto lg:overflow-hidden flex-1 flex flex-col justify-between">

                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 sm:gap-4 lg:items-stretch flex-1 h-full">

                    {/* Left Column: Stats + Plans + Payment Selector */}

                    <div className="lg:col-span-5 space-y-2.5 sm:space-y-3 lg:flex lg:flex-col lg:justify-between h-full">

                      {durationSection}

                    </div>



                    {/* Right Column: Bank Details OR Razorpay Services Options + Summary Box */}

                    <div className="lg:col-span-7 space-y-2.5 sm:space-y-3 lg:flex lg:flex-col lg:justify-between h-full">

                      {paymentMethod === "bank" ? (

                        <>

                          {bankDetailsCard}

                          <div className="hidden lg:block">{summarySection}</div>

                        </>

                      ) : (

                        <>

                          {razorpayServicesCard}

                          <div className="hidden lg:block">{summarySection}</div>

                        </>

                      )}

                    </div>

                  </div>

                </div>

              );

            })()}

          </div>

        </div>
  );
}
