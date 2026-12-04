import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/dbAdapter";
import { getAuthSession, isPrivilegedSession, unauthorizedJson } from "@/lib/authSession";

export const dynamic = "force-dynamic";

// GET - Fetch all hostels strictly for the active tenant
export async function GET(request: NextRequest) {
    try {
        const hostels = await db.hostels.getAll();
        const sanitizedHostels = (hostels || []).map(({ wardenPassword, ...h }: any) => h);
        return NextResponse.json({ hostels: sanitizedHostels }, { status: 200 });
    } catch (error: any) {
        console.warn("⚠️ [API/hostels] Could not fetch hostels for tenant:", error.message);
        return NextResponse.json({ hostels: [] }, { status: 200 });
    }
}

// POST - Create a new hostel
export async function POST(request: NextRequest) {
    try {
        if (!isPrivilegedSession(getAuthSession(request))) {
            return unauthorizedJson("Administrator access required", 403);
        }

        const body = await request.json();
        const { name } = body;

        if (!name || !name.trim()) {
            return NextResponse.json(
                { error: "Hostel name is required" },
                { status: 400 }
            );
        }

        const formattedName = name.trim().toUpperCase();
        const existingHostel = await db.hostels.findOne({ name: formattedName });
        if (existingHostel) {
            return NextResponse.json(
                { error: "Hostel with this name already exists" },
                { status: 409 }
            );
        }

        const hostel = await db.hostels.create({ name: formattedName });

        return NextResponse.json(
            { success: true, hostel },
            { status: 201 }
        );
    } catch (error: any) {
        console.error("❌ [API/hostels] Error creating hostel:", error);
        return NextResponse.json(
            { error: error.message || "Failed to create hostel" },
            { status: 500 }
        );
    }
}
