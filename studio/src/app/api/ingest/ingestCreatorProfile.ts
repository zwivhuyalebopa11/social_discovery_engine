import { db } from "@/lib/db";


type IngestCreatorProfileInput = {
  url: string;
  creatorId: string;
};

type FirecrawlNormalizedPost = {
  postId: string;
  platform: string;
  postUrl: string;
  title: string | null;
  caption: string;
  contentType?: "video" | "image" | "story" | "carousel" | "text";
  publishedAt?: string | null;
  views?: number;
  likes?: number;
  comments?: number;
};

type IngestResponse = {
  success: boolean;
  count: number;
  posts: FirecrawlNormalizedPost[];
};

type FirecrawlProfileResult = {
  creator: {
    displayName: string;
    bio?: string | null;
    location?: string | null;
    avatarUrl?: string | null;
  };
  profile: {
    platform: string;
    username: string;
    profileUrl: string;
    followersCount?: number;
    followingCount?: number;
    postsCount?: number;
    likesCount?: number;
    engagementRate?: number | null;
    avgViews?: number | null;
    avgLikes?: number | null;
    avgComments?: number | null;
  };
  posts: FirecrawlNormalizedPost[];
  rawPayload: unknown;
};

function detectPlatformFromUrl(url: string): string {
  const lower = url.toLowerCase();

  if (lower.includes("instagram.com")) return "instagram";
  if (lower.includes("tiktok.com")) return "tiktok";
  if (lower.includes("youtube.com") || lower.includes("youtu.be")) return "youtube";
  if (lower.includes("twitter.com") || lower.includes("x.com")) return "x";

  return "unknown";
}

function extractUsernameFromUrl(url: string): string {
  try {
    const parsed = new URL(url);
    const parts = parsed.pathname.split("/").filter(Boolean);

    if (parts.length === 0) {
      return "unknown";
    }

    const first = parts[0].replace("@", "").trim();
    return first || "unknown";
  } catch {
    return "unknown";
  }
}

/**
 * Replace this with your actual Firecrawl integration.
 * This mock keeps the rest of the ingestion pipeline working first.
 */
async function fetchFromFirecrawl(url: string): Promise<FirecrawlProfileResult> {
  const platform = detectPlatformFromUrl(url);
  const username = extractUsernameFromUrl(url);

  return {
    creator: {
      displayName: username,
      bio: null,
      location: null,
      avatarUrl: null,
    },
    profile: {
      platform,
      username,
      profileUrl: url,
      followersCount: 0,
      followingCount: 0,
      postsCount: 0,
      likesCount: 0,
      engagementRate: null,
      avgViews: null,
      avgLikes: null,
      avgComments: null,
    },
    posts: [],
    rawPayload: {
      source: "placeholder",
      url,
      platform,
      username,
    },
  };
}

async function upsertCreator(input: {
  creatorId: string;
  displayName: string;
  bio?: string | null;
  location?: string | null;
  avatarUrl?: string | null;
}) {
  const sql = `
    INSERT INTO creators (
      id,
      display_name,
      bio,
      location,
      avatar_url,
      created_at,
      updated_at
    )
    VALUES ($1, $2, $3, $4, $5, NOW(), NOW())
    ON CONFLICT (id)
    DO UPDATE SET
      display_name = EXCLUDED.display_name,
      bio = EXCLUDED.bio,
      location = EXCLUDED.location,
      avatar_url = EXCLUDED.avatar_url,
      updated_at = NOW()
    RETURNING id
  `;

  const values = [
    input.creatorId,
    input.displayName,
    input.bio || null,
    input.location || null,
    input.avatarUrl || null,
  ];

  const result = await db.query(sql, values);
  return result.rows[0];
}

async function upsertCreatorProfile(input: {
  creatorId: string;
  platform: string;
  username: string;
  profileUrl: string;
  followersCount?: number;
  followingCount?: number;
  postsCount?: number;
  likesCount?: number;
  engagementRate?: number | null;
  avgViews?: number | null;
  avgLikes?: number | null;
  avgComments?: number | null;
}) {
  const sql = `
    INSERT INTO creator_profiles (
      creator_id,
      platform,
      username,
      profile_url,
      followers_count,
      following_count,
      posts_count,
      likes_count,
      engagement_rate,
      avg_views,
      avg_likes,
      avg_comments,
      last_scraped_at,
      is_stale,
      updated_at,
      created_at
    )
    VALUES (
      $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, NOW(), FALSE, NOW(), NOW()
    )
    ON CONFLICT (platform, username)
    DO UPDATE SET
      creator_id = EXCLUDED.creator_id,
      profile_url = EXCLUDED.profile_url,
      followers_count = EXCLUDED.followers_count,
      following_count = EXCLUDED.following_count,
      posts_count = EXCLUDED.posts_count,
      likes_count = EXCLUDED.likes_count,
      engagement_rate = EXCLUDED.engagement_rate,
      avg_views = EXCLUDED.avg_views,
      avg_likes = EXCLUDED.avg_likes,
      avg_comments = EXCLUDED.avg_comments,
      last_scraped_at = NOW(),
      is_stale = FALSE,
      updated_at = NOW()
    RETURNING id
  `;

  const values = [
    input.creatorId,
    input.platform,
    input.username,
    input.profileUrl,
    input.followersCount || 0,
    input.followingCount || 0,
    input.postsCount || 0,
    input.likesCount || 0,
    input.engagementRate ?? null,
    input.avgViews ?? null,
    input.avgLikes ?? null,
    input.avgComments ?? null,
  ];

  const result = await db.query(sql, values);
  return result.rows[0];
}

async function insertRawScrapeResult(input: {
  platform: string;
  sourceUrl: string;
  creatorProfileId?: string | null;
  rawPayload: unknown;
}) {
  const sql = `
    INSERT INTO raw_scrape_results (
      source_tool,
      platform,
      source_url,
      creator_profile_id,
      response_status,
      raw_payload,
      fetched_at
    )
    VALUES ($1, $2, $3, $4, $5, $6, NOW())
  `;

  const values = [
    "firecrawl",
    input.platform,
    input.sourceUrl,
    input.creatorProfileId || null,
    200,
    JSON.stringify(input.rawPayload),
  ];

  await db.query(sql, values);
}

async function insertCreatorContent(input: {
  creatorProfileId: string;
  posts: FirecrawlNormalizedPost[];
}) {
  for (const post of input.posts) {
    const sql = `
      INSERT INTO creator_content (
        creator_profile_id,
        platform_post_id,
        post_url,
        caption,
        content_type,
        published_at,
        views_count,
        likes_count,
        comments_count,
        raw_payload,
        created_at
      )
      VALUES (
        $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, NOW()
      )
      ON CONFLICT (creator_profile_id, platform_post_id)
      DO UPDATE SET
        post_url = EXCLUDED.post_url,
        caption = EXCLUDED.caption,
        content_type = EXCLUDED.content_type,
        published_at = EXCLUDED.published_at,
        views_count = EXCLUDED.views_count,
        likes_count = EXCLUDED.likes_count,
        comments_count = EXCLUDED.comments_count,
        raw_payload = EXCLUDED.raw_payload
    `;

    const values = [
      input.creatorProfileId,
      post.postId,
      post.postUrl,
      post.caption || "",
      post.contentType || "text",
      post.publishedAt || null,
      post.views || 0,
      post.likes || 0,
      post.comments || 0,
      JSON.stringify(post),
    ];

    await db.query(sql, values);
  }
}

export async function ingestCreatorProfile(
  input: IngestCreatorProfileInput
): Promise<IngestResponse> {
  const firecrawlData = await fetchFromFirecrawl(input.url);

  await upsertCreator({
    creatorId: input.creatorId,
    displayName: firecrawlData.creator.displayName,
    bio: firecrawlData.creator.bio || null,
    location: firecrawlData.creator.location || null,
    avatarUrl: firecrawlData.creator.avatarUrl || null,
  });

  const creatorProfile = await upsertCreatorProfile({
    creatorId: input.creatorId,
    platform: firecrawlData.profile.platform,
    username: firecrawlData.profile.username,
    profileUrl: firecrawlData.profile.profileUrl,
    followersCount: firecrawlData.profile.followersCount,
    followingCount: firecrawlData.profile.followingCount,
    postsCount: firecrawlData.profile.postsCount,
    likesCount: firecrawlData.profile.likesCount,
    engagementRate: firecrawlData.profile.engagementRate,
    avgViews: firecrawlData.profile.avgViews,
    avgLikes: firecrawlData.profile.avgLikes,
    avgComments: firecrawlData.profile.avgComments,
  });

  await insertRawScrapeResult({
    platform: firecrawlData.profile.platform,
    sourceUrl: input.url,
    creatorProfileId: creatorProfile.id,
    rawPayload: firecrawlData.rawPayload,
  });

  await insertCreatorContent({
    creatorProfileId: creatorProfile.id,
    posts: firecrawlData.posts,
  });

  return {
    success: true,
    count: firecrawlData.posts.length,
    posts: firecrawlData.posts,
  };
}