/**
 * Hosteleaze Permanent Local Biometric Gallery (IndexedDB)
 * 
 * Provides:
 * 1. Permanent local storage of all student face descriptors (~1MB total).
 * 2. Instant 0ms boot time from IndexedDB on any computer, mobile, or kiosk.
 * 3. Silent background auto-sync from server (/api/students/identifier-gallery).
 * 4. Resilient multi-tier fallback (IndexedDB -> sessionStorage -> Memory).
 */

const DB_NAME = "HosteleazeFaceGalleryDB";
const DB_VERSION = 1;
const STORE_NAME = "biometric_gallery";
const GALLERY_KEY_PREFIX = "active_students_roster";
const SESSION_KEY_PREFIX = "hosteleaze_identifier_gallery_v7";

export function normalizeTenantCacheKey(raw?: string | null): string {
    const cleaned = String(raw || "").trim().toLowerCase();
    if (!cleaned || cleaned === "default") return "default";
    return cleaned === "oist" ? "ogi" : cleaned;
}

/**
 * Resolves the active campus slug/id in the browser so IndexedDB & session caches
 * never mix students across campuses opened in the same browser.
 */
export function getClientTenantKey(): string {
    if (typeof window === "undefined") return "default";
    try {
        const urlTenant = new URLSearchParams(window.location.search).get("tenant");
        if (urlTenant && urlTenant.trim() && urlTenant.trim().toLowerCase() !== "default") {
            return normalizeTenantCacheKey(urlTenant);
        }

        const cookieMatch = document.cookie.match(/(?:^|;\s*)tenant-slug=([^;]+)/);
        if (cookieMatch?.[1]) {
            const cSlug = decodeURIComponent(cookieMatch[1]);
            if (cSlug && cSlug.trim().toLowerCase() !== "default") {
                return normalizeTenantCacheKey(cSlug);
            }
        }

        const host = window.location.hostname.toLowerCase();
        if (host.includes(".localhost")) {
            return normalizeTenantCacheKey(host.split(".localhost")[0]);
        }
        if (host.includes(".hosteleaze.com")) {
            const sub = host.split(".hosteleaze.com")[0];
            if (sub && sub !== "www") return normalizeTenantCacheKey(sub);
        }
        if (host.includes(".railway.app")) {
            const sub = host.split(".railway.app")[0];
            if (sub && !sub.includes("hostelease") && !sub.includes("hosteleaze")) {
                return normalizeTenantCacheKey(sub);
            }
        }
    } catch {}
    return "default";
}

/**
 * Appends explicit `?tenant=<slug>` to client API / EventSource requests when URL
 * or subdomain identifies a campus, preventing cross-tab cookie collisions.
 */
export function withClientTenantParam(path: string, explicitTenant?: string | null): string {
    const key = explicitTenant ? normalizeTenantCacheKey(explicitTenant) : getClientTenantKey();
    if (!key || key === "default") return path;
    const sep = path.includes("?") ? "&" : "?";
    return `${path}${sep}tenant=${encodeURIComponent(key)}`;
}

function getGalleryRecordKey(tenantKey?: string | null): string {
    const resolved = tenantKey ? normalizeTenantCacheKey(tenantKey) : getClientTenantKey();
    return `${GALLERY_KEY_PREFIX}__${resolved}`;
}

function getSessionCacheKey(tenantKey?: string | null): string {
    const resolved = tenantKey ? normalizeTenantCacheKey(tenantKey) : getClientTenantKey();
    return `${SESSION_KEY_PREFIX}__${resolved}`;
}

export interface CachedGalleryRecord {
    id: string;
    students: any[];
    count: number;
    updatedAt: number;
}

/**
 * Open or upgrade the local IndexedDB database
 */
function openGalleryDB(): Promise<IDBDatabase> {
    return new Promise((resolve, reject) => {
        if (typeof window === "undefined" || !window.indexedDB) {
            return reject(new Error("IndexedDB not available"));
        }

        const request = window.indexedDB.open(DB_NAME, DB_VERSION);

        request.onupgradeneeded = (event: IDBVersionChangeEvent) => {
            const db = (event.target as IDBOpenDBRequest).result;
            if (!db.objectStoreNames.contains(STORE_NAME)) {
                db.createObjectStore(STORE_NAME, { keyPath: "id" });
            }
        };

        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error || new Error("Failed to open IndexedDB"));
    });
}

/**
 * Read the permanent gallery from IndexedDB (Runs in < 10ms)
 */
export async function getGalleryFromIndexedDB(tenantKey?: string | null): Promise<any[] | null> {
    const recordKey = getGalleryRecordKey(tenantKey);
    const sessionKey = getSessionCacheKey(tenantKey);
    try {
        const db = await openGalleryDB();
        return new Promise((resolve) => {
            const tx = db.transaction(STORE_NAME, "readonly");
            const store = tx.objectStore(STORE_NAME);
            const req = store.get(recordKey);

            req.onsuccess = () => {
                const record = req.result as CachedGalleryRecord | undefined;
                if (record && Array.isArray(record.students) && record.students.length > 0) {
                    resolve(record.students);
                } else {
                    resolve(null);
                }
            };

            req.onerror = () => resolve(null);
        });
    } catch (err) {
        // Fallback to sessionStorage
        try {
            if (typeof window !== "undefined") {
                const sessionCached = sessionStorage.getItem(sessionKey);
                if (sessionCached) {
                    const parsed = JSON.parse(sessionCached);
                    if (Array.isArray(parsed) && parsed.length > 0) return parsed;
                }
            }
        } catch (_) {}
        return null;
    }
}

/**
 * Save all student descriptors permanently into IndexedDB for a specific tenant.
 * Passing an empty array explicitly clears any stale roster for that tenant.
 */
export async function saveGalleryToIndexedDB(students: any[], tenantKey?: string | null): Promise<boolean> {
    if (!Array.isArray(students)) return false;

    const recordKey = getGalleryRecordKey(tenantKey);
    const sessionKey = getSessionCacheKey(tenantKey);

    // Fast sessionStorage sync only for small rosters (avoids main-thread JSON freeze & 5MB quota errors at 2,000+ students)
    try {
        if (typeof window !== "undefined") {
            if (students.length > 0 && students.length <= 200) {
                sessionStorage.setItem(sessionKey, JSON.stringify(students));
            } else {
                sessionStorage.removeItem(sessionKey);
            }
        }
    } catch (_) {}

    try {
        const db = await openGalleryDB();
        return new Promise((resolve) => {
            const tx = db.transaction(STORE_NAME, "readwrite");
            const store = tx.objectStore(STORE_NAME);

            const record: CachedGalleryRecord = {
                id: recordKey,
                students,
                count: students.length,
                updatedAt: Date.now(),
            };

            const req = store.put(record);
            req.onsuccess = () => resolve(true);
            req.onerror = () => resolve(false);
        });
    } catch (err) {
        console.warn("⚠️ [IndexedDB] Could not write to disk:", err);
        return false;
    }
}

/**
 * Load Biometric Gallery with Instant 0ms Local Cache + Background Server Sync
 */
export async function loadBiometricGalleryWithSync(
    onGalleryLoaded: (students: any[], fromCache: boolean) => void,
    tenantKey?: string | null
): Promise<any[]> {
    let memoryGallery: any[] = [];
    const initialKey = tenantKey ? normalizeTenantCacheKey(tenantKey) : getClientTenantKey();

    // Step 1: Instant load from local IndexedDB for this tenant (0 to 10 milliseconds)
    try {
        const localCached = await getGalleryFromIndexedDB(initialKey);
        if (localCached && localCached.length > 0) {
            memoryGallery = localCached;
            onGalleryLoaded(localCached, true);
        }
    } catch (err) {
        console.warn("IndexedDB read note:", err);
    }

    // Step 2: Auto-download fresh data from server in background
    try {
        const res = await fetch(withClientTenantParam("/api/students/identifier-gallery", initialKey));
        const data = await res.json();

        if (data?.success && Array.isArray(data.students)) {
            const canonicalKey = normalizeTenantCacheKey(data.tenantSlug || data.tenantId || initialKey);
            memoryGallery = data.students;
            // Always propagate server response (including empty [] for newly created campuses)
            onGalleryLoaded(data.students, false);

            saveGalleryToIndexedDB(data.students, canonicalKey).catch(() => {});
            if (initialKey !== canonicalKey && initialKey !== "default") {
                saveGalleryToIndexedDB(data.students, initialKey).catch(() => {});
            }
        }
    } catch (fetchErr) {
        console.warn("⚠️ [GallerySync] Background refresh note (using local cache):", fetchErr);
    }

    return memoryGallery;
}

/**
 * Search locally cached student roster (< 5ms) ranked by exact -> prefix/suffix -> contains match.
 */
export function searchLocalStudents(roster: any[], query: string, limit = 15): any[] {
    const s = String(query || "").trim();
    if (!s || !Array.isArray(roster) || roster.length === 0) return [];
    const lower = s.toLowerCase();

    const exact: any[] = [];
    const prefix: any[] = [];
    const partial: any[] = [];

    for (let i = 0; i < roster.length; i++) {
        const st = roster[i];
        if (!st) continue;

        const name = String(st.name || "").trim();
        const reg = String(st.registrationId || "").trim();
        const erp = String(st.erpInformation || st.erpId || "").trim();
        const idStr = String(st.id || st._id || "").trim();
        const room = String(st.roomNumber || "").trim();

        const nLow = name.toLowerCase();
        const rLow = reg.toLowerCase();
        const eLow = erp.toLowerCase();
        const iLow = idStr.toLowerCase();
        const rmLow = room.toLowerCase();

        const normalized = {
            ...st,
            _id: st._id || st.id,
            id: st.id || st._id,
            erpInformation: erp,
            erpId: st.erpId || erp,
        };

        if (rLow === lower || eLow === lower || iLow === lower || nLow === lower) {
            exact.push(normalized);
        } else if (nLow.startsWith(lower) || rLow.endsWith(lower) || eLow.startsWith(lower)) {
            prefix.push(normalized);
        } else if (
            nLow.includes(lower) ||
            rLow.includes(lower) ||
            eLow.includes(lower) ||
            rmLow === lower
        ) {
            partial.push(normalized);
        }
    }

    return [...exact, ...prefix, ...partial].slice(0, limit);
}

/**
 * Update a single student's in/out status inside local IndexedDB & session cache immediately
 * and notify active GateCameraScanner / GatepassView listeners.
 */
export async function updateLocalStudentStatusInCache(
    studentId: string,
    newStatus: "in" | "out",
    registrationId?: string,
    tenantKey?: string | null
): Promise<void> {
    if (typeof window === "undefined") return;
    const targetId = String(studentId || "").trim();
    const targetReg = String(registrationId || "").trim().toLowerCase();
    if (!targetId && !targetReg) return;
    const resolvedKey = tenantKey ? normalizeTenantCacheKey(tenantKey) : getClientTenantKey();
    const sessionKey = getSessionCacheKey(resolvedKey);

    const patchList = (list: any[]) => {
        let changed = false;
        const next = list.map((st) => {
            const stId = String(st?.id || st?._id || "").trim();
            const stReg = String(st?.registrationId || "").trim().toLowerCase();
            if ((targetId && stId === targetId) || (targetReg && stReg === targetReg)) {
                changed = true;
                return { ...st, studentStatus: newStatus };
            }
            return st;
        });
        return { changed, next };
    };

    try {
        window.dispatchEvent(new CustomEvent("hosteleaze:student_status_updated", {
            detail: { studentId: targetId, newStatus, registrationId },
        }));
    } catch {}

    try {
        const current = await getGalleryFromIndexedDB(resolvedKey);
        if (current && current.length > 0) {
            const { changed, next } = patchList(current);
            if (changed) {
                await saveGalleryToIndexedDB(next, resolvedKey);
                return;
            }
        }
    } catch {}

    try {
        const sessionCached = sessionStorage.getItem(sessionKey);
        if (sessionCached) {
            const parsed = JSON.parse(sessionCached);
            if (Array.isArray(parsed) && parsed.length > 0) {
                const { changed, next } = patchList(parsed);
                if (changed) {
                    sessionStorage.setItem(sessionKey, JSON.stringify(next));
                }
            }
        }
    } catch {}
}
