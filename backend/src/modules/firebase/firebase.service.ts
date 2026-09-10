import { Injectable, OnModuleInit, Logger } from '@nestjs/common';
import { initializeApp, cert, getApps, getApp, App } from 'firebase-admin/app';
import { getFirestore, Firestore } from 'firebase-admin/firestore';
import { getAuth, Auth } from 'firebase-admin/auth';
import { getStorage, Storage } from 'firebase-admin/storage';
import * as fs from 'fs';
import * as path from 'path';

@Injectable()
export class FirebaseService implements OnModuleInit {
  private readonly logger = new Logger(FirebaseService.name);
  private firebaseApp: App | null = null;
  private isFirebaseConfigured = false;

  onModuleInit() {
    try {
      // 1. Buscar archivo de credenciales de Firebase en disco
      const keyFileNames = ['firebase-key.json', 'serviceAccountKey.json', 'firebase-credentials.json'];
      let keyFilePath: string | null = null;

      for (const fileName of keyFileNames) {
        const fullPath = path.join(process.cwd(), fileName);
        if (fs.existsSync(fullPath)) {
          keyFilePath = fullPath;
          break;
        }
      }

      if (keyFilePath) {
        if (!getApps().length) {
          this.firebaseApp = initializeApp({
            credential: cert(keyFilePath),
            storageBucket: process.env.FIREBASE_STORAGE_BUCKET,
          });
        } else {
          this.firebaseApp = getApp();
        }
        this.isFirebaseConfigured = true;
        this.logger.log(`🔥 Firebase Admin SDK inicializado usando archivo de credenciales: ${path.basename(keyFilePath)}`);
        return;
      }

      // 2. Buscar variables de entorno en .env
      const projectId = process.env.FIREBASE_PROJECT_ID;
      const clientEmail = process.env.FIREBASE_CLIENT_EMAIL;
      const privateKey = process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, '\n');
      const storageBucket = process.env.FIREBASE_STORAGE_BUCKET;

      const hasValidCert = !!(projectId && clientEmail && privateKey && clientEmail.includes('@'));
      const hasDefaultCreds = !!process.env.GOOGLE_APPLICATION_CREDENTIALS;

      if (hasValidCert) {
        if (!getApps().length) {
          this.firebaseApp = initializeApp({
            credential: cert({
              projectId,
              clientEmail,
              privateKey,
            }),
            storageBucket,
          });
        } else {
          this.firebaseApp = getApp();
        }
        this.isFirebaseConfigured = true;
        this.logger.log('🔥 Firebase Admin SDK inicializado exitosamente con variables de entorno de Service Account.');
      } else if (hasDefaultCreds) {
        if (!getApps().length) {
          this.firebaseApp = initializeApp();
        } else {
          this.firebaseApp = getApp();
        }
        this.isFirebaseConfigured = true;
        this.logger.log('🔥 Firebase Admin SDK inicializado con GOOGLE_APPLICATION_CREDENTIALS.');
      } else {
        this.isFirebaseConfigured = false;
        this.logger.log('⚡ Operando en MODO LOCAL PERSISTENTE (Latencia: 0ms). Para conectar Firebase Firestore real, coloca `firebase-key.json` en la carpeta /backend o configura las claves en .env.');
      }
    } catch (error) {
      this.logger.warn(
        `⚠️ Error al conectar con Firebase: ${error.message}. Operando en almacenamiento local seguro.`
      );
      this.isFirebaseConfigured = false;
    }
  }

  isConfigured(): boolean {
    return this.isFirebaseConfigured;
  }

  getFirestore(): Firestore | null {
    if (!this.isFirebaseConfigured || !this.firebaseApp) return null;
    return getFirestore(this.firebaseApp);
  }

  getAuth(): Auth | null {
    if (!this.isFirebaseConfigured || !this.firebaseApp) return null;
    return getAuth(this.firebaseApp);
  }

  getStorage(): Storage | null {
    if (!this.isFirebaseConfigured || !this.firebaseApp) return null;
    return getStorage(this.firebaseApp);
  }
}
