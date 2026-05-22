import FirecrawlApp from "@mendable/firecrawl-js";
import { z } from "zod";
import * as dotenv from "dotenv";

dotenv.config({ path: ".env.local" });
dotenv.config({ path: ".env" });

const firecrawl = new FirecrawlApp({ apiKey: process.env.FIRECRAWL_API_KEY });

async function test() {
  const query = "test";
  const picukiUrl = `https://www.picuki.com/search/${encodeURIComponent(query)}`;
  console.log("Trying extract...");
  try {
    const extractResponse = await firecrawl.extract([picukiUrl], {
      prompt: "Extract a list of top influencer profiles",
      schema: z.object({
        influencers: z.array(z.object({
          name: z.string(),
        }))
      })
    });
    console.log("Extract success:", extractResponse.success);
    console.log(extractResponse);
  } catch (e) {
    console.error("Extract failed:", e.message || e);
  }

  console.log("Trying search...");
  try {
    const searchRes = await firecrawl.search("test");
    console.log("Search success:", searchRes.success);
  } catch (e) {
    console.error("Search failed:", e.message || e);
  }
}

test();
