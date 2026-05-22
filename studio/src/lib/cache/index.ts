import { redis } from "@/lib/redis";

export async function getJsonCache<T>(key: string): Promise<T | null> {
    const value = await redis.get(key);

    if (!value) {
        return null;
    }

    try {
        return JSON.parse(value) as T;
    } catch (error) {
        console.error("Failed to parse Redis JSON for key:", key, error);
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

export async function setLock(
    key: string,
    ttlSeconds: number
): Promise<boolean> {
    const result = await redis.set(key, "1", "EX", ttlSeconds, "NX");
    return result === "OK";
}

export async function removeLock(key: string): Promise<void> {
    await redis.del(key);
}