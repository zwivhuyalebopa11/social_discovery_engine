import { db } from "@/lib/db";
import { maybeAutoScrape } from "@/lib/scrape-queue";

export type FailedSearch = {
    id: string;
    query: string;
    search_count: number;
    status: "pending" | "scraping" | "resolved";
    last_searched_at: string;
    resolved_at: string | null;
    created_at: string;
};

/**
 * Called whenever a search returns 0 results.
 * Creates a new failed_search row or increments the counter,
 * then notifies all connected admins via SSE.
 */
export async function trackFailedSearch(query: string): Promise<FailedSearch> {
    const result = await db.query(
        `
    INSERT INTO failed_searches (query, search_count, last_searched_at)
    VALUES ($1, 1, NOW())
    ON CONFLICT (query) DO UPDATE
      SET search_count     = failed_searches.search_count + 1,
          last_searched_at = NOW(),
          status = CASE
            WHEN failed_searches.status = 'resolved' THEN 'pending'
            ELSE failed_searches.status
          END
    RETURNING *
    `,
        [query.toLowerCase().trim()]
    );

    const row = result.rows[0] as FailedSearch;

    // ── Notify admins via SSE (fire and forget) ──
    notifyAdmins(row).catch(console.error);

    // ── Auto-scrape if threshold reached ──
    maybeAutoScrape(row.query, row.search_count).catch(console.error);

    return row;
}

/**
 * Calls the internal notify endpoint to broadcast to SSE clients.
 * Uses an internal secret so it can't be triggered externally.
 */
async function notifyAdmins(row: FailedSearch): Promise<void> {
    const secret = process.env.INTERNAL_API_SECRET;
    if (!secret) return;

    const baseUrl =
        process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";

    await fetch(`${baseUrl}/api/admin/notify`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            "x-internal-secret": secret,
        },
        body: JSON.stringify({
            type: "failed_search",
            query: row.query,
            searchCount: row.search_count,
            message: `"${row.query}" searched ${row.search_count} time${row.search_count === 1 ? "" : "s"} with no results.`,
        }),
    });
}

// ── Also broadcast when a scrape completes / fails (called from worker) ──

export async function broadcastScrapeComplete(query: string): Promise<void> {
    const secret = process.env.INTERNAL_API_SECRET;
    if (!secret) return;

    const baseUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";

    await fetch(`${baseUrl}/api/admin/notify`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            "x-internal-secret": secret,
        },
        body: JSON.stringify({
            type: "scrape_complete",
            query,
            message: `Scrape for "${query}" completed successfully.`,
        }),
    });
}

export async function broadcastScrapeFailed(
    query: string,
    error: string
): Promise<void> {
    const secret = process.env.INTERNAL_API_SECRET;
    if (!secret) return;

    const baseUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";

    await fetch(`${baseUrl}/api/admin/notify`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            "x-internal-secret": secret,
        },
        body: JSON.stringify({
            type: "scrape_failed",
            query,
            message: `Scrape for "${query}" failed: ${error}`,
        }),
    });
}

// ── Standard DB helpers ───────────────────────────────────────────────────────

export async function resolveFailedSearch(query: string): Promise<void> {
    await db.query(
        `UPDATE failed_searches
     SET status = 'resolved', resolved_at = NOW()
     WHERE query = $1`,
        [query.toLowerCase().trim()]
    );
}

export async function markFailedSearchScraping(query: string): Promise<void> {
    await db.query(
        `UPDATE failed_searches SET status = 'scraping' WHERE query = $1`,
        [query.toLowerCase().trim()]
    );
}

export async function getFailedSearches(limit = 50): Promise<FailedSearch[]> {
    const result = await db.query(
        `SELECT * FROM failed_searches
     ORDER BY search_count DESC, last_searched_at DESC
     LIMIT $1`,
        [limit]
    );
    return result.rows;
}

export async function getAutoScrapeCandidates(
    threshold = 5
): Promise<FailedSearch[]> {
    const result = await db.query(
        `SELECT * FROM failed_searches
     WHERE search_count >= $1 AND status = 'pending'
     ORDER BY search_count DESC`,
        [threshold]
    );
    return result.rows;
}