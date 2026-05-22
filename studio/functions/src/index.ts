/* eslint-disable max-len */

import Firecrawl from "@mendable/firecrawl-js";
import { z } from "zod";

export type Platform = "youtube" | "instagram" | "tiktok" | "x" | "unknown";

export type FirecrawlInfluencer = {
  id?: string;
  name?: string;
  handle?: string;
  platform?: string;
  bio?: string | null;
  followerCount?: number;
  followingCount?: number;
  postCount?: number;
  verificationStatus?: boolean;
  niche?: string;
  engagementRate?: number;
  averageLikes?: number;
  averageComments?: number;
  averageViews?: number;
  profileUrl?: string;
  profileImage?: string;
  location?: string | null;
  contactEmail?: string | null;
};

export type CreatorProfile = {
  creatorId: string;
  platform: Platform;
  handle: string;
  name: string;
  bio: string | null;
  followerCount: number;
  followingCount: number;
  postCount: number;
  verificationStatus: boolean;
  niche: string | null;
  engagementRate: number;
  averageLikes: number;
  averageComments: number;
  averageViews: number;
  profileUrl: string;
  profileImage: string | null;
  location: string | null;
  contactEmail: string | null;
  searchableText: string;
  ranking: {
    score: number;
    reachScore: number;
    engagementScore: number;
    qualityScore: number;
  };
  sync: {
    ingestedFrom: "firecrawl";
    schemaVersion: number;
  };
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
};

export interface IngestInfluencerResponse {
  success: boolean;
  count: number;
  influencers: CreatorProfile[];
  message?: string;
}

const ingestRequestSchema = z.object({
  url: z.string().url(),
  creatorId: z.string().min(1),
});

const firecrawlJsonSchema = {
  type: "object",
  properties: {
    influencers: {
      type: "array",
      items: {
        type: "object",
        properties: {
          id: { type: "string" },
          name: { type: "string" },
          handle: { type: "string" },
          platform: { type: "string" },
          bio: { type: "string" },
          followerCount: { type: "number" },
          followingCount: { type: "number" },
          postCount: { type: "number" },
          verificationStatus: { type: "boolean" },
          niche: { type: "string" },
          engagementRate: { type: "number" },
          averageLikes: { type: "number" },
          averageComments: { type: "number" },
          averageViews: { type: "number" },
          profileUrl: { type: "string" },
          profileImage: { type: "string" },
          location: { type: "string" },
          contactEmail: { type: "string" },
        },
        additionalProperties: false,
      },
    },
  },
  required: ["influencers"],
  additionalProperties: false,
};

function getFirecrawlClient(): Firecrawl {
  const apiKey = process.env.FIRECRAWL_API_KEY;

  if (!apiKey) {
    throw new Error("Missing FIRECRAWL_API_KEY");
  }

  return new Firecrawl({ apiKey });
}

export async function testFirecrawlConnection(url: string): Promise<{
  ok: boolean;
  title: string | null;
  hasMarkdown: boolean;
}> {
  const firecrawl = getFirecrawlClient();

  const result = await firecrawl.scrape(url, {
    formats: ["markdown"],
  });

  return {
    ok: true,
    title: result.metadata?.title ?? null,
    hasMarkdown: Boolean(result.markdown),
  };
}

export async function ingestFirecrawlInfluencer(input: {
  url: string;
  creatorId: string;
}): Promise<IngestInfluencerResponse> {
  const parsed = ingestRequestSchema.safeParse(input);

  if (!parsed.success) {
    throw new Error("Invalid input. Expected a valid url and creatorId.");
  }

  const { url, creatorId } = parsed.data;
  const platform = detectPlatform(url);

  let extractedInfluencers: FirecrawlInfluencer[] = [];

  try {
    extractedInfluencers = await fetchInfluencersFromFirecrawl(url, platform);
  } catch (error) {
    console.error("Firecrawl influencer extraction failed:", error);

    return {
      success: false,
      count: 0,
      influencers: [],
      message: "Influencer extraction failed.",
    };
  }

  if (!extractedInfluencers.length) {
    return {
      success: false,
      count: 0,
      influencers: [],
      message: "No influencer data extracted.",
    };
  }

  const normalizedInfluencers = extractedInfluencers.map((influencer, index) =>
    normalizeInfluencer({
      influencer,
      creatorId: buildCreatorId(creatorId, influencer, index),
      sourceProfileUrl: url,
      platform,
    })
  );

  // TODO: upsert normalizedInfluencers into PostgreSQL
  // await upsertCreators(normalizedInfluencers);

  // TODO: refresh or invalidate Redis cache
  // await invalidateCreatorSearchCache(platform);
  // await invalidateCreatorProfileCache(normalizedInfluencers.map((c) => c.creatorId));

  return {
    success: true,
    count: normalizedInfluencers.length,
    influencers: normalizedInfluencers,
  };
}

export async function batchIngestInfluencers(
  inputs: Array<{ url: string; creatorId: string }>
): Promise<IngestInfluencerResponse[]> {
  const results = await Promise.all(
    inputs.map((input) => ingestFirecrawlInfluencer(input))
  );

  return results;
}

async function fetchInfluencersFromFirecrawl(
  sourceUrl: string,
  platform: Platform
): Promise<FirecrawlInfluencer[]> {
  const apiKey = process.env.FIRECRAWL_API_KEY;

  if (!apiKey) {
    throw new Error("Missing FIRECRAWL_API_KEY");
  }

  const prompt =
    `Extract influencer profile information from this page: ${sourceUrl}. ` +
    `Platform: ${platform}. ` +
    "Return creator details including name, handle, bio, follower count, " +
    "following count, post count, verification status, niche, engagement rate, " +
    "average likes, average comments, average views, profile url, profile image, " +
    "location, and contact email if available.";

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
    throw new Error(
      `Firecrawl request failed: ${response.status} - ${errorText}`
    );
  }

  const result = await response.json();
  const influencers = result?.data?.json?.influencers;

  if (!Array.isArray(influencers)) {
    return [];
  }

  return influencers;
}

function normalizeInfluencer(input: {
  influencer: FirecrawlInfluencer;
  creatorId: string;
  sourceProfileUrl: string;
  platform: Platform;
}): CreatorProfile {
  const { influencer, creatorId, sourceProfileUrl, platform } = input;
  const now = new Date().toISOString();

  const handle =
    sanitizeHandle(influencer.handle) ||
    extractHandleFromUrl(influencer.profileUrl || sourceProfileUrl) ||
    creatorId.toLowerCase();

  const name = safeText(influencer.name) || handle;
  const bio = safeNullableText(influencer.bio);
  const niche = safeNullableText(influencer.niche);

  const followerCount = safeNumber(influencer.followerCount);
  const followingCount = safeNumber(influencer.followingCount);
  const postCount = safeNumber(influencer.postCount);
  const engagementRate = safeNumber(influencer.engagementRate);
  const averageLikes = safeNumber(influencer.averageLikes);
  const averageComments = safeNumber(influencer.averageComments);
  const averageViews = safeNumber(influencer.averageViews);

  const profileUrl = safeText(influencer.profileUrl) || sourceProfileUrl;
  const profileImage = safeNullableText(influencer.profileImage);
  const location = safeNullableText(influencer.location);
  const contactEmail = safeNullableText(influencer.contactEmail);

  const ranking = computeInfluencerRanking({
    followerCount,
    engagementRate,
    verificationStatus: Boolean(influencer.verificationStatus),
    hasBio: Boolean(bio),
    hasProfileImage: Boolean(profileImage),
    hasEmail: Boolean(contactEmail),
  });

  return {
    creatorId,
    platform,
    handle,
    name,
    bio,
    followerCount,
    followingCount,
    postCount,
    verificationStatus: Boolean(influencer.verificationStatus),
    niche,
    engagementRate,
    averageLikes,
    averageComments,
    averageViews,
    profileUrl,
    profileImage,
    location,
    contactEmail,
    searchableText: buildSearchableText({
      name,
      handle,
      bio,
      niche,
      location,
      platform,
    }),
    ranking,
    sync: {
      ingestedFrom: "firecrawl",
      schemaVersion: 1,
    },
    isActive: true,
    createdAt: now,
    updatedAt: now,
  };
}

function buildCreatorId(
  baseCreatorId: string,
  influencer: FirecrawlInfluencer,
  index: number
): string {
  const handle = sanitizeHandle(influencer.handle);
  if (handle) {
    return `${baseCreatorId}_${handle}`;
  }

  const profileUrl = safeText(influencer.profileUrl);
  if (profileUrl) {
    return `${baseCreatorId}_${hashString(profileUrl)}`;
  }

  return `${baseCreatorId}_${index + 1}`;
}

function buildSearchableText(input: {
  name: string;
  handle: string;
  bio: string | null;
  niche: string | null;
  location: string | null;
  platform: Platform;
}): string {
  return [
    input.name,
    input.handle,
    input.bio ?? "",
    input.niche ?? "",
    input.location ?? "",
    input.platform,
  ]
    .join(" ")
    .trim()
    .toLowerCase();
}

function detectPlatform(url: string): Platform {
  const lower = url.toLowerCase();

  if (lower.includes("youtube.com") || lower.includes("youtu.be")) {
    return "youtube";
  }

  if (lower.includes("instagram.com")) {
    return "instagram";
  }

  if (lower.includes("tiktok.com")) {
    return "tiktok";
  }

  if (lower.includes("x.com") || lower.includes("twitter.com")) {
    return "x";
  }

  return "unknown";
}

function extractHandleFromUrl(url: string): string {
  try {
    const parsed = new URL(url);
    const pathParts = parsed.pathname.split("/").filter(Boolean);

    if (!pathParts.length) {
      return "";
    }

    return sanitizeHandle(pathParts[0]);
  } catch {
    return "";
  }
}

function sanitizeHandle(handle?: string): string {
  if (!handle) {
    return "";
  }

  return handle.replace("@", "").trim().toLowerCase();
}

function safeText(value?: string | null): string {
  if (typeof value !== "string") {
    return "";
  }

  return value.trim();
}

function safeNullableText(value?: string | null): string | null {
  const text = safeText(value);
  return text ? text : null;
}

function safeNumber(value: unknown): number {
  const numberValue = typeof value === "number" ? value : Number(value ?? 0);
  return Number.isFinite(numberValue) ? numberValue : 0;
}

function computeInfluencerRanking(input: {
  followerCount: number;
  engagementRate: number;
  verificationStatus: boolean;
  hasBio: boolean;
  hasProfileImage: boolean;
  hasEmail: boolean;
}): {
  score: number;
  reachScore: number;
  engagementScore: number;
  qualityScore: number;
} {
  const reachScore = round(
    Math.min(Math.log10(input.followerCount + 1) / 6, 1),
    2
  );

  const engagementScore = round(
    Math.min(input.engagementRate / 10, 1),
    2
  );

  const qualitySignals = [
    input.verificationStatus,
    input.hasBio,
    input.hasProfileImage,
    input.hasEmail,
  ].filter(Boolean).length;

  const qualityScore = round(qualitySignals / 4, 2);

  const score = round(
    reachScore * 0.4 +
    engagementScore * 0.4 +
    qualityScore * 0.2,
    4
  );

  return {
    score,
    reachScore,
    engagementScore,
    qualityScore,
  };
}

function hashString(input: string): string {
  let hash = 0;

  for (let i = 0; i < input.length; i++) {
    hash = (hash << 5) - hash + input.charCodeAt(i);
    hash |= 0;
  }

  return Math.abs(hash).toString(36);
}

function round(value: number, decimals: number): number {
  const factor = 10 ** decimals;
  return Math.round(value * factor) / factor;
}