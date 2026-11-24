"use client";

import React, { useState, useEffect, useRef } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "../ui/dialog";
import { Progress } from "../ui/progress";
import { Smile, Sparkles, Check, X, Heart } from "lucide-react";

type Props = {
  level: number;
  close: () => void;
  save: (score: number, duration: number, raw?: Record<string, unknown>) => Promise<void>;
  language: string;
  t: Record<string, string>;
};

type EmotionItem = {
  id: number;
  face: string;
  scenario: string;
  correctEmotion: string;
  options: string[];
};

const EMOTION_ITEMS: EmotionItem[] = [
  {
    id: 1,
    face: "😊",
    scenario: "Receiving a warm hug and fresh homemade sweets from family",
    correctEmotion: "Delighted & Happy",
    options: ["Delighted & Happy", "Confused", "Angry", "Fearful"],
  },
  {
    id: 2,
    face: "😢",
    scenario: "Saying goodbye to a dear lifelong friend who is moving away",
    correctEmotion: "Sad & Tearful",
    options: ["Sad & Tearful", "Excited", "Sleepy", "Jealous"],
  },
  {
    id: 3,
    face: "😠",
    scenario: "Someone cutting in line and being very disrespectful",
    correctEmotion: "Annoyed & Frustrated",
    options: ["Annoyed & Frustrated", "Grateful", "Relaxed", "Bored"],
  },
  {
    id: 4,
    face: "😮",
    scenario: "Walking into a surprise birthday celebration with all friends gathered",
    correctEmotion: "Surprised & Astonished",
    options: ["Surprised & Astonished", "Upset", "Tired", "Proud"],
  },
  {
    id: 5,
    face: "🥰",
    scenario: "Looking at cherished wedding and childhood family photo albums",
    correctEmotion: "Loved & Nostalgic",
    options: ["Loved & Nostalgic", "Anxious", "Impatient", "Frightened"],
  },
  {
    id: 6,
    face: "🤢",
    scenario: "Opening a carton of milk and realizing it has gone bad",
    correctEmotion: "Disgusted",
    options: ["Disgusted", "Hopeful", "Amused", "Hungry"],
  },
];

export function EmotionRecognitionGame({ level, close, save, language, t }: Props) {
  const [items, setItems] = useState<EmotionItem[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState<string | null>(null);
  const [phase, setPhase] = useState<"question" | "feedback" | "result">("question");
  const [correctCount, setCorrectCount] = useState(0);
  const [reactionTimes, setReactionTimes] = useState<number[]>([]);
  const [saving, setSaving] = useState(false);

  const questionStartTimeRef = useRef<number>(Date.now());
  const gameStartTimeRef = useRef<number>(Date.now());

  useEffect(() => {
    gameStartTimeRef.current = Date.now();
    const shuffled = [...EMOTION_ITEMS].sort(() => Math.random() - 0.5).slice(0, 5);
    setItems(shuffled);
    questionStartTimeRef.current = Date.now();
  }, []);

  const handleSelect = (option: string) => {
    if (phase !== "question" || selectedOption !== null) return;

    const reaction = Date.now() - questionStartTimeRef.current;
    setReactionTimes((prev) => [...prev, reaction]);
    setSelectedOption(option);

    const currentItem = items[currentIndex];
    const isCorrect = option === currentItem.correctEmotion;

    if (isCorrect) {
      setCorrectCount((c) => c + 1);
    }

    setPhase("feedback");

    setTimeout(() => {
      if (currentIndex + 1 < items.length) {
        setCurrentIndex((i) => i + 1);
        setSelectedOption(null);
        setPhase("question");
        questionStartTimeRef.current = Date.now();
      } else {
        finishGame(isCorrect ? correctCount + 1 : correctCount);
      }
    }, 1200);
  };

  const finishGame = async (finalCorrect: number) => {
    setPhase("result");
    setSaving(true);
    const duration = Math.round((Date.now() - gameStartTimeRef.current) / 1000);
    const accuracy = items.length > 0 ? finalCorrect / items.length : 1;
    const avgReaction =
      reactionTimes.length > 0
        ? Math.round(reactionTimes.reduce((a, b) => a + b, 0) / reactionTimes.length)
        : 750;

    const finalScore = Math.max(30, Math.min(100, Math.round(accuracy * 100)));

    try {
      await save(finalScore, duration, {
        accuracy,
        reactionTimeMs: avgReaction,
        averageReactionTimeMs: avgReaction,
        correctAnswers: finalCorrect,
        incorrectAnswers: items.length - finalCorrect,
        score: finalScore,
        emotions_correct: finalCorrect,
      });
    } finally {
      setSaving(false);
    }
  };

  const currentItem = items[currentIndex];

  return (
    <Dialog open onOpenChange={(open) => !open && close()}>
      <DialogContent className="max-w-md w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-2xl">
        <DialogHeader className="space-y-1 text-center">
          <div className="w-12 h-12 rounded-2xl bg-rose-100 dark:bg-rose-900/60 text-rose-700 dark:text-rose-300 flex items-center justify-center mx-auto mb-2">
            <Smile className="w-6 h-6" />
          </div>
          <DialogTitle className="text-xl font-bold text-slate-900 dark:text-white">
            {t.emotionRecognitionTitle || "Emotion & Expression Reading"}
          </DialogTitle>
          <DialogDescription className="text-xs text-slate-500 dark:text-slate-400">
            {phase === "question" || phase === "feedback"
              ? "Read the expression and scenario. What emotion best matches?"
              : "Social cognition exercise completed."}
          </DialogDescription>
        </DialogHeader>

        {phase !== "result" && currentItem ? (
          <div className="space-y-4 my-2 text-center">
            <div className="flex justify-between items-center text-xs text-slate-500 font-semibold">
              <span>Question {currentIndex + 1} of {items.length}</span>
              <span>Score: {correctCount} correct</span>
            </div>
            <Progress value={((currentIndex + 1) / items.length) * 100} className="h-2" />

            {/* Expression Emoji & Scenario */}
            <div className="p-4 bg-slate-50 dark:bg-slate-800/50 rounded-2xl border border-slate-200 dark:border-slate-700">
              <div className="text-6xl mb-2 select-none animate-in zoom-in-50 duration-200">
                {currentItem.face}
              </div>
              <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                &ldquo;{currentItem.scenario}&rdquo;
              </p>
            </div>

            {/* 4 Choices */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {currentItem.options.map((opt) => {
                const isSelected = selectedOption === opt;
                const isTarget = opt === currentItem.correctEmotion;

                let btnClass = "bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100 hover:border-rose-400";
                if (phase === "feedback") {
                  if (isTarget) {
                    btnClass = "bg-emerald-50 border-emerald-500 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 font-bold ring-2 ring-emerald-400";
                  } else if (isSelected) {
                    btnClass = "bg-rose-50 border-rose-500 text-rose-800 dark:bg-rose-950 dark:text-rose-300";
                  }
                }

                return (
                  <button
                    key={opt}
                    type="button"
                    disabled={phase === "feedback"}
                    onClick={() => handleSelect(opt)}
                    className={`py-3 px-4 rounded-2xl border text-xs sm:text-sm font-semibold transition-all shadow-sm ${btnClass}`}
                  >
                    {opt}
                  </button>
                );
              })}
            </div>
          </div>
        ) : (
          /* Results */
          <div className="py-6 text-center space-y-4">
            <div className="w-16 h-16 rounded-3xl bg-rose-100 dark:bg-rose-900 text-rose-700 dark:text-rose-300 flex items-center justify-center mx-auto">
              <Sparkles className="w-8 h-8" />
            </div>
            <h3 className="text-2xl font-bold text-slate-900 dark:text-white">
              Empathy & Expression Reading Completed!
            </h3>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              You recognized {correctCount} out of {items.length} social emotional cues accurately.
            </p>

            <button
              onClick={close}
              disabled={saving}
              className="w-full py-3.5 rounded-2xl bg-rose-600 hover:bg-rose-700 text-white font-bold shadow-lg transition-all"
            >
              {saving ? "Saving..." : (t.continue || "Continue")}
            </button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
