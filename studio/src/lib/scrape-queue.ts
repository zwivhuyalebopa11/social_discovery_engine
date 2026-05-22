import { Queue } from "bullmq";
import { queueRedis } from "@/lib/queue-redis";

// ─── Job payload shape ────────────────────────────────────────────────────────

export type ScrapeJobPayload = {
    query: string;
    platform?: string | null;
    requestedBy?: string | null;   // user id if admin-triggered
    isAuto?: boolean;              // true if triggered by auto-scrape threshold
};

// ─── Queue ────────────────────────────────────────────────────────────────────

export const scrapeQueue = new Queue<ScrapeJobPayload>("scrape-queue", {
    connection: queueRedis,
    defaultJobOptions: {
        attempts: 3,
        backoff: {
            type: "exponential",
            delay: 5000, // 5s → 10s → 20s
        },
        removeOnComplete: { count: 100 }, // keep last 100 completed jobs
        removeOnFail: { count: 50 }, // keep last 50 failed jobs
    },
});

// ─── Helper: add a scrape job ─────────────────────────────────────────────────

export async function enqueueScrape(
    payload: ScrapeJobPayload
): Promise<string> {
    const job = await scrapeQueue.add("scrape", payload, {
        jobId: `scrape:${payload.query.toLowerCase().replace(/\s+/g, "-")}:${Date.now()}`,
    });

    console.log(`[Queue] Enqueued scrape job ${job.id} for query: "${payload.query}"`);
    return job.id!;
}

// ─── Helper: auto-scrape if threshold reached ─────────────────────────────────

export async function maybeAutoScrape(
    query: string,
    searchCount: number
): Promise<void> {
    const THRESHOLD = 5;

    if (searchCount < THRESHOLD) return;

    // Check if there's already an active job for this query
    const waiting = await scrapeQueue.getWaiting();
    const active = await scrapeQueue.getActive();

    const alreadyQueued = [...waiting, ...active].some(
        (job) => job.data.query.toLowerCase() === query.toLowerCase()
    );

    if (alreadyQueued) {
        console.log(`[Queue] Auto-scrape skipped — job already queued for: "${query}"`);
        return;
    }

    await enqueueScrape({ query, isAuto: true });
    console.log(`[Queue] Auto-scrape triggered for: "${query}" (searched ${searchCount} times)`);
}