import { NextResponse } from "next/server";
import { redis } from "@/lib/redis";

export async function GET() {
    try {
        const testKey = "healthcheck:redis";
        const testValue = {
            ok: true,
            message: "Upstash Redis is connected",
            timestamp: new Date().toISOString(),
            region: "South Africa",
        };

        await redis.set(testKey, testValue, { ex: 60 });

        const value = await redis.get<typeof testValue>(testKey);

        return NextResponse.json({
            ok: true,
            provider: "upstash",
            data: value,
        });
    } catch (error) {
        console.error("Redis test failed:", error);

        return NextResponse.json(
            {
                ok: false,
                provider: "upstash",
                error: "Redis connection failed",
            },
            { status: 500 },
        );
    }
}