"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { onAuthStateChanged, signOut as firebaseSignOut } from "firebase/auth";
import { auth as firebaseAuth } from "@/lib/firebase";
import { supabase } from "@/lib/supabase";

import { useRef } from "react";
import * as faceMatching from "@/lib/faceMatching";
import { formatDateDDMMYYYY } from "@/lib/dateFormat";
import { saveBiometricDescriptor } from "@/lib/biometricVault";
import { buildDefaultFormBuilderConfig } from "@/lib/formTemplates";
import AadhaarQrVerifyCard, {
  type AadhaarVerificationMode,
  type VerifiedAadhaarStudentData,
} from "@/app/components/AadhaarQrVerifyCard";

const resolveClientTenantSlug = (): string => {
  if (typeof window === "undefined") return "";
  try {
    const params = new URLSearchParams(window.location.search);
    const urlTenant = params.get("tenant")?.trim().toLowerCase();
    if (urlTenant && urlTenant !== "default") {
      localStorage.setItem("lastTenantSlug", urlTenant);
      document.cookie = `tenant-slug=${urlTenant}; path=/; max-age=${60 * 60 * 24 * 180}; SameSite=Lax`;
      return urlTenant;
    }
    const cookieMatch = document.cookie.match(/(?:^|;\s*)tenant-slug=([^;]+)/);
    const cookieTenant = cookieMatch ? decodeURIComponent(cookieMatch[1]).trim().toLowerCase() : "";
    if (cookieTenant && cookieTenant !== "default") return cookieTenant;
    const stored = (localStorage.getItem("lastTenantSlug") || "").trim().toLowerCase();
    if (stored && stored !== "default") return stored;
  } catch {}
  return "";
};

const getTenantFormCacheKey = (slug: string) =>
  `cachedFormBuilderConfig_${slug || "default"}`;

// Global flag to track if warmup is done so we don't do it twice
let globalIsAIWarmedUp = false;
let warmupPromise: Promise<void> | null = null;

const loadAIModels = async () => {
    if (globalIsAIWarmedUp) return;
    if (warmupPromise) return warmupPromise;

    warmupPromise = (async () => {
      try {
        console.log("⚡ [AI LOADING] Starting SSD model load...");
        // ⚠️ MUST load accurate=true (SSD) — TinyFaceDetector descriptors are incompatible
        // with SSD descriptors used at attendance verification time.
        await faceMatching.loadFaceApiModels(true);
        
        globalIsAIWarmedUp = true;
        console.log("⚡ [AI LOADING] SSD models loaded successfully!");
      } catch (e) {
        console.error("⚡ [AI LOADING] Failed to load models:", e);
      } finally {
        warmupPromise = null;
      }
    })();
    return warmupPromise;
};

const DEFAULT_UNDERTAKING_TEXT = `I, {name}, S/o / D/o {parent}, student of {college} (Email: {email}, Mobile: {phone}), hereby undertake that I shall abide by the following terms and conditions governing my stay in the hostel:
1. I shall maintain discipline, decorum, and good conduct at all times within the hostel premises and shall not indulge in any act of indiscipline or misconduct.
2. I shall not leave the hostel premises without obtaining prior permission from the competent authority, wherever applicable.
3. I shall not keep or use any prohibited electrical or electronic appliances in the hostel. Any violation of this provision shall render me liable to disciplinary action as recommended by the Discipline Committee.
4. I shall neither possess, consume, nor distribute any intoxicating substances, alcoholic beverages, tobacco, cigarettes, vaping devices, or any other smoking materials within the hostel premises. Violation of this condition may result in disciplinary action, including expulsion from the hostel.
5. I shall neither engage in nor encourage ragging or any other form of harassment, bullying, or in disciplinary activity. I further undertake to immediately report any such incident to the hostel administration or the appropriate institutional authority.
6. I shall strictly comply with all the rules, regulations, instructions, and guidelines issued by the hostel administration and the mess management from time to time.
7. I shall not permit any unauthorized person or non-hosteller to stay in or occupy my hostel room without prior written permission from the hostel administration.
8. I acknowledge that I am solely responsible for the safety and security of my personal belongings, cash, valuables, and other possessions. The institution and hostel administration shall not be held liable for any loss, theft, or damage to the same.
9. I undertake to promptly inform the institution of any change in my residential address, contact details, or the contact details of my parent(s)/guardian(s).
10. A student securing less than 75% attendance in any two semesters shall not be eligible for hostel admission or renewal of hostel accommodation for the subsequent academic session.
11. The hostel allotment shall remain valid only up to 30 June of the respective academic session unless otherwise notified by the institution.
12. In the event of vacating the hostel before the completion of the academic session, I shall be liable to pay the full hostel fee for the entire academic year and mess charges up to the month in which I vacate the hostel. The hostel fee shall be non-refundable under any circumstances.
13. The hostel administration reserves the absolute right to change, shift, or reassign my hostel room at any time in the interest of administration, discipline, maintenance, or any other institutional requirement.
14. I understand and agree that the hostel fee is subject to revision from the subsequent academic session as determined by the competent authority of the institution.
15. I further undertake to comply with any additional rules, regulations, or instructions issued by the institution or hostel administration from time to time. Failure to comply with any of the above conditions may result in disciplinary action, including suspension or cancellation of hostel accommodation, without prejudice to any other action deemed appropriate by the institution.
16. I will not remain in hostel room during the class hours, without any valid reason. In case there is a reason, the warden will be informed by me. In case I fail to do so, action may be taken against me.

I hereby declare that I have carefully read, understood, and accepted all the above terms and conditions. I agree to abide by them throughout my stay in the hostel.

Name of Student: {name}                Signature of Student: ________________
Place: ________________               Date: ________________

I certify that my ward will abide by the above undertaking.

Name of the Parent: {parent}          Signature: ________________
Place: ________________               Date: ________________`;

const getDefaultUndertakingText = () => {
  return DEFAULT_UNDERTAKING_TEXT;
};

export default function OnboardingPage() {
  const router = useRouter();
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const overlayCanvasRef = useRef<HTMLCanvasElement>(null);
  const [capturedImage, setCapturedImage] = useState<string | null>(null);
  const [processingImage, setProcessingImage] = useState<string | null>(null);
  const [faceDescriptor, setFaceDescriptor] = useState<Float32Array | null>(null);
  const [faceFivePoints, setFaceFivePoints] = useState<Array<[number, number]> | null>(null);
  const [faceFivePointsDims, setFaceFivePointsDims] = useState<{ width: number; height: number } | null>(null);
  const [isCapturingDescriptor, setIsCapturingDescriptor] = useState(false);
  const [isCameraOpen, setIsCameraOpen] = useState(false);
  const [isCameraStarting, setIsCameraStarting] = useState(false);
  const [isFaceProcessing, setIsFaceProcessing] = useState(false);
  const [processingStep, setProcessingStep] = useState<string>("📸 Photo captured! Analyzing face & sharpness...");

  const [showOtpModal, setShowOtpModal] = useState(false);
  const [otp, setOtp] = useState("");
  const [otpLoading, setOtpLoading] = useState(false);
  const [otpError, setOtpError] = useState("");
  const [isSuccess, setIsSuccess] = useState(false);
  const [isSavingDB, setIsSavingDB] = useState(false);

  const [faceError, setFaceError] = useState<string | null>(null);
  const [isFaceInFrame, setIsFaceInFrame] = useState(false);
  const [hostels, setHostels] = useState<Array<{ _id: string; name: string }>>([]);
  const [hostelsLoading, setHostelsLoading] = useState(true);

  const [formData, setFormData] = useState<Record<string, string>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [duplicateWarnings, setDuplicateWarnings] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);
  const [isProfileLocked, setIsProfileLocked] = useState(false);
  const [isExistingStudent, setIsExistingStudent] = useState(false);
  const [user, setUser] = useState<any>(null);
  const [formConfig, setFormConfig] = useState<Record<string, any>>({});
  const [formBuilderConfig, setFormBuilderConfig] = useState<any[]>([]);
  const [tempConfig, setTempConfig] = useState<any[]>([]);
  const [loadingProgress, setLoadingProgress] = useState(0);
  const [agreeUndertaking, setAgreeUndertaking] = useState(true);
  const [currentStep, setCurrentStep] = useState(0); // Multi-step wizard step index
  const [stepErrors, setStepErrors] = useState<Record<string, string>>({});
  const [tenantSlug, setTenantSlug] = useState<string>("");
  const [tenantDisplayName, setTenantDisplayName] = useState<string>("");
  const [aadhaarMode, setAadhaarMode] = useState<AadhaarVerificationMode>("off");
  const [aadhaarVerifiedStudent, setAadhaarVerifiedStudent] = useState<VerifiedAadhaarStudentData | null>(null);
  const [aadhaarToken, setAadhaarToken] = useState<string>("");
  const [aadhaarManualReviewRequested, setAadhaarManualReviewRequested] = useState(false);
  const [aadhaarManualReviewReason, setAadhaarManualReviewReason] = useState("");



  useEffect(() => {
    // ⚡ Pre-warm SSD Face AI models in the background immediately on page load
    loadAIModels().catch(() => {});

    const activeSlug = resolveClientTenantSlug();
    if (activeSlug) setTenantSlug(activeSlug);

    // ⚡ Safe Tenant-Scoped LocalStorage Hydration (prevents cross-campus form bleed)
    try {
      localStorage.removeItem('cachedFormBuilderConfig');
      const cached = localStorage.getItem(getTenantFormCacheKey(activeSlug));
      if (cached) {
        const parsed = JSON.parse(cached);
        if (Array.isArray(parsed) && parsed.length > 0) {
          setFormBuilderConfig(parsed);
          setLoadingProgress(100);
        }
      }
    } catch (e) {
      console.error("Cache read error", e);
    }
  }, []);

  // ⚡ Pre-fill email in formData for new user onboarding (live Firebase email always wins over cache)
  useEffect(() => {
    const isVerifiedFirebaseUser = user?.source === 'firebase' && Boolean(user?.email);
    const savedEmail = (
      user?.email ||
      (typeof window !== 'undefined' ? (localStorage.getItem('userEmail') || localStorage.getItem('studentEmail') || '') : '')
    ).toLowerCase().trim();
    if (savedEmail) {
      setFormData(prev => {
        const updated = { ...prev };
        let changed = false;
        formBuilderConfig.forEach(f => {
          const lowerId = f.id.toLowerCase();
          const lowerLbl = (f.label || '').toLowerCase();
          if (f.type === 'email' || lowerId.includes('email') || lowerLbl.includes('email')) {
            if (!updated[f.id] || (isVerifiedFirebaseUser && String(updated[f.id]).toLowerCase().trim() !== savedEmail)) {
              updated[f.id] = savedEmail;
              changed = true;
            }
          }
        });
        if (!updated.email || (isVerifiedFirebaseUser && String(updated.email).toLowerCase().trim() !== savedEmail)) {
          updated.email = savedEmail;
          changed = true;
        }
        if (!updated.emailAddress || (isVerifiedFirebaseUser && String(updated.emailAddress).toLowerCase().trim() !== savedEmail)) {
          updated.emailAddress = savedEmail;
          changed = true;
        }
        if (!updated.studentEmail || (isVerifiedFirebaseUser && String(updated.studentEmail).toLowerCase().trim() !== savedEmail)) {
          updated.studentEmail = savedEmail;
          changed = true;
        }
        return changed ? updated : prev;
      });
    }
  }, [user, formBuilderConfig]);



  // Smooth progress bar animation
  useEffect(() => {
    // If form is already showing, do nothing
    if (formBuilderConfig.length > 0) return;

    if (tempConfig.length > 0) {
      // Data loaded, accelerate to 100% ONLY if AI is warmed up
      const interval = setInterval(() => {
        setLoadingProgress((prev) => {
          let next = prev + 8;
          
          if (next >= 100) {
            // Wait for CSS transition to finish before showing the form
            setTimeout(() => {
              setFormBuilderConfig(tempConfig);
            }, 400);
            clearInterval(interval);
            return 100;
          }
          return next;
        });
      }, 30);
      return () => clearInterval(interval);
    } else {
      // Data not loaded yet, simulate loading up to 95%
      const interval = setInterval(() => {
        setLoadingProgress((prev) => {
          if (prev >= 95) return prev; // Hold at 95%
          return prev + Math.floor(Math.random() * 8) + 1;
        });
      }, 150);
      return () => clearInterval(interval);
    }
  }, [tempConfig, formBuilderConfig.length]);

  // Fetch hostels from API
  useEffect(() => {
    const activeSlug = resolveClientTenantSlug();
    const withTenantParam = (path: string) => {
      const url = new URL(path, window.location.origin);
      if (activeSlug) url.searchParams.set("tenant", activeSlug);
      return url.href;
    };

    const fetchHostels = async () => {
      try {
        setHostelsLoading(true);
        const response = await fetch(withTenantParam("/api/hostels"), { cache: "no-store" });

        if (!response.ok) {
          throw new Error(`API error: ${response.status}`);
        }

        const data = await response.json();
        if (response.ok && data.hostels) {
          setHostels(data.hostels);
        } else {
          console.error("Failed to fetch hostels:", data.error);
        }
      } catch (error) {
        console.error("Error fetching hostels:", error);
      } finally {
        setHostelsLoading(false);
      }
    };

    const fetchConfig = async () => {
      try {
        const response = await fetch(withTenantParam("/api/admin/settings"), { cache: "no-cache" });

        if (!response.ok) {
          throw new Error(`API error: ${response.status}`);
        }

        const data = await response.json();
        const resolvedSlug = (data.tenantSlug || activeSlug || "").toLowerCase();
        if (resolvedSlug) setTenantSlug(resolvedSlug);
        if (data.tenantName) setTenantDisplayName(data.tenantName);

        if (data.success) {
          setFormConfig(data.registrationFieldsConfig || {});
          const rawMode = String(
            data.aadhaarVerificationMode ||
            data.registrationFieldsConfig?.aadhaarVerificationMode ||
            "off"
          ).toLowerCase();
          setAadhaarMode(rawMode === "optional" || rawMode === "required" ? rawMode : "off");
        }

        const resolvedConfig =
          Array.isArray(data.formBuilderConfig) && data.formBuilderConfig.length > 0
            ? data.formBuilderConfig
            : buildDefaultFormBuilderConfig({ tenantSlug: resolvedSlug });

        setTempConfig(resolvedConfig);
        // Also sync live config immediately if form was already hydrated from cache
        setFormBuilderConfig((prev) => (prev.length > 0 ? resolvedConfig : prev));
        if (typeof window !== 'undefined' && Array.isArray(data.formBuilderConfig) && data.formBuilderConfig.length > 0) {
          localStorage.setItem(getTenantFormCacheKey(resolvedSlug), JSON.stringify(resolvedConfig));
        }
      } catch (error) {
        console.error("Error fetching form config:", error);
        // Never leave the student stuck at 98% if settings fetch fails
        const fallbackConfig = buildDefaultFormBuilderConfig({ tenantSlug: activeSlug });
        setTempConfig(fallbackConfig);
      }
    };

    fetchHostels();
    fetchConfig();
  }, []);

  useEffect(() => {
    const initAuth = async () => {
      const storedUserEmail = (typeof window !== 'undefined' ? (localStorage.getItem("userEmail") || localStorage.getItem("studentEmail") || "") : "").toLowerCase().trim();
      const justLoggedIn = typeof window !== 'undefined' && (localStorage.getItem("userType") === "student" || !!storedUserEmail);

      // Pre-fill email from localStorage immediately if present
      if (storedUserEmail) {
        setUser({ uid: storedUserEmail, email: storedUserEmail, source: 'cached' });
        setFormData(prev => ({
          ...prev,
          email: prev.email || storedUserEmail,
          studentEmail: prev.studentEmail || storedUserEmail,
          emailAddress: prev.emailAddress || storedUserEmail,
          email_address: prev.email_address || storedUserEmail,
          emailId: prev.emailId || storedUserEmail
        }));
      }

      let userResolved = false;

      const unsubscribe = onAuthStateChanged(firebaseAuth, async (currentUser) => {
        const liveEmail = (currentUser?.email || "").toLowerCase().trim();
        const activeEmail = liveEmail || storedUserEmail || "";
        if (currentUser || activeEmail) {
          userResolved = true;

          // ⚡ Account switch check: if Firebase signed in with a DIFFERENT email than cached localStorage,
          // purge the previous student's cache immediately while keeping same-email sessions instant.
          if (typeof window !== 'undefined' && liveEmail) {
            const cachedEmail = (localStorage.getItem("userEmail") || localStorage.getItem("studentEmail") || "").toLowerCase().trim();
            if (cachedEmail && cachedEmail !== liveEmail) {
              [
                "cachedStudentData",
                "cachedStudentPermissions",
                "cachedParentStudentData",
                "studentStatus",
                "studentName",
                "firebaseUID",
              ].forEach((k) => {
                try { localStorage.removeItem(k); } catch {}
              });
              try { sessionStorage.removeItem("cached_student_network_v1"); } catch {}
            }
          }

          const uid = currentUser?.uid || activeEmail;
          setUser({ uid, email: activeEmail, source: currentUser ? 'firebase' : 'cached' });
          if (activeEmail) {
            if (typeof window !== 'undefined') {
              localStorage.setItem("userEmail", activeEmail);
              localStorage.setItem("studentEmail", activeEmail);
              localStorage.setItem("userType", "student");
              if (currentUser?.uid) {
                localStorage.setItem("firebaseUID", currentUser.uid);
              }
            }
            // Live Firebase email ALWAYS overwrites any pre-filled stale cached email
            setFormData(prev => ({
              ...prev,
              email: liveEmail ? liveEmail : (prev.email || activeEmail),
              studentEmail: liveEmail ? liveEmail : (prev.studentEmail || activeEmail),
              emailAddress: liveEmail ? liveEmail : (prev.emailAddress || activeEmail),
              email_address: liveEmail ? liveEmail : (prev.email_address || activeEmail),
              emailId: liveEmail ? liveEmail : (prev.emailId || activeEmail)
            }));
          }
          try {
            const activeSlug = resolveClientTenantSlug();
            const tenantParam = activeSlug ? `&tenant=${encodeURIComponent(activeSlug)}` : "";
            const response = await fetch(`/api/students?email=${encodeURIComponent(activeEmail)}${tenantParam}`);
            const data = await response.json();
            if (data.student) {
              const searchParams = typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : null;
              const isEditMode = searchParams ? searchParams.get("mode") === "edit" : false;

              // ⚡ If student already exists in DB and is NOT in edit mode, route directly to Dashboard!
              if (!isEditMode) {
                console.log('[Onboarding] Existing student found in database — redirecting directly to dashboard');
                localStorage.setItem("userType", "student");
                localStorage.setItem("cachedStudentData", JSON.stringify(data.student));
                document.cookie = "userType=student; path=/; max-age=2592000; SameSite=Lax";
                window.location.href = activeSlug ? `/?tenant=${encodeURIComponent(activeSlug)}` : "/";
                return;
              }

              // ⚡ Pre-fill existing student details with comprehensive alias normalization
              setIsExistingStudent(true);
              const s = data.student;
              const dyn = s.dynamicFields || {};
              const prof = s.profile || {};

              const getVal = (...keys: string[]) => {
                for (const k of keys) {
                  if (s[k] !== undefined && s[k] !== null && String(s[k]).trim() !== "") return String(s[k]);
                  if (dyn[k] !== undefined && dyn[k] !== null && String(dyn[k]).trim() !== "") return String(dyn[k]);
                  if (prof[k] !== undefined && prof[k] !== null && String(prof[k]).trim() !== "") return String(prof[k]);
                }
                return "";
              };

              const formatDateVal = (rawDate: any) => {
                if (!rawDate) return "";
                try {
                  const d = new Date(rawDate);
                  if (!isNaN(d.getTime())) {
                    return d.toISOString().split("T")[0];
                  }
                } catch (e) {}
                return String(rawDate).split("T")[0] || "";
              };

              const nameVal = getVal("name", "fullName", "studentName");
              const phoneVal = getVal("phoneNumber", "phone", "mobile", "contact");
              const emailVal = getVal("email", "emailAddress") || activeEmail;
              const genderVal = getVal("gender", "sex");
              const dobVal = formatDateVal(getVal("dob", "dateOfBirth", "birthDate"));
              const categoryVal = getVal("category", "socialCategory");
              const erpVal = getVal("erpId", "erpInformation", "erp_id", "erp");
              const collegeVal = getVal("collegeName", "college", "institute");
              const branchVal = getVal("branch", "department");
              const yearVal = getVal("currentYear", "year", "academicYear");
              const semVal = getVal("semester", "sem");
              const secVal = getVal("section", "sec");
              const fatherNameVal = getVal("fatherName", "father_name", "fathersName");
              const fatherPhoneVal = getVal("fatherNumber", "fatherPhone", "father_phone", "fathersPhoneNo");
              const motherNameVal = getVal("motherName", "mother_name", "mothersName");
              const motherPhoneVal = getVal("motherNumber", "motherPhone", "mother_phone", "mothersPhoneNo");
              const guardianAddressVal = getVal("localGuardianAddress", "guardianAddress", "local_guardian_address");
              const guardianPhoneVal = getVal("localGuardianPhoneNumber", "guardianPhone", "local_guardian_phone", "localGuardianPhone");
              const homeStateVal = getVal("homeState", "state");
              const permanentAddressVal = getVal("permanentAddress", "address");
              const hostelVal = getVal("hostelName", "hostel");
              const floorVal = getVal("floorNumber", "floor");
              const roomVal = getVal("roomNumber", "room");
              const joiningDateVal = formatDateVal(getVal("joiningDate", "doj", "joinedDate"));

              const initialForm: Record<string, string> = {
                ...dyn,
                ...s,
                name: nameVal,
                fullName: nameVal,
                studentName: nameVal,
                phone: phoneVal,
                phoneNumber: phoneVal,
                mobile: phoneVal,
                email: emailVal,
                gender: genderVal,
                dob: dobVal,
                dateOfBirth: dobVal,
                category: categoryVal,
                socialCategory: categoryVal,
                erpId: erpVal,
                erpInformation: erpVal,
                erp_id: erpVal,
                collegeName: collegeVal,
                college: collegeVal,
                branch: branchVal,
                currentYear: yearVal,
                year: yearVal,
                semester: semVal,
                sem: semVal,
                section: secVal,
                fatherName: fatherNameVal,
                fathersName: fatherNameVal,
                fatherNumber: fatherPhoneVal,
                fatherPhone: fatherPhoneVal,
                fathersPhoneNo: fatherPhoneVal,
                motherName: motherNameVal,
                mothersName: motherNameVal,
                motherNumber: motherPhoneVal,
                motherPhone: motherPhoneVal,
                mothersPhoneNo: motherPhoneVal,
                localGuardianAddress: guardianAddressVal,
                guardianAddress: guardianAddressVal,
                localGuardianPhoneNumber: guardianPhoneVal,
                guardianPhone: guardianPhoneVal,
                localGuardianPhone: guardianPhoneVal,
                homeState: homeStateVal,
                permanentAddress: permanentAddressVal,
                address: permanentAddressVal,
                hostelName: hostelVal,
                hostel: hostelVal,
                floorNumber: floorVal,
                roomNumber: roomVal,
                joiningDate: joiningDateVal,
              };

              setFormData(initialForm);
              if (s.isProfileLocked !== undefined) setIsProfileLocked(s.isProfileLocked === true);
              if (s.profilePicture) setCapturedImage(s.profilePicture);
              if (dyn?.aadhaarVerified === true) {
                setAadhaarVerifiedStudent({
                  name: nameVal,
                  dob: dobVal,
                  dobRaw: dobVal,
                  gender: genderVal,
                  fatherName: fatherNameVal,
                  careOf: dyn.aadhaarCareOf || fatherNameVal,
                  permanentAddress: permanentAddressVal,
                  homeState: homeStateVal,
                  pincode: dyn.aadhaarPincode || "",
                  district: dyn.aadhaarDistrict || "",
                  aadhaarLast4: dyn.aadhaarLast4 || "",
                  mobileLast4: dyn.aadhaarMobileLast4 || "",
                  qrVersion: dyn.aadhaarQrVersion || "",
                  aadhaarPhotoUrl: dyn.aadhaarPhotoUrl || "",
                });
              } else if (dyn?.aadhaarManualReviewRequested === true) {
                setAadhaarManualReviewRequested(true);
                setAadhaarManualReviewReason(String(dyn.aadhaarManualReviewReason || ""));
              }
            }
          } catch (error) {
            console.error("Error fetching Firebase student data:", error);
          }
        }
      });

      return () => {
        unsubscribe();
      };
    };

    initAuth();
  }, [router]);

  const validateForm = () => {
    const newErrors: Record<string, string> = {};

    formBuilderConfig.forEach(field => {
      // ⚡ PIN CODE: Made optional globally as per user request
      if (field.visible && field.required && field.id !== 'homePinCode') {
        if (field.type === 'image') {
          if (!capturedImage) {
            newErrors[field.id] = `${field.label} is required`;
          } else if (isFaceProcessing) {
            newErrors[field.id] = "Scanning face quality & biometrics... Please wait.";
          } else if (faceError) {
            newErrors[field.id] = faceError;
          } else if (!faceDescriptor || faceDescriptor.length === 0) {
            newErrors[field.id] = "Biometric face scan is incomplete. Please capture a clear selfie.";
          }
        } else {
          const value = (formData as any)[field.id];

          // Basic Empty Check
          if (!value || (typeof value === "string" && value.trim() === "")) {
            newErrors[field.id] = `${field.label} is required`;
          }

          // Address fields check: Address must contain a 6-digit PIN code
          const lowerId = String(field.id || "").toLowerCase();
          const isAddressField = (field.type === "textarea" || lowerId.includes("address")) && (field.label.toLowerCase().includes("address") || lowerId.includes("address"));
          if (isAddressField && value) {
            const pinMatch = String(value).match(/\b\d{6}\b/);
            if (!pinMatch) {
              newErrors[field.id] = "Please insert 6-digit PIN code in address then click next steps (e.g. 485001)";
            }
          }

          // Dedicated PIN Code fields check
          const isPinField = lowerId.includes("pincode") || lowerId.includes("pin_code") || lowerId === "pin";
          if (isPinField && value) {
            const pinVal = String(value).replace(/\D/g, "");
            if (pinVal.length !== 6) {
              newErrors[field.id] = "Please insert a valid 6-digit PIN code (e.g. 485001)";
            }
          }

          // STRICT: Validate Select Options (Force user to pick valid option if current data is invalid/legacy)
          if (field.type === 'select') {
            if (field.id === 'hostelName') {
              const fallbackOptions = field.options && field.options.length > 0 ? field.options : ["BOYS HOSTEL", "GIRLS HOSTEL"];
              const isValidHostel = hostels.length > 0
                ? hostels.some(h => h.name.toUpperCase() === value.toUpperCase())
                : fallbackOptions.some((opt: string) => opt.toUpperCase() === value.toUpperCase());
              if (!isValidHostel) {
                newErrors[field.id] = `Please select a valid ${field.label}`;
              }
            } else if (field.options && field.options.length > 0) {
              const isValidOption = field.options.some((opt: string) => opt.toUpperCase() === value.toUpperCase());
              if (!isValidOption) {
                newErrors[field.id] = `Please select a valid ${field.label}`;
              }
            }
          }
        }
      }
    });

    if (formConfig.requireUndertaking && !agreeUndertaking) {
      newErrors["undertaking"] = "You must accept the undertaking to proceed";
    }

    if (aadhaarMode === "required" && !aadhaarVerifiedStudent && !aadhaarManualReviewRequested) {
      newErrors["aadhaar"] = "Please verify your Aadhaar Secure QR code (or request warden manual check) before submitting";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleBack = async () => {
    stopCamera();
    const activeSlug = tenantSlug || resolveClientTenantSlug();
    const loginPath = activeSlug ? `/login?tenant=${encodeURIComponent(activeSlug)}` : "/login";

    if (isExistingStudent) {
      router.push(activeSlug ? `/?tenant=${encodeURIComponent(activeSlug)}` : "/");
      return;
    }

    try {
      try {
        await supabase.auth.signOut();
      } catch (e) {
        console.warn("Supabase sign out error:", e);
      }
      try {
        await firebaseSignOut(firebaseAuth);
      } catch (e) {
        console.warn("Firebase sign out error:", e);
      }
      localStorage.clear();
      if (activeSlug) localStorage.setItem("lastTenantSlug", activeSlug);
      router.push(loginPath);
    } catch (error) {
      console.error("Error signing out:", error);
      router.push(loginPath);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // Fallback user if auth state resolution is delayed
    const activeUser = user || {
      uid: `uid-${Date.now()}`,
      email: formData.email || formData.emailAddress || formData.studentEmail || formData.email_address || ""
    };

    if (isProfileLocked || isFaceProcessing || faceError || !validateForm()) {
      if (isFaceProcessing) {
        alert("Please wait for biometric face scan & quality checks to complete.");
        return;
      }
      if (faceError) {
        alert("Please recapture your photo: " + faceError);
        return;
      }
      return;
    }

    const resolvedPhoneNumber =
      formData.phoneNumber ||
      formData.phone ||
      formData.mobile ||
      formData.contact ||
      formData.fatherNumber ||
      formData.motherNumber ||
      "";

    try {
      setLoading(true);
      setErrors({});

      // 1. Send OTP
      const response = await fetch("/api/auth/send-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ 
          phoneNumber: resolvedPhoneNumber,
          firebaseUID: user?.uid,
          email: user?.email
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        setErrors({ submit: data.error || "Failed to send OTP. Please check your number." });
        setLoading(false);
        return;
      }

      // Reset & Show OTP Modal
      setOtp("");
      setOtpError("");
      setOtpLoading(false);
      setShowOtpModal(true);
      setLoading(false);
    } catch (error: any) {
      console.error("Error sending OTP:", error);
      setErrors({ submit: "Failed to connect to server. Please try again." });
      setLoading(false);
    }
  };

  const closeOtpModal = () => {
    setShowOtpModal(false);
    setOtpLoading(false);
    setOtp("");
    setOtpError("");
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!otp) {
      setOtpError("Please enter the OTP");
      return;
    }

    try {
      setOtpLoading(true);
      setOtpError("");

      const resolvedPhoneNumber =
        formData.phoneNumber ||
        formData.phone ||
        formData.mobile ||
        formData.contact ||
        formData.fatherNumber ||
        formData.motherNumber ||
        "";

      const verifyRes = await fetch("/api/auth/verify-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phoneNumber: resolvedPhoneNumber, otp }),
      });

      const verifyData = await verifyRes.json();

      if (!verifyRes.ok) {
        setOtpError(verifyData.error || "Invalid OTP");
        setOtpLoading(false);
        return;
      }

      // OTP Verified! Close modal and reset state, then save to DB.
      closeOtpModal();
      await saveToDatabase();

    } catch (error: any) {
      console.error("Error verifying OTP:", error);
      setOtpError("Failed to verify OTP. Please try again.");
      setOtpLoading(false);
    }
  };

  const saveToDatabase = async () => {
    try {
      setIsSavingDB(true);
      const currentDeviceId = "no-binding";

      // 🛡️ Strict Biometric Gatekeeper: Face Descriptor must be present
      const hasValidDescriptor = faceDescriptor && (
        (faceDescriptor as any).length > 0 || 
        (Array.isArray(faceDescriptor) && (faceDescriptor as any).length > 0)
      );
      if (!hasValidDescriptor) {
        throw new Error("Biometric face scan is required. Please capture a clear selfie photo.");
      }

      let resolvedEmail = formData.email || formData.emailAddress || formData.studentEmail || formData.email_address || user?.email || "";
      if (!resolvedEmail && formData && typeof formData === 'object') {
        for (const [k, v] of Object.entries(formData)) {
          if (typeof v === 'string' && v.includes('@') && v.includes('.')) {
            resolvedEmail = v;
            break;
          }
        }
      }
      const resolvedName = formData.name || formData.fullName || formData.studentName || "";
      const resolvedPhoneNumber =
        formData.phoneNumber ||
        formData.phone ||
        formData.mobile ||
        formData.contact ||
        formData.fatherNumber ||
        formData.motherNumber ||
        "";
      const resolvedFirebaseUID = user?.uid || (typeof window !== 'undefined' ? localStorage.getItem("firebaseUID") : null) || `uid_${Date.now()}`;
      const activeSlug = tenantSlug || resolveClientTenantSlug();
      const studentsEndpoint = activeSlug ? `/api/students?tenant=${encodeURIComponent(activeSlug)}` : "/api/students";

      const response = await fetch(studentsEndpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          isOnboarding: true,
          firebaseUID: resolvedFirebaseUID,
          supabase_id: user?.source === 'supabase' ? user.uid : undefined,
          name: resolvedName,
          email: resolvedEmail,
          phoneNumber: resolvedPhoneNumber,
          erpInformation: formData.erpInformation,
          hostelName: formData.hostelName,
          joiningDate: formData.joiningDate,
          roomNumber: formData.roomNumber,
          profilePicture: capturedImage || user?.photoURL || "",
          fatherName: formData.fatherName || (formData as any).fathersName || (formData as any).father_name || "",
          fatherNumber: formData.fatherNumber || (formData as any).fatherPhone || (formData as any).fathersPhoneNo || (formData as any).father_number || "",
          motherName: formData.motherName || (formData as any).mothersName || (formData as any).mother_name || "",
          motherNumber: formData.motherNumber || (formData as any).motherPhone || (formData as any).mothersPhoneNo || (formData as any).mother_number || "",
          permanentAddress: formData.permanentAddress || formData.address || formData.homePinCode || "",
          homePinCode: formData.permanentAddress || formData.address || formData.homePinCode || "",
          homeState: formData.homeState,
          branch: formData.branch,
          collegeName: formData.collegeName,
          year: formData.year,
          semester: formData.semester,
          section: formData.section,
          floorNumber: formData.floorNumber,
          localGuardianAddress: formData.localGuardianAddress,
          localGuardianPhoneNumber: formData.localGuardianPhoneNumber,
          dob: formData.dob,
          category: formData.category,
          deviceId: currentDeviceId,
          faceDescriptor: faceDescriptor ? Array.from(faceDescriptor) : undefined,
          ...(faceFivePoints ? { faceFivePoints, faceFivePointsDims } : {}),
          ...(aadhaarToken ? { aadhaarToken } : {}),
          ...(aadhaarManualReviewRequested
            ? {
                aadhaarManualReviewRequested: true,
                aadhaarManualReviewReason: aadhaarManualReviewReason || "Old Aadhaar card or unreadable QR",
              }
            : {}),
          dynamicFields: Object.keys(formData).reduce((acc: any, key) => {
            const coreKeys = [
              'firebaseUID', 'supabase_id', 'name', 'email', 'phoneNumber',
              'erpInformation', 'hostelName', 'joiningDate', 'roomNumber',
              'profilePicture', 'fatherName', 'fatherNumber', 'motherName',
              'motherNumber', 'homePinCode', 'homeState', 'branch',
              'collegeName', 'year', 'semester', 'section', 'floorNumber',
              'localGuardianAddress', 'localGuardianPhoneNumber', 'dob',
              'category', 'deviceId', 'faceDescriptor', 'faceDescriptor512',
              'faceFivePoints', 'faceFivePointsDims', 'id', '_id',
              'createdAt', 'updatedAt', 'studentStatus', 'registrationId',
              'tenantId', 'supabaseId', 'authProvider', 'isProfileLocked',
              'deviceHistory', 'deviceResetCount', 'permissions', 'webAuthnCredentials',
              'thumbImpressionId', 'attendanceMode', 'createdByErpId',
              'fullName', 'studentName', 'phone', 'mobile', 'contact', 'dateOfBirth',
              'socialCategory', 'erpId', 'erp_id', 'college', 'currentYear', 'sem',
              'sec', 'fathersName', 'fatherPhone', 'fathersPhoneNo', 'mothersName',
              'motherPhone', 'mothersPhoneNo', 'guardianAddress', 'guardianPhone',
              'localGuardianPhone', 'address', 'permanentAddress', 'hostel'
            ];
            if (!coreKeys.includes(key)) {
              acc[key] = (formData as any)[key];
            }
            return acc;
          }, {}),
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        const errorDetails = Array.isArray(data.details) ? data.details.join(" | ") : (data.error || "Failed to save data");
        const error: any = new Error(errorDetails);
        error.details = data.details;
        throw error;
      }

      // Premium Success Transition
      setIsSuccess(true);
      if (data.student) {
        localStorage.setItem("cachedStudentData", JSON.stringify(data.student));
        if (data.student.registrationId && faceDescriptor) {
          saveBiometricDescriptor({
            registrationId: data.student.registrationId,
            studentId: data.student._id || data.student.id,
            email: data.student.email,
            descriptor: faceDescriptor
          }).catch(console.warn);
        }
      }
      setTimeout(() => {
        localStorage.setItem("userType", "student");
        const activeSlug = tenantSlug || resolveClientTenantSlug();
        window.location.href = activeSlug ? `/?tenant=${encodeURIComponent(activeSlug)}` : "/"; // Force hard redirect
      }, 1500);

    } catch (error: any) {
      console.error("Error saving student data:", error);

      const errorMessage = error.details && Array.isArray(error.details)
        ? error.details.join(" | ")
        : (error.message || "Failed to save data. Please try again.");

      setErrors({ submit: errorMessage });
      setIsSavingDB(false);
    }
  };



  const startCamera = async () => {
    try {
      setFaceError(null);
      if (!window.isSecureContext && window.location.hostname !== 'localhost' && window.location.hostname !== '127.0.0.1') {
        alert("Camera requires a secure HTTPS connection.\n\nPlease ensure you open https://hosteleaze.com in your mobile browser.");
        return;
      }

      if (!navigator?.mediaDevices?.getUserMedia) {
        alert("Camera access is not supported in this in-app browser.\n\nPlease open this page in Google Chrome or Safari.");
        return;
      }

      setIsCameraStarting(true);

      // Ensure any previous stream is closed before opening a new one
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => {
          try { track.stop(); } catch {}
        });
        streamRef.current = null;
      }

      // 1. Get camera permission and stream with adaptive hardware fallback
      let stream: MediaStream | null = null;
      try {
        stream = await navigator.mediaDevices.getUserMedia({ 
          video: { facingMode: "user", width: { ideal: 1280 }, height: { ideal: 720 } } 
        });
      } catch (e) {
        // Fallback for budget phones or older Android WebViews
        stream = await navigator.mediaDevices.getUserMedia({ 
          video: { facingMode: "user" } 
        });
      }

      streamRef.current = stream;

      // 2. Open camera UI instantly
      setIsCameraOpen(true);
      setIsCameraStarting(false);
      setIsFaceInFrame(true);
      
      // 3. Attach stream to the newly rendered video tag immediately
      requestAnimationFrame(() => {
        if (videoRef.current && streamRef.current) {
          videoRef.current.srcObject = streamRef.current;
        }
      });
      setTimeout(() => {
        if (videoRef.current && !videoRef.current.srcObject && streamRef.current) {
          videoRef.current.srcObject = streamRef.current;
        }
      }, 50);

      // ⚡ PRE-LOAD: Load AI models in the background without blocking the UI/camera stream
      loadAIModels().catch(console.error);
    } catch (err: any) {
      console.error("Error accessing camera:", err);
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => {
          try { track.stop(); } catch {}
        });
        streamRef.current = null;
      }
      setIsCameraOpen(false);
      setIsCameraStarting(false);
      if (err.name === "NotAllowedError" || err.name === "PermissionDeniedError") {
        alert("Camera permission is blocked.\n\nPlease tap the 🔒 lock icon (or Site Settings) in your browser address bar and set Camera to 'Allow', then tap Capture again.");
      } else {
        alert("Could not access camera. Please ensure no other app is currently using your camera and try again.");
      }
    }
  };

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => {
        try { track.stop(); } catch {}
      });
      streamRef.current = null;
    }
    if (videoRef.current) {
      const videoStream = videoRef.current.srcObject as MediaStream | null;
      if (videoStream) {
        videoStream.getTracks().forEach((track) => {
          try { track.stop(); } catch {}
        });
      }
      videoRef.current.srcObject = null;
    }
    setProcessingImage(null);
    setIsCameraOpen(false);
    setIsFaceInFrame(false);
  };

  // Ensure camera hardware tracks are always released if user leaves the page
  useEffect(() => {
    return () => {
      stopCamera();
    };
  }, []);

  // ⚡ LIVE FACE GUARD: Check for face continuously when camera is open
  useEffect(() => {
    let interval: NodeJS.Timeout;

    if (isCameraOpen && videoRef.current && !processingImage) {
      let isDetecting = false; // Prevent overlapping heavy AI inferences

      interval = setInterval(async () => {
        if (isDetecting) return; // Wait for current AI detection to finish before starting a new one
        if (videoRef.current && videoRef.current.readyState === 4) {
          isDetecting = true;
          try {
            const res = await faceMatching.detectFace(videoRef.current, false, false);

            if (!res) {
              setIsFaceInFrame(false);
              // Clear canvas
              if (overlayCanvasRef.current) {
                  const ctx = overlayCanvasRef.current.getContext('2d');
                  if (ctx) ctx.clearRect(0, 0, overlayCanvasRef.current.width, overlayCanvasRef.current.height);
              }
              return;
            }

            // ⚡ DRAW DYNAMIC GREEN FACE FRAME
            if (overlayCanvasRef.current && videoRef.current) {
                const video = videoRef.current;
                const canvas = overlayCanvasRef.current;
                if (video.videoWidth > 0) {
                    const displaySize = { width: video.videoWidth, height: video.videoHeight };
                    const fa = await faceMatching.getFaceApi();
                    fa.matchDimensions(canvas, displaySize);
                    const resizedDetection = fa.resizeResults(res.detection, displaySize);
                    const ctx = canvas.getContext('2d');
                    if (ctx) {
                        ctx.clearRect(0, 0, canvas.width, canvas.height);
                        const drawBox = new fa.draw.DrawBox(resizedDetection.box, { 
                            lineWidth: 1, 
                            boxColor: '#00FF00' 
                        });
                        drawBox.draw(canvas);
                    }
                }
            }

            setIsFaceInFrame(true);

          } finally {
            isDetecting = false; // Release lock
          }
        }
      }, 150); 
    }

    return () => clearInterval(interval);
  }, [isCameraOpen, processingImage]);

  const validateAndProcessBiometricPhoto = async (
    canvasOrImg: HTMLCanvasElement | HTMLImageElement
  ): Promise<{ valid: boolean; descriptor?: number[]; error?: string; score?: number; dataUrl?: string }> => {
    try {
      setProcessingStep("📸 Photo captured! Analyzing face & sharpness...");
      await new Promise(resolve => setTimeout(resolve, 60));

      // 🛡️ 1. Photo Quality & Re-Capture Check
      const quality = faceMatching.assessPhotoQuality(canvasOrImg);
      if (quality.isPhotoOfPhoto) {
        return {
          valid: false,
          error: quality.reason || "Device bezel / Screen photo detected. Please take a direct live photo.",
          score: quality.sharpnessScore
        };
      }

      // 🛡️ 2. Load SSD Models and Run Detection with 520px optimized neural resolution (matching LiveFaceCaptureModal)
      setProcessingStep("Step 1/3: Extracting 128-D biometric vector...");
      await loadAIModels();
      await new Promise(resolve => setTimeout(resolve, 40));

      const maxDim = 520;
      let imgW = (canvasOrImg as any).videoWidth || (canvasOrImg as any).naturalWidth || canvasOrImg.width || 640;
      let imgH = (canvasOrImg as any).videoHeight || (canvasOrImg as any).naturalHeight || canvasOrImg.height || 480;
      let aiWidth = imgW;
      let aiHeight = imgH;
      if (aiWidth > maxDim || aiHeight > maxDim) {
        if (aiWidth > aiHeight) {
          aiHeight = Math.round((aiHeight / aiWidth) * maxDim);
          aiWidth = maxDim;
        } else {
          aiWidth = Math.round((aiWidth / aiHeight) * maxDim);
          aiHeight = maxDim;
        }
      }

      const aiCanvas = document.createElement("canvas");
      aiCanvas.width = aiWidth;
      aiCanvas.height = aiHeight;
      const aiCtx = aiCanvas.getContext("2d");
      aiCtx?.drawImage(canvasOrImg, 0, 0, aiWidth, aiHeight);

      const res = await faceMatching.detectFace(aiCanvas, true, true);
      if (!res || !res.descriptor) {
        if (quality.isBlurry) {
          return {
            valid: false,
            error: quality.reason || `Photo too blurry (Sharpness: ${quality.sharpnessScore}%). Please ensure steady lighting and focus.`,
            score: quality.sharpnessScore
          };
        }
        return { valid: false, error: "No face detected in photo! Please ensure face is centered and clear." };
      }
      if (res.multipleFacesDetected) {
        return { valid: false, error: "Multiple faces detected! Please ensure ONLY the student is in frame." };
      }

      // 🛡️ 3. Strict Facial Landmark Sharpness & Lens Fog / Smudge Gatekeeper
      setProcessingStep("Step 2/3: Checking camera lens clarity & lighting...");
      await new Promise(resolve => setTimeout(resolve, 40));

      const featureQuality = faceMatching.assessFacialLandmarkSharpness(aiCanvas, res.landmarks, res.detection?.box);
      if (featureQuality.isSideFace) {
        return {
          valid: false,
          error: featureQuality.reason || "Side face / turned head detected. Please face the camera directly so both sides of your face are fully visible.",
          score: featureQuality.sharpnessScore
        };
      }
      if (featureQuality.isFoggy) {
        return {
          valid: false,
          error: featureQuality.reason || "Camera lens appears smudged or foggy. Please wipe camera lens with a clean cloth.",
          score: featureQuality.sharpnessScore
        };
      }
      if (featureQuality.isBlurry) {
        return {
          valid: false,
          error: featureQuality.reason || `Photo is too blurry (Sharpness: ${featureQuality.sharpnessScore}%). Eyebrows, eyelids, and lips must be sharp.`,
          score: featureQuality.sharpnessScore
        };
      }

      // 🛡️ 3.1 Background & Ambient Lighting Gatekeeper (Rejects dark room / pitch-black background)
      if (res.detection?.box) {
        const bgQuality = faceMatching.assessBackgroundLighting(aiCanvas, res.detection.box);
        if (bgQuality.isDarkBackground) {
          return {
            valid: false,
            error: bgQuality.reason || "Dark or black background detected! Please turn on room lights and stand in front of a bright or well-lit wall to retake your photo."
          };
        }
      }

      if (res.detection?.box) {
        const spoof = faceMatching.detectMobileScreenDisplay(aiCanvas, res.detection.box);
        if (spoof.isSpoof) {
          return { valid: false, error: spoof.reason || "Digital display / screen spoof detected! Please take a real live photo." };
        }
      }
      if (!res.descriptor || res.descriptor.length !== 128) {
        return { valid: false, error: "Failed to extract complete 128-D face vector." };
      }

      // 🛡️ 4. Generate normalized dataUrl from original canvas (high quality for profile photo)
      const dataUrl = canvasOrImg instanceof HTMLCanvasElement
        ? canvasOrImg.toDataURL("image/jpeg", 0.90)
        : aiCanvas.toDataURL("image/jpeg", 0.90);

      // 🛡️ 5. BANK-GRADE LIVE SERVER NEURAL ANTI-SPOOFING (MiniFASNetV2 ONNX Runtime)
      setProcessingStep("Step 3/3: Verifying physical human liveness...");
      await new Promise(resolve => setTimeout(resolve, 40));

      try {
        if (dataUrl && dataUrl.startsWith("data:image/")) {
          const liveRes = await fetch("/api/biometrics/verify-live", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              image: dataUrl,
              box: res.detection?.box ? {
                x: res.detection.box.x,
                y: res.detection.box.y,
                width: res.detection.box.width,
                height: res.detection.box.height,
                canvasWidth: aiCanvas.width,
                canvasHeight: aiCanvas.height
              } : undefined,
              descriptor: Array.from(res.descriptor)
            })
          });

          if (liveRes.ok) {
            const liveData = await liveRes.json();
            if (liveData.isSpoof) {
              return {
                valid: false,
                error: liveData.message || liveData.reason || "Fraud Prevented: Mobile Phone Screen or Photo Spoof Detected! Real physical face required."
              };
            }
          }
        }
      } catch (liveErr) {
        console.warn("⚠️ Live server anti-spoof check warning:", liveErr);
      }

      return {
        valid: true,
        descriptor: Array.from(res.descriptor),
        score: quality.sharpnessScore,
        dataUrl
      };
    } catch (err: any) {
      console.error("Biometric photo verification failed:", err);
      return { valid: false, error: "Photo processing failed: " + (err.message || err) };
    }
  };

  const captureImage = async () => {
    if (videoRef.current) {
      const video = videoRef.current;
      if (video.readyState < 2 || !video.videoWidth) {
        await new Promise(resolve => setTimeout(resolve, 80));
      }
      const maxDim = 640;
      let targetW = video.videoWidth || 640;
      let targetH = video.videoHeight || 480;
      if (targetW > maxDim || targetH > maxDim) {
        if (targetW > targetH) {
          targetH = Math.round((targetH / targetW) * maxDim);
          targetW = maxDim;
        } else {
          targetW = Math.round((targetW / targetH) * maxDim);
          targetH = maxDim;
        }
      }

      const canvas = document.createElement("canvas");
      canvas.width = targetW;
      canvas.height = targetH;
      const ctx = canvas.getContext("2d");
      if (ctx) {
        ctx.drawImage(video, 0, 0, targetW, targetH);
        const processingDataUrl = canvas.toDataURL("image/jpeg", 0.90);
        setProcessingImage(processingDataUrl);
        setIsFaceProcessing(true);
        setFaceError(null);

        const res = await validateAndProcessBiometricPhoto(canvas);
        setIsFaceProcessing(false);
        setProcessingImage(null);

        if (!res.valid) {
          setFaceError(res.error || "Biometric validation failed. Please try again.");
          return;
        }

        const dataUrl = res.dataUrl || canvas.toDataURL("image/jpeg", 0.90);
        setCapturedImage(dataUrl);
        setFaceDescriptor(res.descriptor as any);
        setFaceFivePoints(res.fivePoints || null);
        setFaceFivePointsDims(res.fivePointsDims || null);
        handleChange("profilePicture", dataUrl);
        stopCamera();
        setFaceError(null);
      }
    }
  };

  const formatUndertakingText = (text: string) => {
    if (!text) return null;

    // Infer S/o or D/o relation
    let parentRelation = "S/o / D/o";
    
    // 1. Check by field label in formBuilderConfig
    const genderField = formBuilderConfig.find(f => {
      const label = String(f.label || "").toLowerCase().trim();
      return label === 'gender' || label === 'sex';
    });
    
    let genderValue = "";
    if (genderField) {
      genderValue = String(formData[genderField.id] || "").toLowerCase().trim();
    } else {
      // Fallback: Check if there's a literal key like "gender" or "sex" in formData
      const literalKey = Object.keys(formData).find(k => k.toLowerCase() === 'gender' || k.toLowerCase() === 'sex');
      if (literalKey) {
        genderValue = String(formData[literalKey] || "").toLowerCase().trim();
      }
    }
    
    if (genderValue) {
      if (genderValue.startsWith('f') || genderValue.includes('girl') || genderValue.includes('woman') || genderValue === 'female') {
        parentRelation = "D/o";
      } else if (genderValue.startsWith('m') || genderValue.includes('boy') || genderValue.includes('man') || genderValue === 'male') {
        parentRelation = "S/o";
      }
    } else {
      // 2. Check hostel name if gender field doesn't exist
      const hostel = String(formData.hostelName || "").toLowerCase();
      if (
        hostel.includes('girls') || 
        hostel.includes('girl') || 
        hostel.includes('female') || 
        hostel.includes('women') || 
        hostel.includes('ghb') ||
        hostel.startsWith('gh')
      ) {
        parentRelation = "D/o";
      } else if (
        hostel.includes('boys') || 
        hostel.includes('boy') || 
        hostel.includes('male') ||
        hostel.startsWith('bh')
      ) {
        parentRelation = "S/o";
      }
    }

    const placeholderRegex = /({name}|{parent}|{college}|{email}|{phone}|{date}|{place}|{address})/g;
    const parts = text.split(placeholderRegex);
    let resolvedEmail = formData.email || formData.emailAddress || formData.studentEmail || formData.email_address || user?.email || "";
    if (!resolvedEmail && formData && typeof formData === 'object') {
      for (const [k, v] of Object.entries(formData)) {
        if (typeof v === 'string' && v.includes('@') && v.includes('.')) {
          resolvedEmail = v;
          break;
        }
      }
    }
    const resolvedPhone = formData.phoneNumber || formData.phone || formData.mobile || formData.contact || "";
    const resolvedParent = formData.fatherName || formData.fathersName || formData.father_name || formData.motherName || formData.mothersName || "";
    const resolvedCollege = formData.collegeName || formData.college || formData.institute || "";
    const resolvedName = formData.name || formData.fullName || formData.studentName || "";
    const resolvedDate = formatDateDDMMYYYY(new Date());
    const resolvedPlace = formData.permanentAddress || formData.address || formData.permanent_address || formData.city || formData.state || formData.addressLine1 || "";

    return parts.map((part, index) => {
      if (part === "{name}") {
        return <span key={index} className="text-blue-700 font-extrabold underline decoration-blue-300 decoration-2 underline-offset-2">{resolvedName || "____________________"}</span>;
      }
      if (part === "{parent}") {
        return <span key={index} className="text-blue-700 font-extrabold underline decoration-blue-300 decoration-2 underline-offset-2">{resolvedParent || "____________________"}</span>;
      }
      if (part === "{college}") {
        return <span key={index} className="text-blue-700 font-extrabold underline decoration-blue-300 decoration-2 underline-offset-2">{resolvedCollege || "____________________"}</span>;
      }
      if (part === "{email}") {
        return <span key={index} className="text-blue-700 font-extrabold">{resolvedEmail || "____________________"}</span>;
      }
      if (part === "{phone}") {
        return <span key={index} className="text-blue-700 font-extrabold">{resolvedPhone || "____________________"}</span>;
      }
      if (part === "{date}") {
        return <span key={index} className="text-blue-700 font-extrabold underline decoration-blue-300 decoration-2 underline-offset-2">{resolvedDate}</span>;
      }
      if (part === "{place}" || part === "{address}") {
        return <span key={index} className="text-blue-700 font-extrabold underline decoration-blue-300 decoration-2 underline-offset-2">{resolvedPlace || "____________________"}</span>;
      }
      
      // For regular text parts, dynamically replace S/o / D/o based on gender inference
      let formattedPart = part;
      formattedPart = formattedPart.replace(/S\/o\s*\/\s*D\/o/gi, parentRelation);
      formattedPart = formattedPart.replace(/S\/O\s*or\s*D\/O/gi, parentRelation);
      formattedPart = formattedPart.replace(/S\/o\s*or\s*D\/o/gi, parentRelation);
      return formattedPart;
    });
  };

  const checkFieldUniqueness = async (fieldId: string, value: string) => {
    const val = value.trim();
    if (!val) {
      setDuplicateWarnings(prev => {
        const updated = { ...prev };
        delete updated[fieldId];
        return updated;
      });
      return;
    }

    let checkField = "";
    if (fieldId === "phoneNumber") checkField = "phoneNumber";
    if (fieldId === "email") checkField = "email";
    if (fieldId === "erpInformation") checkField = "erpInformation";

    if (!checkField) return;

    // Length pre-validations
    if (fieldId === "phoneNumber" && val.length < 10) return;
    if (fieldId === "email" && !val.includes("@")) return;
    if (fieldId === "erpInformation" && val.length < 3) return;

    try {
      const activeSlug = tenantSlug || resolveClientTenantSlug();
      const tenantParam = activeSlug ? `&tenant=${encodeURIComponent(activeSlug)}` : "";
      const res = await fetch(`/api/students?checkValue=${encodeURIComponent(val)}&checkField=${checkField}${tenantParam}`);
      const data = await res.json();
      if (res.ok && data.exists) {
        setDuplicateWarnings(prev => ({
          ...prev,
          [fieldId]: `⚠️ Already registered to student "${data.studentName || 'unnamed'}"`
        }));
      } else {
        setDuplicateWarnings(prev => {
          const updated = { ...prev };
          delete updated[fieldId];
          return updated;
        });
      }
    } catch (err) {
      console.warn("Failed to check duplicate:", err);
    }
  };

  const isFieldAadhaarLocked = (fieldId: string): boolean => {
    if (!aadhaarVerifiedStudent) return false;
    const lower = String(fieldId || "").toLowerCase();
    if (["name", "fullname", "studentname"].includes(lower) && aadhaarVerifiedStudent.name) return true;
    if (["fathername", "fathersname", "father_name"].includes(lower) && aadhaarVerifiedStudent.fatherName) return true;
    if (["dob", "dateofbirth", "birthdate"].includes(lower) && aadhaarVerifiedStudent.dob) return true;
    if (["gender", "sex"].includes(lower) && aadhaarVerifiedStudent.gender) return true;
    if (["permanentaddress", "address", "homepincode", "permanent_address"].includes(lower) && aadhaarVerifiedStudent.permanentAddress) return true;
    if (["homestate", "state", "home_state"].includes(lower) && aadhaarVerifiedStudent.homeState) return true;
    return false;
  };

  const handleAadhaarVerified = ({
    student,
    aadhaarToken: signedToken,
  }: {
    student: VerifiedAadhaarStudentData;
    aadhaarToken: string;
    verifiedAt: string;
  }) => {
    setAadhaarVerifiedStudent(student);
    setAadhaarToken(signedToken);
    setAadhaarManualReviewRequested(false);
    setAadhaarManualReviewReason("");

    setFormData((prev) => {
      const next: Record<string, string> = { ...prev };
      if (student.name) {
        next.name = student.name;
        next.fullName = student.name;
        next.studentName = student.name;
      }
      if (student.fatherName) {
        next.fatherName = student.fatherName;
        next.fathersName = student.fatherName;
        next.father_name = student.fatherName;
      }
      if (student.dob) {
        next.dob = student.dob;
        next.dateOfBirth = student.dob;
      }
      if (student.gender) {
        next.gender = student.gender;
      }
      if (student.permanentAddress) {
        next.permanentAddress = student.permanentAddress;
        next.address = student.permanentAddress;
        next.homePinCode = student.permanentAddress;
      }
      if (student.homeState) {
        next.homeState = student.homeState;
        next.state = student.homeState;
      }
      return next;
    });

    setErrors((prev) => {
      const copy = { ...prev };
      delete copy.aadhaar;
      delete copy.name;
      delete copy.fatherName;
      delete copy.dob;
      delete copy.gender;
      delete copy.permanentAddress;
      delete copy.address;
      delete copy.homeState;
      return copy;
    });
    setStepErrors((prev) => {
      const copy = { ...prev };
      delete copy.aadhaar;
      delete copy.name;
      delete copy.fatherName;
      delete copy.dob;
      delete copy.gender;
      delete copy.permanentAddress;
      delete copy.address;
      delete copy.homeState;
      return copy;
    });
  };

  const handleChange = (field: string, value: string) => {
    if (isFieldAadhaarLocked(field)) return;
    let formattedValue = value;
    const lowerId = String(field || "").toLowerCase();
    
    // ⚡ REAL-TIME TYPING RESTRICTIONS
    const fieldConfig = formBuilderConfig.find(f => f.id === field);
    if (fieldConfig) {
      const isPhone = 
        fieldConfig.type === "tel" || 
        lowerId.includes("phone") || 
        lowerId.includes("mobile") ||
        ["phonenumber", "fathernumber", "mothernumber", "localguardianphonenumber"].includes(lowerId);

      if (isPhone) {
        // Allow only digits in phone number fields
        formattedValue = value.replace(/\D/g, "");
      } else if (fieldConfig.type === "text" && lowerId.includes("name")) {
        // Prevent numbers inside name fields
        formattedValue = value.replace(/[0-9]/g, "");
      }
    }

    // Automatically convert to uppercase except for email fields and joiningDate
    if (field !== "email" && field !== "joiningDate" && !lowerId.includes("email")) {
      formattedValue = formattedValue.toUpperCase();
    }

    setFormData((prev) => ({ ...prev, [field]: formattedValue }));
    if (field === "phoneNumber" || field === "email" || field === "erpInformation") {
      checkFieldUniqueness(field, formattedValue);
    }
    
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: "" }));
    }
    if (stepErrors[field]) {
      setStepErrors((prev) => ({ ...prev, [field]: "" }));
    }
  };

  return (
    <div className={isCameraOpen
      ? "fixed inset-0 z-[100] flex h-[100dvh] items-stretch justify-center overflow-hidden bg-black p-0 md:relative md:min-h-screen md:h-auto md:items-center md:overflow-visible md:bg-white md:p-4"
      : "min-h-screen bg-white flex items-center justify-center p-4"}>
      <main className={`w-full ${isCameraOpen ? "h-full max-w-none md:h-auto md:max-w-md" : "max-w-md"}`}>
        <div className={isCameraOpen ? "flex h-full flex-col gap-0 md:block md:space-y-6" : "space-y-6"}>
          <div className={`relative flex flex-col items-center ${isCameraOpen ? "h-[calc(3.5rem+env(safe-area-inset-top))] shrink-0 justify-center bg-black px-4 pt-[env(safe-area-inset-top)] md:h-auto md:bg-transparent md:px-0 md:pt-0" : ""}`}>
            <button
              onClick={isCameraOpen ? stopCamera : handleBack}
              className={`${isCameraOpen ? "absolute left-4 top-[calc(0.75rem+env(safe-area-inset-top))] text-white hover:text-white md:left-0 md:top-0 md:text-secondary md:hover:text-foreground" : "absolute left-0 top-0 text-secondary hover:text-foreground"} transition-colors flex items-center gap-1 text-sm font-medium h-6`}
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
              </svg>
              <span>Back</span>
            </button>
            <div className={`text-center pt-8 sm:pt-0 ${isCameraOpen ? "hidden md:block" : ""}`}>
              <h1 className="text-base font-semibold text-foreground">Welcome to {tenantDisplayName || "Hosteleaze"}</h1>
              <p className="mt-2 text-sm text-secondary">Please fill in your details to get started</p>
              {isProfileLocked && (
                <div className="mt-4 p-4 bg-amber-50 border border-amber-200 rounded-xl flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-amber-100 flex items-center justify-center flex-shrink-0">
                    <svg className="w-5 h-5 text-amber-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                    </svg>
                  </div>
                  <div>
                    <p className="text-xs font-black text-amber-800 uppercase tracking-tight">Profile Locked</p>
                    <p className="text-[10px] text-amber-600 font-medium">Your profile has been locked by administration. You can no longer edit your information.</p>
                  </div>
                </div>
              )}
            </div>
          </div>

          <form onSubmit={handleSubmit} className={isCameraOpen ? "min-h-0 flex-1 space-y-0 md:block md:space-y-4" : "space-y-4"}>

            {/* ===== MULTI-STEP WIZARD ===== */}
            {formBuilderConfig.length > 0 && (() => {
              // Group visible fields by section
              const visibleFields = formBuilderConfig.filter((f: any) => f.visible);
              const sectionNames = Array.from(new Set(visibleFields.map((f: any) => f.section || 'General'))) as string[];
              // Add final "Review & Submit" step
              const allSteps = [...sectionNames, '__submit__'];
              const totalSteps = allSteps.length;
              const currentSection = allSteps[currentStep];
              const isLastStep = currentStep === totalSteps - 1;
              const progressPercent = Math.round((currentStep / (totalSteps - 1)) * 100);

              const validateStep = () => {
                const stepFields = visibleFields.filter((f: any) => (f.section || 'General') === currentSection);
                const newErrors: Record<string, string> = {};
                stepFields.forEach((field: any) => {
                  const val = field.type === 'image' ? (capturedImage || '') : (formData[field.id] || '');
                  // 1. Required check
                  if (field.required && !val) {
                    newErrors[field.id] = `${field.label} is required`;
                    return;
                  }
                  // 2. Validation rules (only if there's a value)
                  if (val) {
                    if (duplicateWarnings[field.id]) {
                      newErrors[field.id] = duplicateWarnings[field.id];
                      return;
                    }

                    const lowerId = String(field.id || "").toLowerCase();
                    
                    // Name fields check: Names should not contain numbers
                    if (field.type === "text" && lowerId.includes("name") && /[0-9]/.test(val)) {
                      newErrors[field.id] = "Name should not contain numbers";
                      return;
                    }

                    // Address fields check: Address must contain a 6-digit PIN code
                    const isAddressField = (field.type === "textarea" || lowerId.includes("address")) && (field.label.toLowerCase().includes("address") || lowerId.includes("address"));
                    if (isAddressField) {
                      const pinMatch = String(val || "").match(/\b\d{6}\b/);
                      if (!pinMatch) {
                        newErrors[field.id] = "Please insert 6-digit PIN code in address then click next steps (e.g. 485001)";
                        return;
                      }
                    }

                    // Dedicated PIN Code fields check
                    const isPinField = lowerId.includes("pincode") || lowerId.includes("pin_code") || lowerId === "pin";
                    if (isPinField) {
                      const pinVal = String(val || "").replace(/\D/g, "");
                      if (pinVal.length !== 6) {
                        newErrors[field.id] = "Please insert a valid 6-digit PIN code (e.g. 485001)";
                        return;
                      }
                    }

                    const v = { ...field.validation };
                    // Auto fallbacks for older configurations without validation settings
                    if (!field.validation) {
                      const lowerId = String(field.id || "").toLowerCase();
                      const isPhoneField = 
                        field.type === "tel" || 
                        lowerId.includes("phone") || 
                        lowerId.includes("mobile") ||
                        lowerId.includes("contact") ||
                        ["phonenumber", "fathernumber", "mothernumber", "localguardianphonenumber"].includes(lowerId);

                      if (isPhoneField) {
                        v.pattern = "^[6-9][0-9]{9}$";
                        v.patternMessage = "Please enter a valid 10-digit mobile number";
                      } else if (field.type === "email" || lowerId === "email") {
                        v.pattern = "^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$";
                        v.patternMessage = "Please enter a valid email address";
                      } else if (field.type === "text" && lowerId.includes("name")) {
                        v.minLength = 3;
                        v.patternMessage = "Minimum 3 characters required";
                      }
                    }

                    if (v.minLength && val.length < v.minLength) {
                      newErrors[field.id] = v.patternMessage || `Minimum ${v.minLength} characters required`;
                      return;
                    }
                    if (v.maxLength && val.length > v.maxLength) {
                      newErrors[field.id] = `Maximum ${v.maxLength} characters allowed`;
                      return;
                    }
                    if (v.pattern) {
                      try {
                        const re = new RegExp(v.pattern);
                        // For phone/tel fields, strip spaces before testing
                        const testVal = (field.type === "tel" || (v.patternMessage && v.patternMessage.includes("10-digit")))
                          ? val.replace(/\s/g, "")
                          : val;
                        console.log("VALIDATION DEBUG:", { id: field.id, label: field.label, type: field.type, val, testVal, pattern: v.pattern, regex: re.toString(), matches: re.test(testVal) });
                        if (!re.test(testVal)) {
                          newErrors[field.id] = v.patternMessage || `Invalid format`;
                          return;
                        }
                      } catch (err) { console.error("Regex build error:", err); }
                    }
                  }
                });
                // Special: photo step
                const imgField = stepFields.find((f: any) => f.type === 'image');
                if (imgField) {
                  if (!capturedImage) {
                    if (imgField.required) newErrors[imgField.id] = `${imgField.label || 'Profile photo'} is required`;
                  } else if (isFaceProcessing) {
                    newErrors[imgField.id] = "Scanning face quality & biometrics... Please wait.";
                  } else if (faceError) {
                    newErrors[imgField.id] = faceError;
                  } else if (!faceDescriptor || (faceDescriptor as any).length === 0) {
                    newErrors[imgField.id] = "Biometric face scan is incomplete. Please retake a clear selfie.";
                  }
                }
                setStepErrors(newErrors);
                return Object.keys(newErrors).length === 0;
              };

              const goNext = () => {
                if (isFaceProcessing) {
                  alert("Please wait while AI verifies face quality & biometrics...");
                  return;
                }
                if (validateStep()) {
                  setCurrentStep(s => Math.min(s + 1, totalSteps - 1));
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }
              };
              const goBack = () => {
                closeOtpModal();
                setCurrentStep(s => Math.max(s - 1, 0));
                setStepErrors({});
                window.scrollTo({ top: 0, behavior: 'smooth' });
              };

              const renderField = (field: any) => {
                const aadhaarLocked = isFieldAadhaarLocked(field.id);
                return (
                <div key={field.id} className={field.type === 'image' || field.type === 'textarea' ? 'col-span-2' : ''}>
                  <label htmlFor={field.id} className={`flex items-center justify-between gap-1 text-[10px] font-black text-gray-500 uppercase tracking-widest mb-1 px-1 ${isCameraOpen ? "hidden md:flex" : ""}`}>
                    <span>{field.label} {field.required && <span className="text-red-500">*</span>}</span>
                    {aadhaarLocked && (
                      <span className="text-[8px] font-black text-emerald-700 bg-emerald-50 border border-emerald-200 px-1.5 py-0.5 rounded-full tracking-wider shrink-0">
                        🔒 Aadhaar
                      </span>
                    )}
                  </label>

                  {field.type === "image" ? (
                    <div className="space-y-2">
                      {!isCameraOpen && !capturedImage && (
                        <div className="flex items-center justify-center w-full">
                          <button
                            type="button"
                            onClick={startCamera}
                            disabled={isProfileLocked || isCameraStarting}
                            className="px-6 py-2.5 bg-purple-50 text-purple-600 hover:bg-purple-100 text-[10px] font-black uppercase tracking-wider rounded-xl transition-all flex items-center gap-1.5 border border-purple-200 shadow-sm disabled:opacity-50 active:scale-95"
                          >
                            📷 Open Camera
                          </button>
                        </div>
                      )}

                      {isCameraOpen && (
                        <div className="fixed inset-x-0 top-[calc(3.5rem+env(safe-area-inset-top))] bottom-[calc(5rem+env(safe-area-inset-bottom))] z-40 flex items-center justify-center bg-black md:relative md:inset-auto md:z-auto md:block md:w-full md:max-w-sm md:aspect-[4/5] md:overflow-hidden md:rounded-[32px] md:border md:border-gray-200 md:shadow-2xl">
                          <div className="relative h-full w-[calc(100%-32px)] max-w-none aspect-auto rounded-[24px] overflow-hidden bg-black md:absolute md:inset-0 md:h-full md:w-full md:max-w-none md:aspect-auto md:rounded-[32px]">
                            <div className="absolute top-4 left-0 right-0 flex flex-col items-center gap-2 z-20">
                              <div className={`px-4 py-1.5 rounded-full text-[10px] md:text-xs font-black uppercase tracking-widest flex items-center gap-2 shadow-2xl transition-all border-2 ${isFaceInFrame ? 'bg-green-500 border-green-400 text-white' : 'bg-blue-600 border-blue-400 text-white'}`}>
                                <span className={`w-2 h-2 rounded-full ${isFaceInFrame ? 'bg-white' : 'bg-white/80 animate-ping'}`}></span>
                                {isFaceInFrame ? 'Face In Frame ✓' : 'Live Camera Ready'}
                              </div>
                            </div>

                            <video
                              ref={videoRef}
                              autoPlay
                              playsInline
                              muted
                              className={`w-full h-full object-cover ${processingImage ? 'hidden' : ''}`}
                            />
                            {processingImage && (
                              <img
                                src={processingImage}
                                alt="Captured photo being verified"
                                className="w-full h-full object-cover"
                              />
                            )}
                            <canvas
                              ref={overlayCanvasRef}
                              className={`absolute inset-0 w-full h-full object-cover pointer-events-none z-[15] ${processingImage ? 'hidden' : ''}`}
                            />

                            {isFaceProcessing && (
                              <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/80 backdrop-blur-md z-30 p-4 text-center">
                                <div className="w-10 h-10 border-3 border-blue-400 border-t-transparent rounded-full animate-spin mb-3 shadow-lg"></div>
                                <span className="text-[11px] md:text-xs text-white font-black tracking-wide px-4 py-2 bg-black/60 border border-white/10 rounded-2xl shadow-xl">
                                  {processingStep}
                                </span>
                              </div>
                            )}
                          </div>

                          <div className="fixed bottom-[calc(1rem+env(safe-area-inset-bottom))] left-0 right-0 flex flex-row items-center justify-center gap-3 px-4 z-50 md:absolute md:bottom-6">
                            <button
                              type="button"
                              onClick={stopCamera}
                              disabled={isFaceProcessing}
                              className="px-6 py-3 rounded-2xl bg-white/10 backdrop-blur-md text-white border border-white/20 text-[10px] font-black uppercase tracking-widest shadow-2xl transition-all hover:bg-white/20 active:scale-95 disabled:opacity-50"
                            >
                              Cancel
                            </button>
                            <button
                              type="button"
                              onClick={captureImage}
                              disabled={isFaceProcessing}
                              className="px-8 py-3 rounded-2xl text-[10px] font-black uppercase tracking-widest shadow-2xl transition-all bg-white text-blue-600 shadow-white/30 hover:scale-105 active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                              📸 Capture
                            </button>
                          </div>
                        </div>
                      )}

                      {capturedImage && (
                        <div className="flex flex-col items-center gap-2.5 my-2">
                          <div className="relative w-28 h-36 rounded-2xl overflow-hidden border-2 border-blue-500 shadow-md bg-slate-50">
                            <img
                              src={capturedImage}
                              alt="Captured profile"
                              className={`w-full h-full object-cover object-[center_30%] ${isFaceProcessing ? 'opacity-50 grayscale' : ''}`}
                            />
                            {isFaceProcessing && (
                              <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/40">
                                <div className="w-6 h-6 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                                <span className="text-[8px] text-white font-bold mt-1 uppercase tracking-tight">Verifying...</span>
                              </div>
                            )}
                          </div>
                          {!isFaceProcessing && faceDescriptor && (
                            <span className="text-[9px] font-black text-green-700 bg-green-50 border border-green-200 px-2.5 py-0.5 rounded-full uppercase tracking-wider flex items-center gap-1 shadow-sm">
                              <span className="w-1.5 h-1.5 rounded-full bg-green-500"></span>
                              ✓ 128-D Vector Active
                            </span>
                          )}
                          <button
                            type="button"
                            disabled={isProfileLocked || isFaceProcessing}
                            onClick={() => {
                              setCapturedImage(null);
                              setFaceDescriptor(null);
                              setFaceFivePoints(null);
                              setFaceFivePointsDims(null);
                              setFaceError(null);
                              handleChange("profilePicture", "");
                            }}
                            className="px-3 py-1 bg-red-50 text-red-600 hover:bg-red-100 text-[10px] font-black uppercase tracking-wider rounded-lg transition-all border border-red-100 disabled:opacity-50"
                          >
                            Remove Photo
                          </button>
                        </div>
                      )}

                      {faceError && (
                        <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-center mt-2 max-w-md mx-auto">
                          <p className="text-[11px] text-red-600 font-bold uppercase">⚠️ {faceError}</p>
                          <p className="text-[9px] text-red-500 font-medium mt-0.5">Please ensure good lighting, look straight at the camera, and try again.</p>
                        </div>
                      )}
                      <canvas ref={canvasRef} className="hidden" />
                    </div>
                  ) : field.type === "select" ? (
                    <select
                      id={field.id}
                      value={(formData as any)[field.id] || ""}
                      onChange={(e) => handleChange(field.id, e.target.value)}
                      disabled={isProfileLocked || aadhaarLocked || (field.id === "hostelName" && hostelsLoading)}
                      className={`w-full h-11 px-4 rounded-xl border-2 transition-all font-bold text-xs uppercase ${aadhaarLocked ? "border-emerald-200 bg-emerald-50/60 text-emerald-950 cursor-not-allowed" : errors[field.id] ? "border-red-500 bg-red-50" : "border-gray-100 bg-gray-50/50 focus:border-blue-500 focus:bg-white"} outline-none`}
                    >
                      <option value="">SELECT {field.label.toUpperCase()}</option>
                      {field.id === "hostelName" ? (
                        (hostels.length > 0
                          ? hostels.map((hostel: any) => hostel.name)
                          : (field.options && field.options.length > 0 ? field.options : ["BOYS HOSTEL", "GIRLS HOSTEL"])
                        ).map((hostelOption: string) => (
                          <option key={hostelOption} value={String(hostelOption).toUpperCase()}>
                            {String(hostelOption).toUpperCase()}
                          </option>
                        ))
                      ) : (
                        field.options?.map((opt: string) => (
                          <option key={opt} value={opt.toUpperCase()}>{opt.toUpperCase()}</option>
                        ))
                      )}
                    </select>
                  ) : field.type === "textarea" ? (
                    <div className="w-full space-y-1 text-left">
                      <textarea
                        id={field.id}
                        value={(formData as any)[field.id] || ""}
                        onChange={(e) => handleChange(field.id, e.target.value)}
                        placeholder={field.label.toLowerCase().includes("address") ? "🏡 VILLAGE FORMAT: Devendra Singh, Village Rampur, Post Office Kolar, Near Government Primary School, Tehsil Huzur, Bhopal, Madhya Pradesh, PIN: 462042\n\n🏙️ CITY FORMAT: Rahul Sharma, Flat 402, Alpine Apartments, 12th Main Road, Indiranagar, Bengaluru, Karnataka, PIN: 560038" : `Enter ${field.label.toLowerCase()}`}
                        disabled={isProfileLocked || aadhaarLocked}
                        className={`w-full p-3.5 rounded-xl border-2 transition-all font-medium text-[11px] placeholder:text-[9px] placeholder:font-bold placeholder:leading-normal min-h-[125px] ${aadhaarLocked ? "border-emerald-200 bg-emerald-50/60 text-emerald-950 cursor-not-allowed" : errors[field.id] ? "border-red-500 bg-red-50" : "border-gray-100 bg-gray-50/50 focus:border-blue-500 focus:bg-white"} outline-none`}
                      />
                      {field.label.toLowerCase().includes("address") && (() => {
                        const addressVal = (formData as any)[field.id] || "";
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
                    <input
                      type={field.type}
                      id={field.id}
                      value={(() => {
                        const cur = (formData as any)[field.id];
                        if (cur !== undefined && cur !== null && cur !== "") return cur;
                        const isEmailField = field.type === 'email' || field.id.toLowerCase().includes('email') || (field.label || '').toLowerCase().includes('email');
                        if (isEmailField) {
                          return user?.email || (typeof window !== 'undefined' ? (localStorage.getItem('userEmail') || localStorage.getItem('studentEmail') || '') : '');
                        }
                        return "";
                      })()}
                      onChange={(e) => handleChange(field.id, e.target.value)}
                      onBlur={(e) => {
                        if (field.id === "phoneNumber" || field.id === "email" || field.id === "erpInformation") {
                          checkFieldUniqueness(field.id, e.target.value);
                        }
                      }}
                      placeholder={`Enter ${field.label.toLowerCase()}`}
                      disabled={isProfileLocked || aadhaarLocked}
                      className={`w-full h-11 px-4 rounded-xl border-2 transition-all font-bold text-xs uppercase ${
                        aadhaarLocked
                          ? "border-emerald-200 bg-emerald-50/60 text-emerald-950 cursor-not-allowed"
                          : duplicateWarnings[field.id]
                            ? "border-red-500 bg-red-50 focus:border-red-600 focus:bg-red-50/10 text-red-900"
                            : errors[field.id]
                              ? "border-red-500 bg-red-50 font-medium"
                              : "border-gray-100 bg-gray-50/50 focus:border-blue-500 focus:bg-white"
                      } outline-none`}
                    />
                  )}
                  {(stepErrors[field.id] || errors[field.id] || duplicateWarnings[field.id]) && (
                    <p className="mt-1 text-[10px] text-red-600 font-black uppercase tracking-widest">
                      {duplicateWarnings[field.id] || stepErrors[field.id] || errors[field.id]}
                    </p>
                  )}
                </div>
                );
              };

              return (
                <div className={isCameraOpen ? "h-full space-y-5 md:block md:h-auto md:space-y-5" : "space-y-5"}>
                  {/* ── PROGRESS BAR ── */}
                  <div className={`${isCameraOpen ? "hidden md:block" : "block"} space-y-2`}>
                    <div className="flex justify-between items-center">
                      <span className="text-[9px] font-black text-gray-400 uppercase tracking-widest">Step {currentStep + 1} of {totalSteps}</span>
                      <span className="text-[9px] font-black text-blue-600 uppercase tracking-widest">{isLastStep ? '📋 Review & Submit' : currentSection}</span>
                    </div>
                    <div className="w-full h-2 bg-gray-100 rounded-full overflow-hidden border border-gray-200">
                      <div className="h-full bg-gradient-to-r from-blue-500 to-indigo-600 rounded-full transition-all duration-500 ease-out" style={{ width: `${progressPercent}%` }}></div>
                    </div>
                    <div className="flex items-center gap-1 justify-center flex-wrap">
                      {allSteps.map((_s: any, i: number) => (
                        <div key={i} className={`transition-all duration-300 rounded-full ${i === currentStep ? 'w-5 h-2 bg-blue-600' : i < currentStep ? 'w-2 h-2 bg-blue-300' : 'w-2 h-2 bg-gray-200'}`}></div>
                      ))}
                    </div>
                  </div>

                  {/* ── STEP HEADER ── */}
                  {!isLastStep && (
                    <div className={`flex items-center gap-2 pb-1 border-b border-gray-100 ${isCameraOpen ? "hidden md:flex" : ""}`}>
                      <div className="w-7 h-7 rounded-xl bg-blue-50 flex items-center justify-center shrink-0">
                        <span className="text-[11px] font-black text-blue-600">{currentStep + 1}</span>
                      </div>
                      <div>
                        <p className="text-sm font-black text-gray-900 uppercase tracking-tight">{currentSection}</p>
                        <p className="text-[9px] text-gray-400 font-medium">
                          {visibleFields.filter((f: any) => (f.section || 'General') === currentSection).length} fields
                        </p>
                      </div>
                    </div>
                  )}

                  {/* ── AADHAAR SECURE QR VERIFICATION (Shown when admin enables optional/required) ── */}
                  {aadhaarMode !== "off" && !isCameraOpen && (currentStep === 0 || (isLastStep && !aadhaarVerifiedStudent)) && (
                    <div className="space-y-1.5">
                      <AadhaarQrVerifyCard
                        mode={aadhaarMode}
                        tenantSlug={tenantSlug || resolveClientTenantSlug()}
                        email={formData.email || user?.email || ""}
                        disabled={isProfileLocked || loading || isSavingDB}
                        verifiedStudent={aadhaarVerifiedStudent}
                        manualReviewRequested={aadhaarManualReviewRequested}
                        manualReviewReason={aadhaarManualReviewReason}
                        onVerified={handleAadhaarVerified}
                        onRequestManualReview={(reason) => {
                          setAadhaarManualReviewRequested(true);
                          setAadhaarManualReviewReason(reason);
                          setErrors((prev) => {
                            const copy = { ...prev };
                            delete copy.aadhaar;
                            return copy;
                          });
                        }}
                        onCancelManualReview={() => {
                          setAadhaarManualReviewRequested(false);
                          setAadhaarManualReviewReason("");
                        }}
                      />
                      {errors.aadhaar && (
                        <p className="text-[10px] text-red-600 font-black uppercase tracking-widest px-1">
                          ⚠️ {errors.aadhaar}
                        </p>
                      )}
                    </div>
                  )}

                  {/* ── STEP FIELDS ── */}
                  {!isLastStep ? (
                    <div className={isCameraOpen ? "contents md:grid md:grid-cols-2 md:gap-x-4 md:gap-y-3" : "grid grid-cols-2 gap-x-4 gap-y-3"}>
                      {visibleFields.filter((f: any) => (f.section || 'General') === currentSection).map((field: any) => renderField(field))}
                    </div>
                  ) : (
                    <div className="space-y-4">
                      <div className="p-4 bg-green-50 rounded-2xl border border-green-100">
                        <p className="text-xs font-black text-green-800 uppercase tracking-widest mb-3">✅ Review Summary</p>
                        <div className="grid grid-cols-2 gap-2">
                          {visibleFields.filter((f: any) => f.type !== 'image').slice(0, 8).map((f: any) => (
                            <div key={f.id} className="min-w-0">
                              <p className="text-[8px] text-gray-400 uppercase tracking-widest truncate">{f.label}</p>
                              <p className="text-[10px] font-black text-gray-800 truncate">{formData[f.id] || '—'}</p>
                            </div>
                          ))}
                        </div>
                        {capturedImage && (
                          <div className="mt-3 flex items-center gap-2">
                            <img src={capturedImage} className="w-10 h-12 rounded-lg object-cover border-2 border-white shadow" alt="profile" />
                            <div>
                              <p className="text-[8px] text-gray-400 uppercase tracking-widest">Profile Photo</p>
                              <p className="text-[10px] font-black text-green-700">✅ Captured</p>
                            </div>
                          </div>
                        )}
                      </div>

                      {formConfig.requireUndertaking && (
                        <div className="p-4 sm:p-5 rounded-2xl bg-indigo-50/50 border-2 border-indigo-100/80 space-y-3.5">
                          <div className="flex items-center gap-2"><span className="text-lg">📜</span><h3 className="text-xs font-black text-indigo-900 uppercase tracking-widest">Undertaking by Student</h3></div>
                          <div className="text-[11px] text-indigo-950 font-bold leading-relaxed max-h-[220px] overflow-y-auto pr-1 select-none">
                            <p className="whitespace-pre-line text-left">{formatUndertakingText(formConfig.undertakingText || getDefaultUndertakingText())}</p>
                          </div>
                          <div className="pt-2.5 border-t border-indigo-100 flex items-start gap-2.5">
                            <input type="checkbox" id="undertaking-agreement" checked={agreeUndertaking}
                              onChange={(e) => { setAgreeUndertaking(e.target.checked); if (errors["undertaking"]) setErrors(prev => ({ ...prev, undertaking: "" })); }}
                              className="mt-0.5 h-4 w-4 rounded border-indigo-300 text-indigo-600 cursor-pointer" />
                            <label htmlFor="undertaking-agreement" className="text-[10px] font-black text-indigo-900 uppercase tracking-wide cursor-pointer select-none leading-tight">
                              I solemnly agree to all the undertaking points mentioned above <span className="text-red-500">*</span>
                            </label>
                          </div>
                          {errors["undertaking"] && (<p className="text-[9px] text-red-600 font-black uppercase tracking-widest animate-pulse">⚠️ {errors["undertaking"]}</p>)}
                        </div>
                      )}

                      {Object.keys(errors).length > 0 && (
                        <div className="p-3 rounded-lg bg-red-50 border border-red-200">
                          {errors.submit ? (<p className="text-sm text-red-800 font-bold text-center">⚠️ {errors.submit}</p>) : (<p className="text-sm text-red-800 font-bold text-center">⚠️ Please fill all required fields.</p>)}
                        </div>
                      )}

                      {isSuccess && (
                        <div className="p-4 rounded-xl bg-green-50 border border-green-200 flex items-center gap-3 animate-in fade-in duration-300">
                          <div className="w-8 h-8 rounded-full bg-green-100 flex items-center justify-center flex-shrink-0">
                            <svg className="w-5 h-5 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" /></svg>
                          </div>
                          <div>
                            <p className="text-xs font-black text-green-800 uppercase tracking-tight">Success</p>
                            <p className="text-[11px] text-green-600 font-medium">{isExistingStudent ? "Your profile updated successfully" : "Congratulations! Your profile has been generated successfully."}</p>
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {/* ── NAVIGATION ── */}
                  <div className="flex gap-3 mt-4">
                    {currentStep > 0 ? (
                      <button type="button" onClick={goBack}
                        className="flex-1 h-12 rounded-xl border-2 border-gray-200 text-gray-600 font-black text-xs uppercase tracking-widest hover:bg-gray-50 active:scale-95 transition-all">← Back</button>
                    ) : (
                      <button type="button" onClick={handleBack}
                        className="flex-1 h-12 rounded-xl border border-gray-200 text-gray-500 font-medium text-sm hover:bg-gray-50 transition-all">Cancel</button>
                    )}
                    {!isLastStep ? (
                      <button type="button" onClick={goNext}
                        className="flex-[2] h-12 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-black text-xs uppercase tracking-widest active:scale-95 transition-all shadow-lg shadow-blue-500/20">Next →</button>
                    ) : !isProfileLocked && (
                      <button type="submit" disabled={loading || isSavingDB || isFaceProcessing || isSuccess}
                        className={`flex-[2] h-12 rounded-xl font-black text-xs uppercase tracking-widest transition-all active:scale-95 ${isSuccess ? 'bg-green-600 text-white' : 'bg-blue-600 hover:bg-blue-700 text-white shadow-lg shadow-blue-500/20'} disabled:opacity-50 disabled:cursor-not-allowed`}>
                        {isSuccess ? (isExistingStudent ? '✅ Updated!' : '✅ Registered!') : isSavingDB ? 'Verifying...' : loading ? 'Sending OTP...' : isFaceProcessing ? 'Scanning Face...' : '🚀 Submit Registration'}
                      </button>
                    )}
                  </div>
                </div>
              );
            })()}

            {/* ── LOADING STATE ── */}
            {formBuilderConfig.length === 0 && (
              <div className="py-12 w-full max-w-md mx-auto px-4 flex flex-col items-center justify-center animate-in fade-in duration-500">
                <div className="w-full flex justify-between items-end mb-2">
                  <p className="text-xs font-black text-indigo-900 uppercase tracking-widest animate-pulse">Form configuration is loading...</p>
                  <span className="text-sm font-black text-blue-600 tabular-nums">{Math.min(100, loadingProgress)}%</span>
                </div>
                <div className="w-full h-3 bg-gray-100 rounded-full overflow-hidden shadow-inner border border-gray-200">
                  <div className="h-full bg-gradient-to-r from-blue-500 via-indigo-500 to-blue-600 rounded-full transition-all duration-300 ease-out" style={{ width: `${Math.min(100, loadingProgress)}%` }}></div>
                </div>
              </div>
            )}
          </form>
        </div>
      </main>

      {/* OTP Verification Modal */}
      {showOtpModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[100] flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl w-full max-w-md shadow-2xl overflow-hidden animate-in fade-in zoom-in duration-300">
            <div className="bg-blue-600 p-6 text-center">
              <h2 className="text-2xl font-black text-white tracking-widest uppercase">Verify Mobile</h2>
              <p className="text-blue-100 text-sm mt-2 font-medium">OTP sent to {formData.phoneNumber || formData.phone || formData.mobile || formData.fatherNumber || formData.motherNumber || "your mobile"}</p>
            </div>
            
            <form onSubmit={handleVerifyOtp} className="p-6 md:p-8 space-y-6">
              <div>
                <label className="block text-xs font-black text-gray-500 uppercase tracking-widest mb-2 text-center">
                  Enter OTP
                </label>
                <input
                  type="text"
                  value={otp}
                  onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  placeholder="------"
                  className="w-full text-center text-3xl font-bold tracking-[0.5em] py-4 bg-gray-50 border-2 border-gray-200 rounded-xl focus:border-blue-500 focus:bg-white outline-none transition-all placeholder:tracking-normal text-gray-800"
                  autoFocus
                />
                {otpError && (
                  <p className="text-sm text-red-500 font-bold mt-3 text-center animate-pulse">{otpError}</p>
                )}
              </div>

              <div className="flex gap-4">
                <button
                  type="button"
                  onClick={closeOtpModal}
                  className="flex-1 py-3 px-4 rounded-xl font-bold text-gray-500 bg-gray-100 hover:bg-gray-200 transition-colors"
                >
                  CANCEL
                </button>
                <button
                  type="submit"
                  disabled={otpLoading || otp.length < 4}
                  className="flex-[2] py-3 px-4 rounded-xl font-black uppercase tracking-widest text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-50 transition-all shadow-xl shadow-blue-600/20"
                >
                  {otpLoading ? "VERIFYING..." : "VERIFY OTP"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

