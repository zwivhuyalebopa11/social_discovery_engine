import { NextRequest } from "next/server";
import { fail, ok } from "@/lib/api";
import { getSessionUser } from "@/lib/session";
import { campaignSchema } from "@/lib/validators";
import { createCampaign, listCampaigns } from "@/server/campaigns";

export async function GET() {
    const sessionUser = await getSessionUser();

    if (!sessionUser) {
        return fail("Unauthorized", 401);
    }

    const campaigns = await listCampaigns(sessionUser.userId);
    return ok(campaigns);
}

export async function POST(req: NextRequest) {
    const sessionUser = await getSessionUser();

    if (!sessionUser) {
        return fail("Unauthorized", 401);
    }

    try {
        const body = await req.json();
        const parsed = campaignSchema.safeParse(body);

        if (!parsed.success) {
            return fail("Invalid campaign data", 422);
        }

        const campaign = await createCampaign({
            userId: sessionUser.userId,
            ...parsed.data,
        });

        return ok(campaign, 201);
    } catch (error) {
        console.error("Create campaign error:", error);
        return fail("Failed to create campaign", 500);
    }
}