"use client";

import { useEffect, useState, useRef } from "react";
import { usePathname } from "next/navigation";
import dynamic from "next/dynamic";

const TenantExpiredOverlay = dynamic(() => import("./TenantExpiredOverlay"), {
    ssr: false,
});

export default function TenantGuard({ children }: { children: React.ReactNode }) {
    const [status, setStatus] = useState<any>(null);
    const pathname = usePathname();

    // ⚡ IN-MEMORY CACHE: Prevent firing /api/admin/subscription-status on every sub-route transition
    const lastCheckRef = useRef<{ data: any; timestamp: number } | null>(null);

    useEffect(() => {
        // Don't guard the superadmin, login, or impersonation pages
        if (pathname.startsWith("/superadmin") || pathname.startsWith("/login") || pathname.startsWith("/auth/impersonate")) {
            return;
        }

        // Check if we checked subscription status in the last 1 hour
        const CACHE_TTL = 60 * 60 * 1000; // 1 hour
        if (typeof window !== "undefined") {
            try {
                const sessionCached = sessionStorage.getItem("cached_tenant_guard_v1");
                if (sessionCached) {
                    const parsed = JSON.parse(sessionCached);
                    if (parsed && (Date.now() - parsed.timestamp < CACHE_TTL)) {
                        setStatus(parsed.data);
                        return;
                    }
                }
            } catch {}
        }
        if (lastCheckRef.current && Date.now() - lastCheckRef.current.timestamp < CACHE_TTL) {
            setStatus(lastCheckRef.current.data);
            return;
        }

        const checkStatus = async () => {
            try {
                const url = new URL("/api/admin/subscription-status", window.location.origin);
                const res = await fetch(url.href, { cache: "no-store" });

                if (!res.ok) {
                    console.warn(`Guard check failed with status: ${res.status}`);
                    return;
                }

                const contentType = res.headers.get("content-type");
                if (!contentType || !contentType.includes("application/json")) {
                    console.warn("Guard check returned non-JSON response");
                    return;
                }

                const data = await res.json();
                if (data.success) {
                    lastCheckRef.current = { data, timestamp: Date.now() };
                    if (typeof window !== "undefined") {
                        try {
                            sessionStorage.setItem("cached_tenant_guard_v1", JSON.stringify({ data, timestamp: Date.now() }));
                        } catch {}
                    }
                    setStatus(data);
                    if (data.logo && typeof window !== "undefined") {
                        try {
                            localStorage.setItem("lastTenantLogo", data.logo);
                            localStorage.setItem("tenantLogo", data.logo);
                        } catch (e) {}
                    }
                }
            } catch (e) {
                console.error("Guard check failed", e);
            }
        };

        checkStatus();
    }, [pathname]);

    if (status?.isExpired) {
        return <TenantExpiredOverlay status={status} />;
    }

    return children;
}
