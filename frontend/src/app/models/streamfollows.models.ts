export enum PlatformEnum {
  ALL = 'ALL',
  TWITCH = 'TWITCH',
  KICK = 'KICK',
  YOUTUBE = 'YOUTUBE',
  TIKTOK = 'TIKTOK',
  INSTAGRAM = 'INSTAGRAM',
  FACEBOOK = 'FACEBOOK',
  X = 'X',
  DISCORD = 'DISCORD',
  GENERAL = 'GENERAL',
}

export enum PostTypeEnum {
  SOCIAL = 'SOCIAL',
  MISSION = 'MISSION',
  CAMPAIGN = 'CAMPAIGN',
  COLLABORATION = 'COLLABORATION',
}

export enum CampaignTypeEnum {
  BUSCO_SEGUIDORES = 'BUSCO_SEGUIDORES',
  BUSCO_ESPECTADORES = 'BUSCO_ESPECTADORES',
  BUSCO_COLABORADORES = 'BUSCO_COLABORADORES',
  BUSCO_COMUNIDAD = 'BUSCO_COMUNIDAD',
  BUSCO_OPINIONES = 'BUSCO_OPINIONES',
}

export enum ActionTypeEnum {
  VER_VIDEO = 'VER_VIDEO',
  ENTRAR_DIRECTO = 'ENTRAR_DIRECTO',
  DAR_FEEDBACK = 'DAR_FEEDBACK',
  COMPARTIR = 'COMPARTIR',
  SEGUIR = 'SEGUIR',
  COMENTAR = 'COMENTAR',
  PROBAR_JUEGO_APP = 'PROBAR_JUEGO_APP',
}

export enum RoleNeededEnum {
  EDITOR = 'EDITOR',
  DISENADOR = 'DISENADOR',
  STREAMER_PARTNER = 'STREAMER_PARTNER',
  PROGRAMADOR = 'PROGRAMADOR',
  NARRADOR = 'NARRADOR',
  MODERADOR = 'MODERADOR',
}

export enum CreatorLevelEnum {
  NIVEL_1_NUEVO = 'Nivel 1: Nuevo',
  NIVEL_2_COLABORADOR = 'Nivel 2: Colaborador',
  NIVEL_3_CREADOR_ACTIVO = 'Nivel 3: Creador Activo',
  NIVEL_4_EMBAJADOR = 'Nivel 4: Embajador',
  NIVEL_5_MENTOR = 'Nivel 5: Mentor',
}

export enum ClaimStatusEnum {
  PENDING = 'PENDING',
  VERIFIED = 'VERIFIED',
  REJECTED = 'REJECTED',
}

export interface SocialLink {
  platform: PlatformEnum;
  handle: string;
  url: string;
  verified: boolean;
}

export interface CreatorMetrics {
  followersCount: number;
  avgViews: number;
  avgLiveViewers: number;
  videosCount: number;
  publishFrequency: string;
  timeOnPlatformDays: number;
}

export interface Achievement {
  id: string;
  title: string;
  description: string;
  icon: string;
  unlockedAt: string;
}

export interface UserProfile {
  id: string;
  username: string;
  displayName: string;
  email: string;
  avatarUrl: string;
  bannerUrl?: string;
  mainPlatform?: PlatformEnum;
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
  createdAt: string;
}

export interface PostMedia {
  type: 'EMOJI' | 'STICKER' | 'GIF';
  url?: string;
  emoji?: string;
}

export interface Comment {
  id: string;
  postId: string;
  authorId: string;
  authorUsername: string;
  authorAvatarUrl: string;
  content: string;
  gifUrl?: string;
  mediaType?: 'GIF' | 'STICKER';
  emoji?: string;
  createdAt: string;
}

export interface Sticker {
  id: string;
  ownerId: string;
  ownerUsername: string;
  ownerAvatarUrl: string;
  url: string;
  kind: 'stickers' | 'gifs';
  createdAt: string;
}

/* Paquete de stickers local del usuario: agrupa stickers propios o robados */
export interface StickerPack {
  id: string;
  name: string;
  stickerUrls: string[];
  createdAt: string;
}

export interface Collaboration {
  id: string;
  authorId: string;
  authorUsername: string;
  authorAvatarUrl: string;
  title: string;
  description: string;
  roleNeeded: RoleNeededEnum;
  category: string;
  status: string;
  applicants?: string[];
  applicantsCount: number;
  createdAt: string;
}

export interface CreatorEvent {
  id: string;
  creatorId: string;
  creatorUsername: string;
  title: string;
  eventType: string;
  scheduledAt: string;
  platform: PlatformEnum;
  streamUrl: string;
  remindersCount: number;
}

export interface SupportClaim {
  id: string;
  postId: string;
  claimerId: string;
  claimerUsername: string;
  claimerAvatarUrl: string;
  proofUrl?: string;
  status: ClaimStatusEnum;
  createdAt: string;
}

export type PostComposerType = 'STATUS' | 'IMAGE' | 'VIDEO' | 'LINK' | 'POLL' | 'LIVE' | 'CAMPAIGN';

export interface PollOption {
  label: string;
  votes: number;
  voters: string[];
}

export interface Poll {
  question: string;
  options: PollOption[];
}

export interface PostDraft {
  content: string;
  imageUrl: string;
  videoUrl: string;
  documentName: string;
  documentUrl: string;
  targetLink: string;
  poll: Poll | null;
  media: PostMedia[];
}

export interface Post {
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
  poll?: Poll;
  media?: PostMedia[];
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
  createdAt: string;
}

export interface AdminMetrics {
  totalUsers: number;
  totalPosts: number;
  pendingClaims: number;
  activeCollaborations: number;
  platformDistribution: Record<string, number>;
}

export interface AuditLog {
  id: string;
  action: string;
  details: string;
  timestamp: string;
}
