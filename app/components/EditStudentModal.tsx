"use client";

import React, { useState, useRef, useEffect, useCallback } from "react";
import { showToast } from "@/lib/toast";

interface EditStudentModalProps {
  isOpen: boolean;
  onClose: () => void;
  editStudentForm: any;
  setEditStudentForm: React.Dispatch<React.SetStateAction<any>>;
  selectedStudent: any;
  setSelectedStudent: React.Dispatch<React.SetStateAction<any>>;
  savedFormBuilderConfig: any;
  hostels: any[];
  students: any[];
  setStudents: React.Dispatch<React.SetStateAction<any[]>>;
  fetchStudents: (silent?: boolean) => Promise<void> | void;
  filter: any;
  validateAndProcessBiometricPhoto?: (canvasOrImg: HTMLCanvasElement | HTMLImageElement) => Promise<{ valid: boolean; descriptor?: number[]; error?: string; score?: number }>;
}

export default function EditStudentModal({
  isOpen,
  onClose,
  editStudentForm,
  setEditStudentForm,
  selectedStudent,
  setSelectedStudent,
  savedFormBuilderConfig,
  hostels,
  students,
  setStudents,
  fetchStudents,
  filter,
  validateAndProcessBiometricPhoto = async () => ({ valid: true }),
}: EditStudentModalProps) {
  const [isEditCameraOpen, setIsEditCameraOpen] = useState(false);
  const [isCapturingEditPhoto, setIsCapturingEditPhoto] = useState(false);
  const [isUpdatingStudent, setIsUpdatingStudent] = useState(false);
  const editVideoRef = useRef<HTMLVideoElement>(null);
  const editStreamRef = useRef<MediaStream | null>(null);
  const editCameraCancelledRef = useRef(false);
  const editCanvasRef = useRef<HTMLCanvasElement>(null);

  const stopEditCamera = useCallback(() => {
    editCameraCancelledRef.current = true;
    if (editStreamRef.current) {
      editStreamRef.current.getTracks().forEach((t) => {
        try { t.stop(); } catch {}
      });
      editStreamRef.current = null;
    }
    if (editVideoRef.current?.srcObject) {
      (editVideoRef.current.srcObject as MediaStream).getTracks().forEach((t) => {
        try { t.stop(); } catch {}
      });
      editVideoRef.current.srcObject = null;
    }
    setIsEditCameraOpen(false);
  }, []);

  useEffect(() => {
    if (!isOpen) {
      stopEditCamera();
    }
    return () => {
      stopEditCamera();
    };
  }, [isOpen, stopEditCamera]);

  const handleClose = () => {
    stopEditCamera();
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[70] bg-black/60 sm:backdrop-blur-sm flex items-center justify-center p-0 sm:p-4 overflow-hidden animate-in fade-in duration-200">

            <div className="bg-white w-full max-w-2xl h-full sm:h-auto sm:max-h-[90vh] sm:rounded-3xl shadow-2xl flex flex-col overflow-hidden animate-in zoom-in-95 duration-300">

              {/* Modal Header */}

              <div className="px-3 py-2.5 sm:p-4 md:p-6 border-b flex items-center justify-between bg-white relative z-10">

                <div>

                  <h3 className="text-sm sm:text-xl font-black text-gray-900 tracking-tight">EDIT STUDENT DETAILS</h3>

                  <p className="text-[9px] sm:text-xs text-secondary font-bold uppercase tracking-wider sm:tracking-widest mt-0.5 sm:mt-1">Updating profile for {editStudentForm.name}</p>

                </div>

                <button

                  onClick={handleClose}

                  className="w-8 h-8 sm:w-10 sm:h-10 rounded-full hover:bg-gray-100 flex items-center justify-center transition-colors"

                >

                  <svg className="w-4 h-4 sm:w-6 sm:h-6 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M6 18L18 6M6 6l12 12" /></svg>

                </button>

              </div>



              {/* Modal Body - Scrollable Form */}

              <div className="flex-1 overflow-y-auto p-3 sm:p-4 md:p-6 custom-scrollbar">

                <form id="editStudentForm" onSubmit={async (e) => {

                  e.preventDefault();

                  try {

                    setIsUpdatingStudent(true);

                    

                    // Identify dynamic gender field if defined in form builder

                    const genderField = savedFormBuilderConfig.find(f => {

                      const label = String(f.label || "").toLowerCase().trim();

                      return label === 'gender' || label === 'sex';

                    });



                    // ⚡ DELTA UPDATE: Calculate exactly which fields were changed compared to selectedStudent

                    const payload: Record<string, any> = {};



                    const allCandidateKeys = new Set([

                      ...Object.keys(editStudentForm),

                      ...Object.keys(selectedStudent || {})

                    ]);



                    allCandidateKeys.forEach(key => {

                      if (key === 'id' || key === '_id' || key === 'createdAt' || key === 'updatedAt') return;



                      const currentVal = (editStudentForm as any)[key];

                      const origVal = (selectedStudent as any)?.[key];



                      if (key === 'profilePicture') {

                        // Only include if a newly captured or uploaded image (starts with data:)

                        if (typeof currentVal === 'string' && (currentVal.startsWith('data:image/') || currentVal.startsWith('data:'))) {

                          payload.profilePicture = currentVal;

                          if (editStudentForm.faceDescriptor) {

                            payload.faceDescriptor = editStudentForm.faceDescriptor;

                          }

                          if ((editStudentForm as any).faceBox) {

                            payload.box = (editStudentForm as any).faceBox;

                          }

                        }

                        return;

                      }



                      if (key === 'faceDescriptor') {

                        // Managed alongside profilePicture

                        return;

                      }



                      if (key === 'dynamicFields') {

                        const origDyn = (selectedStudent as any)?.dynamicFields || {};

                        const currDyn = editStudentForm.dynamicFields || {};

                        let dynChanged = false;

                        const mergedDyn: Record<string, any> = { ...origDyn };



                        const allDynKeys = new Set([...Object.keys(origDyn), ...Object.keys(currDyn)]);

                        allDynKeys.forEach(dk => {

                          if (String(currDyn[dk] ?? '').trim() !== String(origDyn[dk] ?? '').trim()) {

                            mergedDyn[dk] = currDyn[dk];

                            dynChanged = true;

                          }

                        });



                        if (genderField && editStudentForm.gender) {

                          if (mergedDyn[genderField.id] !== editStudentForm.gender) {

                            mergedDyn[genderField.id] = editStudentForm.gender;

                            dynChanged = true;

                          }

                        }



                        if (dynChanged) {

                          payload.dynamicFields = mergedDyn;

                        }

                        return;

                      }



                      if (key === 'joiningDate') {

                        const curDate = currentVal ? new Date(currentVal).toISOString().split('T')[0] : '';

                        const orgDate = origVal ? new Date(origVal).toISOString().split('T')[0] : '';

                        if (curDate !== orgDate) {

                          payload.joiningDate = currentVal ? new Date(currentVal).toISOString() : null;

                        }

                        return;

                      }



                      const curStr = String(currentVal ?? '').trim();

                      const orgStr = String(origVal ?? '').trim();

                      if (curStr !== orgStr) {

                        payload[key] = currentVal;

                      }

                    });



                    // Explicit check for gender field

                    if (genderField && editStudentForm.gender) {

                      const origGender = (selectedStudent as any)?.gender || (selectedStudent as any)?.dynamicFields?.[genderField.id];

                      if (editStudentForm.gender !== origGender) {

                        payload.gender = editStudentForm.gender;

                        if (!payload.dynamicFields) {

                          payload.dynamicFields = { ...((selectedStudent as any)?.dynamicFields || {}) };

                        }

                        payload.dynamicFields[genderField.id] = editStudentForm.gender;

                      }

                    }



                    // If zero fields changed, close cleanly with zero network delay

                    if (Object.keys(payload).length === 0) {

                      showToast("No changes detected to update.", "info");

                      handleClose();

                      setIsUpdatingStudent(false);

                      return;

                    }



                    const operatorNameForEdit = typeof window !== 'undefined'

                      ? (localStorage.getItem("wardenUsername") || localStorage.getItem("userName") || localStorage.getItem("userType") || "admin")

                      : "admin";



                    const response = await fetch(`/api/students/${selectedStudent?.id}`, {

                      method: "PATCH",

                      headers: {

                        "Content-Type": "application/json",

                        "x-admin-email": operatorNameForEdit,

                      },

                      body: JSON.stringify(payload),

                    });



                    if (!response.ok) {

                      const errData = await response.json().catch(() => ({}));

                      alert(`Update failed: ${errData.error || response.statusText || "Server error"}`);

                      setIsUpdatingStudent(false);

                      return;

                    }



                    const data = await response.json();

                    if (data.success) {

                      showToast("Student details updated successfully!", "success");

                      handleClose();



                      // ⚡ Immediate local state update for 0ms UI lag

                      const updatedRecord = { ...selectedStudent, ...editStudentForm, ...(data.student || {}) };

                      setSelectedStudent(updatedRecord as any);

                      setStudents(prev => prev.map(s => (s.id === selectedStudent?.id || s._id === selectedStudent?.id) ? { ...s, ...updatedRecord } : s));



                      // Background quiet sync without freezing screen

                      fetchStudents(false);

                    }

                  } catch (err) {

                    console.error(err);

                    alert("Failed to update student details");

                  } finally {

                    setIsUpdatingStudent(false);

                  }

                }} className="space-y-4 sm:space-y-6">



                  {/* Photo Section */}

                  <div className="flex flex-col items-center gap-2.5 sm:gap-4 bg-gray-50 p-3.5 sm:p-6 rounded-2xl border border-dashed border-gray-300">

                    <label className="text-[10px] sm:text-xs font-black text-gray-500 uppercase tracking-widest">Profile Photo</label>



                    {!isEditCameraOpen ? (

                      <div className="flex flex-col items-center gap-2.5 sm:gap-3">

                        <div className="relative group">

                          <div className="w-20 h-20 sm:w-32 sm:h-32 rounded-full overflow-hidden border-4 border-white shadow-xl relative">

                            {editStudentForm.profilePicture ? (

                              <img src={editStudentForm.profilePicture} alt="Preview" className="w-full h-full object-cover" />

                            ) : (

                              <div className="w-full h-full bg-gray-200 flex items-center justify-center">

                                <svg className="w-12 h-12 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" /></svg>

                              </div>

                            )}

                          </div>

                        </div>



                        {editStudentForm.faceDescriptor && Array.isArray(editStudentForm.faceDescriptor) && editStudentForm.faceDescriptor.length === 128 && (

                          <span className="text-[9px] font-black text-green-700 bg-green-50 border border-green-200 px-2.5 py-0.5 rounded-full uppercase tracking-wider flex items-center gap-1">

                            <span className="w-1.5 h-1.5 rounded-full bg-green-500"></span>

                            ✓ 128-D Vector Active

                          </span>

                        )}



                        <div className="flex gap-2">

                          <button

                            type="button"

                            onClick={async () => {

                              // ⚡ Pre-warm AI biometric models in background while camera opens

                              import("@/lib/faceMatching").then(m => m.loadFaceApiModels(true)).catch(() => {});

                              try {

                                stopEditCamera();
                                editCameraCancelledRef.current = false;
                                setIsEditCameraOpen(true);

                                const stream = await navigator.mediaDevices.getUserMedia({ video: true });

                                if (editCameraCancelledRef.current) {
                                  stream.getTracks().forEach((t) => {
                                    try { t.stop(); } catch {}
                                  });
                                  return;
                                }

                                editStreamRef.current = stream;
                                if (editVideoRef.current) editVideoRef.current.srcObject = stream;

                              } catch (err) {

                                alert("Camera access failed");

                                stopEditCamera();

                              }

                            }}

                            className="px-3 py-1.5 bg-blue-600 text-white rounded-xl text-[10px] font-black uppercase tracking-wider hover:bg-blue-700 transition-all flex items-center gap-1"

                          >

                            📷 Take Photo

                          </button>

                          <label className="px-3 py-1.5 bg-gray-100 text-gray-700 rounded-xl text-[10px] font-black uppercase tracking-wider hover:bg-gray-200 transition-all cursor-pointer flex items-center gap-1 border border-gray-300">

                            📁 Choose File

                            <input

                              type="file"

                              accept="image/*"

                              className="hidden"

                              onChange={(e) => {

                                const file = e.target.files?.[0];

                                if (file) {

                                  const reader = new FileReader();

                                  reader.onload = () => {

                                    const rawDataUrl = reader.result as string;

                                    showToast("Validating uploaded photo quality & biometrics...", "info");

                                    const img = new Image();

                                    img.crossOrigin = "anonymous";

                                    img.onload = async () => {

                                      const res = await validateAndProcessBiometricPhoto(img);

                                      if (!res.valid) {

                                        alert(`❌ Photo Rejected: ${res.error}`);

                                        e.target.value = "";

                                        return;

                                      }

                                      setEditStudentForm(prev => ({ 

                                        ...prev, 

                                        profilePicture: rawDataUrl,

                                        faceDescriptor: res.descriptor 

                                      }));

                                      showToast(`✅ Uploaded photo accepted! Sharpness: ${res.score}% (128-D Vector Ready)`, "success");

                                    };

                                    img.src = rawDataUrl;

                                  };

                                  reader.readAsDataURL(file);

                                }

                              }}

                            />

                          </label>

                        </div>

                      </div>

                    ) : (

                      <div className="w-full max-w-sm rounded-2xl overflow-hidden bg-black aspect-square relative shadow-2xl">

                        <video ref={editVideoRef} autoPlay playsInline className="w-full h-full object-cover mirror" />

                        <div className="absolute bottom-4 inset-x-0 flex justify-center gap-3">

                          <button

                            type="button"

                            onClick={stopEditCamera}

                            className="px-4 py-2 bg-white/20 backdrop-blur-md text-white rounded-full text-xs font-bold border border-white/30 hover:bg-white/30"

                          >

                            Cancel

                          </button>

                          <button

                            type="button"

                            disabled={isCapturingEditPhoto}

                            onClick={async () => {

                              if (editVideoRef.current && editCanvasRef.current && !isCapturingEditPhoto) {

                                const canvas = editCanvasRef.current;

                                const video = editVideoRef.current;

                                canvas.width = video.videoWidth || 640;

                                canvas.height = video.videoHeight || 480;

                                const ctx = canvas.getContext('2d');

                                if (ctx) {

                                  ctx.drawImage(video, 0, 0);



                                  setIsCapturingEditPhoto(true);

                                  showToast("Scanning photo quality & biometrics...", "info");

                                  // ⚡ Yield 60ms so React immediately paints toast and "Analyzing..." state

                                  await new Promise(r => setTimeout(r, 60));



                                  const res = await validateAndProcessBiometricPhoto(canvas);

                                  setIsCapturingEditPhoto(false);

                                  if (!res.valid) {

                                    alert(`❌ Photo Rejected: ${res.error}`);

                                    return;

                                  }



                                  const dataUrl = canvas.toDataURL('image/jpeg', 0.85);

                                  setEditStudentForm(prev => ({ 

                                    ...prev, 

                                    profilePicture: dataUrl,

                                    faceDescriptor: res.descriptor,

                                    faceBox: (res as any).box 

                                  }));

                                  stopEditCamera();

                                  showToast(`✅ Photo updated & verified! Sharpness: ${res.score}% (128-D Vector Ready)`, "success");

                                }

                              }

                            }}

                            className="px-6 py-2 bg-white text-blue-600 rounded-full text-xs font-black shadow-lg disabled:opacity-60 cursor-pointer flex items-center gap-1.5"

                          >

                            {isCapturingEditPhoto ? (

                              <>

                                <span className="w-3 h-3 border-2 border-blue-600 border-t-transparent rounded-full animate-spin inline-block" />

                                <span>Analyzing...</span>

                              </>

                            ) : (

                              <span>Capture</span>

                            )}

                          </button>

                        </div>

                      </div>

                    )}

                    <canvas ref={editCanvasRef} className="hidden" />

                  </div>



                  {/* Form Fields Grid */}

                  <div className="grid grid-cols-2 gap-2.5 sm:gap-4 md:gap-6">

                    {/* Basic Info */}

                    <div className="col-span-full border-b pb-2">

                      <h4 className="text-[11px] sm:text-sm font-black text-blue-600 uppercase tracking-wider sm:tracking-widest">Personal Information</h4>

                    </div>



                    <div>

                      <label className="block text-[8.5px] sm:text-[10px] font-black text-gray-500 uppercase tracking-wider sm:tracking-widest mb-1 sm:mb-1.5 px-0.5 sm:px-1 truncate">Full Name</label>

                      <input

                        type="text"

                        value={editStudentForm.name || ""}

                        onChange={(e) => setEditStudentForm(prev => ({ ...prev, name: e.target.value.toUpperCase() }))}

                        className="w-full h-9 sm:h-12 px-2.5 sm:px-4 text-xs sm:text-sm rounded-lg sm:rounded-xl border border-gray-200 focus:ring-4 focus:ring-blue-500/10 focus:border-blue-500 transition-all font-bold text-gray-800"

                      />

                    </div>



                    <div>

                      <label className="block text-[8.5px] sm:text-[10px] font-black text-gray-500 uppercase tracking-wider sm:tracking-widest mb-1 sm:mb-1.5 px-0.5 sm:px-1 truncate">Email Address</label>

                      <input

                        type="email"

                        value={editStudentForm.email || ""}

                        onChange={(e) => setEditStudentForm(prev => ({ ...prev, email: e.target.value.toLowerCase() }))}

                        className="w-full h-9 sm:h-12 px-2.5 sm:px-4 text-xs sm:text-sm rounded-lg sm:rounded-xl border border-gray-200 focus:ring-4 focus:ring-blue-500/10 focus:border-blue-500 transition-all font-bold text-gray-800"

                      />

                    </div>



                    <div>

                      <label className="block text-[8.5px] sm:text-[10px] font-black text-gray-500 uppercase tracking-wider sm:tracking-widest mb-1 sm:mb-1.5 px-0.5 sm:px-1 truncate">Phone Number</label>

                      <input

                        type="tel"

                        value={editStudentForm.phoneNumber || ""}

                        onChange={(e) => setEditStudentForm(prev => ({ ...prev, phoneNumber: e.target.value }))}

                        className="w-full h-9 sm:h-12 px-2.5 sm:px-4 text-xs sm:text-sm rounded-lg sm:rounded-xl border border-gray-200 focus:ring-4 focus:ring-blue-500/10 focus:border-blue-500 transition-all font-bold text-gray-800"

                      />

                    </div>



                    <div>

                      <label className="block text-[8.5px] sm:text-[10px] font-black text-gray-500 uppercase tracking-wider sm:tracking-widest mb-1 sm:mb-1.5 px-0.5 sm:px-1 truncate">Gender</label>

                      <select

                        value={editStudentForm.gender || ""}

                        onChange={(e) => setEditStudentForm(prev => ({ ...prev, gender: e.target.value }))}

                        className="w-full h-9 sm:h-12 px-2.5 sm:px-4 text-xs sm:text-sm rounded-lg sm:rounded-xl border border-gray-200 focus:ring-4 focus:ring-blue-500/10 focus:border-blue-500 transition-all font-bold text-gray-800 uppercase"

                      >

                        <option value="">SELECT GENDER</option>

                        {["MALE", "FEMALE", "OTHER"].map(opt => <option key={opt} value={opt}>{opt}</option>)}

                      </select>

                    </div>



                    <div>

                      <label className="block text-[8.5px] sm:text-[10px] font-black text-gray-500 uppercase tracking-wider sm:tracking-widest mb-1 sm:mb-1.5 px-0.5 sm:px-1 truncate">Date of Birth</label>

                      <input

                        type="date"

                        value={editStudentForm.dob ? new Date(editStudentForm.dob).toISOString().split('T')[0] : ""}

                        onChange={(e) => setEditStudentForm(prev => ({ ...prev, dob: e.target.value }))}

                        className="w-full h-9 sm:h-12 px-2.5 sm:px-4 text-xs sm:text-sm rounded-lg sm:rounded-xl border border-gray-200 focus:ring-4 focus:ring-blue-500/10 focus:border-blue-500 transition-all font-bold text-gray-800"

                      />

                    </div>



                    <div>

                      <label className="block text-[8.5px] sm:text-[10px] font-black text-gray-500 uppercase tracking-wider sm:tracking-widest mb-1 sm:mb-1.5 px-0.5 sm:px-1 truncate">Category</label>

                      <select

                        value={editStudentForm.category || ""}

                        onChange={(e) => setEditStudentForm(prev => ({ ...prev, category: e.target.value }))}

                        className="w-full h-9 sm:h-12 px-2.5 sm:px-4 text-xs sm:text-sm rounded-lg sm:rounded-xl border border-gray-200 focus:ring-4 focus:ring-blue-500/10 focus:border-blue-500 transition-all font-bold text-gray-800 uppercase"

                      >

                        <option value="">SELECT CATEGORY</option>

                        {["GENERAL", "SC", "ST", "OBC"].map(opt => <option key={opt} value={opt}>{opt}</option>)}

                      </select>

                    </div>



                    <div>

                      <label className="block text-[8.5px] sm:text-[10px] font-black text-gray-500 uppercase tracking-wider sm:tracking-widest mb-1 sm:mb-1.5 px-0.5 sm:px-1 truncate">ERP ID</label>

                      <input

                        type="text"

                        value={editStudentForm.erpInformation || ""}

                        onChange={(e) => setEditStudentForm(prev => ({ ...prev, erpInformation: e.target.value.toUpperCase() }))}

                        className="w-full h-9 sm:h-12 px-2.5 sm:px-4 text-xs sm:text-sm rounded-lg sm:rounded-xl border border-gray-200 focus:ring-4 focus:ring-blue-500/10 focus:border-blue-500 transition-all font-bold text-gray-800"

                      />

                    </div>



                    <div>

                      <label className="block text-[8.5px] sm:text-[10px] font-black text-gray-500 uppercase tracking-wider sm:tracking-widest mb-1 sm:mb-1.5 px-0.5 sm:px-1 truncate">Registration ID</label>

                      <input

                        type="text"

                        value={editStudentForm.registrationId || ""}

                        onChange={(e) => setEditStudentForm(prev => ({ ...prev, registrationId: e.target.value.toUpperCase() }))}

                        className="w-full h-9 sm:h-12 px-2.5 sm:px-4 text-xs sm:text-sm rounded-lg sm:rounded-xl border border-gray-200 focus:ring-4 focus:ring-blue-500/10 focus:border-blue-500 transition-all font-bold text-gray-800"

                      />

                    </div>



                    {/* Institution details */}

                    <div className="col-span-full border-b pb-2 pt-4">

                      <h4 className="text-[11px] sm:text-sm font-black text-blue-600 uppercase tracking-wider sm:tracking-widest">Institutional details</h4>

                    </div>



                    <div>

                      <label className="block text-[8.5px] sm:text-[10px] font-black text-gray-500 uppercase tracking-wider sm:tracking-widest mb-1 sm:mb-1.5 px-0.5 sm:px-1 truncate">College Name</label>

                      {(() => {
                        const cfgField = Array.isArray(savedFormBuilderConfig)
                          ? savedFormBuilderConfig.find((f: any) => f?.id === "collegeName" && Array.isArray(f?.options) && f.options.length > 0)
                          : null;
                        const dynamicOptions = Array.from(new Set([
                          ...(cfgField?.options || []),
                          ...(students || []).map((s: any) => String(s?.collegeName || "").trim()).filter(Boolean),
                          ...(editStudentForm.collegeName ? [String(editStudentForm.collegeName).trim()] : [])
                        ]));

                        if (dynamicOptions.length > 0) {
                          return (
                            <select
                              value={editStudentForm.collegeName || ""}
                              onChange={(e) => setEditStudentForm(prev => ({ ...prev, collegeName: e.target.value }))}
                              className="w-full h-9 sm:h-12 px-2.5 sm:px-4 text-xs sm:text-sm rounded-lg sm:rounded-xl border border-gray-200 focus:ring-4 focus:ring-blue-500/10 focus:border-blue-500 transition-all font-bold text-gray-800"
                            >
                              <option value="">SELECT COLLEGE</option>
                              {dynamicOptions.map(opt => <option key={opt} value={opt}>{opt}</option>)}
                            </select>
                          );
                        }

                        return (
                          <input
                            type="text"
                            value={editStudentForm.collegeName || ""}
                            onChange={(e) => setEditStudentForm(prev => ({ ...prev, collegeName: e.target.value }))}
                            placeholder="Enter college / institute name"
                            className="w-full h-9 sm:h-12 px-2.5 sm:px-4 text-xs sm:text-sm rounded-lg sm:rounded-xl border border-gray-200 focus:ring-4 focus:ring-blue-500/10 focus:border-blue-500 transition-all font-bold text-gray-800"
                          />
                        );
                      })()}

                    </div>



                    <div>

                      <label className="block text-[8.5px] sm:text-[10px] font-black text-gray-500 uppercase tracking-wider sm:tracking-widest mb-1 sm:mb-1.5 px-0.5 sm:px-1 truncate">Branch</label>

                      <select

                        value={editStudentForm.branch || ""}

                        onChange={(e) => setEditStudentForm(prev => ({ ...prev, branch: e.target.value }))}

                        className="w-full h-9 sm:h-12 px-2.5 sm:px-4 text-xs sm:text-sm rounded-lg sm:rounded-xl border border-gray-200 focus:ring-4 focus:ring-blue-500/10 focus:border-blue-500 transition-all font-bold text-gray-800"

                      >

                        <option value="">SELECT BRANCH</option>

                        {["CS", "AIML", "DS", "ME", "CE", "EC", "IT", "EX", "MCA", "B PHARMA", "D PHARMA", "MBA", "MTECH", "M PHARMA", "CSBS", "CYBER SECURITY"].map(opt => <option key={opt} value={opt}>{opt}</option>)}

                      </select>

                    </div>



                    <div className="grid grid-cols-3 gap-2 sm:gap-4 col-span-full">

                      <div>

                        <label className="block text-[8.5px] sm:text-[10px] font-black text-gray-500 uppercase tracking-wider sm:tracking-widest mb-1 sm:mb-1.5 px-0.5 sm:px-1 truncate">Year</label>

                        <select

                          value={editStudentForm.year || ""}

                          onChange={(e) => setEditStudentForm(prev => ({ ...prev, year: e.target.value }))}

                          className="w-full h-9 sm:h-12 px-2.5 sm:px-4 text-xs sm:text-sm rounded-lg sm:rounded-xl border border-gray-200 focus:ring-4 focus:ring-blue-500/10 focus:border-blue-500 transition-all font-bold text-gray-800"

                        >

                          <option value="">SELECT YEAR</option>

                          {["1ST YEAR", "2ND YEAR", "3RD YEAR", "4TH YEAR"].map(opt => <option key={opt} value={opt}>{opt}</option>)}

                        </select>

                      </div>

                      <div>

                        <label className="block text-[8.5px] sm:text-[10px] font-black text-gray-500 uppercase tracking-wider sm:tracking-widest mb-1 sm:mb-1.5 px-0.5 sm:px-1 truncate">Semester</label>

                        <select

                          value={editStudentForm.semester || ""}

                          onChange={(e) => setEditStudentForm(prev => ({ ...prev, semester: e.target.value }))}

                          className="w-full h-9 sm:h-12 px-2.5 sm:px-4 text-xs sm:text-sm rounded-lg sm:rounded-xl border border-gray-200 focus:ring-4 focus:ring-blue-500/10 focus:border-blue-500 transition-all font-bold text-gray-800"

                        >

                          <option value="">SELECT SEMESTER</option>

                          {["1ST SEM", "2ND SEM", "3RD SEM", "4TH SEM", "5TH SEM", "6TH SEM", "7TH SEM", "8TH SEM"].map(opt => <option key={opt} value={opt}>{opt}</option>)}

                        </select>

                      </div>

                      <div>

                        <label className="block text-[8.5px] sm:text-[10px] font-black text-gray-500 uppercase tracking-wider sm:tracking-widest mb-1 sm:mb-1.5 px-0.5 sm:px-1 truncate">Section</label>

                        <select

                          value={editStudentForm.section || ""}

                          onChange={(e) => setEditStudentForm(prev => ({ ...prev, section: e.target.value.toUpperCase() }))}

                          className="w-full h-9 sm:h-12 px-2.5 sm:px-4 text-xs sm:text-sm rounded-lg sm:rounded-xl border border-gray-200 focus:ring-4 focus:ring-blue-500/10 focus:border-blue-500 transition-all font-bold text-gray-800 uppercase"

                        >

                          <option value="">SELECT SECTION</option>

                          {["A", "B", "C", "D", "E", "F"].map(opt => <option key={opt} value={opt}>{opt}</option>)}

                        </select>

                      </div>

                    </div>



                    {/* Hostel details */}

                    <div className="col-span-full border-b pb-2 pt-4">

                      <h4 className="text-[11px] sm:text-sm font-black text-blue-600 uppercase tracking-wider sm:tracking-widest">Hostel details</h4>

                    </div>



                    <div>

                      <label className="block text-[8.5px] sm:text-[10px] font-black text-gray-500 uppercase tracking-wider sm:tracking-widest mb-1 sm:mb-1.5 px-0.5 sm:px-1 truncate">Hostel Name</label>

                      <select

                        value={editStudentForm.hostelName?.toUpperCase() || ""}

                        onChange={(e) => setEditStudentForm(prev => ({ ...prev, hostelName: e.target.value }))}

                        className="w-full h-9 sm:h-12 px-2.5 sm:px-4 text-xs sm:text-sm rounded-lg sm:rounded-xl border border-gray-200 focus:ring-4 focus:ring-blue-500/10 focus:border-blue-500 transition-all font-bold text-gray-800"

                      >

                        <option value="">SELECT HOSTEL</option>

                        {hostels.map(h => <option key={h._id} value={h.name.toUpperCase()}>{h.name.toUpperCase()}</option>)}

                      </select>

                    </div>



                    <div className="grid grid-cols-3 gap-2 sm:gap-4 col-span-full">

                      <div>

                        <label className="block text-[8.5px] sm:text-[10px] font-black text-gray-500 uppercase tracking-wider sm:tracking-widest mb-1 sm:mb-1.5 px-0.5 sm:px-1 truncate">Room No</label>

                        <input

                          type="text"

                          value={editStudentForm.roomNumber || ""}

                          onChange={(e) => setEditStudentForm(prev => ({ ...prev, roomNumber: e.target.value.toUpperCase() }))}

                          className="w-full h-9 sm:h-12 px-2.5 sm:px-4 text-xs sm:text-sm rounded-lg sm:rounded-xl border border-gray-200 focus:ring-4 focus:ring-blue-500/10 focus:border-blue-500 transition-all font-bold text-gray-800"

                        />

                      </div>

                      <div>

                        <label className="block text-[8.5px] sm:text-[10px] font-black text-gray-500 uppercase tracking-wider sm:tracking-widest mb-1 sm:mb-1.5 px-0.5 sm:px-1 truncate">Floor Number</label>

                        <select

                          value={editStudentForm.floorNumber || ""}

                          onChange={(e) => setEditStudentForm(prev => ({ ...prev, floorNumber: e.target.value }))}

                          className="w-full h-9 sm:h-12 px-2.5 sm:px-4 text-xs sm:text-sm rounded-lg sm:rounded-xl border border-gray-200 focus:ring-4 focus:ring-blue-500/10 focus:border-blue-500 transition-all font-bold text-gray-800"

                        >

                          <option value="">SELECT FLOOR</option>

                          {["GND FLOOR", "1ST FLOOR", "2ND FLOOR", "3RD FLOOR", "4TH FLOOR"].map(opt => <option key={opt} value={opt}>{opt}</option>)}

                        </select>

                      </div>

                      <div>

                        <label className="block text-[8.5px] sm:text-[10px] font-black text-gray-500 uppercase tracking-wider sm:tracking-widest mb-1 sm:mb-1.5 px-0.5 sm:px-1 truncate">Joining Date</label>

                        <input

                          type="date"

                          value={editStudentForm.joiningDate ? new Date(editStudentForm.joiningDate).toISOString().split('T')[0] : ""}

                          onChange={(e) => setEditStudentForm(prev => ({ ...prev, joiningDate: e.target.value }))}

                          className="w-full h-9 sm:h-12 px-2.5 sm:px-4 text-xs sm:text-sm rounded-lg sm:rounded-xl border border-gray-200 focus:ring-4 focus:ring-blue-500/10 focus:border-blue-500 transition-all font-bold text-gray-800"

                        />

                      </div>

                    </div>



                    {/* Guardian details */}

                    <div className="col-span-full border-b pb-2 pt-4">

                      <h4 className="text-[11px] sm:text-sm font-black text-blue-600 uppercase tracking-wider sm:tracking-widest">Guardian details</h4>

                    </div>



                    <div>

                      <label className="block text-[8.5px] sm:text-[10px] font-black text-gray-500 uppercase tracking-wider sm:tracking-widest mb-1 sm:mb-1.5 px-0.5 sm:px-1 truncate">Father's Name</label>

                      <input

                        type="text"

                        value={editStudentForm.fatherName || ""}

                        onChange={(e) => setEditStudentForm(prev => ({ ...prev, fatherName: e.target.value.toUpperCase() }))}

                        className="w-full h-9 sm:h-12 px-2.5 sm:px-4 text-xs sm:text-sm rounded-lg sm:rounded-xl border border-gray-200 focus:ring-4 focus:ring-blue-500/10 focus:border-blue-500 transition-all font-bold text-gray-800"

                      />

                    </div>



                    <div>

                      <label className="block text-[8.5px] sm:text-[10px] font-black text-gray-500 uppercase tracking-wider sm:tracking-widest mb-1 sm:mb-1.5 px-0.5 sm:px-1 truncate">Father's No</label>

                      <input

                        type="tel"

                        value={editStudentForm.fatherNumber || ""}

                        onChange={(e) => setEditStudentForm(prev => ({ ...prev, fatherNumber: e.target.value }))}

                        className="w-full h-9 sm:h-12 px-2.5 sm:px-4 text-xs sm:text-sm rounded-lg sm:rounded-xl border border-gray-200 focus:ring-4 focus:ring-blue-500/10 focus:border-blue-500 transition-all font-bold text-gray-800"

                      />

                    </div>



                    <div>

                      <label className="block text-[8.5px] sm:text-[10px] font-black text-gray-500 uppercase tracking-wider sm:tracking-widest mb-1 sm:mb-1.5 px-0.5 sm:px-1 truncate">Mother's Name</label>

                      <input

                        type="text"

                        value={editStudentForm.motherName || ""}

                        onChange={(e) => setEditStudentForm(prev => ({ ...prev, motherName: e.target.value.toUpperCase() }))}

                        className="w-full h-9 sm:h-12 px-2.5 sm:px-4 text-xs sm:text-sm rounded-lg sm:rounded-xl border border-gray-200 focus:ring-4 focus:ring-blue-500/10 focus:border-blue-500 transition-all font-bold text-gray-800"

                      />

                    </div>



                    <div>

                      <label className="block text-[8.5px] sm:text-[10px] font-black text-gray-500 uppercase tracking-wider sm:tracking-widest mb-1 sm:mb-1.5 px-0.5 sm:px-1 truncate">Mother's No</label>

                      <input

                        type="tel"

                        value={editStudentForm.motherNumber || ""}

                        onChange={(e) => setEditStudentForm(prev => ({ ...prev, motherNumber: e.target.value }))}

                        className="w-full h-9 sm:h-12 px-2.5 sm:px-4 text-xs sm:text-sm rounded-lg sm:rounded-xl border border-gray-200 focus:ring-4 focus:ring-blue-500/10 focus:border-blue-500 transition-all font-bold text-gray-800"

                      />

                    </div>



                    {/* Address info */}

                    <div className="col-span-full border-b pb-2 pt-4">

                      <h4 className="text-[11px] sm:text-sm font-black text-blue-600 uppercase tracking-wider sm:tracking-widest">Address Information</h4>

                    </div>



                    <div className="col-span-full">

                      <label className="block text-[8.5px] sm:text-[10px] font-black text-gray-500 uppercase tracking-wider sm:tracking-widest mb-1 sm:mb-1.5 px-0.5 sm:px-1 truncate">Permanent Address</label>

                      <input

                        type="text"

                        value={editStudentForm.permanentAddress || editStudentForm.homePinCode || ""}

                        onChange={(e) => setEditStudentForm(prev => ({ 

                          ...prev, 

                          permanentAddress: e.target.value.toUpperCase(),

                          homePinCode: e.target.value.toUpperCase()

                        }))}

                        className="w-full h-9 sm:h-12 px-2.5 sm:px-4 text-xs sm:text-sm rounded-lg sm:rounded-xl border border-gray-200 focus:ring-4 focus:ring-blue-500/10 focus:border-blue-500 transition-all font-bold text-gray-800"

                      />

                    </div>



                    <div>

                      <label className="block text-[8.5px] sm:text-[10px] font-black text-gray-500 uppercase tracking-wider sm:tracking-widest mb-1 sm:mb-1.5 px-0.5 sm:px-1 truncate">Home State</label>

                      <select

                        value={editStudentForm.homeState || ""}

                        onChange={(e) => setEditStudentForm(prev => ({ ...prev, homeState: e.target.value }))}

                        className="w-full h-9 sm:h-12 px-2.5 sm:px-4 text-xs sm:text-sm rounded-lg sm:rounded-xl border border-gray-200 focus:ring-4 focus:ring-blue-500/10 focus:border-blue-500 transition-all font-bold text-gray-800"

                      >

                        <option value="">SELECT STATE</option>

                        {["ANDHRA PRADESH", "ARUNACHAL PRADESH", "ASSAM", "BIHAR", "CHHATTISGARH", "GOA", "GUJARAT", "HARYANA", "HIMACHAL PRADESH", "JAMMU & KASHMIR", "JHARKHAND", "KARNATAKA", "KERALA", "MADHYA PRADESH", "MAHARASHTRA", "MANIPUR", "MEGHALAYA", "MIZORAM", "NAGALAND", "ODISHA", "PUNJAB", "RAJASTHAN", "SIKKIM", "TAMIL NADU", "TELANGANA", "TRIPURA", "UTTAR PRADESH", "UTTARAKHAND", "WEST BENGAL"].map(s => <option key={s} value={s}>{s}</option>)}

                      </select>

                    </div>



                    {/* Local Guardian */}

                    <div className="col-span-full border-b pb-2 pt-4">

                      <h4 className="text-[11px] sm:text-sm font-black text-blue-600 uppercase tracking-wider sm:tracking-widest">Local Guardian Details</h4>

                    </div>



                    <div className="col-span-full">

                      <label className="block text-[8.5px] sm:text-[10px] font-black text-gray-500 uppercase tracking-wider sm:tracking-widest mb-1 sm:mb-1.5 px-0.5 sm:px-1 truncate">Guardian Address</label>

                      <input

                        type="text"

                        value={editStudentForm.localGuardianAddress || ""}

                        onChange={(e) => setEditStudentForm(prev => ({ ...prev, localGuardianAddress: e.target.value.toUpperCase() }))}

                        className="w-full h-9 sm:h-12 px-2.5 sm:px-4 text-xs sm:text-sm rounded-lg sm:rounded-xl border border-gray-200 focus:ring-4 focus:ring-blue-500/10 focus:border-blue-500 transition-all font-bold text-gray-800"

                      />

                    </div>



                    <div>

                      <label className="block text-[8.5px] sm:text-[10px] font-black text-gray-500 uppercase tracking-wider sm:tracking-widest mb-1 sm:mb-1.5 px-0.5 sm:px-1 truncate">Guardian Mobile No</label>

                      <input

                        type="tel"

                        value={editStudentForm.localGuardianPhoneNumber || ""}

                        onChange={(e) => setEditStudentForm(prev => ({ ...prev, localGuardianPhoneNumber: e.target.value }))}

                        className="w-full h-9 sm:h-12 px-2.5 sm:px-4 text-xs sm:text-sm rounded-lg sm:rounded-xl border border-gray-200 focus:ring-4 focus:ring-blue-500/10 focus:border-blue-500 transition-all font-bold text-gray-800"

                      />

                    </div>



                    {/* Dynamic Custom Onboarding Fields */}

                    {(() => {

                      const standardFieldIds = new Set([

                        'name', 'email', 'phoneNumber', 'gender', 'dob', 'category', 'erpInformation',

                        'registrationId', 'collegeName', 'branch', 'year', 'semester', 'section', 'hostelName',

                        'roomNumber', 'floorNumber', 'joiningDate', 'fatherName', 'fatherNumber',

                        'motherName', 'motherNumber', 'homePinCode', 'homeState', 'permanentAddress', 'address', 'homeAddress', 'permanent_address', 'fullAddress',

                        'localGuardianAddress', 'localGuardianPhoneNumber', 'profilePicture'

                      ]);

                      const customFields = savedFormBuilderConfig.filter(f => {

                        if (!f.visible) return false;

                        if (standardFieldIds.has(f.id)) return false;

                        

                        // Exclude Gender from Custom Fields list since it is already rendered standardly in Personal Info

                        const labelLower = (f.label || "").toLowerCase().trim();

                        const idLower = (f.id || "").toLowerCase().trim();

                        if (labelLower === 'gender' || labelLower === 'sex') return false;

                        

                        // Exclude Permanent Address from Custom Fields since it is already rendered standardly under Address Information

                        if (labelLower.includes('permanent address') || labelLower.includes('home address') || idLower.includes('permanentaddress') || idLower.includes('address')) return false;

                        

                        return true;

                      });

                      if (customFields.length === 0) return null;

                      return (

                        <>

                          <div className="col-span-full border-b pb-2 pt-4">

                            <h4 className="text-[11px] sm:text-sm font-black text-blue-600 uppercase tracking-wider sm:tracking-widest">Custom Onboarding Fields</h4>

                          </div>

                          {customFields.map((field) => (

                            <div key={field.id} className={field.type === 'textarea' ? 'col-span-full' : ''}>

                              <label className="block text-[8.5px] sm:text-[10px] font-black text-gray-500 uppercase tracking-wider sm:tracking-widest mb-1 sm:mb-1.5 px-0.5 sm:px-1 truncate">

                                {field.label}

                              </label>

                              {field.type === 'select' ? (

                                <select

                                  value={editStudentForm.dynamicFields?.[field.id] || ""}

                                  onChange={(e) => setEditStudentForm(prev => ({

                                    ...prev,

                                    dynamicFields: {

                                      ...(prev.dynamicFields || {}),

                                      [field.id]: e.target.value

                                    }

                                  }))}

                                  className="w-full h-9 sm:h-12 px-2.5 sm:px-4 text-xs sm:text-sm rounded-lg sm:rounded-xl border border-gray-200 focus:ring-4 focus:ring-blue-500/10 focus:border-blue-500 transition-all font-bold text-gray-800 uppercase"

                                >

                                  <option value="">SELECT {field.label.toUpperCase()}</option>

                                  {field.options?.map((opt: string) => (

                                    <option key={opt} value={opt.toUpperCase()}>{opt.toUpperCase()}</option>

                                  ))}

                                </select>

                              ) : field.type === 'textarea' ? (

                                <textarea

                                  value={editStudentForm.dynamicFields?.[field.id] || ""}

                                  onChange={(e) => setEditStudentForm(prev => ({

                                    ...prev,

                                    dynamicFields: {

                                      ...(prev.dynamicFields || {}),

                                      [field.id]: e.target.value.toUpperCase()

                                    }

                                  }))}

                                  className="w-full p-4 rounded-xl border border-gray-200 focus:ring-4 focus:ring-blue-500/10 focus:border-blue-500 transition-all font-bold text-gray-800 text-xs uppercase min-h-[80px]"

                                />

                              ) : (

                                <input

                                  type={field.type === 'number' ? 'number' : 'text'}

                                  value={editStudentForm.dynamicFields?.[field.id] || ""}

                                  onChange={(e) => setEditStudentForm(prev => ({

                                    ...prev,

                                    dynamicFields: {

                                      ...(prev.dynamicFields || {}),

                                      [field.id]: field.type === 'number' ? e.target.value : e.target.value.toUpperCase()

                                    }

                                  }))}

                                  className="w-full h-9 sm:h-12 px-2.5 sm:px-4 text-xs sm:text-sm rounded-lg sm:rounded-xl border border-gray-200 focus:ring-4 focus:ring-blue-500/10 focus:border-blue-500 transition-all font-bold text-gray-800 uppercase"

                                />

                              )}

                            </div>

                          ))}

                        </>

                      );

                    })()}



                  </div>

                </form>

              </div>



              {/* Modal Footer */}

              <div className="px-3 py-2.5 sm:p-4 md:p-6 border-t bg-gray-50 flex items-center justify-end gap-2.5 sm:gap-4 sticky bottom-0 z-10">

                <button

                  type="button"

                  onClick={() => handleClose()}

                  className="px-4 py-2 sm:px-6 sm:py-3 rounded-lg sm:rounded-xl border border-gray-200 bg-white text-gray-600 font-bold hover:bg-gray-100 transition-all text-xs sm:text-sm"

                >

                  Cancel

                </button>

                <button

                  type="submit"

                  form="editStudentForm"

                  disabled={isUpdatingStudent}

                  className="px-5 py-2 sm:px-8 sm:py-3 rounded-lg sm:rounded-xl bg-blue-600 text-white font-black hover:bg-blue-700 transition-all text-xs sm:text-sm shadow-lg shadow-blue-100 disabled:opacity-50 flex items-center gap-2"

                >

                  {isUpdatingStudent ? (

                    <>

                      <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />

                      Updating...

                    </>

                  ) : "Save Changes"}

                </button>

              </div>

            </div>

          </div>
  );
}
