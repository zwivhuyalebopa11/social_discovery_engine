import { db } from "@/lib/db";
import { meili, CREATORS_INDEX, type MeiliCreator } from "@/lib/meili";
export async function indexCreator(creatorId: string) {
    const result = await db.query(
        `
    SELECT
      c.id,
      c.display_name,
      c.handle,
      c.platform,
      c.bio,
      c.primary_niche,
      c.location,
      c.avatar_url,
      c.profile_url,
      c.followers,
      c.updated_at
    FROM creators c
    WHERE c.id = $1
    LIMIT 1
    `,
        [creatorId]
    );

    const row = result.rows[0];
    if (!row) return;

    await meili.index(CREATORS_INDEX).addDocuments([
        {
            id: row.id,
            displayName: row.display_name,
            handle: row.handle,
            platform: row.platform,
            bio: row.bio,
            primaryNiche: row.primary_niche,
            location: row.location,
            avatarUrl: row.avatar_url,
            profileUrl: row.profile_url,
            followers: Number(row.followers ?? 0),
            searchScore: Number(row.followers ?? 0),
            updatedAt: new Date(row.updated_at).toISOString(),
        },
    ]);
}
function getPlatformBoost(platform: string | null | undefined): number {
    switch ((platform ?? "").toLowerCase()) {
        case "youtube":
            return 3; // strong long-form value + searchability
        case "tiktok":
            return 3; // viral discovery
        case "instagram":
            return 2;
        default:
            return 1;
    }
}
function computeSearchScore(row: any): number {
    const followers = Number(row.followers ?? 0);

    const followerScore = Math.log10(followers + 1) * 10;

    const updatedAt = new Date(row.updatedAt ?? Date.now());
    const days = (Date.now() - updatedAt.getTime()) / 86400000;

    const recencyBoost = Math.max(0, 10 - days * 0.4);

    const platformBoost =
        row.platform === "tiktok" ? 3 :
            row.platform === "instagram" ? 2 :
                1;

    return followerScore + recencyBoost + platformBoost;
}

function mapCreator(row: any): MeiliCreator {
    return {
        id: row.id,
        displayName: row.displayName ?? "",
        handle: row.handle ?? "",
        platform: row.platform ?? "",
        bio: row.bio ?? null,
        primaryNiche: row.primaryNiche ?? null,
        location: row.location ?? null,
        avatarUrl: row.avatarUrl ?? null,
        profileUrl: row.profileUrl ?? null,
        followers: Number(row.followers ?? 0),

        searchScore: computeSearchScore(row),

        updatedAt: new Date(row.updatedAt).toISOString(),
    };
}

export async function syncAllCreators() {
    console.log("[Sync] Starting creator sync...");

    const result = await db.query(`
       SELECT
  c.id,
  c.display_name,
  c.handle,
  c.platform,
  c.bio,
  c.primary_niche,
  c.location,
  c.avatar_url,
  c.profile_url,
  c.followers,
  c.updated_at
FROM creators c
    `);

    const docs = result.rows.map(mapCreator);

    const BATCH = 500;

    for (let i = 0; i < docs.length; i += BATCH) {
        const batch = docs.slice(i, i + BATCH);
        await meili.index(CREATORS_INDEX).addDocuments(batch);

        console.log(`[Meili] Batch ${i / BATCH + 1} indexed`);
    }

    console.log(`[Meili] Done. Total: ${docs.length}`);
}