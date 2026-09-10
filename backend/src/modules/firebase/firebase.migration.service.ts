import { Injectable, OnModuleInit, Logger } from '@nestjs/common';
import { FirebaseService } from './firebase.service';
import { DatabaseStore } from '../../store/database.store';

@Injectable()
export class FirebaseMigrationService implements OnModuleInit {
  private readonly logger = new Logger(FirebaseMigrationService.name);

  constructor(
    private readonly firebaseService: FirebaseService,
    private readonly dbStore: DatabaseStore,
  ) {}

  async onModuleInit() {
    if (!this.firebaseService.isConfigured()) {
      this.logger.log('ℹ️ Firebase no está configurado totalmente en .env. Se usará la semilla en memoria.');
      return;
    }

    const firestore = this.firebaseService.getFirestore();
    if (!firestore) return;

    try {
      this.logger.log('🚀 Iniciando migración y sincronización de colecciones en Firebase Firestore...');

      // 1. Migrar Usuarios
      const usersSnapshot = await firestore.collection('users').limit(1).get();
      if (usersSnapshot.empty) {
        this.logger.log('📦 Sembrando colección "users" en Firestore...');
        for (const user of this.dbStore.users) {
          await firestore.collection('users').doc(user.id).set(JSON.parse(JSON.stringify(user)));
        }
      }

      // 2. Migrar Posts / Campañas
      const postsSnapshot = await firestore.collection('posts').limit(1).get();
      if (postsSnapshot.empty) {
        this.logger.log('📦 Sembrando colección "posts" en Firestore...');
        for (const post of this.dbStore.posts) {
          await firestore.collection('posts').doc(post.id).set(JSON.parse(JSON.stringify(post)));
        }
      }

      // 3. Migrar Colaboraciones
      const collabSnapshot = await firestore.collection('collaborations').limit(1).get();
      if (collabSnapshot.empty) {
        this.logger.log('📦 Sembrando colección "collaborations" en Firestore...');
        for (const collab of this.dbStore.collaborations) {
          await firestore.collection('collaborations').doc(collab.id).set(JSON.parse(JSON.stringify(collab)));
        }
      }

      // 4. Migrar Eventos
      const eventsSnapshot = await firestore.collection('events').limit(1).get();
      if (eventsSnapshot.empty) {
        this.logger.log('📦 Sembrando colección "events" en Firestore...');
        for (const evt of this.dbStore.events) {
          await firestore.collection('events').doc(evt.id).set(JSON.parse(JSON.stringify(evt)));
        }
      }

      // 5. Migrar Stickers
      const stickersSnapshot = await firestore.collection('stickers').limit(1).get();
      if (stickersSnapshot.empty) {
        this.logger.log('📦 Sembrando colección "stickers" en Firestore...');
        for (const stk of this.dbStore.stickers) {
          await firestore.collection('stickers').doc(stk.id).set(JSON.parse(JSON.stringify(stk)));
        }
      }

      this.logger.log('✅ Migración de colecciones en Firebase Firestore completada con éxito.');
    } catch (err) {
      this.logger.warn(`⚠️ Error durante la migración automática de Firebase: ${err.message}`);
    }
  }
}
