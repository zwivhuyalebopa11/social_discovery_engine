import { NextRequest, NextResponse } from "next/server";
import { markFailedSearchScraping } from "@/lib/failed-searches";
import { enqueueScrape } from "@/lib/scrape-queue";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth-options";
import { getUserById } from "@/server/users";

async function requireAdmin() {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) return null;
    const user = await getUserById(session.user.id);
    if (!user || user.role !== "admin") return null;
    return user;
}

// POST /api/admin/scrape
// Body: { query: string, platform?: string }
export async function POST(req: NextRequest) {
    const admin = await requireAdmin();
    if (!admin) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
    }

    const body = await req.json();
    const { query, platform } = body;

    if (!query) {
        return NextResponse.json({ error: "query is required" }, { status: 400 });
    }

    // Mark the failed search as 'scraping' so the UI reflects it instantly
    await markFailedSearchScraping(query);

    // Push to BullMQ — the worker picks this up in the background
    const jobId = await enqueueScrape({
        query,
        platform: platform ?? null,
        requestedBy: admin.id,
        isAuto: false,
    });

    return NextResponse.json({ success: true, jobId });
}