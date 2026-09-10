import { Injectable, Logger, BadRequestException } from '@nestjs/common';
import { Sticker } from '../../common/interfaces';
import { DatabaseStore } from '../../store/database.store';
import { FirebaseService } from '../firebase/firebase.service';
import { FirestoreRepository } from '../../common/repositories/firestore.repository';

@Injectable()
export class StickersService {
  private readonly logger = new Logger(StickersService.name);
  private readonly repo: FirestoreRepository<Sticker>;

  constructor(
    private readonly db: DatabaseStore,
    private readonly firebaseService: FirebaseService,
  ) {
    this.repo = new FirestoreRepository<Sticker>('stickers', this.firebaseService, this.db.stickers);
  }

  async findAll(): Promise<Sticker[]> {
    const list = await this.repo.findAll();
    return list.sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  }

  async findByOwner(ownerId: string): Promise<Sticker[]> {
    const list = await this.repo.findAll((ref) => ref.where('ownerId', '==', ownerId));
    return list
      .filter((s) => s.ownerId === ownerId)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }

  async create(data: {
    ownerId: string;
    url: string;
    kind: 'stickers' | 'gifs';
  }): Promise<Sticker> {
    if (!data.url || !data.url.trim()) {
      throw new BadRequestException('El sticker necesita una imagen o URL.');
    }
    const owner = this.db.users.find((u) => u.id === data.ownerId);
    if (!owner) {
      throw new BadRequestException('Usuario no encontrado.');
    }

    const sticker: Sticker = {
      id: `stk-${Date.now()}`,
      ownerId: owner.id,
      ownerUsername: owner.username,
      ownerAvatarUrl: owner.avatarUrl,
      url: data.url,
      kind: data.kind || 'stickers',
      createdAt: new Date(),
    };

    await this.repo.create(sticker);
    return sticker;
  }

  async remove(id: string, ownerId: string): Promise<void> {
    const target = await this.repo.findById(id);
    if (!target) {
      throw new BadRequestException('Sticker no encontrado.');
    }
    if (target.ownerId !== ownerId) {
      throw new BadRequestException('Solo puedes eliminar tus propios stickers.');
    }

    await this.repo.delete(id);
  }
}