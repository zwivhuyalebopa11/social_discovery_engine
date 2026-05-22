import FirecrawlApp from "@mendable/firecrawl-js";
import { config } from "dotenv";
config();

const firecrawl = new FirecrawlApp({
  apiKey: process.env.FIRECRAWL_API_KEY,
});

async function main() {
  const query = "david dobrik"; // A query more likely to have results
  const picukiUrl = `https://www.picuki.com/search/${encodeURIComponent(query)}`;

  console.log("Testing scrape with json options...");
  try {
    const scrapeResponse = await firecrawl.scrape(picukiUrl, {
      formats: ["json"],
      jsonOptions: {
        prompt: "Extract creator profiles and their recent public feed posts",
        schema: {
          type: "object",
          properties: {
            creators: { type: "array", items: { type: "object", properties: { name: { type: "string" }, handle: { type: "string" }, profileUrl: { type: "string" } } } },
            posts: { type: "array", items: { type: "object", properties: { platform: { type: "string" } } } }
          }
        }
      }
    } as any);
    console.log("Scrape Response:");
    console.dir(scrapeResponse, { depth: null });
  } catch (err) {
    console.error("Scrape Error:", err);
  }

  console.log("Testing search...");
  try {
    const searchRes = await firecrawl.search(`site:picuki.com "${query}" South Africa`);
    console.log("Search Response:");
    console.dir(searchRes, { depth: null });
  } catch (err) {
    console.error("Search Error:", err);
  }
}

main().catch(console.error);
