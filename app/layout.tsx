import type { Metadata } from "next";
import { Lora } from "next/font/google";
import "./globals.css";
import InstallPWA from "./components/InstallPWA";
import TenantGuard from "./components/TenantGuard";
import MaintenanceGuard from "./components/MaintenanceGuard";
import { AuthProvider } from "./components/AuthProvider";
import AppBootstrap from "./components/AppBootstrap";
import AppUpdateChecker from "./components/AppUpdateChecker";

const lora = Lora({
  subsets: ["latin"],
  variable: "--font-lora",
  weight: ["400", "500", "600", "700"],
});

export const metadata: Metadata = {
  title: "Hosteleaze - Premium Hostel Management System",
  description: "Hosteleaze is a modern, enterprise-grade multi-tenant hostel management platform for colleges and universities to manage check-ins, gatepasses, students, and attendance.",
  metadataBase: new URL("https://www.hosteleaze.com"),
  alternates: {
    canonical: "/",
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
  openGraph: {
    type: "website",
    locale: "en_IN",
    url: "https://www.hosteleaze.com",
    siteName: "Hosteleaze",
    title: "Hosteleaze - Premium Hostel Management System",
    description: "Hosteleaze is an enterprise-grade platform for universities to manage hostels, permissions, and gatepasses in real-time.",
    images: [
      {
        url: "/logo.jpeg",
        width: 800,
        height: 600,
        alt: "Hosteleaze Logo",
      }
    ],
  },
  manifest: "/manifest.json",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "Hosteleaze",
  },
  icons: {
    icon: [
      { url: "/apple-touch-icon.png", type: "image/png" },
      { url: "/logo.jpeg", type: "image/jpeg" },
      { url: "/icon-192x192.png", sizes: "192x192", type: "image/png" },
      { url: "/icon-512x512.png", sizes: "512x512", type: "image/png" },
    ],
    shortcut: ["/apple-touch-icon.png"],
    apple: [
      { url: "/apple-touch-icon.png", sizes: "180x180", type: "image/png" },
    ],
  },
};

export function generateViewport() {
  return {
    width: "device-width",
    initialScale: 1,
    maximumScale: 5, // Allows zooming up to 5x
    userScalable: true, // Enables user zooming
    themeColor: "#2563eb",
    colorScheme: "light" as const,
    viewportFit: "cover" as const, // Ensures content fills the screen including the notch area
  };
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const r2PhotosOrigin = (
    process.env.NEXT_PUBLIC_R2_PHOTOS_PUBLIC_URL ||
    "https://pub-754ab0d29b3a43b69d79a461c85d3056.r2.dev"
  ).replace(/\/$/, "");
  const r2ConsentOrigin = (
    process.env.NEXT_PUBLIC_R2_PUBLIC_URL || ""
  ).replace(/\/$/, "");

  return (
    <html lang="en" style={{ colorScheme: "light" }}>
      <head>
        <link rel="preconnect" href={r2PhotosOrigin} crossOrigin="anonymous" />
        <link rel="dns-prefetch" href={r2PhotosOrigin} />
        {r2ConsentOrigin && r2ConsentOrigin !== r2PhotosOrigin && (
          <>
            <link rel="preconnect" href={r2ConsentOrigin} crossOrigin="anonymous" />
            <link rel="dns-prefetch" href={r2ConsentOrigin} />
          </>
        )}
        <link rel="icon" href="/apple-touch-icon.png" type="image/png" />
        <link rel="shortcut icon" href="/apple-touch-icon.png" type="image/png" />
        <link rel="apple-touch-icon" href="/apple-touch-icon.png" />
        {/* Suppress third-party Chrome extension errors (e.g. MetaMask inpage.js) from triggering Next.js dev overlay */}
        <script
          dangerouslySetInnerHTML={{
            __html: `
              (function() {
                var handler = function(e) {
                  var text = (e.message || (e.reason && (e.reason.message || e.reason)) || e.filename || '').toString();
                  if (text.includes('chrome-extension://') || text.includes('moz-extension://') || text.includes('safari-extension://') || text.includes('MetaMask') || text.includes('inpage.js') || text.includes('ethereum')) {
                    if (e.stopImmediatePropagation) e.stopImmediatePropagation();
                    if (e.preventDefault) e.preventDefault();
                    return true;
                  }
                };
                window.addEventListener('error', handler, true);
                window.addEventListener('unhandledrejection', handler, true);
              })();
            `,
          }}
        />
        {/* Safeguard: Unregister any lingering Service Workers and clear old PWA caches */}
        <script
          dangerouslySetInnerHTML={{
            __html: `
              (function() {
                if ('serviceWorker' in navigator) {
                  navigator.serviceWorker.getRegistrations().then(function(regs) {
                    regs.forEach(function(reg) { reg.unregister(); });
                  }).catch(function() {});
                }
                if ('caches' in window) {
                  caches.keys().then(function(names) {
                    names.forEach(function(name) { caches.delete(name); });
                  }).catch(function() {});
                }
              })();
            `,
          }}
        />
      </head>
      <body className={`${lora.variable} antialiased`} suppressHydrationWarning>
        <InstallPWA />
        <AppBootstrap />
        <AppUpdateChecker />
        <AuthProvider>
          <MaintenanceGuard>
            <TenantGuard>
              {children}
            </TenantGuard>
          </MaintenanceGuard>
        </AuthProvider>
      </body>
    </html>
  );
}
