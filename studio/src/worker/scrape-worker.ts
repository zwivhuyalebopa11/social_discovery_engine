/**
 * Scrape Worker
 * -------------
 * Run this as a separate process alongside your Next.js app:
 *
 *   npx tsx src/worker/scrape-worker.ts
 *
 * In production (Railway / Render / Fly.io), deploy this as
 * a separate "worker" service pointing at the same codebase.
 */

import "dotenv/config";
import { Worker, Job } from "bullmq";
import FirecrawlApp from "@mendable/firecrawl-js";
import { db } from "@/lib/db";
import { queueRedis } from "@/lib/queue-redis";
import { resolveFailedSearch } from "@/lib/failed-searches";
import { indexCreator } from "@/lib/meili-sync";
import {
    normalizeFollowers,
    normalizePlatform,
    normalizeHandle,
} from "@/lib/normalize";
import type { ScrapeJobPayload } from "@/lib/scrape-queue";

const firecrawl = new FirecrawlApp({
    apiKey: process.env.FIRECRAWL_API_KEY!,
});

// ─── Worker ───────────────────────────────────────────────────────────────────

const worker = new Worker<ScrapeJobPayload>(
    "scrape-queue",
    async (job: Job<ScrapeJobPayload>) => {
        const { query, platform, requestedBy, isAuto } = job.data;

        console.log(
            `[Worker] Processing job ${job.id} | query: "${query}" | auto: ${isAuto ?? false}`
        );

        // ── 1. Insert scrape_jobs record as 'running' ──
        let dbJobId: string | null = null;

        try {
            const jobRow = await db.query(
                `INSERT INTO scrape_jobs (source_type, source_url, platform, requested_by, status)
         VALUES ('query', $1, $2, $3, 'running')
         RETURNING id`,
                [
                    `https://www.picuki.com/search/${encodeURIComponent(query)}`,
                    platform ?? null,
                    requestedBy ?? null,
                ]
            );
            dbJobId = jobRow.rows[0].id;
        } catch (err) {
            console.error("[Worker] Failed to create scrape_jobs record:", err);
        }

        // ── 2. Scrape via Firecrawl ──
        const picukiUrl = `https://www.picuki.com/search/${encodeURIComponent(query)}`;

        const extractResponse = await firecrawl.extract({
            urls: [picukiUrl],
            prompt: `
Extract creator profiles relevant to "${query}".
Return: name, handle, platform (Instagram/TikTok/YouTube), profileUrl, followerCount, bio, imageUrl.
`,
            schema: {
                type: "object",
                properties: {
                    creators: {
                        type: "array",
                        items: {
                            type: "object",
                            properties: {
                                name: { type: "string" },
                                handle: { type: "string" },
                                platform: { type: "string" },
                                profileUrl: { type: "string" },
                                followerCount: { type: "string" },
                                bio: { type: "string" },
                                imageUrl: { type: "string" },
                            },
                            required: ["name", "handle", "platform", "profileUrl"],
                        },
                    },
                },
            },
        } as any);

        const extData = extractResponse?.data as any;
        const creators: any[] = extData?.creators ?? [];

        if (creators.length === 0) {
            console.warn(`[Worker] No creators found for query: "${query}"`);
        }

        // ── 3. Upsert creators into Postgres + index into Meilisearch ──
        let savedCount = 0;

        for (const profile of creators) {
            try {
                const handle = normalizeHandle(profile.handle, profile.profileUrl);
                const plt = normalizePlatform(profile.platform, profile.profileUrl);
                const followers = normalizeFollowers(profile.followerCount);

                // Upsert into Postgres
                await db.query(
                    `INSERT INTO creators (
              display_name, handle, platform, profile_url,
              followers, bio, avatar_url, updated_at
            )
            VALUES ($1, $2, $3, $4, $5, $6, $7, NOW())
            ON CONFLICT (handle, platform) DO UPDATE
            SET display_name = EXCLUDED.display_name,
                profile_url  = EXCLUDED.profile_url,
                followers    = EXCLUDED.followers,
                bio          = EXCLUDED.bio,
                avatar_url   = EXCLUDED.avatar_url,
                updated_at   = NOW()`,
                    [
                        profile.name,
                        handle,
                        plt,
                        profile.profileUrl,
                        followers,
                        profile.bio ?? null,
                        profile.imageUrl ?? null,
                    ]
                );

                // ── Fetch the id and index into Meilisearch immediately ──
                const creatorResult = await db.query(
                    `SELECT id FROM creators WHERE handle = $1 AND platform = $2`,
                    [handle, plt]
                );
                const creatorId = creatorResult.rows[0]?.id;

                if (creatorId) {
                    await indexCreator(creatorId).catch((err) =>
                        console.error(`[Worker] Meilisearch index failed for ${handle}:`, err)
                    );
                    console.log(`[Worker] Indexed creator in Meilisearch: ${handle}`);
                }

                savedCount++;
            } catch (err) {
                console.error(`[Worker] Failed to upsert creator "${profile.handle}":`, err);
            }
        }

        console.log(`[Worker] Saved & indexed ${savedCount} creators for query: "${query}"`);

        // ── 4. Save raw scrape result ──
        try {
            await db.query(
                `INSERT INTO raw_scrape_results (query, source_url, raw_data)
         VALUES ($1, $2, $3::jsonb)`,
                [query, picukiUrl, JSON.stringify({ creators })]
            );
        } catch (err) {
            console.error("[Worker] Failed to save raw_scrape_results:", err);
        }

        // ── 5. Resolve the failed search ──
        try {
            await resolveFailedSearch(query);
        } catch (err) {
            console.error("[Worker] Failed to resolve failed search:", err);
        }

        // ── 6. Mark scrape_jobs as completed ──
        if (dbJobId) {
            await db.query(
                `UPDATE scrape_jobs
         SET status = 'completed', finished_at = NOW()
         WHERE id = $1`,
                [dbJobId]
            );
        }

        console.log(`[Worker] ✅ Job ${job.id} completed. Saved ${savedCount} creators.`);
    },

    {
        connection: queueRedis,
        concurrency: 2,
    }
);

// ─── Event listeners ──────────────────────────────────────────────────────────

worker.on("completed", (job) => {
    console.log(`[Worker] ✅ Job ${job.id} completed`);
});

worker.on("failed", async (job, err) => {
    console.error(`[Worker] ❌ Job ${job?.id} failed:`, err.message);

    if (job?.data?.query) {
        try {
            await db.query(
                `UPDATE scrape_jobs
         SET status = 'failed', error_message = $2, finished_at = NOW()
         WHERE source_url LIKE $1 AND status = 'running'`,
                [
                    `%${encodeURIComponent(job.data.query)}%`,
                    err.message,
                ]
            );
        } catch (dbErr) {
            console.error("[Worker] Failed to update scrape_jobs on failure:", dbErr);
        }
    }
});

worker.on("error", (err) => {
    console.error("[Worker] Worker error:", err);
});

console.log("[Worker] 🚀 Scrape worker started. Waiting for jobs...");

// ─── Graceful shutdown ────────────────────────────────────────────────────────

async function shutdown() {
    console.log("[Worker] Shutting down gracefully...");
    await worker.close();
    process.exit(0);
}

process.on("SIGTERM", shutdown);
process.on("SIGINT", shutdown);