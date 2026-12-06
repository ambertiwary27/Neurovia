import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  buildEveningSummary,
  formatEveningSummaryText,
  isEveningSummaryDue,
} from "../lib/reminders/evening-summary.ts";

describe("Feature 2: Caregiver Evening Summary", () => {
  it("computes accurate daily counts and plain summary sentence", () => {
    // 20:15 IST = 14:45 UTC on 2026-12-01
    const now = new Date("2026-12-01T14:45:00.000Z");
    const stats = buildEveningSummary({
      reminders: [
        { id: 1, title: "Morning", due_at: "2026-12-01T03:00:00.000Z", completed: 1 },
        { id: 2, title: "Afternoon", due_at: "2026-12-01T08:00:00.000Z", completed: 1 },
        { id: 3, title: "Evening", due_at: "2026-12-01T12:00:00.000Z", completed: 0 },
      ],
      reminderEvents: [
        { reminder_id: 1, due_at: "2026-12-01T03:00:00.000Z", status: "done" },
        { reminder_id: 2, due_at: "2026-12-01T08:00:00.000Z", status: "done" },
        { reminder_id: 3, due_at: "2026-12-01T12:00:00.000Z", status: "missed" },
      ],
      sessions: [{ completed_at: "2026-12-01T05:00:00.000Z" }],
      safetyAlerts: [],
      caregiverCheckinMood: 4,
      now,
      timeZone: "Asia/Kolkata",
    });

    assert.equal(stats.remindersDone, 2);
    assert.equal(stats.remindersTotal, 3);
    assert.equal(stats.remindersMissed, 1);
    assert.equal(stats.gamesPlayed, 1);
    assert.equal(stats.safetyEventsCount, 0);
    assert.equal(stats.caregiverMood, 4);
    assert.match(formatEveningSummaryText(stats), /2 of 3 reminders done \(1 missed\)\. 1 game played\. No safety alerts\./);
  });

  it("handles an empty day cleanly without errors", () => {
    const stats = buildEveningSummary({
      reminders: [],
      reminderEvents: [],
      sessions: [],
      safetyAlerts: [],
      caregiverCheckinMood: null,
      now: new Date("2026-12-01T14:45:00.000Z"),
      timeZone: "Asia/Kolkata",
    });
    assert.equal(stats.hasAnyData, false);
    assert.equal(formatEveningSummaryText(stats), "No reminders, games, or safety alerts recorded today.");
  });

  it("respects caregiver timezone and toggle/time settings", () => {
    // 14:45 UTC = 20:15 Asia/Kolkata (due for 20:00), but 09:45 America/New_York (not due for 20:00)
    const now = new Date("2026-12-01T14:45:00.000Z");
    assert.equal(isEveningSummaryDue(now, { enabled: true, time: "20:00", timeZone: "Asia/Kolkata" }), true);
    assert.equal(isEveningSummaryDue(now, { enabled: true, time: "20:00", timeZone: "America/New_York" }), false);
    assert.equal(isEveningSummaryDue(now, { enabled: false, time: "20:00", timeZone: "Asia/Kolkata" }), false);
  });

  it("never exposes caregiver check-in mood in shared summary text", () => {
    const stats = buildEveningSummary({
      reminders: [],
      reminderEvents: [],
      sessions: [{ completed_at: "2026-12-01T05:00:00.000Z" }],
      safetyAlerts: [],
      caregiverCheckinMood: 2,
      now: new Date("2026-12-01T14:45:00.000Z"),
      timeZone: "Asia/Kolkata",
    });
    const sharedText = formatEveningSummaryText(stats);
    assert.ok(!sharedText.includes("mood") && !sharedText.includes("2/5"));
  });
});
