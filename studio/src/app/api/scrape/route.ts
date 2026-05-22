import { NextRequest } from "next/server";
import { z } from "zod";
import { fail, ok } from "@/lib/api";
import { getSessionUser } from "@/lib/session";
import { createScrapeJob } from "@/server/scrape";

const schema = z.object({
  sourceUrl: z.string().url(),
  platform: z.string().optional().nullable(),
});

export async function POST(req: NextRequest) {
  const sessionUser = await getSessionUser();

  if (!sessionUser) {
    return fail("Unauthorized", 401);
  }

  try {
    const body = await req.json();
    const parsed = schema.safeParse(body);

    if (!parsed.success) {
      return fail("Invalid scrape request", 422);
    }

    const job = await createScrapeJob({
      sourceUrl: parsed.data.sourceUrl,
      platform: parsed.data.platform,
      requestedBy: sessionUser.userId,
    });

    return ok(job, 201);
  } catch (error) {
    console.error("Scrape job error:", error);
    return fail("Failed to create scrape job", 500);
  }
}