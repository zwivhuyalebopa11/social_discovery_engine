import { db } from "@/lib/db";

async function processNextJob() {
  const client = await db.connect();

  try {
    await client.query("BEGIN");

    const selectSql = `
      SELECT *
      FROM sync_jobs
      WHERE status = 'queued'
      ORDER BY priority DESC, scheduled_at ASC
      LIMIT 1
      FOR UPDATE SKIP LOCKED
    `;

    const selected = await client.query(selectSql);

    if (selected.rows.length === 0) {
      await client.query("COMMIT");
      return null;
    }

    const job = selected.rows[0];

    const markRunningSql = `
      UPDATE sync_jobs
      SET status = 'running',
          started_at = NOW(),
          attempts = attempts + 1
      WHERE id = $1
      RETURNING *
    `;

    const running = await client.query(markRunningSql, [job.id]);

    await client.query("COMMIT");
    return running.rows[0];
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

async function markJobSuccess(jobId: string) {
  await db.query(
    `
    UPDATE sync_jobs
    SET status = 'success',
        completed_at = NOW()
    WHERE id = $1
  `,
    [jobId]
  );
}

async function markJobFailed(jobId: string, errorMessage: string) {
  await db.query(
    `
    UPDATE sync_jobs
    SET status = 'failed',
        last_error = $2,
        completed_at = NOW()
    WHERE id = $1
  `,
    [jobId, errorMessage]
  );
}

async function runWorker() {
  try {
    const job = await processNextJob();

    if (!job) {
      console.log("No queued sync jobs found.");
      return;
    }

    console.log("Processing sync job:", job.id);

    // TODO:
    // 1. Call Firecrawl / scraper here using job.source_url
    // 2. Normalize results
    // 3. Update creators / creator_profiles / creator_content
    // 4. Invalidate Redis profile/search caches if needed

    await markJobSuccess(job.id);
    console.log("Sync job completed:", job.id);
  } catch (error) {
    console.error("Sync worker failed:", error);

    if (
      error &&
      typeof error === "object" &&
      "jobId" in error &&
      typeof (error as { jobId?: unknown }).jobId === "string"
    ) {
      await markJobFailed(
        (error as { jobId: string }).jobId,
        error instanceof Error ? error.message : "Unknown sync error"
      );
    }
  }
}

runWorker().catch((error) => {
  console.error("Worker crashed:", error);
  process.exit(1);
});