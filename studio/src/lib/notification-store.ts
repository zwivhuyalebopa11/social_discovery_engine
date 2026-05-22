/**
 * Notification Store
 * ------------------
 * Holds active SSE connections from admin browsers.
 * When a failed search happens, we push an event to all
 * connected admins instantly.
 *
 * This lives in-memory — works perfectly for a single
 * server deployment (Railway, Render, Fly.io single instance).
 *
 * For multi-instance deployments later, replace with
 * Redis pub/sub (Upstash supports this).
 */

type NotificationClient = {
    id: string;
    controller: ReadableStreamDefaultController;
};

type Notification = {
    type: "failed_search" | "scrape_complete" | "scrape_failed";
    query: string;
    searchCount?: number;
    message: string;
    timestamp: string;
};

// Global set of connected admin SSE clients
declare global {
    // eslint-disable-next-line no-var
    var __notificationClients__: Set<NotificationClient> | undefined;
}

export const notificationClients: Set<NotificationClient> =
    global.__notificationClients__ ?? new Set();

if (process.env.NODE_ENV !== "production") {
    global.__notificationClients__ = notificationClients;
}

/**
 * Adds a new SSE client connection.
 */
export function addClient(client: NotificationClient): void {
    notificationClients.add(client);
    console.log(
        `[SSE] Admin connected. Total clients: ${notificationClients.size}`
    );
}

/**
 * Removes a disconnected SSE client.
 */
export function removeClient(clientId: string): void {
    for (const client of notificationClients) {
        if (client.id === clientId) {
            notificationClients.delete(client);
            break;
        }
    }
    console.log(
        `[SSE] Admin disconnected. Total clients: ${notificationClients.size}`
    );
}

/**
 * Broadcasts a notification to ALL connected admin clients.
 */
export function broadcast(notification: Notification): void {
    if (notificationClients.size === 0) return;

    const data = `data: ${JSON.stringify(notification)}\n\n`;

    for (const client of notificationClients) {
        try {
            client.controller.enqueue(new TextEncoder().encode(data));
        } catch (err) {
            // Client disconnected mid-stream — clean it up
            console.warn(`[SSE] Failed to send to client ${client.id}, removing.`);
            notificationClients.delete(client);
        }
    }

    console.log(
        `[SSE] Broadcast "${notification.type}" to ${notificationClients.size} admin(s)`
    );
}