import { db } from "@/lib/db";

export async function createScrapeJob(input: {
  sourceUrl: string;
  platform?: string | null;
  requestedBy?: string | null;
}) {
  const result = await db.query(
    `
    insert into scrape_jobs (
      source_type,
      source_url,
      platform,
      requested_by,
      status
    )
    values ($1, $2, $3, $4, 'queued')
    returning *
    `,
    ["profile", input.sourceUrl, input.platform ?? null, input.requestedBy ?? null]
  );

  return result.rows[0];
}