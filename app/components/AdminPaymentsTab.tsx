"use client";

import React from "react";

interface AdminPaymentsTabProps {
  currentTab: string;
  hostels: any[];
  students: any[];
  payments: any[];
  paymentsLoading: boolean;
  paymentSearch: string;
  setPaymentSearch: React.Dispatch<React.SetStateAction<string>>;
  paymentHostelFilter: string;
  setPaymentHostelFilter: React.Dispatch<React.SetStateAction<string>>;
  paymentStatusFilter: string;
  setPaymentStatusFilter: React.Dispatch<React.SetStateAction<string>>;
  paymentStartDate: string;
  setPaymentStartDate: React.Dispatch<React.SetStateAction<string>>;
  paymentEndDate: string;
  setPaymentEndDate: React.Dispatch<React.SetStateAction<string>>;
  isReconciling: boolean;
  setShowBankSettingsModal: React.Dispatch<React.SetStateAction<boolean>>;
  setSelectedStudent: (s: any) => void;
  handleCSVUpload: (e: React.ChangeEvent<HTMLInputElement>) => void;
  exportPaymentsToExcel: () => void;
  handleManualPaymentAction: (paymentId: string, action: string) => Promise<void> | void;
  formatDateDDMMYYYY: (d: any) => string;
}

export default function AdminPaymentsTab({
  currentTab,
  hostels,
  students,
  payments,
  paymentsLoading,
  paymentSearch,
  setPaymentSearch,
  paymentHostelFilter,
  setPaymentHostelFilter,
  paymentStatusFilter,
  setPaymentStatusFilter,
  paymentStartDate,
  setPaymentStartDate,
  paymentEndDate,
  setPaymentEndDate,
  isReconciling,
  setShowBankSettingsModal,
  setSelectedStudent,
  handleCSVUpload,
  exportPaymentsToExcel,
  handleManualPaymentAction,
  formatDateDDMMYYYY,
}: AdminPaymentsTabProps) {
  return (
              <div className={currentTab === 'payments' ? 'block space-y-6' : 'hidden'}>

                  <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">

                    <div>

                      <h2 className="text-xs sm:text-sm md:text-sm font-bold text-foreground tracking-tight leading-snug">Hostel/Mess Fee Payment Details</h2>

                      <p className="text-sm text-secondary">Verify student claims and reconcile with bank statements</p>

                    </div>

                    <div className="grid grid-cols-3 sm:flex items-center gap-1.5 sm:gap-2 w-full sm:w-auto">

                      <button

                        onClick={exportPaymentsToExcel}

                        className="h-8 sm:h-9 px-2 sm:px-3 bg-white text-blue-600 border border-blue-200 rounded-lg text-[10px] sm:text-xs font-bold hover:bg-blue-50 transition-all flex items-center justify-center gap-1 sm:gap-1.5 shadow-sm whitespace-nowrap"

                        title="Download Filtered Payments as Excel"

                      >

                        <svg className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" /></svg>

                        <span>Excel</span>

                      </button>

                      <button

                        onClick={() => setShowBankSettingsModal(true)}

                        className="h-8 sm:h-9 px-2 sm:px-3 bg-indigo-50 text-indigo-700 border border-indigo-200 rounded-lg text-[10px] sm:text-xs font-bold hover:bg-indigo-100 transition-all flex items-center justify-center gap-1 sm:gap-1.5 whitespace-nowrap"

                      >

                        <svg className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z" /></svg>

                        <span>Bank Settings</span>

                      </button>

                      <label className="cursor-pointer h-8 sm:h-9 px-2 sm:px-3 bg-green-600 text-white rounded-lg text-[10px] sm:text-xs font-bold hover:bg-green-700 transition-all flex items-center justify-center gap-1 sm:gap-1.5 shadow-sm shadow-green-100 whitespace-nowrap">

                        <svg className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" /></svg>

                        <span>{isReconciling ? "Processing..." : "Upload Bank CSV"}</span>

                        <input type="file" className="hidden" accept=".csv,.xlsx,.xls" onChange={handleCSVUpload} disabled={isReconciling} onClick={(e: any) => e.target.value = null} />

                      </label>

                    </div>

                  </div>



                  <div className="space-y-2 sm:space-y-2.5">

                    {/* Row 1: Date Range Picker (Top as requested) */}

                    <div className="flex items-center gap-1.5 sm:gap-2 w-full">

                      <input

                        type="date"

                        value={paymentStartDate}

                        onChange={(e) => setPaymentStartDate(e.target.value)}

                        className="flex-1 min-w-0 h-8 sm:h-9 px-2 sm:px-3 rounded-lg sm:rounded-xl border border-gray-200 text-[10px] sm:text-xs text-gray-700 focus:outline-none focus:border-blue-500 bg-white shadow-sm"

                        title="Start Date"

                      />

                      <span className="text-gray-400 text-[10px] sm:text-xs font-bold uppercase shrink-0">to</span>

                      <input

                        type="date"

                        value={paymentEndDate}

                        onChange={(e) => setPaymentEndDate(e.target.value)}

                        className="flex-1 min-w-0 h-8 sm:h-9 px-2 sm:px-3 rounded-lg sm:rounded-xl border border-gray-200 text-[10px] sm:text-xs text-gray-700 focus:outline-none focus:border-blue-500 bg-white shadow-sm"

                        title="End Date"

                      />

                    </div>



                    {/* Row 2: All 3 Filter Controls in a Single Line */}

                    <div className="flex items-center gap-1.5 sm:gap-2 w-full">

                      <select

                        value={paymentHostelFilter}

                        onChange={(e) => setPaymentHostelFilter(e.target.value)}

                        className="h-8 sm:h-9 px-2 sm:px-3 rounded-lg sm:rounded-xl border border-gray-200 text-[10px] sm:text-xs focus:outline-none focus:border-blue-500 bg-white shrink-0 max-w-[105px] sm:max-w-[140px] truncate shadow-sm font-medium"

                      >

                        <option value="all">All Hostels</option>

                        {hostels.map(h => (

                          <option key={h._id || h.name} value={h.name.toUpperCase()}>{h.name}</option>

                        ))}

                      </select>



                      <div className="relative flex-1 min-w-0">

                        <svg className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-400 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>

                        <input

                          type="text"

                          placeholder="Search Reg ID / UTR..."

                          value={paymentSearch}

                          onChange={(e) => setPaymentSearch(e.target.value)}

                          className="w-full h-8 sm:h-9 pl-7 sm:pl-8 pr-2 sm:pr-3 rounded-lg sm:rounded-xl border border-gray-200 text-[10px] sm:text-xs focus:outline-none focus:border-blue-500 shadow-sm truncate"

                        />

                      </div>



                      <select

                        value={paymentStatusFilter}

                        onChange={(e) => setPaymentStatusFilter(e.target.value)}

                        className="h-8 sm:h-9 px-2 sm:px-3 rounded-lg sm:rounded-xl border border-gray-200 text-[10px] sm:text-xs focus:outline-none focus:border-blue-500 bg-white shrink-0 max-w-[95px] sm:max-w-[120px] shadow-sm font-medium"

                      >

                        <option value="all">All Status</option>

                        <option value="pending">Pending</option>

                        <option value="verified">Verified</option>

                        <option value="rejected">Rejected</option>

                        <option value="flagged">Flagged</option>

                      </select>

                    </div>

                  </div>



                  <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden font-outfit">

                    <div className="overflow-x-auto">

                      <table className="w-full text-left text-sm border-collapse">

                        <thead className="bg-gray-50/50 border-b border-gray-100 text-[9px] sm:text-[11px] font-bold text-gray-500">

                          <tr>

                            <th className="px-2 py-2.5 sm:py-3 min-w-[100px] text-center whitespace-nowrap">Student Name</th>

                            <th className="px-2 py-2.5 sm:py-3 text-center whitespace-nowrap">ERP ID</th>

                            <th className="px-2 py-2.5 sm:py-3 text-center whitespace-nowrap">Hostel Name</th>

                            <th className="px-2 py-2.5 sm:py-3 text-center whitespace-nowrap">Room No.</th>

                            <th className="px-2 py-2.5 sm:py-3 text-center whitespace-nowrap">UTR & Source</th>

                            <th className="px-2 py-2.5 sm:py-3 text-center whitespace-nowrap">Amount</th>

                            <th className="px-2 py-2.5 sm:py-3 text-center whitespace-nowrap">Date</th>

                            <th className="px-2 py-2.5 sm:py-3 text-center whitespace-nowrap">Status</th>

                            <th className="px-2 py-2.5 sm:py-3 text-center whitespace-nowrap">Verify / Unverify</th>

                          </tr>

                        </thead>

                        <tbody className="divide-y divide-gray-50">

                          {paymentsLoading ? (

                            <tr key="loading-payments">

                              <td colSpan={9} className="py-20 text-center text-secondary">Loading transactions...</td>

                            </tr>

                          ) : payments.length === 0 ? (

                            <tr key="empty-payments">

                              <td colSpan={9} className="py-20 text-center text-secondary">No payment claims found...</td>

                            </tr>

                          ) : payments.filter(p => {

                            if (paymentStatusFilter !== 'all' && p.status !== paymentStatusFilter) return false;

                            if (paymentHostelFilter !== 'all' && p.studentId?.hostelName !== paymentHostelFilter) return false;

                            if (paymentStartDate && new Date(p.createdAt) < new Date(paymentStartDate)) return false;

                            if (paymentEndDate) {

                              const end = new Date(paymentEndDate);

                              end.setHours(23, 59, 59, 999);

                              if (new Date(p.createdAt) > end) return false;

                            }

                            if (paymentSearch) {

                              const term = paymentSearch.toLowerCase();

                              const matchReg = p.registrationId?.toLowerCase().includes(term);

                              const matchUtr = p.utrNumber?.toLowerCase().includes(term);

                              if (!matchReg && !matchUtr) return false;

                            }

                            return true;

                          }).length === 0 ? (

                            <tr>

                              <td colSpan={9} className="py-20 text-center text-secondary">

                                No payment claims match the selected filters.

                              </td>

                            </tr>

                          ) : (

                            payments

                              .filter(p => {

                                if (paymentStatusFilter !== 'all' && p.status !== paymentStatusFilter) return false;

                                if (paymentHostelFilter !== 'all' && p.studentId?.hostelName !== paymentHostelFilter) return false;

                                if (paymentStartDate && new Date(p.createdAt) < new Date(paymentStartDate)) return false;

                                if (paymentEndDate) {

                                  const end = new Date(paymentEndDate);

                                  end.setHours(23, 59, 59, 999);

                                  if (new Date(p.createdAt) > end) return false;

                                }

                                if (paymentSearch) {

                                  const term = paymentSearch.toLowerCase();

                                  const matchReg = p.registrationId?.toLowerCase().includes(term);

                                  const matchUtr = p.utrNumber?.toLowerCase().includes(term);

                                  if (!matchReg && !matchUtr) return false;

                                }

                                return true;

                              })

                              .map((p, pIdx) => (

                              <tr key={p._id || p.id || p.utrNumber || `payment-${pIdx}`} className="hover:bg-gray-50/50 transition-colors group">

                                <td className="px-2 py-4 min-w-[120px] text-center">

                                  <div className="flex flex-col leading-tight items-center">

                                    <span 

                                      className="font-bold text-gray-900 group-hover:text-blue-600 hover:underline cursor-pointer transition-colors uppercase text-[10px]"

                                      onClick={async () => {

                                        const derivedId = typeof p.studentId === 'string' ? p.studentId : (p.studentId?._id || p.studentId?.id || p.registrationId || "unknown_id");

                                        let fullStudent = students.find((s: any) => s.id === derivedId || s._id === derivedId);

                                        

                                        if (!fullStudent && p.registrationId) {

                                            fullStudent = students.find((s: any) => s.registrationId === p.registrationId);

                                        }

                                        

                                        if (!fullStudent && typeof p.studentId === 'object' && p.studentId?.name) {

                                            fullStudent = students.find((s: any) => s.name === p.studentId.name && s.roomNumber === p.studentId.roomNumber);

                                        }



                                        if (fullStudent) {

                                          setSelectedStudent(fullStudent);

                                        } else {

                                          try {

                                            const searchParam = p.registrationId || derivedId;

                                            const res = await fetch(`/api/students?search=${encodeURIComponent(searchParam)}`);

                                            const data = await res.json();

                                            if (data.students && data.students.length > 0) {

                                              const s = data.students[0];

                                              setSelectedStudent({

                                                id: s._id,

                                                name: s.name,

                                                email: s.email,

                                                phoneNumber: s.phoneNumber,

                                                hostelName: s.hostelName,

                                                roomNumber: s.room_number || s.roomNumber,

                                                profilePicture: s.profilePicture,

                                                dob: s.dob,

                                                category: s.category,

                                                fatherName: s.fatherName,

                                                fatherNumber: s.fatherNumber,

                                                motherName: s.motherName,

                                                motherNumber: s.motherNumber,

                                                homePinCode: s.homePinCode,

                                                erpInformation: s.erpInformation,

                                                joiningDate: s.joiningDate,

                                                branch: s.branch,

                                                collegeName: s.collegeName,

                                                year: s.year,

                                                semester: s.semester,

                                                section: s.section,

                                                floorNumber: s.floorNumber,

                                                localGuardianAddress: s.localGuardianAddress,

                                                localGuardianPhoneNumber: s.localGuardianPhoneNumber,

                                                homeState: s.homeState,

                                                studentStatus: s.studentStatus || "in",

                                                registrationId: s.registrationId,

                                                isProfileLocked: s.isProfileLocked || false,

                                                deviceId: s.deviceId,

                                                webAuthnCredentials: s.webAuthnCredentials || [],

                                                deviceResetCount: s.deviceResetCount || 0,

                                                deviceHistory: s.deviceHistory || [],

                                                attendanceMode: s.attendanceMode || "default",

                                                outingType: s.outingType,

                                                permissions: [],

                                                gender: s.gender || "",

                                                dynamicFields: s.dynamicFields || {}

                                              });

                                              return;

                                            }

                                          } catch (e) {

                                            console.error("Failed to dynamically fetch student profile", e);

                                          }



                                          // Ultimate fallback

                                          setSelectedStudent({

                                            id: derivedId,

                                            name: typeof p.studentId === 'string' ? p.studentId : (p.studentId?.name || "Unknown"),

                                            email: p.studentId?.email || "",

                                            phoneNumber: p.studentId?.phoneNumber || "",

                                            hostelName: p.studentId?.hostelName || "",

                                            roomNumber: p.studentId?.roomNumber || "",

                                            registrationId: p.registrationId,

                                            permissions: []

                                          } as any);

                                        }

                                      }}

                                    >

                                      {p.studentId?.name || "Unknown"}

                                    </span>

                                  </div>

                                </td>

                                <td className="px-2 py-4 text-center">

                                  <span className="text-[9px] text-gray-700 font-bold">{p.registrationId}</span>

                                </td>

                                <td className="px-2 py-4 text-center">

                                  <span className="text-[9px] text-gray-700 font-bold uppercase">{p.studentId?.hostelName || "N/A"}</span>

                                </td>

                                <td className="px-2 py-4 text-center">

                                  <span className="text-[9px] text-gray-700 font-bold uppercase">{p.studentId?.roomNumber || "N/A"}</span>

                                </td>

                                <td className="px-2 py-4 text-center">

                                  <div className="flex flex-col items-center">

                                    <span className="font-mono text-[10px] font-bold text-gray-800">{p.utrNumber}</span>

                                    <span className="text-[9px] text-blue-600 font-black uppercase tracking-tight">{p.paymentSource}</span>

                                  </div>

                                </td>

                                <td className="px-2 py-4 text-center">

                                  <span className="font-black text-gray-900 text-[10px]">₹{p.amount}</span>

                                </td>

                                <td className="px-2 py-4 text-center">

                                  <span className="text-[9px] font-medium text-gray-600">

                                    {p.createdAt ? formatDateDDMMYYYY(p.createdAt) : "N/A"}

                                  </span>

                                </td>

                                <td className="px-2 py-4 text-center">

                                  <span className={`px-2 py-0.5 rounded-full text-[7px] font-black uppercase tracking-widest ${p.status === 'verified' ? 'bg-green-100 text-green-700' :

                                    p.status === 'rejected' ? 'bg-red-100 text-red-700' :

                                      p.status === 'flagged' ? 'bg-orange-100 text-orange-700' :

                                        'bg-yellow-100 text-yellow-700'

                                    }`}>

                                    {p.status}

                                  </span>

                                  {p.reconciledViaCSV && (

                                    <div className="text-[7px] text-green-600 font-bold mt-1 uppercase">Reconciled via Bank</div>

                                  )}

                                </td>

                                <td className="px-2 py-4 text-center">

                                  <div className="flex flex-col items-center gap-2 text-[10px]">

                                    <div className="flex justify-center gap-2">

                                      {p.status !== 'verified' && (

                                        <button

                                          onClick={() => handleManualPaymentAction(p._id, 'verified')}

                                          className="px-2.5 py-1.5 bg-green-50 text-green-600 rounded-lg hover:bg-green-100 font-bold transition-all"

                                        >

                                          Verify

                                        </button>

                                      )}

                                      {p.status === 'pending' && (

                                        <button

                                          onClick={() => handleManualPaymentAction(p._id, 'rejected')}

                                          className="px-2.5 py-1.5 bg-red-50 text-red-600 rounded-lg hover:bg-red-100 font-bold transition-all"

                                        >

                                          Reject

                                        </button>

                                      )}

                                      {p.status === 'verified' && (

                                        <button

                                          onClick={() => handleManualPaymentAction(p._id, 'pending')}

                                          className="px-2.5 py-1.5 bg-orange-50 text-orange-600 rounded-lg hover:bg-orange-100 font-bold transition-all"

                                        >

                                          Unverify

                                        </button>

                                      )}

                                    </div>

                                    {p.screenshot && (

                                      <a href={p.screenshot} target="_blank" rel="noopener noreferrer" className="text-[9px] font-bold text-blue-600 hover:underline uppercase flex items-center gap-1">

                                        <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" /></svg>

                                        View Proof

                                      </a>

                                    )}

                                  </div>

                                </td>

                              </tr>

                              ))

                            )}

                          </tbody>

                        </table>

                      </div>

                    </div>

                  </div>
  );
}
