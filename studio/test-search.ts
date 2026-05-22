import FirecrawlApp from "@mendable/firecrawl-js";
import { z } from "zod";
import * as dotenv from "dotenv";

dotenv.config({ path: ".env.local" });
dotenv.config({ path: ".env" });

const firecrawl = new FirecrawlApp({ apiKey: process.env.FIRECRAWL_API_KEY });

async function testSearchLogic(query: string) {
  console.log(`\n--- Testing query: "${query}" ---`);
  
  const picukiUrl = `https://www.picuki.com/search/${encodeURIComponent(query)}`;
  console.log("Picuki URL:", picukiUrl);

  try {
    console.log("1. Trying extract...");
      const extractResponse = await firecrawl.extract({
      urls: [picukiUrl],
      prompt: `Extract a list of top influencer profiles relevant to the search query "${query}". Look for South African creators if possible. Extract their names, handles, profile picture URLs, follower counts, and a short bio.`,
      schema: z.object({
        influencers: z.array(z.object({
          name: z.string(),
          handle: z.string(),
          platform: z.enum(["Instagram", "TikTok", "YouTube"]).default("Instagram"),
          profileUrl: z.string(),
          followerCount: z.string().optional(),
          bio: z.string().optional(),
          imageUrl: z.string().optional()
        }))
      })
    } as any);

    console.log("Extract Response summary:", !!extractResponse, extractResponse?.success, !!extractResponse?.data);
    const extData = extractResponse?.data as any;
    if (extData?.influencers) {
      console.log("Extracted items:", extData.influencers.length);
    } else {
        console.log("Full Extract Response Data:", extractResponse?.data);
        console.log("Full Extract Error:", extractResponse?.error);
    }

    const data = extractResponse?.data as any;
    if (!extractResponse?.success || !data?.influencers || data.influencers.length === 0) {
      console.log("2. Falling back to search...");
      const searchRes = await firecrawl.search(`site:picuki.com OR site:tiktok.com/@ OR site:youtube.com/c "${query}" South Africa`);
      
      console.log("Search Response web present?", !!searchRes?.web);
      
      if (searchRes && searchRes.web) {
        console.log(`Search items: ${searchRes.web.length}`);
        
        const mapped = searchRes.web.map((item: any) => ({
          name: item.title?.replace(/\| Picuki.*/, '').trim() || query,
          handle: item.url?.split('/').pop() || '',
          platform: item.url?.includes('picuki') ? 'Instagram' : item.url?.includes('tiktok') ? 'TikTok' : 'YouTube',
          profileUrl: item.url || '',
          bio: item.description?.substring(0, 100) + "..."
        }));
        
        console.log(`Mapped search results count: ${mapped.length}`);
        if(mapped.length > 0) {
           console.log("Sample mapped item:", mapped[0]);
        }
      }
    } else {
      console.log(`Extracted items: ${data.influencers.length}`);
      console.log("Sample extracted item:", data.influencers[0]);
    }
  } catch (e) {
    console.error("Test failed:", e);
  }
}

async function run() {
  await testSearchLogic("gaming influencer");
  await testSearchLogic("fashion");
}

run();
