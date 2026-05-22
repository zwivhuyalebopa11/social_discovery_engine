import { db } from "@/lib/db";

export async function createCampaign(input: {
  userId: string;
  name: string;
  brand?: string | null;
  objective?: string | null;
  budgetMin?: number | null;
  budgetMax?: number | null;
  location?: string | null;
}) {
  const result = await db.query(
    `
    insert into campaigns (
      user_id, name, brand, objective, budget_min, budget_max, location
    )
    values ($1, $2, $3, $4, $5, $6, $7)
    returning *
    `,
    [
      input.userId,
      input.name,
      input.brand ?? null,
      input.objective ?? null,
      input.budgetMin ?? null,
      input.budgetMax ?? null,
      input.location ?? null,
    ]
  );

  return result.rows[0];
}

export async function listCampaigns(userId: string) {
  const result = await db.query(
    `
    select *
    from campaigns
    where user_id = $1
    order by created_at desc
    `,
    [userId]
  );

  return result.rows;
}