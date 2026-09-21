/**
 * Native IndexedDB Local Storage Layer for Neurovia
 * Zero external dependencies, 100% standard W3C IndexedDB
 */

export const DB_NAME = "neurovia_offline_db";
export const DB_VERSION = 1;

export interface OfflinePatient {
  email: string;
  display_name: string;
  role: "patient" | "caregiver" | "doctor";
  preferred_language: string;
  patient_code: string;
  linked_patient_email?: string | null;
  consent_accepted: number;
  details?: Record<string, unknown>;
  updated_at: string;
}

export interface OfflineGameSession {
  id: string | number;
  client_id: string;
  patient_email: string;
  activity: string;
  score: number;
  level: number;
  duration_seconds: number;
  completed_at: string;
  accuracy?: number;
  reaction_time_ms?: number;
  completion_time_ms?: number;
  errors?: number;
  attempts?: number;
  cognitive_domain_scores?: Record<string, number>;
  raw_metrics?: Record<string, unknown>;
  synced: boolean;
}

export interface OfflineGameProgress {
  key: string; // `${patient_email}:${activity}`
  patient_email: string;
  activity: string;
  level: number;
  best_score: number;
  plays: number;
  updated_at: string;
}

export interface OfflineReminder {
  id: number | string;
  patient_email: string;
  title: string;
  note?: string;
  due_at: string;
  type: string;
  completed: boolean | number;
  created_by: string;
  created_at: string;
  synced: boolean;
}

export interface OfflineMemoryItem {
  id: number;
  patient_email: string;
  kind: "photo" | "voice";
  title: string;
  description?: string;
  happened_on?: string | null;
  family_member?: string;
  content_type: string;
  created_at: string;
  blob_url?: string;
  base64_data?: string;
}

export interface OfflineFamilyMember {
  id: number;
  patient_email: string;
  name: string;
  relationship: string;
  notes?: string;
  created_at: string;
}

export interface OfflineRiskHistory {
  patient_email: string;
  cognitive_history: unknown[];
  clinical_risk: unknown[];
  ai_decisions: unknown[];
  cognitive_score: number;
  rating: string;
  recommended_level: number;
  updated_at: string;
}

export interface SyncQueueItem {
  id: string;
  action: string;
  payload: Record<string, unknown>;
  client_id: string;
  idempotency_key: string;
  created_at: string;
  status: "pending" | "syncing" | "synced" | "failed";
  retry_count: number;
  error?: string;
}

let dbInstance: IDBDatabase | null = null;

export function openLocalDB(): Promise<IDBDatabase> {
  if (typeof window === "undefined" || !window.indexedDB) {
    return Promise.reject(new Error("IndexedDB is not supported in this environment"));
  }

  if (dbInstance) {
    return Promise.resolve(dbInstance);
  }

  return new Promise((resolve, reject) => {
    const request = window.indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = (event) => {
      const db = (event.target as IDBOpenDBRequest).result;

      // 1. Patients store
      if (!db.objectStoreNames.contains("patients")) {
        db.createObjectStore("patients", { keyPath: "email" });
      }

      // 2. Activity Sessions store
      if (!db.objectStoreNames.contains("activity_sessions")) {
        const sessionStore = db.createObjectStore("activity_sessions", { keyPath: "id" });
        sessionStore.createIndex("idx_patient", "patient_email", { unique: false });
        sessionStore.createIndex("idx_completed_at", "completed_at", { unique: false });
        sessionStore.createIndex("idx_synced", "synced", { unique: false });
        sessionStore.createIndex("idx_client_id", "client_id", { unique: true });
      }

      // 3. Game Progress store
      if (!db.objectStoreNames.contains("game_progress")) {
        const progressStore = db.createObjectStore("game_progress", { keyPath: "key" });
        progressStore.createIndex("idx_patient", "patient_email", { unique: false });
      }

      // 4. Reminders store
      if (!db.objectStoreNames.contains("reminders")) {
        const reminderStore = db.createObjectStore("reminders", { keyPath: "id" });
        reminderStore.createIndex("idx_patient", "patient_email", { unique: false });
        reminderStore.createIndex("idx_due_at", "due_at", { unique: false });
      }

      // 5. Family Memories store
      if (!db.objectStoreNames.contains("family_memories")) {
        const memoryStore = db.createObjectStore("family_memories", { keyPath: "id" });
        memoryStore.createIndex("idx_patient", "patient_email", { unique: false });
      }

      // 6. Family Members store
      if (!db.objectStoreNames.contains("family_members")) {
        const familyStore = db.createObjectStore("family_members", { keyPath: "id" });
        familyStore.createIndex("idx_patient", "patient_email", { unique: false });
      }

      // 7. Risk & Cognitive History store
      if (!db.objectStoreNames.contains("risk_history")) {
        db.createObjectStore("risk_history", { keyPath: "patient_email" });
      }

      // 8. Sync Queue store
      if (!db.objectStoreNames.contains("sync_queue")) {
        const syncStore = db.createObjectStore("sync_queue", { keyPath: "id" });
        syncStore.createIndex("idx_status", "status", { unique: false });
        syncStore.createIndex("idx_created_at", "created_at", { unique: false });
      }
    };

    request.onsuccess = () => {
      dbInstance = request.result;
      dbInstance.onclose = () => {
        dbInstance = null;
      };
      resolve(dbInstance);
    };

    request.onerror = () => {
      reject(request.error);
    };
  });
}

/** Generic helpers for IndexedDB operations */

export async function dbPut<T>(storeName: string, value: T): Promise<void> {
  const db = await openLocalDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, "readwrite");
    const store = tx.objectStore(storeName);
    const request = store.put(value);
    request.onsuccess = () => resolve();
    request.onerror = () => reject(request.error);
  });
}

export async function dbGet<T>(storeName: string, key: IDBValidKey): Promise<T | undefined> {
  const db = await openLocalDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, "readonly");
    const store = tx.objectStore(storeName);
    const request = store.get(key);
    request.onsuccess = () => resolve(request.result as T | undefined);
    request.onerror = () => reject(request.error);
  });
}

export async function dbGetAll<T>(storeName: string): Promise<T[]> {
  const db = await openLocalDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, "readonly");
    const store = tx.objectStore(storeName);
    const request = store.getAll();
    request.onsuccess = () => resolve((request.result || []) as T[]);
    request.onerror = () => reject(request.error);
  });
}

export async function dbGetAllByIndex<T>(
  storeName: string,
  indexName: string,
  query: IDBValidKey | IDBKeyRange
): Promise<T[]> {
  const db = await openLocalDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, "readonly");
    const store = tx.objectStore(storeName);
    const index = store.index(indexName);
    const request = index.getAll(query);
    request.onsuccess = () => resolve((request.result || []) as T[]);
    request.onerror = () => reject(request.error);
  });
}

export async function dbDelete(storeName: string, key: IDBValidKey): Promise<void> {
  const db = await openLocalDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, "readwrite");
    const store = tx.objectStore(storeName);
    const request = store.delete(key);
    request.onsuccess = () => resolve();
    request.onerror = () => reject(request.error);
  });
}

export async function dbClear(storeName: string): Promise<void> {
  const db = await openLocalDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, "readwrite");
    const store = tx.objectStore(storeName);
    const request = store.clear();
    request.onsuccess = () => resolve();
    request.onerror = () => reject(request.error);
  });
}
