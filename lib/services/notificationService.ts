/**
 * Neurovia Multi-Channel Caregiver Notification Service
 *
 * Dispatches automated alerts and clinical summaries via WhatsApp (CallMeBot)
 * and Telegram Bot API.
 */

import { normalizePhone } from "@/lib/safety/sos";

export type NotificationPreferences = {
  whatsappEnabled?: boolean;
  whatsappPhone?: string;
  whatsappApiKey?: string;
  whatsappKeySet?: boolean;
  telegramEnabled?: boolean;
  telegramBotToken?: string;
  telegramTokenSet?: boolean;
  telegramChatId?: string;
  frequency?: "all_sessions" | "daily_summary" | "risk_changes_only";
  eveningSummaryEnabled?: boolean;
  eveningSummaryTime?: string;
  timezone?: string;
};

export type NotificationResult = {
  channel: "whatsapp" | "telegram";
  success: boolean;
  error?: string;
};

/**
 * Sends a message via CallMeBot WhatsApp API
 */
export async function sendWhatsAppNotification(
  phone: string,
  apiKey: string,
  message: string,
): Promise<NotificationResult> {
  const normalized = normalizePhone(phone);
  if (!normalized || !apiKey) {
    return { channel: "whatsapp", success: false, error: "Missing phone or CallMeBot API key" };
  }

  try {
    const url = `https://api.callmebot.com/whatsapp.php?phone=${encodeURIComponent(
      normalized,
    )}&text=${encodeURIComponent(message)}&apikey=${encodeURIComponent(apiKey)}`;

    const res = await fetch(url, { method: "GET" });
    if (!res.ok) {
      return { channel: "whatsapp", success: false, error: `CallMeBot returned status ${res.status}` };
    }
    return { channel: "whatsapp", success: true };
  } catch (err: any) {
    return { channel: "whatsapp", success: false, error: err?.message || "WhatsApp dispatch failed" };
  }
}

/**
 * Sends a message via Telegram Bot API
 */
export async function sendTelegramNotification(
  botToken: string,
  chatId: string,
  message: string,
): Promise<NotificationResult> {
  if (!botToken || !chatId) {
    return { channel: "telegram", success: false, error: "Missing Telegram bot token or chat ID" };
  }

  try {
    const url = `https://api.telegram.org/bot${encodeURIComponent(botToken)}/sendMessage`;
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        chat_id: chatId,
        text: message,
        parse_mode: "HTML",
      }),
    });

    const data = (await res.json()) as { ok?: boolean; description?: string };
    if (!data.ok) {
      return { channel: "telegram", success: false, error: data.description || "Telegram API returned failure" };
    }
    return { channel: "telegram", success: true };
  } catch (err: any) {
    return { channel: "telegram", success: false, error: err?.message || "Telegram dispatch failed" };
  }
}

/**
 * Pre-formatted message builders
 */
export function buildDailySummaryMessage(
  patientName: string,
  sessionsCount: number,
  avgScore: number,
  mood: string = "calm",
  riskLevel: string = "LOW",
): string {
  return `🧠 <b>Neurovia Daily Summary for ${patientName}</b>\n\n` +
    `• <b>Exercises Completed:</b> ${sessionsCount} sessions\n` +
    `• <b>Average Score:</b> ${avgScore}/100\n` +
    `• <b>Daily Mood:</b> ${mood}\n` +
    `• <b>Current Progression Risk:</b> ${riskLevel.toUpperCase()}\n\n` +
    `<i>Access detailed cognitive charts in your Neurovia Caregiver Portal.</i>`;
}

export function buildRiskAlertMessage(
  patientName: string,
  oldLevel: string,
  newLevel: string,
  riskScore: number,
  primaryFactor?: string,
): string {
  return `⚠️ <b>Neurovia Clinical Trajectory Alert</b>\n\n` +
    `<b>${patientName}</b>'s cognitive risk has changed from <b>${oldLevel}</b> to <b>${newLevel}</b> (Score: ${riskScore}/100).\n\n` +
    (primaryFactor ? `• <b>Key Contributor:</b> ${primaryFactor}\n\n` : "") +
    `We recommend reviewing the patient's recent game accuracy and scheduling a consult with your attending doctor.`;
}

export function buildBurnoutCheckinMessage(caregiverName: string, daysSince: number): string {
  return `💛 <b>Neurovia Caregiver Care Check-in</b>\n\n` +
    `Hi ${caregiverName}, it has been ${daysSince} days since your last wellbeing check-in.\n` +
    `Caring for your loved one begins with caring for yourself. Take 2 minutes in your Neurovia portal to complete your ZBI-12 assessment.`;
}

/**
 * Dispatches a message to all enabled channels based on user preferences
 */
export async function dispatchCaregiverNotification(
  prefs: NotificationPreferences,
  message: string,
): Promise<NotificationResult[]> {
  const results: NotificationResult[] = [];

  if (prefs.whatsappEnabled && prefs.whatsappPhone && prefs.whatsappApiKey) {
    // Strip HTML tags for WhatsApp plain-text
    const plainText = message.replace(/<[^>]*>?/gm, "");
    const waResult = await sendWhatsAppNotification(prefs.whatsappPhone, prefs.whatsappApiKey, plainText);
    results.push(waResult);
  }

  if (prefs.telegramEnabled && prefs.telegramBotToken && prefs.telegramChatId) {
    const tgResult = await sendTelegramNotification(prefs.telegramBotToken, prefs.telegramChatId, message);
    results.push(tgResult);
  }

  return results;
}
