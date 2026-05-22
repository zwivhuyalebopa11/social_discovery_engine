import { db } from "@/lib/db";
import { meili, CREATORS_INDEX } from "@/lib/meili";
import {
  buildCreatorSearchKey,
  CreatorSearchFilters,
  getJsonCache,
  setJsonCache,
} from "@/lib/cache";

export type CreatorSearchResult = {
  creatorId: string;
  displayName: string;
  primaryNiche: string | null;
  location: string | null;
  avatarUrl: string | null;
  platform: string;
  handle: string;
  followers: number;

};

export type CreatorSearchResponse = {
  source: "redis" | "meilisearch" | "postgres";
  cacheKey: string;
  data: CreatorSearchResult[];
};

export function parseSearchInput(input: string): CreatorSearchFilters {
  const clean = input.trim();
  const lower = clean.toLowerCase();

  const filters: CreatorSearchFilters = {
    query: clean,
    page: 1,
    limit: 20,
    sortBy: "relevance",
  };

  if (lower.includes("cape town")) filters.location = "Cape Town";
  else if (lower.includes("sandton")) filters.location = "Sandton";
  else if (lower.includes("joburg") || lower.includes("johannesburg"))
    filters.location = "Johannesburg";
  else if (lower.includes("limpopo")) filters.location = "Limpopo";
  else if (lower.includes("durban")) filters.location = "Durban";

  if (lower.includes("instagram")) filters.platform = "Instagram";
  else if (lower.includes("tiktok")) filters.platform = "TikTok";
  else if (lower.includes("youtube")) filters.platform = "YouTube";


  if (lower.includes("lifestyle")) filters.query = "lifestyle";
  else if (lower.includes("fashion")) filters.query = "fashion";
  else if (lower.includes("fitness")) filters.query = "fitness";
  else if (lower.includes("tech")) filters.query = "tech";
  else if (lower.includes("food")) filters.query = "food";
  else if (lower.includes("beauty")) filters.query = "beauty";
  else if (lower.includes("travel")) filters.query = "travel";

  const rangeMatch = lower.match(/(\d+)k\s*-\s*(\d+)k/);
  if (rangeMatch) {
    filters.minFollowers = Number(rangeMatch[1]) * 1000;
    filters.maxFollowers = Number(rangeMatch[2]) * 1000;
  }

  if (lower.includes("engagement")) filters.sortBy = "engagement";
  else if (lower.includes("followers")) filters.sortBy = "followers";

  return filters;
}

export async function findCreators(
  filters: CreatorSearchFilters
): Promise<CreatorSearchResponse> {
  const cacheKey = buildCreatorSearchKey(filters);

  // ── 1. Check Redis cache ──
  const cached = await getJsonCache<CreatorSearchResult[]>(cacheKey);
  if (cached) {
    return { source: "redis", cacheKey, data: cached };
  }

  // ── 2. Try Meilisearch ──
  try {
    const meiliFilters: string[] = [];

    if (filters.platform) {
      meiliFilters.push(`platform = "${filters.platform}"`);
    }
    if (filters.location) {
      meiliFilters.push(`location = "${filters.location}"`);
    }
    if (filters.minFollowers) {
      meiliFilters.push(`followers >= ${filters.minFollowers}`);
    }
    if (filters.maxFollowers) {
      meiliFilters.push(`followers <= ${filters.maxFollowers}`);
    }
    if (filters.minEngagementRate) {
      meiliFilters.push(`engagementRate >= ${filters.minEngagementRate}`);
    }

    const sortBy: string[] = [];
    if (filters.sortBy === "engagement") {
      sortBy.push("engagementRate:desc");
    } else if (filters.sortBy === "followers") {
      sortBy.push("followers:desc");
    }

    const meiliResult = await meili
      .index(CREATORS_INDEX)
      .search(filters.query ?? "", {
        filter: meiliFilters.length > 0 ? meiliFilters.join(" AND ") : undefined,
        sort: sortBy.length > 0 ? sortBy : undefined,
        limit: filters.limit ?? 20,
        offset: ((filters.page ?? 1) - 1) * (filters.limit ?? 20),
      });

    if (meiliResult.hits.length > 0) {
      const rows: CreatorSearchResult[] = meiliResult.hits.map((hit: any) => ({
        creatorId: hit.id,
        displayName: hit.displayName,
        primaryNiche: hit.primaryNiche ?? null,
        location: hit.location ?? null,
        avatarUrl: hit.avatarUrl ?? null,
        platform: hit.platform,
        handle: hit.handle,
        followers: hit.followers ?? 0,
        engagementRate: hit.engagementRate ?? null,

      }));

      await setJsonCache(cacheKey, rows, 300);
      return { source: "meilisearch", cacheKey, data: rows };
    }
  } catch (meiliErr) {
    // Meilisearch unavailable — fall through to Postgres
    console.warn("[Search] Meilisearch unavailable, falling back to Postgres:", meiliErr);
  }

  // ── 3. Postgres fallback ──
  const values: Array<string | number> = [];
  let where = "WHERE 1=1";

  if (filters.platform) {
    values.push(filters.platform);
    where += ` AND c.platform = $${values.length}`;
  }
  if (filters.location) {
    values.push(`%${filters.location}%`);
    where += ` AND c.location ILIKE $${values.length}`;
  }
  if (filters.minFollowers) {
    values.push(filters.minFollowers);
    where += ` AND c.followers >= $${values.length}`;
  }
  if (filters.maxFollowers) {
    values.push(filters.maxFollowers);
    where += ` AND c.followers <= $${values.length}`;
  }
  if (filters.minEngagementRate) {
    values.push(filters.minEngagementRate);
    where += ` AND COALESCE(cp.engagement_rate, 0) >= $${values.length}`;
  }
  if (filters.query) {
    values.push(`%${filters.query}%`);
    where += ` AND (
      c.display_name ILIKE $${values.length}
      OR c.primary_niche ILIKE $${values.length}
      OR c.bio ILIKE $${values.length}
      OR c.handle ILIKE $${values.length}
    )`;
  }

  let orderBy = "ORDER BY c.followers DESC";
  if (filters.sortBy === "engagement") {
    orderBy = "ORDER BY cp.engagement_rate DESC NULLS LAST";
  } else if (filters.sortBy === "followers") {
    orderBy = "ORDER BY c.followers DESC";
  }

  const limit = filters.limit ?? 20;
  const page = filters.page ?? 1;
  const offset = (page - 1) * limit;

  values.push(limit);
  const limitParam = `$${values.length}`;
  values.push(offset);
  const offsetParam = `$${values.length}`;

  const sql = `
    SELECT
      c.id             AS "creatorId",
      c.display_name   AS "displayName",
      c.primary_niche  AS "primaryNiche",
      c.location,
      c.avatar_url     AS "avatarUrl",
      c.platform,
      c.handle,
      c.followers,
      cp.engagement_rate AS "engagementRate",
      cp.avg_views       AS "avgViews"
    FROM creators c
    LEFT JOIN creator_posts cp ON cp.creator_id = c.id
    ${where}
    ${orderBy}
    LIMIT ${limitParam}
    OFFSET ${offsetParam}
  `;

  const result = await db.query(sql, values);
  const rows = result.rows as CreatorSearchResult[];

  if (rows.length > 0) {
    await setJsonCache(cacheKey, rows, 300);
  }

  return { source: "postgres", cacheKey, data: rows };
}