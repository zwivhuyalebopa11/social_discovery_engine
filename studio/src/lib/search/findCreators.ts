import { db } from "@/lib/db";
import { getJsonCache, setJsonCache } from "@/lib/cache";
import {
  buildCreatorSearchKey,
  CreatorSearchFilters,
} from "@/lib/cache/keys";

type CreatorSearchResult = {
  creatorId: string;
  displayName: string;
  primaryNiche: string | null;
  location: string | null;
  avatarUrl: string | null;
  platform: string;
  username: string;
  followersCount: number;
  engagementRate: number | null;
  avgViews: number | null;
};

type FindCreatorsResponse = {
  source: "redis" | "postgres";
  cacheKey: string;
  data: CreatorSearchResult[];
};

export async function findCreators(
  filters: CreatorSearchFilters
): Promise<FindCreatorsResponse> {
  const cacheKey = buildCreatorSearchKey(filters);

  const cached = await getJsonCache<CreatorSearchResult[]>(cacheKey);
  if (cached) {
    return {
      source: "redis",
      cacheKey,
      data: cached,
    };
  }

  const values: Array<string | number> = [];
  let where = "WHERE 1=1";

  if (filters.platform) {
    values.push(filters.platform);
    where += ` AND cp.platform = $${values.length}`;
  }

  if (filters.location) {
    values.push(`%${filters.location}%`);
    where += ` AND c.location ILIKE $${values.length}`;
  }

  if (filters.minFollowers) {
    values.push(filters.minFollowers);
    where += ` AND cp.followers_count >= $${values.length}`;
  }

  if (filters.maxFollowers) {
    values.push(filters.maxFollowers);
    where += ` AND cp.followers_count <= $${values.length}`;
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
    )`;
  }

  let orderBy = `ORDER BY cp.followers_count DESC`;

  if (filters.sortBy === "engagement") {
    orderBy = `ORDER BY cp.engagement_rate DESC NULLS LAST`;
  }

  const limit = filters.limit || 20;
  const page = filters.page || 1;
  const offset = (page - 1) * limit;

  values.push(limit);
  const limitParam = `$${values.length}`;

  values.push(offset);
  const offsetParam = `$${values.length}`;

  const sql = `
    SELECT
      c.id AS "creatorId",
      c.display_name AS "displayName",
      c.primary_niche AS "primaryNiche",
      c.location,
      c.avatar_url AS "avatarUrl",
      cp.platform,
      cp.username,
      cp.followers_count AS "followersCount",
      cp.engagement_rate AS "engagementRate",
      cp.avg_views AS "avgViews"
    FROM creators c
    JOIN creator_profiles cp ON cp.creator_id = c.id
    ${where}
    ${orderBy}
    LIMIT ${limitParam}
    OFFSET ${offsetParam}
  `;

  const result = await db.query(sql, values);


  await setJsonCache(cacheKey, result.rows, 300);

  return {
    source: "postgres",
    cacheKey,
    data: result.rows,
  };
}