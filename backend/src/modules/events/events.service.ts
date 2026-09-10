import { Injectable } from '@nestjs/common';
import { DatabaseStore } from '../../store/database.store';
import { FirebaseService } from '../firebase/firebase.service';
import { CreatorEvent } from '../../common/interfaces';
import { FirestoreRepository } from '../../common/repositories/firestore.repository';

@Injectable()
export class EventsService {
  private readonly repo: FirestoreRepository<CreatorEvent>;

  constructor(
    private readonly db: DatabaseStore,
    private readonly firebaseService: FirebaseService,
  ) {
    this.repo = new FirestoreRepository<CreatorEvent>('events', this.firebaseService, this.db.events);
  }

  async findAll(): Promise<CreatorEvent[]> {
    return this.repo.findAll();
  }
}
