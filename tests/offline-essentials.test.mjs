import { describe, it, beforeEach } from "node:test";
import assert from "node:assert/strict";
import {
  flushOfflineReminderQueue,
  loadOfflineDoneQueue,
  loadOfflineEssentials,
  queueOfflineReminderDone,
  saveOfflineEssentials,
} from "../lib/offline-essentials.ts";
import { clearLocalUserData } from "../lib/storage.ts";

// Minimal localStorage polyfill for Node unit test
const store = new Map();
globalThis.localStorage = {
  getItem: (k) => (store.has(k) ? store.get(k) : null),
  setItem: (k, v) => { store.set(k, String(v)); },
  removeItem: (k) => { store.delete(k); },
  clear: () => { store.clear(); },
  key: (i) => Array.from(store.keys())[i] ?? null,
  get length() { return store.size; },
};

describe("Feature 4: Offline Essentials & Sign-Out Isolation", () => {
  beforeEach(() => {
    store.clear();
  });

  it("reads cached essentials for same user and blocks cross-account leakage", () => {
    saveOfflineEssentials({
      userId: "user-a",
      savedAt: "2026-12-01T10:00:00.000Z",
      remindersToday: [{ id: 1, title: "Tea", due_at: "2026-12-01T10:00:00.000Z", completed: 0 }],
      emergencyCard: null,
      caregiverToday: null,
    });

    const userAData = loadOfflineEssentials("user-a");
    assert.equal(userAData?.remindersToday.length, 1);

    // Switching to user-b must return null and purge user-a data
    const userBData = loadOfflineEssentials("user-b");
    assert.equal(userBData, null);
    assert.equal(loadOfflineEssentials("user-a"), null);
  });

  it("queues Done offline with earliest-Done winning and flushes cleanly", async () => {
    queueOfflineReminderDone("user-a", 10, "2026-12-01T10:05:00.000Z");
    queueOfflineReminderDone("user-a", 10, "2026-12-01T10:02:00.000Z"); // earlier!
    queueOfflineReminderDone("user-a", 10, "2026-12-01T10:09:00.000Z"); // later ignored

    const q = loadOfflineDoneQueue("user-a");
    assert.equal(q.length, 1);
    assert.equal(q[0].actedAt, "2026-12-01T10:02:00.000Z");

    const sent = [];
    const count = await flushOfflineReminderQueue("user-a", async (item) => {
      sent.push(item);
    });
    assert.equal(count, 1);
    assert.equal(sent.length, 1);
    assert.equal(loadOfflineDoneQueue("user-a").length, 0);
  });

  it("clears offline essentials and queue on sign-out via clearLocalUserData", () => {
    saveOfflineEssentials({
      userId: "user-a",
      savedAt: "2026-12-01T10:00:00.000Z",
      remindersToday: [],
      emergencyCard: null,
      caregiverToday: null,
    });
    queueOfflineReminderDone("user-a", 42, "2026-12-01T10:00:00.000Z");

    clearLocalUserData();
    assert.equal(loadOfflineEssentials("user-a"), null);
    assert.equal(loadOfflineDoneQueue("user-a").length, 0);
  });
});
