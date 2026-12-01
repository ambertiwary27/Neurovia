"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "../ui/dialog";
import { Progress } from "../ui/progress";
import { Mic, MicOff, Plus, Clock, AlertCircle } from "lucide-react";
import { createSpeechRecognizer } from "../../voice";
import { useTranslation, LOCALE_BY_LANGUAGE } from "@/lib/i18n";

type Props = {
  level: number;
  close: () => void;
  save: (score: number, duration: number, raw?: Record<string, unknown>) => Promise<void>;
  language: string;
  t: Record<string, string>;
};

const CATEGORY_ICONS = ["🍎", "🐘", "🍳", "👔"];

type VoiceState = "idle" | "listening" | "processing" | "error";

export function CategoryChallengeGame({ level, close, save }: Props) {
  const { lang, dict, interpolate } = useTranslation();
  const cc = dict.games.categoryChallenge;
  const sh = dict.games.shared;
  const [catIndex] = useState(() => (Math.max(1, level) - 1) % CATEGORY_ICONS.length);
  const category = {
    ...(cc.categories[catIndex] || cc.categories[0]),
    icon: CATEGORY_ICONS[catIndex] || "🍎",
  };

  const [phase, setPhase] = useState<"ready" | "active" | "result">("ready");
  const [timeLeft, setTimeLeft] = useState(30);
  const [currentWord, setCurrentWord] = useState("");
  const [words, setWords] = useState<string[]>([]);
  const [duplicates, setDuplicates] = useState(0);
  const [voiceState, setVoiceState] = useState<VoiceState>("idle");
  const [voiceError, setVoiceError] = useState<string | null>(null);

  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const recognizerRef = useRef<any>(null);
  const processedTokensRef = useRef<Set<string>>(new Set());

  const addWord = useCallback((w: string) => {
    const clean = w.trim().toLowerCase().replace(/[.,/#!$%^&*;:{}=\-_`~()]/g, "");
    if (!clean || clean.length < 2) return;

    setWords((prev) => {
      if (prev.includes(clean)) {
        setDuplicates((d) => d + 1);
        return prev;
      }
      return [...prev, clean];
    });
    setCurrentWord("");
  }, []);

  const stopRecognizer = async () => {
    if (recognizerRef.current) {
      try {
        await recognizerRef.current.stop();
      } catch {
        // ignore
      }
      try {
        if (typeof recognizerRef.current.destroy === "function") {
          await recognizerRef.current.destroy();
        }
      } catch {
        // ignore
      }
      recognizerRef.current = null;
    }
  };

  // Timer countdown
  useEffect(() => {
    if (phase === "active") {
      timerRef.current = setInterval(() => {
        setTimeLeft((prev) => {
          if (prev <= 1) {
            if (timerRef.current) clearInterval(timerRef.current);
            stopRecognizer();
            setVoiceState("idle");
            setPhase("result");
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [phase]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
      stopRecognizer();
    };
  }, []);

  const handleVoiceToggle = async () => {
    if (voiceState === "listening" || voiceState === "processing") {
      await stopRecognizer();
      setVoiceState("idle");
      return;
    }

    setVoiceError(null);
    try {
      const locale = LOCALE_BY_LANGUAGE[lang] || "en-IN";
      const recognizer = await createSpeechRecognizer("browser", locale);

      recognizer.onTranscript((result: { text: string; final?: boolean }) => {
        if (!result.text) return;
        // Only ingest words on final recognition or completed clean tokens to prevent partial syllable repeats
        if (result.final) {
          const tokens = result.text.split(/\s+/);
          tokens.forEach((tok: string) => {
            const cleanTok = tok.trim().toLowerCase();
            if (cleanTok && !processedTokensRef.current.has(cleanTok)) {
              processedTokensRef.current.add(cleanTok);
              addWord(cleanTok);
            }
          });
        }
      });

      recognizer.onError((err: { message?: string }) => {
        setVoiceState("error");
        setVoiceError(err?.message || sh.micPaused);
      });

      recognizerRef.current = recognizer;
      await recognizer.start();
      setVoiceState("listening");
    } catch (err: any) {
      setVoiceState("error");
      setVoiceError(err?.message || sh.micUnavailable);
    }
  };

  // Evaluate validity against category word bank
  const validCount = words.filter((w) =>
    category.validList.some((v) => w.includes(v.toLowerCase()) || v.toLowerCase().includes(w))
  ).length;

  // 6 valid words in 30s is benchmark score 80
  const score = Math.max(30, Math.min(100, Math.round((validCount / 6) * 80 + Math.min(20, words.length * 2))));

  return (
    <Dialog open onOpenChange={(v) => !v && close()}>
      <DialogContent className="game-dialog advanced-game max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <span>{category.icon}</span> {cc.title}
          </DialogTitle>
          <DialogDescription>
            {phase === "result"
              ? cc.doneDesc
              : `${category.name} · ${sh.levelPrefix} ${level}`}
          </DialogDescription>
        </DialogHeader>

        {phase === "ready" && (
          <div className="text-center py-6 space-y-4">
            <div className="w-20 h-20 rounded-3xl bg-amber-50 text-amber-600 border border-amber-200 flex items-center justify-center mx-auto text-4xl shadow-sm">
              {category.icon}
            </div>
            <h3 className="text-xl font-bold text-slate-800">{category.name}</h3>
            <p className="text-slate-600 text-sm max-w-sm mx-auto">
              {category.prompt}. {cc.readySuffix}
            </p>
            <button
              type="button"
              onClick={() => setPhase("active")}
              className="px-6 py-3.5 rounded-2xl bg-amber-500 hover:bg-amber-600 active:bg-amber-700 text-white font-bold shadow-md transition text-base"
            >
              {cc.startBtn}
            </button>
          </div>
        )}

        {phase === "active" && (
          <div className="space-y-4 py-2">
            <div className="flex items-center justify-between px-2">
              <span className="flex items-center gap-1.5 font-bold text-slate-700">
                <Clock className="w-5 h-5 text-amber-500 animate-spin" /> {interpolate(cc.secondsRemaining, { seconds: timeLeft })}
              </span>
              <span className="text-sm font-semibold text-slate-600">
                {words.length} {cc.itemsLogged}
              </span>
            </div>

            <Progress value={((30 - timeLeft) / 30) * 100} />

            {/* Voice Status Indicator */}
            {voiceState === "listening" && (
              <div className="p-2.5 bg-rose-50 border border-rose-200 text-rose-800 rounded-xl flex items-center justify-center gap-2 text-xs font-semibold animate-pulse">
                <span className="w-2.5 h-2.5 rounded-full bg-rose-500 animate-ping" />
                {cc.listeningMsg}
              </div>
            )}

            {voiceError && (
              <div className="p-2.5 bg-amber-50 border border-amber-200 text-amber-900 rounded-xl flex items-center gap-2 text-xs">
                <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
                <span>{voiceError}</span>
              </div>
            )}

            {/* Chips of added words */}
            <div className="min-h-24 p-3 bg-slate-50 border border-[var(--card-border)] rounded-2xl flex flex-wrap gap-2 items-start content-start overflow-y-auto max-h-36">
              {words.length === 0 ? (
                <span className="text-xs text-slate-400 m-auto">
                  {cc.placeholderList}
                </span>
              ) : (
                words.map((w, i) => (
                  <span
                    key={i}
                    className="px-3 py-1 bg-white border border-[var(--card-border)] rounded-full text-xs font-semibold text-slate-700 shadow-xs"
                  >
                    {w}
                  </span>
                ))
              )}
            </div>

            {/* Input Form */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                addWord(currentWord);
              }}
              className="flex gap-2"
            >
              <input
                type="text"
                value={currentWord}
                onChange={(e) => setCurrentWord(e.target.value)}
                placeholder={cc.typePlaceholder}
                className="flex-1 px-4 py-2.5 border border-[var(--card-border)] rounded-xl text-sm outline-none focus:border-amber-500"
                autoComplete="off"
              />

              <button
                type="button"
                onClick={handleVoiceToggle}
                className={`w-11 h-11 rounded-xl flex items-center justify-center text-white transition shadow shrink-0 active:scale-95 ${
                  voiceState === "listening"
                    ? "bg-rose-500 ring-4 ring-rose-200 animate-pulse"
                    : "bg-amber-500 hover:bg-amber-600"
                }`}
                aria-label={voiceState === "listening" ? sh.stopListening : cc.speakItem}
                title={voiceState === "listening" ? sh.stopListening : cc.speakItem}
              >
                {voiceState === "listening" ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
              </button>

              <button
                type="submit"
                disabled={!currentWord.trim()}
                className="px-4 h-11 rounded-xl bg-slate-800 hover:bg-slate-900 text-white font-semibold text-sm disabled:opacity-40 transition flex items-center gap-1.5 shrink-0 active:scale-95"
              >
                <Plus className="w-4 h-4" /> {sh.addBtn}
              </button>
            </form>
          </div>
        )}

        {phase === "result" && (
          <div className="text-center py-6 space-y-4">
            <div className="w-16 h-16 rounded-full bg-amber-100 text-amber-600 flex items-center justify-center mx-auto text-3xl">
              {category.icon}
            </div>
            <h3 className="text-xl font-bold text-slate-800">{cc.completeTitle}</h3>
            <div className="text-4xl font-extrabold text-amber-600">{score}/100</div>
            <p className="text-sm text-slate-600">
              {words.length} {cc.wordsNamedSuffix} · {validCount} {cc.verifiedSuffix}
            </p>
            <button
              type="button"
              onClick={() =>
                save(score, 30, {
                  uniqueWordsCount: words.length,
                  validWordsCount: validCount,
                  duplicateWordsCount: duplicates,
                  category: category.name,
                })
              }
              className="w-full py-3.5 rounded-xl bg-amber-500 text-white font-semibold hover:bg-amber-600 shadow-md transition active:scale-95"
            >
              {sh.saveContinue}
            </button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
