import { createHash } from "crypto";
import type { FeedPost, Platform } from "@/types/feed";

function asString(value: unknown): string | null {
    return typeof value === "string" && value.trim().length > 0
        ? value.trim()
        : null;
}

function asPlatform(value: unknown): Platform {
    const platform = asString(value)?.toLowerCase();

    if (platform === "instagram") return "instagram";
    if (platform === "tiktok" || platform === "tik tok") return "tiktok";
    if (platform === "youtube") return "youtube";

    return "instagram";
}

function asNumber(value: unknown): number | null {
    if (typeof value === "number") return value;

    if (typeof value === "string") {
        const cleaned = value.replace(/[^\d.]/g, "");
        const parsed = Number(cleaned);
        return Number.isFinite(parsed) ? parsed : null;
    }

    return null;
}

function asStringArray(value: unknown): string[] {
    if (!Array.isArray(value)) return [];

    return value
        .filter((item): item is string => typeof item === "string")
        .map((item) => item.trim())
        .filter(Boolean);
}

function getMediaType(url: string, videoUrl: string | null): "image" | "video" {
    if (videoUrl && url === videoUrl) return "video";

    const lowerUrl = url.toLowerCase();

    if (
        lowerUrl.includes(".mp4") ||
        lowerUrl.includes(".mov") ||
        lowerUrl.includes(".webm") ||
        lowerUrl.includes("video")
    ) {
        return "video";
    }

    return "image";
}

function uniqueStrings(values: Array<string | null>): string[] {
    return [...new Set(values.filter((value): value is string => Boolean(value)))];
}

export function normalizeFeedPost(item: Record<string, unknown>): FeedPost | null {
    const creatorHandle =
        asString(item.creatorHandle) ||
        asString(item.handle) ||
        asString(item.username);

    const creatorName =
        asString(item.creatorName) ||
        asString(item.name) ||
        creatorHandle;

    const platform = asPlatform(item.platform);

    const postUrl =
        asString(item.postUrl) ||
        asString(item.post_url) ||
        asString(item.url) ||
        asString(item.link);

    if (!creatorName || !postUrl) return null;

    const imageUrl =
        asString(item.imageUrl) ||
        asString(item.image_url) ||
        asString(item.image) ||
        asString(item.thumbnail) ||
        asString(item.thumbnailUrl);

    const videoUrl =
        asString(item.videoUrl) ||
        asString(item.video_url) ||
        asString(item.video) ||
        asString(item.video_src);

    const mediaUrls = uniqueStrings([
        ...asStringArray(item.mediaUrls),
        ...asStringArray(item.media_urls),
        ...asStringArray(item.images),
        ...asStringArray(item.carousel),
        imageUrl,
        videoUrl,
    ]);

    return {
        id: asString(item.id) || createHash("sha256").update(postUrl).digest("hex"),
        platform,

        // The schema.sql file does not have brand fields. The UI still expects
        // brandName, so use the creator name as the display title fallback.
        brandName:
            asString(item.brandName) ||
            asString(item.brand) ||
            creatorName,

        creatorName,
        creatorLocation:
            asString(item.creatorLocation) ||
            asString(item.creator_location) ||
            asString(item.city) ||
            asString(item.location),

        creatorNiche:
            asString(item.creatorNiche) ||
            asString(item.creator_niche) ||
            asString(item.niche),

        creatorAvatarUrl:
            asString(item.creatorAvatarUrl) ||
            asString(item.creator_avatar_url) ||
            asString(item.avatarUrl) ||
            asString(item.avatar_url) ||
            asString(item.profileImageUrl),

        caption:
            asString(item.caption) ||
            asString(item.description) ||
            asString(item.text) ||
            "",

        postUrl,

        profileUrl:
            asString(item.profileUrl) ||
            asString(item.profile_url) ||
            asString(item.creatorProfileUrl),

        date:
            asString(item.date) ||
            asString(item.postedAt) ||
            asString(item.posted_at) ||
            asString(item.createdAt),

        views: asNumber(item.views) || asNumber(item.viewCount),
        likes: asNumber(item.likes) || asNumber(item.likeCount),
        comments: asNumber(item.comments) || asNumber(item.commentCount),
        engagementRate: asNumber(item.engagementRate) || asNumber(item.engagement_rate),

        media: mediaUrls.map((url, index) => ({
            url,
            type: getMediaType(url, videoUrl),
            thumbnailUrl: imageUrl,
            position: index,
        })),
    };
}
