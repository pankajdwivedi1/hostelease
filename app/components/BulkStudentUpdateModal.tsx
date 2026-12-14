"use client";

import React from "react";
import { isOgiTenantSession } from "@/lib/adminConstants";

interface BulkStudentUpdateModalProps {
  isOpen: boolean;
  onClose: () => void;
  bulkStudentsEditList: any[];
  setBulkStudentsEditList: React.Dispatch<React.SetStateAction<any[]>>;
  hostelsConfig: any[];
  bulkFillColumn: string;
  setBulkFillColumn: (col: string) => void;
  bulkFillValue: string;
  setBulkFillValue: (val: string) => void;
  exportBulkStudentsToExcel: () => void;
  handleBulkStudentsExcelUpload: (e: React.ChangeEvent<HTMLInputElement>) => void;
  handleBulkUpdateStudents: (e: React.FormEvent) => void;
  isBulkUpdating: boolean;
  formBuilderFields?: any[];
}

export default function BulkStudentUpdateModal({
  isOpen,
  onClose,
  bulkStudentsEditList,
  setBulkStudentsEditList,
  hostelsConfig,
  bulkFillColumn,
  setBulkFillColumn,
  bulkFillValue,
  setBulkFillValue,
  exportBulkStudentsToExcel,
  handleBulkStudentsExcelUpload,
  handleBulkUpdateStudents,
  isBulkUpdating,
  formBuilderFields = [],
}: BulkStudentUpdateModalProps) {
  if (!isOpen) return null;

  const getFieldOptions = (fieldId: string, defaultOptions?: string[]) => {
    const cfg = Array.isArray(formBuilderFields)
      ? formBuilderFields.find((f: any) => f.id === fieldId)
      : null;
    if (cfg && Array.isArray(cfg.options) && cfg.options.length > 0) {
      return cfg.options;
    }
    return defaultOptions;
  };

  const collegeFieldCfg = Array.isArray(formBuilderFields)
    ? formBuilderFields.find((f: any) => f.id === "collegeName")
    : null;
  const studentColleges = Array.from(
    new Set(
      (bulkStudentsEditList || [])
        .map((s: any) => String(s?.collegeName || "").trim())
        .filter(Boolean)
    )
  );
  const configuredCollegeOptions =
    collegeFieldCfg && Array.isArray(collegeFieldCfg.options) && collegeFieldCfg.options.length > 0
      ? collegeFieldCfg.options
      : isOgiTenantSession()
        ? ["OIST", "OCT", "OCP", "OPM", "OIPR"]
        : [];
  const dynamicCollegeOptions = Array.from(
    new Set([...configuredCollegeOptions, ...studentColleges])
  );
  const useCollegeDropdown =
    dynamicCollegeOptions.length > 0 && collegeFieldCfg?.type !== "text";


          const updateableFields = [

            { id: "name", label: "Full Name", type: "text" },

            { id: "phoneNumber", label: "Phone Number", type: "tel" },

            { id: "email", label: "Email Address", type: "email" },

            { id: "gender", label: "GENDER", type: "select", options: ["MALE", "FEMALE", "TRANSGENDER"] },

            { id: "dob", label: "Date of Birth", type: "date" },

            { id: "category", label: "Social Category", type: "select", options: ["GENERAL", "SC", "ST", "OBC"] },

            { id: "erpId", label: "ERP ID", type: "text" },

            { id: "collegeName", label: "College Name", type: useCollegeDropdown ? "select" : "text", ...(useCollegeDropdown ? { options: dynamicCollegeOptions } : {}) },

            { id: "branch", label: "Branch", type: "select", options: getFieldOptions("branch", ["CS", "AIML", "DS", "ME", "CE", "EC", "IT", "EX", "MCA", "B PHARMA", "D PHARMA", "MBA", "MTECH", "M PHARMA", "CSBS", "CYBER SECURITY"]) },

            { id: "year", label: "Current Year", type: "select", options: getFieldOptions("year", ["1ST YEAR", "2ND YEAR", "3RD YEAR", "4TH YEAR"]) },

            { id: "semester", label: "Semester", type: "select", options: getFieldOptions("semester", ["1ST SEM", "2ND SEM", "3RD SEM", "4TH SEM", "5TH SEM", "6TH SEM", "7TH SEM", "8TH SEM"]) },

            { id: "section", label: "Section", type: "select", options: getFieldOptions("section", ["A", "B", "C", "D", "E", "F"]) },

            { id: "fatherName", label: "Father's Name", type: "text" },

            { id: "fatherNumber", label: "Father's Phone No", type: "tel" },

            { id: "motherName", label: "Mother's Name", type: "text" },

            { id: "motherNumber", label: "Mother's Phone No", type: "tel" },

            { id: "localGuardianAddress", label: "Local Guardian Address", type: "text" },

            { id: "localGuardianPhoneNumber", label: "Local Guardian Phone", type: "tel" },

            { id: "homeState", label: "Home State", type: "select", options: ["ANDHRA PRADESH", "ARUNACHAL PRADESH", "ASSAM", "BIHAR", "CHHATTISGARH", "GOA", "GUJARAT", "HARYANA", "HIMACHAL PRADESH", "JAMMU & KASHMIR", "JHARKHAND", "KARNATAKA", "KERALA", "MADHYA PRADESH", "MAHARASHTRA", "MANIPUR", "MEGHALAYA", "MIZORAM", "NAGALAND", "ODISHA", "PUNJAB", "RAJASTHAN", "SIKKIM", "TAMIL NADU", "TELANGANA", "TRIPURA", "UTTAR PRADESH", "UTTARAKHAND", "WEST BENGAL"] },

            { id: "permanentAddress", label: "Permanent Address", type: "text" },

            { id: "hostelName", label: "Hostel Name", type: "select", options: hostelsConfig.map(h => h.name.toUpperCase()) },

            { id: "floorNumber", label: "Floor Number", type: "select", options: ["GND FLOOR", "1ST FLOOR", "2ND FLOOR", "3RD FLOOR"] },

            { id: "roomNumber", label: "Room Number", type: "text" },

            { id: "joiningDate", label: "Joining Date", type: "date" },

            { id: "studentStatus", label: "Student Status", type: "select", options: ["in", "out", "leave"] },

          ];



          const updateStudentField = (id: string, field: string, val: string) => {

            setBulkStudentsEditList(prev => prev.map(s => {

              if ((s.id || s._id) === id) {

                return { ...s, [field]: val };

              }

              return s;

            }));

          };



          const applyBulkFill = () => {

            if (!bulkFillColumn || bulkFillValue === undefined) return;

            setBulkStudentsEditList(prev => prev.map(s => ({

              ...s,

              [bulkFillColumn]: bulkFillValue

            })));

            setBulkFillValue("");

          };



          return (

            <div className="fixed inset-0 z-[100] bg-black/70 backdrop-blur-sm flex items-start justify-center overflow-y-auto p-2 sm:p-4">

              <div className="bg-white w-full min-h-[95vh] sm:min-h-[90vh] rounded-2xl sm:rounded-[28px] max-w-[98vw] sm:max-w-[95vw] shadow-2xl flex flex-col my-4">



                {/* Header */}

                <div className="flex items-center justify-between px-4 py-3 sm:px-6 sm:py-5 border-b border-slate-100 bg-gradient-to-r from-violet-600 to-indigo-600 rounded-t-2xl sm:rounded-t-[28px]">

                  <div>

                    <h2 className="text-sm sm:text-lg font-black text-white uppercase tracking-tight flex items-center gap-2">

                      ✏️ Spreadsheet Bulk Student Editor

                    </h2>

                    <p className="text-[9px] sm:text-xs text-violet-200 font-semibold mt-0.5">

                      Editing {bulkStudentsEditList.length} selected students. Edit values directly in any cell below.

                    </p>

                  </div>

                  <button

                    type="button"

                    onClick={() => onClose()}

                    className="w-7 h-7 sm:w-9 sm:h-9 rounded-full bg-white/20 hover:bg-white/30 flex items-center justify-center transition-colors text-white"

                  >

                    <svg className="w-4 h-4 sm:w-5 sm:h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">

                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M6 18L18 6M6 6l12 12" />

                    </svg>

                  </button>

                </div>



                {/* Bulk Fill Toolbar */}

                <div className="px-4 py-3 sm:px-6 sm:py-4 border-b border-slate-100 bg-slate-50/50">

                  <div className="flex flex-col md:flex-row items-start md:items-center gap-3 p-3 sm:p-4 bg-white border border-slate-200 rounded-xl sm:rounded-2xl shadow-sm">

                    <div className="flex items-center gap-2">

                      <span className="p-1.5 bg-violet-100 text-violet-700 rounded-lg text-xs">⚡</span>

                      <p className="text-[9px] sm:text-[10px] font-black text-slate-500 uppercase tracking-widest whitespace-nowrap">Auto-Fill Tool:</p>

                    </div>

                    <div className="flex flex-wrap items-center gap-2 sm:gap-3 w-full md:w-auto">

                      <select

                        value={bulkFillColumn}

                        onChange={(e) => {

                          setBulkFillColumn(e.target.value);

                          setBulkFillValue("");

                        }}

                        className="p-1.5 sm:p-2 border border-slate-200 rounded-xl text-[10px] sm:text-xs font-bold focus:border-violet-500 outline-none bg-white min-w-[140px] sm:min-w-[180px] shadow-sm cursor-pointer"

                      >

                        <option value="">Select Column to Fill...</option>

                        {updateableFields.map(f => (

                          <option key={f.id} value={f.id}>{f.label}</option>

                        ))}

                      </select>

                      

                      {bulkFillColumn && (() => {

                        const targetField = updateableFields.find(f => f.id === bulkFillColumn);

                        if (!targetField) return null;

                        

                        return (

                          <div className="flex items-center gap-1.5 sm:gap-2 flex-1 md:flex-initial">

                            {targetField.type === "select" ? (

                              <select

                                value={bulkFillValue}

                                onChange={(e) => setBulkFillValue(e.target.value)}

                                className="p-1.5 sm:p-2 border border-slate-200 rounded-xl text-[10px] sm:text-xs font-bold focus:border-violet-500 outline-none bg-white min-w-[140px] sm:min-w-[180px] shadow-sm cursor-pointer"

                              >

                                <option value="">Select value...</option>

                                {(targetField.options || []).map((opt: string) => (

                                  <option key={opt} value={opt}>{opt}</option>

                                ))}

                              </select>

                            ) : (

                              <input

                                type={targetField.type}

                                value={bulkFillValue}

                                onChange={(e) => setBulkFillValue(e.target.value)}

                                placeholder={`Enter value for all rows`}

                                className="p-1.5 sm:p-2 border border-slate-200 rounded-xl text-[10px] sm:text-xs font-bold focus:border-violet-500 outline-none bg-white min-w-[140px] sm:min-w-[180px] shadow-sm placeholder-slate-400"

                              />

                            )}

                            <button

                              type="button"

                              onClick={applyBulkFill}

                              className="px-3 py-1.5 sm:px-4 sm:py-2 bg-violet-600 hover:bg-violet-700 text-white rounded-lg sm:rounded-xl text-[10px] sm:text-xs font-black uppercase tracking-widest transition-all shadow-md shadow-violet-100 whitespace-nowrap active:scale-95"

                            >

                              Apply to All Rows

                            </button>

                          </div>

                        );

                      })()}

                    </div>

                  </div>

                </div>



                <form onSubmit={handleBulkUpdateStudents} className="flex flex-col flex-1">



                  {/* Spreadsheet Grid Container */}

                  <div className="flex-1 p-3 sm:p-6">

                    <div className="border border-slate-200 rounded-2xl overflow-hidden shadow-sm bg-white">

                      <div className="overflow-x-auto overflow-y-auto max-h-[45vh] sm:max-h-[55vh] custom-scrollbar">

                        <table className="w-full border-collapse text-left table-fixed">

                          <thead>

                            <tr className="bg-slate-100 border-b border-slate-200 sticky top-0 z-20">

                              <th className="w-8 sm:w-12 border-r border-slate-200 text-center text-[8px] sm:text-[10px] font-black uppercase text-slate-500 tracking-wider p-1.5 sm:p-2 sticky left-0 bg-slate-100 z-30">#</th>

                              <th className="w-[120px] sm:w-[180px] border-r border-slate-200 text-[8px] sm:text-[10px] font-black uppercase text-slate-500 tracking-wider p-1.5 sm:p-2 sticky left-8 sm:left-12 bg-slate-100 z-30 shadow-[2px_0_5px_rgba(0,0,0,0.05)]">Full Name</th>

                              

                              {/* Headers of other editable columns */}

                              <th className="w-[110px] sm:w-[140px] border-r border-slate-200 text-[8px] sm:text-[10px] font-black uppercase text-slate-500 tracking-wider p-1.5 sm:p-2">Phone Number</th>

                              <th className="w-[140px] sm:w-[180px] border-r border-slate-200 text-[8px] sm:text-[10px] font-black uppercase text-slate-500 tracking-wider p-1.5 sm:p-2">Email Address</th>

                              <th className="w-[85px] sm:w-[105px] border-r border-slate-200 text-[8px] sm:text-[10px] font-black uppercase text-slate-500 tracking-wider p-1.5 sm:p-2">GENDER</th>

                              <th className="w-[110px] sm:w-[130px] border-r border-slate-200 text-[8px] sm:text-[10px] font-black uppercase text-slate-500 tracking-wider p-1.5 sm:p-2">Date of Birth</th>

                              <th className="w-[100px] sm:w-[120px] border-r border-slate-200 text-[8px] sm:text-[10px] font-black uppercase text-slate-500 tracking-wider p-1.5 sm:p-2">Social Category</th>

                              <th className="w-[90px] sm:w-[120px] border-r border-slate-200 text-[8px] sm:text-[10px] font-black uppercase text-slate-500 tracking-wider p-1.5 sm:p-2">ERP ID</th>

                              <th className="w-[100px] sm:w-[120px] border-r border-slate-200 text-[8px] sm:text-[10px] font-black uppercase text-slate-500 tracking-wider p-1.5 sm:p-2">College Name</th>

                              <th className="w-[110px] sm:w-[140px] border-r border-slate-200 text-[8px] sm:text-[10px] font-black uppercase text-slate-500 tracking-wider p-1.5 sm:p-2">Branch</th>

                              <th className="w-[95px] sm:w-[120px] border-r border-slate-200 text-[8px] sm:text-[10px] font-black uppercase text-slate-500 tracking-wider p-1.5 sm:p-2">Current Year</th>

                              <th className="w-[95px] sm:w-[120px] border-r border-slate-200 text-[8px] sm:text-[10px] font-black uppercase text-slate-500 tracking-wider p-1.5 sm:p-2">Semester</th>

                              <th className="w-[80px] sm:w-[100px] border-r border-slate-200 text-[8px] sm:text-[10px] font-black uppercase text-slate-500 tracking-wider p-1.5 sm:p-2">Section</th>

                              <th className="w-[120px] sm:w-[150px] border-r border-slate-200 text-[8px] sm:text-[10px] font-black uppercase text-slate-500 tracking-wider p-1.5 sm:p-2">Father's Name</th>

                              <th className="w-[110px] sm:w-[130px] border-r border-slate-200 text-[8px] sm:text-[10px] font-black uppercase text-slate-500 tracking-wider p-1.5 sm:p-2">Father's Phone No</th>

                              <th className="w-[120px] sm:w-[150px] border-r border-slate-200 text-[8px] sm:text-[10px] font-black uppercase text-slate-500 tracking-wider p-1.5 sm:p-2">Mother's Name</th>

                              <th className="w-[110px] sm:w-[130px] border-r border-slate-200 text-[8px] sm:text-[10px] font-black uppercase text-slate-500 tracking-wider p-1.5 sm:p-2">Mother's Phone No</th>

                              <th className="w-[150px] sm:w-[190px] border-r border-slate-200 text-[8px] sm:text-[10px] font-black uppercase text-slate-500 tracking-wider p-1.5 sm:p-2">Local Guardian Address</th>

                              <th className="w-[110px] sm:w-[130px] border-r border-slate-200 text-[8px] sm:text-[10px] font-black uppercase text-slate-500 tracking-wider p-1.5 sm:p-2">Local Guardian Phone</th>

                              <th className="w-[130px] sm:w-[160px] border-r border-slate-200 text-[8px] sm:text-[10px] font-black uppercase text-slate-500 tracking-wider p-1.5 sm:p-2">Home State</th>

                              <th className="w-[180px] sm:w-[240px] border-r border-slate-200 text-[8px] sm:text-[10px] font-black uppercase text-slate-500 tracking-wider p-1.5 sm:p-2">Permanent Address</th>

                              <th className="w-[110px] sm:w-[150px] border-r border-slate-200 text-[8px] sm:text-[10px] font-black uppercase text-slate-500 tracking-wider p-1.5 sm:p-2">Hostel Name</th>

                              <th className="w-[100px] sm:w-[120px] border-r border-slate-200 text-[8px] sm:text-[10px] font-black uppercase text-slate-500 tracking-wider p-1.5 sm:p-2">Floor Number</th>

                              <th className="w-[80px] sm:w-[100px] border-r border-slate-200 text-[8px] sm:text-[10px] font-black uppercase text-slate-500 tracking-wider p-1.5 sm:p-2">Room Number</th>

                              <th className="w-[110px] sm:w-[130px] border-r border-slate-200 text-[8px] sm:text-[10px] font-black uppercase text-slate-500 tracking-wider p-1.5 sm:p-2">Joining Date</th>

                              <th className="w-[80px] sm:w-[100px] border-slate-200 text-[8px] sm:text-[10px] font-black uppercase text-slate-500 tracking-wider p-1.5 sm:p-2">Status</th>

                            </tr>

                          </thead>

                          <tbody className="divide-y divide-slate-200">

                            {bulkStudentsEditList.map((student, i) => {

                              const sId = student.id || student._id;

                              return (

                                <tr key={sId} className="hover:bg-slate-50/50 transition-colors">

                                  <td className="border-r border-slate-200 text-center text-[10px] sm:text-xs font-bold text-slate-400 p-1 sm:p-2 sticky left-0 bg-white group-hover/card:bg-slate-50 z-10">{i + 1}</td>

                                  

                                  {/* Sticky Student Name Input Column */}

                                  <td className="border-r border-slate-200 p-1 sm:p-1.5 sticky left-8 sm:left-12 bg-white group-hover/card:bg-slate-50 z-10 shadow-[2px_0_5px_rgba(0,0,0,0.05)]">

                                    <input

                                      type="text"

                                      value={student.name || ""}

                                      onChange={(e) => updateStudentField(sId, "name", e.target.value)}

                                      className="w-full h-7 sm:h-8 px-1 sm:px-2 border-0 bg-transparent text-[10px] sm:text-xs font-black focus:bg-violet-50/50 focus:ring-1 focus:ring-violet-400 outline-none rounded text-slate-800 uppercase"

                                    />

                                  </td>



                                  {/* Phone Number */}

                                  <td className="border-r border-slate-200 p-1 sm:p-1.5">

                                    <input

                                      type="tel"

                                      value={student.phoneNumber || ""}

                                      onChange={(e) => updateStudentField(sId, "phoneNumber", e.target.value)}

                                      className="w-full h-7 sm:h-8 px-1 sm:px-2 border-0 bg-transparent text-[10px] sm:text-xs font-bold focus:bg-violet-50/50 focus:ring-1 focus:ring-violet-400 outline-none rounded text-slate-800"

                                    />

                                  </td>



                                  {/* Email Address */}

                                  <td className="border-r border-slate-200 p-1 sm:p-1.5">

                                    <input

                                      type="email"

                                      value={student.email || ""}

                                      onChange={(e) => updateStudentField(sId, "email", e.target.value)}

                                      className="w-full h-7 sm:h-8 px-1 sm:px-2 border-0 bg-transparent text-[10px] sm:text-xs font-semibold focus:bg-violet-50/50 focus:ring-1 focus:ring-violet-400 outline-none rounded text-slate-800"

                                    />

                                  </td>



                                  {/* GENDER */}

                                  <td className="border-r border-slate-200 p-1 sm:p-1.5">

                                    <select

                                      value={student.gender || ""}

                                      onChange={(e) => updateStudentField(sId, "gender", e.target.value)}

                                      className="w-full h-7 sm:h-8 px-1 sm:px-1.5 border-0 bg-transparent text-[10px] sm:text-xs font-bold focus:bg-violet-50/50 focus:ring-1 focus:ring-violet-400 outline-none rounded cursor-pointer text-slate-800"

                                    >

                                      <option value="">Select Gender</option>

                                      <option value="MALE">MALE</option>

                                      <option value="FEMALE">FEMALE</option>

                                      <option value="TRANSGENDER">TRANSGENDER</option>

                                    </select>

                                  </td>



                                  {/* Date of Birth */}

                                  <td className="border-r border-slate-200 p-1 sm:p-1.5">

                                    <input

                                      type="date"

                                      value={student.dob || ""}

                                      onChange={(e) => updateStudentField(sId, "dob", e.target.value)}

                                      className="w-full h-7 sm:h-8 px-1 sm:px-2 border-0 bg-transparent text-[10px] sm:text-xs font-bold focus:bg-violet-50/50 focus:ring-1 focus:ring-violet-400 outline-none rounded text-slate-800"

                                    />

                                  </td>



                                  {/* Social Category */}

                                  <td className="border-r border-slate-200 p-1 sm:p-1.5">

                                    <select

                                      value={student.category || ""}

                                      onChange={(e) => updateStudentField(sId, "category", e.target.value)}

                                      className="w-full h-7 sm:h-8 px-1 sm:px-1.5 border-0 bg-transparent text-[10px] sm:text-xs font-bold focus:bg-violet-50/50 focus:ring-1 focus:ring-violet-400 outline-none rounded cursor-pointer text-slate-800"

                                    >

                                      <option value="">Category</option>

                                      <option value="GENERAL">GENERAL</option>

                                      <option value="SC">SC</option>

                                      <option value="ST">ST</option>

                                      <option value="OBC">OBC</option>

                                    </select>

                                  </td>



                                  {/* ERP ID */}

                                  <td className="border-r border-slate-200 p-1 sm:p-1.5">

                                    <input

                                      type="text"

                                      value={student.erpId || ""}

                                      onChange={(e) => updateStudentField(sId, "erpId", e.target.value)}

                                      className="w-full h-7 sm:h-8 px-1 sm:px-2 border-0 bg-transparent text-[10px] sm:text-xs font-bold focus:bg-violet-50/50 focus:ring-1 focus:ring-violet-400 outline-none rounded text-slate-800 uppercase"

                                    />

                                  </td>



                                  {/* College Name */}

                                  <td className="border-r border-slate-200 p-1 sm:p-1.5">

                                    {useCollegeDropdown ? (
                                      <select

                                        value={student.collegeName || ""}

                                        onChange={(e) => updateStudentField(sId, "collegeName", e.target.value)}

                                        className="w-full h-7 sm:h-8 px-1 sm:px-1.5 border-0 bg-transparent text-[10px] sm:text-xs font-bold focus:bg-violet-50/50 focus:ring-1 focus:ring-violet-400 outline-none rounded cursor-pointer text-slate-800"

                                      >

                                        <option value="">College</option>

                                        {dynamicCollegeOptions.map((colOpt: string) => (
                                          <option key={colOpt} value={colOpt}>{colOpt}</option>
                                        ))}

                                      </select>
                                    ) : (
                                      <input

                                        type="text"

                                        value={student.collegeName || ""}

                                        onChange={(e) => updateStudentField(sId, "collegeName", e.target.value.toUpperCase())}

                                        placeholder="College"

                                        className="w-full h-7 sm:h-8 px-1 sm:px-1.5 border-0 bg-transparent text-[10px] sm:text-xs font-bold focus:bg-violet-50/50 focus:ring-1 focus:ring-violet-400 outline-none rounded text-slate-800"

                                      />
                                    )}

                                  </td>



                                  {/* Branch */}

                                  <td className="border-r border-slate-200 p-1 sm:p-1.5">

                                    <select

                                      value={student.branch || ""}

                                      onChange={(e) => updateStudentField(sId, "branch", e.target.value)}

                                      className="w-full h-7 sm:h-8 px-1 sm:px-1.5 border-0 bg-transparent text-[10px] sm:text-xs font-bold focus:bg-violet-50/50 focus:ring-1 focus:ring-violet-400 outline-none rounded cursor-pointer text-slate-800"

                                    >

                                      <option value="">Select Branch</option>

                                      {["CS", "AIML", "DS", "ME", "CE", "EC", "IT", "EX", "MCA", "B PHARMA", "D PHARMA", "MBA", "MTECH", "M PHARMA", "CSBS", "CYBER SECURITY"].map(b => (

                                        <option key={b} value={b}>{b}</option>

                                      ))}

                                    </select>

                                  </td>



                                  {/* Current Year */}

                                  <td className="border-r border-slate-200 p-1 sm:p-1.5">

                                    <select

                                      value={student.year || ""}

                                      onChange={(e) => updateStudentField(sId, "year", e.target.value)}

                                      className="w-full h-7 sm:h-8 px-1 sm:px-1.5 border-0 bg-transparent text-[10px] sm:text-xs font-bold focus:bg-violet-50/50 focus:ring-1 focus:ring-violet-400 outline-none rounded cursor-pointer text-slate-800"

                                    >

                                      <option value="">Select Year</option>

                                      <option value="1ST YEAR">1ST YEAR</option>

                                      <option value="2ND YEAR">2ND YEAR</option>

                                      <option value="3RD YEAR">3RD YEAR</option>

                                      <option value="4TH YEAR">4TH YEAR</option>

                                    </select>

                                  </td>



                                  {/* Semester */}

                                  <td className="border-r border-slate-200 p-1 sm:p-1.5">

                                    <select

                                      value={student.semester || ""}

                                      onChange={(e) => updateStudentField(sId, "semester", e.target.value)}

                                      className="w-full h-7 sm:h-8 px-1 sm:px-1.5 border-0 bg-transparent text-[10px] sm:text-xs font-bold focus:bg-violet-50/50 focus:ring-1 focus:ring-violet-400 outline-none rounded cursor-pointer text-slate-800"

                                    >

                                      <option value="">Select Semester</option>

                                      <option value="1ST SEM">1ST SEM</option>

                                      <option value="2ND SEM">2ND SEM</option>

                                      <option value="3RD SEM">3RD SEM</option>

                                      <option value="4TH SEM">4TH SEM</option>

                                      <option value="5TH SEM">5TH SEM</option>

                                      <option value="6TH SEM">6TH SEM</option>

                                      <option value="7TH SEM">7TH SEM</option>

                                      <option value="8TH SEM">8TH SEM</option>

                                    </select>

                                  </td>



                                  {/* Section */}

                                  <td className="border-r border-slate-200 p-1 sm:p-1.5">

                                    <select

                                      value={student.section || ""}

                                      onChange={(e) => updateStudentField(sId, "section", e.target.value)}

                                      className="w-full h-7 sm:h-8 px-1 sm:px-1.5 border-0 bg-transparent text-[10px] sm:text-xs font-bold focus:bg-violet-50/50 focus:ring-1 focus:ring-violet-400 outline-none rounded cursor-pointer text-slate-800"

                                    >

                                      <option value="">Select Sec</option>

                                      <option value="A">A</option>

                                      <option value="B">B</option>

                                      <option value="C">C</option>

                                      <option value="D">D</option>

                                      <option value="E">E</option>

                                      <option value="F">F</option>

                                    </select>

                                  </td>



                                  {/* Father Name */}

                                  <td className="border-r border-slate-200 p-1 sm:p-1.5">

                                    <input

                                      type="text"

                                      value={student.fatherName || ""}

                                      onChange={(e) => updateStudentField(sId, "fatherName", e.target.value)}

                                      className="w-full h-7 sm:h-8 px-1 sm:px-2 border-0 bg-transparent text-[10px] sm:text-xs font-semibold focus:bg-violet-50/50 focus:ring-1 focus:ring-violet-400 outline-none rounded text-slate-800 uppercase"

                                    />

                                  </td>



                                  {/* Father Phone */}

                                  <td className="border-r border-slate-200 p-1 sm:p-1.5">

                                    <input

                                      type="tel"

                                      value={student.fatherNumber || ""}

                                      onChange={(e) => updateStudentField(sId, "fatherNumber", e.target.value)}

                                      className="w-full h-7 sm:h-8 px-1 sm:px-2 border-0 bg-transparent text-[10px] sm:text-xs font-semibold focus:bg-violet-50/50 focus:ring-1 focus:ring-violet-400 outline-none rounded text-slate-800"

                                    />

                                  </td>



                                  {/* Mother Name */}

                                  <td className="border-r border-slate-200 p-1 sm:p-1.5">

                                    <input

                                      type="text"

                                      value={student.motherName || ""}

                                      onChange={(e) => updateStudentField(sId, "motherName", e.target.value)}

                                      className="w-full h-7 sm:h-8 px-1 sm:px-2 border-0 bg-transparent text-[10px] sm:text-xs font-semibold focus:bg-violet-50/50 focus:ring-1 focus:ring-violet-400 outline-none rounded text-slate-800 uppercase"

                                    />

                                  </td>



                                  {/* Mother Phone */}

                                  <td className="border-r border-slate-200 p-1 sm:p-1.5">

                                    <input

                                      type="tel"

                                      value={student.motherNumber || ""}

                                      onChange={(e) => updateStudentField(sId, "motherNumber", e.target.value)}

                                      className="w-full h-7 sm:h-8 px-1 sm:px-2 border-0 bg-transparent text-[10px] sm:text-xs font-semibold focus:bg-violet-50/50 focus:ring-1 focus:ring-violet-400 outline-none rounded text-slate-800"

                                    />

                                  </td>



                                  {/* Local Guardian Address */}

                                  <td className="border-r border-slate-200 p-1 sm:p-1.5">

                                    <input

                                      type="text"

                                      value={student.localGuardianAddress || ""}

                                      onChange={(e) => updateStudentField(sId, "localGuardianAddress", e.target.value)}

                                      className="w-full h-7 sm:h-8 px-1 sm:px-2 border-0 bg-transparent text-[10px] sm:text-xs font-semibold focus:bg-violet-50/50 focus:ring-1 focus:ring-violet-400 outline-none rounded text-slate-800"

                                    />

                                  </td>



                                  {/* Local Guardian Phone */}

                                  <td className="border-r border-slate-200 p-1 sm:p-1.5">

                                    <input

                                      type="tel"

                                      value={student.localGuardianPhoneNumber || ""}

                                      onChange={(e) => updateStudentField(sId, "localGuardianPhoneNumber", e.target.value)}

                                      className="w-full h-7 sm:h-8 px-1 sm:px-2 border-0 bg-transparent text-[10px] sm:text-xs font-semibold focus:bg-violet-50/50 focus:ring-1 focus:ring-violet-400 outline-none rounded text-slate-800"

                                    />

                                  </td>



                                  {/* Home State Select */}

                                  <td className="border-r border-slate-200 p-1 sm:p-1.5">

                                    <select

                                      value={student.homeState || ""}

                                      onChange={(e) => updateStudentField(sId, "homeState", e.target.value)}

                                      className="w-full h-7 sm:h-8 px-1 sm:px-1.5 border-0 bg-transparent text-[10px] sm:text-xs font-semibold focus:bg-violet-50/50 focus:ring-1 focus:ring-violet-400 outline-none rounded cursor-pointer text-slate-800"

                                    >

                                      <option value="">Home State</option>

                                      {["ANDHRA PRADESH", "ARUNACHAL PRADESH", "ASSAM", "BIHAR", "CHHATTISGARH", "GOA", "GUJARAT", "HARYANA", "HIMACHAL PRADESH", "JHARKHAND", "KARNATAKA", "KERALA", "MADHYA PRADESH", "MAHARASHTRA", "MANIPUR", "MEGHALAYA", "MIZORAM", "NAGALAND", "ODISHA", "PUNJAB", "RAJASTHAN", "SIKKIM", "TAMIL NADU", "TELANGANA", "TRIPURA", "UTTAR PRADESH", "UTTARAKHAND", "WEST BENGAL"].map(st => (

                                        <option key={st} value={st}>{st}</option>

                                      ))}

                                    </select>

                                  </td>



                                  {/* Permanent Address */}

                                  <td className="border-r border-slate-200 p-1 sm:p-1.5">

                                    <input

                                      type="text"

                                      value={student.permanentAddress || student.homePinCode || ""}

                                      onChange={(e) => updateStudentField(sId, "permanentAddress", e.target.value)}

                                      className="w-full h-7 sm:h-8 px-1 sm:px-2 border-0 bg-transparent text-[10px] sm:text-xs font-semibold focus:bg-violet-50/50 focus:ring-1 focus:ring-violet-400 outline-none rounded text-slate-800"

                                    />

                                  </td>



                                  {/* Hostel Name Select */}

                                  <td className="border-r border-slate-200 p-1 sm:p-1.5">

                                    <select

                                      value={student.hostelName || ""}

                                      onChange={(e) => updateStudentField(sId, "hostelName", e.target.value)}

                                      className="w-full h-7 sm:h-8 px-1 sm:px-1.5 border-0 bg-transparent text-[10px] sm:text-xs font-bold focus:bg-violet-50/50 focus:ring-1 focus:ring-violet-400 outline-none rounded cursor-pointer text-slate-800"

                                    >

                                      <option value="">Select Hostel</option>

                                      {hostelsConfig.map(h => (

                                        <option key={h._id || h.name} value={h.name.toUpperCase()}>{h.name.toUpperCase()}</option>

                                      ))}

                                    </select>

                                  </td>



                                  {/* Floor Number Select */}

                                  <td className="border-r border-slate-200 p-1 sm:p-1.5">

                                    <select

                                      value={student.floorNumber || ""}

                                      onChange={(e) => updateStudentField(sId, "floorNumber", e.target.value)}

                                      className="w-full h-7 sm:h-8 px-1 sm:px-1.5 border-0 bg-transparent text-[10px] sm:text-xs font-bold focus:bg-violet-50/50 focus:ring-1 focus:ring-violet-400 outline-none rounded cursor-pointer text-slate-800"

                                    >

                                      <option value="">Select Floor</option>

                                      <option value="GND FLOOR">GND FLOOR</option>

                                      <option value="1ST FLOOR">1ST FLOOR</option>

                                      <option value="2ND FLOOR">2ND FLOOR</option>

                                      <option value="3RD FLOOR">3RD FLOOR</option>

                                    </select>

                                  </td>



                                  {/* Room Number */}

                                  <td className="border-r border-slate-200 p-1 sm:p-1.5">

                                    <input

                                      type="text"

                                      value={student.roomNumber || ""}

                                      onChange={(e) => updateStudentField(sId, "roomNumber", e.target.value)}

                                      className="w-full h-7 sm:h-8 px-1 sm:px-2 border-0 bg-transparent text-[10px] sm:text-xs font-bold focus:bg-violet-50/50 focus:ring-1 focus:ring-violet-400 outline-none rounded text-slate-800 uppercase"

                                    />

                                  </td>



                                  {/* Joining Date Input */}

                                  <td className="border-r border-slate-200 p-1 sm:p-1.5">

                                    <input

                                      type="date"

                                      value={student.joiningDate || ""}

                                      onChange={(e) => updateStudentField(sId, "joiningDate", e.target.value)}

                                      className="w-full h-7 sm:h-8 px-1 sm:px-2 border-0 bg-transparent text-[10px] sm:text-xs font-bold focus:bg-violet-50/50 focus:ring-1 focus:ring-violet-400 outline-none rounded text-slate-800"

                                    />

                                  </td>



                                  {/* Status Select */}

                                  <td className="p-1 sm:p-1.5">

                                    <select

                                      value={student.studentStatus || ""}

                                      onChange={(e) => updateStudentField(sId, "studentStatus", e.target.value)}

                                      className="w-full h-7 sm:h-8 px-1 sm:px-1.5 border-0 bg-transparent text-[10px] sm:text-xs font-bold focus:bg-violet-50/50 focus:ring-1 focus:ring-violet-400 outline-none rounded cursor-pointer text-slate-800"

                                    >

                                      <option value="in">IN</option>

                                      <option value="out">OUT</option>

                                      <option value="leave">LEAVE</option>

                                    </select>

                                  </td>



                                </tr>

                              );

                            })}

                          </tbody>

                        </table>

                      </div>

                    </div>

                  </div>



                  {/* Footer Actions */}

                  <div className="px-2.5 py-2 sm:px-6 sm:py-5 border-t border-slate-100 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 sm:gap-3 bg-slate-50/50 rounded-b-2xl sm:rounded-b-[28px] mt-auto">

                    <p className="text-[8.5px] sm:text-xs text-slate-500 font-bold max-w-full sm:max-w-[35%] leading-tight sm:leading-normal hidden xs:block">

                      💡 Click any cell to edit directly. Hit Save Changes when done.

                    </p>

                    <div className="flex flex-nowrap items-center justify-end gap-1 sm:gap-2.5 w-full sm:w-auto overflow-x-auto no-scrollbar">

                      <button

                        type="button"

                        onClick={exportBulkStudentsToExcel}

                        className="px-1.5 py-1.5 sm:px-4 sm:py-2 border border-emerald-200 hover:border-emerald-300 bg-emerald-50 hover:bg-emerald-100/50 text-emerald-700 rounded-lg text-[8px] sm:text-xs font-black uppercase tracking-wider transition-all flex items-center gap-0.5 sm:gap-1 active:scale-95 cursor-pointer whitespace-nowrap"

                        title="Download current grid data as Excel"

                      >

                        📤 Export Excel

                      </button>



                      <label

                        className="px-1.5 py-1.5 sm:px-4 sm:py-2 border border-blue-200 hover:border-blue-300 bg-blue-50 hover:bg-blue-100/50 text-blue-700 rounded-lg text-[8px] sm:text-xs font-black uppercase tracking-wider transition-all flex items-center gap-0.5 sm:gap-1 active:scale-95 cursor-pointer whitespace-nowrap"

                        title="Import student data from Excel to overwrite current grid rows"

                      >

                        📥 Import Excel

                        <input

                          type="file"

                          accept=".xlsx, .xls"

                          onChange={handleBulkStudentsExcelUpload}

                          className="hidden"

                        />

                      </label>



                      <button

                        type="button"

                        onClick={() => onClose()}

                        className="px-1.5 py-1.5 sm:px-4 sm:py-2 border border-slate-200 hover:bg-white text-slate-600 rounded-lg text-[8px] sm:text-xs font-black uppercase tracking-wider transition-all cursor-pointer whitespace-nowrap"

                      >

                        Cancel

                      </button>



                      <button

                        type="submit"

                        disabled={isBulkUpdating}

                        className="px-2 py-1.5 sm:px-6 sm:py-2 bg-violet-600 hover:bg-violet-700 disabled:opacity-50 text-white rounded-lg text-[8px] sm:text-xs font-black uppercase tracking-wider transition-all shadow-md shadow-violet-100 flex items-center gap-0.5 sm:gap-1.5 whitespace-nowrap active:scale-95 cursor-pointer font-bold"

                      >

                        {isBulkUpdating ? (

                          <><span className="w-3 h-3 border-2 border-white/40 border-t-white rounded-full animate-spin"></span> Saving...</>

                        ) : (

                          <>💾 Save ({bulkStudentsEditList.length})</>

                        )}

                      </button>

                    </div>

                  </div>



                </form>

              </div>

            </div>

          );


}
