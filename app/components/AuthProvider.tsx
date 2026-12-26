"use client";

import { useEffect, useState, createContext, useContext } from "react";
import { onAuthStateChanged } from "firebase/auth";
import { auth as firebaseAuth } from "@/lib/firebase";
import { supabase } from "@/lib/supabase";
import { useRouter } from "next/navigation";

const AuthContext = createContext<{
    isMigrating: boolean;
    error: string | null;
} | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
    const [isMigrating, setIsMigrating] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const router = useRouter();

    useEffect(() => {
        const unsubscribe = onAuthStateChanged(firebaseAuth, async (user) => {
            // Never let background Firebase student auth overwrite an active Staff / Admin / SuperAdmin / Parent session
            const activeUserType = typeof window !== "undefined" ? localStorage.getItem("userType") : null;
            if (activeUserType && activeUserType !== "student") {
                return;
            }

            if (user) {
                try {
                    const idToken = await user.getIdToken();
                    await fetch("/api/auth/session", {
                        method: "POST",
                        headers: { Authorization: `Bearer ${idToken}` },
                        cache: "no-store",
                    });
                } catch (sessionError) {
                    console.error("Could not establish server session", sessionError);
                }
                return;
            }

            // If Firebase has no user but localStorage still thinks a student is logged in,
            // verify whether the server session cookie is also gone (e.g. WebView/browser wiped auth)
            try {
                if (typeof window === "undefined" || navigator.onLine === false) return;
                if (localStorage.getItem("userType") !== "student") return;
                const path = window.location.pathname;
                if (path.startsWith("/login") || path.startsWith("/onboarding") || path.startsWith("/privacy") || path.startsWith("/terms")) return;

                const res = await fetch("/api/auth/session", { cache: "no-store" });
                if (!res.ok) return;
                const data = await res.json().catch(() => null);
                if (data && data.authenticated === false) {
                    [
                        "userType",
                        "firebaseUID",
                        "userEmail",
                        "studentEmail",
                        "studentStatus",
                        "studentName",
                        "getpass_uid",
                        "cachedStudentData",
                        "cachedStudentPermissions",
                        "cachedParentStudentData",
                    ].forEach((k) => {
                        try { localStorage.removeItem(k); } catch {}
                    });
                    router.replace("/login?session=expired");
                }
            } catch {
                // Ignore transient network errors
            }
        });

        // ⚡ SILENT HANDOFF LOGIC (Deprecated: Students use Firebase directly now)
        const performSilentHandoff = async () => {
            console.log("ℹ️ Student Firebase login active. Supabase migration disabled.");
            return;
        };

        performSilentHandoff();
        return unsubscribe;
    }, [router]);

    if (isMigrating) {
        return (
            <div className="fixed inset-0 z-[9999] bg-[#050510] flex flex-col items-center justify-center text-white">
                <div className="w-12 h-12 border-4 border-blue-500/20 border-t-blue-500 rounded-full animate-spin mb-6"></div>
                <h2 className="ui-page-title font-black uppercase tracking-tight">Upgrading Your Account</h2>
                <p className="text-gray-400 text-xs mt-2 uppercase tracking-[0.2em]">Moving to Supabase Auth... One moment.</p>
            </div>
        );
    }

    return (
        <AuthContext.Provider value={{ isMigrating, error }}>
            {children}
        </AuthContext.Provider>
    );
}

export const useAuthMigration = () => useContext(AuthContext);
