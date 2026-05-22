import FirecrawlApp from "@mendable/firecrawl-js";
import * as dotenv from "dotenv";

dotenv.config({ path: ".env.local" });
dotenv.config({ path: ".env" });

const firecrawl = new FirecrawlApp({ apiKey: process.env.FIRECRAWL_API_KEY });

async function testScrape() {
  try {
    const scrapeRes = await firecrawl.scrape("https://example.com", {
      formats: ["markdown"],
    });
    console.log("Scrape success:", !!scrapeRes);
    console.log("Keys:", Object.keys(scrapeRes));
  } catch (e) {
    console.error("Scrape failed:", e.message || e);
  }
}

testScrape();
