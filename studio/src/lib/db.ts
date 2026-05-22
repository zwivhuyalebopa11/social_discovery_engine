import { Pool } from "pg";

declare global {
    // eslint-disable-next-line no-var
    var pgPool: Pool | undefined;
}

if (!process.env.DATABASE_URL) {
    throw new Error("DATABASE_URL is not set. Check your .env.local file.");
}

export const db =
    global.pgPool ??
    new Pool({
        connectionString: process.env.DATABASE_URL,
    });

if (process.env.NODE_ENV !== "production") {
    global.pgPool = db;
}