import { prisma } from "./prisma";

export interface CustomCampusPricing {
  enabled: boolean;
  pricePerStudentPerMonth?: number | null;
  discount1Month?: number | null;
  discount3Month?: number | null;
  discount6Month?: number | null;
  discount12Month?: number | null;
}

export const DEFAULT_GLOBAL_PAYMENT_SETTINGS = {
  bankName: "PNB Bank",
  accountName: "DR. PANKAJ DWIVEDI",
  accountNumber: "06102413001048",
  ifsc: "PUNB0061010",
  upiId: "pankaj86.dwivedi-1@okicici",
  enableRazorpay: true,
  razorpayKeyId: "rzp_live_TAKnbp18wnY8Mu",
  razorpayKeySecret: "KEXn7SaynyjQ0uQhIlscY1Sc",
  pricePerStudentPerMonth: 25,
  discount1Month: 10,
  discount3Month: 20,
  discount6Month: 30,
  discount12Month: 40,
  bankTransferDiscount: 3,
  supportWhatsappNumber: "8269418956",
  customQrCodeUrl: "",
  enforceMandatoryPush: false,
};

function toValidNumber(val: unknown): number | null {
  if (val === null || val === undefined || val === "") return null;
  const num = Number(val);
  return Number.isFinite(num) ? num : null;
}

function clampDiscount(val: unknown): number | null {
  const num = toValidNumber(val);
  if (num === null) return null;
  return Math.max(0, Math.min(100, num));
}

export function sanitizeCustomPricingPayload(input: any): CustomCampusPricing | undefined {
  if (!input || typeof input !== "object") return undefined;
  const enabled = Boolean(input.enabled);
  const price = toValidNumber(input.pricePerStudentPerMonth);
  return {
    enabled,
    pricePerStudentPerMonth: price !== null && price > 0 ? price : null,
    discount1Month: clampDiscount(input.discount1Month),
    discount3Month: clampDiscount(input.discount3Month),
    discount6Month: clampDiscount(input.discount6Month),
    discount12Month: clampDiscount(input.discount12Month),
  };
}

/**
 * Pure helper that layers optional campus-specific pricing overrides on top of
 * preloaded global `boss_payment_config` settings.
 */
export function buildEffectiveTenantPaymentConfig(
  globalRowSettings?: any,
  bankDetails?: any
) {
  const globalSettings: any =
    globalRowSettings && typeof globalRowSettings === "object"
      ? { ...DEFAULT_GLOBAL_PAYMENT_SETTINGS, ...globalRowSettings }
      : { ...DEFAULT_GLOBAL_PAYMENT_SETTINGS };

  const customPricing = sanitizeCustomPricingPayload(bankDetails?.customPricing);
  if (customPricing?.enabled) {
    return {
      ...globalSettings,
      pricePerStudentPerMonth:
        customPricing.pricePerStudentPerMonth ?? globalSettings.pricePerStudentPerMonth,
      discount1Month: customPricing.discount1Month ?? globalSettings.discount1Month,
      discount3Month: customPricing.discount3Month ?? globalSettings.discount3Month,
      discount6Month: customPricing.discount6Month ?? globalSettings.discount6Month,
      discount12Month: customPricing.discount12Month ?? globalSettings.discount12Month,
      isCustomPricing: true,
      customPricing,
    };
  }

  return {
    ...globalSettings,
    isCustomPricing: false,
    customPricing: customPricing || null,
  };
}

/**
 * Resolves effective billing settings for a tenant by layering optional campus-specific
 * pricing overrides on top of the global `boss_payment_config` defaults.
 */
export async function resolveTenantPaymentConfig(
  tenantId?: string | null,
  preloadedBankDetails?: any
) {
  let globalRowSettings: any = null;
  try {
    const row = await prisma.platformSetting.findUnique({
      where: { id: "boss_payment_config" },
    });
    if (row?.settings && typeof row.settings === "object") {
      globalRowSettings = row.settings;
    }
  } catch (err: any) {
    console.warn("Failed to load global boss_payment_config:", err?.message);
  }

  let bankDetails = preloadedBankDetails;
  if (!bankDetails && tenantId) {
    try {
      const adminSettings = await prisma.adminSettings.findFirst({
        where: { tenantId },
        select: { universityBankDetails: true },
      });
      bankDetails = (adminSettings?.universityBankDetails as any) || {};
    } catch (err: any) {
      console.warn("Failed to load tenant adminSettings for pricing:", err?.message);
    }
  }

  return buildEffectiveTenantPaymentConfig(globalRowSettings, bankDetails);
}

export function calculateSubscriptionPlanAmount(opts: {
  billableStudents: number;
  months: number;
  paymentSettings: any;
  includeBankDiscount?: boolean;
}) {
  const billableStudents = Math.max(1, Number(opts.billableStudents) || 1);
  const months = Math.max(1, Number(opts.months) || 1);
  const settings = opts.paymentSettings || DEFAULT_GLOBAL_PAYMENT_SETTINGS;

  const pricePerMonth = Math.max(
    1,
    Number(settings.pricePerStudentPerMonth) || DEFAULT_GLOBAL_PAYMENT_SETTINGS.pricePerStudentPerMonth
  );

  let baseDiscountPercent = 0;
  if (months === 1) {
    baseDiscountPercent = Number(settings.discount1Month ?? DEFAULT_GLOBAL_PAYMENT_SETTINGS.discount1Month);
  } else if (months === 3) {
    baseDiscountPercent = Number(settings.discount3Month ?? DEFAULT_GLOBAL_PAYMENT_SETTINGS.discount3Month);
  } else if (months === 6) {
    baseDiscountPercent = Number(settings.discount6Month ?? DEFAULT_GLOBAL_PAYMENT_SETTINGS.discount6Month);
  } else {
    baseDiscountPercent = Number(settings.discount12Month ?? DEFAULT_GLOBAL_PAYMENT_SETTINGS.discount12Month);
  }

  const bankIncentive = opts.includeBankDiscount ? Number(settings.bankTransferDiscount ?? 3) : 0;
  const discountPercent = Math.max(0, Math.min(100, baseDiscountPercent + bankIncentive));
  const grossBase = billableStudents * pricePerMonth * months;
  const discountAmount = Math.round(grossBase * (discountPercent / 100));
  const finalAmount = Math.max(1, grossBase - discountAmount);

  return {
    billableStudents,
    months,
    pricePerMonth,
    grossBase,
    baseDiscountPercent,
    discountPercent,
    discountAmount,
    finalAmount,
  };
}
