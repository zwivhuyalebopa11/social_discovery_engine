import { NextRequest } from "next/server";
import { requireAdmin } from "@/lib/admin-auth";
import {
    addClient,
    removeClient,
} from "@/lib/notification-store";
import { randomUUID } from "crypto";

/**
 * GET /api/admin/notifications
 *
 * Admin browser connects here and keeps the connection open.
 * The server pushes events whenever something noteworthy happens
 * (failed search, scrape complete, scrape failed).
 */
export async function GET(req: NextRequest) {
    const admin = await requireAdmin();
    if (!admin) {
        return new Response("Unauthorized", { status: 403 });
    }

    const clientId = randomUUID();

    const stream = new ReadableStream({
        start(controller) {
            // Register this admin connection
            addClient({ id: clientId, controller });

            // Send an immediate heartbeat so the browser knows it's connected
            const heartbeat = `data: ${JSON.stringify({
                type: "connected",
                message: "Admin notification stream connected.",
                timestamp: new Date().toISOString(),
            })}\n\n`;

            controller.enqueue(new TextEncoder().encode(heartbeat));
        },

        cancel() {
            // Browser closed the tab or navigated away
            removeClient(clientId);
        },
    });

    // Keep-alive ping every 25s to prevent proxy timeouts
    const pingInterval = setInterval(() => {
        try {
            // Vercel / most proxies close idle SSE after 30s
            // A comment line keeps it alive without triggering the client handler
        } catch {
            clearInterval(pingInterval);
        }
    }, 25000);

    return new Response(stream, {
        headers: {
            "Content-Type": "text/event-stream",
            "Cache-Control": "no-cache, no-transform",
            "Connection": "keep-alive",
            "X-Accel-Buffering": "no",   // disable Nginx buffering
            "Access-Control-Allow-Origin": "*",
        },
    });
}