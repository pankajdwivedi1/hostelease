"use client";

import React from "react";
import { formatDateDDMMYYYY } from "@/lib/dateFormat";

export interface StudentFeeDetailsModalProps {
  isOpen: boolean;
  onClose: () => void;
  setShowPaymentModal: (val: boolean) => void;
  isParentView?: boolean;
  paymentHistory?: any[];
  handleDeletePayment?: (id: string) => void;
  studentProfile?: any;
}

export default function StudentFeeDetailsModal({
  isOpen,
  onClose,
  setShowPaymentModal,
  isParentView,
  paymentHistory,
  handleDeletePayment,
  studentProfile,
}: StudentFeeDetailsModalProps) {
  if (!isOpen) return null;

  return (
                                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-in fade-in">
                                    <div className="bg-white rounded-2xl w-full max-w-4xl max-h-[85vh] overflow-hidden shadow-2xl flex flex-col font-outfit">
                                        <div className="p-4 border-b border-gray-100 flex items-center justify-between bg-gray-50/30">
                                            <h3 className="ui-page-title font-bold text-gray-900 uppercase tracking-widest">Hostel/Mess Fee Details</h3>
                                            <div className="flex items-center gap-2">
                                                {!isParentView && (
                                                    <button 
                                                        onClick={() => {
                                                            onClose();
                                                            setShowPaymentModal(true);
                                                        }}
                                                        className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-bold uppercase tracking-widest transition-all active:scale-95 shadow-md shadow-blue-200 flex items-center gap-2"
                                                    >
                                                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" /></svg>
                                                        Add
                                                    </button>
                                                )}
                                                <button
                                                    onClick={() => onClose()}
                                                    className="p-2 hover:bg-gray-200 rounded-full transition-colors"
                                                >
                                                    <svg className="w-5 h-5 text-gray-500" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
                                                </button>
                                            </div>
                                        </div>
                                        <div className="overflow-x-auto overflow-y-auto p-4">
                                            <table className="w-full text-left text-sm border-collapse">
                                                <thead className="bg-gray-50/50 border-b border-gray-100 text-[10px] font-black uppercase tracking-widest text-secondary">
                                                    <tr>
                                                        <th className="px-2 py-4 text-center leading-tight">Student<br />Name</th>
                                                        <th className="px-2 py-4 text-center leading-tight">ERP ID</th>
                                                        <th className="px-2 py-4 text-center leading-tight">Hostel<br />Name</th>
                                                        <th className="px-2 py-4 text-center leading-tight">Room No.</th>
                                                        <th className="px-2 py-4 text-center leading-tight">UTR &<br />Source</th>
                                                        <th className="px-2 py-4 text-center leading-tight">Amount</th>
                                                        <th className="px-2 py-4 text-center leading-tight">Date</th>
                                                        <th className="px-2 py-4 text-center leading-tight">Status</th>
                                                        <th className="px-2 py-4 text-center leading-tight">Verify/<br />Unverify</th>
                                                    </tr>
                                                </thead>
                                                <tbody className="divide-y divide-gray-50">
                                                    {!paymentHistory || paymentHistory.length === 0 ? (
                                                        <tr>
                                                            <td colSpan={9} className="py-20 text-center text-secondary">No payment claims found...</td>
                                                        </tr>
                                                    ) : (
                                                        paymentHistory.map((p) => (
                                                            <tr key={p._id} className="hover:bg-gray-50/50 transition-colors group">
                                                                <td className="px-2 py-4 min-w-[120px] text-center">
                                                                    <div className="flex flex-col leading-tight items-center">
                                                                        <span className="font-bold text-gray-900 group-hover:text-blue-600 transition-colors uppercase text-[9px]">{studentProfile?.name || "Unknown"}</span>
                                                                    </div>
                                                                </td>
                                                                <td className="px-2 py-4 text-center">
                                                                    <span className="text-[9px] text-gray-700 font-bold">{p.registrationId}</span>
                                                                </td>
                                                                <td className="px-2 py-4 text-center">
                                                                    <span className="text-[9px] text-gray-700 font-bold uppercase">{studentProfile?.hostelName || "N/A"}</span>
                                                                </td>
                                                                <td className="px-2 py-4 text-center">
                                                                    <span className="text-[9px] text-gray-700 font-bold uppercase">{studentProfile?.roomNumber || "N/A"}</span>
                                                                </td>
                                                                <td className="px-2 py-4 text-center">
                                                                    <div className="flex flex-col items-center">
                                                                        <span className="font-mono text-[8px] font-bold text-gray-800">{p.utrNumber}</span>
                                                                        <span className="text-[8px] text-blue-600 font-black uppercase tracking-tight">{p.paymentSource}</span>
                                                                    </div>
                                                                </td>
                                                                <td className="px-2 py-4 text-center">
                                                                    <span className="font-black text-gray-900 text-[9px]">₹{p.amount}</span>
                                                                </td>
                                                                <td className="px-2 py-4 text-center">
                                                                    <span className="text-[8px] text-gray-500 font-bold">{formatDateDDMMYYYY(p.createdAt)}</span>
                                                                </td>
                                                                <td className="px-2 py-4 text-center">
                                                                    <span className={`inline-flex items-center px-2 py-0.5 rounded-md text-[8px] font-black uppercase tracking-widest ${
                                                                        p.status === 'verified' ? 'bg-green-100 text-green-700' :
                                                                        p.status === 'rejected' ? 'bg-red-100 text-red-700' :
                                                                        p.status === 'flagged' ? 'bg-yellow-100 text-yellow-700' :
                                                                        'bg-blue-100 text-blue-700'
                                                                    }`}>
                                                                        {p.status}
                                                                    </span>
                                                                </td>
                                                                <td className="px-2 py-4 text-center">
                                                                    {p.status === 'pending' ? (
                                                                        <button
                                                                            onClick={() => handleDeletePayment(p._id)}
                                                                            className="px-2 py-1 bg-red-50 text-red-600 hover:bg-red-100 rounded text-[8px] font-black uppercase tracking-widest transition-colors"
                                                                        >
                                                                            Delete
                                                                        </button>
                                                                    ) : (
                                                                        <span className="text-[9px] text-gray-400 font-bold uppercase tracking-widest">Locked</span>
                                                                    )}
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
