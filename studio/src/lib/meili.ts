import { Meilisearch } from "meilisearch";

declare global {
    var __meiliClient__: Meilisearch | undefined;
}

const host = process.env.MEILI_HOST;
const apiKey = process.env.MEILI_MASTER_KEY;

if (!host) {
    throw new Error("MEILI_HOST is missing in environment variables");
}

if (!apiKey) {
    throw new Error("MEILI_MASTER_KEY is missing in environment variables");
}

// ─────────────────────────────────────────────

export const meili =
    global.__meiliClient__ ??
    new Meilisearch({
        host,
        apiKey,
    });

if (process.env.NODE_ENV !== "production") {
    global.__meiliClient__ = meili;
}
// ─────────────────────────────────────────────
// INDEX NAME
// ─────────────────────────────────────────────

export const CREATORS_INDEX = "creators";

// ─────────────────────────────────────────────
// TYPE (what gets stored in Meilisearch)
// ─────────────────────────────────────────────

export type MeiliCreator = {
    id: string;
    displayName: string;
    handle: string;
    platform: string;

    bio: string | null;
    primaryNiche: string | null;
    location: string | null;

    avatarUrl: string | null;
    profileUrl: string | null;

    followers: number;

    // ranking field (computed in sync layer)
    searchScore: number;

    updatedAt: string;
};

// ─────────────────────────────────────────────
// INDEX SETUP (THIS WAS MISSING)
// ─────────────────────────────────────────────

export async function setupMeiliIndex(): Promise<void> {
    const index = meili.index(CREATORS_INDEX);

    // Create index if not exists
    try {
        await meili.createIndex(CREATORS_INDEX, {
            primaryKey: "id",
        });
    } catch (e) {
        // ignore if already exists
    }

    // What users can search
    await index.updateSearchableAttributes([
        "displayName",
        "handle",
        "bio",
        "primaryNiche",
        "location",
        "platform",
    ]);

    // Filters (for UI filtering)
    await index.updateFilterableAttributes([
        "platform",
        "primaryNiche",
        "location",
        "followers",
    ]);

    // Sorting (critical for ranking system)
    await index.updateSortableAttributes([
        "searchScore",
        "followers",
        "updatedAt",
    ]);

    // Ranking rules (Meili internal relevance system)
    await index.updateRankingRules([
        "words",
        "typo",
        "proximity",
        "attribute",
        "sort",
        "exactness",
    ]);

    // Typo tolerance (better UX)
    await index.updateTypoTolerance({
        enabled: true,
        minWordSizeForTypos: {
            oneTypo: 4,
            twoTypos: 8,
        },
    });

    console.log("[Meili] Index setup complete.");
}