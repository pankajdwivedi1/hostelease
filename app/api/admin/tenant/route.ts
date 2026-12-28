import { NextRequest, NextResponse } from "next/server";
import { getTenantFromRequest } from "@/lib/tenant";
import { db } from "@/lib/dbAdapter";
import { prisma } from "@/lib/prisma";
import { getAuthSession, isPrivilegedSession, unauthorizedJson } from "@/lib/authSession";
import { uploadDataUrlToR2IfNeeded } from "@/lib/r2Storage";

export const dynamic = "force-dynamic";

/**
 * GET - Fetch current tenant configuration for administration
 */
export async function GET(request: NextRequest) {
    try {
        const tenant = await getTenantFromRequest();
        if (!tenant) {
            return NextResponse.json({ success: false, error: "Tenant not found" }, { status: 404 });
        }

        // Also fetch institution details from admin_settings
        let settings: any = null;
        try {
            settings = await db.settings.get();
        } catch (e) {}

        const instConfig = settings?.universityBankDetails || settings?.university_bank_details || {};
        const isOgi = tenant.slug === "ogi";

        return NextResponse.json({
            success: true,
            tenant: {
                name: tenant.name || (isOgi ? "Oriental Group of Institutes (OGI)" : ""),
                logo: tenant.logoUrl || tenant.logo || "",
                primaryColor: tenant.primaryColor || tenant.primary_color || "#3b82f6",
                secondaryColor: tenant.secondaryColor || tenant.secondary_color || "#1e40af",
                slug: tenant.slug,
                campusCode: (tenant as any).campusCode || null,
                address: instConfig.address || tenant.address || (isOgi ? "Oriental Campus, Raisen Road, Bhopal, MP - 462021" : ""),
                email: instConfig.email || tenant.email || tenant.adminEmail || tenant.admin_email || (isOgi ? "info@oriental.ac.in" : ""),
                phone: instConfig.phone || tenant.phone || (isOgi ? "+91 9981414729 / 0755-2529015" : ""),
                gstin: instConfig.gstin || tenant.gstin || "",
                contactName: instConfig.contactName || instConfig.coordinatorName || (isOgi ? "Dr Pankaj Dwivedi" : ""),
                contactPhone: instConfig.contactPhone || instConfig.coordinatorPhone || (isOgi ? "7974704918" : "")
            }
        });
    } catch (error: any) {
        console.error("Error fetching tenant config:", error);
        return NextResponse.json({ success: false, error: error.message }, { status: 500 });
    }
}

/**
 * POST - Update tenant configuration
 */
export async function POST(request: NextRequest) {
    try {
        const session = getAuthSession(request);
        if (!isPrivilegedSession(session)) {
            return unauthorizedJson("Administrator access required", 403);
        }

        const tenant = await getTenantFromRequest();
        if (!tenant) {
            return NextResponse.json({ success: false, error: "Tenant not found" }, { status: 404 });
        }

        const body = await request.json();
        const { name, logo, primaryColor, secondaryColor, address, email, phone, gstin, contactName, contactPhone } = body;

        const tenantId = tenant._id || tenant.id;

        const prismaData: any = {};
        if (name) prismaData.name = name;
        if (logo !== undefined) {
            const slugClean = String(tenant.slug || tenantId || "tenant").toLowerCase().replace(/[^a-z0-9-]/g, "");
            prismaData.logoUrl = await uploadDataUrlToR2IfNeeded(logo, `tenants/${slugClean}/branding/logo`);
        }
        if (primaryColor) prismaData.primaryColor = primaryColor;
        if (secondaryColor) prismaData.secondaryColor = secondaryColor;

        if (tenantId) {
            try {
                await prisma.tenant.update({
                    where: { id: tenantId },
                    data: prismaData
                });
            } catch (pErr: any) {
                console.warn("Prisma tenant update notice:", pErr?.message);
            }
        }

        // Save detailed institution info into existing universityBankDetails column of admin_settings
        const existingSettings = await db.settings.get();
        const existingBank = existingSettings?.universityBankDetails || existingSettings?.university_bank_details || {};
        const updatedBankDetails = {
            ...existingBank,
            address: address !== undefined ? address : (existingBank.address || ""),
            email: email !== undefined ? email : (existingBank.email || ""),
            phone: phone !== undefined ? phone : (existingBank.phone || ""),
            gstin: gstin !== undefined ? gstin : (existingBank.gstin || ""),
            contactName: contactName !== undefined ? contactName : (existingBank.contactName || ""),
            contactPhone: contactPhone !== undefined ? contactPhone : (existingBank.contactPhone || "")
        };

        await db.settings.update({
            universityBankDetails: updatedBankDetails,
            university_bank_details: updatedBankDetails
        });

        return NextResponse.json({ success: true, message: "Tenant configuration updated successfully" });
    } catch (error: any) {
        console.error("Error updating tenant config:", error);
        return NextResponse.json({ success: false, error: error.message }, { status: 500 });
    }
}
