import { describe, it } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  MISSED_REMINDER_DELAY_MINUTES,
  isWithinQuietHours,
  shouldMarkReminderMissed,
  shouldSendMissedAlert,
  summarizeReminderEvents,
} from "../lib/reminders/events.ts";

const root = fileURLToPath(new URL("..", import.meta.url));

describe("Feature 1: Reminder Events, Quiet Hours & RLS", () => {
  it("marks a reminder missed only after 30 minutes and never if done", () => {
    const due = new Date("2026-12-01T10:00:00.000Z");
    const reminder = { id: 1, title: "Morning pills", due_at: due.toISOString(), completed: 0 };

    const at29m = new Date(due.getTime() + (MISSED_REMINDER_DELAY_MINUTES - 1) * 60_000);
    assert.equal(shouldMarkReminderMissed(reminder, undefined, at29m), false);

    const at30m = new Date(due.getTime() + MISSED_REMINDER_DELAY_MINUTES * 60_000);
    assert.equal(shouldMarkReminderMissed(reminder, undefined, at30m), true);

    assert.equal(
      shouldMarkReminderMissed(
        reminder,
        { reminder_id: 1, due_at: due.toISOString(), status: "done" },
        at30m
      ),
      false
    );
  });

  it("enforces quiet hours (22:00 to 06:00 local) unless reminder is important", () => {
    // 23:30 IST = 18:00 UTC
    const lateNightIst = new Date("2026-12-01T18:00:00.000Z");
    assert.equal(isWithinQuietHours(lateNightIst, "Asia/Kolkata"), true);

    const ev = { reminder_id: 1, due_at: "2026-12-01T17:00:00.000Z", status: "missed" };
    assert.equal(
      shouldSendMissedAlert({ event: ev, reminderImportant: false, now: lateNightIst, timeZone: "Asia/Kolkata" }),
      false
    );
    assert.equal(
      shouldSendMissedAlert({ event: ev, reminderImportant: true, now: lateNightIst, timeZone: "Asia/Kolkata" }),
      true
    );
  });

  it("deduplicates alerts when alert_sent_at is already set and summarizes counts idempotently", () => {
    const sentEv = {
      reminder_id: 1,
      due_at: "2026-12-01T09:00:00.000Z",
      status: "missed",
      alert_sent_at: "2026-12-01T09:31:00.000Z",
    };
    const daytimeIst = new Date("2026-12-01T05:00:00.000Z"); // 10:30 IST
    assert.equal(
      shouldSendMissedAlert({ event: sentEv, reminderImportant: false, now: daytimeIst, timeZone: "Asia/Kolkata" }),
      false
    );

    const summary = summarizeReminderEvents(
      [{ id: 1, title: "Lunch", due_at: "2026-12-01T07:00:00.000Z", completed: 1 }],
      [{ reminder_id: 1, due_at: "2026-12-01T07:00:00.000Z", status: "done", acted_at: "2026-12-01T07:05:00.000Z" }],
      daytimeIst,
      "Asia/Kolkata"
    );
    assert.equal(summary.todayItems.length, 1);
    assert.equal(summary.todayItems[0].status, "done");
    assert.equal(summary.sevenDayCounts.done, 1);
  });

  it("RLS policy restricts caregiver reads to active links only", () => {
    const sql = fs.readFileSync(
      path.join(root, "supabase/migrations/20261202010000_reminder_events.sql"),
      "utf8"
    );
    assert.match(sql, /ENABLE ROW LEVEL SECURITY/);
    assert.match(sql, /l\.status = 'active'/);
    assert.match(sql, /\(SELECT auth\.uid\(\)\)/);
  });
});
