import { useCallback, useRef, useState } from "react";

export function extractDriveFileId(url: string): string | null {
  if (!url) return null;
  const match =
    url.match(/\/file\/d\/([a-zA-Z0-9_-]+)/) ||
    url.match(/[?&]id=([a-zA-Z0-9_-]+)/);
  return match?.[1] ?? null;
}

export function getConsentStreamUrl(url: string): string {
  if (!url) return "";
  if (url.includes("drive.google.com")) {
    const fileId = extractDriveFileId(url);
    return fileId ? `/api/parent-consent/stream?fileId=${fileId}` : url;
  }
  // R2 / CDN / any other direct HTTPS URL — play straight from edge (fastest)
  return url;
}

export function resolveConsentVideoSrc(
  parentConsentUrl: string,
  prefetched: Record<string, string>
): string {
  const fileId = extractDriveFileId(parentConsentUrl);
  if (fileId && prefetched[fileId]) return prefetched[fileId];

  const directKey = getDirectPrefetchKey(parentConsentUrl);
  if (directKey && prefetched[directKey]) return prefetched[directKey];

  return getConsentStreamUrl(parentConsentUrl);
}

function getDirectPrefetchKey(url: string): string | null {
  if (!url || url.includes("drive.google.com")) return null;
  return url;
}

// ⚡ INSTANT IN-MEMORY BLOB PREFETCH (capped LRU cache):
// Fetches the hovered consent video once and stores a local blob: URL so clicking
// "PLAY VIDEO" starts in 0ms with zero duplicate Range/CORS requests.
const MAX_PREFETCHED_VIDEOS = 6;
const blobCache = new Map<string, string>();
const inFlightFetches = new Map<string, Promise<void>>();

export function useParentConsentVideoPrefetch(
  consentUrls: (string | null | undefined)[]
) {
  const [prefetchedVideoUrls, setPrefetchedVideoUrls] = useState<
    Record<string, string>
  >(() => {
    const initial: Record<string, string> = {};
    blobCache.forEach((blobUrl, key) => {
      initial[key] = blobUrl;
    });
    return initial;
  });
  const prewarmedOriginsRef = useRef<Set<string>>(new Set());

  const prefetchVideo = useCallback((parentConsentUrl: string): Promise<void> => {
    if (!parentConsentUrl || typeof window === "undefined") return Promise.resolve();
    const streamUrl = getConsentStreamUrl(parentConsentUrl);
    if (!streamUrl) return Promise.resolve();

    const fileId = extractDriveFileId(parentConsentUrl);
    const cacheKey = fileId || getDirectPrefetchKey(parentConsentUrl);
    if (!cacheKey) return Promise.resolve();

    // Ensure TCP/TLS connection to the video origin is warmed once
    try {
      const origin = new URL(streamUrl, window.location.origin).origin;
      if (origin && origin !== window.location.origin && !prewarmedOriginsRef.current.has(origin)) {
        prewarmedOriginsRef.current.add(origin);
        const link = document.createElement("link");
        link.rel = "preconnect";
        link.href = origin;
        link.crossOrigin = "anonymous";
        document.head.appendChild(link);
      }
    } catch {
      // Ignore invalid URLs safely
    }

    // Already cached in memory
    const existingBlobUrl = blobCache.get(cacheKey);
    if (existingBlobUrl) {
      setPrefetchedVideoUrls((prev) =>
        prev[cacheKey] === existingBlobUrl ? prev : { ...prev, [cacheKey]: existingBlobUrl }
      );
      return Promise.resolve();
    }

    // Deduplicate concurrent hover events for the same video
    const pending = inFlightFetches.get(cacheKey);
    if (pending) return pending;

    const promise = fetch(streamUrl, { cache: "force-cache" })
      .then((res) => {
        if (!res.ok || res.type === "opaque") return null;
        return res.blob();
      })
      .then((blob) => {
        if (!blob || blob.size === 0) return;

        // Keep memory usage bounded by evicting the oldest cached blob URL
        if (blobCache.size >= MAX_PREFETCHED_VIDEOS) {
          const oldestKey = blobCache.keys().next().value;
          if (oldestKey) {
            const oldestUrl = blobCache.get(oldestKey);
            blobCache.delete(oldestKey);
            if (oldestUrl) {
              try {
                URL.revokeObjectURL(oldestUrl);
              } catch {
                // Ignore revoke errors
              }
            }
          }
        }

        const blobUrl = URL.createObjectURL(blob);
        blobCache.set(cacheKey, blobUrl);
        setPrefetchedVideoUrls((prev) => {
          const next: Record<string, string> = {};
          blobCache.forEach((val, key) => {
            next[key] = val;
          });
          return next;
        });
      })
      .catch(() => {
        // Silently fall back to direct HTTPS streaming on network/CORS error
      })
      .finally(() => {
        inFlightFetches.delete(cacheKey);
      });

    inFlightFetches.set(cacheKey, promise);
    return promise;
  }, []);

  return { prefetchedVideoUrls, prefetchVideo };
}
