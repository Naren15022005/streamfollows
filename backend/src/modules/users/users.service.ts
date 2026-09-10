import { Injectable, NotFoundException, Logger } from '@nestjs/common';
import { DatabaseStore } from '../../store/database.store';
import { FirebaseService } from '../firebase/firebase.service';
import { UserProfile, SocialLink } from '../../common/interfaces';
import { FirestoreRepository } from '../../common/repositories/firestore.repository';
import { CreatorLevelEnum } from '../../common/enums';

@Injectable()
export class UsersService {
  private readonly logger = new Logger(UsersService.name);
  private readonly repo: FirestoreRepository<UserProfile>;

  constructor(
    private readonly db: DatabaseStore,
    private readonly firebaseService: FirebaseService,
  ) {
    this.repo = new FirestoreRepository<UserProfile>('users', this.firebaseService, () => this.db.users, this.db);
  }

  async findAll(): Promise<UserProfile[]> {
    return this.repo.findAll();
  }

  async findById(id: string): Promise<UserProfile> {
    const user = await this.repo.findById(id);
    if (!user) {
      const defaultUser = this.db.users.find((u) => u.id === id);
      if (defaultUser) {
        return defaultUser;
      }
      throw new NotFoundException(`Usuario con ID ${id} no encontrado`);
    }
    return user;
  }

  async findByUsername(username: string): Promise<UserProfile> {
    const users = await this.repo.findAll((ref) => ref.where('username', '==', username).limit(1));
    const user = users[0] || this.db.users.find((u) => u.username.toLowerCase() === username.toLowerCase());
    if (!user) {
      throw new NotFoundException(`Usuario @${username} no encontrado`);
    }
    return user;
  }

  async createUser(user: UserProfile): Promise<UserProfile> {
    return await this.repo.create(user);
  }

  async updateProfile(id: string, updateData: Partial<UserProfile>): Promise<UserProfile> {
    const existing = await this.repo.findById(id);
    if (!existing) {
      if (updateData.username && updateData.email) {
        return await this.repo.create({ id, ...updateData } as UserProfile);
      }
      throw new NotFoundException(`Usuario con ID ${id} no encontrado`);
    }
    const updated = await this.repo.update(id, updateData);
    return updated || existing;
  }

  async addSocialLink(userId: string, link: SocialLink): Promise<UserProfile> {
    const user = await this.findById(userId);
    const existingIndex = user.socialLinks.findIndex(
      (l) => l.platform === link.platform,
    );

    if (existingIndex >= 0) {
      user.socialLinks[existingIndex] = link;
    } else {
      user.socialLinks.push(link);
    }

    await this.repo.update(userId, { socialLinks: user.socialLinks });
    return user;
  }

  async getLeaderboard(): Promise<UserProfile[]> {
    const users = await this.findAll();
    const tierOrder: Record<CreatorLevelEnum, number> = {
      [CreatorLevelEnum.NIVEL_5_MENTOR]: 5,
      [CreatorLevelEnum.NIVEL_4_EMBAJADOR]: 4,
      [CreatorLevelEnum.NIVEL_3_CREADOR_ACTIVO]: 3,
      [CreatorLevelEnum.NIVEL_2_COLABORADOR]: 2,
      [CreatorLevelEnum.NIVEL_1_NUEVO]: 1,
    };
    return [...users].sort((a, b) => (tierOrder[b.tier] || 0) - (tierOrder[a.tier] || 0));
  }

  async getMatchmaking(userId: string): Promise<UserProfile[]> {
    const allUsers = await this.findAll();
    const targetUser = allUsers.find((u) => u.id === userId) || allUsers[0];
    if (!targetUser) return [];

    const matchedUsers = allUsers
      .filter((u) => u.id !== targetUser.id)
      .map((user) => {
        let score = 50;

        const sharedCategories = user.categories?.filter((c) => targetUser.categories?.includes(c)) || [];
        score += sharedCategories.length * 15;

        const sharedLanguages = user.languages?.filter((l) => targetUser.languages?.includes(l)) || [];
        if (sharedLanguages.length > 0) score += 15;

        if (user.country === targetUser.country) score += 10;

        const targetPlatforms = targetUser.socialLinks?.map((s) => s.platform) || [];
        const userPlatforms = user.socialLinks?.map((s) => s.platform) || [];
        const sharedPlatforms = userPlatforms.filter((p) => targetPlatforms.includes(p));
        if (sharedPlatforms.length > 0) score += 15;

        const affinityScore = Math.min(98, Math.max(65, score));
        return { ...user, affinityScore };
      });

    return matchedUsers.sort((a, b) => (b.affinityScore || 0) - (a.affinityScore || 0));
  }

  async deleteUser(id: string): Promise<boolean> {
    const deleted = await this.repo.delete(id);
    if (!deleted) {
      throw new NotFoundException(`Usuario con ID ${id} no encontrado`);
    }
    return true;
  }
}
