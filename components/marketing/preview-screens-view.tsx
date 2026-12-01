"use client";

import React from "react";
import { useTranslation } from "@/lib/i18n";

export function PreviewScreensView() {
  const { dict } = useTranslation();
  const p = dict.marketing.previewScreens;

  return (
    <div className="bg-surface p-4 sm:p-8 space-y-16 max-w-6xl mx-auto font-sans text-ink overflow-x-hidden">
      <div
        id="patient-phone-frame"
        className="max-w-[390px] w-full min-h-[720px] bg-surface rounded-[48px] border-[8px] border-navy p-5 flex flex-col justify-between shadow-2xl relative overflow-hidden select-none mx-auto"
      >
        <div className="w-32 h-5 bg-navy rounded-full mx-auto mb-3" />
        <div className="flex items-center justify-between px-2">
          <div>
            <span className="text-xs uppercase font-bold tracking-wider text-ink-soft">
              {p.patientWeekdayToday}
            </span>
            <h1 className="text-2xl font-bold text-ink tracking-tight">{p.patientHello}</h1>
          </div>
          <div className="w-10 h-10 rounded-full bg-sky text-white flex items-center justify-center font-bold text-sm shadow-md shadow-sky/20">
            AV
          </div>
        </div>

        <div className="bg-white border border-[var(--card-border)] rounded-2xl p-5 shadow-sm space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-sky bg-sky/10 px-2.5 py-1 rounded-full border border-sky/20">
              {p.nextReminder}
            </span>
            <span className="text-xs font-semibold text-ink-soft">{p.hydration}</span>
          </div>
          <h2 className="text-xl font-bold text-ink">{p.drinkWaterTitle}</h2>
          <p className="text-sm text-ink-soft leading-relaxed">{p.drinkWaterDesc}</p>
          <button
            type="button"
            className="w-full h-12 bg-accent text-white rounded-xl font-bold text-base flex items-center justify-center shadow-md shadow-accent/25"
          >
            {p.drankItBtn}
          </button>
        </div>

        <div className="bg-white border border-[var(--card-border)] rounded-2xl p-4 flex items-center justify-between shadow-xs">
          <div>
            <span className="text-xs text-ink-soft">{p.dailyActivity}</span>
            <h3 className="font-bold text-base text-ink">{p.colorRecallTitle}</h3>
            <span className="text-xs text-sky font-semibold">{p.gentleSession}</span>
          </div>
          <button
            type="button"
            className="h-10 px-4 border-2 border-accent bg-white rounded-xl font-bold text-sm text-accent"
          >
            {p.beginBtn}
          </button>
        </div>

        <div className="bg-white border border-[var(--card-border)] rounded-2xl p-4 flex items-center gap-3 shadow-xs">
          <div className="w-12 h-12 rounded-xl bg-sky-50 flex items-center justify-center text-sky font-bold text-base shrink-0">
            🎙️
          </div>
          <div className="flex-1 min-w-0">
            <h4 className="font-bold text-sm text-ink truncate">{p.voiceNoteTitle}</h4>
            <p className="text-xs text-ink-soft truncate">{p.voiceNoteSample}</p>
          </div>
          <button
            type="button"
            className="h-9 px-3 bg-sky text-white rounded-lg text-xs font-bold shrink-0 shadow-xs"
          >
            {p.listenBtn}
          </button>
        </div>

        <div className="pt-2 border-t border-[var(--card-border)] flex items-center justify-between px-2">
          <div className="text-[11px] text-ink-soft">
            {p.careSpacePrefix} <span className="font-semibold text-ink">Maya</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
            <span className="text-xs font-bold text-accent">{p.sosReady}</span>
          </div>
        </div>

        <div className="text-[10px] text-center text-ink-soft pb-1">{p.samplePatientFooter}</div>
      </div>

      <div
        id="caregiver-laptop-frame"
        className="max-w-[760px] w-full min-h-[480px] bg-surface rounded-2xl border border-[var(--card-border)] shadow-2xl flex flex-col overflow-hidden select-none mx-auto"
      >
        <div className="h-12 border-b border-[var(--card-border)] bg-gradient-to-r from-sky-50 to-white px-5 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-7 h-7 rounded-lg bg-sky text-white flex items-center justify-center font-bold text-xs shadow-xs">
              N
            </div>
            <span className="font-bold text-sm text-ink">{p.caregiverSpaceHeader}</span>
          </div>
          <span className="text-xs font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded-full">
            {p.careCircleOnline}
          </span>
        </div>

        <div className="p-6 grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="p-4 rounded-2xl bg-white border border-[var(--card-border)] space-y-2">
            <span className="text-xs font-bold text-ink-soft">{p.dailyAdherence}</span>
            <div className="text-xl font-bold text-ink">{p.remindersConfirmedCount}</div>
            <p className="text-xs text-ink-soft">{p.recentActivityTitle}</p>
            <ul className="space-y-1 text-xs text-ink pt-1">
              {p.recentItems.map((it) => (
                <li key={it}>{it}</li>
              ))}
            </ul>
          </div>

          <div className="p-4 rounded-2xl bg-white border border-[var(--card-border)] space-y-2">
            <span className="text-xs font-bold text-ink-soft">{p.safetyPerimeter}</span>
            <div className="text-lg font-bold text-emerald-700">{p.homeSafeActive}</div>
            <p className="text-xs text-ink-soft">{p.withinRadius}</p>
            <p className="text-xs text-ink-soft">{p.lastCheckTime}</p>
          </div>

          <div className="p-4 rounded-2xl bg-white border border-[var(--card-border)] space-y-2">
            <span className="text-xs font-bold text-ink-soft">{p.doctorSummaryCard}</span>
            <div className="text-sm font-bold text-ink">{p.stableTrend}</div>
            <p className="text-xs text-ink-soft">{p.last30Days}</p>
            <span className="inline-block text-xs font-bold text-sky pt-1">{p.viewPdfBtn}</span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="p-6 rounded-2xl bg-white border border-[var(--card-border)] space-y-3">
          <span className="text-xs font-bold text-sky uppercase">{p.rememberTitle}</span>
          <h3 className="text-lg font-bold text-ink">{p.colorMemorySub}</h3>
          <p className="text-xs text-ink-soft">{p.gameScoreSub}</p>
          <p className="text-sm text-ink">{p.gameQuestionPrompt}</p>
          <p className="text-xs text-ink-soft">{p.gameConfirmBtn}</p>
        </div>

        <div className="p-6 rounded-2xl bg-white border border-[var(--card-border)] space-y-3">
          <span className="text-xs font-bold text-emerald-700 uppercase">{p.safetyZoneTitle}</span>
          <h3 className="text-lg font-bold text-ink">{p.activeProtection}</h3>
          <p className="text-xs text-ink-soft">{p.homeRadiusLabel}</p>
          <p className="text-xs font-bold text-accent">{p.sendTestSos}</p>
        </div>

        <div className="p-6 rounded-2xl bg-white border border-[var(--card-border)] space-y-3">
          <span className="text-xs font-bold text-sky uppercase">{p.careCircleTitle}</span>
          <h3 className="text-lg font-bold text-ink">{p.familyConsultTitle}</h3>
          <div className="text-xs text-ink space-y-1">
            <div>{p.primaryCaregiverBadge} · {p.approvedLabel}</div>
            <div>{p.verifiedNeurologistBadge}</div>
          </div>
          <span className="inline-block text-xs font-bold text-sky">{p.manageCircleBtn}</span>
        </div>
      </div>
    </div>
  );
}
