import { Creator } from '@/lib/types';
import { db } from "@/lib/db";

export type IngestCreatorInput = {
  creatorId?: string;
  displayName?: string;
  primaryNiche?: string;
  bio?: string;
  location?: string;
  avatarUrl?: string;
  url?: string;
};

export async function ingestCreatorProfile(profileData: IngestCreatorInput) {
  const upsertQuery = `
    INSERT INTO creators (
      id,
      display_name,
      primary_niche,
      bio,
      location,
      avatar_url,
      updated_at,
      created_at
    )
    VALUES ($1, $2, $3, $4, $5, $6, NOW(), NOW())
    ON CONFLICT (id)
    DO UPDATE SET
      display_name = EXCLUDED.display_name,
      primary_niche = EXCLUDED.primary_niche,
      bio = EXCLUDED.bio,
      location = EXCLUDED.location,
      avatar_url = EXCLUDED.avatar_url,
      updated_at = NOW()
    RETURNING id;
  `;

  const queryParams = [
    profileData.creatorId,
    profileData.displayName || null,
    profileData.primaryNiche || null,
    profileData.bio || null,
    profileData.location || null,
    profileData.avatarUrl || null,
  ];

  const result = await db.query(upsertQuery, queryParams);

  return { success: true, creatorId: result.rows[0].id };
}