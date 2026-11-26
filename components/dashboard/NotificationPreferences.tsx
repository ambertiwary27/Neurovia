"use client";

import React, { useState } from "react";
import { Bell, Send, CheckCircle2, AlertCircle, MessageSquare, Smartphone, ShieldCheck, Loader2 } from "lucide-react";
import type { NotificationPreferences as PrefsType } from "@/lib/services/notificationService";

type Props = {
  preferences?: PrefsType;
  onSave?: (prefs: PrefsType) => Promise<void>;
  onSendTest?: (prefs: PrefsType) => Promise<{ ok: boolean; error?: string }>;
  patientName?: string;
  language?: string;
  t?: Record<string, string>;
};

export function NotificationPreferences({
  preferences = {},
  onSave,
  onSendTest,
  patientName = "Patient",
  language = "en",
  t = {},
}: Props) {
  const [prefs, setPrefs] = useState<PrefsType>({
    whatsappEnabled: preferences.whatsappEnabled ?? false,
    whatsappPhone: preferences.whatsappPhone ?? "",
    whatsappApiKey: "",
    whatsappKeySet: Boolean(preferences.whatsappKeySet || preferences.whatsappApiKey),
    telegramEnabled: preferences.telegramEnabled ?? false,
    telegramBotToken: "",
    telegramTokenSet: Boolean(preferences.telegramTokenSet || preferences.telegramBotToken),
    telegramChatId: preferences.telegramChatId ?? "",
    frequency: preferences.frequency ?? "daily_summary",
  });

  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);
  const [notice, setNotice] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const handleSave = async () => {
    setSaving(true);
    setNotice(null);
    try {
      if (onSave) {
        await onSave(prefs);
      }
      setNotice({ type: "success", text: "Notification settings saved successfully!" });
      setTimeout(() => setNotice(null), 3500);
    } catch (err: any) {
      setNotice({ type: "error", text: err?.message || "Failed to save preferences." });
    } finally {
      setSaving(false);
    }
  };

  const handleSendTest = async () => {
    setTesting(true);
    setNotice(null);
    try {
      if (!prefs.whatsappEnabled && !prefs.telegramEnabled) {
        setNotice({ type: "error", text: "Enable at least one notification channel (WhatsApp or Telegram) with required credentials first." });
        return;
      }
      if (!onSendTest) {
        setNotice({ type: "error", text: "Sign in to test server-side notification delivery." });
        return;
      }
      const res = await onSendTest(prefs);
      if (!res.ok) {
        setNotice({ type: "error", text: `Dispatch error: ${res.error || "Test delivery failed."}` });
      } else {
        setNotice({ type: "success", text: "Test message delivered to all enabled channels!" });
      }
    } catch (err: any) {
      setNotice({ type: "error", text: err?.message || "Test dispatch failed." });
    } finally {
      setTesting(false);
    }
  };

  return (
    <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-sm space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-teal-700 dark:text-teal-400 text-xs font-bold tracking-wider uppercase">
            <Bell className="w-4 h-4" />
            <span>Caregiver Notification Channels</span>
          </div>
          <h3 className="text-xl font-bold text-slate-900 dark:text-white mt-1">
            WhatsApp & Telegram Care Alerts
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Receive automated daily summaries, cognitive trajectory alerts, and wellbeing reminders directly on your phone.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={testing}
            onClick={handleSendTest}
            className="px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-bold hover:bg-slate-50 dark:hover:bg-slate-800 transition flex items-center gap-1.5"
          >
            {testing ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
            <span>Test Alert</span>
          </button>
        </div>
      </div>

      {notice && (
        <div
          className={`p-3.5 rounded-2xl text-xs font-semibold flex items-center gap-2 ${
            notice.type === "success"
              ? "bg-emerald-50 text-emerald-800 border border-emerald-200 dark:bg-emerald-950 dark:text-emerald-300"
              : "bg-rose-50 text-rose-800 border border-rose-200 dark:bg-rose-950 dark:text-rose-300"
          }`}
        >
          {notice.type === "success" ? <CheckCircle2 className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />}
          <span>{notice.text}</span>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
        {/* Channel 1: WhatsApp */}
        <div className="p-5 rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-xl bg-emerald-100 dark:bg-emerald-900 text-emerald-700 dark:text-emerald-300 flex items-center justify-center">
                <MessageSquare className="w-4 h-4" />
              </div>
              <span className="font-bold text-sm text-slate-900 dark:text-white">WhatsApp (CallMeBot)</span>
            </div>
            <label className="relative inline-flex items-center cursor-pointer">
              <input
                type="checkbox"
                checked={prefs.whatsappEnabled}
                onChange={(e) => setPrefs({ ...prefs, whatsappEnabled: e.target.checked })}
                className="sr-only peer"
              />
              <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-emerald-600"></div>
            </label>
          </div>

          <div className="space-y-3">
            <div>
              <label className="text-[11px] font-bold text-slate-500 uppercase">WhatsApp Phone Number</label>
              <input
                type="tel"
                placeholder="+91 9876543210"
                value={prefs.whatsappPhone}
                onChange={(e) => setPrefs({ ...prefs, whatsappPhone: e.target.value })}
                className="w-full mt-1 p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs"
              />
            </div>

            <div>
              <label className="text-[11px] font-bold text-slate-500 uppercase">CallMeBot API Key</label>
              <input
                type="password"
                placeholder={prefs.whatsappKeySet ? "Saved on server (leave blank to keep)" : "Enter CallMeBot API key"}
                value={prefs.whatsappApiKey}
                onChange={(e) => setPrefs({ ...prefs, whatsappApiKey: e.target.value })}
                className="w-full mt-1 p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs"
              />
              <p className="text-[10px] text-slate-400 mt-1">
                To obtain a free key, send <code>I allow callmebot to send me messages</code> to <b>+34 644 44 49 64</b> on WhatsApp.
              </p>
            </div>
          </div>
        </div>

        {/* Channel 2: Telegram */}
        <div className="p-5 rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-xl bg-blue-100 dark:bg-blue-900 text-blue-700 dark:text-blue-300 flex items-center justify-center">
                <Send className="w-4 h-4" />
              </div>
              <span className="font-bold text-sm text-slate-900 dark:text-white">Telegram Bot</span>
            </div>
            <label className="relative inline-flex items-center cursor-pointer">
              <input
                type="checkbox"
                checked={prefs.telegramEnabled}
                onChange={(e) => setPrefs({ ...prefs, telegramEnabled: e.target.checked })}
                className="sr-only peer"
              />
              <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
            </label>
          </div>

          <div className="space-y-3">
            <div>
              <label className="text-[11px] font-bold text-slate-500 uppercase">Telegram Bot Token</label>
              <input
                type="password"
                placeholder={prefs.telegramTokenSet ? "Saved on server (leave blank to keep)" : "123456789:ABCdefGHI..."}
                value={prefs.telegramBotToken}
                onChange={(e) => setPrefs({ ...prefs, telegramBotToken: e.target.value })}
                className="w-full mt-1 p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs"
              />
              <p className="text-[10px] text-slate-400 mt-1">Create a free bot via @BotFather in Telegram.</p>
            </div>

            <div>
              <label className="text-[11px] font-bold text-slate-500 uppercase">Your Chat ID</label>
              <input
                type="text"
                placeholder="e.g. 987654321"
                value={prefs.telegramChatId}
                onChange={(e) => setPrefs({ ...prefs, telegramChatId: e.target.value })}
                className="w-full mt-1 p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs"
              />
              <p className="text-[10px] text-slate-400 mt-1">Obtain your Chat ID by messaging @userinfobot.</p>
            </div>
          </div>
        </div>
      </div>

      {/* Frequency & Save */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-4 border-t border-slate-100 dark:border-slate-800">
        <div className="flex items-center gap-3">
          <label className="text-xs font-bold text-slate-700 dark:text-slate-300">Notification Frequency:</label>
          <select
            value={prefs.frequency}
            onChange={(e) => setPrefs({ ...prefs, frequency: e.target.value as any })}
            className="p-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-semibold"
          >
            <option value="daily_summary">Daily Evening Summary (Recommended)</option>
            <option value="risk_changes_only">Trajectory Risk Changes Only</option>
            <option value="all_sessions">Every Completed Game Session</option>
          </select>
        </div>

        <button
          type="button"
          disabled={saving}
          onClick={handleSave}
          className="px-6 py-2.5 rounded-2xl bg-teal-700 hover:bg-teal-800 text-white font-bold text-xs shadow-md transition self-end sm:self-auto"
        >
          {saving ? "Saving..." : "Save Preferences"}
        </button>
      </div>
    </section>
  );
}
