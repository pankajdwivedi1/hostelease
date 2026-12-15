/** @type {import('next').NextConfig} */
const nextConfig = {
    compress: true,
    productionBrowserSourceMaps: false,
    typescript: {
        // !! WARN !!
        // Dangerously allow production builds to successfully complete even if
        // your project has type errors.
        ignoreBuildErrors: true,
    },
    experimental: {
        optimizePackageImports: ['firebase', 'firebase-admin', 'mongoose', 'lucide-react', '@radix-ui/react-slider', '@aws-sdk/client-s3', 'exceljs', 'googleapis'],
    },

    reactStrictMode: false,
    async rewrites() {
        return [
            {
                source: '/__/auth/:path*',
                destination: 'https://hostelease-81056.firebaseapp.com/__/auth/:path*',
            },
        ];
    },
    async headers() {
        return [
            {
                // ⚡ Face-API & TensorFlow Model Weights: Cache immutably for 1 year
                source: '/models/:path*',
                headers: [
                    {
                        key: 'Cache-Control',
                        value: 'public, max-age=31536000, immutable',
                    },
                ],
            },
            {
                // ⚡ MediaPipe Model Assets: Cache immutably for 1 year
                source: '/mediapipe/:path*',
                headers: [
                    {
                        key: 'Cache-Control',
                        value: 'public, max-age=31536000, immutable',
                    },
                ],
            },
            {
                // ⚡ ONNX WebAssembly Runtime Assets: Cache immutably for 1 year
                source: '/onnx/:path*',
                headers: [
                    {
                        key: 'Cache-Control',
                        value: 'public, max-age=31536000, immutable',
                    },
                ],
            },
            {
                // ⚡ Static Vendor Scripts & Tutorial Videos: Cache for 30 days
                source: '/:folder(vendor|videos)/:path*',
                headers: [
                    {
                        key: 'Cache-Control',
                        value: 'public, max-age=2592000, stale-while-revalidate=604800',
                    },
                ],
            },
            {
                // ⚡ PWA Icons & Static Images: Cache for 30 days
                source: '/icons/:path*',
                headers: [
                    {
                        key: 'Cache-Control',
                        value: 'public, max-age=2592000, stale-while-revalidate=604800',
                    },
                ],
            },
            {
                // ⚡ Static upload files
                source: '/uploads/:path*',
                headers: [
                    {
                        key: 'Cache-Control',
                        value: 'public, max-age=86400, stale-while-revalidate=604800',
                    },
                ],
            },
            ...[
                '/favicon.ico',
                '/logo.jpeg',
                '/apple-touch-icon.png',
                '/icon-192x192.png',
                '/icon-512x512.png',
                '/uvw_logo.jpg',
            ].map((source) => ({
                // ⚡ Static root brand/icon files: Cache for 30 days
                source,
                headers: [
                    {
                        key: 'Cache-Control',
                        value: 'public, max-age=2592000, stale-while-revalidate=604800',
                    },
                ],
            })),
            {
                // ⚡ Public legal / policy pages
                source: '/:path(terms|privacy)',
                headers: [
                    {
                        key: 'Cache-Control',
                        value: 'public, max-age=86400, stale-while-revalidate=604800',
                    },
                ],
            },
            {
                // ⚡ Client App Shell for root homepage: Cache at CDN edge while revalidating
                source: '/',
                headers: [
                    {
                        key: 'Cache-Control',
                        value: 'public, max-age=0, s-maxage=86400, stale-while-revalidate=86400',
                    },
                ],
            },
            {
                // ⚡ Client App Shell for login page: Cache at CDN edge while revalidating
                source: '/login',
                headers: [
                    {
                        key: 'Cache-Control',
                        value: 'public, max-age=0, s-maxage=86400, stale-while-revalidate=86400',
                    },
                ],
            },
        ];
    },
    webpack: (config, { isServer, dev }) => {
        if (!dev) {
            config.devtool = false; // Disable heavy source maps during production build
        }
        if (!isServer) {
            config.output = {
                ...config.output,
                chunkLoadTimeout: 300000, // 5 minutes timeout for async chunks (avoids ChunkLoadError on slow WiFi/hotspot dev)
            };
            config.resolve.fallback = {
                ...(config.resolve.fallback || {}),
                canvas: false,
                'onnxruntime-node': false,
                fs: false,
                path: false,
                encoding: false,
            };
        } else {
            config.externals = [...(config.externals || []), 'canvas', 'onnxruntime-node', 'face-api.js'];
        }
        return config;
    },
};

module.exports = nextConfig;
