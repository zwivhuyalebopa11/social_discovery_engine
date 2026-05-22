import FirecrawlApp from "@mendable/firecrawl-js";
import * as dotenv from "dotenv";

dotenv.config({ path: ".env.local" });
dotenv.config({ path: ".env" });

const firecrawl = new FirecrawlApp({
  apiKey: process.env.FIRECRAWL_API_KEY,
});

type SearchResultWithData = {
  data?: unknown;
};

async function testSearch() {
  try {
    const searchRes = await firecrawl.search("test search query", {
      limit: 5,
    });

    console.log("Search Result Keys:", Object.keys(searchRes));
    console.log("Search Result Array?", Array.isArray(searchRes));

    const maybeWithData = searchRes as SearchResultWithData;

    if ("data" in maybeWithData) {
      console.log(
        "Search Result Data Array?",
        Array.isArray(maybeWithData.data)
      );
      console.log("Search data:", maybeWithData.data);
    } else {
      console.log("Search result:", searchRes);
    }
  } catch (e: unknown) {
    if (e instanceof Error) {
      console.error("Search failed:", e.message);
    } else {
      console.error("Search failed:", e);
    }
  }
}

testSearch();