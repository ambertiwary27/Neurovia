"use client";

import React, { useState } from "react";
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, Tooltip, CartesianGrid, BarChart, Bar } from "recharts";
import { Plus, Check, Calendar, Moon, Pill, Activity, CheckSquare, Smile, Clock } from "lucide-react";
import type { DailyActivityLog, SleepQuality, MedicationStatus, PhysicalActivityLevel, RoutineCompletion } from "../../lib/services/activityService";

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
  language = "en",
  t = {},
}: Props) {
  const todayStr = new Date().toISOString().split("T")[0];
  const [isOpenForm, setIsOpenForm] = useState(false);
  const [activityDate, setActivityDate] = useState(todayStr);
  const [sleepQuality, setSleepQuality] = useState<SleepQuality>("Good");
  const [sleepDuration, setSleepDuration] = useState("7.5");
  const [medicationStatus, setMedicationStatus] = useState<MedicationStatus>("Taken");
  const [physicalActivity, setPhysicalActivity] = useState<PhysicalActivityLevel>("Moderate");
  const [routineCompletion, setRoutineCompletion] = useState<RoutineCompletion>("Mostly Completed");
  const [mood, setMood] = useState("Calm");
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
      setSuccessMsg("Activity log saved successfully");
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
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 p-5 bg-white border border-slate-200 rounded-3xl shadow-xs">
        <div>
          <span className="text-xs font-bold text-indigo-600 uppercase tracking-wider flex items-center gap-1.5">
            <Activity className="w-4 h-4" /> Caregiver Daily Monitoring
          </span>
          <h2 id="daily-activity-title" className="text-xl font-bold text-slate-800 mt-1">
            {patientName}’s Daily Activity & Routine
          </h2>
          <p className="text-sm text-slate-500 mt-0.5">
            Log sleep, medication, physical activity, and daily routine completion.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setIsOpenForm(!isOpenForm)}
          className="px-4 py-2.5 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-sm flex items-center gap-2 shadow-sm transition shrink-0"
        >
          <Plus className="w-4 h-4" />
          {isOpenForm ? "Close Form" : "Record Today's Log"}
        </button>
      </div>

      {/* Input Form Modal / Accordion */}
      {isOpenForm && (
        <form onSubmit={handleSubmit} className="p-6 bg-slate-50 border border-slate-200 rounded-3xl space-y-4 shadow-xs">
          <div className="flex items-center justify-between border-b border-slate-200 pb-3">
            <h3 className="text-base font-bold text-slate-800 flex items-center gap-2">
              <Calendar className="w-4 h-4 text-indigo-600" /> Daily Patient Log
            </h3>
            <span className="text-xs text-slate-500">Duplicate dates will update existing entry</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5">Date</label>
              <input
                type="date"
                value={activityDate}
                onChange={(e) => setActivityDate(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-sm outline-none focus:border-indigo-500"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5 flex items-center gap-1.5">
                <Moon className="w-3.5 h-3.5 text-indigo-500" /> Sleep Quality
              </label>
              <select
                value={sleepQuality}
                onChange={(e) => setSleepQuality(e.target.value as SleepQuality)}
                className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-sm outline-none focus:border-indigo-500"
              >
                <option value="Very Good">Very Good (Deep, undisturbed)</option>
                <option value="Good">Good (Rested)</option>
                <option value="Average">Average (Occasional waking)</option>
                <option value="Poor">Poor (Restless)</option>
                <option value="Very Poor">Very Poor (Frequent waking / agitation)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5 flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-indigo-500" /> Sleep Duration (Hours)
              </label>
              <input
                type="number"
                step="0.5"
                min="0"
                max="24"
                value={sleepDuration}
                onChange={(e) => setSleepDuration(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-sm outline-none focus:border-indigo-500"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5 flex items-center gap-1.5">
                <Pill className="w-3.5 h-3.5 text-rose-500" /> Medication Adherence
              </label>
              <select
                value={medicationStatus}
                onChange={(e) => setMedicationStatus(e.target.value as MedicationStatus)}
                className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-sm outline-none focus:border-indigo-500"
              >
                <option value="Taken">Taken (All doses on schedule)</option>
                <option value="Partially Taken">Partially Taken (Missed 1 dose)</option>
                <option value="Missed">Missed (Refused or forgotten)</option>
                <option value="Not Applicable">Not Applicable</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5 flex items-center gap-1.5">
                <Activity className="w-3.5 h-3.5 text-emerald-500" /> Physical Activity
              </label>
              <select
                value={physicalActivity}
                onChange={(e) => setPhysicalActivity(e.target.value as PhysicalActivityLevel)}
                className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-sm outline-none focus:border-indigo-500"
              >
                <option value="High">High (Walked &gt; 30 mins, active)</option>
                <option value="Moderate">Moderate (Light walking, garden)</option>
                <option value="Low">Low (Sitting mostly, gentle indoor movement)</option>
                <option value="None">None (Bed-bound or inactive)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5 flex items-center gap-1.5">
                <CheckSquare className="w-3.5 h-3.5 text-amber-500" /> Daily Routine Completion
              </label>
              <select
                value={routineCompletion}
                onChange={(e) => setRoutineCompletion(e.target.value as RoutineCompletion)}
                className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-sm outline-none focus:border-indigo-500"
              >
                <option value="Completed">Completed (Bathing, meals, grooming)</option>
                <option value="Mostly Completed">Mostly Completed (Needed gentle prompts)</option>
                <option value="Partially Completed">Partially Completed (Some resistance/confusion)</option>
                <option value="Not Completed">Not Completed (Disrupted routine)</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1.5 flex items-center gap-1.5">
              <Smile className="w-3.5 h-3.5 text-sky-500" /> Observed Mood & Behaviour Notes
            </label>
            <input
              type="text"
              value={behaviourNotes}
              onChange={(e) => setBehaviourNotes(e.target.value)}
              placeholder="e.g., Cheerful morning, spent time looking at family album, evening restlessness."
              className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-sm outline-none focus:border-indigo-500"
            />
          </div>

          <div className="flex items-center justify-end gap-3 pt-2">
            {successMsg && <span className="text-xs font-bold text-emerald-600">{successMsg}</span>}
            <button
              type="button"
              onClick={() => setIsOpenForm(false)}
              className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 text-sm hover:bg-slate-100"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-sm shadow-sm transition disabled:opacity-50"
            >
              {isSubmitting ? "Saving..." : "Save Daily Record"}
            </button>
          </div>
        </form>
      )}

      {/* Activity Charts */}
      {chartData.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Sleep Hours Chart */}
          <div className="p-4 bg-white border border-slate-200 rounded-3xl shadow-xs space-y-3">
            <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
              <Moon className="w-4 h-4 text-indigo-500" /> Sleep Duration Trend (Hours)
            </h4>
            <div className="h-44 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
                  <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                  <YAxis domain={[0, 12]} tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Line type="monotone" dataKey="sleepHours" stroke="#6366F1" strokeWidth={2.5} dot={{ r: 3 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Routine & Activity Adherence */}
          <div className="p-4 bg-white border border-slate-200 rounded-3xl shadow-xs space-y-3">
            <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
              <Activity className="w-4 h-4 text-emerald-500" /> Routine & Physical Activity Index
            </h4>
            <div className="h-44 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
                  <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Line type="monotone" name="Routine" dataKey="routineScore" stroke="#F59E0B" strokeWidth={2} dot={{ r: 2.5 }} />
                  <Line type="monotone" name="Activity" dataKey="activityScore" stroke="#10B981" strokeWidth={2} dot={{ r: 2.5 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      ) : (
        <div className="p-8 text-center bg-slate-50 border border-slate-200 rounded-3xl text-slate-500 text-sm">
          No daily activity logs recorded yet. Start by tapping <b>Record Today&apos;s Log</b> to establish trends.
        </div>
      )}
    </section>
  );
}
