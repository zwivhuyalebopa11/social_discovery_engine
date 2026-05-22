import { db } from "@/lib/db";
import type { FeedPost, FeedMedia } from "@/types/feed";

function firstString(value: unknown): string | null {
  if (typeof value === "string" && value.trim()) return value.trim();
  return null;
}

function normalizeMediaFromRow(row: any): FeedMedia[] {
  const media: FeedMedia[] = [];

  if (row.video_url) {
    media.push({
      type: "video",
      url: row.video_url,
      thumbnailUrl: row.image_url ?? null,
      position: media.length,
    });
  }

  if (row.image_url) {
    media.push({
      type: "image",
      url: row.image_url,
      thumbnailUrl: row.image_url,
      position: media.length,
    });
  }

  const mediaUrls = Array.isArray(row.media_urls) ? row.media_urls : [];

  for (const url of mediaUrls) {
    if (typeof url !== "string" || !url.trim()) continue;
    if (media.some((item) => item.url === url)) continue;

    const lower = url.toLowerCase();
    const type =
      lower.includes(".mp4") ||
        lower.includes(".mov") ||
        lower.includes(".webm") ||
        lower.includes("video")
        ? "video"
        : "image";

    media.push({
      type,
      url,
      thumbnailUrl: row.image_url ?? null,
      position: media.length,
    });
  }

  return media;
}

function primaryImage(post: FeedPost): string | null {
  return (
    post.media.find((item) => item.type === "image")?.url ??
    post.media.find((item) => item.thumbnailUrl)?.thumbnailUrl ??
    null
  );
}

function primaryVideo(post: FeedPost): string | null {
  return post.media.find((item) => item.type === "video")?.url ?? null;
}

export async function saveFeedPost(post: FeedPost) {
  const handle =
    post.profileUrl?.split("/").filter(Boolean).pop()?.replace("@", "") ||
    post.creatorName.toLowerCase().replace(/[^a-z0-9]+/g, "_");

  const creatorResult = await db.query(
    `INSERT INTO creators (
        display_name,
        handle,
        platform,
        profile_url,
        avatar_url,
        city,
        niche,
        engagement_rate,
        updated_at
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, NOW())
      ON CONFLICT (handle, platform) DO UPDATE
      SET display_name = EXCLUDED.display_name,
          profile_url = COALESCE(EXCLUDED.profile_url, creators.profile_url),
          avatar_url = COALESCE(EXCLUDED.avatar_url, creators.avatar_url),
          city = COALESCE(EXCLUDED.city, creators.city),
          niche = COALESCE(EXCLUDED.niche, creators.niche),
          engagement_rate = COALESCE(EXCLUDED.engagement_rate, creators.engagement_rate),
          updated_at = NOW()
      RETURNING id`,
    [
      post.creatorName,
      handle,
      post.platform,
      post.profileUrl ?? null,
      post.creatorAvatarUrl ?? null,
      post.creatorLocation ?? null,
      post.creatorNiche ?? null,
      post.engagementRate ?? null,
    ]
  );

  const creatorId = creatorResult.rows[0].id as string;
  const imageUrl = primaryImage(post);
  const videoUrl = primaryVideo(post);
  const mediaUrls = post.media.map((item) => item.url).filter(Boolean);
  const mediaType = videoUrl ? "video" : mediaUrls.length > 1 ? "carousel" : "image";

  const result = await db.query(
    `INSERT INTO creator_posts (
        creator_id,
        platform,
        post_url,
        caption,
        media_type,
        image_url,
        video_url,
        media_urls,
        likes,
        comments,
        posted_at,
        updated_at
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8::jsonb, $9, $10, $11, NOW())
      ON CONFLICT (post_url) DO UPDATE
      SET creator_id = EXCLUDED.creator_id,
          platform = EXCLUDED.platform,
          caption = EXCLUDED.caption,
          media_type = EXCLUDED.media_type,
          image_url = EXCLUDED.image_url,
          video_url = EXCLUDED.video_url,
          media_urls = EXCLUDED.media_urls,
          likes = EXCLUDED.likes,
          comments = EXCLUDED.comments,
          posted_at = EXCLUDED.posted_at,
          updated_at = NOW()
      RETURNING id`,
    [
      creatorId,
      post.platform,
      post.postUrl,
      post.caption ?? null,
      mediaType,
      imageUrl,
      videoUrl,
      JSON.stringify(mediaUrls),
      post.likes ?? 0,
      post.comments ?? 0,
      post.date ?? null,
    ]
  );

  return result.rows[0].id as string;
}

export async function getFeedPosts(query?: string): Promise<FeedPost[]> {
  const result = await db.query(
    `SELECT
      p.id,
      p.platform,
      p.post_url,
      p.caption,
      p.media_type,
      p.image_url,
      p.video_url,
      p.media_urls,
      p.likes,
      p.comments,
      p.posted_at,
      p.engagement_rate,
      c.profile_url,
      c.display_name AS creator_name,
      c.avatar_url AS creator_avatar_url,
      c.city AS creator_location,
      c.niche AS creator_niche
    FROM creator_posts p
    LEFT JOIN creators c ON c.id = p.creator_id
    WHERE
      $1::text IS NULL
      OR p.caption ILIKE '%' || $1 || '%'
      OR p.platform ILIKE '%' || $1 || '%'
      OR c.display_name ILIKE '%' || $1 || '%'
      OR c.handle ILIKE '%' || $1 || '%'
      OR c.city ILIKE '%' || $1 || '%'
      OR c.niche ILIKE '%' || $1 || '%'
    ORDER BY COALESCE(p.posted_at, p.created_at) DESC
    LIMIT 50`,
    [query?.trim() || null]
  );

  return result.rows.map((row) => ({
    id: row.id,
    platform: row.platform || "instagram",
    brandName: row.creator_niche || row.platform || "Creator post",
    creatorName: row.creator_name || "Unknown creator",
    creatorLocation: row.creator_location,
    creatorNiche: row.creator_niche,
    creatorAvatarUrl: row.creator_avatar_url,
    caption: row.caption,
    postUrl: row.post_url,
    profileUrl: row.profile_url,
    date: row.posted_at,
    views: null,
    likes: row.likes ?? 0,
    comments: row.comments ?? 0,
    engagementRate:
      row.engagement_rate !== null && row.engagement_rate !== undefined
        ? Number(row.engagement_rate)
        : null,
    media: normalizeMediaFromRow(row),
  }));
}
