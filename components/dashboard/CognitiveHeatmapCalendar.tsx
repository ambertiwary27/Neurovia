"use client";

import React, { useMemo, useState } from "react";
import { Calendar, Flame, Trophy, Activity, CheckCircle2 } from "lucide-react";

export type SessionItem = {
  id: number | string;
  activity: string;
  score: number;
  level?: number;
  duration_seconds?: number;
  completed_at: string;
};

type Props = {
  sessions?: SessionItem[];
  patientName?: string;
  language?: string;
  t?: Record<string, string>;
  weeksToShow?: number;
};

type DayData = {
  dateStr: string; // YYYY-MM-DD
  date: Date;
  count: number;
  avgScore: number;
  activities: string[];
  level: number; // 0 to 4
};

function formatIsoDate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function CognitiveHeatmapCalendar({
  sessions = [],
  patientName = "Patient",
  language = "en",
  t = {},
  weeksToShow = 26,
}: Props) {
  const [hoveredDay, setHoveredDay] = useState<DayData | null>(null);

  // Group sessions by calendar day
  const { dayMap, stats, calendarWeeks } = useMemo(() => {
    const map = new Map<string, { count: number; totalScore: number; activities: Set<string> }>();

    for (const s of sessions) {
      if (!s.completed_at) continue;
      const d = new Date(s.completed_at);
      if (isNaN(d.getTime())) continue;
      const dateStr = formatIsoDate(d);

      const entry = map.get(dateStr) || { count: 0, totalScore: 0, activities: new Set() };
      entry.count += 1;
      entry.totalScore += Number(s.score) || 0;
      if (s.activity) entry.activities.add(s.activity);
      map.set(dateStr, entry);
    }

    // Build grid for the last `weeksToShow` weeks (ending on current week's Saturday)
    const today = new Date();
    today.setHours(23, 59, 59, 999);

    const dayOfWeek = today.getDay(); // 0 = Sun, 6 = Sat
    const endDate = new Date(today);
    endDate.setDate(today.getDate() + (6 - dayOfWeek));

    const totalDays = weeksToShow * 7;
    const startDate = new Date(endDate);
    startDate.setDate(endDate.getDate() - totalDays + 1);
    startDate.setHours(0, 0, 0, 0);

    const weeks: DayData[][] = [];
    let currentWeek: DayData[] = [];

    let totalActiveDays = 0;
    let maxDailyScore = 0;
    let totalSessions = 0;

    const iter = new Date(startDate);
    while (iter <= endDate) {
      const dateStr = formatIsoDate(iter);
      const isFuture = iter > today;
      const record = !isFuture ? map.get(dateStr) : undefined;

      let level = 0;
      let avgScore = 0;
      const count = record ? record.count : 0;
      const activities = record ? Array.from(record.activities) : [];

      if (count > 0 && record) {
        avgScore = Math.round(record.totalScore / count);
        totalActiveDays += 1;
        totalSessions += count;
        if (avgScore > maxDailyScore) maxDailyScore = avgScore;

        if (avgScore >= 85) level = 4;
        else if (avgScore >= 70) level = 3;
        else if (avgScore >= 50) level = 2;
        else level = 1;
      }

      currentWeek.push({
        dateStr,
        date: new Date(iter),
        count,
        avgScore,
        activities,
        level: isFuture ? -1 : level,
      });

      if (currentWeek.length === 7) {
        weeks.push(currentWeek);
        currentWeek = [];
      }

      iter.setDate(iter.getDate() + 1);
    }

    if (currentWeek.length > 0) {
      weeks.push(currentWeek);
    }

    // Calculate current streak
    let streak = 0;
    const checkDate = new Date(today);
    while (true) {
      const key = formatIsoDate(checkDate);
      if (map.has(key)) {
        streak++;
        checkDate.setDate(checkDate.getDate() - 1);
      } else {
        // Allow streak to count if today has no sessions yet, but yesterday did
        if (streak === 0 && checkDate.getTime() === today.getTime()) {
          checkDate.setDate(checkDate.getDate() - 1);
          const yKey = formatIsoDate(checkDate);
          if (map.has(yKey)) {
            streak++;
            checkDate.setDate(checkDate.getDate() - 1);
            continue;
          }
        }
        break;
      }
    }

    return {
      dayMap: map,
      stats: {
        totalActiveDays,
        streak,
        maxDailyScore,
        totalSessions,
      },
      calendarWeeks: weeks,
    };
  }, [sessions, weeksToShow]);

  const getColorClass = (level: number) => {
    switch (level) {
      case -1:
        return "bg-transparent border border-dashed border-slate-200 dark:border-slate-800 opacity-40";
      case 0:
        return "bg-slate-100 hover:bg-slate-200 dark:bg-slate-800/60 dark:hover:bg-slate-700";
      case 1:
        return "bg-teal-200 hover:bg-teal-300 dark:bg-teal-900/60 text-teal-900";
      case 2:
        return "bg-teal-400 hover:bg-teal-500 dark:bg-teal-700 text-teal-950";
      case 3:
        return "bg-teal-600 hover:bg-teal-700 dark:bg-teal-500 text-white";
      case 4:
        return "bg-teal-800 hover:bg-teal-900 dark:bg-teal-400 text-white";
      default:
        return "bg-slate-100";
    }
  };

  const dayLabels = ["S", "M", "T", "W", "T", "F", "S"];

  // Month labels across top
  const monthHeaders = useMemo(() => {
    const headers: { month: string; index: number }[] = [];
    let lastMonth = -1;
    calendarWeeks.forEach((week, wIdx) => {
      const firstDayOfWeek = week[0]?.date;
      if (firstDayOfWeek) {
        const m = firstDayOfWeek.getMonth();
        if (m !== lastMonth) {
          headers.push({
            month: firstDayOfWeek.toLocaleDateString(language || "en", { month: "short" }),
            index: wIdx,
          });
          lastMonth = m;
        }
      }
    });
    return headers;
  }, [calendarWeeks, language]);

  return (
    <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-sm space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-teal-700 dark:text-teal-400 text-xs font-bold tracking-wider uppercase">
            <Calendar className="w-4 h-4" />
            <span>{t.cognitiveHeatmapTitle || "Cognitive Activity Calendar"}</span>
          </div>
          <h3 className="text-xl font-bold text-slate-900 dark:text-white mt-1">
            {t.dailyTrainingPattern || "Daily Training Consistency"}
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            {t.heatmapSubtitle || "Longitudinal training cadence and session intensity over the past 6 months"}
          </p>
        </div>

        {/* Micro Stats */}
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-300">
            <Flame className="w-4 h-4 text-amber-600 fill-amber-500" />
            <div className="text-left">
              <div className="text-[10px] uppercase font-semibold leading-none">{t.streak || "Streak"}</div>
              <div className="text-sm font-black">{stats.streak} {t.days || "days"}</div>
            </div>
          </div>

          <div className="flex items-center gap-2 px-3 py-1.5 rounded-2xl bg-teal-50 dark:bg-teal-950/40 border border-teal-200 dark:border-teal-800 text-teal-800 dark:text-teal-300">
            <Activity className="w-4 h-4 text-teal-600" />
            <div className="text-left">
              <div className="text-[10px] uppercase font-semibold leading-none">{t.activeDays || "Active"}</div>
              <div className="text-sm font-black">{stats.totalActiveDays} {t.days || "days"}</div>
            </div>
          </div>

          <div className="flex items-center gap-2 px-3 py-1.5 rounded-2xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200">
            <Trophy className="w-4 h-4 text-emerald-600" />
            <div className="text-left">
              <div className="text-[10px] uppercase font-semibold leading-none">{t.bestScore || "Best Avg"}</div>
              <div className="text-sm font-black">{stats.maxDailyScore || "—"}</div>
            </div>
          </div>
        </div>
      </div>

      {/* Heatmap Grid */}
      <div className="overflow-x-auto pb-2">
        <div className="min-w-[620px]">
          {/* Month headers row */}
          <div className="flex text-[11px] font-semibold text-slate-400 dark:text-slate-500 mb-1 pl-6">
            {calendarWeeks.map((_, wIdx) => {
              const header = monthHeaders.find((h) => h.index === wIdx);
              return (
                <div key={wIdx} className="w-3.5 mr-1 text-left flex-shrink-0">
                  {header ? <span>{header.month}</span> : null}
                </div>
              );
            })}
          </div>

          <div className="flex gap-1">
            {/* Day of week labels */}
            <div className="flex flex-col justify-between text-[9px] font-bold text-slate-400 dark:text-slate-500 pr-1 select-none">
              {dayLabels.map((lbl, idx) => (
                <div key={idx} className="h-3 leading-3">{idx % 2 === 1 ? lbl : ""}</div>
              ))}
            </div>

            {/* Weeks columns */}
            <div className="flex gap-1">
              {calendarWeeks.map((week, wIdx) => (
                <div key={wIdx} className="flex flex-col gap-1">
                  {week.map((day, dIdx) => (
                    <button
                      key={day.dateStr}
                      type="button"
                      disabled={day.level === -1}
                      onMouseEnter={() => day.level >= 0 && setHoveredDay(day)}
                      onMouseLeave={() => setHoveredDay(null)}
                      onClick={() => day.level >= 0 && setHoveredDay(day)}
                      className={`w-3.5 h-3.5 rounded-sm transition-all duration-150 focus:outline-none focus:ring-1 focus:ring-teal-500 ${getColorClass(
                        day.level
                      )}`}
                      aria-label={`${day.dateStr}: ${day.count} sessions, average score ${day.avgScore}`}
                    />
                  ))}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Legend & Active Day Details */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t border-slate-100 dark:border-slate-800 text-xs text-slate-500">
        {/* Dynamic Tooltip / Hover Inspector */}
        <div className="h-6 flex items-center">
          {hoveredDay && hoveredDay.level >= 0 ? (
            <div className="flex items-center gap-2 animate-in fade-in duration-150">
              <span className="font-semibold text-slate-800 dark:text-slate-200">
                {new Date(hoveredDay.dateStr).toLocaleDateString(language || "en", {
                  weekday: "short",
                  month: "short",
                  day: "numeric",
                })}:
              </span>
              {hoveredDay.count > 0 ? (
                <span className="text-teal-700 dark:text-teal-400 font-medium">
                  {hoveredDay.count} {hoveredDay.count === 1 ? "session" : "sessions"} · Avg score: <b>{hoveredDay.avgScore}/100</b>
                  {hoveredDay.activities.length > 0 && ` (${hoveredDay.activities.slice(0, 3).join(", ")})`}
                </span>
              ) : (
                <span className="text-slate-400">{t.noTrainingRecorded || "No training recorded"}</span>
              )}
            </div>
          ) : (
            <span className="text-slate-400 text-[11px] italic">
              {t.hoverDayHint || "Hover or tap on any day to see details and session breakdown"}
            </span>
          )}
        </div>

        {/* Legend */}
        <div className="flex items-center gap-2 self-end text-[11px]">
          <span>{t.lowerScore || "Lower score"}</span>
          <div className="flex gap-1 items-center">
            <span className="w-3 h-3 rounded-sm bg-slate-100 dark:bg-slate-800 inline-block" title="0" />
            <span className="w-3 h-3 rounded-sm bg-teal-200 dark:bg-teal-900/60 inline-block" title="<50" />
            <span className="w-3 h-3 rounded-sm bg-teal-400 dark:bg-teal-700 inline-block" title="50-69" />
            <span className="w-3 h-3 rounded-sm bg-teal-600 dark:bg-teal-500 inline-block" title="70-84" />
            <span className="w-3 h-3 rounded-sm bg-teal-800 dark:bg-teal-400 inline-block" title="85-100" />
          </div>
          <span>{t.higherScore || "High score (85+)"}</span>
        </div>
      </div>
    </section>
  );
}
