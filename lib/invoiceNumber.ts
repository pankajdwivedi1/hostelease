/**
 * Pure helper (safe for both client and server) for generating readable,
 * GST Rule 46-compliant invoice numbers (always <= 16 chars regardless of
 * college name length):
 * Example: HLZ-0001-26-01
 *   - HLZ-0001 : Hosteleaze tenant campusCode
 *   - 26       : Last 2 digits of invoice year (IST)
 *   - 01       : Sequential invoice count for that tenant in that year (01, 02, 03...)
 */
export function formatInvoiceNumber(params: {
  campusCode?: string | null;
  tenantSlug?: string | null;
  tenantName?: string | null;
  date?: string | Date | null;
  sequence?: number;
}): string {
  const campus = String(params.campusCode || "HLZ-0000")
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9-]/g, "");

  const d = params.date ? new Date(params.date) : new Date();
  const validDate = isNaN(d.getTime()) ? new Date() : d;
  const yearFull = validDate.toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" }).slice(0, 4);
  const year = yearFull.slice(-2);

  const seqNum = Math.max(1, Number(params.sequence) || 1);
  const seq = String(seqNum).padStart(2, "0");

  return `${campus}-${year}-${seq}`;
}

export function getISTYear(dateInput?: string | Date | null): string {
  const d = dateInput ? new Date(dateInput) : new Date();
  const validDate = isNaN(d.getTime()) ? new Date() : d;
  return validDate.toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" }).slice(0, 4);
}

/**
 * Counts how many existing invoices belong to the same tenant in the same IST year
 * and returns the next sequence number (1-indexed).
 */
export function getNextTenantInvoiceSequence(
  logs: any[],
  tenant: { tenantId?: string | null; tenantSlug?: string | null; tenantName?: string | null },
  dateInput?: string | Date | null
): number {
  const targetYear = getISTYear(dateInput);
  const tid = String(tenant.tenantId || "");
  const slug = String(tenant.tenantSlug || "").toLowerCase();
  const name = String(tenant.tenantName || "").toLowerCase().trim();

  let count = 0;
  for (const log of logs || []) {
    if (!log) continue;
    const sameTenant =
      (tid && log.tenantId && String(log.tenantId) === tid) ||
      (slug && log.tenantSlug && String(log.tenantSlug).toLowerCase() === slug) ||
      (name && log.tenantName && String(log.tenantName).toLowerCase().trim() === name);
    if (!sameTenant) continue;
    if (getISTYear(log.date || log.createdAt) === targetYear) {
      count += 1;
    }
  }
  return count + 1;
}

/**
 * Computes the 1-indexed sequence position of a specific invoice among that tenant's
 * invoices in the same IST year (chronological oldest -> newest).
 */
export function getExistingInvoiceSequence(
  logs: any[],
  targetLog: any
): number {
  if (!targetLog) return 1;
  const targetYear = getISTYear(targetLog.date || targetLog.createdAt);
  const tid = String(targetLog.tenantId || "");
  const slug = String(targetLog.tenantSlug || "").toLowerCase();
  const name = String(targetLog.tenantName || "").toLowerCase().trim();

  const matching = (logs || [])
    .filter((log) => {
      if (!log) return false;
      const sameTenant =
        (tid && log.tenantId && String(log.tenantId) === tid) ||
        (slug && log.tenantSlug && String(log.tenantSlug).toLowerCase() === slug) ||
        (name && log.tenantName && String(log.tenantName).toLowerCase().trim() === name);
      if (!sameTenant) return false;
      return getISTYear(log.date || log.createdAt) === targetYear;
    })
    .sort((a, b) => new Date(a.date || a.createdAt || 0).getTime() - new Date(b.date || b.createdAt || 0).getTime());

  const idx = matching.findIndex((l) => l.id === targetLog.id);
  return idx >= 0 ? idx + 1 : Math.max(1, matching.length);
}
