import { Injectable, Logger } from '@nestjs/common';
import * as fs from 'fs';
import * as path from 'path';
import { UserProfile, Post, Comment, SupportClaim, Collaboration, CreatorEvent, Sticker } from '../common/interfaces';
import { PlatformEnum, PostTypeEnum, CampaignTypeEnum, CreatorLevelEnum, RoleNeededEnum } from '../common/enums';

@Injectable()
export class DatabaseStore {
  private readonly logger = new Logger(DatabaseStore.name);
  private readonly filePath = path.join(process.cwd(), 'database_local.json');

  public users: UserProfile[] = [];
  public posts: Post[] = [];
  public comments: Comment[] = [];
  public claims: SupportClaim[] = [];
  public collaborations: Collaboration[] = [];
  public events: CreatorEvent[] = [];
  public stickers: Sticker[] = [];

  constructor() {
    this.initStore();
  }

  private initStore(): void {
    const seedUsers: UserProfile[] = [
      {
        id: 'usr-1',
        username: 'AlexStreamer',
        displayName: 'Alex Streamer',
        email: 'alex@streamfollows.dev',
        avatarUrl: 'https://api.dicebear.com/7.x/bottts/svg?seed=Alex',
        bio: 'Streamer en Twitch & Creador de Contenido Tech',
        country: 'México',
        languages: ['Español', 'Inglés'],
        categories: ['Gaming', 'Tech'],
        tier: CreatorLevelEnum.NIVEL_3_CREADOR_ACTIVO,
        socialLinks: [
          { platform: PlatformEnum.TWITCH, handle: 'alexstreamer_tv', url: 'https://twitch.tv/alexstreamer_tv', verified: true }
        ],
        metrics: {
          followersCount: 1500,
          avgViews: 450,
          avgLiveViewers: 85,
          videosCount: 32,
          publishFrequency: 'Semanal',
          timeOnPlatformDays: 120
        },
        achievements: [
          { id: 'ach-1', title: 'Primeros 100 seguidores', description: 'Superada la meta inicial', icon: '🏆', unlockedAt: new Date('2026-02-01') }
        ],
        isAdmin: true,
        createdAt: new Date('2026-01-15T10:00:00Z'),
      },
      {
        id: 'usr-2',
        username: 'MariaGamer',
        displayName: 'María Gamer',
        email: 'maria@streamfollows.dev',
        avatarUrl: 'https://api.dicebear.com/7.x/bottts/svg?seed=Maria',
        bio: 'Pro Player de Valorant y Streamer en Kick',
        country: 'España',
        languages: ['Español'],
        categories: ['Gaming', 'Esports'],
        tier: CreatorLevelEnum.NIVEL_4_EMBAJADOR,
        socialLinks: [
          { platform: PlatformEnum.KICK, handle: 'mariagamer', url: 'https://kick.com/mariagamer', verified: true }
        ],
        metrics: {
          followersCount: 4200,
          avgViews: 1200,
          avgLiveViewers: 210,
          videosCount: 88,
          publishFrequency: 'Diario',
          timeOnPlatformDays: 200
        },
        achievements: [
          { id: 'ach-2', title: 'Top Streamer 2026', description: 'Líder de comunidad', icon: '⭐', unlockedAt: new Date('2026-02-05') }
        ],
        createdAt: new Date('2026-02-01T14:30:00Z'),
      },
      {
        id: 'usr-3',
        username: 'JuanTech',
        displayName: 'Juan Tech & Code',
        email: 'juan@streamfollows.dev',
        avatarUrl: 'https://api.dicebear.com/7.x/bottts/svg?seed=Juan',
        bio: 'Tutoriales de Programación y Setup Gaming en YouTube',
        country: 'Colombia',
        languages: ['Español', 'Inglés'],
        categories: ['Tech', 'Educación'],
        tier: CreatorLevelEnum.NIVEL_2_COLABORADOR,
        socialLinks: [
          { platform: PlatformEnum.YOUTUBE, handle: 'juantechcode', url: 'https://youtube.com/@juantechcode', verified: true }
        ],
        metrics: {
          followersCount: 890,
          avgViews: 320,
          avgLiveViewers: 45,
          videosCount: 15,
          publishFrequency: 'Semanal',
          timeOnPlatformDays: 60
        },
        achievements: [],
        createdAt: new Date('2026-02-10T09:15:00Z'),
      },
      {
        id: 'usr-4',
        username: 'SofiaLive',
        displayName: 'Sofía Live Vlogs',
        email: 'sofia@streamfollows.dev',
        avatarUrl: 'https://api.dicebear.com/7.x/bottts/svg?seed=Sofia',
        bio: 'Just Chatting, Música y Estilo de Vida en TikTok',
        country: 'Argentina',
        languages: ['Español'],
        categories: ['IRL', 'Música'],
        tier: CreatorLevelEnum.NIVEL_3_CREADOR_ACTIVO,
        socialLinks: [
          { platform: PlatformEnum.TIKTOK, handle: 'sofialive', url: 'https://tiktok.com/@sofialive', verified: true }
        ],
        metrics: {
          followersCount: 5600,
          avgViews: 2500,
          avgLiveViewers: 130,
          videosCount: 120,
          publishFrequency: 'Diario',
          timeOnPlatformDays: 150
        },
        achievements: [],
        createdAt: new Date('2026-01-20T18:00:00Z'),
      }
    ];

    const seedPosts: Post[] = [
      {
        id: 'post-1',
        authorId: 'usr-1',
        authorUsername: 'AlexStreamer',
        authorAvatarUrl: 'https://api.dicebear.com/7.x/bottts/svg?seed=Alex',
        platform: PlatformEnum.TWITCH,
        postType: PostTypeEnum.MISSION,
        campaignType: CampaignTypeEnum.BUSCO_ESPECTADORES,
        title: '🔴 ¡EN VIVO! Torneo de Creadores en Twitch - Apoyo Mutuo',
        content: '¡Hola creadores! Estoy en vivo haciendo raid al final del directo. Deja tu follow o vista y te devuelvo el apoyo.',
        likesCount: 14,
        likedBy: ['usr-2', 'usr-3'],
        commentsCount: 3,
        claimsCount: 2,
        createdAt: new Date('2026-08-15T20:00:00Z'),
      },
      {
        id: 'post-2',
        authorId: 'usr-2',
        authorUsername: 'MariaGamer',
        authorAvatarUrl: 'https://api.dicebear.com/7.x/bottts/svg?seed=Maria',
        platform: PlatformEnum.KICK,
        postType: PostTypeEnum.CAMPAIGN,
        campaignType: CampaignTypeEnum.BUSCO_SEGUIDORES,
        title: '🎮 Nuevo Video: Mejores Clips de Valorant esta semana',
        content: 'Mira mi nuevo resumen de jugadas de la semana en Kick. Da like y comenta tu momento favorito.',
        likesCount: 28,
        likedBy: ['usr-1', 'usr-4'],
        commentsCount: 6,
        claimsCount: 4,
        createdAt: new Date('2026-08-15T21:30:00Z'),
      }
    ];

    const seedCollaborations: Collaboration[] = [
      {
        id: 'collab-1',
        authorId: 'usr-1',
        authorUsername: 'AlexStreamer',
        authorAvatarUrl: 'https://api.dicebear.com/7.x/bottts/svg?seed=Alex',
        title: 'Podcast de Creadores Tech & Gaming',
        description: 'Buscamos 2 streamers de habla hispana para co-hostear un podcast semanal sobre tendencias de streaming y tecnología.',
        roleNeeded: RoleNeededEnum.STREAMER_PARTNER,
        category: 'Gaming / Podcast',
        status: 'ABIERTA',
        applicantsCount: 3,
        applicants: ['usr-2', 'usr-3', 'usr-4'],
        createdAt: new Date('2026-08-10T12:00:00Z'),
      }
    ];

    const seedEvents: CreatorEvent[] = [
      {
        id: 'event-1',
        creatorId: 'usr-1',
        creatorUsername: 'AlexStreamer',
        title: '🚀 Maratón de Raids Streamfollows 2026',
        eventType: 'MARATON',
        scheduledAt: new Date(Date.now() + 86400000 * 2),
        platform: PlatformEnum.TWITCH,
        streamUrl: 'https://twitch.tv/alexstreamer_tv',
        remindersCount: 48,
      }
    ];

    if (fs.existsSync(this.filePath)) {
      try {
        const fileData = fs.readFileSync(this.filePath, 'utf-8');
        const parsed = JSON.parse(fileData);
        this.users = parsed.users || seedUsers;
        this.posts = parsed.posts || seedPosts;
        this.comments = parsed.comments || [];
        this.claims = parsed.claims || [];
        this.collaborations = parsed.collaborations || seedCollaborations;
        this.events = parsed.events || seedEvents;
        this.stickers = parsed.stickers || [];
        this.logger.log(`💾 Base de datos cargada desde ${this.filePath} (${this.users.length} usuarios).`);

        // Garantizar que si falta algún usuario semilla, se fusione
        for (const su of seedUsers) {
          if (!this.users.some(u => u.id === su.id || u.username.toLowerCase() === su.username.toLowerCase())) {
            this.users.push(su);
          }
        }
        return;
      } catch (err) {
        this.logger.warn(`Error al leer ${this.filePath}: ${err.message}. Se usará la semilla.`);
      }
    }

    this.users = seedUsers;
    this.posts = seedPosts;
    this.collaborations = seedCollaborations;
    this.events = seedEvents;
    this.save();
  }

  public save(): void {
    try {
      const dataToSave = {
        users: this.users,
        posts: this.posts,
        comments: this.comments,
        claims: this.claims,
        collaborations: this.collaborations,
        events: this.events,
        stickers: this.stickers,
      };
      fs.writeFileSync(this.filePath, JSON.stringify(dataToSave, null, 2), 'utf-8');
    } catch (err) {
      this.logger.error(`Error al guardar base de datos local en disco: ${err.message}`);
    }
  }
}
