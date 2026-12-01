import type { EmergencyCardData } from "./emergency-card.ts";
import type { ReminderEventRow, ReminderRow } from "./reminders/events.ts";

export const OFFLINE_ESSENTIALS_KEY = "neurovia_offline_essentials";
export const OFFLINE_DONE_QUEUE_KEY = "neurovia_offline_done_queue";

export interface OfflineEssentialsPayload {
  userId: string;
  savedAt: string;
  remindersToday: ReminderRow[];
  emergencyCard: EmergencyCardData | null;
  caregiverToday: {
    reminders: ReminderRow[];
    reminderEvents: ReminderEventRow[];
  } | null;
}

export interface QueuedReminderDone {
  userId: string;
  id: number;
  actedAt: string;
}

export function saveOfflineEssentials(payload: OfflineEssentialsPayload): void {
  if (typeof localStorage === "undefined" || !payload.userId) return;
  try {
    localStorage.setItem(OFFLINE_ESSENTIALS_KEY, JSON.stringify(payload));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadOfflineEssentials(userId: string): OfflineEssentialsPayload | null {
  if (typeof localStorage === "undefined" || !userId) return null;
  try {
    const raw = localStorage.getItem(OFFLINE_ESSENTIALS_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as OfflineEssentialsPayload;
    if (!parsed || parsed.userId !== userId) {
      // Never expose another account's cached data
      localStorage.removeItem(OFFLINE_ESSENTIALS_KEY);
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function loadOfflineDoneQueue(userId: string): QueuedReminderDone[] {
  if (typeof localStorage === "undefined" || !userId) return [];
  try {
    const raw = localStorage.getItem(OFFLINE_DONE_QUEUE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as QueuedReminderDone[];
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((item) => item && item.userId === userId);
  } catch {
    return [];
  }
}

export function queueOfflineReminderDone(
  userId: string,
  id: number,
  actedAt = new Date().toISOString()
): QueuedReminderDone[] {
  if (typeof localStorage === "undefined" || !userId) return [];
  const current = loadOfflineDoneQueue(userId);
  const existingIdx = current.findIndex((item) => item.id === id);
  if (existingIdx >= 0) {
    // Earliest "Done" wins; never duplicate events
    if (actedAt < current[existingIdx].actedAt) {
      current[existingIdx] = { userId, id, actedAt };
    }
  } else {
    current.push({ userId, id, actedAt });
  }
  try {
    localStorage.setItem(OFFLINE_DONE_QUEUE_KEY, JSON.stringify(current));
  } catch {
    // Ignore
  }
  return current;
}

export async function flushOfflineReminderQueue(
  userId: string,
  sendDone: (item: QueuedReminderDone) => Promise<void>
): Promise<number> {
  if (typeof localStorage === "undefined" || !userId) return 0;
  const queue = loadOfflineDoneQueue(userId);
  if (!queue.length) return 0;

  const remaining: QueuedReminderDone[] = [];
  let flushed = 0;
  for (const item of queue) {
    try {
      await sendDone(item);
      flushed++;
    } catch {
      remaining.push(item);
    }
  }
  try {
    if (remaining.length) {
      localStorage.setItem(OFFLINE_DONE_QUEUE_KEY, JSON.stringify(remaining));
    } else {
      localStorage.removeItem(OFFLINE_DONE_QUEUE_KEY);
    }
  } catch {
    // Ignore
  }
  return flushed;
}
