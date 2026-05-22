import IORedis from "ioredis";

/**
 * BullMQ requires a persistent TCP Redis connection (ioredis).
 * Upstash only supports database 0 — we strip any db number from
 * the URL and force db: 0 explicitly to avoid the "Selected DB: N"
 * error.
 */

declare global {
    // eslint-disable-next-line no-var
    var __queueRedis__: IORedis | undefined;
}

function createQueueRedis(): IORedis {
    const url = process.env.REDIS_QUEUE_URL;

    if (!url) {
        throw new Error("Missing REDIS_QUEUE_URL environment variable.");
    }

    // Strip any trailing database index from the URL (e.g. rediss://....:6379/22 → rediss://....:6379)
    const cleanUrl = url.replace(/\/\d+$/, "");

    return new IORedis(cleanUrl, {
        maxRetriesPerRequest: null, // Required by BullMQ
        enableReadyCheck: false,
        db: 0,    // Upstash only supports db 0
        tls: cleanUrl.startsWith("rediss://") ? {} : undefined,
    });
}

export const queueRedis =
    global.__queueRedis__ ?? createQueueRedis();

if (process.env.NODE_ENV !== "production") {
    global.__queueRedis__ = queueRedis;
}