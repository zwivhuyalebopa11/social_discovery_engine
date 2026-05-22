import { CreatorSearchResult } from "@/lib/search";

export function scoreCreator(creator: CreatorSearchResult): number {
  const followersScore = Math.min((creator.followersCount || 0) / 100000, 1) * 40;
  const engagementScore = Math.min((creator.engagementRate || 0) / 10, 1) * 40;
  const viewsScore = Math.min((creator.avgViews || 0) / 100000, 1) * 20;

  return Number((followersScore + engagementScore + viewsScore).toFixed(2));
}

export function rankCreators(creators: CreatorSearchResult[]): CreatorSearchResult[] {
  return [...creators].sort((a, b) => scoreCreator(b) - scoreCreator(a));
}