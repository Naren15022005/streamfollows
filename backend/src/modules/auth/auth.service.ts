import { Injectable, BadRequestException } from '@nestjs/common';
import { DatabaseStore } from '../../store/database.store';
import { UserProfile } from '../../common/interfaces';
import { PlatformEnum, CreatorLevelEnum } from '../../common/enums';
import { UsersService } from '../users/users.service';

@Injectable()
export class AuthService {
  constructor(
    private readonly db: DatabaseStore,
    private readonly usersService: UsersService,
  ) {}

  async register(data: {
    username: string;
    email: string;
    bio?: string;
    socialPlatform?: PlatformEnum;
    socialHandle?: string;
  }): Promise<{ user: UserProfile; token: string }> {
    const cleanUsername = data.username.trim().toLowerCase();
    const cleanEmail = data.email.trim().toLowerCase();

    const allUsers = await this.usersService.findAll();
    const existing = allUsers.find(
      (u) => u.username.toLowerCase() === cleanUsername || u.email.toLowerCase() === cleanEmail,
    );

    if (existing) {
      return {
        user: existing,
        token: `sf_jwt_${existing.id}_${Date.now()}`
      };
    }

    const newUser: UserProfile = {
      id: `usr-${Date.now()}`,
      username: data.username.trim(),
      displayName: data.username.trim(),
      email: data.email.trim(),
      avatarUrl: `https://api.dicebear.com/7.x/bottts/svg?seed=${encodeURIComponent(data.username.trim())}`,
      bio: data.bio || 'Creador apasionado buscando crecer en comunidad.',
      country: 'Internacional',
      languages: ['Español'],
      categories: ['Gaming', 'General'],
      tier: CreatorLevelEnum.NIVEL_1_NUEVO,
      socialLinks: data.socialPlatform && data.socialHandle ? [
        {
          platform: data.socialPlatform,
          handle: data.socialHandle,
          url: `https://${data.socialPlatform.toLowerCase()}.com/${data.socialHandle.replace('@', '')}`,
          verified: true
        }
      ] : [],
      metrics: {
        followersCount: 0,
        avgViews: 0,
        avgLiveViewers: 0,
        videosCount: 0,
        publishFrequency: 'Nuevo',
        timeOnPlatformDays: 1
      },
      achievements: [],
      createdAt: new Date(),
    };

    await this.usersService.createUser(newUser);

    const token = `sf_jwt_${newUser.id}_${Date.now()}`;
    return { user: newUser, token };
  }

  async login(identifier: string): Promise<{ user: UserProfile; token: string }> {
    const cleanId = (identifier || 'creador').trim().toLowerCase();
    const allUsers = await this.usersService.findAll();
    let user = allUsers.find(
      (u) => u.username.toLowerCase() === cleanId || u.email.toLowerCase() === cleanId,
    );

    if (!user) {
      user = {
        id: cleanId === 'alexstreamer' || cleanId === 'alex@streamfollows.dev' ? 'usr-1' : `usr-${Date.now()}`,
        username: identifier && identifier.trim() ? identifier.trim() : 'AlexStreamer',
        displayName: identifier && identifier.trim() ? identifier.trim() : 'Alex Streamer',
        email: cleanId.includes('@') ? cleanId : `${cleanId}@streamfollows.dev`,
        avatarUrl: `https://api.dicebear.com/7.x/bottts/svg?seed=${encodeURIComponent(identifier || 'Alex')}`,
        bio: 'Creador en Streamfollows',
        country: 'México',
        languages: ['Español'],
        categories: ['Gaming', 'Tech'],
        tier: CreatorLevelEnum.NIVEL_3_CREADOR_ACTIVO,
        socialLinks: [],
        metrics: {
          followersCount: 1500,
          avgViews: 450,
          avgLiveViewers: 85,
          videosCount: 32,
          publishFrequency: 'Semanal',
          timeOnPlatformDays: 120
        },
        achievements: [],
        isAdmin: true,
        createdAt: new Date(),
      };
      await this.usersService.createUser(user);
    }

    const token = `sf_jwt_${user.id}_${Date.now()}`;
    return { user, token };
  }
}
