import { NextRequest, NextResponse } from "next/server";
import { findCreators, parseSearchInput } from "@/lib/search";
import { trackFailedSearch } from "@/lib/failed-searches";
import { searchAndScrapeCreators } from "@/lib/live-scrape";

/**
 * POST /api/search
 * Body: { query: string, filters?: { platform, niche, audienceSize, engagementRate } }
 *
 * Flow:
 *  1. Parse query into structured filters
 *  2. Check Redis cache → Meilisearch → Postgres
 *  3. If zero results → live scrape via Firecrawl → normalize → save → return
 *  4. Track failed searches for admin dashboard
 */
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { query, filters: extraFilters } = body;

    if (!query?.trim()) {
      return NextResponse.json(
        { error: "query is required" },
        { status: 400 }
      );
    }

    // ── 1. Parse query into filters ──
    const filters = parseSearchInput(query);

    // Merge in any explicit filters from the UI (platform, niche etc)
    if (extraFilters?.platform) filters.platform = extraFilters.platform;
    if (extraFilters?.niche) filters.query = extraFilters.niche;
    if (extraFilters?.engagementRate) filters.minEngagementRate = parseEngagementRate(extraFilters.engagementRate);
    if (extraFilters?.audienceSize) Object.assign(filters, parseAudienceSize(extraFilters.audienceSize));

    // ── 2. Search existing data (Redis → Meilisearch → Postgres) ──
    const searchResponse = await findCreators(filters);

    if (searchResponse.data.length > 0) {
      return NextResponse.json({
        source: searchResponse.source,
        data: searchResponse.data,
      });
    }

    // ── 3. Zero results → live scrape and return fresh data ──
    console.log(`[Search API] No results for "${query}" — starting live scrape`);

    const scraped = await searchAndScrapeCreators(query);

    if (scraped.length > 0) {
      return NextResponse.json({
        source: "live_scrape",
        data: scraped,
      });
    }

    // ── 4. Still nothing — track as failed search ──
    await trackFailedSearch(query);

    return NextResponse.json({
      source: "none",
      data: [],
    });
  } catch (err) {
    console.error("[Search API] Error:", err);
    return NextResponse.json(
      { error: "Search failed. Please try again." },
      { status: 500 }
    );
  }
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function parseEngagementRate(value: string): number | undefined {
  const map: Record<string, number> = {
    "1-3": 1,
    "3-5": 3,
    "5-10": 5,
    "10-20": 10,
    "20+": 20,
  };
  return map[value];
}

function parseAudienceSize(value: string): { minFollowers?: number; maxFollowers?: number } {
  const map: Record<string, { minFollowers?: number; maxFollowers?: number }> = {
    "10k-50k": { minFollowers: 10000, maxFollowers: 50000 },
    "50k-100k": { minFollowers: 50000, maxFollowers: 100000 },
    "100k-500k": { minFollowers: 100000, maxFollowers: 500000 },
    "500k-1m": { minFollowers: 500000, maxFollowers: 1000000 },
    "1m+": { minFollowers: 1000000 },
  };
  return map[value] ?? {};
}