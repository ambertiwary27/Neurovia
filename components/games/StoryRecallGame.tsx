"use client";

import React, { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "../ui/dialog";
import { Progress } from "../ui/progress";
import { Volume2 } from "lucide-react";
import { getSpeechSynthesizer } from "../../voice";
import { useTranslation, LOCALE_BY_LANGUAGE } from "@/lib/i18n";

type Props = {
  level: number;
  close: () => void;
  save: (score: number, duration: number, raw?: Record<string, unknown>) => Promise<void>;
  language: string;
  t: Record<string, string>;
};

export function StoryRecallGame({ close, save }: Props) {
  const { lang, dict, interpolate } = useTranslation();
  const sr = dict.games.storyRecall;
  const sh = dict.games.shared;
  const [storyIdx] = useState(() => Math.floor(Math.random() * sr.stories.length));
  const story = sr.stories[storyIdx] || sr.stories[0];
  const [phase, setPhase] = useState<"read" | "questions" | "result">("read");
  const [qIndex, setQIndex] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [selectedOpt, setSelectedOpt] = useState<string | null>(null);
  const [startedAt] = useState(Date.now());

  const handleReadAloud = () => {
    try {
      const synth = getSpeechSynthesizer();
      synth.speak(story.text, { locale: LOCALE_BY_LANGUAGE[lang] || "en-IN" });
    } catch {
      // Fallback
    }
  };

  const handleOptionClick = (opt: string) => {
    if (selectedOpt) return;
    setSelectedOpt(opt);

    const isCorrect = opt === story.questions[qIndex].correct;
    if (isCorrect) setCorrectCount((c) => c + 1);

    setTimeout(() => {
      setSelectedOpt(null);
      if (qIndex + 1 >= story.questions.length) {
        setPhase("result");
      } else {
        setQIndex((i) => i + 1);
      }
    }, 600);
  };

  const duration = Math.max(1, Math.round((Date.now() - startedAt) / 1000));
  const score = Math.round((correctCount / story.questions.length) * 100);

  return (
    <Dialog open onOpenChange={(v) => !v && close()}>
      <DialogContent className="game-dialog advanced-game max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <span>📖</span> {sr.title}
          </DialogTitle>
          <DialogDescription>
            {phase === "result"
              ? sr.doneDesc
              : phase === "read"
              ? sr.readDesc
              : interpolate(sh.roundOf, { round: qIndex + 1, total: story.questions.length })}
          </DialogDescription>
        </DialogHeader>

        {phase === "read" && (
          <div className="space-y-4 py-2">
            <div className="p-5 bg-amber-50/70 border border-amber-200/80 rounded-2xl space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-amber-800 uppercase tracking-wider">
                  {story.title}
                </span>
                <button
                  type="button"
                  onClick={handleReadAloud}
                  className="p-2 rounded-xl bg-white border border-amber-200 text-amber-700 hover:bg-amber-100/50 flex items-center gap-1.5 text-xs font-semibold shadow-xs"
                >
                  <Volume2 className="w-4 h-4" /> {sr.readAloudBtn}
                </button>
              </div>
              <p className="text-slate-800 text-base leading-relaxed font-serif">
                {story.text}
              </p>
            </div>

            <button
              type="button"
              onClick={() => setPhase("questions")}
              className="w-full py-3.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-sm shadow transition"
            >
              {sr.readyQuestionsBtn}
            </button>
          </div>
        )}

        {phase === "questions" && (
          <div className="space-y-4 py-2">
            <Progress value={(qIndex / story.questions.length) * 100} />

            <div className="p-4 bg-slate-50 border border-[var(--card-border)] rounded-2xl">
              <p className="font-bold text-slate-800 text-base">
                {story.questions[qIndex].q}
              </p>
            </div>

            <div className="grid gap-2.5">
              {story.questions[qIndex].options.map((opt) => (
                <button
                  key={opt}
                  type="button"
                  onClick={() => handleOptionClick(opt)}
                  className={`p-3.5 text-left rounded-xl border text-sm font-medium transition ${
                    selectedOpt === opt
                      ? opt === story.questions[qIndex].correct
                        ? "bg-emerald-50 border-emerald-500 text-emerald-800"
                        : "bg-rose-50 border-rose-500 text-rose-800"
                      : "bg-white border-[var(--card-border)] hover:border-indigo-400 hover:bg-slate-50 text-slate-700"
                  }`}
                >
                  {opt}
                </button>
              ))}
            </div>
          </div>
        )}

        {phase === "result" && (
          <div className="text-center py-6 space-y-4">
            <div className="w-16 h-16 rounded-full bg-indigo-100 text-indigo-600 flex items-center justify-center mx-auto text-3xl">
              📖
            </div>
            <h3 className="text-xl font-bold text-slate-800">{sr.completeTitle}</h3>
            <div className="text-4xl font-extrabold text-indigo-600">{score}/100</div>
            <p className="text-sm text-slate-600">
              {correctCount} {sh.outOf} {story.questions.length} · {sr.completeSuffix}
            </p>
            <button
              type="button"
              onClick={() =>
                save(score, duration, {
                  accuracy: correctCount / story.questions.length,
                  correctAnswers: correctCount,
                  totalQuestions: story.questions.length,
                })
              }
              className="w-full py-3 rounded-xl bg-indigo-600 text-white font-semibold hover:bg-indigo-700 transition"
            >
              {sh.saveContinue}
            </button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
