import FirecrawlApp from "@mendable/firecrawl-js";
import { db } from "@/lib/db";
import { indexCreator } from "@/lib/meili-sync";
import {
    normalizeFollowers,
    normalizePlatform,
    normalizeHandle,
} from "@/lib/normalize";
import { setJsonCache, buildCreatorSearchKey } from "@/lib/cache";

const firecrawl = new FirecrawlApp({
    apiKey: process.env.FIRECRAWL_API_KEY!,
});

export type NormalizedCreator = {
    creatorId: string;
    displayName: string;
    handle: string;
    platform: string;
    profileUrl: string | null;
    avatarUrl: string | null;
    bio: string | null;
    primaryNiche: string | null;
    location: string | null;
    followers: number;
    engagementRate: number | null;
    avgViews: number | null;
};

/**
 * Scrapes Picuki/web for creators matching the query,
 * normalizes the data, saves to Postgres + Meilisearch,
 * and returns the normalized list ready for the UI.
 *
 * Called when search returns zero results — so users
 * always get live data on first search.
 */
export async function searchAndScrapeCreators(
    query: string
): Promise<NormalizedCreator[]> {
    const picukiUrl = `https://www.picuki.com/search/${encodeURIComponent(query)}`;

    console.log(`[LiveScrape] Scraping for: "${query}"`);

    let rawCreators: any[] = [];

    try {
        const extractResponse = await firecrawl.extract({
            urls: [picukiUrl],
            prompt: `
Extract all creator/influencer profiles relevant to "${query}".
For each creator return:
  name, handle, platform (Instagram/TikTok/YouTube/X),
  profileUrl, followerCount, bio, imageUrl, location, niche.
Focus on South African creators where possible.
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
                                location: { type: "string" },
                                niche: { type: "string" },
                            },
                            required: ["name", "handle", "platform", "profileUrl"],
                        },
                    },
                },
            },
        } as any);

        const extData = extractResponse?.data as any;
        rawCreators = extData?.creators ?? [];

        // Fallback to web search if extract returned nothing
        if (rawCreators.length === 0) {
            console.log(`[LiveScrape] Extract returned nothing — trying web search fallback`);

            const searchRes = await firecrawl.search(
                `"${query}" South Africa influencer creator instagram tiktok`
            );

            const searchData = searchRes as any;
            const webResults = searchData?.data ?? searchData?.web ?? [];

            if (Array.isArray(webResults)) {
                rawCreators = webResults.map((item: any) => ({
                    name: item.title?.replace(/\|.*/, "").trim() || query,
                    handle: item.url?.split("/").filter(Boolean).pop() || "",
                    platform: item.url?.includes("tiktok")
                        ? "TikTok"
                        : item.url?.includes("youtube")
                            ? "YouTube"
                            : "Instagram",
                    profileUrl: item.url || "",
                    bio: item.description?.slice(0, 200) || null,
                    imageUrl: null,
                    location: null,
                    niche: null,
                }));
            }
        }
    } catch (err) {
        console.error("[LiveScrape] Firecrawl error:", err);
        return [];
    }

    if (rawCreators.length === 0) {
        console.log(`[LiveScrape] No creators found for: "${query}"`);
        return [];
    }

    // ── Normalize + save each creator ──
    const results: NormalizedCreator[] = [];

    for (const raw of rawCreators) {
        try {
            const handle = normalizeHandle(raw.handle, raw.profileUrl);
            const platform = normalizePlatform(raw.platform, raw.profileUrl);
            const followers = normalizeFollowers(raw.followerCount);

            // Upsert into Postgres
            const upsertResult = await db.query(
                `INSERT INTO creators (
            display_name, handle, platform, profile_url,
            followers, bio, avatar_url, location, niche,
            updated_at
          )
          VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, NOW())
          ON CONFLICT (handle, platform) DO UPDATE
          SET display_name = EXCLUDED.display_name,
              profile_url  = EXCLUDED.profile_url,
              followers    = EXCLUDED.followers,
              bio          = EXCLUDED.bio,
              avatar_url   = EXCLUDED.avatar_url,
              location     = COALESCE(EXCLUDED.location, creators.location),
              niche        = COALESCE(EXCLUDED.niche, creators.niche),
              updated_at   = NOW()
          RETURNING id`,
                [
                    raw.name,
                    handle,
                    platform,
                    raw.profileUrl ?? null,
                    followers,
                    raw.bio ?? null,
                    raw.imageUrl ?? null,
                    raw.location ?? null,
                    raw.niche ?? null,
                ]
            );

            const creatorId = upsertResult.rows[0]?.id;

            // Index into Meilisearch immediately
            if (creatorId) {
                await indexCreator(creatorId).catch((err) =>
                    console.error(`[LiveScrape] Meilisearch index failed for ${handle}:`, err)
                );
            }

            results.push({
                creatorId: creatorId ?? "",
                displayName: raw.name,
                handle,
                platform,
                profileUrl: raw.profileUrl ?? null,
                avatarUrl: raw.imageUrl ?? null,
                bio: raw.bio ?? null,
                primaryNiche: raw.niche ?? null,
                location: raw.location ?? null,
                followers,
                engagementRate: null,
                avgViews: null,
            });
        } catch (err) {
            console.error(`[LiveScrape] Failed to save creator "${raw.handle}":`, err);
        }
    }

    // Cache results for 5 minutes so repeat searches are instant
    try {
        const cacheKey = buildCreatorSearchKey({ query, page: 1, limit: 20, sortBy: "relevance" });
        await setJsonCache(cacheKey, results, 300);
    } catch (err) {
        console.warn("[LiveScrape] Cache save failed:", err);
    }

    console.log(`[LiveScrape] Saved ${results.length} creators for: "${query}"`);
    return results;
}