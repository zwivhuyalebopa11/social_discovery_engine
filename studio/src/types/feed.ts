export type Platform = "instagram" | "youtube" | "tiktok";

export type FeedMedia = {
  id?: string;
  type: "image" | "video";
  url: string;
  thumbnailUrl?: string | null;
  position?: number;
};

export type FeedPost = {
  id: string;
  platform: Platform;
  brandName: string;
  creatorName: string;
  creatorLocation?: string | null;
  creatorNiche?: string | null;
  creatorAvatarUrl?: string | null;
  caption?: string | null;
  postUrl?: string | null;
  profileUrl?: string | null;
  date?: string | null;
  views?: number | null;
  likes?: number | null;
  comments?: number | null;
  engagementRate?: number | null;
  media: FeedMedia[];
};