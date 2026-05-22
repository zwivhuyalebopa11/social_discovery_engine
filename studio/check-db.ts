import { Pool } from "pg";
import * as path from "path";
import * as dotenv from "dotenv";

dotenv.config({ path: path.resolve(process.cwd(), ".env") });

async function checkDb() {
  const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
  });

  try {
    const res = await pool.query(`
      SELECT column_name, data_type 
      FROM information_schema.columns 
      WHERE table_name = 'influencers';
    `);
    console.log("Table schema for 'influencers':");
    console.log(res.rows);
  } catch (err) {
    console.error("Error querying db:", err);
  } finally {
    pool.end();
  }
}

checkDb();
