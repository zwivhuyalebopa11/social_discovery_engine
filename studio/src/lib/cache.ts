import crypto from "crypto";
import { redis } from "@/lib/redis";

export type CreatorSearchFilters = {
  query?: string;
  platform?: string;
  location?: string;
  minFollowers?: number;
  maxFollowers?: number;
  minEngagementRate?: number;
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

function sha256(input: string): string {
  return crypto.createHash("sha256").update(input).digest("hex");
}

export function buildCreatorSearchKey(filters: CreatorSearchFilters): string {
  const normalized = {
    query: normalizeText(filters.query),
    platform: normalizeText(filters.platform),
    location: normalizeText(filters.location),
    minFollowers: normalizeNumber(filters.minFollowers),
    maxFollowers: normalizeNumber(filters.maxFollowers),
    minEngagementRate: normalizeNumber(filters.minEngagementRate),
    page: normalizeNumber(filters.page) ?? 1,
    limit: normalizeNumber(filters.limit) ?? 20,
    sortBy: filters.sortBy || "relevance",
  };

  const raw = JSON.stringify(normalized);
  const hash = sha256(raw).slice(0, 32);

  return `search:creators:v1:${hash}`;
}

export function buildCreatorProfileKey(platform: string, username: string): string {
  return `creator:profile:v1:${normalizeText(platform)}:${normalizeText(username)}`;
}

export async function getJsonCache<T>(key: string): Promise<T | null> {
  const value = await redis.get(key);

  if (!value) {
    return null;
  }

  try {
    return JSON.parse(value) as T;
  } catch (error) {
    console.error("Failed to parse Redis cache value:", key, error);
    return null;
  }
}

export async function setJsonCache(
  key: string,
  value: unknown,
  ttlSeconds: number
): Promise<void> {
  await redis.set(key, JSON.stringify(value), "EX", ttlSeconds);
}

export async function deleteCache(key: string): Promise<void> {
  await redis.del(key);
}

export async function setLock(key: string, ttlSeconds: number): Promise<boolean> {
  const result = await redis.set(key, JSON.stringify(value), {
    EX: ttlSeconds,
  });