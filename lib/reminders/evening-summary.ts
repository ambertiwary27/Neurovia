import {
  DEFAULT_TIME_ZONE,
  getLocalDateKey,
  getLocalHour,
  summarizeReminderEvents,
  type ReminderEventRow,
  type ReminderRow,
} from "./events.ts";

export const DEFAULT_EVENING_SUMMARY_TIME = "20:00";

export interface EveningSummaryInput {
  reminders: ReminderRow[];
  reminderEvents: ReminderEventRow[];
  sessions: Array<{ completed_at?: string }>;
  safetyAlerts: Array<{ created_at?: string; kind?: string }>;
  caregiverCheckinMood?: number | null;
  now?: Date;
  timeZone?: string;
}

export interface EveningSummaryStats {
  dateKey: string;
  remindersDone: number;
  remindersMissed: number;
  remindersTotal: number;
  gamesPlayed: number;
  safetyEventsCount: number;
  caregiverMood: number | null;
  hasAnyData: boolean;
}

export function buildEveningSummary(input: EveningSummaryInput): EveningSummaryStats {
  const now = input.now ?? new Date();
  const tz = input.timeZone || DEFAULT_TIME_ZONE;
  const dateKey = getLocalDateKey(now, tz);

  const { todayItems } = summarizeReminderEvents(
    input.reminders,
    input.reminderEvents,
    now,
    tz
  );

  const remindersTotal = todayItems.length;
  const remindersDone = todayItems.filter((i) => i.status === "done").length;
  const remindersMissed = todayItems.filter((i) => i.status === "missed").length;

  const gamesPlayed = (input.sessions || []).filter((s) => {
    const d = s.completed_at ? new Date(s.completed_at) : null;
    return d && Number.isFinite(d.getTime()) && getLocalDateKey(d, tz) === dateKey;
  }).length;

  const safetyEventsCount = (input.safetyAlerts || []).filter((a) => {
    const d = a.created_at ? new Date(a.created_at) : null;
    return d && Number.isFinite(d.getTime()) && getLocalDateKey(d, tz) === dateKey;
  }).length;

  const caregiverMood =
    typeof input.caregiverCheckinMood === "number" &&
    input.caregiverCheckinMood >= 1 &&
    input.caregiverCheckinMood <= 5
      ? input.caregiverCheckinMood
      : null;

  const hasAnyData =
    remindersTotal > 0 ||
    gamesPlayed > 0 ||
    safetyEventsCount > 0 ||
    caregiverMood !== null;

  return {
    dateKey,
    remindersDone,
    remindersMissed,
    remindersTotal,
    gamesPlayed,
    safetyEventsCount,
    caregiverMood,
    hasAnyData,
  };
}

export function formatEveningSummaryText(stats: EveningSummaryStats): string {
  if (!stats.hasAnyData) {
    return "No reminders, games, or safety alerts recorded today.";
  }
  const remPart =
    stats.remindersTotal > 0
      ? `${stats.remindersDone} of ${stats.remindersTotal} reminders done${
          stats.remindersMissed > 0 ? ` (${stats.remindersMissed} missed)` : ""
        }.`
      : "No reminders scheduled today.";
  const gamePart =
    stats.gamesPlayed === 1
      ? "1 game played."
      : `${stats.gamesPlayed} games played.`;
  const safetyPart =
    stats.safetyEventsCount === 0
      ? "No safety alerts."
      : stats.safetyEventsCount === 1
      ? "1 safety alert."
      : `${stats.safetyEventsCount} safety alerts.`;
  return `${remPart} ${gamePart} ${safetyPart}`;
}

export function isEveningSummaryDue(
  now: Date,
  options: { enabled?: boolean; time?: string; timeZone?: string }
): boolean {
  if (options.enabled === false) return false;
  const tz = options.timeZone || DEFAULT_TIME_ZONE;
  const timeStr = options.time || DEFAULT_EVENING_SUMMARY_TIME;
  const [targetHourStr, targetMinStr] = timeStr.split(":");
  const targetHour = Number(targetHourStr);
  const targetMin = Number(targetMinStr || 0);
  if (!Number.isFinite(targetHour) || !Number.isFinite(targetMin)) return false;

  const currentHour = getLocalHour(now, tz);
  let currentMin = 0;
  try {
    const parts = new Intl.DateTimeFormat("en-GB", {
      timeZone: tz,
      minute: "2-digit",
    }).format(now);
    currentMin = Number(parts) || 0;
  } catch {
    currentMin = now.getMinutes();
  }

  return currentHour > targetHour || (currentHour === targetHour && currentMin >= targetMin);
}
