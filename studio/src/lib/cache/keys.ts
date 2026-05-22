import crypto from "crypto";

export type CreatorSearchFilters = {
  query?: string;
  platform?: string;
  location?: string;
  minFollowers?: number;
  maxFollowers?: number;
  minEngagementRate?: number;
  campaignId?: string;
  page?: number;
  limit?: number;
  sortBy?: "relevance" | "followers" | "engagement";
};

function normalizeText(value?: string): string {
  return (value || "").trim().toLowerCase().replace(/\s+/g, " ");
}

function normalizeNumber(value?: number): number | null {
  if (value === undefined || value === null || Number.isNaN(value)) {
    return null;
  }
  return Number(value);
}

function normalizeSearchFilters(filters: CreatorSearchFilters) {
  return {
    query: normalizeText(filters.query),
    platform: normalizeText(filters.platform),
    location: normalizeText(filters.location),
    minFollowers: normalizeNumber(filters.minFollowers),
    maxFollowers: normalizeNumber(filters.maxFollowers),
    minEngagementRate: normalizeNumber(filters.minEngagementRate),
    campaignId: normalizeText(filters.campaignId),
    page: normalizeNumber(filters.page) ?? 1,
    limit: normalizeNumber(filters.limit) ?? 20,
    sortBy: filters.sortBy || "relevance",
  };
}

function sha256(input: string): string {
  return crypto.createHash("sha256").update(input).digest("hex");
}

export function buildCreatorSearchKey(
  filters: CreatorSearchFilters
): string {
  const normalized = normalizeSearchFilters(filters);
  const raw = JSON.stringify(normalized);
  const hash = sha256(raw).slice(0, 32);

  return `search:creators:v1:${hash}`;
}

export function buildCreatorProfileKey(params: {
  platform: string;
  username: string;
}): string {
  const platform = normalizeText(params.platform);
  const username = normalizeText(params.username);

  return `creator:profile:v1:${platform}:${username}`;
}

export function buildCreatorByIdKey(creatorId: string): string {
  return `creator:entity:v1:${creatorId}`;
}

export function buildStaleProfileKey(profileId: string): string {
  return `creator:stale:v1:${profileId}`;
}

export function buildSyncLockKey(params: {
  platform: string;
  username: string;
}): string {
  const platform = normalizeText(params.platform);
  const username = normalizeText(params.username);

  return `lock:sync:v1:${platform}:${username}`;
}
