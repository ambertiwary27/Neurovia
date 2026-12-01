import { env } from "@/lib/server/runtime";
import {
  DEFAULT_EVENING_SUMMARY_TIME,
  buildEveningSummary,
  formatEveningSummaryText,
  isEveningSummaryDue,
} from "@/lib/reminders/evening-summary";
import {
  DEFAULT_TIME_ZONE,
  type ReminderEventRow,
  type ReminderRow,
} from "@/lib/reminders/events";
import {
  sendTelegramNotification,
  sendWhatsAppNotification,
  type NotificationPreferences,
} from "@/lib/services/notificationService";

/**
 * Evaluates and sends at most one evening summary per patient per day
 * to a caregiver when their local evening summary time has arrived.
 */
export async function maybeSendEveningSummaryForCaregiver(
  caregiverId: string,
  patientId: string,
  now = new Date()
) {
  const cgProfile = await env.DB.prepare(
    "SELECT notification_preferences FROM profiles WHERE email = ?1"
  )
    .bind(caregiverId)
    .first<{ notification_preferences?: NotificationPreferences & { eveningSummaryEnabled?: boolean; eveningSummaryTime?: string; timezone?: string } }>()
    .catch(() => null);

  const prefs = cgProfile?.notification_preferences || {};
  const tz = typeof prefs.timezone === "string" && prefs.timezone ? prefs.timezone : DEFAULT_TIME_ZONE;

  if (
    !isEveningSummaryDue(now, {
      enabled: prefs.eveningSummaryEnabled !== false,
      time: prefs.eveningSummaryTime || DEFAULT_EVENING_SUMMARY_TIME,
      timeZone: tz,
    })
  ) {
    return { sent: false };
  }

  const [remindersRes, eventsRes, sessionsRes, alertsRes] = await Promise.all([
    env.DB.prepare("SELECT id, title, due_at, completed FROM reminders WHERE patient_email = ?1")
      .bind(patientId)
      .all<ReminderRow>()
      .catch(() => ({ results: [] as ReminderRow[] })),
    env.DB.prepare("SELECT reminder_id, due_at, status, acted_at, created_at FROM reminder_events WHERE patient_email = ?1")
      .bind(patientId)
      .all<ReminderEventRow>()
      .catch(() => ({ results: [] as ReminderEventRow[] })),
    env.DB.prepare("SELECT completed_at FROM activity_sessions WHERE patient_email = ?1 ORDER BY completed_at DESC LIMIT 50")
      .bind(patientId)
      .all<{ completed_at?: string }>()
      .catch(() => ({ results: [] })),
    env.DB.prepare("SELECT created_at, kind FROM safety_alerts WHERE patient_email = ?1 ORDER BY created_at DESC LIMIT 30")
      .bind(patientId)
      .all<{ created_at?: string; kind?: string }>()
      .catch(() => ({ results: [] })),
  ]);

  const stats = buildEveningSummary({
    reminders: remindersRes.results ?? [],
    reminderEvents: eventsRes.results ?? [],
    sessions: sessionsRes.results ?? [],
    safetyAlerts: alertsRes.results ?? [],
    now,
    timeZone: tz,
  });

  const existing = await env.DB.prepare(
    "SELECT id FROM care_notifications WHERE caregiver_email = ?1 AND patient_email = ?2 AND kind = 'evening_summary' AND created_at LIKE ?3 LIMIT 1"
  )
    .bind(caregiverId, patientId, `${stats.dateKey}%`)
    .first<{ id: number }>()
    .catch(() => null);

  if (existing) return { sent: false };

  const text = formatEveningSummaryText(stats);
  await env.DB.prepare(
    "INSERT INTO care_notifications (caregiver_email, patient_email, kind, message, created_at) VALUES (?1, ?2, 'evening_summary', ?3, ?4)"
  )
    .bind(caregiverId, patientId, text, `${stats.dateKey}T20:00:00.000Z`)
    .run()
    .catch(() => {});

  if (prefs.whatsappEnabled && prefs.whatsappPhone && prefs.whatsappApiKey) {
    await sendWhatsAppNotification(prefs.whatsappPhone, prefs.whatsappApiKey, text).catch(() => {});
  }
  if (prefs.telegramEnabled && prefs.telegramBotToken && prefs.telegramChatId) {
    await sendTelegramNotification(prefs.telegramBotToken, prefs.telegramChatId, text).catch(() => {});
  }

  return { sent: true, text };
}
