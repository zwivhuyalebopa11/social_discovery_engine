import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    const creatorProfileId = String(body.creatorProfileId || "").trim();
    const platform = String(body.platform || "").trim();
    const sourceUrl = String(body.sourceUrl || "").trim();
    const jobType = String(body.jobType || "scrape_profile").trim();

    if (!platform || !sourceUrl) {
      return NextResponse.json(
        { error: "platform and sourceUrl are required" },
        { status: 400 }
      );
    }

    const sql = `
      INSERT INTO sync_jobs (
        creator_profile_id,
        platform,
        source_url,
        job_type,
        status,
        priority,
        attempts,
        scheduled_at,
        created_at
      )
      VALUES ($1, $2, $3, $4, 'queued', 5, 0, NOW(), NOW())
      RETURNING id, status, job_type, platform, source_url, scheduled_at
    `;

    const values = [
      creatorProfileId || null,
      platform,
      sourceUrl,
      jobType,
    ];

    const result = await db.query(sql, values);

    return NextResponse.json({
      success: true,
      job: result.rows[0],
    });
  } catch (error) {
    console.error("Sync route error:", error);

    return NextResponse.json(
      { error: "Failed to create sync job" },
      { status: 500 }
    );
  }
}