export const dynamic = "force-dynamic";

import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { calculateSubscriptionPlanAmount, resolveTenantPaymentConfig } from "@/lib/subscriptionPricing";
import Razorpay from "razorpay";

export async function POST(request: NextRequest) {
    try {
        const body = await request.json();
        const { tenantId } = body;

        if (!tenantId) {
            return NextResponse.json({ success: false, error: "Missing tenantId" }, { status: 400 });
        }

        const [tenant, countRow, settings] = await Promise.all([
            prisma.tenant.findUnique({ where: { id: tenantId }, select: { name: true } }).catch(() => null),
            prisma.student.count({ where: { tenantId } }).catch(() => 0),
            resolveTenantPaymentConfig(tenantId),
        ]);
        const tenantName = tenant?.name || "University";
        const studentCount = countRow || 0;

        if (!settings || !settings.enableRazorpay || !settings.razorpayKeyId || !settings.razorpayKeySecret) {
            return NextResponse.json({ success: false, error: "Razorpay is not fully configured" }, { status: 400 });
        }

        const months = Number(body.months) || 3;
        const {
            billableStudents,
            grossBase: baseAmount,
            discountPercent,
            finalAmount,
        } = calculateSubscriptionPlanAmount({
            billableStudents: studentCount,
            months,
            paymentSettings: settings,
        });

        const razorpay = new Razorpay({
            key_id: String(settings.razorpayKeyId).trim(),
            key_secret: String(settings.razorpayKeySecret).trim(),
        });

        const options = {
            amount: finalAmount * 100, // Amount in paise
            currency: "INR",
            receipt: `rcpt_${tenantId.substring(0, 8)}_${Date.now().toString().slice(-6)}`,
            notes: {
                tenantId,
                tenantName,
                months,
                billableStudents,
                discountPercent
            }
        };

        const order = await razorpay.orders.create(options);

        return NextResponse.json({
            success: true,
            orderId: order.id,
            amount: order.amount,
            currency: order.currency,
            keyId: settings.razorpayKeyId,
            tenantName,
            finalAmount,
            baseAmount,
            discountPercent
        });
    } catch (error: any) {
        console.error("Razorpay Order Creation Error:", error);
        return NextResponse.json({ success: false, error: error.message || "Failed to create order" }, { status: 500 });
    }
}
