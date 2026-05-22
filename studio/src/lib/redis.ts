import { Redis } from "@upstash/redis";

function getRedisClient(): Redis {
  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;

  if (!url) {
    throw new Error("Missing UPSTASH_REDIS_REST_URL environment variable.");
  }

  if (!token) {
    throw new Error("Missing UPSTASH_REDIS_REST_TOKEN environment variable.");
  }

  return new Redis({
    url,
    token,
  });
}

declare global {
  // eslint-disable-next-line no-var
  var __upstashRedis__: Redis | undefined;
}

export const redis =
  global.__upstashRedis__ ?? getRedisClient();

if (process.env.NODE_ENV !== "production") {
  global.__upstashRedis__ = redis;
}