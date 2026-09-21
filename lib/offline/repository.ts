/**
 * Offline-First Repository Layer for Neurovia
 * Decouples the React UI from direct network requests and manages IndexedDB <-> Backend synchronization
 */

import {
  dbGet,
  dbGetAll,
  dbPut,
  openLocalDB,
  OfflinePatient,
  OfflineGameSession,
  OfflineGameProgress,
  OfflineReminder,
  OfflineMemoryItem,
  OfflineFamilyMember,
} from "./db";
import { enqueueSync, flushSyncQueue, isOnline } from "./sync";
import { buildCognitiveSeries } from "../ml/time-series";
import { buildClinicalRiskTimeline } from "../ml/clinical-risk";
import { buildDecisionHistory } from "../ml/decision-history";
import { predictDifficulty } from "../ml/adaptive-difficulty";
import { recommendGame } from "../ml/recommendation";
import { normalizeGameSession } from "../services/gameAnalyticsService";

const GAME_NAMES = [
  "Family Recognition",
  "Mahjong Memories",
  "Sequence Steps",
  "Word Trail",
  "Pattern Recall",
  "Grid Sequence",
  "Word Scramble",
  "Reaction Time",
  "Color Recall",
  "Copy The Drawing",
  "Name The Picture",
  "Category Challenge",
  "Story Recall",
  "Describe The Scene",
  "Find The Way",
  "Photo Memories",
  "What Changed?",
  "Picture Path",
];

export interface AppStateData {
  user: { email: string };
  profile: {
    email: string;
    display_name: string;
    role: "patient" | "caregiver" | "doctor";
    preferred_language: string;
    patient_code: string;
    linked_patient_email: string | null;
    consent_accepted: number;
  };
  patient: {
    email: string;
    display_name: string;
    patient_code: string;
  } | null;
  patientDetails: Record<string, unknown> | null;
  cognitive: {
    score: number;
    level: number;
    rating: string;
  };
  ai: {
    recommendation: {
      game: string;
      activity: string;
      reason: string;
      exploration: boolean;
      scoreWeight: number;
      confidence?: number;
      algorithm?: string;
    };
    modelPolicy?: string;
  };
  gameLevels: Record<string, { level: number; bestScore: number; plays: number }>;
  sessions: Array<{
    id: number | string;
    activity: string;
    score: number;
    level: number;
    duration_seconds: number;
    completed_at: string;
    client_id?: string;
    synced?: boolean;
  }>;
  cognitiveHistory: unknown[];
  clinicalRisk: unknown;
  aiDecisions: unknown[];
  reminders: OfflineReminder[];
  family: OfflineFamilyMember[];
  memories: OfflineMemoryItem[];
  isOffline?: boolean;
  pendingSyncCount?: number;
  [key: string]: unknown;
}

class OfflineRepository {
  /**
   * Loads the complete application state.
   * If online: fetches fresh state from /api/state, stores in IndexedDB, flushes sync queue.
   * If offline or network fails: loads cached state from IndexedDB and recalculates trends locally.
   */
  async loadAppState(accessToken?: string): Promise<AppStateData> {
    if (isOnline()) {
      try {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 8000); // 8s network timeout

        const response = await fetch("/api/state", {
          cache: "no-store",
          headers: {
            ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
          },
          signal: controller.signal,
        });
        clearTimeout(timeoutId);

        if (response.ok) {
          const data = (await response.json()) as AppStateData;
          // Asynchronously persist to local IndexedDB without blocking response
          void this.persistStateToLocalDB(data);
          // Trigger background sync flush
          void flushSyncQueue(accessToken);
          return { ...data, isOffline: false };
        } else if (response.status === 401) {
          throw new Error("Your session expired. Please sign in again.");
        } else if (response.status === 403) {
          throw new Error("Access denied. Please check your role permissions.");
        }
      } catch (networkError) {
        if (
          networkError instanceof Error &&
          (networkError.message.includes("session expired") ||
            networkError.message.includes("Access denied"))
        ) {
          throw networkError;
        }
        console.warn("Online state fetch failed, falling back to local storage:", networkError);
      }
    }

    // Fallback to local storage when offline or server unreachable
    return this.loadStateFromLocalDB();
  }

  /**
   * Persists server snapshot to local IndexedDB stores
   */
  async persistStateToLocalDB(data: AppStateData): Promise<void> {
    try {
      await openLocalDB();
      const patientEmail = data.patient?.email || data.profile?.email;
      if (!patientEmail) return;

      // 1. Patient profile & details
      await dbPut<OfflinePatient>("patients", {
        email: patientEmail,
        display_name: data.patient?.display_name || data.profile?.display_name || "Patient",
        role: data.profile?.role || "patient",
        preferred_language: data.profile?.preferred_language || "en",
        patient_code: data.patient?.patient_code || data.profile?.patient_code || "",
        linked_patient_email: data.profile?.linked_patient_email || null,
        consent_accepted: data.profile?.consent_accepted || 1,
        details: data.patientDetails || undefined,
        updated_at: new Date().toISOString(),
      });

      // 2. Activity sessions
      if (Array.isArray(data.sessions)) {
        for (const s of data.sessions) {
          const clientId = s.client_id || `srv_${s.id}`;
          await dbPut<OfflineGameSession>("activity_sessions", {
            id: s.id,
            client_id: clientId,
            patient_email: patientEmail,
            activity: s.activity,
            score: s.score,
            level: s.level,
            duration_seconds: s.duration_seconds,
            completed_at: s.completed_at,
            synced: true,
          });
        }
      }

      // 3. Game progress levels
      if (data.gameLevels && typeof data.gameLevels === "object") {
        for (const [activity, p] of Object.entries(data.gameLevels)) {
          await dbPut<OfflineGameProgress>("game_progress", {
            key: `${patientEmail}:${activity}`,
            patient_email: patientEmail,
            activity,
            level: p.level,
            best_score: p.bestScore,
            plays: p.plays,
            updated_at: new Date().toISOString(),
          });
        }
      }

      // 4. Reminders
      if (Array.isArray(data.reminders)) {
        for (const r of data.reminders) {
          await dbPut<OfflineReminder>("reminders", {
            id: r.id,
            patient_email: patientEmail,
            title: r.title,
            note: r.note || "",
            due_at: r.due_at,
            type: r.type || "general",
            completed: Boolean(r.completed),
            created_by: r.created_by || patientEmail,
            created_at: r.created_at || new Date().toISOString(),
            synced: true,
          });
        }
      }

      // 5. Family members
      if (Array.isArray(data.family)) {
        for (const f of data.family) {
          await dbPut<OfflineFamilyMember>("family_members", {
            id: f.id,
            patient_email: patientEmail,
            name: f.name,
            relationship: f.relationship,
            notes: f.notes || "",
            created_at: f.created_at || new Date().toISOString(),
          });
        }
      }

      // 6. Family memories
      if (Array.isArray(data.memories)) {
        for (const m of data.memories) {
          await dbPut<OfflineMemoryItem>("family_memories", {
            id: m.id,
            patient_email: patientEmail,
            kind: m.kind,
            title: m.title,
            description: m.description,
            happened_on: m.happened_on,
            family_member: m.family_member,
            content_type: m.content_type,
            created_at: m.created_at,
          });
        }
      }
    } catch (err) {
      console.warn("Failed to persist state into local IndexedDB:", err);
    }
  }

  /**
   * Reconstructs complete AppState from local IndexedDB with client-side AI computations
   */
  async loadStateFromLocalDB(): Promise<AppStateData> {
    await openLocalDB();

    const patients = await dbGetAll<OfflinePatient>("patients");
    const activePatient = patients[0];

    if (!activePatient) {
      throw new Error("No offline patient data found. Please connect to internet once to download your care space.");
    }

    const patientEmail = activePatient.email;

    // Load local sessions
    const rawSessions = await dbGetAll<OfflineGameSession>("activity_sessions");
    const patientSessions = rawSessions
      .filter((s) => s.patient_email === patientEmail)
      .sort((a, b) => b.completed_at.localeCompare(a.completed_at));

    // Load game progress
    const progressList = await dbGetAll<OfflineGameProgress>("game_progress");
    const gameLevels: Record<string, { level: number; bestScore: number; plays: number }> = {};
    for (const p of progressList.filter((p) => p.patient_email === patientEmail)) {
      gameLevels[p.activity] = { level: p.level, bestScore: p.best_score, plays: p.plays };
    }

    // Load reminders
    const reminders = await dbGetAll<OfflineReminder>("reminders");
    const patientReminders = reminders.filter((r) => r.patient_email === patientEmail);

    // Load family members & memories
    const family = await dbGetAll<OfflineFamilyMember>("family_members");
    const memories = await dbGetAll<OfflineMemoryItem>("family_memories");

    // Local cognitive analytics calculation
    const typedSessions = patientSessions.map((s) => ({
      id: s.id,
      activity: s.activity,
      score: s.score,
      level: s.level,
      duration_seconds: s.duration_seconds,
      completed_at: s.completed_at,
      client_id: s.client_id,
      synced: s.synced,
    }));

    const recentScores = typedSessions.slice(0, 30).map((s) => s.score);
    const cognitiveScore = recentScores.length
      ? Math.round(recentScores.reduce((a, b) => a + b, 0) / recentScores.length)
      : 0;

    const recommendedLevel = Math.max(1, Math.min(50, 1 + Math.floor(cognitiveScore / 2)));
    const rating =
      cognitiveScore >= 90
        ? "Excellent"
        : cognitiveScore >= 75
        ? "Strong"
        : cognitiveScore >= 60
        ? "Steady"
        : cognitiveScore >= 40
        ? "Developing"
        : "Building baseline";

    const cognitiveHistory = buildCognitiveSeries(
      typedSessions.map((s) => ({
        score: s.score,
        completedAt: s.completed_at,
        activity: s.activity,
      }))
    );

    const clinicalRisk = buildClinicalRiskTimeline(
      typedSessions.map((s) => ({
        score: s.score,
        completedAt: s.completed_at,
        activity: s.activity,
        durationSeconds: s.duration_seconds,
      })),
      "monthly"
    );

    const aiDecisions = buildDecisionHistory(
      typedSessions.map((s, idx) => ({
        id: typeof s.id === "number" ? s.id : idx + 1,
        activity: s.activity,
        score: s.score,
        level: s.level,
        durationSeconds: s.duration_seconds,
        completedAt: s.completed_at,
      }))
    );

    const recommendation = recommendGame(
      GAME_NAMES,
      typedSessions.slice(0, 30).map((s) => ({
        activity: s.activity,
        score: s.score,
        completedAt: s.completed_at,
      }))
    );

    return {
      user: { email: activePatient.email },
      profile: {
        email: activePatient.email,
        display_name: activePatient.display_name,
        role: activePatient.role,
        preferred_language: activePatient.preferred_language,
        patient_code: activePatient.patient_code,
        linked_patient_email: activePatient.linked_patient_email || null,
        consent_accepted: activePatient.consent_accepted,
      },
      patient: {
        email: activePatient.email,
        display_name: activePatient.display_name,
        patient_code: activePatient.patient_code,
      },
      patientDetails: (activePatient.details as Record<string, unknown>) || null,
      cognitive: {
        score: cognitiveScore,
        level: recommendedLevel,
        rating,
      },
      ai: {
        recommendation: {
          game: recommendation.activity,
          activity: recommendation.activity,
          reason: recommendation.reason,
          confidence: recommendation.confidence,
          algorithm: recommendation.algorithm,
          exploration: false,
          scoreWeight: 1,
        },
        modelPolicy: "Free and open models only",
      },
      gameLevels,
      sessions: typedSessions,
      cognitiveHistory,
      clinicalRisk,
      aiDecisions,
      reminders: patientReminders,
      family: family.filter((f) => f.patient_email === patientEmail),
      memories: memories.filter((m) => m.patient_email === patientEmail),
      isOffline: true,
    };
  }

  /**
   * Records a completed game session offline first
   */
  async recordGameSession(params: {
    patientEmail: string;
    activity: string;
    score: number;
    level: number;
    duration: number;
    rawMetrics?: Record<string, unknown>;
    accessToken?: string;
  }): Promise<{
    optimisticLevel: number;
    nextLevel: number;
    clientId: string;
  }> {
    const { patientEmail, activity, score, level, duration, rawMetrics, accessToken } = params;
    const clientId = crypto.randomUUID();
    const now = new Date().toISOString();

    // 1. Calculate local adaptive difficulty
    const rawSessions = await dbGetAll<OfflineGameSession>("activity_sessions");
    const history = rawSessions
      .filter((s) => s.patient_email === patientEmail && s.activity === activity)
      .slice(0, 10)
      .map((s) => ({ score: s.score, level: s.level, durationSeconds: s.duration_seconds }));

    const progressKey = `${patientEmail}:${activity}`;
    const currentProgress = await dbGet<OfflineGameProgress>("game_progress", progressKey);
    const plays = (currentProgress?.plays || 0) + 1;

    const adaptive = predictDifficulty({
      currentScore: score,
      currentLevel: level,
      durationSeconds: duration,
      plays,
      history,
    });

    const optimisticLevel = adaptive.nextLevel;

    // 2. Normalize session metrics
    const normalized = normalizeGameSession({
      activity,
      score,
      level,
      durationSeconds: duration,
      rawMetrics,
      completedAt: now,
    });

    // 3. Save to local IndexedDB
    const localSession: OfflineGameSession = {
      id: clientId,
      client_id: clientId,
      patient_email: patientEmail,
      activity,
      score,
      level,
      duration_seconds: duration,
      completed_at: now,
      accuracy: normalized.accuracy,
      reaction_time_ms: normalized.reactionTimeMs,
      completion_time_ms: normalized.completionTimeMs,
      errors: normalized.errors,
      attempts: normalized.attempts,
      cognitive_domain_scores: normalized.cognitiveDomainScores,
      raw_metrics: normalized.rawMetrics,
      synced: false,
    };

    await dbPut("activity_sessions", localSession);

    // 4. Update local game progress
    await dbPut<OfflineGameProgress>("game_progress", {
      key: progressKey,
      patient_email: patientEmail,
      activity,
      level: optimisticLevel,
      best_score: Math.max(currentProgress?.best_score || 0, score),
      plays,
      updated_at: now,
    });

    // 5. Enqueue for background synchronization
    await enqueueSync(
      "session:add",
      {
        activity,
        score,
        duration,
        level,
        rawMetrics: normalized.rawMetrics,
        accuracy: normalized.accuracy,
        reactionTimeMs: normalized.reactionTimeMs,
        completionTimeMs: normalized.completionTimeMs,
        errors: normalized.errors,
        attempts: normalized.attempts,
      },
      clientId
    );

    // 6. Trigger immediate sync if online
    if (isOnline()) {
      void flushSyncQueue(accessToken);
    }

    return {
      optimisticLevel,
      nextLevel: optimisticLevel,
      clientId,
    };
  }

  /**
   * Toggles reminder completion state locally first
   */
  async toggleReminder(id: number | string, accessToken?: string): Promise<boolean> {
    const reminder = await dbGet<OfflineReminder>("reminders", id);
    if (!reminder) return false;

    reminder.completed = !reminder.completed;
    reminder.synced = false;
    await dbPut("reminders", reminder);

    await enqueueSync("reminder:toggle", { id });

    if (isOnline()) {
      void flushSyncQueue(accessToken);
    }

    return Boolean(reminder.completed);
  }

  /**
   * Adds reminder locally first
   */
  async addReminder(
    params: {
      patientEmail: string;
      title: string;
      dueAt: string;
      note?: string;
      type?: string;
      createdBy?: string;
    },
    accessToken?: string
  ): Promise<OfflineReminder> {
    const clientId = crypto.randomUUID();
    const reminder: OfflineReminder = {
      id: clientId,
      patient_email: params.patientEmail,
      title: params.title,
      note: params.note || "",
      due_at: params.dueAt,
      type: params.type || "general",
      completed: false,
      created_by: params.createdBy || params.patientEmail,
      created_at: new Date().toISOString(),
      synced: false,
    };

    await dbPut("reminders", reminder);
    await enqueueSync(
      "reminder:add",
      {
        title: params.title,
        dueAt: params.dueAt,
        note: params.note,
        type: params.type,
      },
      clientId
    );

    if (isOnline()) {
      void flushSyncQueue(accessToken);
    }

    return reminder;
  }

  /**
   * Updates patient details locally first
   */
  async updatePatientDetails(
    patientEmail: string,
    details: Record<string, unknown>,
    accessToken?: string
  ): Promise<void> {
    const patient = await dbGet<OfflinePatient>("patients", patientEmail);
    if (patient) {
      patient.details = { ...(patient.details || {}), ...details };
      patient.updated_at = new Date().toISOString();
      await dbPut("patients", patient);
    }

    await enqueueSync("patient-details:update", { details });

    if (isOnline()) {
      void flushSyncQueue(accessToken);
    }
  }

  /**
   * Caches a photo blob in IndexedDB for offline memory viewing
   */
  async cachePhotoBlob(id: number, blob: Blob): Promise<string> {
    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onloadend = () => resolve(reader.result as string);
        reader.onerror = reject;
        reader.readAsDataURL(blob);
      });

      const memory = await dbGet<OfflineMemoryItem>("family_memories", id);
      if (memory) {
        memory.base64_data = dataUrl;
        await dbPut("family_memories", memory);
      } else {
        await dbPut("family_memories", {
          id,
          patient_email: "",
          kind: "photo",
          title: `Memory #${id}`,
          content_type: blob.type || "image/jpeg",
          created_at: new Date().toISOString(),
          base64_data: dataUrl,
        });
      }
      return dataUrl;
    } catch {
      return "";
    }
  }

  /**
   * Retrieves cached photo data URL from IndexedDB
   */
  async getCachedPhotoUrl(id: number): Promise<string | null> {
    try {
      const memory = await dbGet<OfflineMemoryItem>("family_memories", id);
      if (memory?.base64_data) {
        return memory.base64_data;
      }
      return null;
    } catch {
      return null;
    }
  }
}

export const offlineRepository = new OfflineRepository();
