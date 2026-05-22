import { NextRequest, NextResponse } from "next/server";
import { findCreators, parseSearchInput } from "@/lib/search";
import { rankCreators } from "@/lib/ranking";
import Firecrawl from "@mendable/firecrawl-js";


const firecrawl = new Firecrawl({
  apiKey: process.env.FIRECRAWL_API_KEY,
});

export async function GET(request: Request) {
  // Your search logic here
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const input = String(body.query || "").trim();

    if (!input) {
      return NextResponse.json(
        { error: "Search query is required" },
        { status: 400 }
      );
    }

    const filters = parseSearchInput(input);
    const result = await findCreators(filters);

    return NextResponse.json({
      ...result,
      data: rankCreators(result.data),
    });
  } catch (error) {
    console.error("Creator search route error:", error);

    return NextResponse.json(
      { error: "Failed to search creators" },
      { status: 500 }
    );
  }
}