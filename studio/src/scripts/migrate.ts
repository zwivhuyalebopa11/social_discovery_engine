import { config } from "dotenv";
import path from "path";
config({ path: path.join(__dirname, "../../.env") });
config({ path: path.join(__dirname, "../../.env.local") });

import { db } from "../lib/db";
import fs from "fs";

async function migrate() {
    try {
        console.log("Starting database migration...");
        const sqlPath = path.join(__dirname, "../sql/schema.sql");
        const sqlQuery = fs.readFileSync(sqlPath, { encoding: "utf-8" });
        
        await db.query(sqlQuery);
        console.log("Migration executed successfully!");
        process.exit(0);
    } catch (error) {
        console.error("Migration failed:", error);
        process.exit(1);
    }
}

migrate();
