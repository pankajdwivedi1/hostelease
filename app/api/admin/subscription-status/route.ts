import { NextRequest, NextResponse } from "next/server";
import { getCurrentTenantId, getSubscriptionStatus } from "@/lib/tenant";
import { resolveTenantPaymentConfig } from "@/lib/subscriptionPricing";

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
    try {
        const [status, currentTenantId] = await Promise.all([
            getSubscriptionStatus(),
            getCurrentTenantId().catch(() => null),
        ]);

        const paymentSettings = await resolveTenantPaymentConfig(currentTenantId);

        // Security: NEVER send the Razorpay Secret Key to the client
        const safePaymentSettings = { ...paymentSettings };
        delete safePaymentSettings.razorpayKeySecret;

        if (!status) {
            const res = NextResponse.json({ success: true, isDefault: true, paymentSettings: safePaymentSettings }, {
                headers: { "Cache-Control": "no-store, max-age=0" }
            });
            res.cookies.set('tenant-expired', 'false', { path: '/', maxAge: 60 * 60 * 24 * 7, sameSite: 'lax' });
            return res;
        }

        const res = NextResponse.json({ success: true, ...status, paymentSettings: safePaymentSettings }, {
            headers: { "Cache-Control": "no-store, max-age=0" }
        });
        res.cookies.set('tenant-expired', status.isExpired ? 'true' : 'false', {
            path: '/',
            maxAge: 60 * 60 * 24 * 7,
            sameSite: 'lax'
        });
        return res;
    } catch (error: any) {
        console.error("Subscription status error:", error);
        return NextResponse.json({ success: false, error: error.message }, { status: 500 });
    }
}
