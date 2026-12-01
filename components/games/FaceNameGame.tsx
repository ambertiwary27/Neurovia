"use client";

import React, { useState, useEffect, useRef } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "../ui/dialog";
import { Progress } from "../ui/progress";
import { Users, Sparkles, Clock } from "lucide-react";
import { useTranslation } from "@/lib/i18n";

type Props = {
  level: number;
  close: () => void;
  save: (score: number, duration: number, raw?: Record<string, unknown>) => Promise<void>;
  language: string;
  t: Record<string, string>;
};

type Person = {
  id: number;
  name: string;
  relation: string;
  avatar: string;
  bg: string;
};

const PEOPLE_DATABASE: Person[] = [
  { id: 1, name: "Sunita", relation: "Friend", avatar: "👵", bg: "bg-amber-100 dark:bg-amber-950/50" },
  { id: 2, name: "Ramesh", relation: "Neighbor", avatar: "👴", bg: "bg-blue-100 dark:bg-blue-950/50" },
  { id: 3, name: "Kavita", relation: "Doctor", avatar: "👩‍⚕️", bg: "bg-teal-100 dark:bg-teal-950/50" },
  { id: 4, name: "Vikram", relation: "Nephew", avatar: "👨", bg: "bg-emerald-100 dark:bg-emerald-950/50" },
  { id: 5, name: "Preeti", relation: "Granddaughter", avatar: "👧", bg: "bg-rose-100 dark:bg-rose-950/50" },
  { id: 6, name: "Aarav", relation: "Grandson", avatar: "👦", bg: "bg-indigo-100 dark:bg-indigo-950/50" },
  { id: 7, name: "Dev", relation: "Driver", avatar: "🧔", bg: "bg-purple-100 dark:bg-purple-950/50" },
  { id: 8, name: "Meera", relation: "Caregiver", avatar: "👩", bg: "bg-pink-100 dark:bg-pink-950/50" },
];

export function FaceNameGame({ level, close, save }: Props) {
  const { dict, interpolate } = useTranslation();
  const fn = dict.games.faceName;
  const sh = dict.games.shared;
  const getRelationLabel = (rel: string) => fn.relations[rel] || rel;
  const [phase, setPhase] = useState<"study" | "recall" | "feedback" | "result">("study");
  const pairCount = level >= 15 ? 4 : 3;

  const [currentPairSet, setCurrentPairSet] = useState<Person[]>([]);
  const [recallIndex, setRecallIndex] = useState(0);
  const [options, setOptions] = useState<string[]>([]);
  const [selectedAnswer, setSelectedAnswer] = useState<string | null>(null);
  const [isCorrect, setIsCorrect] = useState<boolean | null>(null);

  const [studyTimer, setStudyTimer] = useState(8);
  const [correctCount, setCorrectCount] = useState(0);
  const [totalQuestions, setTotalQuestions] = useState(0);
  const [reactionTimes, setReactionTimes] = useState<number[]>([]);
  const [saving, setSaving] = useState(false);

  const recallStartTimeRef = useRef<number>(0);
  const gameStartTimeRef = useRef<number>(Date.now());

  // Setup game with randomized distinct people
  useEffect(() => {
    gameStartTimeRef.current = Date.now();
    const shuffled = [...PEOPLE_DATABASE].sort(() => Math.random() - 0.5).slice(0, pairCount);
    setCurrentPairSet(shuffled);
    setTotalQuestions(shuffled.length);
  }, [pairCount]);

  // Study timer countdown
  useEffect(() => {
    if (phase !== "study") return;
    if (studyTimer <= 0) {
      setPhase("recall");
      setupRecallQuestion(0, currentPairSet);
      return;
    }
    const timer = setTimeout(() => {
      setStudyTimer((s) => s - 1);
    }, 1000);
    return () => clearTimeout(timer);
  }, [phase, studyTimer, currentPairSet]);

  const setupRecallQuestion = (idx: number, pairSet: Person[]) => {
    const target = pairSet[idx];
    if (!target) return;

    // Generate 4 candidate names: 1 correct + 3 distractors
    const otherNames = PEOPLE_DATABASE.filter((p) => p.name !== target.name).map((p) => p.name);
    const shuffledOthers = otherNames.sort(() => Math.random() - 0.5).slice(0, 3);
    const candidateOptions = [...shuffledOthers, target.name].sort(() => Math.random() - 0.5);

    setRecallIndex(idx);
    setOptions(candidateOptions);
    setSelectedAnswer(null);
    setIsCorrect(null);
    setPhase("recall");
    recallStartTimeRef.current = Date.now();
  };

  const handleSelectName = (name: string) => {
    if (phase !== "recall" || selectedAnswer !== null) return;

    const reaction = Date.now() - recallStartTimeRef.current;
    setReactionTimes((prev) => [...prev, reaction]);

    const target = currentPairSet[recallIndex];
    const correct = name === target.name;

    setSelectedAnswer(name);
    setIsCorrect(correct);
    if (correct) {
      setCorrectCount((c) => c + 1);
    }

    setPhase("feedback");

    setTimeout(() => {
      if (recallIndex + 1 < currentPairSet.length) {
        setupRecallQuestion(recallIndex + 1, currentPairSet);
      } else {
        finishGame(correct ? correctCount + 1 : correctCount);
      }
    }, 1200);
  };

  const finishGame = async (finalCorrect: number) => {
    setPhase("result");
    setSaving(true);
    const duration = Math.round((Date.now() - gameStartTimeRef.current) / 1000);
    const accuracy = totalQuestions > 0 ? finalCorrect / totalQuestions : 0.5;
    const avgReaction =
      reactionTimes.length > 0
        ? Math.round(reactionTimes.reduce((a, b) => a + b, 0) / reactionTimes.length)
        : 800;

    const finalScore = Math.max(25, Math.min(100, Math.round(accuracy * 100)));

    try {
      await save(finalScore, duration, {
        accuracy,
        reactionTimeMs: avgReaction,
        averageReactionTimeMs: avgReaction,
        correctAnswers: finalCorrect,
        incorrectAnswers: totalQuestions - finalCorrect,
        score: finalScore,
        pairs_correct: finalCorrect,
        attempts: totalQuestions,
      });
    } finally {
      setSaving(false);
    }
  };

  const currentPerson = currentPairSet[recallIndex];

  return (
    <Dialog open onOpenChange={(open) => !open && close()}>
      <DialogContent className="max-w-md w-full bg-white dark:bg-slate-900 border border-[var(--card-border)] dark:border-slate-800 rounded-3xl p-6 shadow-2xl">
        <DialogHeader className="space-y-1 text-center">
          <div className="w-12 h-12 rounded-2xl bg-indigo-100 dark:bg-indigo-900/60 text-indigo-700 dark:text-indigo-300 flex items-center justify-center mx-auto mb-2">
            <Users className="w-6 h-6" />
          </div>
          <DialogTitle className="text-xl font-bold text-slate-900 dark:text-white">
            {fn.title}
          </DialogTitle>
          <DialogDescription className="text-xs text-slate-500 dark:text-slate-400">
            {phase === "study"
              ? fn.studyDesc
              : phase === "recall" || phase === "feedback"
              ? fn.recallDesc
              : fn.doneDesc}
          </DialogDescription>
        </DialogHeader>

        {/* Phase: Study */}
        {phase === "study" && (
          <div className="space-y-6 my-4">
            <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
              <span className="flex items-center gap-1.5 text-amber-600 font-bold">
                <Clock className="w-4 h-4 animate-spin" /> {studyTimer} {dict.common.seconds}
              </span>
              <span>{currentPairSet.length}</span>
            </div>
            <Progress value={(studyTimer / 8) * 100} className="h-2 bg-slate-100 dark:bg-slate-800" />

            <div className={`grid ${pairCount > 3 ? "grid-cols-2" : "grid-cols-3"} gap-3 pt-2`}>
              {currentPairSet.map((person) => (
                <div
                  key={person.id}
                  className={`p-4 rounded-2xl border border-[var(--card-border)] dark:border-slate-800 text-center ${person.bg} shadow-sm`}
                >
                  <div className="text-5xl mb-2 select-none">{person.avatar}</div>
                  <div className="font-extrabold text-base text-slate-900 dark:text-white">{person.name}</div>
                  <div className="text-xs text-slate-500 font-medium">{getRelationLabel(person.relation)}</div>
                </div>
              ))}
            </div>

            <button
              onClick={() => {
                setStudyTimer(0);
              }}
              className="w-full py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
            >
              {sh.continueBtn} →
            </button>
          </div>
        )}

        {/* Phase: Recall & Feedback */}
        {(phase === "recall" || phase === "feedback") && currentPerson && (
          <div className="space-y-6 my-4 text-center">
            <div className="flex justify-between items-center text-xs text-slate-500 font-semibold">
              <span>{interpolate(sh.roundOf, { round: recallIndex + 1, total: currentPairSet.length })}</span>
              <span>{sh.score}: {correctCount}</span>
            </div>
            <Progress value={((recallIndex + 1) / currentPairSet.length) * 100} className="h-2" />

            {/* Target Face */}
            <div className="py-2">
              <div
                className={`w-28 h-28 mx-auto rounded-3xl flex items-center justify-center text-6xl shadow-md border border-[var(--card-border)] dark:border-slate-700 ${currentPerson.bg}`}
              >
                {currentPerson.avatar}
              </div>
              <div className="text-xs text-slate-400 mt-2 font-medium">{fn.whoIsThis} ({getRelationLabel(currentPerson.relation)})</div>
            </div>

            {/* Multiple Choice Names */}
            <div className="grid grid-cols-2 gap-2.5">
              {options.map((opt) => {
                const isSelected = selectedAnswer === opt;
                const isTarget = opt === currentPerson.name;
                let btnClass = "bg-slate-50 dark:bg-slate-800/80 border-[var(--card-border)] dark:border-slate-700 text-slate-800 dark:text-slate-100 hover:border-indigo-400";

                if (phase === "feedback") {
                  if (isTarget) {
                    btnClass = "bg-emerald-50 border-emerald-500 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 font-bold ring-2 ring-emerald-400";
                  } else if (isSelected && !isCorrect) {
                    btnClass = "bg-rose-50 border-rose-500 text-rose-800 dark:bg-rose-950 dark:text-rose-300";
                  }
                }

                return (
                  <button
                    key={opt}
                    type="button"
                    disabled={phase === "feedback"}
                    onClick={() => handleSelectName(opt)}
                    className={`py-3.5 px-4 rounded-2xl border text-sm font-semibold transition-all shadow-sm ${btnClass}`}
                  >
                    {opt}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Phase: Results */}
        {phase === "result" && (
          <div className="py-6 text-center space-y-4">
            <div className="w-16 h-16 rounded-3xl bg-indigo-100 dark:bg-indigo-900 text-indigo-700 dark:text-indigo-300 flex items-center justify-center mx-auto">
              <Sparkles className="w-8 h-8" />
            </div>
            <h3 className="text-2xl font-bold text-slate-900 dark:text-white">
              {sh.sessionComplete}
            </h3>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              {interpolate(fn.completeDesc, { count: correctCount, total: totalQuestions })}
            </p>

            <div className="p-4 bg-slate-50 dark:bg-slate-800/50 rounded-2xl flex justify-around text-center text-sm font-semibold">
              <div>
                <div className="text-xs text-slate-400">{sh.accuracy}</div>
                <div className="text-lg text-indigo-600 font-black">
                  {Math.round((correctCount / totalQuestions) * 100)}%
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-400">{sh.score}</div>
                <div className="text-lg text-slate-800 dark:text-slate-200 font-black">
                  {Math.round((correctCount / totalQuestions) * 100)}/100
                </div>
              </div>
            </div>

            <button
              onClick={close}
              disabled={saving}
              className="w-full py-3.5 rounded-2xl bg-indigo-700 hover:bg-indigo-800 text-white font-bold shadow-lg transition-all"
            >
              {saving ? sh.savingSession : sh.continueBtn}
            </button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
