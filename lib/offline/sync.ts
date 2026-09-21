/**
 * Sync Manager for Neurovia Offline-First Architecture
 * Handles queueing, background syncing, online/offline detection, and conflict-free flushing
 */

import {
  dbGet,
  dbGetAll,
  dbPut,
  dbDelete,
  SyncQueueItem,
  OfflineGameSession,
  OfflineReminder,
} from "./db";

type SyncListener = (syncing: boolean, pendingCount: number) => void;
const syncListeners = new Set<SyncListener>();

let isSyncing = false;

export function isOnline(): boolean {
  if (typeof window === "undefined" || typeof navigator === "undefined") return true;
  return navigator.onLine;
}

export function subscribeNetworkStatus(callback: (online: boolean) => void): () => void {
  if (typeof window === "undefined") return () => {};

  const handleOnline = () => callback(true);
  const handleOffline = () => callback(false);

  window.addEventListener("online", handleOnline);
  window.addEventListener("offline", handleOffline);

  return () => {
    window.removeEventListener("online", handleOnline);
    window.removeEventListener("offline", handleOffline);
  };
}

export function subscribeSyncProgress(listener: SyncListener): () => void {
  syncListeners.add(listener);
  return () => syncListeners.delete(listener);
}

function notifySyncProgress(syncing: boolean, count: number) {
  syncListeners.forEach((fn) => {
    try {
      fn(syncing, count);
    } catch {
      // ignore
    }
  });
}

/** Enqueue a mutation for background syncing */
export async function enqueueSync(
  action: string,
  payload: Record<string, unknown>,
  clientId = crypto.randomUUID()
): Promise<SyncQueueItem> {
  const item: SyncQueueItem = {
    id: crypto.randomUUID(),
    action,
    payload,
    client_id: clientId,
    idempotency_key: crypto.randomUUID(),
    created_at: new Date().toISOString(),
    status: "pending",
    retry_count: 0,
  };

  await dbPut("sync_queue", item);
  const pending = await getPendingSyncCount();
  notifySyncProgress(false, pending);
  return item;
}

export async function getPendingSyncCount(): Promise<number> {
  try {
    const items = await dbGetAll<SyncQueueItem>("sync_queue");
    return items.filter((i) => i.status === "pending" || i.status === "failed").length;
  } catch {
    return 0;
  }
}

/** Flush all pending operations to the server sequentially */
export async function flushSyncQueue(accessToken?: string): Promise<{ synced: number; failed: number }> {
  if (!isOnline() || isSyncing) {
    return { synced: 0, failed: 0 };
  }

  isSyncing = true;
  let synced = 0;
  let failed = 0;

  try {
    const allItems = await dbGetAll<SyncQueueItem>("sync_queue");
    const queue = allItems
      .filter((i) => i.status === "pending" || i.status === "failed")
      .sort((a, b) => a.created_at.localeCompare(b.created_at));

    notifySyncProgress(true, queue.length);

    for (const item of queue) {
      if (!isOnline()) break; // Lost connection mid-sync

      item.status = "syncing";
      await dbPut("sync_queue", item);

      try {
        const response = await fetch("/api/state", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Idempotency-Key": item.idempotency_key,
            ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
          },
          body: JSON.stringify({
            ...item.payload,
            action: item.action,
            client_id: item.client_id,
          }),
        });

        if (response.ok) {
          const result = await response.json();
          // Mark local records as synced
          await handleSyncSuccess(item);
          await dbDelete("sync_queue", item.id);
          synced++;
        } else if (response.status >= 400 && response.status < 500) {
          // Client error (validation / unauthorized) - do not loop forever
          const errData = await response.json().catch(() => ({ error: "Sync rejected" }));
          item.status = "failed";
          item.retry_count++;
          item.error = errData.error || `HTTP ${response.status}`;
          await dbPut("sync_queue", item);
          failed++;
        } else {
          // Server error (5xx) - leave as pending for retry
          item.status = "pending";
          item.retry_count++;
          await dbPut("sync_queue", item);
          failed++;
          break; // Avoid hammering server on 5xx
        }
      } catch (networkErr: unknown) {
        // Network dropped
        item.status = "pending";
        item.error = networkErr instanceof Error ? networkErr.message : "Network failure";
        await dbPut("sync_queue", item);
        failed++;
        break;
      }
    }
  } finally {
    isSyncing = false;
    const remaining = await getPendingSyncCount();
    notifySyncProgress(false, remaining);
  }

  return { synced, failed };
}

/** Update corresponding IndexedDB entity when sync completes */
async function handleSyncSuccess(item: SyncQueueItem) {
  try {
    if (item.action === "session:add") {
      const allSessions = await dbGetAll<OfflineGameSession>("activity_sessions");
      const session = allSessions.find((s) => s.client_id === item.client_id);
      if (session) {
        session.synced = true;
        await dbPut("activity_sessions", session);
      }
    } else if (item.action === "reminder:add") {
      const allReminders = await dbGetAll<OfflineReminder>("reminders");
      const reminder = allReminders.find((r) => String(r.id) === String(item.client_id));
      if (reminder) {
        reminder.synced = true;
        await dbPut("reminders", reminder);
      }
    } else if (item.action === "reminder:toggle") {
      const remId = Number(item.payload.id);
      const reminder = await dbGet<OfflineReminder>("reminders", remId);
      if (reminder) {
        reminder.synced = true;
        await dbPut("reminders", reminder);
      }
    }
  } catch (err) {
    console.warn("Failed to mark local record as synced:", err);
  }
}
