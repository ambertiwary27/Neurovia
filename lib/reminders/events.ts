export const MISSED_REMINDER_DELAY_MINUTES = 30;
export const SNOOZE_MINUTES = 10;

// Quiet hours: no missed-reminder alerts between 22:00 and 06:00 local time unless important
export const QUIET_HOURS_START = 22;
export const QUIET_HOURS_END = 6;
export const DEFAULT_TIME_ZONE = "Asia/Kolkata";

export type ReminderStatus = "done" | "snoozed" | "missed";

export interface ReminderRow {
  id: number;
  title: string;
  due_at: string;
  completed: number;
  important?: number;
}

export interface ReminderEventRow {
  id?: number;
  reminder_id: number;
  due_at: string;
  status: ReminderStatus;
  acted_at?: string | null;
  alert_sent_at?: string | null;
  created_at?: string;
}

export function getLocalHour(date: Date, timeZone = DEFAULT_TIME_ZONE): number {
  try {
    const formatted = new Intl.DateTimeFormat("en-GB", {
      timeZone,
      hour: "2-digit",
      hour12: false,
    }).format(date);
    const hour = Number(formatted);
    return Number.isFinite(hour) ? hour % 24 : date.getHours();
  } catch {
    return date.getHours();
  }
}

export function getLocalDateKey(date: Date, timeZone = DEFAULT_TIME_ZONE): string {
  try {
    return new Intl.DateTimeFormat("en-CA", {
      timeZone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(date);
  } catch {
    return date.toISOString().slice(0, 10);
  }
}

export function isWithinQuietHours(date: Date, timeZone = DEFAULT_TIME_ZONE): boolean {
  const hour = getLocalHour(date, timeZone);
  return hour >= QUIET_HOURS_START || hour < QUIET_HOURS_END;
}

export function isReminderDue(reminder: ReminderRow, now = new Date()): boolean {
  if (Number(reminder.completed) === 1) return false;
  const dueMs = new Date(reminder.due_at).getTime();
  if (!Number.isFinite(dueMs)) return false;
  return now.getTime() >= dueMs;
}

export function shouldMarkReminderMissed(
  reminder: ReminderRow,
  existingEvent: ReminderEventRow | undefined,
  now = new Date()
): boolean {
  if (Number(reminder.completed) === 1) return false;
  if (existingEvent?.status === "done") return false;
  const dueMs = new Date(reminder.due_at).getTime();
  if (!Number.isFinite(dueMs)) return false;
  return now.getTime() - dueMs >= MISSED_REMINDER_DELAY_MINUTES * 60 * 1000;
}

export function shouldSendMissedAlert(params: {
  event: ReminderEventRow;
  reminderImportant?: boolean;
  now?: Date;
  timeZone?: string;
}): boolean {
  if (params.event.status !== "missed") return false;
  if (params.event.alert_sent_at) return false;
  const now = params.now ?? new Date();
  if (!params.reminderImportant && isWithinQuietHours(now, params.timeZone || DEFAULT_TIME_ZONE)) {
    return false;
  }
  return true;
}

export function summarizeReminderEvents(
  reminders: ReminderRow[],
  events: ReminderEventRow[],
  now = new Date(),
  timeZone = DEFAULT_TIME_ZONE
) {
  const todayKey = getLocalDateKey(now, timeZone);
  const sevenDaysAgoMs = now.getTime() - 7 * 24 * 60 * 60 * 1000;

  const latestByReminder = new Map<number, ReminderEventRow>();
  for (const ev of events) {
    const prev = latestByReminder.get(ev.reminder_id);
    if (!prev || String(ev.created_at || ev.due_at) > String(prev.created_at || prev.due_at)) {
      latestByReminder.set(ev.reminder_id, ev);
    }
  }

  const todayItems = reminders
    .filter((r) => {
      const d = new Date(r.due_at);
      return Number.isFinite(d.getTime()) && getLocalDateKey(d, timeZone) === todayKey;
    })
    .map((r) => {
      const ev = latestByReminder.get(r.id);
      const status: "done" | "snoozed" | "missed" | "pending" =
        Number(r.completed) === 1 || ev?.status === "done"
          ? "done"
          : ev?.status === "missed"
          ? "missed"
          : ev?.status === "snoozed"
          ? "snoozed"
          : "pending";
      return {
        id: r.id,
        title: r.title,
        due_at: r.due_at,
        status,
        acted_at: ev?.acted_at || null,
      };
    });

  let done7d = 0;
  let snoozed7d = 0;
  let missed7d = 0;
  for (const ev of events) {
    const ts = new Date(ev.acted_at || ev.created_at || ev.due_at).getTime();
    if (!Number.isFinite(ts) || ts < sevenDaysAgoMs) continue;
    if (ev.status === "done") done7d++;
    else if (ev.status === "snoozed") snoozed7d++;
    else if (ev.status === "missed") missed7d++;
  }

  return {
    todayItems,
    sevenDayCounts: {
      done: done7d,
      snoozed: snoozed7d,
      missed: missed7d,
    },
  };
}
