import assert from "node:assert/strict";
import test from "node:test";
import {
  formatReminderAnnouncement,
  isReminderDue,
  getDueReminders,
} from "../lib/reminders/reminderVoice.ts";

test("Reminder Announcement - Exact user prompt examples", () => {
  // Medicine reminder → "It's time to take your medicine."
  assert.equal(
    formatReminderAnnouncement({ title: "Medicine reminder" }),
    "It's time to take your medicine."
  );

  // Dinner reminder → "It's time for dinner."
  assert.equal(
    formatReminderAnnouncement({ title: "Dinner reminder" }),
    "It's time for dinner."
  );

  // Breakfast reminder → "It's time for breakfast."
  assert.equal(
    formatReminderAnnouncement({ title: "Breakfast reminder" }),
    "It's time for breakfast."
  );

  // Doctor appointment → "It's time for your doctor appointment."
  assert.equal(
    formatReminderAnnouncement({ title: "Doctor appointment" }),
    "It's time for your doctor appointment."
  );

  // Exercise/walk reminder → "It's time for your exercise."
  assert.equal(
    formatReminderAnnouncement({ title: "Exercise/walk reminder" }),
    "It's time for your exercise."
  );

  // Any custom task → "It's time to [task]."
  assert.equal(
    formatReminderAnnouncement({ title: "Drink water" }),
    "It's time to drink water."
  );
  assert.equal(
    formatReminderAnnouncement({ title: "Water the plants" }),
    "It's time to water the plants."
  );
  assert.equal(
    formatReminderAnnouncement({ title: "Call daughter" }),
    "It's time to call daughter."
  );
  assert.equal(
    formatReminderAnnouncement({ title: "Call Maya" }),
    "It's time to call Maya."
  );
});

test("Reminder Announcement - Medicine variations", () => {
  assert.equal(
    formatReminderAnnouncement({ title: "Morning medicine" }),
    "It's time to take your medicine."
  );
  assert.equal(
    formatReminderAnnouncement({ title: "Take blood pressure medication" }),
    "It's time to take your medicine."
  );
  assert.equal(
    formatReminderAnnouncement({ title: "Evening pills" }),
    "It's time to take your medicine."
  );
  assert.equal(
    formatReminderAnnouncement({ title: "Heart tablets", type: "medicine" }),
    "It's time to take your medicine."
  );
});

test("Reminder Announcement - Meals, Appointments, and Exercise variations", () => {
  assert.equal(
    formatReminderAnnouncement({ title: "Dinner" }),
    "It's time for dinner."
  );
  assert.equal(
    formatReminderAnnouncement({ title: "Breakfast" }),
    "It's time for breakfast."
  );
  assert.equal(
    formatReminderAnnouncement({ title: "Lunch reminder" }),
    "It's time for lunch."
  );
  assert.equal(
    formatReminderAnnouncement({ title: "Doctor visit reminder" }),
    "It's time for your doctor appointment."
  );
  assert.equal(
    formatReminderAnnouncement({ title: "Clinic appointment" }),
    "It's time for your doctor appointment."
  );
  assert.equal(
    formatReminderAnnouncement({ title: "Morning walk" }),
    "It's time for your exercise."
  );
  assert.equal(
    formatReminderAnnouncement({ title: "Daily workout" }),
    "It's time for your exercise."
  );
  assert.equal(
    formatReminderAnnouncement({ title: "Yoga session" }),
    "It's time for your exercise."
  );
});

test("Reminder Scheduling - isReminderDue and getDueReminders", () => {
  const baseTime = 1750000000000;
  const announcedSet = new Set([99]);

  const futureReminder = {
    id: 1,
    title: "Dinner reminder",
    due_at: new Date(baseTime + 60000).toISOString(),
    completed: 0,
  };

  const dueReminder = {
    id: 2,
    title: "Medicine reminder",
    due_at: new Date(baseTime - 5000).toISOString(),
    completed: 0,
  };

  const completedReminder = {
    id: 3,
    title: "Breakfast reminder",
    due_at: new Date(baseTime - 10000).toISOString(),
    completed: 1,
  };

  const alreadyAnnouncedReminder = {
    id: 99,
    title: "Doctor appointment",
    due_at: new Date(baseTime - 20000).toISOString(),
    completed: 0,
  };

  const expiredOldReminder = {
    id: 5,
    title: "Exercise/walk reminder",
    due_at: new Date(baseTime - 3600000).toISOString(), // 1 hour ago
    completed: 0,
  };

  // 1. Future reminder is not due yet
  assert.equal(isReminderDue(futureReminder, baseTime, announcedSet), false);

  // 2. Due reminder (due 5 seconds ago, not completed, not announced) is due
  assert.equal(isReminderDue(dueReminder, baseTime, announcedSet), true);

  // 3. Completed reminder is not due
  assert.equal(isReminderDue(completedReminder, baseTime, announcedSet), false);

  // 4. Already announced reminder is not due again
  assert.equal(isReminderDue(alreadyAnnouncedReminder, baseTime, announcedSet), false);

  // 5. Old past reminder past grace window (2 minutes) is not due for live announcement
  assert.equal(isReminderDue(expiredOldReminder, baseTime, announcedSet), false);

  // 6. getDueReminders filters correctly
  const dueList = getDueReminders(
    [
      futureReminder,
      dueReminder,
      completedReminder,
      alreadyAnnouncedReminder,
      expiredOldReminder,
    ],
    baseTime,
    announcedSet
  );

  assert.equal(dueList.length, 1);
  assert.equal(dueList[0].id, 2);
  assert.equal(
    formatReminderAnnouncement(dueList[0]),
    "It's time to take your medicine."
  );
});
