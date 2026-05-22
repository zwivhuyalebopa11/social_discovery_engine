import {HttpsError} from "firebase-functions/v2/https";

export type Platform = "youtube" | "instagram" | "tiktok" | "x" | "unknown";

export const firecrawlJsonSchema = {
  type: "object",
  properties: {
    posts: {
      type: "array",
      items: {
        type: "object",
        properties: {
          id: {type: "string"},
          url: {type: "string"},
          caption: {type: "string"},
          title: {type: "string"},
          description: {type: "string"},
          hashtags: {
            type: "array",
            items: {type: "string"},
          },
          mentions: {
            type: "array",
            items: {type: "string"},
          },
          brandSignals: {
            type: "array",
            items: {type: "string"},
          },
          mediaType: {
            type: "string",
            enum: ["video", "image", "carousel", "text"],
          },
          thumbnailUrl: {type: "string"},
          mediaUrl: {type: "string"},
          publishedAt: {type: "string"},
          durationText: {type: "string"},
          metrics: {
            type: "object",
            properties: {
              views: {type: "number"},
              likes: {type: "number"},
              comments: {type: "number"},
              shares: {type: "number"},
              saves: {type: "number"},
            },
            additionalProperties: false,
          },
        },
        additionalProperties: false,
      },
    },
  },
  required: ["posts"],
  additionalProperties: false,
};

export type FirecrawlPost = {
  id?: string;
  url?: string;
  caption?: string;
  title?: string;
  description?: string;
  hashtags?: string[];
  mentions?: string[];
  brandSignals?: string[];
  mediaType?: "video" | "image" | "carousel" | "text";
  thumbnailUrl?: string;
  mediaUrl?: string;
  publishedAt?: string;
  durationText?: string;
  metrics?: {
    views?: number;
    likes?: number;
    comments?: number;
    shares?: number;
    saves?: number;
  };
};

export function detectPlatform(url: string): Platform {
  const lower = url.toLowerCase();
  if (lower.includes("youtube.com") || lower.includes("youtu.be")) return "youtube";
  if (lower.includes("instagram.com")) return "instagram";
  if (lower.includes("tiktok.com")) return "tiktok";
  if (lower.includes("x.com") || lower.includes("twitter.com")) return "x";
  return "unknown";
}

export async function fetchPostsFromFirecrawl(
  sourceUrl: string,
  platform: Platform,
  apiKey: string
): Promise<FirecrawlPost[]> {
  const prompt = `
Extract the most recent social media posts/videos from this profile: ${sourceUrl}.
Target Platform: ${platform}

For each post, identify:
- Exact URL of the post
- Caption or description text
- Title
- Hashtags used
- Brand mentions or signals
- Media type
- Thumbnail and Media URLs
- Publication date
- Metrics: Views, Likes, Comments, Shares, Saves

ONLY include actual content posts. Ignore navigation links, ads, or profile metadata.
`;

  const response = await fetch("https://api.firecrawl.dev/v2/scrape", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      url: sourceUrl,
      onlyMainContent: true,
      formats: [
        {
          type: "json",
          schema: firecrawlJsonSchema,
          prompt,
        },
      ],
    }),
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new HttpsError(
      "internal",
      `Firecrawl request failed: ${response.status} ${errorText}`
    );
  }

  const result = await response.json();
  const posts = result?.data?.json?.posts;

  if (!Array.isArray(posts)) {
    return [];
  }

  return posts;
}