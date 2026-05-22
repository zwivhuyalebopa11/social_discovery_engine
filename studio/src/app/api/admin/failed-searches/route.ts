import { NextRequest, NextResponse } from "next/server";
import { getFailedSearches, resolveFailedSearch } from "@/lib/failed-searches";
import { getUserById } from "@/server/users";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth-options";

// Protect all admin routes
async function requireAdmin() {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
        return null;
    }
    const user = await getUserById(session.user.id);
    if (!user || user.role !== "admin") {
        return null;
    }
    return user;
}

// GET /api/admin/failed-searches
// Returns all failed searches ordered by search_count desc
export async function GET(req: NextRequest) {
    const admin = await requireAdmin();
    if (!admin) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
    }

    const { searchParams } = new URL(req.url);
    const limit = Number(searchParams.get("limit") ?? "50");

    const data = await getFailedSearches(limit);

    return NextResponse.json({ data });
}

// PATCH /api/admin/failed-searches
// Manually resolve a failed search (admin clicked "Mark Resolved")
export async function PATCH(req: NextRequest) {
    const admin = await requireAdmin();
    if (!admin) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
    }

    const body = await req.json();
    const { query } = body;

    if (!query) {
        return NextResponse.json({ error: "query is required" }, { status: 400 });
    }

    await resolveFailedSearch(query);

    return NextResponse.json({ success: true });
}