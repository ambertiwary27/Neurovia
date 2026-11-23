"use client";

import React, { useState, useEffect } from "react";
import {
  Heart,
  Smile,
  Meh,
  Frown,
  BatteryCharging,
  Wind,
  Sparkles,
  CheckCircle2,
  Calendar,
  MessageSquare,
  ChevronRight,
  X,
  Play,
  Pause,
  RotateCcw,
  ShieldCheck,
} from "lucide-react";

export interface CaregiverCheckin {
  id: string;
  date: string;
  emotion: string;
  energy: number; // 1 to 5
  challenge?: string;
  need?: string;
}

const EMOTION_OPTIONS = [
  { label: "Calm & Centered", icon: "🌿", color: "border-sky-300 bg-sky-50 text-sky-deep" },
  { label: "Doing Okay", icon: "✨", color: "border-emerald-300 bg-emerald-50 text-emerald-800" },
  { label: "Tired / Fatigued", icon: "☕", color: "border-amber-300 bg-amber-50 text-amber-800" },
  { label: "Overwhelmed", icon: "🌊", color: "border-rose-300 bg-rose-50 text-rose-800" },
  { label: "Stressed & Anxious", icon: "⚡", color: "border-orange-300 bg-orange-50 text-orange-800" },
  { label: "Emotionally Drained", icon: "🌧️", color: "border-purple-300 bg-purple-50 text-purple-800" },
  { label: "Happy & Fulfilled", icon: "💛", color: "border-amber-300 bg-amber-50 text-amber-800" },
];

const SUPPORT_NEEDS = [
  "A quiet moment to unwind",
  "A 2-minute calming breathing exercise",
  "Gentle emotional support",
  "Practical caregiving advice",
  "Someone to speak with",
];

const STORAGE_KEY = "neurovia_caregiver_wellbeing_records";

export function CaregiverWellbeingSection() {
  const [records, setRecords] = useState<CaregiverCheckin[]>([]);
  const [showCheckinModal, setShowCheckinModal] = useState(false);
  const [showBreathingModal, setShowBreathingModal] = useState(false);

  // Form states
  const [selectedEmotion, setSelectedEmotion] = useState(EMOTION_OPTIONS[0].label);
  const [energyLevel, setEnergyLevel] = useState(3);
  const [challengeText, setChallengeText] = useState("");
  const [selectedNeed, setSelectedNeed] = useState(SUPPORT_NEEDS[0]);
  const [submittedSuccess, setSubmittedSuccess] = useState(false);

  // Breathing exercise states
  const [breathPhase, setBreathPhase] = useState<"Inhale" | "Hold" | "Exhale">("Inhale");
  const [breathSeconds, setBreathSeconds] = useState(4);
  const [isBreathingActive, setIsBreathingActive] = useState(false);

  // Load saved check-ins from localStorage
  useEffect(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        setRecords(JSON.parse(stored));
      } else {
        // Initial sample baseline record
        const sample: CaregiverCheckin[] = [
          {
            id: "1",
            date: new Date(Date.now() - 86400000 * 2).toLocaleDateString("en-IN", {
              day: "numeric",
              month: "short",
            }),
            emotion: "Doing Okay",
            energy: 4,
            challenge: "Night-time wandering agitation resolved gently",
            need: "A quiet moment to unwind",
          },
          {
            id: "2",
            date: new Date(Date.now() - 86400000).toLocaleDateString("en-IN", {
              day: "numeric",
              month: "short",
            }),
            emotion: "Tired / Fatigued",
            energy: 2,
            challenge: "Managing medication timing and lunch routine",
            need: "A 2-minute calming breathing exercise",
          },
        ];
        setRecords(sample);
        localStorage.setItem(STORAGE_KEY, JSON.stringify(sample));
      }
    } catch {
      // safe fallback
    }
  }, []);

  // Breathing exercise timer
  useEffect(() => {
    if (!isBreathingActive) return;

    const timer = setInterval(() => {
      setBreathSeconds((prev) => {
        if (prev > 1) return prev - 1;

        // Transition cycle: Inhale (4s) -> Hold (7s) -> Exhale (8s)
        if (breathPhase === "Inhale") {
          setBreathPhase("Hold");
          return 7;
        } else if (breathPhase === "Hold") {
          setBreathPhase("Exhale");
          return 8;
        } else {
          setBreathPhase("Inhale");
          return 4;
        }
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [isBreathingActive, breathPhase]);

  const handleSaveCheckin = (e: React.FormEvent) => {
    e.preventDefault();
    const newRecord: CaregiverCheckin = {
      id: Date.now().toString(),
      date: new Date().toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
      }),
      emotion: selectedEmotion,
      energy: energyLevel,
      challenge: challengeText.trim() || undefined,
      need: selectedNeed,
    };

    const updated = [newRecord, ...records];
    setRecords(updated);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    } catch {
      // fallback
    }

    setSubmittedSuccess(true);
    setTimeout(() => {
      setSubmittedSuccess(false);
      setShowCheckinModal(false);
      setChallengeText("");
      if (selectedNeed.includes("breathing")) {
        setShowBreathingModal(true);
        setIsBreathingActive(true);
      }
    }, 1200);
  };

  return (
    <section className="caregiver-wellbeing-wrapper my-8 space-y-6">
      {/* Header Banner */}
      <div className="card-floating p-6 sm:p-8 bg-cloudy-white border border-line">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2 max-w-xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-sky-50 border border-sky-100 text-xs font-bold text-sky-deep uppercase tracking-wider">
              <Heart className="w-3.5 h-3.5 text-accent fill-accent" />
              <span>Caregiver Wellbeing & Respite</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-serif font-bold text-deep-navy">
              Caring for the Caregiver
            </h2>
            <p className="text-sm sm:text-base text-ink-soft leading-relaxed">
              Caregiving takes love, patience and immense energy. Take a moment to check in with yourself, reflect on today, and recharge.
            </p>
          </div>

          <div className="flex flex-wrap sm:flex-nowrap gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setShowCheckinModal(true)}
              className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-accent text-on-accent font-bold text-sm shadow-button hover:bg-accent-hover transition-all"
            >
              <Heart className="w-4 h-4 fill-white" />
              <span>How are YOU feeling?</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setShowBreathingModal(true);
                setIsBreathingActive(true);
              }}
              className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-sky-50 text-sky-deep border border-sky-200 font-bold text-sm hover:bg-sky-100 transition-all"
            >
              <Wind className="w-4 h-4 text-sky" />
              <span>2-Min Breathing</span>
            </button>
          </div>
        </div>

        {/* Recent Wellbeing Overview */}
        <div className="mt-8 pt-6 border-t border-line grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="p-4 rounded-2xl bg-soft-cream/60 border border-line flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-sky-50 text-sky flex items-center justify-center font-bold text-xl border border-sky-100">
              {records[0] ? (records[0].emotion.includes("Tired") ? "☕" : "✨") : "💛"}
            </div>
            <div>
              <p className="text-xs font-bold text-ink-soft uppercase tracking-wider">
                Latest Feeling
              </p>
              <p className="text-sm font-bold text-deep-navy">
                {records[0]?.emotion || "Check in today"}
              </p>
              <span className="text-xs text-ink-soft">
                {records[0]?.date ? `Recorded ${records[0].date}` : "No check-in yet"}
              </span>
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-soft-cream/60 border border-line flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-sky-50 text-sky flex items-center justify-center font-bold text-base border border-sky-100">
              {records[0]?.energy ? `${records[0].energy}/5` : "—"}
            </div>
            <div>
              <p className="text-xs font-bold text-ink-soft uppercase tracking-wider">
                Energy Level
              </p>
              <p className="text-sm font-bold text-deep-navy">
                {records[0]?.energy
                  ? records[0].energy >= 4
                    ? "Good energy"
                    : records[0].energy >= 3
                    ? "Moderate energy"
                    : "Low reserve — please rest"
                  : "Tap to record"}
              </p>
              <span className="text-xs text-ink-soft">Self-care scale</span>
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-soft-cream/60 border border-line flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-sky-50 text-sky flex items-center justify-center font-bold text-base border border-sky-100">
              <Sparkles className="w-5 h-5 text-sky" />
            </div>
            <div>
              <p className="text-xs font-bold text-ink-soft uppercase tracking-wider">
                Immediate Need
              </p>
              <p className="text-sm font-bold text-deep-navy truncate max-w-[180px]">
                {records[0]?.need || "Rest & balance"}
              </p>
              <span className="text-xs text-ink-soft">Gentle reminder</span>
            </div>
          </div>
        </div>

        {/* History Log preview */}
        {records.length > 0 && (
          <div className="mt-6 pt-4 border-t border-line/60">
            <h4 className="text-xs font-bold uppercase tracking-wider text-ink-soft mb-3">
              Caregiver Check-in Log
            </h4>
            <div className="space-y-2">
              {records.slice(0, 3).map((rec) => (
                <div
                  key={rec.id}
                  className="flex flex-col sm:flex-row sm:items-center justify-between p-3 rounded-xl bg-white border border-line text-sm gap-2"
                >
                  <div className="flex items-center gap-3">
                    <span className="text-xs font-mono font-bold text-ink-soft px-2 py-0.5 rounded bg-slate-100 border border-slate-200">
                      {rec.date}
                    </span>
                    <span className="font-bold text-deep-navy">{rec.emotion}</span>
                    <span className="text-xs text-ink-soft">
                      • Energy {rec.energy}/5
                    </span>
                  </div>
                  {rec.challenge && (
                    <p className="text-xs text-ink-soft italic truncate max-w-md">
                      &quot;{rec.challenge}&quot;
                    </p>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* MODAL 1: Daily Check-in */}
      {showCheckinModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-fadeIn"
          role="dialog"
          aria-modal="true"
          aria-labelledby="caregiver-modal-title"
        >
          <div className="card-floating bg-cloudy-white max-w-lg w-full p-6 sm:p-8 space-y-6 max-h-[92vh] overflow-y-auto">
            <div className="flex items-start justify-between">
              <div>
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-sky-50 border border-sky-100 text-xs font-bold text-sky-deep uppercase tracking-wider mb-2">
                  <Heart className="w-3.5 h-3.5 text-accent fill-accent" />
                  <span>Post-Session Reflection</span>
                </span>
                <h3
                  id="caregiver-modal-title"
                  className="text-2xl font-serif font-bold text-deep-navy"
                >
                  How are YOU feeling?
                </h3>
                <p className="text-xs sm:text-sm text-ink-soft">
                  Take 30 seconds for yourself. Your wellbeing directly impacts your loved one.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowCheckinModal(false)}
                className="p-2 rounded-xl text-ink-soft hover:bg-slate-100 transition-colors"
                aria-label="Close modal"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {submittedSuccess ? (
              <div className="p-8 text-center space-y-3 bg-emerald-50 rounded-2xl border border-emerald-200">
                <CheckCircle2 className="w-12 h-12 text-emerald-600 mx-auto" />
                <h4 className="text-lg font-bold text-emerald-900">
                  Thank you for taking care of yourself
                </h4>
                <p className="text-sm text-emerald-800">
                  Your reflection has been recorded. Remember to breathe and hydrate.
                </p>
              </div>
            ) : (
              <form onSubmit={handleSaveCheckin} className="space-y-6">
                {/* 1. Emotion Options */}
                <div className="space-y-2">
                  <label className="text-xs font-bold text-deep-navy uppercase tracking-wider">
                    1. Emotional state right now
                  </label>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    {EMOTION_OPTIONS.map((item) => (
                      <button
                        key={item.label}
                        type="button"
                        onClick={() => setSelectedEmotion(item.label)}
                        className={`p-3 rounded-xl border text-left text-xs font-bold transition-all flex items-center gap-2 ${
                          selectedEmotion === item.label
                            ? "border-accent ring-2 ring-accent/20 bg-accent/5 text-deep-navy"
                            : "border-line bg-white hover:border-sky-300 text-ink-soft"
                        }`}
                      >
                        <span className="text-lg">{item.icon}</span>
                        <span className="truncate">{item.label}</span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* 2. Energy Level (1-5) */}
                <div className="space-y-2">
                  <div className="flex justify-between items-center text-xs font-bold">
                    <label className="text-deep-navy uppercase tracking-wider">
                      2. Your Energy Level
                    </label>
                    <span className="text-sky-deep font-mono">
                      {energyLevel} of 5 ({energyLevel <= 2 ? "Exhausted" : energyLevel === 3 ? "Moderate" : "Good"})
                    </span>
                  </div>
                  <div className="flex gap-2">
                    {[1, 2, 3, 4, 5].map((lvl) => (
                      <button
                        key={lvl}
                        type="button"
                        onClick={() => setEnergyLevel(lvl)}
                        className={`flex-1 py-3 rounded-xl border font-bold text-sm transition-all ${
                          energyLevel === lvl
                            ? "bg-accent text-on-accent border-accent shadow-sm"
                            : "bg-white border-line text-ink-soft hover:bg-slate-50"
                        }`}
                      >
                        {lvl}
                      </button>
                    ))}
                  </div>
                </div>

                {/* 3. Daily Challenge reflection */}
                <div className="space-y-2">
                  <label
                    htmlFor="caregiver-challenge"
                    className="text-xs font-bold text-deep-navy uppercase tracking-wider"
                  >
                    3. What felt most challenging today? (Optional)
                  </label>
                  <textarea
                    id="caregiver-challenge"
                    rows={2}
                    value={challengeText}
                    onChange={(e) => setChallengeText(e.target.value)}
                    placeholder="e.g. Repetitive questions, resisting bath time, fatigue…"
                    className="w-full p-3 rounded-xl border border-line bg-white text-sm text-ink focus:border-accent focus:outline-hidden"
                  />
                </div>

                {/* 4. Support Needs */}
                <div className="space-y-2">
                  <label className="text-xs font-bold text-deep-navy uppercase tracking-wider">
                    4. What do you need right now?
                  </label>
                  <div className="space-y-1.5">
                    {SUPPORT_NEEDS.map((need) => (
                      <button
                        key={need}
                        type="button"
                        onClick={() => setSelectedNeed(need)}
                        className={`w-full p-2.5 rounded-xl border text-left text-xs font-bold transition-all flex items-center justify-between ${
                          selectedNeed === need
                            ? "border-accent ring-2 ring-accent/20 bg-accent/5 text-deep-navy"
                            : "border-line bg-white hover:border-slate-300 text-ink-soft"
                        }`}
                      >
                        <span>{need}</span>
                        {selectedNeed === need && (
                          <CheckCircle2 className="w-4 h-4 text-accent" />
                        )}
                      </button>
                    ))}
                  </div>
                </div>

                <button
                  type="submit"
                  className="w-full py-3.5 rounded-xl bg-accent text-on-accent font-bold text-base shadow-button hover:bg-accent-hover transition-all"
                >
                  Save Reflection
                </button>
              </form>
            )}
          </div>
        </div>
      )}

      {/* MODAL 2: Interactive 4-7-8 Breathing Exercise */}
      {showBreathingModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-fadeIn"
          role="dialog"
          aria-modal="true"
          aria-labelledby="breathing-modal-title"
        >
          <div className="card-floating bg-cloudy-white max-w-md w-full p-8 text-center space-y-6">
            <div className="flex justify-between items-center">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-sky-50 border border-sky-100 text-xs font-bold text-sky-deep uppercase tracking-wider">
                <Wind className="w-3.5 h-3.5" />
                <span>4-7-8 Relaxing Breath</span>
              </span>
              <button
                type="button"
                onClick={() => {
                  setShowBreathingModal(false);
                  setIsBreathingActive(false);
                }}
                className="p-2 rounded-xl text-ink-soft hover:bg-slate-100 transition-colors"
                aria-label="Close breathing modal"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-1">
              <h3
                id="breathing-modal-title"
                className="text-2xl font-serif font-bold text-deep-navy"
              >
                Pause & Decompress
              </h3>
              <p className="text-xs text-ink-soft">
                Follow the rhythm to reduce cortisol and reset your nervous system.
              </p>
            </div>

            {/* Pulsing Breathing Visual Orb */}
            <div className="py-6 flex items-center justify-center">
              <div
                className={`relative w-48 h-48 rounded-full flex flex-col items-center justify-center border-4 transition-all duration-1000 ease-in-out ${
                  breathPhase === "Inhale"
                    ? "scale-110 border-sky bg-sky-50/80 shadow-2xl shadow-sky/20"
                    : breathPhase === "Hold"
                    ? "scale-110 border-amber-400 bg-amber-50/80 shadow-2xl shadow-amber-200/30"
                    : "scale-90 border-emerald-400 bg-emerald-50/80 shadow-inner"
                }`}
              >
                <span className="text-3xl font-serif font-bold text-deep-navy">
                  {breathPhase}
                </span>
                <span className="text-2xl font-mono font-bold text-sky-deep mt-1">
                  {breathSeconds}s
                </span>
              </div>
            </div>

            <p className="text-xs text-ink-soft">
              {breathPhase === "Inhale"
                ? "Inhale quietly through your nose (4s)"
                : breathPhase === "Hold"
                ? "Hold your breath gently (7s)"
                : "Exhale completely through your mouth (8s)"}
            </p>

            {/* Controls */}
            <div className="flex justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => setIsBreathingActive((prev) => !prev)}
                className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-accent text-on-accent font-bold text-sm shadow-button hover:bg-accent-hover transition-all"
              >
                {isBreathingActive ? (
                  <>
                    <Pause className="w-4 h-4" /> Pause
                  </>
                ) : (
                  <>
                    <Play className="w-4 h-4" /> Resume
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={() => {
                  setBreathPhase("Inhale");
                  setBreathSeconds(4);
                  setIsBreathingActive(true);
                }}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-100 text-ink font-bold text-sm hover:bg-slate-200 transition-all"
              >
                <RotateCcw className="w-4 h-4" /> Reset
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
