// src/app/api/test-firecrawl/route.ts
import { NextResponse } from "next/server";
import Firecrawl from "@mendable/firecrawl-js";

export async function GET() {
  try {
    if (!process.env.FIRECRAWL_API_KEY) {
      return NextResponse.json(
        { error: "Missing FIRECRAWL_API_KEY" },
        { status: 500 }
      );
    }

    const firecrawl = new Firecrawl({
      apiKey: process.env.FIRECRAWL_API_KEY,
    });

    const result = await firecrawl.scrape("https://www.youtube.com", {
      formats: ["markdown"],
    });



    return NextResponse.json({
      ok: true,
      hasMarkdown: !!result.markdown,
      title: result.metadata?.title ?? null,
    });
  } catch (error: any) {
    return NextResponse.json(
      {
        ok: false,
        error: error?.message || "Firecrawl test failed",
      },
      { status: 500 }
    );
  }
}