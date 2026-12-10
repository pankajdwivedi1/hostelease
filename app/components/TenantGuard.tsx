"use client";

import { useEffect, useState, useRef } from "react";
import { usePathname } from "next/navigation";
import dynamic from "next/dynamic";
import { getSharedBootstrap } from "@/lib/clientBootstrap";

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
                    if (parsed && !parsed.data?.isExpired && parsed.data?.paymentSettings && (Date.now() - parsed.timestamp < CACHE_TTL)) {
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
                const boot = await getSharedBootstrap();
                const data = boot?.subscription;
                if (boot?.success && data) {
                    const normalized = {
                        ...data,
                        success: true,
                        logo: data.logo || boot?.tenant?.logo || undefined,
                        name: data.name || boot?.tenant?.name || undefined,
                    };
                    lastCheckRef.current = { data: normalized, timestamp: Date.now() };
                    if (typeof window !== "undefined") {
                        try {
                            sessionStorage.setItem("cached_tenant_guard_v1", JSON.stringify({ data: normalized, timestamp: Date.now() }));
                        } catch {}
                    }
                    setStatus(normalized);
                    if (normalized.logo && typeof window !== "undefined") {
                        try {
                            localStorage.setItem("lastTenantLogo", normalized.logo);
                            localStorage.setItem("tenantLogo", normalized.logo);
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
