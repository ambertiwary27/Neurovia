import { env } from "@/lib/server/runtime";
import {
  DEFAULT_TIME_ZONE,
  shouldMarkReminderMissed,
  shouldSendMissedAlert,
  type ReminderEventRow,
  type ReminderRow,
} from "@/lib/reminders/events";
import {
  sendTelegramNotification,
  sendWhatsAppNotification,
  type NotificationPreferences,
} from "@/lib/services/notificationService";

/**
 * Idempotently evaluates due reminders for a patient, records `missed` events
 * after MISSED_REMINDER_DELAY_MINUTES, and dispatches at most one alert per
 * missed event to active linked caregivers respecting quiet hours.
 */
export async function evaluateMissedRemindersForPatient(
  patientId: string,
  now = new Date()
) {
  const remindersRes = await env.DB.prepare(
    "SELECT id, title, due_at, completed, COALESCE(important, 0) AS important FROM reminders WHERE patient_email = ?1 AND completed = 0"
  )
    .bind(patientId)
    .all<ReminderRow>()
    .catch(() => ({ results: [] as ReminderRow[] }));

  const reminders = remindersRes.results ?? [];
  if (!reminders.length) return { markedMissed: 0, alertsSent: 0 };

  const eventsRes = await env.DB.prepare(
    "SELECT id, reminder_id, due_at, status, acted_at, alert_sent_at, created_at FROM reminder_events WHERE patient_email = ?1"
  )
    .bind(patientId)
    .all<ReminderEventRow>()
    .catch(() => ({ results: [] as ReminderEventRow[] }));

  const eventByKey = new Map<string, ReminderEventRow>();
  for (const ev of eventsRes.results ?? []) {
    eventByKey.set(`${ev.reminder_id}:${ev.due_at}`, ev);
  }

  let markedMissed = 0;
  for (const reminder of reminders) {
    const key = `${reminder.id}:${reminder.due_at}`;
    const existing = eventByKey.get(key);
    if (shouldMarkReminderMissed(reminder, existing, now)) {
      await env.DB.prepare(
        "INSERT INTO reminder_events (reminder_id, patient_email, due_at, status) VALUES (?1, ?2, ?3, 'missed') ON CONFLICT (reminder_id, due_at) DO NOTHING"
      )
        .bind(reminder.id, patientId, reminder.due_at)
        .run()
        .catch(() => {});
      markedMissed++;
    }
  }

  const pendingAlertsRes = await env.DB.prepare(
    "SELECT id, reminder_id, due_at, status, alert_sent_at FROM reminder_events WHERE patient_email = ?1 AND status = 'missed' AND alert_sent_at IS NULL"
  )
    .bind(patientId)
    .all<ReminderEventRow>()
    .catch(() => ({ results: [] as ReminderEventRow[] }));

  const pendingAlerts = pendingAlertsRes.results ?? [];
  if (!pendingAlerts.length) return { markedMissed, alertsSent: 0 };

  const caregiversRes = await env.DB.prepare(
    "SELECT l.caregiver_id, p.notification_preferences FROM caregiver_patient_links l JOIN profiles p ON p.email = l.caregiver_id WHERE l.patient_id = ?1 AND l.status = 'active'"
  )
    .bind(patientId)
    .all<{ caregiver_id: string; notification_preferences?: NotificationPreferences & { timezone?: string } }>()
    .catch(() => ({ results: [] }));

  const caregivers = caregiversRes.results ?? [];
  if (!caregivers.length) return { markedMissed, alertsSent: 0 };

  const reminderMap = new Map(reminders.map((r) => [r.id, r]));
  let alertsSent = 0;

  for (const ev of pendingAlerts) {
    const reminder = reminderMap.get(ev.reminder_id);
    if (!reminder) continue;

    // Claim the alert slot atomically so concurrent requests never double-send
    const claimed = await env.DB.prepare(
      "UPDATE reminder_events SET alert_sent_at = ?1 WHERE id = ?2 AND alert_sent_at IS NULL RETURNING id"
    )
      .bind(now.toISOString(), ev.id)
      .first<{ id: number }>()
      .catch(() => null);

    if (!claimed) continue;

    let deliveredAny = false;
    for (const cg of caregivers) {
      const prefs = cg.notification_preferences || {};
      const tz = typeof prefs.timezone === "string" && prefs.timezone ? prefs.timezone : DEFAULT_TIME_ZONE;
      if (!shouldSendMissedAlert({ event: ev, reminderImportant: Boolean(reminder.important), now, timeZone: tz })) {
        continue;
      }

      const msg = `Missed reminder: ${reminder.title}`;
      await env.DB.prepare(
        "INSERT INTO care_notifications (caregiver_email, patient_email, kind, message, created_at) VALUES (?1, ?2, 'missed_reminder', ?3, ?4)"
      )
        .bind(cg.caregiver_id, patientId, msg, now.toISOString())
        .run()
        .catch(() => {});

      if (prefs.whatsappEnabled && prefs.whatsappPhone && prefs.whatsappApiKey) {
        await sendWhatsAppNotification(prefs.whatsappPhone, prefs.whatsappApiKey, msg).catch(() => {});
      }
      if (prefs.telegramEnabled && prefs.telegramBotToken && prefs.telegramChatId) {
        await sendTelegramNotification(prefs.telegramBotToken, prefs.telegramChatId, msg).catch(() => {});
      }
      deliveredAny = true;
    }

    if (!deliveredAny) {
      // Quiet hours: release lock so it can send after quiet hours end
      await env.DB.prepare("UPDATE reminder_events SET alert_sent_at = NULL WHERE id = ?1")
        .bind(ev.id)
        .run()
        .catch(() => {});
    } else {
      alertsSent++;
    }
  }

  return { markedMissed, alertsSent };
}
