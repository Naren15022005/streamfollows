import { Injectable, NotFoundException, BadRequestException, Logger } from '@nestjs/common';
import { DatabaseStore } from '../../store/database.store';
import { FirebaseService } from '../firebase/firebase.service';
import { Collaboration } from '../../common/interfaces';
import { RoleNeededEnum } from '../../common/enums';
import { FirestoreRepository } from '../../common/repositories/firestore.repository';

export interface CollaborationFilters {
  role?: RoleNeededEnum;
  category?: string;
  status?: string;
}

@Injectable()
export class CollaborationsService {
  private readonly logger = new Logger(CollaborationsService.name);
  private readonly repo: FirestoreRepository<Collaboration>;

  constructor(
    private readonly db: DatabaseStore,
    private readonly firebaseService: FirebaseService,
  ) {
    this.repo = new FirestoreRepository<Collaboration>('collaborations', this.firebaseService, () => this.db.collaborations, this.db);
  }

  async findAll(filters?: CollaborationFilters): Promise<Collaboration[]> {
    const collabs = await this.repo.findAll((ref) => {
      let q: any = ref;
      if (filters?.role) {
        q = q.where('roleNeeded', '==', filters.role);
      }
      if (filters?.category) {
        q = q.where('category', '==', filters.category);
      }
      if (filters?.status) {
        q = q.where('status', '==', filters.status);
      }
      return q;
    });

    let list = [...collabs];
    if (filters?.role) {
      list = list.filter((c) => c.roleNeeded === filters.role);
    }
    if (filters?.category) {
      list = list.filter((c) => c.category === filters.category);
    }
    if (filters?.status) {
      list = list.filter((c) => c.status === filters.status);
    }
    return list.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }

  async findById(id: string): Promise<Collaboration> {
    const collab = await this.repo.findById(id);
    if (!collab) {
      throw new NotFoundException(`Colaboración con ID ${id} no encontrada`);
    }
    return collab;
  }

  async create(data: {
    authorId: string;
    title: string;
    description: string;
    roleNeeded: RoleNeededEnum;
    category: string;
    status?: string;
  }): Promise<Collaboration> {
    const author = this.db.users.find((u) => u.id === data.authorId);
    if (!author) {
      throw new NotFoundException('Autor no encontrado');
    }

    const newCollab: Collaboration = {
      id: `collab-${Date.now()}`,
      authorId: author.id,
      authorUsername: author.username,
      authorAvatarUrl: author.avatarUrl,
      title: data.title,
      description: data.description,
      roleNeeded: data.roleNeeded,
      category: data.category || 'General',
      status: data.status || 'ABIERTA',
      applicants: [],
      applicantsCount: 0,
      createdAt: new Date(),
    };

    await this.repo.create(newCollab);
    return newCollab;
  }

  async apply(collabId: string, userId: string): Promise<Collaboration> {
    const collab = await this.findById(collabId);
    const applicant = this.db.users.find((u) => u.id === userId);
    if (!applicant) {
      throw new NotFoundException('Usuario no encontrado');
    }

    if (collab.authorId === userId) {
      throw new BadRequestException('No puedes postularte a tu propia colaboración');
    }

    if (collab.status === 'COMPLETADA') {
      throw new BadRequestException('Esta colaboración ya fue completada');
    }

    const applicants = collab.applicants || [];
    if (applicants.includes(userId)) {
      throw new BadRequestException('Ya te postulaste a esta colaboración');
    }

    applicants.push(userId);
    collab.applicants = applicants;
    collab.applicantsCount += 1;

    await this.repo.update(collabId, {
      applicants: collab.applicants,
      applicantsCount: collab.applicantsCount,
    });

    return collab;
  }
}
