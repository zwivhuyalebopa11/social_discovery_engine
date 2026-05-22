import { NextRequest, NextResponse } from "next/server";
import { getFeedPosts } from "@/server/feed-posts";

export async function GET(request: NextRequest) {
    const { searchParams } = new URL(request.url);
    const q = searchParams.get("q") || "";

    try {
        const posts = await getFeedPosts(q);
        return NextResponse.json({ posts });
    } catch (error) {
        console.error("Failed to fetch feed posts:", error);
        return NextResponse.json({ posts: [], error: "Failed to fetch feed posts" }, { status: 500 });
    }
}

