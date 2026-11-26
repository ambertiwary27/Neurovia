import { z } from "zod";
import { env, context, withRuntime } from "@/lib/server/runtime";
import { getClientIp } from "@/lib/rate-limit";
import { limitAction } from "@/lib/server/rate-limit";
import {
  dispatchCaregiverNotification,
  type NotificationPreferences,
} from "@/lib/services/notificationService";

export const dynamic = "force-dynamic";

const notifySchema = z
  .object({
    whatsappEnabled: z.boolean().optional().default(false),
    whatsappPhone: z.string().trim().max(32).optional().default(""),
    whatsappApiKey: z.string().trim().max(128).optional().default(""),
    telegramEnabled: z.boolean().optional().default(false),
    telegramBotToken: z.string().trim().max(256).optional().default(""),
    telegramChatId: z.string().trim().max(64).optional().default(""),
    patientName: z.string().trim().max(120).optional().default("Patient"),
    test: z.boolean().optional().default(true),
    message: z.string().trim().max(1000).optional(),
  })
  .strict();

function parseStoredPrefs(raw: unknown): NotificationPreferences {
  if (!raw) return {};
  if (typeof raw === "string") {
    try {
      return JSON.parse(raw) as NotificationPreferences;
    } catch {
      return {};
    }
  }
  if (typeof raw === "object") {
    return raw as NotificationPreferences;
  }
  return {};
}

async function handlePOST(request: Request) {
  const user = context().user;
  if (!user.email) {
    return Response.json({ error: "Sign in required" }, { status: 401 });
  }

  const ip = getClientIp(request);
  const [ipLimit, userLimit] = await Promise.all([
    limitAction("notify", `ip:${ip}`),
    limitAction("notify", `user:${user.id}`),
  ]);
  const blocked = !ipLimit.success ? ipLimit : !userLimit.success ? userLimit : null;
  if (blocked) {
    return Response.json(
      { error: "Too many notification test requests. Please wait a minute." },
      {
        status: 429,
        headers: { "Retry-After": String(blocked.retryAfterSeconds || 60) },
      }
    );
  }

  const rawBody = await request.json().catch(() => null);
  const parsed = notifySchema.safeParse(rawBody);
  if (!parsed.success) {
    return Response.json({ error: "Invalid notification request payload." }, { status: 400 });
  }

  const profile = await env.DB.prepare(
    "SELECT notification_preferences FROM profiles WHERE email=?"
  )
    .bind(user.email)
    .first<{ notification_preferences?: unknown }>();
  const stored = parseStoredPrefs(profile?.notification_preferences);

  const mergedPrefs: NotificationPreferences = {
    whatsappEnabled: parsed.data.whatsappEnabled,
    whatsappPhone: parsed.data.whatsappPhone || stored.whatsappPhone || "",
    whatsappApiKey: parsed.data.whatsappApiKey || stored.whatsappApiKey || "",
    telegramEnabled: parsed.data.telegramEnabled,
    telegramBotToken: parsed.data.telegramBotToken || stored.telegramBotToken || "",
    telegramChatId: parsed.data.telegramChatId || stored.telegramChatId || "",
  };

  if (!mergedPrefs.whatsappEnabled && !mergedPrefs.telegramEnabled) {
    return Response.json(
      { error: "Enable at least one notification channel first." },
      { status: 400 }
    );
  }

  const safePatientName = parsed.data.patientName.replace(/[<>&]/g, "");
  const message =
    parsed.data.message ||
    `🧪 <b>Neurovia Test Alert</b>\n\nYour notification channel for ${safePatientName}'s cognitive care is working perfectly!`;

  const results = await dispatchCaregiverNotification(mergedPrefs, message);
  if (results.length === 0) {
    return Response.json(
      {
        ok: false,
        error: "Missing credentials or destination details for the enabled channel.",
      },
      { status: 400 }
    );
  }

  const failed = results.filter((r) => !r.success);
  if (failed.length > 0) {
    return Response.json(
      {
        ok: false,
        error: failed.map((f) => f.error || `${f.channel} dispatch failed`).join("; "),
      },
      { status: 502 }
    );
  }

  return Response.json(
    { ok: true, deliveredChannels: results.map((r) => r.channel) },
    { headers: { "Cache-Control": "private, no-store" } }
  );
}

export const POST = withRuntime(handlePOST);
