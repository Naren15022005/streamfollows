import { 
  PlatformEnum, 
  PostTypeEnum, 
  ClaimStatusEnum, 
  CampaignTypeEnum, 
  ActionTypeEnum, 
  RoleNeededEnum, 
  CreatorLevelEnum 
} from './enums';

export class SocialLink {
  platform: PlatformEnum;
  handle: string;
  url: string;
  verified: boolean;
}

export class CreatorMetrics {
  followersCount: number;
  avgViews: number;
  avgLiveViewers: number;
  videosCount: number;
  publishFrequency: string; // ej. "Diario", "3x semana"
  timeOnPlatformDays: number;
}

export class Achievement {
  id: string;
  title: string;
  description: string;
  icon: string;
  unlockedAt: Date;
}

export class UserProfile {
  id: string;
  username: string;
  displayName: string;
  email: string;
  avatarUrl: string;
  bannerUrl?: string;
  bio: string;
  country: string;
  languages: string[];
  categories: string[];
  tier: CreatorLevelEnum;
  socialLinks: SocialLink[];
  metrics: CreatorMetrics;
  achievements: Achievement[];
  isAdmin?: boolean;
  affinityScore?: number;
  createdAt: Date;
}

export class Comment {
  id: string;
  postId: string;
  authorId: string;
  authorUsername: string;
  authorAvatarUrl: string;
  content: string;
  gifUrl?: string;
  /* Tipo del adjunto: distingue stickers (compactos) de GIFs/imágenes completas */
  mediaType?: 'GIF' | 'STICKER';
  emoji?: string;
  createdAt: Date;
}

export class Campaign {
  id: string;
  authorId: string;
  authorUsername: string;
  authorAvatarUrl: string;
  title: string;
  description: string;
  campaignType: CampaignTypeEnum;
  requestedActions: ActionTypeEnum[];
  category: string;
  tags: string[];
  targetUrl: string;
  completedCount: number;
  createdAt: Date;
}

export class Collaboration {
  id: string;
  authorId: string;
  authorUsername: string;
  authorAvatarUrl: string;
  title: string;
  description: string;
  roleNeeded: RoleNeededEnum;
  category: string;
  status: string; // ABIERTA, EN_PROCESO, COMPLETADA
  applicants?: string[];
  applicantsCount: number;
  createdAt: Date;
}

export class CreatorEvent {
  id: string;
  creatorId: string;
  creatorUsername: string;
  title: string;
  eventType: string; // DIRECTO, VIDEO_NUEVO, MARATON, PODCAST
  scheduledAt: Date;
  platform: PlatformEnum;
  streamUrl: string;
  remindersCount: number;
}

export class SupportClaim {
  id: string;
  postId: string;
  claimerId: string;
  claimerUsername: string;
  claimerAvatarUrl: string;
  proofUrl?: string;
  status: ClaimStatusEnum;
  createdAt: Date;
}

export class Post {
  id: string;
  authorId: string;
  authorUsername: string;
  authorAvatarUrl: string;
  title: string;
  content: string;
  imageUrl?: string;
  videoUrl?: string;
  documentName?: string;
  documentUrl?: string;
  isLive?: boolean;
  liveUrl?: string;
  poll?: {
    question: string;
    options: { label: string; votes: number; voters: string[] }[];
  };
  media?: { type: 'EMOJI' | 'STICKER' | 'GIF'; url?: string; emoji?: string }[];
  platform: PlatformEnum;
  postType: PostTypeEnum;
  campaignType?: CampaignTypeEnum;
  requestedActions?: ActionTypeEnum[];
  roleNeeded?: RoleNeededEnum;
  category?: string;
  targetLink?: string;
  claimsCount: number;
  likesCount: number;
  likedBy: string[];
  commentsCount: number;
  createdAt: Date;
}

export class Sticker {
  id: string;
  ownerId: string;
  ownerUsername: string;
  ownerAvatarUrl: string;
  url: string;
  kind: 'stickers' | 'gifs';
  createdAt: Date;
}
