"use client";

import React, { useState } from "react";
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, Tooltip, CartesianGrid } from "recharts";
import { Plus, Calendar, Moon, Pill, Activity, CheckSquare, Smile, Clock } from "lucide-react";
import type { DailyActivityLog, SleepQuality, MedicationStatus, PhysicalActivityLevel, RoutineCompletion } from "../../lib/services/activityService";
import { useTranslation } from "@/lib/i18n";

type Props = {
  logs: DailyActivityLog[];
  patientName?: string;
  saveActivity: (log: Partial<DailyActivityLog>) => Promise<void>;
  language?: string;
  t?: Record<string, string>;
};

export function DailyActivitySection({
  logs = [],
  patientName = "Patient",
  saveActivity,
}: Props) {
  const { dict } = useTranslation();
  const da = dict.dashboard.dailyActivity;
  const todayStr = new Date().toISOString().split("T")[0];
  const [isOpenForm, setIsOpenForm] = useState(false);
  const [activityDate, setActivityDate] = useState(todayStr);
  const [sleepQuality, setSleepQuality] = useState<SleepQuality>("Good");
  const [sleepDuration, setSleepDuration] = useState("7.5");
  const [medicationStatus, setMedicationStatus] = useState<MedicationStatus>("Taken");
  const [physicalActivity, setPhysicalActivity] = useState<PhysicalActivityLevel>("Moderate");
  const [routineCompletion, setRoutineCompletion] = useState<RoutineCompletion>("Mostly Completed");
  const [mood] = useState("Calm");
  const [behaviourNotes, setBehaviourNotes] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [successMsg, setSuccessMsg] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      await saveActivity({
        activity_date: activityDate,
        sleep_quality: sleepQuality,
        sleep_duration_hours: parseFloat(sleepDuration) || 7.0,
        medication_status: medicationStatus,
        physical_activity_level: physicalActivity,
        routine_completion: routineCompletion,
        mood,
        behaviour_notes: behaviourNotes,
      });
      setSuccessMsg(da.savedSuccess);
      setTimeout(() => {
        setSuccessMsg("");
        setIsOpenForm(false);
      }, 1200);
    } catch {
      // Error handled by parent
    } finally {
      setIsSubmitting(false);
    }
  };

  // Prepare chart data (chronological)
  const chartData = [...logs]
    .sort((a, b) => a.activity_date.localeCompare(b.activity_date))
    .slice(-14)
    .map((l) => ({
      date: l.activity_date.slice(5),
      sleepHours: Number(l.sleep_duration_hours) || 7,
      sleepQuality: l.sleep_quality === "Very Good" ? 100 : l.sleep_quality === "Good" ? 80 : l.sleep_quality === "Average" ? 60 : l.sleep_quality === "Poor" ? 40 : 20,
      activityScore: l.physical_activity_level === "High" ? 100 : l.physical_activity_level === "Moderate" ? 66 : l.physical_activity_level === "Low" ? 33 : 0,
      routineScore: l.routine_completion === "Completed" ? 100 : l.routine_completion === "Mostly Completed" ? 66 : l.routine_completion === "Partially Completed" ? 33 : 0,
    }));

  return (
    <section className="space-y-6 my-4" aria-labelledby="daily-activity-title">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 p-5 bg-white border border-[var(--card-border)] rounded-3xl shadow-xs">
        <div>
          <span className="text-xs font-bold text-indigo-600 uppercase tracking-wider flex items-center gap-1.5">
            <Activity className="w-4 h-4" /> {da.eyebrow}
          </span>
          <h2 id="daily-activity-title" className="text-xl font-bold text-slate-800 mt-1">
            {patientName} — {da.titleSuffix}
          </h2>
          <p className="text-sm text-slate-500 mt-0.5">
            {da.subtitle}
          </p>
        </div>

        <button
          type="button"
          onClick={() => setIsOpenForm(!isOpenForm)}
          className="px-4 py-2.5 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-sm flex items-center gap-2 shadow-sm transition shrink-0"
        >
          <Plus className="w-4 h-4" />
          {isOpenForm ? da.closeForm : da.recordLog}
        </button>
      </div>

      {/* Input Form Modal / Accordion */}
      {isOpenForm && (
        <form onSubmit={handleSubmit} className="p-6 bg-slate-50 border border-[var(--card-border)] rounded-3xl space-y-4 shadow-xs">
          <div className="flex items-center justify-between border-b border-[var(--card-border)] pb-3">
            <h3 className="text-base font-bold text-slate-800 flex items-center gap-2">
              <Calendar className="w-4 h-4 text-indigo-600" /> {da.formTitle}
            </h3>
            <span className="text-xs text-slate-500">{da.formNote}</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5">{da.dateLabel}</label>
              <input
                type="date"
                value={activityDate}
                onChange={(e) => setActivityDate(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-white border border-[var(--card-border)] rounded-xl text-sm outline-none focus:border-indigo-500"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5 flex items-center gap-1.5">
                <Moon className="w-3.5 h-3.5 text-indigo-500" /> {da.sleepQualityLabel}
              </label>
              <select
                value={sleepQuality}
                onChange={(e) => setSleepQuality(e.target.value as SleepQuality)}
                className="w-full px-3.5 py-2.5 bg-white border border-[var(--card-border)] rounded-xl text-sm outline-none focus:border-indigo-500"
              >
                {da.sleepOptions.map((o) => (
                  <option key={o.value} value={o.value}>{o.label}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5 flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-indigo-500" /> {da.sleepDurationLabel}
              </label>
              <input
                type="number"
                step="0.5"
                min="0"
                max="24"
                value={sleepDuration}
                onChange={(e) => setSleepDuration(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-white border border-[var(--card-border)] rounded-xl text-sm outline-none focus:border-indigo-500"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5 flex items-center gap-1.5">
                <Pill className="w-3.5 h-3.5 text-rose-500" /> {da.medicationLabel}
              </label>
              <select
                value={medicationStatus}
                onChange={(e) => setMedicationStatus(e.target.value as MedicationStatus)}
                className="w-full px-3.5 py-2.5 bg-white border border-[var(--card-border)] rounded-xl text-sm outline-none focus:border-indigo-500"
              >
                {da.medicationOptions.map((o) => (
                  <option key={o.value} value={o.value}>{o.label}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5 flex items-center gap-1.5">
                <Activity className="w-3.5 h-3.5 text-emerald-500" /> {da.physicalActivityLabel}
              </label>
              <select
                value={physicalActivity}
                onChange={(e) => setPhysicalActivity(e.target.value as PhysicalActivityLevel)}
                className="w-full px-3.5 py-2.5 bg-white border border-[var(--card-border)] rounded-xl text-sm outline-none focus:border-indigo-500"
              >
                {da.physicalOptions.map((o) => (
                  <option key={o.value} value={o.value}>{o.label}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5 flex items-center gap-1.5">
                <CheckSquare className="w-3.5 h-3.5 text-amber-500" /> {da.routineLabel}
              </label>
              <select
                value={routineCompletion}
                onChange={(e) => setRoutineCompletion(e.target.value as RoutineCompletion)}
                className="w-full px-3.5 py-2.5 bg-white border border-[var(--card-border)] rounded-xl text-sm outline-none focus:border-indigo-500"
              >
                {da.routineOptions.map((o) => (
                  <option key={o.value} value={o.value}>{o.label}</option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1.5 flex items-center gap-1.5">
              <Smile className="w-3.5 h-3.5 text-sky-500" /> {da.moodLabel}
            </label>
            <input
              type="text"
              value={behaviourNotes}
              onChange={(e) => setBehaviourNotes(e.target.value)}
              placeholder={da.moodPlaceholder}
              className="w-full px-3.5 py-2.5 bg-white border border-[var(--card-border)] rounded-xl text-sm outline-none focus:border-indigo-500"
            />
          </div>

          <div className="flex items-center justify-end gap-3 pt-2">
            {successMsg && <span className="text-xs font-bold text-emerald-600">{successMsg}</span>}
            <button
              type="button"
              onClick={() => setIsOpenForm(false)}
              className="px-4 py-2 rounded-xl border border-[var(--card-border)] text-slate-600 text-sm hover:bg-slate-100"
            >
              {dict.common.cancel}
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-sm shadow-sm transition disabled:opacity-50"
            >
              {isSubmitting ? da.savingRecord : da.saveRecord}
            </button>
          </div>
        </form>
      )}

      {/* Activity Charts */}
      {chartData.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Sleep Hours Chart */}
          <div className="p-4 bg-white border border-[var(--card-border)] rounded-3xl shadow-xs space-y-3">
            <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
              <Moon className="w-4 h-4 text-indigo-500" /> {da.sleepTrendTitle}
            </h4>
            <div className="h-44 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
                  <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                  <YAxis domain={[0, 12]} tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Line type="monotone" name={da.hoursLabel} dataKey="sleepHours" stroke="#6366F1" strokeWidth={2.5} dot={{ r: 3 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Routine & Activity Adherence */}
          <div className="p-4 bg-white border border-[var(--card-border)] rounded-3xl shadow-xs space-y-3">
            <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
              <Activity className="w-4 h-4 text-emerald-500" /> {da.routineIndexTitle}
            </h4>
            <div className="h-44 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
                  <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Line type="monotone" name={da.scoreLabel} dataKey="routineScore" stroke="#F59E0B" strokeWidth={2} dot={{ r: 2.5 }} />
                  <Line type="monotone" name={da.physicalActivityLabel} dataKey="activityScore" stroke="#10B981" strokeWidth={2} dot={{ r: 2.5 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      ) : (
        <div className="p-8 text-center bg-slate-50 border border-[var(--card-border)] rounded-3xl text-slate-500 text-sm">
          {da.emptyPrefix} <b>{da.recordLog}</b> {da.emptySuffix}
        </div>
      )}
    </section>
  );
}
