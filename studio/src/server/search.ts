import FirecrawlApp from "@mendable/firecrawl-js";
import { redis } from "@/lib/redis";
import { db } from "@/lib/db";
import { z } from "zod";
import {
  normalizeFollowers,
  normalizePlatform,
  normalizeHandle,
} from "@/lib/normalize";
import { trackFailedSearch } from "@/lib/failed-searches";
import { normalizeFeedPost } from "@/server/normalize-feed-post";
import { saveFeedPost } from "@/server/feed-posts";

const firecrawl = new FirecrawlApp({
  apiKey: process.env.FIRECRAWL_API_KEY,
});

export interface CreatorProfile {
  name: string;
  handle: string;
  platform: string;
  profileUrl: string;
  followerCount?: string;
  bio?: string;
  imageUrl?: string;
}

function getMediaType(item: any): string {
  if (item.videoUrl) return "video";
  if (Array.isArray(item.mediaUrls) && item.mediaUrls.length > 1) {
    return "carousel";
  }
  return "image";
}

function normalizePostUrl(item: any): string | null {
  return item.postUrl || item.url || null;
}

export async function searchInfluencers(
  query: string
): Promise<CreatorProfile[]> {
  const cacheKey = `search:creators:${query.toLowerCase()}`;

  try {
    const cached = await redis.get<CreatorProfile[]>(cacheKey);

    if (cached) {
      console.log(`[Search] Cache hit for query: "${query}"`);
      return cached;
    }
  } catch (error) {
    console.warn("Redis cache read error:", error);
  }

  console.log(
    `[Search] Cache miss for query: "${query}". Scraping using Firecrawl...`
  );

  try {
    const picukiUrl = `https://www.picuki.com/search/${encodeURIComponent(
      query
    )}`;

    const extractResponse = await firecrawl.extract({
      urls: [picukiUrl],
      prompt: `
Extract creator profiles and their recent public feed posts relevant to "${query}".

For creators, return:
name, handle, platform, profileUrl, followerCount, bio, imageUrl.

For feed posts, return:
creatorHandle, platform, postUrl, caption, imageUrl, videoUrl, mediaUrls, likeCount, commentCount, postedAt.

If a post has multiple images, include all image URLs in mediaUrls.
If a post is a video, include videoUrl.
`,
      schema: z.object({
        creators: z.array(
          z.object({
            name: z.string(),
            handle: z.string(),
            platform: z
              .enum(["Instagram", "TikTok", "YouTube"])
              .default("Instagram"),
            profileUrl: z.string(),
            followerCount: z.string().optional(),
            bio: z.string().optional(),
            imageUrl: z.string().optional(),
          })
        ),
        posts: z
          .array(
            z.object({
              creatorHandle: z.string().optional(),
              platform: z.string().optional(),
              postUrl: z.string().optional(),
              caption: z.string().optional(),
              imageUrl: z.string().optional(),
              videoUrl: z.string().optional(),
              mediaUrls: z.array(z.string()).optional(),
              likeCount: z.union([z.string(), z.number()]).optional(),
              commentCount: z.union([z.string(), z.number()]).optional(),
              postedAt: z.string().optional(),
            })
          )
          .optional(),
      }),
    } as any);

    let results: CreatorProfile[] = [];
    let scrapedFeedItems: Record<string, unknown>[] = [];

    const extData = extractResponse?.data as any;

    if (
      extractResponse &&
      extractResponse.success &&
      Array.isArray(extData?.creators) &&
      extData.creators.length > 0
    ) {
      results = extData.creators;
    } else if (
      extractResponse &&
      extractResponse.success &&
      Array.isArray(extData?.influencers) &&
      extData.influencers.length > 0
    ) {
      results = extData.influencers;
    } else {
      console.warn(
        "Firecrawl extraction failed or returned no direct creator data"
      );

      const searchRes = await firecrawl.search(
        `site:picuki.com OR site:tiktok.com/@ OR site:youtube.com/c "${query}" South Africa`
      );

      const searchData = searchRes as any;
      const webResults = searchData.web ?? searchData.data ?? [];

      if (Array.isArray(webResults)) {
        results = webResults.map((item: any): CreatorProfile => ({
          name: item.title?.replace(/\| Picuki.*/, "").trim() || query,
          handle: item.url?.split("/").filter(Boolean).pop() || "",
          platform: item.url?.includes("picuki")
            ? "Instagram"
            : item.url?.includes("tiktok")
              ? "TikTok"
              : "YouTube",
          profileUrl: item.url || "",
          bio: item.description
            ? `${item.description.substring(0, 100)}...`
            : undefined,
        }));

        scrapedFeedItems = webResults;
      }
    }

    if (Array.isArray(extData?.posts)) {
      scrapedFeedItems = extData.posts;
    }

    if (scrapedFeedItems.length > 0) {
      try {
        for (const item of scrapedFeedItems) {
          const post = normalizeFeedPost(item as Record<string, unknown>);

          if (!post) continue;

          await saveFeedPost(post);
        }

        console.log(
          `[Search] Saved ${scrapedFeedItems.length} normalized feed posts.`
        );
      } catch (postErr) {
        console.error("Feed post save error:", postErr);
      }
    }

    if (results.length > 0) {
      try {
        await redis.setex(cacheKey, 3600, results);
      } catch (cacheErr) {
        console.warn("Redis cache save error:", cacheErr);
      }

      let scrapeJobId: string | null = null;

      try {
        const jobResult = await db.query(
          `INSERT INTO scrape_jobs (query, status)
           VALUES ($1, 'running')
           RETURNING id`,
          [query]
        );

        scrapeJobId = jobResult.rows[0].id;

        for (const profile of results) {
          const normalizedHandle = normalizeHandle(
            profile.handle,
            profile.profileUrl
          );

          const normalizedPlatform = normalizePlatform(
            profile.platform,
            profile.profileUrl
          );

          const creatorResult = await db.query(
            `INSERT INTO creators (
                display_name,
                handle,
                platform,
                profile_url,
                followers,
                bio,
                avatar_url,
                updated_at
              )
              VALUES ($1, $2, $3, $4, $5, $6, $7, NOW())
              ON CONFLICT (handle, platform) DO UPDATE
              SET display_name = EXCLUDED.display_name,
                  profile_url = EXCLUDED.profile_url,
                  followers = EXCLUDED.followers,
                  bio = EXCLUDED.bio,
                  avatar_url = EXCLUDED.avatar_url,
                  updated_at = NOW()
              RETURNING id`,
            [
              profile.name,
              normalizedHandle,
              normalizedPlatform,
              profile.profileUrl,
              normalizeFollowers(profile.followerCount),
              profile.bio || null,
              profile.imageUrl || null,
            ]
          );

          const creatorId = creatorResult.rows[0].id;

          const matchingPosts = scrapedFeedItems.filter((item: any) => {
            const postHandle =
              item.creatorHandle || item.handle || item.username || "";

            return (
              postHandle &&
              normalizedHandle &&
              postHandle.toLowerCase().replace("@", "") ===
              normalizedHandle.toLowerCase().replace("@", "")
            );
          });

          for (const item of matchingPosts as any[]) {
            const postUrl = normalizePostUrl(item);

            if (!postUrl) continue;

            await db.query(
              `INSERT INTO creator_posts (
                  creator_id,
                  platform,
                  post_url,
                  caption,
                  image_url,
                  video_url,
                  media_urls,
                  media_type,
                  likes,
                  comments,
                  posted_at,
                  updated_at
                )
                VALUES ($1, $2, $3, $4, $5, $6, $7::jsonb, $8, $9, $10, $11, NOW())
                ON CONFLICT (post_url) DO UPDATE
                SET caption = EXCLUDED.caption,
                    image_url = EXCLUDED.image_url,
                    video_url = EXCLUDED.video_url,
                    media_urls = EXCLUDED.media_urls,
                    media_type = EXCLUDED.media_type,
                    likes = EXCLUDED.likes,
                    comments = EXCLUDED.comments,
                    posted_at = EXCLUDED.posted_at,
                    updated_at = NOW()`,
              [
                creatorId,
                normalizedPlatform,
                postUrl,
                item.caption || item.description || null,
                item.imageUrl || null,
                item.videoUrl || null,
                JSON.stringify(item.mediaUrls || []),
                getMediaType(item),
                normalizeFollowers(item.likeCount),
                normalizeFollowers(item.commentCount),
                item.postedAt || null,
              ]
            );
          }
        }

        await db.query(
          `INSERT INTO raw_scrape_results (query, source_url, raw_data)
           VALUES ($1, $2, $3::jsonb)`,
          [
            query,
            picukiUrl,
            JSON.stringify({
              creators: results,
              posts: scrapedFeedItems,
            }),
          ]
        );

        if (scrapeJobId) {
          await db.query(
            `UPDATE scrape_jobs
             SET status = 'completed',
                 finished_at = NOW()
             WHERE id = $1`,
            [scrapeJobId]
          );
        }

        console.log(
          `[Search] Saved creators, posts, raw results and scrape job.`
        );
      } catch (dbErr) {
        console.error("Postgres DB save error:", dbErr);

        if (scrapeJobId) {
          await db.query(
            `UPDATE scrape_jobs
             SET status = 'failed',
                 error_message = $2,
                 finished_at = NOW()
             WHERE id = $1`,
            [
              scrapeJobId,
              dbErr instanceof Error ? dbErr.message : String(dbErr),
            ]
          );
        }
      }
      if (results.length === 0) {
        await trackFailedSearch(query);
        console.log(`[Search] Tracked failed search for: "${query}"`);
      }
    }

    return results;
  } catch (error) {
    console.error(
      `[Search] Firecrawl scraping error for query "${query}":`,
      error
    );

    throw new Error(
      "Failed to search creators. Please check Firecrawl configuration."
    );
  }
}