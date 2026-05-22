
export type UserRole = 'marketer' | 'creator';

export interface User {
  userId: string;
  role: UserRole;
  name: string;
  email: string;
  avatarUrl?: string;
}

export type PlatformType = 'tiktok' | 'instagram' | 'youtube' | 'x' | 'unknown';

export interface Creator {
  creatorId: string;
  displayName: string;
  username: string;
  platform: PlatformType;
  avatarUrl?: string;
  primaryNiche?: string;
  location?: string;
  followersCount?: number;
  engagementRate?: number;
  avgViews?: number;
}


export type CampaignStatus = 'open' | 'active' | 'completed' | 'draft';

export interface Campaign {
  campaignId: string;
  marketerId: string;
  name: string;
  brief: string;
  budget: string;
  platform: string;
  status: CampaignStatus;
  deliverables: string;
  objective: 'Traffic' | 'Sales' | 'Awareness';
  timeline: string;
}

export type BidType = 'new_content' | 'past_campaign';

export interface Bid {
  bidId: string;
  campaignId: string;
  creatorId: string;
  bidType: BidType;
  referencedPostId?: string;
  price: string;
  proposal: string;
  status: 'pending' | 'accepted' | 'rejected';
}
