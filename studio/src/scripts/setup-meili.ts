import "dotenv/config";
import { setupMeiliIndex } from "@/lib/meili";

async function run() {
    try {
        console.log("[Meili] Setting up index...");
        await setupMeiliIndex();
        console.log("[Meili] Setup complete.");
        process.exit(0);
    } catch (err) {
        console.error("[Meili] Setup failed:", err);
        process.exit(1);
    }
}

run();