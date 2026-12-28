"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { onAuthStateChanged } from "firebase/auth";
import { auth } from "@/lib/firebase";
// Supabase removed — all auth now via Firebase + Railway PostgreSQL
import dynamic from "next/dynamic";
import { preloadFastImage, preloadFastImagesBatch } from "./components/FastAvatar";

const StudentDashboard = dynamic(() => import("./components/StudentDashboard"), {
  ssr: false,
  loading: () => (
    <div className="min-h-screen bg-white flex items-center justify-center">
      <div className="w-8 h-8 border-4 border-blue-500/20 border-t-blue-600 rounded-full animate-spin"></div>
    </div>
  )
});

const AdminDashboard = dynamic(() => import("./components/AdminDashboard"), {
  ssr: false,
  loading: () => (
    <div className="min-h-screen bg-white flex items-center justify-center">
      <div className="w-8 h-8 border-4 border-blue-500/20 border-t-blue-600 rounded-full animate-spin"></div>
    </div>
  )
});

const LandingPage = dynamic(() => import("./components/LandingPage"), {
  ssr: false
});

export default function Dashboard() {
  const [userType, setUserType] = useState<string | null>(null);
  const [studentData, setStudentData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [isMainDomain, setIsMainDomain] = useState(false);
  const router = useRouter();
  const [siblingStudents, setSiblingStudents] = useState<any[]>([]);
  const [failedAvatars, setFailedAvatars] = useState<Record<string, boolean>>({});

  const getInitials = (name: string) => {
    if (!name) return "";
    const parts = name.split(" ");
    if (parts.length >= 2) {
      return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
    }
    return name.slice(0, 2).toUpperCase();
  };

  const resolveStudentAvatarUrl = (pic?: string | null) => {
    const raw = (pic || "").trim();
    if (!raw || raw === "null" || raw === "undefined" || raw === "data:,") return null;
    if (/^(https?:\/\/|data:|\/)/i.test(raw)) return raw;
    const base = (
      process.env.NEXT_PUBLIC_R2_PHOTOS_PUBLIC_URL ||
      "https://pub-754ab0d29b3a43b69d79a461c85d3056.r2.dev"
    ).replace(/\/$/, "");
    return `${base}/${raw.replace(/^\/+/, "")}`;
  };

  const handleSelectStudent = (student: any) => {
    localStorage.setItem("parentSelectedStudentId", student._id);
    localStorage.setItem("cachedParentStudentData", JSON.stringify(student));
    setStudentData(student);
    setUserType("parent");
  };

  const handleParentLogout = async () => {
    await fetch("/api/auth/session", { method: "DELETE" }).catch(() => {});
    localStorage.removeItem("userType");
    localStorage.removeItem("parentPhone");
    localStorage.removeItem("parentSelectedStudentId");
    localStorage.removeItem("cachedParentStudentData");
    router.push("/login");
  };

  useEffect(() => {
    const checkAuth = async () => {
      if (typeof window === "undefined") return;

      const hostname = window.location.hostname;
      const urlParams = new URLSearchParams(window.location.search);
      const tenantParam = urlParams.get('tenant');
      const cookies = typeof document !== 'undefined' ? document.cookie : '';
      const tenantCookie = cookies.split('; ').find(row => row.startsWith('tenant-slug='))?.split('=')[1];
      const activeTenant = tenantParam || tenantCookie;

      const mainDomains = [
        'hosteleaze.com',
        'www.hosteleaze.com',
        'localhost',
        '127.0.0.1',
        'hosteleaze.vercel.app',
        'hosteleaze-silk.vercel.app',
        'hostelease-silk.vercel.app'
      ];
      const parts = hostname.split('.');
      const isRootDomain = mainDomains.includes(hostname) || parts.length === 1 || (parts.length === 2 && (parts[0] === 'www' || parts[1] === 'localhost'));
      let storedUserType: string | null = null;
      let savedTenantSlug: string | null = null;
      try {
        try {
          storedUserType = localStorage.getItem("userType");
          savedTenantSlug = localStorage.getItem("lastTenantSlug");
        } catch (e) {}

        if (!storedUserType && typeof document !== 'undefined' && document.cookie) {
          const match = document.cookie.split('; ').find(row => row.startsWith('userType='));
          if (match) {
            storedUserType = match.split('=')[1] || null;
          }
        }
        if (!savedTenantSlug && tenantCookie) {
          savedTenantSlug = tenantCookie;
        }

        if (tenantParam) {
          const cleanParam = tenantParam.trim().toLowerCase();
          if (cleanParam && cleanParam !== 'default' && cleanParam !== 'hosteleaze') {
            if (savedTenantSlug && savedTenantSlug !== cleanParam) {
              localStorage.removeItem("hosteleaze_students_cache_v4");
              localStorage.removeItem("hosteleaze_hostels_cache_v4");
              localStorage.removeItem("hosteleaze_permissions_cache");
              localStorage.removeItem("hosteleaze_permissions_total");
              sessionStorage.removeItem("hosteleaze_permissions_cache");
              localStorage.removeItem("cachedParentStudentData");
              localStorage.removeItem("parentSelectedStudentId");
            }
            localStorage.setItem("lastTenantSlug", cleanParam);
            document.cookie = `tenant-slug=${cleanParam}; path=/; max-age=${60 * 60 * 24 * 180}; SameSite=Lax`;
            savedTenantSlug = cleanParam;
          }
        }

        const staffRoles = new Set(["admin", "warden", "superadmin", "dean", "getpass"]);
        if (storedUserType && staffRoles.has(storedUserType)) {
          const isStaffSessionValid = (storedType: string, serverRole: string | null | undefined) => {
            if (!serverRole) return false;
            if (serverRole === "superadmin") return true;
            if (serverRole === "admin" || serverRole === "dean") {
              return storedType === "admin" || storedType === "dean" || storedType === "warden" || storedType === "getpass";
            }
            if (serverRole === "warden") return storedType === "warden" || storedType === "getpass";
            if (serverRole === "getpass") return storedType === "getpass";
            return false;
          };

          // ⚡ FAST PATH FOR STAFF: Render dashboard & preload chunk immediately, validate session in background
          if (storedUserType === "getpass") {
            router.push("/getpass");
            setLoading(false);
          } else {
            import("./components/AdminDashboard").catch(() => {});
            setUserType(storedUserType);
            setLoading(false);
          }

          if (typeof navigator === "undefined" || navigator.onLine !== false) {
            const sessionUrl = `/api/auth/session${activeTenant && activeTenant !== "default" ? `?tenant=${encodeURIComponent(activeTenant)}` : ""}`;
            fetch(sessionUrl, { cache: "no-store" })
              .then(async (sessionRes) => {
                if (!sessionRes.ok) return;
                const sessionData = await sessionRes.json().catch(() => null);
                if (sessionData && !isStaffSessionValid(storedUserType!, sessionData.role)) {
                  localStorage.removeItem("userType");
                  document.cookie = "userType=; path=/; max-age=0; SameSite=Lax";
                  const tenantSuffix = activeTenant && activeTenant !== "default" ? `&tenant=${encodeURIComponent(activeTenant)}` : "";
                  window.location.replace(`/login?session=expired${tenantSuffix}`);
                }
              })
              .catch(() => {
                // Keep existing dashboard on transient network errors
              });
          }
          return;
        }

        // ⚡ FAST PATH FOR STUDENTS: Instant load from cache ONLY when cached email matches saved login email
        if (storedUserType === "student") {
          import("./components/StudentDashboard").catch(() => {});
          const cachedStudent = localStorage.getItem("cachedStudentData");
          if (cachedStudent) {
            try {
              const parsedStudent = JSON.parse(cachedStudent);
              const savedEmail = (localStorage.getItem("userEmail") || localStorage.getItem("studentEmail") || "").toLowerCase().trim();
              const cachedEmail = String(parsedStudent?.email || "").toLowerCase().trim();
              const emailMatches = !savedEmail || !cachedEmail || savedEmail === cachedEmail;
              if (parsedStudent && typeof parsedStudent === 'object' && emailMatches) {
                preloadFastImage(resolveStudentAvatarUrl(parsedStudent.profilePicture));
                setStudentData(parsedStudent);
                setUserType("student");
                setLoading(false);
                // StudentDashboard performs the live versionCheck & 404 verification on mount.
                return;
              } else if (!emailMatches) {
                localStorage.removeItem("cachedStudentData");
              }
            } catch (e) {
              console.error("Cache parsing error", e);
            }
          }
        }

        // ⚡ FAST PATH FOR PARENTS: Instant load from cache
        if (storedUserType === "parent") {
          const cachedParent = localStorage.getItem("cachedParentStudentData");
          if (cachedParent) {
            try {
              const parsed = JSON.parse(cachedParent);
              if (parsed && typeof parsed === 'object') {
                preloadFastImage(resolveStudentAvatarUrl(parsed.profilePicture));
                setStudentData(parsed);
                setUserType("parent");
                setLoading(false);
              }
            } catch (e) {}
          }
        }

        // 1. Explicit ?tenant= URL param -> Redirect unauthenticated visitors to login with tenant, keeping the loader spinner active (no blank screen!)
        if (tenantParam && !storedUserType) {
          try {
            localStorage.setItem("lastTenantSlug", tenantParam.toLowerCase());
            document.cookie = `tenant-slug=${tenantParam.toLowerCase()}; path=/; max-age=${60 * 60 * 24 * 180}; SameSite=Lax`; // 6 months
          } catch (e) {}
          window.location.replace(`/login?tenant=${encodeURIComponent(tenantParam.toLowerCase())}`);
          return;
        }

        // 2. Returning visitor who has visited a campus before -> Route to their remembered campus login
        if (savedTenantSlug && savedTenantSlug !== 'default' && savedTenantSlug !== 'hosteleaze' && !storedUserType) {
          window.location.replace(`/login?tenant=${encodeURIComponent(savedTenantSlug.toLowerCase())}`);
          return;
        }

        // 3. Brand-new visitor on root domain (no ?tenant, no saved campus, no active login) -> Show Landing Page
        if (isRootDomain && !storedUserType) {
          setIsMainDomain(true);
          setLoading(false);
          return;
        }

        if (storedUserType === "student") {
          onAuthStateChanged(auth, async (user) => {
            if (user) {
              try {
                const response = await fetch(`/api/students?firebaseUID=${encodeURIComponent(user.uid)}&email=${encodeURIComponent(user.email || "")}&minimal=true`);
                if (response.status === 404) {
                  localStorage.removeItem("cachedStudentData");
                  setStudentData(null);
                  setUserType(null);
                  window.location.href = activeTenant && activeTenant !== "default" ? `/onboarding?tenant=${encodeURIComponent(activeTenant)}` : "/onboarding";
                  setLoading(false);
                  return;
                }
                if (response.ok) {
                  const data = await response.json();
                  if (data.student) {
                    if (data.tenantSlug && activeTenant !== data.tenantSlug) {
          document.cookie = `tenant-slug=${data.tenantSlug}; path=/; max-age=${60 * 60 * 24 * 180}; SameSite=Lax`; // 6 months
                      window.location.href = `/?tenant=${data.tenantSlug}`;
                      return;
                    }
                    if (data.tenantSubscription) {
                      data.student.tenantSubscription = data.tenantSubscription;
                    }
                    const cached = localStorage.getItem("cachedStudentData");
                    let existing: any = null;
                    try {
                      existing = cached ? JSON.parse(cached) : null;
                    } catch {
                      existing = null;
                    }
                    const existingEmail = String(existing?.email || "").toLowerCase().trim();
                    const incomingEmail = String(data.student?.email || user.email || "").toLowerCase().trim();
                    const existingId = String(existing?._id || existing?.id || "").trim();
                    const incomingId = String(data.student?._id || data.student?.id || "").trim();
                    const existingReg = String(existing?.registrationId || "").toUpperCase().trim();
                    const incomingReg = String(data.student?.registrationId || "").toUpperCase().trim();
                    const isSameStudent = Boolean(
                      existing &&
                      ((existingId && incomingId && existingId === incomingId) ||
                        (existingReg && incomingReg && existingReg === incomingReg) ||
                        (existingEmail && incomingEmail && existingEmail === incomingEmail))
                    );
                    const merged = isSameStudent ? { ...existing, ...data.student } : data.student;
                    if (!isSameStudent) {
                      try { localStorage.removeItem("cachedStudentPermissions"); } catch {}
                    }
                    localStorage.setItem("userType", "student");
                    localStorage.setItem("cachedStudentData", JSON.stringify(merged));
                    if (incomingEmail) {
                      localStorage.setItem("userEmail", incomingEmail);
                      localStorage.setItem("studentEmail", incomingEmail);
                    }
                    document.cookie = "userType=student; path=/; max-age=315360000; SameSite=Lax";
                    setStudentData(merged);
                    setUserType("student");
                    setLoading(false);
                  } else {
                    window.location.href = activeTenant && activeTenant !== "default" ? `/onboarding?tenant=${encodeURIComponent(activeTenant)}` : "/onboarding";
                  }
                }
              } catch (error) {
                setLoading(false);
              }
            } else {
              setLoading(false);
            }
          });
          return;
        }

        if (storedUserType === "parent") {
          const storedParentPhone = localStorage.getItem("parentPhone");
          if (storedParentPhone) {
            try {
              const selectedStudentId = localStorage.getItem("parentSelectedStudentId");
              const response = await fetch(`/api/students?parentPhone=${encodeURIComponent(storedParentPhone)}&minimal=true${selectedStudentId ? `&selectedStudentId=${selectedStudentId}` : ''}${activeTenant ? `&tenant=${activeTenant}` : ''}`);
              if (response.ok) {
                const data = await response.json();
                if (data.students && data.students.length > 1) {
                  preloadFastImagesBatch(data.students.map((s: any) => resolveStudentAvatarUrl(s.profilePicture)), 12);
                  setSiblingStudents(data.students);
                  const hasSelected = selectedStudentId && data.students.some((s: any) => s._id === selectedStudentId);
                  if (hasSelected && data.student) {
                    const studentWithSubscription = { ...data.student, tenantSubscription: data.tenantSubscription };
                    localStorage.setItem("cachedParentStudentData", JSON.stringify(studentWithSubscription));
                    setStudentData(studentWithSubscription);
                    setUserType("parent");
                    setLoading(false);
                    return;
                  } else if (!hasSelected) {
                    setUserType("parent-select");
                    setLoading(false);
                    return;
                  }
                } else if (data.student) {
                  if (data.tenantSubscription) {
                    data.student.tenantSubscription = data.tenantSubscription;
                  }
                  localStorage.setItem("cachedParentStudentData", JSON.stringify(data.student));
                  setStudentData(data.student);
                  setUserType("parent");
                  setLoading(false);
                  return;
                }
              }
            } catch (e) {
              console.error("Parent student fetch failed", e);
            }
          }
          if (!localStorage.getItem("cachedParentStudentData")) {
            window.location.replace("/login");
          }
          return;
        }

        // Final Fallback for unauthenticated users
        if (activeTenant && activeTenant !== 'default' && activeTenant !== 'hosteleaze') {
          window.location.replace(`/login?tenant=${encodeURIComponent(activeTenant.toLowerCase())}`);
        } else {
          window.location.replace("/login");
        }
      } catch (err) {
        console.error("checkAuth unexpected error:", err);
        setIsMainDomain(true);
        setLoading(false);
      }
    };

    checkAuth();
  }, [router]);

  if (loading) {
    return (
      <div className="min-h-screen bg-white flex flex-col items-center justify-between py-16 px-4">
        {/* Top spacing to center the main content */}
        <div />

        {/* Center Content: Logo and Keypad-style Dots */}
        <div className="flex flex-col items-center animate-in fade-in zoom-in duration-500">
          {/* Logo container */}
          <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-[24px] overflow-hidden shadow-2xl border border-slate-100/50 flex items-center justify-center bg-white mb-10">
            <img
              src="/logo.jpeg"
              alt="Hosteleaze Logo"
              className="w-full h-full object-cover"
              onError={(e) => {
                (e.target as any).src = "/uvw_logo.jpg";
              }}
            />
          </div>

          {/* Sequential Dot Loader (Brown dots filling with Blue) */}
          <div className="flex items-center justify-center space-x-3 my-4">
            <div className="dot-loader" style={{ animationDelay: '0s' }} />
            <div className="dot-loader" style={{ animationDelay: '0.15s' }} />
            <div className="dot-loader" style={{ animationDelay: '0.3s' }} />
            <div className="dot-loader" style={{ animationDelay: '0.45s' }} />
            <div className="dot-loader" style={{ animationDelay: '0.6s' }} />
          </div>
        </div>

        {/* Bottom Content: App Title */}
        <div className="flex flex-col items-center text-center animate-in fade-in slide-in-from-bottom-4 duration-700">
          <h2 className="text-xl font-bold text-slate-800 tracking-tight" style={{ fontFamily: "var(--font-lora), serif" }}>
            Hosteleaze
          </h2>
          <p className="text-[10px] font-black uppercase tracking-widest text-slate-400 mt-1">
            Hostel Management
          </p>
        </div>

        {/* CSS for Dot Flow Animation */}
        <style dangerouslySetInnerHTML={{__html: `
          .dot-loader {
            width: 10px;
            height: 10px;
            border-radius: 50%;
            background-color: #d2c7b7; /* Neutral soft brown/grey dot */
            animation: fillBlue 1.2s ease-in-out infinite;
          }
          @keyframes fillBlue {
            0%, 100% {
              background-color: #d2c7b7; /* Brown */
              transform: scale(1);
            }
            50% {
              background-color: #2563eb; /* Filled Blue */
              transform: scale(1.2);
            }
          }
        `}} />
      </div>
    );
  }

  if (isMainDomain || !userType) {
    return <LandingPage />;
  }

  return (
    <>
      {userType === "student" ? (
        <StudentDashboard initialData={studentData} />
      ) : userType === "parent" ? (
        <StudentDashboard initialData={studentData} isParentView={true} hasMultipleSiblings={siblingStudents.length > 1} />
      ) : userType === "parent-select" ? (
        <div className="min-h-screen bg-slate-50 relative overflow-hidden flex flex-col justify-center items-center p-3 sm:p-4">
          {/* Dynamic Background Elements */}
          <div className="absolute inset-0 z-0 overflow-hidden">
            <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] rounded-full bg-blue-100/50 blur-[120px]" />
            <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] rounded-full bg-indigo-100/50 blur-[120px]" />
            <div
              className="absolute inset-0 opacity-[0.03]"
              style={{ backgroundImage: 'radial-gradient(#000 0.5px, transparent 0.5px)', backgroundSize: '32px 32px' }}
            />
          </div>

          <div className="relative z-10 w-full max-w-2xl bg-white/80 backdrop-blur-md rounded-2xl sm:rounded-3xl border border-white shadow-[0_20px_50px_rgba(0,0,0,0.05)] p-4 sm:p-6 md:p-10 text-center">
            {/* Header Icon */}
            <div className="w-14 h-14 sm:w-20 sm:h-20 bg-gradient-to-br from-blue-50 to-indigo-50 border border-blue-100 rounded-full flex items-center justify-center mx-auto mb-3.5 sm:mb-6 shadow-sm">
              <span className="text-2xl sm:text-3xl animate-bounce">👨‍👩‍👧‍👦</span>
            </div>

            {/* Titles */}
            <h1 className="text-lg sm:text-2xl md:text-3xl font-black text-slate-800 tracking-tight">
              Select Student Profile
            </h1>
            <p className="text-[11px] sm:text-xs md:text-sm text-slate-500 font-bold mt-1.5 sm:mt-2 max-w-md mx-auto leading-relaxed">
              Multiple students are registered under your mobile number. Please choose a profile to monitor their campus activities.
            </p>

            {/* Sibling Card Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 sm:gap-4 my-5 sm:my-8">
              {siblingStudents.map((student: any) => {
                const resolvedPhoto = resolveStudentAvatarUrl(student.profilePicture);
                const avatarSrc = resolvedPhoto && !failedAvatars[student._id] ? resolvedPhoto : null;
                return (
                  <button
                    key={student._id}
                    onClick={() => handleSelectStudent(student)}
                    className="group relative flex flex-col text-left p-3.5 sm:p-5 rounded-xl sm:rounded-2xl border border-slate-100 bg-white shadow-sm hover:shadow-md hover:border-blue-400 hover:scale-[1.02] active:scale-[0.98] transition-all duration-300 overflow-hidden"
                  >
                    <div className="absolute inset-0 bg-gradient-to-br from-blue-50/30 to-indigo-50/30 opacity-0 group-hover:opacity-100 transition-opacity duration-300 z-0" />
                    
                    <div className="relative z-10 flex items-start gap-3 sm:gap-4">
                      {/* Avatar */}
                      <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-xl bg-gradient-to-br from-blue-500 to-indigo-600 text-white flex items-center justify-center font-black text-xs sm:text-sm shadow-md group-hover:scale-105 transition-transform duration-300 shrink-0 overflow-hidden">
                        {avatarSrc ? (
                          <img
                            src={avatarSrc}
                            alt={student.name}
                            className="w-full h-full object-cover object-[center_20%]"
                            onError={() =>
                              setFailedAvatars((prev) => ({ ...prev, [student._id]: true }))
                            }
                          />
                        ) : (
                          getInitials(student.name)
                        )}
                      </div>
                      
                      <div className="flex-1 min-w-0">
                        <h3 className="font-bold text-slate-800 text-sm sm:text-base group-hover:text-blue-600 transition-colors truncate">
                          {student.name}
                        </h3>
                        <p className="text-[9px] sm:text-[10px] font-extrabold text-slate-400 uppercase tracking-widest mt-0.5 truncate">
                          {student.branch || "Student"} • Sem {student.semester || "N/A"}
                        </p>
                        
                        <div className="mt-2 sm:mt-3.5 space-y-1 sm:space-y-1.5">
                          <div className="flex items-center gap-1.5 text-[11px] sm:text-xs font-semibold text-slate-600">
                            <span className="text-slate-400">🏢</span>
                            <span className="truncate">{student.hostelName || "Assigned Hostel"}</span>
                          </div>
                          <div className="flex items-center gap-1.5 text-[11px] sm:text-xs font-semibold text-slate-600">
                            <span className="text-slate-400">🔑</span>
                            <span>Room {student.roomNumber || "N/A"}</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Logout Option */}
            <button
              onClick={handleParentLogout}
              className="text-[9px] sm:text-[10px] font-black text-slate-400 hover:text-slate-600 uppercase tracking-widest transition-colors flex items-center gap-1.5 mx-auto border-t border-slate-100 pt-4 sm:pt-6 w-full justify-center"
            >
              <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
              </svg>
              Log out of Parent Portal
            </button>
          </div>
        </div>
      ) : userType === "warden" ? (
        <AdminDashboard title="Campus Dashboard" />
      ) : userType === "superadmin" ? (
        <AdminDashboard title="Super Admin Dashboard" showRemoveButton={true} />
      ) : (
        <AdminDashboard title="Dean Dashboard" />
      )}
    </>
  );
}
