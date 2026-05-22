import { meili, CREATORS_INDEX } from "@/lib/meili";


export async function smartSearchCreators(query: string, filters?: any) {
    const index = meili.index(CREATORS_INDEX);

    const isHandleSearch = query.startsWith("@");

    const result = await index.search(query.replace("@", ""), {
        limit: 30,

        sort: ["searchScore:desc"],

        filter: buildFilters(filters),

        // 🔥 boosts exact matches like Instagram search
        matchingStrategy: "all",
    });

    let hits = result.hits;

    // 🔥 extra boost: exact handle match goes to top
    if (isHandleSearch) {
        hits = hits.sort((a: any, b: any) => {
            const aExact = a.handle === query.slice(1) ? 1 : 0;
            const bExact = b.handle === query.slice(1) ? 1 : 0;
            return bExact - aExact;
        });
    }

    return hits;
}

function buildFilters(filters: any): string {
    const parts: string[] = [];

    if (filters.platform) {
        parts.push(`platform = ${filters.platform}`);
    }

    if (filters.minFollowers) {
        parts.push(`followers >= ${filters.minFollowers}`);
    }

    if (filters.maxFollowers) {
        parts.push(`followers <= ${filters.maxFollowers}`);
    }

    if (filters.niche) {
        parts.push(`primaryNiche = ${filters.niche}`);
    }

    return parts.join(" AND ");
}

export async function searchCreators(query: string, filters?: any) {
    const index = meili.index(CREATORS_INDEX);

    const result = await index.search(query, {
        limit: 30,

        // 🔥 CORE: use your computed ranking field
        sort: ["searchScore:desc"],

        filter: buildFilters(filters),
    });

    return result.hits;
}