import { NextRequest, NextResponse } from "next/server";
import { ingestCreatorProfile } from "@/lib/ingest/ingestCreatorProfile";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    const url = String(body.url || "").trim();
    const creatorId = String(body.creatorId || "").trim();

    if (!url) {
      return NextResponse.json(
        { error: "URL is required" },
        { status: 400 }
      );
    }

    if (!creatorId) {
      return NextResponse.json(
        { error: "creatorId is required" },
        { status: 400 }
      );
    }

    const result = await ingestCreatorProfile({ url, creatorId });

    return NextResponse.json(result);
  } catch (error) {
    console.error("Ingest API error:", error);

    return NextResponse.json(
      { error: "Failed to ingest creator profile" },
      { status: 500 }
    );
  }
}