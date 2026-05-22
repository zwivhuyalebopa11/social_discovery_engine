import { z } from "zod";
import Firecrawl from "@mendable/firecrawl-js";

if (!process.env.FIRECRAWL_API_KEY) {
  throw new Error("Missing FIRECRAWL_API_KEY");
}
export const firecrawl = new Firecrawl({
  apiKey: process.env.FIRECRAWL_API_KEY,
});

const InfluencerSchema = z.object({
  name: z.string(),
  handle: z.string(),
  platform: z.string(),
  bio: z.string().nullable(),
  followerCount: z.number().optional(),
  verificationStatus: z.boolean().optional(),
  niche: z.string().optional(),
  engagementRate: z.number().optional(),
  profileUrl: z.string().optional(),
  profileImage: z.string().optional(),
  location: z.string().nullable().optional(),
  contactEmail: z.string().nullable().optional(),
});

export type Influencer = z.infer<typeof InfluencerSchema>;

export interface IngestResponse {
  success: boolean;
  count: number;
  influencers: Influencer[];
}

export async function ingestFirecrawlInfluencer(
  url: string,
  creatorId: string
): Promise<IngestResponse> {
  try {
    const result = await firecrawl.scrape(url, {
      formats: [
        {
          type: "json",
          schema: InfluencerSchema,
          prompt:
            "Extract all influencer profile information from this page. Include name, handle, platform, bio, follower count, verification status, niche/category, engagement metrics, and any contact information available.",
        },
      ],
      onlyMainContent: true,
      blockAds: true,
      timeout: 30000,
      removeBase64Images: true,
    });

    const jsonData = result.json;

    if (!jsonData) {
      throw new Error("No JSON data returned from Firecrawl");
    }

    const influencersRaw = Array.isArray(jsonData) ? jsonData : [jsonData];

    const validatedInfluencers = influencersRaw
      .filter((inf): inf is Record<string, unknown> => !!inf && typeof inf === "object")
      .map((influencer) => InfluencerSchema.parse(influencer));

    const response = await fetch("/api/ingest", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        url,
        creatorId,
        influencers: validatedInfluencers,
      }),
    });

    const resultData = await response.json();

    if (!response.ok) {
      throw new Error(resultData.error || "Firecrawl ingestion failed");
    }

    return resultData as IngestResponse;
  } catch (error) {
    console.error("Influencer ingest error:", error);
    throw error;
  }
}

export async function batchIngestInfluencers(
  urls: Array<{ url: string; creatorId: string }>
): Promise<IngestResponse[]> {
  try {
    const job = await firecrawl.batchScrape(
      urls.map((u) => u.url),
      {
        options: {
          formats: [
            {
              type: "json",
              schema: InfluencerSchema,
              prompt:
                "Extract comprehensive influencer profile data including name, handle, platform, bio, follower count, verification status, niche, engagement rate, and contact details if available.",
            },
          ],
          onlyMainContent: true,
          blockAds: true,
          removeBase64Images: true,
        },
        pollInterval: 2,
        timeout: 120,
      }
    );

    const docs = Array.isArray(job.data) ? job.data : [];

    return docs.map((doc) => {
      const jsonData = doc.json;
      const influencersRaw = Array.isArray(jsonData)
        ? jsonData
        : jsonData
          ? [jsonData]
          : [];

      const influencers = influencersRaw
        .filter((inf): inf is Record<string, unknown> => !!inf && typeof inf === "object")
        .map((influencer) => InfluencerSchema.parse(influencer));

      return {
        success: influencers.length > 0,
        count: influencers.length,
        influencers,
      };
    });
  } catch (error) {
    console.error("Batch influencer ingest error:", error);
    throw error;
  }
}

// Optional backward-compatible alias if another file still imports this name
export const ingestFirecrawlPost = ingestFirecrawlInfluencer;