import { searchInfluencers } from "./src/server/search";
import * as path from "path";
import * as dotenv from "dotenv";
import { db } from "./src/lib/db";

dotenv.config({ path: path.resolve(process.cwd(), ".env") });

async function verify() {
  console.log("Searching and verifying DB Insertion...");
  const results = await searchInfluencers("chef");
  console.log(`Search completed. Total results: ${results.length}`);

  try {
     const count = await db.query("SELECT COUNT(*) FROM influencers");
     console.log(`Influencers currently stored in normalized Postgres Database: ${count.rows[0].count}`);
  } catch (err) {
     console.error("DB count verification failed:", err);
  }
}

verify().then(() => process.exit(0));
