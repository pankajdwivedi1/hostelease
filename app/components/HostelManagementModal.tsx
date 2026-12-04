"use client";

import { useState, useEffect, useMemo } from "react";
import Barcode from "react-barcode";
import { showConfirm, showPrompt, showToast } from "@/lib/toast";
import { formatDateDDMMYYYY, formatDateTimeDDMMYYYY, formatDateTimeWithSecondsDDMMYYYY } from "@/lib/dateFormat";

interface HostelLogItem {
  id: string;
  hostelName: string;
  actionType: 'ADD' | 'DELETE' | 'UPDATE' | 'ONBOARD';
  studentName: string;
  erpId: string;
  changeSummary?: string;
  operator: string;
  createdAt: string;
}

function HostelLogsButton({ hostelName, onClick }: { hostelName: string; onClick: () => void }) {
  const [logsCount, setLogsCount] = useState<number | null>(null);

  useEffect(() => {
    let active = true;
    async function loadCount() {
      try {
        const res = await fetch(`/api/hostels/logs?hostelName=${encodeURIComponent(hostelName)}`);
        if (!res.ok) return;
        const data = await res.json();
        if (data && data.success && active) {
          setLogsCount(data.logs?.length || 0);
        }
      } catch (err) {
        console.warn("Failed to load logs count for " + hostelName, err);
      }
    }
    loadCount();

    // ⚡ Event-driven real-time update: updates instantly when server publishes an event, no 4s polling
    let eventSource: EventSource | null = null;
    try {
      eventSource = new EventSource("/api/admin/events");
      eventSource.addEventListener("hostel_activity", (e: MessageEvent) => {
        try {
          const payload = JSON.parse(e.data);
          if (!payload.hostelName || payload.hostelName.toUpperCase().trim() === hostelName.toUpperCase().trim()) {
            loadCount();
          }
        } catch (parseErr) {}
      });
    } catch (e) {}

    return () => {
      active = false;
      if (eventSource) eventSource.close();
    };
  }, [hostelName]);

  return (
    <button
      type="button"
      onClick={onClick}
      className="bg-white border border-slate-200/80 hover:border-indigo-200 hover:bg-slate-50/50 transition-colors p-2 rounded-lg flex items-center gap-1.5 text-[9px] font-black uppercase tracking-wider text-slate-700 shadow-sm shrink-0"
    >
      <span className="flex items-center gap-1 text-slate-700">
        📋 Activity Logs
      </span>
      {logsCount !== null && (
        <span className="bg-indigo-50 text-indigo-700 px-1.5 py-0.5 rounded font-black border border-indigo-100">
          {logsCount}
        </span>
      )}
    </button>
  );
}

function DeletedStudentProfileModal({
  student,
  hostelName,
  onClose,
  onRestore,
  onPermanentDelete,
  isProcessingAction
}: {
  student: any;
  hostelName: string;
  onClose: () => void;
  onRestore: (student: any) => void;
  onPermanentDelete: (studentId: string, studentName: string) => void;
  isProcessingAction: boolean;
}) {
  const [zoomedImage, setZoomedImage] = useState<string | null>(null);

  if (!student) return null;

  const snap = student.snapshot || {};
  const sName = student.studentName || "Unknown Student";
  const sReg = student.registrationId && student.registrationId !== "N/A" ? student.registrationId : (snap.registrationId || "");
  const sErp = student.erpId && student.erpId !== "N/A" ? student.erpId : (snap.erpId || snap.erpInformation || "");
  const sPhone = student.phoneNumber && student.phoneNumber !== "N/A" ? student.phoneNumber : (snap.studentPhone || snap.phoneNumber || "");
  const sRoom = student.roomNumber && student.roomNumber !== "N/A" ? student.roomNumber : (snap.roomNumber || "Unassigned");
  const sFloor = student.floorNumber || snap.floorNumber || snap.floor_number || "";
  const sCollege = student.collegeName || snap.collegeName || snap.college_name || "";
  const sBranch = student.branch || snap.branch || "";
  const sYear = student.year || snap.year || "";
  const sSem = student.semester || snap.semester || "";
  const sSec = student.section || snap.section || "";
  const sFather = student.fatherName || snap.fatherName || snap.father_name || "";
  const sFatherPhone = student.fatherNumber || snap.fatherNumber || snap.father_number || "";
  const sMother = student.motherName || snap.motherName || snap.mother_name || "";
  const sMotherPhone = student.motherNumber || snap.motherNumber || snap.mother_number || "";
  const sAddress = student.permanentAddress || snap.permanentAddress || snap.permanent_address || "";
  const sState = student.homeState || snap.homeState || snap.home_state || "";
  const sEmail = student.email || snap.email || "";
  const sDob = student.dob || snap.dob || "";
  const sGender = student.gender || snap.gender || "";
  const sCategory = student.category || snap.category || "";
  const sJoined = student.joiningDate || snap.joiningDate || snap.joining_date || "";
  const sPic = student.profilePicture || snap.profilePicture || snap.profile_picture || null;
  const barcodeValue = sReg || sErp || student.studentId || "ARCHIVED";

  return (
    <div className="fixed inset-0 z-[80] bg-black/70 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4 animate-in fade-in duration-200" onClick={onClose}>
      <div className="bg-white w-full max-w-2xl rounded-t-3xl sm:rounded-2xl max-h-[92vh] flex flex-col shadow-2xl overflow-hidden border border-rose-200 animate-in slide-in-from-bottom-5 duration-200" onClick={(e) => e.stopPropagation()}>
        
        {/* Sticky Header with Red Accent */}
        <div className="px-4 py-3 sm:px-6 sm:py-3.5 border-b border-rose-100 flex items-center justify-between bg-rose-50/60 sticky top-0 z-20">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-red-600 animate-pulse"></span>
            <h2 className="text-sm sm:text-base font-black text-rose-950 uppercase tracking-tight">Archived Student Profile</h2>
            <span className="px-2 py-0.5 rounded-md text-[9px] font-black uppercase tracking-wider bg-rose-100 text-rose-700 border border-rose-200">
              Deleted
            </span>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full border border-rose-200 bg-white text-slate-500 hover:text-red-700 hover:bg-rose-50 flex items-center justify-center transition-all font-bold text-sm shadow-2xs cursor-pointer"
          >
            ✕
          </button>
        </div>

        {/* Scrollable Content Container */}
        <div className="p-4 sm:p-6 overflow-y-auto space-y-3.5">
          
          {/* Hero Card with Rose/Red theme */}
          <div className="bg-gradient-to-br from-rose-50/90 via-red-50/40 to-slate-50 rounded-2xl p-3.5 sm:p-4 border border-rose-200 shadow-2xs">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4">
              
              {/* Left Side: Avatar & Info */}
              <div className="flex items-start gap-3.5 sm:gap-4 min-w-0 flex-1">
                <div
                  className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl border-2 border-white shadow-md overflow-hidden flex-shrink-0 cursor-pointer relative group bg-rose-100"
                  onClick={() => sPic && setZoomedImage(sPic)}
                >
                  {sPic ? (
                    <img src={sPic} alt={sName} className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full bg-rose-100 text-rose-700 flex items-center justify-center font-black text-lg sm:text-xl border border-rose-200">
                      {sName.charAt(0).toUpperCase()}
                    </div>
                  )}
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-1.5 mb-1 flex-wrap min-w-0">
                    <h3 className="text-sm sm:text-base font-black text-slate-900 leading-snug tracking-tight uppercase" title={sName}>
                      {sName}
                    </h3>
                    <span className="shrink-0 px-2 py-0.5 rounded-md text-[9px] font-black uppercase tracking-wider bg-rose-100 text-rose-700 border border-rose-200 flex items-center gap-1 shadow-2xs">
                      <span>🗑️</span>
                      <span>DELETED</span>
                    </span>
                  </div>

                  <p className="text-xs text-slate-500 font-semibold truncate mb-1.5">{sEmail || "No email on record"}</p>

                  <div className="flex flex-wrap items-center gap-1.5 text-[9px] font-bold">
                    <span className="px-2 py-0.5 bg-amber-50 text-amber-800 border border-amber-200 rounded-md">
                      🔒 ARCHIVED SNAPSHOT
                    </span>
                    {student.gatePassCount > 0 && (
                      <span className="px-2 py-0.5 bg-indigo-50 text-indigo-700 border border-indigo-200 rounded-md">
                        📜 {student.gatePassCount} Outing Pass(es)
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* Right Side: Registration & Barcode Ticket */}
              {(sReg || sErp) && (
                <div className="w-full sm:w-auto sm:min-w-[220px] sm:max-w-[250px] bg-white/95 rounded-xl border border-rose-200 p-2.5 shadow-2xs">
                  <div className="grid grid-cols-2 gap-2 text-left mb-1">
                    {sReg && (
                      <div>
                        <p className="text-[8px] font-black text-rose-500 tracking-widest uppercase">Registration ID</p>
                        <p className="text-xs font-black text-rose-950 leading-tight">{sReg}</p>
                      </div>
                    )}
                    {sErp && (
                      <div className="text-right">
                        <p className="text-[8px] font-black text-rose-500 tracking-widest uppercase">ERP ID</p>
                        <p className="text-xs font-black text-rose-950 leading-tight">{sErp}</p>
                      </div>
                    )}
                  </div>
                  <div className="pt-1.5 border-t border-rose-100 flex justify-center">
                    <div className="w-full max-w-[200px] overflow-hidden flex justify-center h-[24px]">
                      <Barcode value={String(barcodeValue)} width={1.4} height={24} fontSize={9} displayValue={false} margin={0} />
                    </div>
                  </div>
                </div>
              )}

            </div>

            {/* Deletion Metadata Banner */}
            <div className="mt-3 pt-2.5 border-t border-rose-200/70 flex flex-wrap items-center justify-between gap-2 text-[10px] text-rose-800 font-semibold bg-rose-100/50 px-3 py-1.5 rounded-lg">
              <span>🗑️ Deleted: <strong>{student.deletedAt ? formatDateTimeWithSecondsDDMMYYYY(student.deletedAt) : 'N/A'}</strong></span>
              <span>Operator: <strong>{student.deletedBy || 'Warden'}</strong></span>
            </div>
          </div>

          {/* Details Grid matching Student Details */}
          <div className="bg-slate-50/80 rounded-2xl p-3 sm:p-4 border border-slate-200/70 space-y-2.5">
            
            {/* Contact & Hostel */}
            <div className="bg-white p-2.5 sm:p-3 rounded-xl border border-slate-100 shadow-2xs">
              <div className="grid grid-cols-2 gap-2 sm:gap-3 text-sm divide-x divide-slate-100">
                
                {/* Column 1: Contact & Profile */}
                <div className="space-y-1.5 min-w-0 pr-1.5 sm:pr-2">
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest border-b border-slate-100 pb-1">Contact & Profile</p>
                  <div>
                    <p className="text-[10px] text-slate-400 font-bold uppercase">Phone Number</p>
                    {sPhone ? (
                      <a href={`tel:${sPhone}`} className="text-[10px] text-blue-600 font-bold hover:underline block truncate">
                        {sPhone}
                      </a>
                    ) : (
                      <p className="text-[10px] text-slate-500 font-semibold">N/A</p>
                    )}
                  </div>
                  {sDob && (
                    <div>
                      <p className="text-[10px] text-slate-400 font-bold uppercase">Date of Birth</p>
                      <p className="text-[10px] text-slate-900 font-bold">{formatDateDDMMYYYY(sDob) || sDob}</p>
                    </div>
                  )}
                  {(sGender || sCategory) && (
                    <div className="grid grid-cols-2 gap-1 pt-0.5">
                      {sGender && (
                        <div>
                          <p className="text-[10px] text-slate-400 font-bold uppercase">Gender</p>
                          <p className="text-[10px] text-indigo-600 font-bold uppercase">{sGender}</p>
                        </div>
                      )}
                      {sCategory && (
                        <div>
                          <p className="text-[10px] text-slate-400 font-bold uppercase">Category</p>
                          <p className="text-[10px] text-blue-600 font-bold uppercase">{sCategory}</p>
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* Column 2: Hostel & Room */}
                <div className="space-y-1.5 min-w-0 pl-2 sm:pl-3">
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest border-b border-slate-100 pb-1">Hostel & Room</p>
                  <div>
                    <p className="text-[10px] text-slate-400 font-bold uppercase">Hostel & Room</p>
                    <p className="text-[10px] text-slate-900 font-bold leading-tight">
                      {hostelName} <span className="text-slate-400">|</span> Room {sRoom}
                    </p>
                  </div>
                  {sFloor && (
                    <div>
                      <p className="text-[10px] text-slate-400 font-bold uppercase">Floor</p>
                      <p className="text-[10px] text-slate-900 font-bold">{sFloor}</p>
                    </div>
                  )}
                  {sJoined && (
                    <div>
                      <p className="text-[10px] text-slate-400 font-bold uppercase">Joined Date</p>
                      <p className="text-[10px] text-slate-700 font-bold">{formatDateDDMMYYYY(sJoined) || sJoined}</p>
                    </div>
                  )}
                </div>

              </div>
            </div>

            {/* Academic Details */}
            {(sCollege || sBranch || sYear || sSem || sSec) && (
              <div className="bg-white p-2.5 sm:p-3 rounded-xl border border-slate-100 shadow-2xs">
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1.5 border-b border-slate-100 pb-1">Academic Details</p>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 sm:gap-3">
                  {sCollege && (
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span className="text-[10px] text-slate-400 uppercase font-bold shrink-0">College</span>
                      <span className="text-[10px] text-slate-900 font-bold truncate">{sCollege}</span>
                    </div>
                  )}
                  {sBranch && (
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span className="text-[10px] text-slate-400 uppercase font-bold shrink-0">Branch</span>
                      <span className="text-[10px] text-slate-900 font-bold truncate">{sBranch}</span>
                    </div>
                  )}
                  {sYear && (
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span className="text-[10px] text-slate-400 uppercase font-bold shrink-0">Year</span>
                      <span className="text-[10px] text-slate-900 font-bold truncate">{sYear}</span>
                    </div>
                  )}
                  {sSem && (
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span className="text-[10px] text-slate-400 uppercase font-bold shrink-0">Sem</span>
                      <span className="text-[10px] text-slate-900 font-bold truncate">{sSem}</span>
                    </div>
                  )}
                  {sSec && (
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span className="text-[10px] text-slate-400 uppercase font-bold shrink-0">Section</span>
                      <span className="text-[10px] text-slate-900 font-bold truncate">{sSec}</span>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Guardian Information */}
            {(sFather || sMother || sFatherPhone || sMotherPhone) && (
              <div className="bg-white p-2.5 sm:p-3 rounded-xl border border-slate-100 shadow-2xs">
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1.5 border-b border-slate-100 pb-1">Guardian Information</p>
                <div className="grid grid-cols-2 gap-2 sm:gap-3">
                  {sFather && (
                    <div className="bg-slate-50/70 p-2 sm:p-2.5 rounded-lg border border-slate-100 min-w-0">
                      <p className="text-[10px] text-slate-400 uppercase font-bold">Father</p>
                      <p className="text-[10px] text-slate-900 font-bold break-words leading-tight">{sFather}</p>
                      {sFatherPhone && (
                        <a href={`tel:${sFatherPhone}`} className="text-blue-600 bg-blue-50 px-1.5 py-0.5 rounded text-[10px] font-bold inline-block hover:underline mt-0.5 break-all max-w-full">
                          {sFatherPhone}
                        </a>
                      )}
                    </div>
                  )}
                  {sMother && (
                    <div className="bg-slate-50/70 p-2 sm:p-2.5 rounded-lg border border-slate-100 min-w-0">
                      <p className="text-[10px] text-slate-400 uppercase font-bold">Mother</p>
                      <p className="text-[10px] text-slate-900 font-bold break-words leading-tight">{sMother}</p>
                      {sMotherPhone && (
                        <a href={`tel:${sMotherPhone}`} className="text-blue-600 bg-blue-50 px-1.5 py-0.5 rounded text-[10px] font-bold inline-block hover:underline mt-0.5 break-all max-w-full">
                          {sMotherPhone}
                        </a>
                      )}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Home State & Permanent Address */}
            {(sState || sAddress) && (
              <div className="bg-white p-2.5 sm:p-3 rounded-xl border border-slate-100 shadow-2xs">
                <div className="space-y-1.5">
                  {sState && (
                    <div>
                      <p className="text-[10px] text-slate-400 uppercase font-bold">Home State</p>
                      <p className="text-[10px] text-slate-900 font-black uppercase">{sState}</p>
                    </div>
                  )}
                  {sAddress && (
                    <div>
                      <p className="text-[10px] text-slate-400 uppercase font-bold">Permanent Address</p>
                      <p className="text-[10px] text-slate-800 font-semibold leading-relaxed">{sAddress}</p>
                    </div>
                  )}
                </div>
              </div>
            )}

          </div>

        </div>

        {/* Modal Action Footer */}
        <div className="p-3 sm:p-4 bg-slate-50 border-t border-slate-100 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-2 bg-white border border-slate-200 text-slate-600 hover:bg-slate-100 rounded-xl text-xs font-black uppercase tracking-wider transition-all cursor-pointer"
          >
            Close
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onRestore(student)}
              disabled={isProcessingAction}
              className="px-4 py-2 bg-emerald-600 text-white hover:bg-emerald-700 rounded-xl text-xs font-black uppercase tracking-wider transition-all shadow-sm flex items-center gap-1.5 active:scale-95 cursor-pointer"
            >
              🔄 Restore Student
            </button>
            <button
              type="button"
              onClick={() => onPermanentDelete(student.studentId, student.studentName)}
              disabled={isProcessingAction}
              className="px-3.5 py-2 bg-red-600 text-white hover:bg-red-700 rounded-xl text-xs font-black uppercase tracking-wider transition-all shadow-sm flex items-center gap-1.5 active:scale-95 cursor-pointer"
            >
              🗑️ Wipe All Records
            </button>
          </div>
        </div>

      </div>

      {/* Image Zoom Modal */}
      {zoomedImage && (
        <div className="fixed inset-0 z-[90] bg-black/80 flex items-center justify-center p-4" onClick={() => setZoomedImage(null)}>
          <div className="relative max-w-md w-full bg-white rounded-2xl overflow-hidden shadow-2xl p-2" onClick={e => e.stopPropagation()}>
            <img src={zoomedImage} alt="Profile" className="w-full h-auto rounded-xl max-h-[70vh] object-contain" />
            <button onClick={() => setZoomedImage(null)} className="absolute top-4 right-4 bg-black/60 text-white rounded-full w-8 h-8 flex items-center justify-center font-bold">✕</button>
          </div>
        </div>
      )}
    </div>
  );
}

function HostelLogsModal({ hostelName, onClose }: { hostelName: string; onClose: () => void }) {
  const [activeTab, setActiveTab] = useState<'logs' | 'deleted'>('logs');
  const [logs, setLogs] = useState<HostelLogItem[]>([]);
  const [deletedStudents, setDeletedStudents] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isLoadingDeleted, setIsLoadingDeleted] = useState(false);
  const [selectedLogIds, setSelectedLogIds] = useState<Set<string>>(new Set());
  const [selectedDeletedIds, setSelectedDeletedIds] = useState<Set<string>>(new Set());
  const [isDeleting, setIsDeleting] = useState(false);
  const [isProcessingAction, setIsProcessingAction] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [viewingProfileStudent, setViewingProfileStudent] = useState<any | null>(null);

  const loadLogs = async () => {
    try {
      setIsLoading(true);
      const res = await fetch(`/api/hostels/logs?hostelName=${encodeURIComponent(hostelName)}`);
      if (!res.ok) {
        setLogs([]);
        return;
      }
      const data = await res.json();
      if (data && data.success) {
        setLogs(data.logs || []);
        setSelectedLogIds(new Set());
      }
    } catch (err) {
      console.warn("Failed to load logs for " + hostelName, err);
    } finally {
      setIsLoading(false);
    }
  };

  const loadDeletedStudents = async () => {
    try {
      setIsLoadingDeleted(true);
      const res = await fetch(`/api/hostels/deleted-students?hostelName=${encodeURIComponent(hostelName)}`);
      if (!res.ok) {
        setDeletedStudents([]);
        return;
      }
      const data = await res.json();
      if (data && data.success) {
        setDeletedStudents(data.deletedStudents || []);
        setSelectedDeletedIds(new Set());
      }
    } catch (err) {
      console.warn("Failed to load deleted students for " + hostelName, err);
    } finally {
      setIsLoadingDeleted(false);
    }
  };

  useEffect(() => {
    loadLogs();
    loadDeletedStudents();

    // ⚡ Event-driven real-time update: updates instantly when server publishes an event, no 4s polling
    let eventSource: EventSource | null = null;
    try {
      eventSource = new EventSource("/api/admin/events");
      eventSource.addEventListener("hostel_activity", (e: MessageEvent) => {
        try {
          const payload = JSON.parse(e.data);
          if (!payload.hostelName || payload.hostelName.toUpperCase().trim() === hostelName.toUpperCase().trim()) {
            loadLogs();
            if (payload.actionType === 'DELETE' || payload.actionType === 'ADD' || payload.actionType === 'RESTORE') {
              loadDeletedStudents();
            }
          }
        } catch (parseErr) {}
      });
    } catch (e) {}

    return () => {
      if (eventSource) eventSource.close();
    };
  }, [hostelName]);

  const formatTime = (isoString: string) => {
    if (!isoString) return "N/A";
    return formatDateTimeWithSecondsDDMMYYYY(isoString) || "N/A";
  };

  const handleSelectToggle = (id: string) => {
    setSelectedLogIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const handleSelectAllToggle = () => {
    if (selectedLogIds.size === logs.length) {
      setSelectedLogIds(new Set());
    } else {
      setSelectedLogIds(new Set(logs.map(log => log.id)));
    }
  };

  const handleSelectDeletedToggle = (id: string) => {
    setSelectedDeletedIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const handleSelectAllDeletedToggle = () => {
    if (selectedDeletedIds.size === filteredDeletedStudents.length) {
      setSelectedDeletedIds(new Set());
    } else {
      setSelectedDeletedIds(new Set(filteredDeletedStudents.map(s => s.studentId)));
    }
  };

  const handleDeleteSelected = async () => {
    if (selectedLogIds.size === 0) return;
    const confirmed = await showConfirm(`Are you sure you want to delete ${selectedLogIds.size} log entries?`);
    if (!confirmed) return;

    try {
      setIsDeleting(true);
      const res = await fetch(`/api/hostels/logs`, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ logIds: Array.from(selectedLogIds) })
      });
      const data = await res.json();
      if (res.ok && data.success) {
        showToast(`${selectedLogIds.size} log entries deleted successfully`, "success");
        await loadLogs();
      } else {
        showToast(data.error || "Failed to delete logs", "error");
      }
    } catch (err: any) {
      showToast("Network error: " + err.message, "error");
    } finally {
      setIsDeleting(false);
    }
  };

  // Restore Student
  const handleRestoreStudent = async (student: any) => {
    const confirmed = await showConfirm(`Restore student "${student.studentName}" back to ${hostelName}?`);
    if (!confirmed) return;

    try {
      setIsProcessingAction(true);
      const res = await fetch(`/api/hostels/deleted-students`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "restore",
          studentId: student.studentId,
          snapshot: student.snapshot,
          hostelName
        })
      });
      const data = await res.json();
      if (res.ok && data.success) {
        showToast(data.message || "Student restored successfully!", "success");
        await loadDeletedStudents();
        await loadLogs();
      } else {
        showToast(data.error || "Failed to restore student", "error");
      }
    } catch (err: any) {
      showToast("Restore failed: " + err.message, "error");
    } finally {
      setIsProcessingAction(false);
    }
  };

  // Permanent Delete Student
  const handlePermanentDelete = async (studentId: string, studentName: string) => {
    const confirmed = await showConfirm(`⚠️ PERMANENT WIPE: Are you sure you want to permanently delete "${studentName}" and ALL their gatepasses, attendance, and logs forever? This cannot be undone!`);
    if (!confirmed) return;

    try {
      setIsProcessingAction(true);
      const res = await fetch(`/api/hostels/deleted-students`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "permanent-delete",
          studentId,
          hostelName
        })
      });
      const data = await res.json();
      if (res.ok && data.success) {
        showToast("Student records permanently purged from database", "success");
        await loadDeletedStudents();
        await loadLogs();
      } else {
        showToast(data.error || "Failed to purge student", "error");
      }
    } catch (err: any) {
      showToast("Purge failed: " + err.message, "error");
    } finally {
      setIsProcessingAction(false);
    }
  };

  // Bulk Permanent Delete
  const handleBulkPermanentDelete = async () => {
    if (selectedDeletedIds.size === 0) return;
    const confirmed = await showConfirm(`⚠️ PERMANENT WIPE: Are you sure you want to permanently delete ${selectedDeletedIds.size} student(s) and ALL their gatepasses & attendance from the database?`);
    if (!confirmed) return;

    try {
      setIsProcessingAction(true);
      const res = await fetch(`/api/hostels/deleted-students`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "permanent-delete",
          studentIds: Array.from(selectedDeletedIds),
          hostelName
        })
      });
      const data = await res.json();
      if (res.ok && data.success) {
        showToast(data.message || "Selected students purged successfully", "success");
        await loadDeletedStudents();
        await loadLogs();
      } else {
        showToast(data.error || "Failed to purge students", "error");
      }
    } catch (err: any) {
      showToast("Purge failed: " + err.message, "error");
    } finally {
      setIsProcessingAction(false);
    }
  };

  const filteredDeletedStudents = deletedStudents.filter(s => {
    if (!searchTerm.trim()) return true;
    const q = searchTerm.toLowerCase();
    return (
      (s.studentName && s.studentName.toLowerCase().includes(q)) ||
      (s.registrationId && s.registrationId.toLowerCase().includes(q)) ||
      (s.erpId && s.erpId.toLowerCase().includes(q)) ||
      (s.roomNumber && s.roomNumber.toLowerCase().includes(q))
    );
  });

  return (
    <div className="fixed inset-0 z-[70] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-200">
      <div className="bg-white rounded-2xl w-full max-w-2xl max-h-[85vh] overflow-hidden flex flex-col shadow-2xl border border-slate-100 animate-in zoom-in-95 duration-200">
        
        {/* Header */}
        <div className="p-4 md:p-6 border-b border-slate-100 bg-slate-50/50 flex flex-col gap-3">
          <div className="flex justify-between items-center">
            <div>
              <h3 className="font-black text-slate-800 text-lg md:text-xl tracking-tight">
                {activeTab === 'logs' ? '📋 Activity Logs' : '🗑️ Deleted Students Archive'}
              </h3>
              <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider mt-0.5">{hostelName}</p>
            </div>
            <button
              onClick={onClose}
              className="w-8 h-8 flex items-center justify-center rounded-lg bg-slate-100 text-slate-500 hover:bg-red-50 hover:text-red-600 transition-all font-bold"
            >
              ✕
            </button>
          </div>

          {/* Navigation Tabs */}
          <div className="flex items-center gap-2 bg-slate-200/60 p-1 rounded-xl w-full">
            <button
              type="button"
              onClick={() => setActiveTab('logs')}
              className={`flex-1 py-1.5 px-3 rounded-lg text-xs font-black uppercase tracking-wider transition-all flex items-center justify-center gap-1.5 ${
                activeTab === 'logs'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <span>📋 Activity Logs</span>
              {logs.length > 0 && (
                <span className="px-1.5 py-0.2 rounded-full text-[9px] bg-slate-100 text-slate-700 font-black">
                  {logs.length}
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('deleted')}
              className={`flex-1 py-1.5 px-3 rounded-lg text-xs font-black uppercase tracking-wider transition-all flex items-center justify-center gap-1.5 ${
                activeTab === 'deleted'
                  ? 'bg-white text-red-600 shadow-sm'
                  : 'text-slate-600 hover:text-red-600'
              }`}
            >
              <span>🗑️ Deleted Students</span>
              {deletedStudents.length > 0 && (
                <span className="px-1.5 py-0.2 rounded-full text-[9px] bg-red-100 text-red-700 font-black">
                  {deletedStudents.length}
                </span>
              )}
            </button>
          </div>
        </div>

        {/* Action Bar for Logs Tab */}
        {activeTab === 'logs' && !isLoading && logs.length > 0 && (
          <div className="px-4 py-3 bg-slate-50/30 border-b border-slate-100 flex items-center justify-between">
            <label className="flex items-center gap-2 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={logs.length > 0 && selectedLogIds.size === logs.length}
                onChange={handleSelectAllToggle}
                className="w-4 h-4 rounded text-indigo-600 focus:ring-indigo-500 cursor-pointer border-slate-300"
              />
              <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Select All ({selectedLogIds.size}/{logs.length})</span>
            </label>

            <button
              onClick={handleDeleteSelected}
              disabled={selectedLogIds.size === 0 || isDeleting}
              className={`px-4 py-1.5 rounded-lg text-[9px] font-black uppercase tracking-wider transition-all flex items-center gap-1.5 ${
                selectedLogIds.size > 0 && !isDeleting
                  ? 'bg-red-500 text-white hover:bg-red-600 shadow-md shadow-red-100'
                  : 'bg-slate-100 text-slate-400 cursor-not-allowed'
              }`}
            >
              {isDeleting ? '⏳ Deleting...' : `🗑️ Delete Selected (${selectedLogIds.size})`}
            </button>
          </div>
        )}

        {/* Action Bar for Deleted Students Tab */}
        {activeTab === 'deleted' && !isLoadingDeleted && deletedStudents.length > 0 && (
          <div className="px-4 py-2.5 bg-slate-50/50 border-b border-slate-100 flex flex-col sm:flex-row gap-2 items-stretch sm:items-center justify-between">
            <div className="flex items-center gap-3">
              <label className="flex items-center gap-2 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={filteredDeletedStudents.length > 0 && selectedDeletedIds.size === filteredDeletedStudents.length}
                  onChange={handleSelectAllDeletedToggle}
                  className="w-4 h-4 rounded text-red-600 focus:ring-red-500 cursor-pointer border-slate-300"
                />
                <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest">
                  Select All ({selectedDeletedIds.size}/{filteredDeletedStudents.length})
                </span>
              </label>

              {selectedDeletedIds.size > 0 && (
                <button
                  onClick={handleBulkPermanentDelete}
                  disabled={isProcessingAction}
                  className="px-3 py-1 bg-red-600 text-white text-[9px] font-black rounded-lg hover:bg-red-700 transition-all uppercase tracking-wider shadow-sm flex items-center gap-1"
                >
                  🗑️ Wipe Selected ({selectedDeletedIds.size})
                </button>
              )}
            </div>

            <input
              type="text"
              placeholder="Search deleted student..."
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
              className="text-xs bg-white border border-slate-200 rounded-lg px-2.5 py-1 text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-red-400 w-full sm:w-48"
            />
          </div>
        )}

        {/* Content */}
        <div className="p-4 overflow-y-auto flex-1 bg-white">
          {activeTab === 'logs' ? (
            /* TAB 1: ACTIVITY LOGS */
            isLoading ? (
              <div className="py-12 flex flex-col items-center justify-center gap-3">
                <span className="text-2xl animate-spin">⏳</span>
                <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider animate-pulse">Loading activity logs...</span>
              </div>
            ) : logs.length === 0 ? (
              <div className="py-12 flex flex-col items-center justify-center text-center">
                <span className="text-3xl mb-2">📭</span>
                <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">No recent logs found</span>
                <p className="text-xs text-slate-400 mt-1 max-w-[280px]">Any student add, edit, or delete actions for this hostel will be recorded here.</p>
              </div>
            ) : (
              <div className="space-y-3">
                {logs.map((log) => {
                  const isSelfOnboard = log.actionType === 'ONBOARD';
                  const emoji = isSelfOnboard ? '🟢' : log.actionType === 'ADD' ? '🟢' : log.actionType === 'DELETE' ? '🔴' : '🟡';
                  const actionText = isSelfOnboard ? 'ONBOARDED' : log.actionType === 'ADD' ? 'ADDED' : log.actionType === 'DELETE' ? 'DELETED' : 'UPDATED';
                  const isSelected = selectedLogIds.has(log.id);

                  return (
                    <div
                      key={log.id}
                      onClick={() => handleSelectToggle(log.id)}
                      className={`p-3 rounded-xl border transition-all flex items-start gap-3 cursor-pointer ${
                        isSelected
                          ? 'border-red-200 bg-red-50/20 shadow-sm'
                          : 'border-slate-100 hover:border-slate-200 hover:bg-slate-50/30'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={isSelected}
                        readOnly
                        className="mt-0.5 w-4 h-4 rounded text-red-600 focus:ring-red-500 cursor-pointer border-slate-300"
                      />
                      <span className="shrink-0 text-xs mt-0.5">{emoji}</span>
                      <div className="flex-1 text-left">
                        <p className="text-xs font-semibold text-slate-700 leading-relaxed">
                          <span className={`font-extrabold uppercase tracking-wide ${isSelfOnboard ? 'text-emerald-700' : 'text-slate-900'}`}>{actionText}: </span>
                          <span>"{log.studentName.toUpperCase()}" </span>
                          {log.erpId && log.erpId !== 'N/A' && (
                            <span className="text-[10px] font-black text-slate-500">({log.erpId}) </span>
                          )}
                          {isSelfOnboard ? (
                            <span className="text-emerald-700 font-bold">student registered themselves by onboarding</span>
                          ) : (
                            <span>by <span className="font-black text-slate-800">{log.operator}</span></span>
                          )}
                        </p>
                        {log.changeSummary && (
                          <div className="mt-1.5 flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-amber-50 text-amber-900 border border-amber-200/80 text-[10px] font-bold w-fit">
                            <span>📝</span>
                            <span>{log.changeSummary}</span>
                          </div>
                        )}
                        <p className="text-[10px] text-slate-400 font-semibold mt-1">
                          ⏱️ {formatTime(log.createdAt)}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            )
          ) : (
            /* TAB 2: DELETED STUDENTS RECYCLE BIN */
            isLoadingDeleted ? (
              <div className="py-12 flex flex-col items-center justify-center gap-3">
                <span className="text-2xl animate-spin">⏳</span>
                <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider animate-pulse">Loading deleted students...</span>
              </div>
            ) : filteredDeletedStudents.length === 0 ? (
              <div className="py-12 flex flex-col items-center justify-center text-center">
                <span className="text-3xl mb-2">🎉</span>
                <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">No deleted students in archive</span>
                <p className="text-xs text-slate-400 mt-1 max-w-[280px]">When students are removed from this hostel, they are safely archived here before permanent deletion.</p>
              </div>
            ) : (
              <div className="space-y-3">
                {filteredDeletedStudents.map((student) => {
                  const isSelected = selectedDeletedIds.has(student.studentId);

                  return (
                    <div
                      key={student.logId || student.studentId}
                      className={`p-3.5 rounded-xl border transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                        isSelected
                          ? 'border-red-300 bg-red-50/30 shadow-sm'
                          : 'border-slate-100 hover:border-slate-200 bg-white'
                      }`}
                    >
                      <div className="flex items-start gap-3 min-w-0 flex-1">
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => handleSelectDeletedToggle(student.studentId)}
                          className="mt-1 w-4 h-4 rounded text-red-600 focus:ring-red-500 cursor-pointer border-slate-300"
                        />
                        <div className="w-8 h-8 rounded-lg bg-red-50 border border-red-200 text-red-600 flex items-center justify-center font-black text-xs shrink-0">
                          {student.studentName?.charAt(0)?.toUpperCase() || "S"}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <h4 className="text-xs font-black text-slate-900 uppercase tracking-tight truncate">
                              {student.studentName}
                            </h4>
                            {student.registrationId && student.registrationId !== 'N/A' && (
                              <span className="px-1.5 py-0.5 bg-slate-100 text-slate-600 text-[9px] font-bold rounded">
                                {student.registrationId}
                              </span>
                            )}
                            {student.isRestored && (
                              <span className="px-1.5 py-0.5 bg-emerald-100 text-emerald-800 text-[8px] font-black rounded uppercase">
                                ✅ Active
                              </span>
                            )}
                          </div>
                          <p className="text-[10px] text-slate-500 font-semibold mt-0.5 truncate">
                            Room {student.roomNumber || 'Unassigned'} • ERP: {student.erpId || 'N/A'} • Phone: {student.phoneNumber || 'N/A'}
                          </p>
                          <div className="flex flex-wrap items-center gap-2 mt-1 text-[9px] text-slate-400 font-semibold">
                            <span>🗑️ Deleted: {formatTime(student.deletedAt)} by <strong className="text-slate-600">{student.deletedBy}</strong></span>
                            {student.gatePassCount > 0 && (
                              <span className="text-indigo-600 font-bold">• 📜 {student.gatePassCount} past gate pass(es)</span>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Action Buttons */}
                      <div className="flex items-center gap-1.5 shrink-0 self-end sm:self-center pl-7 sm:pl-0">
                        <button
                          type="button"
                          onClick={() => setViewingProfileStudent(student)}
                          className="px-2.5 py-1.5 bg-rose-50 text-rose-700 border border-rose-200 hover:bg-rose-600 hover:text-white rounded-lg text-[9px] font-black uppercase tracking-wider transition-all flex items-center gap-1 active:scale-95 cursor-pointer shadow-2xs"
                          title="View full archived student profile details"
                        >
                          👁️ View Profile
                        </button>
                        <button
                          type="button"
                          onClick={() => handleRestoreStudent(student)}
                          disabled={isProcessingAction || student.isRestored}
                          className={`px-3 py-1.5 rounded-lg text-[9px] font-black uppercase tracking-wider transition-all flex items-center gap-1 ${
                            student.isRestored
                              ? 'bg-slate-100 text-slate-400 cursor-not-allowed'
                              : 'bg-emerald-600 text-white hover:bg-emerald-700 shadow-sm shadow-emerald-100 active:scale-95 cursor-pointer'
                          }`}
                          title="Restore student back to active hostel roster"
                        >
                          🔄 Restore
                        </button>
                        <button
                          type="button"
                          onClick={() => handlePermanentDelete(student.studentId, student.studentName)}
                          disabled={isProcessingAction}
                          className="px-3 py-1.5 bg-red-50 text-red-600 border border-red-200 hover:bg-red-600 hover:text-white rounded-lg text-[9px] font-black uppercase tracking-wider transition-all flex items-center gap-1 active:scale-95 cursor-pointer"
                          title="Permanently delete student and all records forever"
                        >
                          🗑️ Wipe All
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )
          )}
        </div>
      </div>

      {/* Deleted Student Profile Details Modal */}
      {viewingProfileStudent && (
        <DeletedStudentProfileModal
          student={viewingProfileStudent}
          hostelName={hostelName}
          onClose={() => setViewingProfileStudent(null)}
          onRestore={async (st) => {
            await handleRestoreStudent(st);
            setViewingProfileStudent(null);
          }}
          onPermanentDelete={async (id, name) => {
            await handlePermanentDelete(id, name);
            setViewingProfileStudent(null);
          }}
          isProcessingAction={isProcessingAction}
        />
      )}
    </div>
  );
}

function WardenCredentialsInput({
  hostel,
  onSave
}: {
  hostel: any;
  onSave: (combined: string) => void;
}) {
  const parseValue = (raw?: string) => {
    if (!raw) return { username: "", mobile: "" };
    const str = String(raw).trim();
    if (str.includes("_")) {
      const idx = str.indexOf("_");
      return {
        username: str.substring(0, idx).trim(),
        mobile: str.substring(idx + 1).trim()
      };
    }
    // If it's pure numbers/commas/spaces (just mobile)
    if (/^[\d,\s+]+$/.test(str)) {
      return { username: "", mobile: str };
    }
    return { username: str, mobile: "" };
  };

  const initial = parseValue(hostel.wardenUsername);
  const [username, setUsername] = useState(initial.username);
  const [mobile, setMobile] = useState(initial.mobile);

  useEffect(() => {
    const parsed = parseValue(hostel.wardenUsername);
    setUsername(parsed.username);
    setMobile(parsed.mobile);
  }, [hostel.wardenUsername]);

  const handleBlur = (newUname?: string, newMob?: string) => {
    const u = (newUname !== undefined ? newUname : username).trim();
    const m = (newMob !== undefined ? newMob : mobile).trim();
    let combined = "";
    if (u && m) {
      combined = `${u}_${m}`;
    } else if (m) {
      combined = m;
    } else {
      combined = u;
    }
    if (combined !== (hostel.wardenUsername || "")) {
      onSave(combined);
    }
  };

  return (
    <div>
      {/* Dual Header Label matching user's blue mark */}
      <div className="grid grid-cols-2 gap-1 text-[8px] sm:text-[10px] font-black uppercase tracking-widest mb-1 px-0.5">
        <span className="text-slate-500">Username</span>
        <span className="text-slate-500 pl-1 whitespace-nowrap">Mo. Number</span>
      </div>

      {/* Same compact single box divided by vertical blue separator */}
      <div className="flex items-center gap-1 sm:gap-2 bg-white p-1.5 sm:p-2.5 rounded-lg border border-slate-200 shadow-sm focus-within:border-blue-400 focus-within:ring-1 focus-within:ring-blue-100 transition-all">
        <div className="h-1.5 w-1.5 rounded-full bg-emerald-500 shrink-0" />
        
        {/* Left Sub-input: Username */}
        <input
          type="text"
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          onBlur={() => handleBlur()}
          placeholder="e.g. Anita"
          className="font-bold sm:font-black text-slate-700 text-[10px] sm:text-xs bg-transparent border-none outline-none focus:ring-0 p-0 w-1/2 min-w-0"
        />

        {/* Vertical divider line marked with blue pen */}
        <div className="w-[1.5px] h-4 sm:h-5 bg-blue-500 shrink-0" />

        {/* Right Sub-input: Mobile Number */}
        <input
          type="text"
          value={mobile}
          onChange={(e) => setMobile(e.target.value)}
          onBlur={() => handleBlur()}
          placeholder="e.g. 8305493461"
          className="font-bold sm:font-black text-slate-700 text-[10px] sm:text-xs bg-transparent border-none outline-none focus:ring-0 p-0 w-1/2 min-w-0"
        />
      </div>
    </div>
  );
}

const getHostelCategory = (hostelName: string): string | null => {
  if (!hostelName) return null;
  const name = hostelName.toLowerCase();
  if (name.includes("gaytri") || name.includes("hostel a")) return "GAYTRI HOSTEL";
  if (name.includes("gangotri") || name.includes("hostel b")) return "GANGOTRI HOSTEL";
  if (name.includes("guest") || name.includes("ghb") || name.includes("hostel d")) return "GHB HOSTEL";
  if (name.includes("boys") || name.includes("hostel c")) return "BOYS HOSTEL";
  return hostelName;
};

export default function HostelManagementModal({
  hostels,
  hostelsConfig,
  wardenAccounts,
  globalWardenPassword,
  onClose,
  updatingHostelId,
  formatHostelDisplay,
  handleCreateHostel,
  handleUpdateHostelConfig,
  handleDeleteHostelConfig,
  handleManageWardenAccount,
  handleUpdateHostelMode,
  handleSyncAllStudents,
  wifiWhitelist,
  students
}: any) {
  const [visiblePasswords, setVisiblePasswords] = useState<Set<string>>(new Set());
  const [isCreatingAccount, setIsCreatingAccount] = useState(false);
  const [editingAccountId, setEditingAccountId] = useState<string | null>(null);
  const [newAccountForm, setNewAccountForm] = useState({ username: "", password: "", hostels: [] as string[] });
  const [activeLogHostel, setActiveLogHostel] = useState<string | null>(null);
  const [localHostels, setLocalHostels] = useState<any[]>([]);
  const [localStudents, setLocalStudents] = useState<any[]>(Array.isArray(students) ? students : []);

  useEffect(() => {
    if (Array.isArray(students) && students.length > 0) {
      setLocalStudents(students);
    } else {
      fetch("/api/students?light=true")
        .then(res => res.json())
        .then(data => {
          if (data && Array.isArray(data.students)) {
            setLocalStudents(data.students);
          }
        })
        .catch(err => console.warn("Failed to fetch students in HostelManagementModal", err));
    }
  }, [students]);

  useEffect(() => {
    let isMounted = true;
    const refreshHostels = async () => {
      try {
        const res = await fetch("/api/admin/hostels", { cache: "no-store" });
        if (res.ok) {
          const data = await res.json();
          if (data.success && Array.isArray(data.hostels) && isMounted) {
            setLocalHostels(data.hostels);
          }
        }
      } catch (e) {
        console.warn("Silent fallback: Error refreshing hostels in modal", e);
      }
    };
    refreshHostels();
    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(() => {
    if (Array.isArray(hostels) && hostels.length > 0) {
      setLocalHostels(prev => {
        if (!prev || prev.length === 0) return hostels;
        return prev.map(local => {
          const parentMatch = hostels.find((h: any) => (h._id && h._id === (local._id || local.id)) || (h.id && h.id === (local._id || local.id)) || h.name === local.name);
          return parentMatch ? { ...local, ...parentMatch } : local;
        });
      });
    }
  }, [hostels]);

  // Instant (<1ms) Optimistic Mode Switcher
  const onSwitchAttendanceMode = (targetHostel: any, newMode: 'strict' | 'gps-only' | 'biometric') => {
    const targetId = targetHostel._id || targetHostel.id;
    // 1. Instantly flip UI state in < 1ms
    setLocalHostels(prev => {
      const base = (prev && prev.length > 0) ? prev : (hostels || []);
      return base.map((h: any) =>
        (h._id === targetId || h.id === targetId || h.name === targetHostel.name)
          ? { ...h, attendanceMode: newMode }
          : h
      );
    });

    // 2. Trigger parent state & persistent background server save
    if (targetId) {
      handleUpdateHostelMode(targetId, newMode);
    }
  };

  const effectiveHostels = (localHostels && localHostels.length > 0)
    ? localHostels
    : ((hostelsConfig && hostelsConfig.length > 0) 
      ? hostelsConfig 
      : ((hostels && hostels.length > 0) ? hostels : []));

  // High-performance O(N) pre-computed student & room counts
  const { studentCountsByHostel, roomCountsByHostel } = useMemo(() => {
    const sMap: Record<string, number> = {};
    const rMap: Record<string, Set<string>> = {};

    const list = Array.isArray(localStudents) ? localStudents : [];
    for (let i = 0; i < list.length; i++) {
      const s = list[i];
      const rawH = s.hostelName || "";
      const cat = (getHostelCategory(rawH) || rawH).trim().toLowerCase();
      sMap[cat] = (sMap[cat] || 0) + 1;

      const room = (s.room_number || s.roomNumber || "").trim();
      if (room && room.toLowerCase() !== "unassigned") {
        if (!rMap[cat]) rMap[cat] = new Set();
        rMap[cat].add(room);
      }
    }

    const finalRMap: Record<string, number> = {};
    for (const k in rMap) {
      finalRMap[k] = rMap[k].size;
    }

    return { studentCountsByHostel: sMap, roomCountsByHostel: finalRMap };
  }, [localStudents]);

  return (
    <div className="fixed inset-0 z-[60] bg-black/75 lg:bg-slate-50 flex items-center justify-center p-1 sm:p-4 lg:p-0 animate-in fade-in duration-150 transform-gpu">
      <div className="bg-white rounded-2xl lg:rounded-none w-full max-w-4xl lg:max-w-none max-h-[95vh] sm:max-h-[90vh] lg:max-h-none lg:h-screen lg:w-screen overflow-hidden flex flex-col shadow-2xl lg:shadow-none animate-in zoom-in-95 lg:animate-none duration-200">
        
        {/* Header */}
        <div className="px-3 py-2 sm:p-4 md:p-6 border-b bg-gray-50/50 relative">
          <div className="flex flex-row justify-between items-center gap-2 sm:gap-4 max-w-6xl xl:max-w-7xl mx-auto w-full">
            <div className="min-w-0 flex-1">
              <h3 className="font-black text-gray-800 text-xs sm:text-sm md:text-base tracking-tight truncate">🏢 Hostel Management</h3>
              <p className="text-[7.5px] sm:text-[9.5px] md:text-[10px] text-slate-500 mt-0.5 font-bold uppercase tracking-tight sm:tracking-wider truncate">Configure Security &amp; Access Per Campus</p>
            </div>
            <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
              <button
                onClick={handleCreateHostel}
                className="px-2.5 py-1.5 sm:px-6 sm:py-2.5 bg-indigo-600 text-white rounded-lg sm:rounded-xl font-black text-[9px] sm:text-[10px] uppercase tracking-wider sm:tracking-widest hover:bg-indigo-700 transition-all shadow-md shadow-indigo-100 flex items-center justify-center gap-1 sm:gap-2 whitespace-nowrap shrink-0"
              >
                <svg className="w-3 h-3 sm:w-4 sm:h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M12 4v16m8-8H4" /></svg>
                Add Hostel
              </button>
              <button
                onClick={onClose}
                className="w-7 h-7 sm:w-10 sm:h-10 flex items-center justify-center rounded-lg sm:rounded-xl bg-gray-200 text-gray-500 hover:bg-red-100 hover:text-red-600 transition-all text-xs sm:text-sm font-black shrink-0"
              >
                ✕
              </button>
            </div>
          </div>
        </div>

        {/* Content */}
        <div className="p-2 sm:p-4 md:p-6 overflow-y-auto flex-1 bg-gray-50/30">
          <div className="max-w-6xl xl:max-w-7xl mx-auto w-full">

          <div className="bg-blue-50/50 border border-blue-100 rounded-xl p-2 sm:p-4 mb-3 sm:mb-6">
            <div className="flex items-center gap-1.5 sm:gap-2 mb-1 sm:mb-2.5">
              <div className="w-4 h-4 sm:w-6 sm:h-6 border-2 border-black rounded bg-[#0070F3] text-white flex items-center justify-center font-serif italic text-[9px] sm:text-xs shrink-0 font-bold">
                i
              </div>
              <h4 className="text-[#1A365D] font-black text-[9px] sm:text-xs tracking-wide uppercase">HOW MODES WORK</h4>
            </div>
            <div className="space-y-0.5 sm:space-y-1.5 text-[8.5px] sm:text-[11px] text-[#2A4365] leading-tight">
              <p className="flex items-start gap-1.5">
                <span className="text-[10px] sm:text-xs shrink-0">📸</span>
                <span><strong className="text-[#1E40AF]">CAMERA MODE:</strong> GPS + Live Camera Photo Match</span>
              </p>
              <p className="flex items-start gap-1.5">
                <span className="text-[10px] sm:text-xs shrink-0">📍</span>
                <span><strong className="text-[#1E40AF]">GPS ONLY:</strong> GPS check only. Fastest, no biometric/camera</span>
              </p>
              <p className="flex items-start gap-1.5">
                <span className="text-[10px] sm:text-xs shrink-0">👆</span>
                <span><strong className="text-[#1E40AF]">BIOMETRIC:</strong> GPS + Device Face/Fingerprint (WebAuthn)</span>
              </p>
            </div>
          </div>

          {effectiveHostels.length === 0 && (
            <div className="text-center py-12 text-gray-400 font-bold text-sm bg-white rounded-xl border border-dashed">
              No hostels found. Add hostels to begin configuration.
            </div>
          )}

          <div className="grid gap-6">
            {effectiveHostels.map((hostel: any) => {
              const matchedHostel = (localHostels || []).find((h: any) => (h._id && h._id === (hostel._id || hostel.id)) || (h.id && h.id === (hostel._id || hostel.id)) || h.name === hostel.name)
                || (hostels || []).find((h: any) => (h._id && h._id === (hostel._id || hostel.id)) || (h.id && h.id === (hostel._id || hostel.id)) || h.name === hostel.name)
                || hostel;
              const hostelKey = hostel._id || hostel.id || hostel.name;
              const isLoading = updatingHostelId === (matchedHostel._id || matchedHostel.id);

              const targetCat = (getHostelCategory(matchedHostel.name) || matchedHostel.name || "").trim().toLowerCase();
              const totalStudentsCount = studentCountsByHostel[targetCat] || 0;
              const detectedRoomsCount = roomCountsByHostel[targetCat] || 0;

              return (
                <div key={hostel._id} className="bg-white border-2 border-slate-100 p-3 sm:p-6 rounded-2xl hover:border-indigo-100 hover:shadow-xl transition-all relative overflow-hidden group">
                  <div className="hidden sm:block absolute top-0 right-0 w-32 h-32 bg-blue-50/50 blur-[50px] rounded-full group-hover:bg-indigo-50 transition-all" />
                  
                  <div className="relative z-10">
                    <div className="flex items-center justify-between gap-2 mb-6">
                      <div className="flex items-center gap-2 min-w-0 flex-1">
                        <div className="p-2 bg-slate-50 border border-slate-200 rounded text-base shrink-0">🏢</div>
                        <div className="min-w-0 flex-1">
                          <h4 className="font-black text-slate-800 text-xs sm:text-sm uppercase tracking-tight leading-tight">{formatHostelDisplay(hostel.name)}</h4>
                          <p className="text-[8.5px] sm:text-[9px] font-bold text-slate-400 uppercase tracking-widest mt-0.5">ID: {hostel._id.slice(-6)}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
                        <button
                          onClick={async () => {
                            const newPass = await showPrompt("Enter new password for " + hostel.name + ":", (matchedHostel.wardenPassword || hostel.wardenPassword || "").trim());
                            if (newPass !== null) {
                              handleUpdateHostelConfig({ ...matchedHostel, id: matchedHostel._id, wardenPassword: newPass.trim() });
                              setVisiblePasswords(prev => {
                                const newSet = new Set(prev);
                                newSet.add(matchedHostel._id || hostel._id);
                                return newSet;
                              });
                            }
                          }}
                          className="px-2 py-1 sm:px-3 sm:py-1.5 bg-slate-100 text-indigo-600 rounded text-[9px] sm:text-[10px] font-black uppercase tracking-wider sm:tracking-widest hover:bg-indigo-50 transition-all text-center shrink-0"
                        >
                          Update Access
                        </button>
                        <button
                          onClick={() => handleDeleteHostelConfig(hostel._id, hostel.name)}
                          className="w-7 h-7 sm:w-8 sm:h-8 flex items-center justify-center bg-red-50 text-red-400 hover:text-red-600 hover:bg-red-100 rounded transition-colors shrink-0"
                          title="Delete Hostel"
                        >
                          <svg className="w-3.5 h-3.5 sm:w-4 sm:h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3 sm:gap-4 mb-4">
                      {/* Attendance Mode Configuration */}
                      <div className="bg-slate-50 p-2.5 sm:p-4 rounded-xl border border-slate-200/60 flex flex-col justify-between">
                        <div className="flex items-center justify-between mb-3">
                          <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Attendance Mode</label>
                          <span className={`px-2 py-0.5 rounded text-[9px] font-black uppercase tracking-wider border ${
                            matchedHostel.attendanceMode === 'gps-only' ? 'bg-amber-100 text-amber-700 border-amber-200'
                            : matchedHostel.attendanceMode === 'biometric' ? 'bg-blue-100 text-blue-700 border-blue-200'
                            : 'bg-green-100 text-green-700 border-green-200'
                          }`}>
                            {matchedHostel.attendanceMode === 'gps-only' ? '📍 GPS ONLY' : matchedHostel.attendanceMode === 'biometric' ? '👆 BIOMETRIC' : '📸 CAMERA'}
                          </span>
                        </div>
                        <div className="flex bg-white p-1 rounded-lg border border-slate-200 w-full sm:w-auto mt-2">
                          <button
                            onClick={() => onSwitchAttendanceMode(matchedHostel, 'gps-only')}
                            className={`flex-1 px-2 py-2 rounded-md text-[9px] font-black uppercase tracking-wider transition-all flex justify-center items-center gap-1.5 ${
                              matchedHostel.attendanceMode === 'gps-only' ? 'bg-slate-900 text-white shadow-sm scale-[1.02]' : 'text-slate-500 hover:bg-slate-50'
                            }`}
                          >
                            📍 GPS
                          </button>
                          <button
                            onClick={() => onSwitchAttendanceMode(matchedHostel, 'biometric')}
                            className={`flex-1 px-2 py-2 rounded-md text-[9px] font-black uppercase tracking-wider transition-all flex justify-center items-center gap-1.5 ${
                              matchedHostel.attendanceMode === 'biometric' ? 'bg-slate-900 text-white shadow-sm scale-[1.02]' : 'text-slate-500 hover:bg-slate-50'
                            }`}
                          >
                            👆 BIO
                          </button>
                          <button
                            onClick={() => onSwitchAttendanceMode(matchedHostel, 'strict')}
                            className={`flex-1 px-2 py-2 rounded-md text-[9px] font-black uppercase tracking-wider transition-all flex justify-center items-center gap-1.5 ${
                              (!matchedHostel.attendanceMode || matchedHostel.attendanceMode === 'strict') ? 'bg-slate-900 text-white shadow-sm scale-[1.02]' : 'text-slate-500 hover:bg-slate-50'
                            }`}
                          >
                            📸 CAM
                          </button>
                        </div>
                        <button
                          onClick={() => handleSyncAllStudents(matchedHostel.name)}
                          disabled={updatingHostelId === 'syncing'}
                          className="mt-3 text-[9px] text-blue-600 font-bold uppercase tracking-wider hover:underline flex items-center gap-1"
                        >
                          🔄 Force Sync All Students to Current Mode
                        </button>

                        {/* 🏷️ REGISTRATION FORMAT SETTING */}
                        <div className="mt-3 bg-slate-50 border border-slate-200/80 rounded-xl p-2.5 space-y-1.5">
                          <div className="flex items-center justify-between gap-1 flex-wrap">
                            <label className="text-[9px] font-black text-slate-600 uppercase tracking-widest flex items-center gap-1">
                              🏷️ Registration Format
                            </label>
                            <span className="text-[8px] font-extrabold text-blue-700 bg-blue-50 border border-blue-200 px-2 py-0.5 rounded">
                              Preview: {(() => {
                                const fmt = matchedHostel.registrationFormat || (matchedHostel.name?.toUpperCase().includes("BOYS") ? "BOYS-{SEQ4}" : matchedHostel.name?.toUpperCase().includes("GANGOTRI") ? "GANGOTRI-{SEQ4}" : matchedHostel.name?.toUpperCase().includes("GAYTRI") ? "GAYTRI-{SEQ4}" : matchedHostel.name?.toUpperCase().includes("GHB") ? "GHB-{SEQ4}" : `${matchedHostel.name?.toUpperCase().replace(/[^A-Z]/g, "")}-{SEQ4}`);
                                let res = fmt;
                                res = res.replace(/{SEQ4}/gi, "0001").replace(/{SEQ3}/gi, "001").replace(/{SEQ}/gi, "0001").replace(/{YEAR}/gi, new Date().getFullYear().toString()).replace(/{YY}/gi, new Date().getFullYear().toString().slice(-2));
                                return !fmt.includes("{") ? `${fmt}-0001` : res;
                              })()}
                            </span>
                          </div>
                          <div className="flex items-center gap-2">
                            <input
                              type="text"
                              defaultValue={matchedHostel.registrationFormat || (matchedHostel.name?.toUpperCase().includes("BOYS") ? "BOYS-{SEQ4}" : matchedHostel.name?.toUpperCase().includes("GANGOTRI") ? "GANGOTRI-{SEQ4}" : matchedHostel.name?.toUpperCase().includes("GAYTRI") ? "GAYTRI-{SEQ4}" : matchedHostel.name?.toUpperCase().includes("GHB") ? "GHB-{SEQ4}" : `${matchedHostel.name?.toUpperCase().replace(/[^A-Z]/g, "")}-{SEQ4}`)}
                              placeholder="e.g. BOYS-{SEQ4}"
                              onBlur={(e) => {
                                const defaultFmt = matchedHostel.name?.toUpperCase().includes("BOYS") ? "BOYS-{SEQ4}" : matchedHostel.name?.toUpperCase().includes("GANGOTRI") ? "GANGOTRI-{SEQ4}" : matchedHostel.name?.toUpperCase().includes("GAYTRI") ? "GAYTRI-{SEQ4}" : matchedHostel.name?.toUpperCase().includes("GHB") ? "GHB-{SEQ4}" : `${matchedHostel.name?.toUpperCase().replace(/[^A-Z]/g, "")}-{SEQ4}`;
                                const newFormat = e.target.value.trim() || defaultFmt;
                                handleUpdateHostelConfig({ ...matchedHostel, id: matchedHostel._id, registrationFormat: newFormat });
                              }}
                              className="flex-1 text-[11px] font-mono font-black uppercase text-slate-800 bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 focus:border-blue-500 focus:outline-none shadow-sm"
                            />
                          </div>
                        </div>

                        {/* WiFi IP Badge & Activity Logs Row */}
                        <div className="mt-3 flex items-center justify-between gap-2">
                          {(() => {
                             const wl = Array.isArray(wifiWhitelist) ? wifiWhitelist : [];
                             const ipEntry = wl.find((w: any) => {
                               if (!w || typeof w !== 'object' || !w.ip) return false;
                               if (w.hostelName && hostel.name && w.hostelName.toLowerCase() === hostel.name.toLowerCase()) {
                                 return true;
                               }
                               if (w.name && typeof w.name === 'string' && hostel.name) {
                                 const cleanWName = w.name.toLowerCase();
                                 const cleanHName = hostel.name.toLowerCase();
                                 return cleanWName.includes(cleanHName) || cleanHName.includes(cleanWName);
                               }
                               return false;
                             });
                            return ipEntry ? (
                              <div className="flex-1 flex items-center gap-1.5 bg-green-50 border border-green-200 rounded-lg px-2.5 py-1.5 min-w-0">
                                <span className="text-green-500 text-xs shrink-0">🌐</span>
                                <span className="text-[9px] font-black text-green-700 uppercase tracking-widest shrink-0">WiFi IP:</span>
                                <span className="text-[10px] font-mono font-bold text-green-900 truncate">{ipEntry.ip}</span>
                                <span className="ml-auto px-1.5 py-0.5 bg-green-200 text-green-800 text-[8px] font-black rounded uppercase tracking-wider shrink-0">✅ SET</span>
                              </div>
                            ) : (
                              <div className="flex-1 flex items-center gap-1.5 bg-orange-50 border border-orange-200 rounded-lg px-2.5 py-1.5 min-w-0">
                                <span className="text-orange-400 text-xs shrink-0">📡</span>
                                <span className="text-[9px] font-bold text-orange-700 truncate">No WiFi IP saved</span>
                                <span className="ml-auto px-1.5 py-0.5 bg-orange-200 text-orange-800 text-[8px] font-black rounded uppercase tracking-wider shrink-0">⚠️ MISSING</span>
                              </div>
                            );
                          })()}
                          <HostelLogsButton
                            hostelName={matchedHostel.name}
                            onClick={() => setActiveLogHostel(matchedHostel.name)}
                          />
                        </div>

                      </div>

                      {/* Credentials & Privileges Configuration */}
                      <div className="grid grid-cols-2 gap-2 sm:gap-3.5 bg-slate-50 p-2 sm:p-4 rounded-xl border border-slate-200/60">
                        {/* Credentials Details (Left Column) */}
                        <div className="space-y-2 sm:space-y-4">
                          <WardenCredentialsInput
                            hostel={hostel}
                            onSave={(combined) => handleUpdateHostelConfig({ ...hostel, id: hostel._id, wardenUsername: combined })}
                          />
                          <div>
                            <label className="text-[8px] sm:text-[10px] font-black text-slate-500 uppercase tracking-widest mb-1 block px-0.5">Warden Password</label>
                            <div className="flex items-center gap-1.5 sm:gap-3 bg-white p-1.5 sm:p-2.5 rounded-lg border border-slate-200 justify-between shadow-sm">
                              <div className="flex items-center gap-1.5 sm:gap-3 overflow-hidden">
                                <div className="h-1.5 w-1.5 rounded-full bg-indigo-500 shrink-0" />
                                <span className="font-bold sm:font-black text-slate-700 text-[10px] sm:text-sm tracking-wide sm:tracking-widest truncate">
                                  {visiblePasswords.has(matchedHostel._id || hostel._id)
                                    ? (matchedHostel.wardenPassword || hostel.wardenPassword || globalWardenPassword || "Not Set")
                                    : ((matchedHostel.wardenPassword || hostel.wardenPassword || globalWardenPassword) ? "••••••••" : "Not Set")
                                  }
                                </span>
                              </div>
                              <button
                                onClick={() => {
                                  const hId = matchedHostel._id || hostel._id;
                                  setVisiblePasswords(prev => {
                                    const newSet = new Set(prev);
                                    if (newSet.has(hId)) newSet.delete(hId);
                                    else newSet.add(hId);
                                    return newSet;
                                  });
                                }}
                                className="p-0.5 text-slate-400 hover:text-indigo-600 transition-colors shrink-0"
                              >
                                {visiblePasswords.has(matchedHostel._id || hostel._id) ? (
                                  <svg className="w-3.5 h-3.5 sm:w-4 sm:h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21" /></svg>
                                ) : (
                                  <svg className="w-3.5 h-3.5 sm:w-4 sm:h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" /></svg>
                                )}
                              </button>
                            </div>
                          </div>

                          {/* Dual Filler: Total Rooms & Total Students */}
                          <div>
                            {/* Dual Header Label */}
                            <div className="grid grid-cols-2 gap-1 text-[8px] sm:text-[10px] font-black uppercase tracking-widest mb-1 px-0.5">
                              <span className="text-slate-500">Total Rooms</span>
                              <span className="text-slate-500 pl-1 whitespace-nowrap">Total Students</span>
                            </div>

                            {/* Same compact single box divided by vertical blue separator */}
                            <div className="flex items-center gap-1 sm:gap-2 bg-white p-1.5 sm:p-2.5 rounded-lg border border-slate-200 shadow-sm focus-within:border-blue-400 focus-within:ring-1 focus-within:ring-blue-100 transition-all">
                              <div className="h-1.5 w-1.5 rounded-full bg-amber-500 shrink-0" />
                              
                              {/* Left Sub-input: Total Rooms */}
                              <input
                                type="number"
                                defaultValue={matchedHostel.totalRooms || detectedRoomsCount || 0}
                                placeholder={String(detectedRoomsCount || 0)}
                                onBlur={(e) => {
                                  const newVal = parseInt(e.target.value);
                                  if (!isNaN(newVal)) {
                                    handleUpdateHostelConfig({ ...matchedHostel, id: matchedHostel._id, totalRooms: newVal });
                                  }
                                }}
                                className="font-bold sm:font-black text-slate-700 text-[10px] sm:text-xs bg-transparent border-none outline-none focus:ring-0 p-0 w-1/2 min-w-0 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                              />

                              {/* Vertical divider line marked with blue pen */}
                              <div className="w-[1.5px] h-4 sm:h-5 bg-blue-500 shrink-0" />

                              {/* Right Sub-input: Total Students (Live count mapped with Screenshot 3 visual room grid) */}
                              <div className="w-1/2 min-w-0 flex items-center justify-between pl-1">
                                <span className="font-bold sm:font-black text-slate-700 text-[10px] sm:text-xs truncate">
                                  {totalStudentsCount}
                                </span>
                                <span className="text-[7.5px] sm:text-[8px] bg-blue-50 text-blue-700 px-1 py-0.5 rounded font-black border border-blue-200 shrink-0">
                                  LIVE
                                </span>
                              </div>
                            </div>
                          </div>

                          {/* Student Alerts */}
                          <div className="flex items-center justify-between bg-white p-1.5 sm:p-2.5 rounded-lg border border-slate-200 shadow-sm">
                            <div className="min-w-0 pr-1">
                              <p className="text-[9px] sm:text-[10px] font-black text-slate-700 uppercase tracking-wider truncate flex items-center gap-1">
                                <span>📱</span> Student Alerts
                              </p>
                              <p className="text-[7px] sm:text-[8px] text-slate-400 font-bold mt-0.5 uppercase truncate">Hostel student alerts</p>
                            </div>
                            <label className="relative inline-flex items-center cursor-pointer shrink-0">
                              <input
                                type="checkbox"
                                checked={hostel.allowStudentNotification !== false}
                                onChange={(e) => handleUpdateHostelConfig({ ...hostel, id: hostel._id, allowStudentNotification: e.target.checked })}
                                className="sr-only peer"
                              />
                              <div className="w-7 h-4 sm:w-9 sm:h-5 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-3 after:w-3 sm:after:h-4 sm:after:w-4 after:transition-all peer-checked:bg-emerald-600"></div>
                            </label>
                          </div>
                        </div>

                        {/* Privileges Switches (Right Column) */}
                        <div className="flex flex-col border-l border-slate-200/60 pl-2 sm:pl-4 justify-between h-full">
                          <label className="text-[8px] sm:text-[10px] font-black text-slate-500 uppercase tracking-widest mb-1.5 sm:mb-2.5 block px-0.5">Warden Privileges</label>
                          <div className="space-y-2 sm:space-y-2.5 flex-1 flex flex-col justify-center">
                            
                            {/* Allow Warden to Add Students */}
                            <div className="flex items-center justify-between bg-white p-1.5 sm:p-2.5 rounded-lg border border-slate-200 shadow-sm">
                              <div className="min-w-0 pr-1">
                                <p className="text-[9px] sm:text-[10px] font-black text-slate-700 uppercase tracking-wider truncate">Add Student</p>
                                <p className="text-[7px] sm:text-[8px] text-slate-400 font-bold mt-0.5 uppercase truncate">Manual register</p>
                              </div>
                              <label className="relative inline-flex items-center cursor-pointer shrink-0">
                                <input
                                  type="checkbox"
                                  checked={!!hostel.allowWardenAddStudent}
                                  onChange={(e) => handleUpdateHostelConfig({ ...hostel, id: hostel._id, allowWardenAddStudent: e.target.checked })}
                                  className="sr-only peer"
                                />
                                <div className="w-7 h-4 sm:w-9 sm:h-5 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-3 after:w-3 sm:after:h-4 sm:after:w-4 after:transition-all peer-checked:bg-indigo-600"></div>
                              </label>
                            </div>

                            {/* Allow Warden to Edit Profiles */}
                            <div className="flex items-center justify-between bg-white p-1.5 sm:p-2.5 rounded-lg border border-slate-200 shadow-sm">
                              <div className="min-w-0 pr-1">
                                <p className="text-[9px] sm:text-[10px] font-black text-slate-700 uppercase tracking-wider truncate">Edit Profile</p>
                                <p className="text-[7px] sm:text-[8px] text-slate-400 font-bold mt-0.5 uppercase truncate">Details updates</p>
                              </div>
                              <label className="relative inline-flex items-center cursor-pointer shrink-0">
                                <input
                                  type="checkbox"
                                  checked={!!hostel.allowWardenEditProfile}
                                  onChange={(e) => handleUpdateHostelConfig({ ...hostel, id: hostel._id, allowWardenEditProfile: e.target.checked })}
                                  className="sr-only peer"
                                />
                                <div className="w-7 h-4 sm:w-9 sm:h-5 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-3 after:w-3 sm:after:h-4 sm:after:w-4 after:transition-all peer-checked:bg-indigo-600"></div>
                              </label>
                            </div>

                            {/* Allow Warden to Remove Students */}
                            <div className="flex items-center justify-between bg-white p-1.5 sm:p-2.5 rounded-lg border border-slate-200 shadow-sm">
                              <div className="min-w-0 pr-1">
                                <p className="text-[9px] sm:text-[10px] font-black text-slate-700 uppercase tracking-wider truncate">Remove Student</p>
                                <p className="text-[7px] sm:text-[8px] text-slate-400 font-bold mt-0.5 uppercase truncate">Permanent deletion</p>
                              </div>
                              <label className="relative inline-flex items-center cursor-pointer shrink-0">
                                <input
                                  type="checkbox"
                                  checked={!!hostel.allowWardenRemoveStudent}
                                  onChange={(e) => handleUpdateHostelConfig({ ...hostel, id: hostel._id, allowWardenRemoveStudent: e.target.checked })}
                                  className="sr-only peer"
                                />
                                <div className="w-7 h-4 sm:w-9 sm:h-5 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-3 after:w-3 sm:after:h-4 sm:after:w-4 after:transition-all peer-checked:bg-indigo-600"></div>
                              </label>
                            </div>

                            {/* Warden Alerts */}
                            <div className="flex items-center justify-between bg-white p-1.5 sm:p-2.5 rounded-lg border border-slate-200 shadow-sm">
                              <div className="min-w-0 pr-1">
                                <p className="text-[9px] sm:text-[10px] font-black text-slate-700 uppercase tracking-wider truncate flex items-center gap-1">
                                  <span>🔔</span> Warden Alerts
                                </p>
                                <p className="text-[7px] sm:text-[8px] text-slate-400 font-bold mt-0.5 uppercase truncate">Warden mobile alerts</p>
                              </div>
                              <label className="relative inline-flex items-center cursor-pointer shrink-0">
                                <input
                                  type="checkbox"
                                  checked={hostel.allowWardenNotification !== false}
                                  onChange={(e) => handleUpdateHostelConfig({ ...hostel, id: hostel._id, allowWardenNotification: e.target.checked })}
                                  className="sr-only peer"
                                />
                                <div className="w-7 h-4 sm:w-9 sm:h-5 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-3 after:w-3 sm:after:h-4 sm:after:w-4 after:transition-all peer-checked:bg-emerald-600"></div>
                              </label>
                            </div>

                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* MULTI-HOSTEL ACCOUNTS SECTION */}
          <div className="mt-8 pt-8 border-t-2 border-slate-100">
            <div className="flex items-center justify-between gap-3 mb-6">
              <div className="min-w-0 flex-1">
                <h3 className="text-sm sm:text-xl font-black text-slate-800 tracking-tight truncate">Unified Campus Accounts</h3>
                <p className="text-[9px] sm:text-xs text-slate-500 font-bold uppercase tracking-wide mt-0.5 truncate">Manage cross-campus manager accounts</p>
              </div>
              <button
                onClick={() => {
                  setEditingAccountId(null);
                  setNewAccountForm({ username: "", password: "", hostels: [] });
                  setIsCreatingAccount(!isCreatingAccount);
                }}
                className="px-3 py-2 sm:px-6 sm:py-2.5 bg-slate-900 text-white rounded-xl text-[9px] sm:text-[10px] font-black uppercase tracking-wider hover:bg-slate-800 transition-all shadow-md flex items-center gap-1.5 shrink-0"
              >
                <svg className="w-3.5 h-3.5 sm:w-4 sm:h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M12 4v16m8-8H4" /></svg>
                Create Account
              </button>
            </div>

            {isCreatingAccount && (
              <div className="bg-white p-6 rounded-2xl border-2 border-indigo-100 shadow-lg mb-8">
                <h4 className="font-black text-indigo-900 uppercase tracking-widest mb-6">{editingAccountId ? "Edit Campus Account" : "New Campus Account"}</h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
                  <div>
                    <label className="block text-[10px] font-black text-slate-500 uppercase tracking-widest mb-2 px-1">Username</label>
                    <input
                      type="text"
                      value={newAccountForm.username}
                      onChange={e => setNewAccountForm({ ...newAccountForm, username: e.target.value })}
                      className="w-full h-12 px-4 rounded-xl bg-slate-50 border border-slate-200 focus:border-indigo-500 focus:bg-white outline-none font-bold"
                      placeholder="e.g. super_warden"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-black text-slate-500 uppercase tracking-widest mb-2 px-1">Password</label>
                    <input
                      type="text"
                      value={newAccountForm.password}
                      onChange={e => setNewAccountForm({ ...newAccountForm, password: e.target.value })}
                      className="w-full h-12 px-4 rounded-xl bg-slate-50 border border-slate-200 focus:border-indigo-500 focus:bg-white outline-none font-bold"
                      placeholder="******"
                    />
                  </div>
                </div>

                <div className="mb-8">
                  <label className="block text-[10px] font-black text-slate-500 uppercase tracking-widest mb-3 px-1">Assign Hostels</label>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                    {effectiveHostels.map((h: any) => (
                      <label key={h._id || h.id || h.name} className={`flex items-center gap-3 p-3 rounded-xl border-2 cursor-pointer transition-all ${newAccountForm.hostels.includes(h.name) ? 'border-indigo-500 bg-indigo-50' : 'border-slate-100 hover:border-slate-200'}`}>
                        <input
                          type="checkbox"
                          checked={newAccountForm.hostels.includes(h.name)}
                          onChange={e => {
                            if (e.target.checked) setNewAccountForm({ ...newAccountForm, hostels: [...newAccountForm.hostels, h.name] });
                            else setNewAccountForm({ ...newAccountForm, hostels: newAccountForm.hostels.filter(hn => hn !== h.name) });
                          }}
                          className="w-5 h-5 rounded text-indigo-600 focus:ring-indigo-500"
                        />
                        <span className="font-bold text-xs text-slate-700">{formatHostelDisplay(h.name)}</span>
                      </label>
                    ))}
                  </div>
                </div>

                <div className="flex justify-end gap-3">
                  <button
                    onClick={() => {
                      setIsCreatingAccount(false);
                      setEditingAccountId(null);
                      setNewAccountForm({ username: "", password: "", hostels: [] });
                    }}
                    className="px-6 py-2.5 rounded-xl font-bold text-slate-500 hover:bg-slate-100 transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={() => {
                      if (!newAccountForm.username || !newAccountForm.password || newAccountForm.hostels.length === 0) {
                        alert("Please fill all fields and select at least one hostel.");
                        return;
                      }
                      if (editingAccountId) handleManageWardenAccount("update", { ...newAccountForm, accountId: editingAccountId });
                      else handleManageWardenAccount("create", newAccountForm);
                    }}
                    className="px-8 py-2.5 bg-indigo-600 text-white rounded-xl font-black text-[10px] uppercase tracking-widest hover:bg-indigo-700 shadow-lg shadow-indigo-200 transition-all"
                  >
                    {editingAccountId ? "Update Account" : "Save Account"}
                  </button>
                </div>
              </div>
            )}

            <div className="grid gap-4">
              {wardenAccounts.length === 0 && !isCreatingAccount && (
                <div className="py-6 text-center text-slate-400 font-medium italic bg-white rounded-2xl border border-dashed border-slate-200">
                  No unified accounts created yet.
                </div>
              )}
              {wardenAccounts.map((acc: any, idx: number) => (
                <div key={idx} className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-3 mb-2">
                      <div className="h-2 w-2 rounded-full bg-indigo-500" />
                      <h4 className="text-base font-black text-slate-800">{acc.username}</h4>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {acc.hostels.map((h: string) => (
                        <span key={h} className="px-2 py-0.5 bg-slate-100 text-slate-600 text-[9px] font-bold uppercase tracking-wider rounded-md">
                          {formatHostelDisplay(h)}
                        </span>
                      ))}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 self-start md:self-center">
                    <button
                      onClick={() => {
                        setNewAccountForm({ username: acc.username, password: acc.password || "", hostels: acc.hostels });
                        setEditingAccountId(acc._id || null);
                        setIsCreatingAccount(true);
                      }}
                      className="px-3 py-1.5 text-indigo-600 hover:bg-indigo-50 rounded-lg text-[10px] font-black uppercase tracking-widest transition-colors"
                    >
                      Edit
                    </button>
                    <button
                      onClick={async () => {
                        if (await showConfirm("Delete this account?")) handleManageWardenAccount("delete", { username: acc.username });
                      }}
                      className="px-3 py-1.5 text-red-500 hover:bg-red-50 rounded-lg text-[10px] font-black uppercase tracking-widest transition-colors"
                    >
                      Remove
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
      </div>
      {activeLogHostel && (
        <HostelLogsModal
          hostelName={activeLogHostel}
          onClose={() => setActiveLogHostel(null)}
        />
      )}
    </div>
  );
}
