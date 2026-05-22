import { Pool } from "pg";
import * as path from "path";
import * as dotenv from "dotenv";

dotenv.config({ path: path.resolve(process.cwd(), ".env") });

async function setupDb() {
  const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
  });

  try {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS influencers (
          id SERIAL PRIMARY KEY,
          name VARCHAR(255),
          handle VARCHAR(255) NOT NULL,
          platform VARCHAR(50) NOT NULL,
          profile_url TEXT,
          follower_count INTEGER DEFAULT 0,
          bio TEXT,
          image_url TEXT,
          last_scraped_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          UNIQUE(handle, platform)
      );
    `);
    console.log("Successfully setup 'influencers' table.");
  } catch (err) {
    console.error("Error setting up DB:", err);
  } finally {
    pool.end();
  }
}

setupDb();
