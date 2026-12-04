"use client";

import { useState, useMemo } from "react";

export function useAdminAuditStats() {
  // Audit States

  const [auditResults, setAuditResults] = useState<any[]>([]);

  const [isAuditing, setIsAuditing] = useState(false);

  const [activeAuditType, setActiveAuditType] = useState<"phone" | "regid" | "erpid" | "gibberish" | "biometrics" | null>(null);

  const [biometricAuditHostel, setBiometricAuditHostel] = useState<string>("ALL");

  const [biometricAuditSemester, setBiometricAuditSemester] = useState<string>("ALL");

  const [biometricAuditSearch, setBiometricAuditSearch] = useState<string>("");

  const [biometricAuditDisplayLimit, setBiometricAuditDisplayLimit] = useState<number>(30);

  const [selectedBiometricStudentIds, setSelectedBiometricStudentIds] = useState<string[]>([]);

  const [isFlaggingBiometricRetake, setIsFlaggingBiometricRetake] = useState(false);



  // ⚡ MEMOIZED BIOMETRIC AUDIT SELECTORS (Zero CPU Spikes & 60 FPS Smooth UI)

  const { uniqueBiometricHostels, allBiometricSemesterList, biometricHostelCounts } = useMemo(() => {

    const hostelsSet = new Set<string>();

    // Always include all 8 standard academic semesters (1, 2, 3, 4, 5, 6, 7, 8 - both odd and even)

    const semestersSet = new Set<string>(["1", "2", "3", "4", "5", "6", "7", "8"]);

    const hCounts: Record<string, number> = {};



    for (const s of auditResults) {

      const h = (s.hostelName || "UNASSIGNED").trim();

      if (h) {

        hostelsSet.add(h);

        const hKey = h.toUpperCase();

        hCounts[hKey] = (hCounts[hKey] || 0) + 1;

      }



      const dyn = typeof s.dynamicFields === 'object' && s.dynamicFields !== null ? s.dynamicFields : {};

      const rawSem = String(s.semester || dyn.semester || dyn.Semester || "").trim();

      if (rawSem) {

        // Extract semester number or custom label

        const numMatch = rawSem.match(/^(\d+)(?:st|nd|rd|th)?(?:\s*sem|\s*semester)?$/i) || rawSem.match(/^(?:semester|sem)\s*(\d+)/i);

        const semKey = numMatch ? numMatch[1] : rawSem.replace(/^semester\s*/i, '').replace(/^sem\s*/i, '').trim();

        if (semKey) semestersSet.add(semKey);

      }

    }



    return {

      uniqueBiometricHostels: Array.from(hostelsSet).sort(),

      allBiometricSemesterList: Array.from(semestersSet).sort((a, b) => {

        const numA = parseInt(a, 10);

        const numB = parseInt(b, 10);

        if (!isNaN(numA) && !isNaN(numB)) return numA - numB;

        return a.localeCompare(b);

      }),

      biometricHostelCounts: hCounts

    };

  }, [auditResults]);



  // Helper to normalize any semester representation to its canonical key

  const normalizeSemesterKey = (raw: string): string => {

    if (!raw) return "";

    const cleaned = raw.trim();

    const numMatch = cleaned.match(/^(\d+)(?:st|nd|rd|th)?(?:\s*sem|\s*semester)?$/i) || cleaned.match(/^(?:semester|sem)\s*(\d+)/i);

    if (numMatch) return numMatch[1];

    return cleaned.replace(/^semester\s*/i, '').replace(/^sem\s*/i, '').trim().toUpperCase();

  };



  // Compute semester counts dynamically based on selected hostel

  const biometricSemesterStats = useMemo(() => {

    const sCounts: Record<string, number> = {};

    const selectedHostelUpper = biometricAuditHostel.toUpperCase();



    const relevantStudents = auditResults.filter(s => {

      if (biometricAuditHostel === "ALL") return true;

      const sHostel = (s.hostelName || "UNASSIGNED").trim().toUpperCase();

      return sHostel === selectedHostelUpper;

    });



    for (const s of relevantStudents) {

      const dyn = typeof s.dynamicFields === 'object' && s.dynamicFields !== null ? s.dynamicFields : {};

      const rawSem = String(s.semester || dyn.semester || dyn.Semester || "").trim();

      const semKey = normalizeSemesterKey(rawSem);

      if (semKey) {

        sCounts[semKey] = (sCounts[semKey] || 0) + 1;

      }

    }



    return {

      counts: sCounts,

      total: relevantStudents.length

    };

  }, [auditResults, biometricAuditHostel]);



  const filteredBiometricStudents = useMemo(() => {

    if (activeAuditType !== "biometrics" || auditResults.length === 0) return [];

    const selectedHostelUpper = biometricAuditHostel.toUpperCase();

    const selectedSemKey = normalizeSemesterKey(biometricAuditSemester);

    const searchQuery = biometricAuditSearch.trim().toLowerCase();



    return auditResults.filter(s => {

      const sHostel = (s.hostelName || "UNASSIGNED").trim().toUpperCase();

      if (biometricAuditHostel !== "ALL" && sHostel !== selectedHostelUpper) return false;



      if (biometricAuditSemester !== "ALL") {

        const dyn = typeof s.dynamicFields === 'object' && s.dynamicFields !== null ? s.dynamicFields : {};

        const rawSem = String(s.semester || dyn.semester || dyn.Semester || "").trim();

        const studentSemKey = normalizeSemesterKey(rawSem);

        if (studentSemKey !== selectedSemKey && rawSem.toUpperCase() !== biometricAuditSemester.toUpperCase()) {

          return false;

        }

      }



      if (searchQuery) {

        const name = String(s.name || '').toLowerCase();

        const regId = String(s.registrationId || '').toLowerCase();

        const room = String(s.roomNumber || '').toLowerCase();

        const phone = String(s.phoneNumber || '').toLowerCase();

        const email = String(s.email || '').toLowerCase();

        const hostel = String(s.hostelName || '').toLowerCase();

        if (!name.includes(searchQuery) && !regId.includes(searchQuery) && !room.includes(searchQuery) && !phone.includes(searchQuery) && !email.includes(searchQuery) && !hostel.includes(searchQuery)) {

          return false;

        }

      }

      return true;

    });

  }, [auditResults, activeAuditType, biometricAuditHostel, biometricAuditSemester, biometricAuditSearch]);



  const selectedBiometricSet = useMemo(() => new Set(selectedBiometricStudentIds), [selectedBiometricStudentIds]);




  return {
    auditResults,
    setAuditResults,
    isAuditing,
    setIsAuditing,
    activeAuditType,
    setActiveAuditType,
    biometricAuditHostel,
    setBiometricAuditHostel,
    biometricAuditSemester,
    setBiometricAuditSemester,
    biometricAuditSearch,
    setBiometricAuditSearch,
    biometricAuditDisplayLimit,
    setBiometricAuditDisplayLimit,
    selectedBiometricStudentIds,
    setSelectedBiometricStudentIds,
    isFlaggingBiometricRetake,
    setIsFlaggingBiometricRetake,
    uniqueBiometricHostels,
    allBiometricSemesterList,
    biometricHostelCounts,
    normalizeSemesterKey,
    biometricSemesterStats,
    filteredBiometricStudents,
    selectedBiometricSet,
  };
}
