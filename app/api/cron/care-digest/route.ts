import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { systemTransaction } from "@/lib/server/runtime";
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

export const dynamic = "force-dynamic";

function verifyCronSecret(request: Request): boolean {
  const expected = process.env.CRON_SECRET;
  if (!expected) return false;
  const authHeader = request.headers.get("authorization") || "";
  const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7).trim() : "";
  if (!token) return false;
  const expectedBuf = Buffer.from(expected, "utf8");
  const actualBuf = Buffer.from(token, "utf8");
  return expectedBuf.length === actualBuf.length && crypto.timingSafeEqual(expectedBuf, actualBuf);
}

/**
 * GET /api/cron/care-digest
 * Daily Vercel Cron safety net for missed-reminder evaluation.
 * Protected by CRON_SECRET bearer header.
 */
export async function GET(request: Request) {
  if (!process.env.CRON_SECRET) {
    return NextResponse.json({ error: "CRON_SECRET is not configured" }, { status: 503 });
  }
  if (!verifyCronSecret(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const now = new Date();
  let evaluatedPatients = 0;
  let alertsSent = 0;

  await systemTransaction(async (sql) => {
    const patients = (await sql`
      SELECT DISTINCT patient_email FROM reminders WHERE completed = 0
    `) as Array<{ patient_email: string }>;

    for (const p of patients) {
      evaluatedPatients++;
      const reminders = (await sql`
        SELECT id, title, due_at, completed, COALESCE(important, 0) AS important
        FROM reminders WHERE patient_email = ${p.patient_email} AND completed = 0
      `) as unknown as ReminderRow[];

      const events = (await sql`
        SELECT id, reminder_id, due_at, status, acted_at, alert_sent_at, created_at
        FROM reminder_events WHERE patient_email = ${p.patient_email}
      `) as unknown as ReminderEventRow[];

      const byKey = new Map(events.map((e) => [`${e.reminder_id}:${e.due_at}`, e]));
      for (const r of reminders) {
        if (shouldMarkReminderMissed(r, byKey.get(`${r.id}:${r.due_at}`), now)) {
          await sql`
            INSERT INTO reminder_events (reminder_id, patient_email, due_at, status)
            VALUES (${r.id}, ${p.patient_email}, ${r.due_at}, 'missed')
            ON CONFLICT (reminder_id, due_at) DO NOTHING
          `;
        }
      }

      const pending = (await sql`
        SELECT id, reminder_id, due_at, status, alert_sent_at
        FROM reminder_events
        WHERE patient_email = ${p.patient_email} AND status = 'missed' AND alert_sent_at IS NULL
      `) as unknown as ReminderEventRow[];

      if (!pending.length) continue;

      const caregivers = (await sql`
        SELECT l.caregiver_id, p.notification_preferences
        FROM caregiver_patient_links l
        JOIN profiles p ON p.email = l.caregiver_id
        WHERE l.patient_id = ${p.patient_email} AND l.status = 'active'
      `) as Array<{ caregiver_id: string; notification_preferences?: NotificationPreferences & { timezone?: string } }>;

      const reminderMap = new Map(reminders.map((r) => [r.id, r]));
      for (const ev of pending) {
        const rem = reminderMap.get(ev.reminder_id);
        if (!rem) continue;
        const [claimed] = (await sql`
          UPDATE reminder_events SET alert_sent_at = ${now.toISOString()}
          WHERE id = ${ev.id!} AND alert_sent_at IS NULL
          RETURNING id
        `) as Array<{ id: number }>;
        if (!claimed) continue;

        let sent = false;
        for (const cg of caregivers) {
          const prefs = cg.notification_preferences || {};
          const tz = typeof prefs.timezone === "string" && prefs.timezone ? prefs.timezone : DEFAULT_TIME_ZONE;
          if (!shouldSendMissedAlert({ event: ev, reminderImportant: Boolean(rem.important), now, timeZone: tz })) {
            continue;
          }
          const msg = `Missed reminder: ${rem.title}`;
          await sql`
            INSERT INTO care_notifications (caregiver_email, patient_email, kind, message, created_at)
            VALUES (${cg.caregiver_id}, ${p.patient_email}, 'missed_reminder', ${msg}, ${now.toISOString()})
          `;
          if (prefs.whatsappEnabled && prefs.whatsappPhone && prefs.whatsappApiKey) {
            await sendWhatsAppNotification(prefs.whatsappPhone, prefs.whatsappApiKey, msg).catch(() => {});
          }
          if (prefs.telegramEnabled && prefs.telegramBotToken && prefs.telegramChatId) {
            await sendTelegramNotification(prefs.telegramBotToken, prefs.telegramChatId, msg).catch(() => {});
          }
          sent = true;
        }
        if (sent) alertsSent++;
        else await sql`UPDATE reminder_events SET alert_sent_at = NULL WHERE id = ${ev.id!}`;
      }
    }
  });

  return NextResponse.json({ ok: true, evaluatedPatients, alertsSent });
}
