import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/admin-auth";

// GET /api/admin/scrape-jobs
// Returns recent scrape jobs for the admin dashboard queue panel
export async function GET(req: NextRequest) {
    const admin = await requireAdmin();
    if (!admin) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
    }

    const result = await db.query(
        `
    SELECT
      id,
      source_url,
      platform,
      status,
      requested_by,
      created_at,
      finished_at,
      error_message
    FROM scrape_jobs
    ORDER BY created_at DESC
    LIMIT 50
    `
    );

    return NextResponse.json({ data: result.rows });
}