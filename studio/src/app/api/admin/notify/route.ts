import { NextRequest, NextResponse } from "next/server";
import { broadcast } from "@/lib/notification-store";

/**
 * POST /api/admin/notify
 *
 * Internal route — called from trackFailedSearch() on the server.
 * Broadcasts the event to all connected admin SSE clients.
 *
 * Protected by INTERNAL_API_SECRET so it can't be called from outside.
 */
export async function POST(req: NextRequest) {
    const secret = req.headers.get("x-internal-secret");

    if (secret !== process.env.INTERNAL_API_SECRET) {
        return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const body = await req.json();

    broadcast({
        type: body.type ?? "failed_search",
        query: body.query,
        searchCount: body.searchCount,
        message: body.message,
        timestamp: new Date().toISOString(),
    });

    return NextResponse.json({ success: true });
}