/**
 * Per-tenant in-memory WiFi whitelist cache shared between `/api/check-network`
 * reads and `/api/admin/settings` writes within the Node process.
 */

interface WhitelistCacheEntry {
  whitelist: any[];
  expires: number;
}

const WHITELIST_CACHE_TTL = 60 * 1000;

const globalForWifiCache = globalThis as unknown as {
  __hosteleazeTenantWhitelistCache?: Map<string, WhitelistCacheEntry>;
};

const tenantWhitelistCache =
  globalForWifiCache.__hosteleazeTenantWhitelistCache ??
  new Map<string, WhitelistCacheEntry>();

globalForWifiCache.__hosteleazeTenantWhitelistCache = tenantWhitelistCache;

export function getCachedTenantWhitelist(tenantId: string): any[] | null {
  const entry = tenantWhitelistCache.get(tenantId);
  if (!entry) return null;
  if (entry.expires <= Date.now()) {
    tenantWhitelistCache.delete(tenantId);
    return null;
  }
  return entry.whitelist;
}

export function setCachedTenantWhitelist(tenantId: string, whitelist: any[]): void {
  tenantWhitelistCache.set(tenantId, {
    whitelist,
    expires: Date.now() + WHITELIST_CACHE_TTL,
  });
}

export function invalidateTenantWhitelistCache(tenantId?: string | null): void {
  if (!tenantId) {
    tenantWhitelistCache.clear();
    return;
  }
  tenantWhitelistCache.delete(tenantId);
}
