"use client";

import React from "react";
import { showToast } from "@/lib/toast";
import { buildDefaultFormBuilderConfig } from "@/lib/formTemplates";

interface AdminAddStudentTabProps {
  currentTab: string;
  setCurrentTab: React.Dispatch<React.SetStateAction<any>>;
  isWarden: boolean;
  authorizedHostels: any[];
  hostels: any[];
  formBuilderFields: any[];
  addStudentForm: any;
  setAddStudentForm: React.Dispatch<React.SetStateAction<any>>;
  duplicateWarnings: any;
  setDuplicateWarnings: React.Dispatch<React.SetStateAction<any>>;
  checkFieldUniqueness: (key: string, val: any) => Promise<any>;
  isSavingStudent: boolean;
  handleSaveManualStudent: (e: React.FormEvent) => Promise<void> | void;
  isWardenCameraOpen: boolean;
  wardenVideoRef: React.RefObject<HTMLVideoElement | null>;
  startWardenCamera: () => void;
  stopWardenCamera: () => void;
  captureWardenPhoto: (fieldId: string) => Promise<void> | void;
  validateAndProcessBiometricPhoto: (canvasOrImg: HTMLCanvasElement | HTMLImageElement) => Promise<any>;
}

export default function AdminAddStudentTab({
  currentTab,
  setCurrentTab,
  isWarden,
  authorizedHostels,
  hostels,
  formBuilderFields,
  addStudentForm,
  setAddStudentForm,
  duplicateWarnings,
  setDuplicateWarnings,
  checkFieldUniqueness,
  isSavingStudent,
  handleSaveManualStudent,
  isWardenCameraOpen,
  wardenVideoRef,
  startWardenCamera,
  stopWardenCamera,
  captureWardenPhoto,
  validateAndProcessBiometricPhoto,
}: AdminAddStudentTabProps) {
  return (
              <div className={currentTab === 'add_student' ? 'block space-y-6' : 'hidden'}>

                  <div>

                    <h2 className="text-xs sm:text-sm md:text-sm font-bold text-foreground tracking-tight leading-snug">Manual Student Registration</h2>

                    <p className="text-[10px] sm:text-xs text-secondary font-medium tracking-tight mt-0.5">Pre-register a student directly in the database. They can link their credentials later by logging in with their email.</p>

                  </div>



                  <form onSubmit={handleSaveManualStudent} className="bg-white p-6 rounded-2xl border-2 border-slate-100 shadow-sm space-y-6 text-left">

                    {/* Render fields grouped by sections */}

                    {(() => {

                      // Get all unique sections

                      const defaultFields = formBuilderFields.length > 0
                        ? formBuilderFields
                        : buildDefaultFormBuilderConfig({
                            tenantSlug: typeof window !== "undefined"
                              ? (new URLSearchParams(window.location.search).get("tenant") || localStorage.getItem("lastTenantSlug"))
                              : null
                          });



                      // Ensure registration fields and email are present

                      const registrationFields = [

                        { id: "email", label: "Email Address", type: "email", required: true, section: "Personal" },

                        { id: "hostelName", label: "Hostel Name", type: "select", options: hostels.map(h => h.name.toUpperCase()), required: true, section: "Registration" },

                        { id: "floorNumber", label: "Floor Number", type: "select", options: ["GND FLOOR", "1ST FLOOR", "2ND FLOOR", "3RD FLOOR"], required: true, section: "Registration" },

                        { id: "roomNumber", label: "Room Number", type: "text", required: true, section: "Registration" },

                      ];



                      // Combine them and deduplicate by id

                      const allFields = [...defaultFields];

                      registrationFields.forEach(rf => {

                        if (!allFields.some(af => af.id === rf.id)) {

                          allFields.push(rf);

                        }

                      });



                      const sections = ["Personal", "Academic", "Registration", "Guardian", "Address", "Local Guardian"];

                      

                      return (

                        <div className="space-y-8">

                          {sections.map(sec => {

                            const secFields = allFields.filter(f => f.section === sec);

                            if (secFields.length === 0) return null;



                            return (

                              <div key={sec} className="space-y-4 text-left">

                                <h3 className="text-[10.5px] sm:text-xs font-bold text-blue-600 uppercase tracking-wider border-b border-slate-100 pb-1.5">{sec} Details</h3>

                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">

                                    {secFields.map(field => {

                                    // Custom rule: if Warden is registering, hostelName is locked to their hostel only if they manage a single hostel

                                    const isHostelLocked = isWarden && field.id === "hostelName" && authorizedHostels.length <= 1;

                                    const lockedValue = isWarden ? (authorizedHostels[0] || "") : "";



                                    return (

                                      <div key={field.id} className="space-y-1">

                                        <label className="text-[10px] font-black text-slate-500 uppercase tracking-wider flex items-center gap-0.5">

                                          {field.label}

                                          {field.required && <span className="text-red-500">*</span>}

                                        </label>



                                        {field.type === "image" || field.id === "profilePicture" || field.id === "profilephoto" ? (

                                           <div className="space-y-2 border-2 border-dashed border-slate-200 p-4 rounded-xl flex flex-col items-center justify-center bg-slate-50 hover:bg-slate-100/50 transition-all min-h-[140px] w-full">

                                             {addStudentForm[field.id] ? (

                                               <div className="flex flex-col items-center gap-2">

                                                 <img

                                                   src={addStudentForm[field.id]}

                                                   alt="Profile Preview"

                                                   className="w-24 h-24 rounded-2xl object-cover border-2 border-blue-500 shadow-md"

                                                 />

                                                 {addStudentForm.faceDescriptor && Array.isArray(addStudentForm.faceDescriptor) && addStudentForm.faceDescriptor.length === 128 && (

                                                   <span className="text-[9px] font-black text-green-700 bg-green-50 border border-green-200 px-2 py-0.5 rounded-full uppercase tracking-wider flex items-center gap-1">

                                                     <span className="w-1.5 h-1.5 rounded-full bg-green-500"></span>

                                                     ✓ 128-D Vector Active

                                                   </span>

                                                 )}

                                                 <button

                                                   type="button"

                                                   onClick={() => setAddStudentForm(prev => {

                                                     const updated = { ...prev };

                                                     delete updated[field.id];

                                                     delete updated.faceDescriptor;

                                                     delete updated.faceFivePoints;

                                                     delete updated.faceFivePointsDims;

                                                     return updated;

                                                   })}

                                                   className="px-3 py-1 bg-red-50 text-red-600 hover:bg-red-100 text-[10px] font-black uppercase tracking-wider rounded-lg transition-all border border-red-100"

                                                 >

                                                   Remove Photo

                                                 </button>

                                               </div>

                                             ) : isWardenCameraOpen ? (

                                               <div className="flex flex-col items-center gap-3 w-full max-w-[260px]">

                                                 <video

                                                   ref={wardenVideoRef}

                                                   autoPlay

                                                   playsInline

                                                   className="w-full aspect-[4/3] rounded-xl object-cover border border-slate-200 bg-black"

                                                 />

                                                 <div className="flex gap-2">

                                                   <button

                                                     type="button"

                                                     onClick={() => captureWardenPhoto(field.id)}

                                                     className="px-4 py-1.5 bg-blue-600 text-white hover:bg-blue-700 text-[10px] font-black uppercase tracking-wider rounded-lg transition-all flex items-center gap-1.5 shadow-sm active:scale-95"

                                                   >

                                                     📸 Capture

                                                   </button>

                                                   <button

                                                     type="button"

                                                     onClick={stopWardenCamera}

                                                     className="px-4 py-1.5 bg-slate-200 text-slate-700 hover:bg-slate-300 text-[10px] font-black uppercase tracking-wider rounded-lg transition-all"

                                                   >

                                                     Cancel

                                                   </button>

                                                 </div>

                                               </div>

                                             ) : (

                                               <div className="flex flex-col sm:flex-row items-center gap-2 w-full justify-center">

                                                 <label className="px-4 py-2.5 bg-blue-50 text-blue-600 hover:bg-blue-100 text-[10px] font-black uppercase tracking-wider rounded-xl transition-all cursor-pointer flex items-center gap-1.5 border border-blue-200 shadow-sm">

                                                   📁 Choose Photo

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

                                                               showToast(`❌ ${res.error}`, "error");

                                                               e.target.value = "";

                                                               return;

                                                             }

                                                             setAddStudentForm(prev => ({ 

                                                               ...prev, 

                                                               [field.id]: rawDataUrl,

                                                               faceDescriptor: res.descriptor,

                                                               ...(res.fivePoints ? { faceFivePoints: res.fivePoints, faceFivePointsDims: res.fivePointsDims } : {}),

                                                             }));

                                                             showToast(`✅ Uploaded photo accepted! Sharpness: ${res.score}% (${res.fivePoints ? "128-D + 512-D Ready" : "128-D Vector Ready"})`, "success");

                                                           };

                                                           img.src = rawDataUrl;

                                                         };

                                                         reader.readAsDataURL(file);

                                                       }

                                                     }}

                                                   />

                                                 </label>

                                                 <button

                                                   type="button"

                                                   onClick={startWardenCamera}

                                                   className="px-4 py-2.5 bg-purple-50 text-purple-600 hover:bg-purple-100 text-[10px] font-black uppercase tracking-wider rounded-xl transition-all flex items-center gap-1.5 border border-purple-200 shadow-sm"

                                                 >

                                                   📷 Open Camera

                                                 </button>

                                               </div>

                                             )}

                                           </div>

                                         ) : field.type === "select" ? (

                                          <select

                                            disabled={isHostelLocked}

                                            value={isHostelLocked ? lockedValue : (addStudentForm[field.id] || "")}

                                            onChange={(e) => setAddStudentForm(prev => ({ ...prev, [field.id]: e.target.value }))}

                                            required={field.required}

                                            className="w-full h-11 px-4 rounded-xl border-2 border-slate-100 text-sm focus:border-blue-500 focus:outline-none transition-all shadow-sm bg-white"

                                          >

                                            <option value="">Select {field.label}...</option>

                                            {(field.options || []).filter((opt: string) => {

                                              if (field.id === "hostelName" && isWarden) {

                                                return authorizedHostels.map(h => h.toUpperCase().trim()).includes(opt.toUpperCase().trim());

                                              }

                                              return true;

                                            }).map((opt: string) => {

                                              const val = field.id === "hostelName" ? opt.toUpperCase() : opt;

                                              return <option key={opt} value={val}>{val}</option>;

                                            })}

                                          </select>

                                        ) : field.type === "textarea" ? (

                                           <div className="w-full space-y-1">

                                             <textarea

                                               value={addStudentForm[field.id] || ""}

                                               onChange={(e) => setAddStudentForm(prev => ({ ...prev, [field.id]: e.target.value }))}

                                               required={field.required}

                                               placeholder={field.label.toLowerCase().includes("address") ? "🏡 VILLAGE FORMAT: Devendra Singh, Village Rampur, Post Office Kolar, Near Government Primary School, Tehsil Huzur, Bhopal, Madhya Pradesh, PIN: 462042\n\n🏙️ CITY FORMAT: Rahul Sharma, Flat 402, Alpine Apartments, 12th Main Road, Indiranagar, Bengaluru, Karnataka, PIN: 560038" : `Enter ${field.label.toLowerCase()}`}

                                               className="w-full p-3.5 rounded-xl border-2 border-slate-100 text-[11px] font-medium placeholder:text-[9px] placeholder:font-bold placeholder:leading-normal focus:border-blue-500 focus:outline-none transition-all shadow-sm bg-white"

                                               rows={5}

                                             />

                                             {field.label.toLowerCase().includes("address") && (() => {

                                               const addressVal = addStudentForm[field.id] || "";

                                               const pinMatch = addressVal.match(/\b\d{6}\b/);

                                               return pinMatch ? (

                                                 <p className="text-[10px] text-green-600 font-bold uppercase tracking-wider pl-1 flex items-center gap-1 mt-0.5">

                                                   <span>✅ PIN Code Detected:</span>

                                                   <span className="font-mono bg-green-50 px-1.5 py-0.5 rounded border border-green-200">{pinMatch[0]}</span>

                                                 </p>

                                               ) : (

                                                 <p className="text-[10px] text-amber-600 font-bold uppercase tracking-wider pl-1 flex items-center gap-1 mt-0.5 animate-pulse">

                                                   <span>⚠️ Missing 6-digit PIN Code in address (e.g. 485001)</span>

                                                 </p>

                                               );

                                             })()}

                                            </div>

                                        ) : (

                                           <div className="w-full text-left">

                                             <input

                                               type={field.type === "date" ? "date" : field.type === "tel" ? "tel" : "text"}

                                               value={addStudentForm[field.id] || ""}

                                               onChange={(e) => {

                                                  let val = e.target.value;

                                                  const isPhoneField = field.type === "tel" || 

                                                                       field.id === "phoneNumber" || 

                                                                       field.id === "fatherNumber" || 

                                                                       field.id === "motherNumber" || 

                                                                       field.id === "localGuardianPhoneNumber";

                                                  

                                                  if (isPhoneField) {

                                                    val = val.replace(/\D/g, "");

                                                    if (val.length > 10) val = val.slice(0, 10);

                                                    

                                                    if (val.length > 0 && val.length < 10) {

                                                      setDuplicateWarnings(prev => ({

                                                        ...prev,

                                                        [field.id]: "⚠️ Must be exactly 10 digits"

                                                      }));

                                                    } else if (val.length === 10 && !/^[6-9]/.test(val)) {

                                                      setDuplicateWarnings(prev => ({

                                                        ...prev,

                                                        [field.id]: "⚠️ Must start with 6, 7, 8, or 9"

                                                      }));

                                                    } else {

                                                      setDuplicateWarnings(prev => {

                                                        const updated = { ...prev };

                                                        delete updated[field.id];

                                                        return updated;

                                                      });

                                                    }

                                                  } else if (field.id !== "email" && !field.id.toLowerCase().includes("email") && field.type !== "date" && typeof val === "string") {

                                                    val = val.toUpperCase();

                                                  }

                                                  

                                                  setAddStudentForm(prev => ({ ...prev, [field.id]: val }));

                                                  if (field.id === "phoneNumber" || field.id === "email" || field.id === "erpInformation") {

                                                    checkFieldUniqueness(field.id, val);

                                                  }

                                                }}

                                                onBlur={(e) => {

                                                  const val = e.target.value;

                                                  const isPhoneField = field.type === "tel" || 

                                                                       field.id === "phoneNumber" || 

                                                                       field.id === "fatherNumber" || 

                                                                       field.id === "motherNumber" || 

                                                                       field.id === "localGuardianPhoneNumber";

                                                  

                                                  if (isPhoneField) {

                                                    if (val.length > 0 && val.length < 10) {

                                                      setDuplicateWarnings(prev => ({

                                                        ...prev,

                                                        [field.id]: "⚠️ Must be exactly 10 digits"

                                                      }));

                                                    } else if (val.length === 10 && !/^[6-9]/.test(val)) {

                                                      setDuplicateWarnings(prev => ({

                                                        ...prev,

                                                        [field.id]: "⚠️ Must start with 6, 7, 8, or 9"

                                                      }));

                                                    } else {

                                                      if (field.id === "phoneNumber") {

                                                        checkFieldUniqueness(field.id, val);

                                                      } else {

                                                        setDuplicateWarnings(prev => {

                                                          const updated = { ...prev };

                                                          delete updated[field.id];

                                                          return updated;

                                                        });

                                                      }

                                                    }

                                                  } else if (field.id === "phoneNumber" || field.id === "email" || field.id === "erpInformation") {

                                                    checkFieldUniqueness(field.id, val);

                                                  }

                                                }}

                                               required={field.required}

                                               placeholder={`Enter ${field.label.toLowerCase()}...`}

                                               className={`w-full h-11 px-4 rounded-xl border-2 text-sm focus:outline-none transition-all shadow-sm ${

                                                 duplicateWarnings[field.id]

                                                   ? "border-red-200 focus:border-red-500 text-red-900 bg-red-50/10"

                                                   : "border-slate-100 focus:border-blue-500 bg-white"

                                               }`}

                                             />

                                             {duplicateWarnings[field.id] && (

                                               <p className="text-[10px] text-red-500 font-extrabold mt-1 tracking-tight uppercase">

                                                 {duplicateWarnings[field.id]}

                                               </p>

                                             )}

                                           </div>

                                         )}

                                      </div>

                                    );

                                  })}

                                </div>

                              </div>

                            );

                          })}



                          <div className="pt-4 border-t border-slate-100 flex items-center justify-end gap-3">

                            <button

                              type="button"

                              onClick={() => {

                                setAddStudentForm({});

                                setCurrentTab("permissions");

                              }}

                              className="px-6 py-2.5 rounded-xl border border-slate-200 text-slate-500 font-black text-xs uppercase tracking-wider hover:bg-slate-50 transition-all"

                            >

                              Cancel

                            </button>

                            <button

                              type="submit"

                              disabled={isSavingStudent}

                              className="px-6 py-2.5 rounded-xl bg-blue-600 text-white font-black text-xs uppercase tracking-wider hover:bg-blue-700 active:scale-95 transition-all shadow-lg shadow-blue-200 disabled:opacity-70 flex items-center gap-2"

                            >

                              {isSavingStudent ? (

                                <>

                                  <svg className="animate-spin h-4 w-4 text-white" fill="none" viewBox="0 0 24 24">

                                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />

                                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />

                                  </svg>

                                  Saving...

                                </>

                              ) : (

                                "Save Student Profile"

                              )}

                            </button>

                          </div>

                        </div>

                      );

                    })()}

                  </form>

                </div>
  );
}
