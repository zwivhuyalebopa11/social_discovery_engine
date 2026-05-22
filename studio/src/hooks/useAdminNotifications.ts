"use client";

import { useEffect, useCallback } from "react";
import { useToast } from "@/hooks/use-toast";

type NotificationType = "failed_search" | "scrape_complete" | "scrape_failed" | "connected";

type Notification = {
    type: NotificationType;
    query: string;
    searchCount?: number;
    message: string;
    timestamp: string;
};

type Options = {
    // Optional: called on every notification so the page
    // can refresh its data panels
    onNotification?: (n: Notification) => void;
};

/**
 * Connects to the admin SSE stream and shows toast notifications.
 * Use this in the admin dashboard page.
 *
 * Usage:
 *   useAdminNotifications({ onNotification: fetchAdminData });
 */
export function useAdminNotifications({ onNotification }: Options = {}) {
    const { toast } = useToast();

    const handleNotification = useCallback(
        (notification: Notification) => {
            if (notification.type === "connected") return; // silent

            // ── Toast style per type ──
            const toastMap: Record<
                NotificationType,
                { title: string; variant: "default" | "destructive" }
            > = {
                connected: { title: "Connected", variant: "default" },
                failed_search: { title: "🔍 Missing Search", variant: "default" },
                scrape_complete: { title: "✅ Scrape Done", variant: "default" },
                scrape_failed: { title: "❌ Scrape Failed", variant: "destructive" },
            };

            const { title, variant } = toastMap[notification.type] ?? toastMap.connected;

            toast({
                title,
                description: notification.message,
                variant,
            });

            // Let the page know to refresh its panels
            onNotification?.(notification);
        },
        [toast, onNotification]
    );

    useEffect(() => {
        let eventSource: EventSource | null = null;
        let retryTimeout: ReturnType<typeof setTimeout>;
        let retryCount = 0;

        function connect() {
            eventSource = new EventSource("/api/admin/notifications");

            eventSource.onmessage = (e) => {
                try {
                    const notification = JSON.parse(e.data) as Notification;
                    handleNotification(notification);
                    retryCount = 0; // reset backoff on success
                } catch (err) {
                    console.error("[SSE] Failed to parse notification:", err);
                }
            };

            eventSource.onerror = () => {
                eventSource?.close();

                // Exponential backoff: 2s, 4s, 8s … max 30s
                const delay = Math.min(2000 * Math.pow(2, retryCount), 30000);
                retryCount++;

                console.warn(`[SSE] Connection lost. Retrying in ${delay / 1000}s...`);
                retryTimeout = setTimeout(connect, delay);
            };
        }

        connect();

        return () => {
            eventSource?.close();
            clearTimeout(retryTimeout);
        };
    }, [handleNotification]);
}