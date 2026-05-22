/**
 * One-time Meilisearch sync script.
 *
 * Run with:
 *   npx tsx src/scripts/sync-meili.ts
 *
 * This populates Meilisearch with all existing creators from Postgres.
 * After this, new creators are indexed automatically by the worker.
 */

import "dotenv/config";
import { setupMeiliIndex } from "@/lib/meili";
import { syncAllCreators } from "@/lib/meili-sync";


async function main() {
    console.log("[Sync] Setting up Meilisearch index...");
    await setupMeiliIndex();

    console.log("[Sync] Syncing creators from Postgres...");
    await syncAllCreators();

    console.log("[Sync] ✅ Done.");
    process.exit(0);
}

main().catch((err) => {
    console.error("[Sync] ❌ Failed:", err);
    process.exit(1);
});