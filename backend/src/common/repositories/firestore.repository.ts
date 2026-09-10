import { CollectionReference, Query } from 'firebase-admin/firestore';
import { FirebaseService } from '../../modules/firebase/firebase.service';
import { DatabaseStore } from '../../store/database.store';

export class FirestoreRepository<T extends { id: string }> {
  constructor(
    private readonly collectionName: string,
    private readonly firebaseService: FirebaseService,
    private readonly fallbackMemorySource: T[] | (() => T[]),
    private readonly dbStore?: DatabaseStore,
  ) {}

  private get memoryStore(): T[] {
    if (typeof this.fallbackMemorySource === 'function') {
      return (this.fallbackMemorySource as () => T[])() || [];
    }
    return this.fallbackMemorySource || [];
  }

  private get collection(): CollectionReference | null {
    const firestore = this.firebaseService.getFirestore();
    if (!firestore || !this.firebaseService.isConfigured()) return null;
    return firestore.collection(this.collectionName);
  }

  private withTimeout<PromiseType>(promise: Promise<PromiseType>, timeoutMs = 150): Promise<PromiseType> {
    return Promise.race([
      promise,
      new Promise<PromiseType>((_, reject) =>
        setTimeout(() => reject(new Error('Firestore operation timeout')), timeoutMs)
      ),
    ]);
  }

  async create(item: T): Promise<T> {
    const store = this.memoryStore;
    const idx = store.findIndex((i) => i.id === item.id);
    if (idx >= 0) {
      store[idx] = item;
    } else {
      store.push(item);
    }

    if (this.dbStore) {
      this.dbStore.save();
    }

    const col = this.collection;
    if (col) {
      this.withTimeout(col.doc(item.id).set(JSON.parse(JSON.stringify(item)))).catch(() => {});
    }
    return item;
  }

  async findById(id: string): Promise<T | null> {
    const store = this.memoryStore;
    const local = store.find((i) => i.id === id);
    if (local) return local;

    const col = this.collection;
    if (col) {
      try {
        const doc = await this.withTimeout(col.doc(id).get());
        if (doc.exists) {
          return doc.data() as T;
        }
      } catch (err) {
        // Fallback ultrarrápido a memoria
      }
    }
    return null;
  }

  async findAll(queryBuilder?: (ref: CollectionReference) => Query): Promise<T[]> {
    let items: T[] = [];
    const col = this.collection;
    if (col) {
      try {
        const q = queryBuilder ? queryBuilder(col) : col;
        const snapshot = await this.withTimeout(q.get());
        if (!snapshot.empty) {
          items = snapshot.docs.map((doc) => doc.data() as T);
        }
      } catch (err) {
        // Fallback ultrarrápido a memoria
      }
    }

    const store = this.memoryStore;
    const map = new Map<string, T>();

    // 1. Insertar primero los ítems remotos de Firestore Cloud
    items.forEach((item) => map.set(item.id, item));

    // 2. Insertar después los ítems de la memoria local y disco (precedencia total para escrituras recientes)
    store.forEach((item) => map.set(item.id, item));

    return Array.from(map.values());
  }

  async update(id: string, updateData: Partial<T>): Promise<T | null> {
    const existing = await this.findById(id);
    if (!existing) return null;

    const updated = { ...existing, ...updateData };

    const store = this.memoryStore;
    const idx = store.findIndex((i) => i.id === id);
    if (idx >= 0) {
      store[idx] = updated;
    } else {
      store.push(updated);
    }

    if (this.dbStore) {
      this.dbStore.save();
    }

    const col = this.collection;
    if (col) {
      this.withTimeout(col.doc(id).update(JSON.parse(JSON.stringify(updateData)))).catch(() => {});
    }
    return updated;
  }

  async delete(id: string): Promise<boolean> {
    const store = this.memoryStore;
    const idx = store.findIndex((i) => i.id === id);
    if (idx >= 0) {
      store.splice(idx, 1);
    }

    if (this.dbStore) {
      this.dbStore.save();
    }

    const col = this.collection;
    if (col) {
      this.withTimeout(col.doc(id).delete()).catch(() => {});
    }
    return true;
  }
}
