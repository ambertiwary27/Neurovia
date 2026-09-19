"use client";

import React, { useState, useEffect, useRef } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "../ui/dialog";
import { Progress } from "../ui/progress";
import { ListOrdered, Sparkles, ArrowUp, ArrowDown, Check, RefreshCw } from "lucide-react";

type Props = {
  level: number;
  close: () => void;
  save: (score: number, duration: number, raw?: Record<string, unknown>) => Promise<void>;
  language: string;
  t: Record<string, string>;
};

type Routine = {
  id: string;
  title: string;
  icon: string;
  steps: string[];
};

const ROUTINES: Routine[] = [
  {
    id: "tea",
    title: "Making Morning Tea",
    icon: "☕",
    steps: [
      "1. Boil water with crushed ginger & cardamom",
      "2. Add black tea leaves to the boiling water",
      "3. Pour in milk and a spoon of sugar",
      "4. Let the tea simmer until rich and golden",
      "5. Strain the hot tea through a sieve into a cup",
    ],
  },
  {
    id: "teeth",
    title: "Brushing Teeth",
    icon: "🪥",
    steps: [
      "1. Pick up the toothbrush and tube of toothpaste",
      "2. Squeeze a pea-sized amount of paste onto the bristles",
      "3. Brush all teeth gently in small circular motions",
      "4. Spit out foam and rinse mouth with fresh water",
      "5. Rinse the brush clean and place it upright to dry",
    ],
  },
  {
    id: "breakfast",
    title: "Morning Routine",
    icon: "🌅",
    steps: [
      "1. Wake up and gently stretch your arms and legs",
      "2. Wash your face and refresh with cool water",
      "3. Sit down for a warm, nourishing breakfast",
      "4. Take prescribed morning medicines with water",
      "5. Open Neurovia to play your daily brain exercises",
    ],
  },
];

export function RoutineSequencingGame({ level, close, save, language, t }: Props) {
  const [currentRoutine, setCurrentRoutine] = useState<Routine>(ROUTINES[0]);
  const [userSteps, setUserSteps] = useState<string[]>([]);
  const [correctSteps, setCorrectSteps] = useState<string[]>([]);
  const [swapsCount, setSwapsCount] = useState(0);
  const [verified, setVerified] = useState(false);
  const [isAllCorrect, setIsAllCorrect] = useState(false);
  const [phase, setPhase] = useState<"playing" | "result">("playing");
  const [saving, setSaving] = useState(false);

  const gameStartTimeRef = useRef<number>(Date.now());

  useEffect(() => {
    gameStartTimeRef.current = Date.now();
    const routine = ROUTINES[Math.floor(Math.random() * ROUTINES.length)];
    setCurrentRoutine(routine);
    setCorrectSteps(routine.steps);

    // Shuffle steps until not identical to original
    let shuffled = [...routine.steps];
    while (shuffled.every((s, i) => s === routine.steps[i])) {
      shuffled = shuffled.sort(() => Math.random() - 0.5);
    }
    setUserSteps(shuffled);
  }, []);

  const moveStep = (index: number, direction: "up" | "down") => {
    const targetIndex = direction === "up" ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= userSteps.length) return;

    const copy = [...userSteps];
    const temp = copy[index];
    copy[index] = copy[targetIndex];
    copy[targetIndex] = temp;

    setUserSteps(copy);
    setSwapsCount((s) => s + 1);
    setVerified(false);
  };

  const handleVerify = () => {
    const correctMatches = userSteps.filter((s, idx) => s === correctSteps[idx]).length;
    const allRight = correctMatches === correctSteps.length;
    setVerified(true);
    setIsAllCorrect(allRight);

    if (allRight) {
      setTimeout(() => {
        finishGame(correctMatches);
      }, 1000);
    }
  };

  const finishGame = async (correctMatches: number) => {
    setPhase("result");
    setSaving(true);
    const duration = Math.round((Date.now() - gameStartTimeRef.current) / 1000);
    const accuracy = correctSteps.length > 0 ? correctMatches / correctSteps.length : 1;
    const finalScore = Math.max(30, Math.min(100, Math.round(accuracy * 80 + Math.max(0, 20 - swapsCount * 2))));

    try {
      await save(finalScore, duration, {
        accuracy,
        completionTimeMs: duration * 1000,
        swaps_needed: swapsCount,
        correct_positions: correctMatches,
        score: finalScore,
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open onOpenChange={(open) => !open && close()}>
      <DialogContent className="max-w-lg w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-2xl">
        <DialogHeader className="space-y-1 text-center">
          <div className="w-12 h-12 rounded-2xl bg-blue-100 dark:bg-blue-900/60 text-blue-700 dark:text-blue-300 flex items-center justify-center mx-auto mb-2">
            <ListOrdered className="w-6 h-6" />
          </div>
          <DialogTitle className="text-xl font-bold text-slate-900 dark:text-white">
            {t.routineSequencingTitle || "Daily Routine Sequencing"}
          </DialogTitle>
          <DialogDescription className="text-xs text-slate-500 dark:text-slate-400">
            {phase === "playing"
              ? `Arrange the steps of "${currentRoutine.title}" in the proper chronological order using the arrows.`
              : "Executive sequencing task completed."}
          </DialogDescription>
        </DialogHeader>

        {phase === "playing" ? (
          <div className="space-y-4 my-2">
            <div className="flex items-center justify-between text-xs font-semibold text-slate-600 dark:text-slate-300">
              <span className="flex items-center gap-1.5">
                <span className="text-xl">{currentRoutine.icon}</span> {currentRoutine.title}
              </span>
              <span>{swapsCount} moves made</span>
            </div>

            {/* List of draggable / moveable steps */}
            <div className="space-y-2">
              {userSteps.map((step, idx) => {
                const isCorrect = verified && step === correctSteps[idx];
                const isIncorrect = verified && step !== correctSteps[idx];

                return (
                  <div
                    key={step}
                    className={`flex items-center justify-between p-3 rounded-2xl border transition-all ${
                      isCorrect
                        ? "bg-emerald-50 dark:bg-emerald-950/40 border-emerald-400 text-emerald-900 dark:text-emerald-200"
                        : isIncorrect
                        ? "bg-rose-50 dark:bg-rose-950/40 border-rose-300 text-rose-900 dark:text-rose-200"
                        : "bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200"
                    }`}
                  >
                    <span className="text-xs sm:text-sm font-medium pr-2 select-none">
                      {step.replace(/^\d+\.\s*/, "")}
                    </span>

                    <div className="flex items-center gap-1 flex-shrink-0">
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => moveStep(idx, "up")}
                        className="p-1.5 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700 disabled:opacity-30 hover:bg-slate-100"
                        aria-label="Move step up"
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === userSteps.length - 1}
                        onClick={() => moveStep(idx, "down")}
                        className="p-1.5 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700 disabled:opacity-30 hover:bg-slate-100"
                        aria-label="Move step down"
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            {verified && !isAllCorrect && (
              <p className="text-xs text-rose-600 dark:text-rose-400 text-center font-medium">
                Some steps are still in the wrong spot. Keep adjusting!
              </p>
            )}

            <button
              type="button"
              onClick={handleVerify}
              className="w-full py-3 rounded-2xl bg-teal-700 hover:bg-teal-800 text-white font-bold text-sm shadow-md transition"
            >
              Verify Order
            </button>
          </div>
        ) : (
          /* Results */
          <div className="py-6 text-center space-y-4">
            <div className="w-16 h-16 rounded-3xl bg-blue-100 dark:bg-blue-900 text-blue-700 dark:text-blue-300 flex items-center justify-center mx-auto">
              <Sparkles className="w-8 h-8" />
            </div>
            <h3 className="text-2xl font-bold text-slate-900 dark:text-white">
              Routine Perfectly Ordered!
            </h3>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              You sequenced all steps of {currentRoutine.title} in the right chronological order.
            </p>

            <button
              onClick={close}
              disabled={saving}
              className="w-full py-3.5 rounded-2xl bg-teal-700 hover:bg-teal-800 text-white font-bold shadow-lg transition-all"
            >
              {saving ? "Saving..." : (t.continue || "Continue")}
            </button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
