import { CreatorSearchFilters } from "@/lib/cache/keys";

export function parseSearchInput(input: string): CreatorSearchFilters {
  const clean = input.trim();

  const lower = clean.toLowerCase();

  const filters: CreatorSearchFilters = {
    query: clean,
    page: 1,
    limit: 20,
    sortBy: "relevance",
  };

  if (lower.includes("cape town")) {
    filters.location = "Cape Town";
  } else if (lower.includes("sandton")) {
    filters.location = "Sandton";
  } else if (lower.includes("joburg") || lower.includes("johannesburg")) {
    filters.location = "Johannesburg";
  }

  if (lower.includes("instagram")) {
    filters.platform = "instagram";
  } else if (lower.includes("tiktok")) {
    filters.platform = "tiktok";
  } else if (lower.includes("youtube")) {
    filters.platform = "youtube";
  } else if (lower.includes("twitter") || lower.includes("x ")) {
    filters.platform = "twitter";
  }

  if (lower.includes("lifestyle")) {
    filters.query = "lifestyle";
  } else if (lower.includes("fashion")) {
    filters.query = "fashion";
  } else if (lower.includes("tech")) {
    filters.query = "tech";
  }

  const rangeMatch = lower.match(/(\d+)k\s*-\s*(\d+)k/);
  if (rangeMatch) {
    filters.minFollowers = Number(rangeMatch[1]) * 1000;
    filters.maxFollowers = Number(rangeMatch[2]) * 1000;
  }

  return filters;
}