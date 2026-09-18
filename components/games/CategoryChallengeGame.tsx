"use client";

import React, { useState, useEffect, useRef } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "../ui/dialog";
import { Progress } from "../ui/progress";
import { Mic, MicOff, Plus, Clock, Sparkles } from "lucide-react";
import { createSpeechRecognizer } from "../../voice";

type Props = {
  level: number;
  close: () => void;
  save: (score: number, duration: number, raw?: Record<string, unknown>) => Promise<void>;
  language: string;
  t: Record<string, string>;
};

const CATEGORIES = [
  {
    name: "Fruits",
    icon: "🍎",
    prompt: "Name as many fruits as you can in 30 seconds",
    validList: ["apple", "banana", "mango", "orange", "grape", "grapes", "papaya", "guava", "watermelon", "pineapple", "strawberry", "pear", "peach", "pomegranate", "lemon", "lime", "chikoo", "lychee", "seb", "aam", "kela"],
  },
  {
    name: "Animals",
    icon: "🐘",
    prompt: "Name as many animals as you can in 30 seconds",
    validList: ["dog", "cat", "elephant", "cow", "horse", "lion", "tiger", "goat", "sheep", "monkey", "deer", "rabbit", "bear", "camel", "fox", "kutta", "billi", "haathi", "gai", "sher"],
  },
  {
    name: "Kitchen Items",
    icon: "🍳",
    prompt: "Name things found in a kitchen in 30 seconds",
    validList: ["spoon", "fork", "plate", "cup", "knife", "pan", "pot", "stove", "refrigerator", "fridge", "bowl", "glass", "kadhai", "tawa", "belan", "chimta", "masala"],
  },
];

export function CategoryChallengeGame({ level, close, save, language, t }: Props) {
  const category = CATEGORIES[Math.floor(Math.random() * CATEGORIES.length)];

  const [phase, setPhase] = useState<"ready" | "active" | "result">("ready");
  const [timeLeft, setTimeLeft] = useState(30);
  const [currentWord, setCurrentWord] = useState("");
  const [words, setWords] = useState<string[]>([]);
  const [duplicates, setDuplicates] = useState(0);
  const [isListening, setIsListening] = useState(false);

  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const recognizerRef = useRef<any>(null);

  useEffect(() => {
    if (phase === "active") {
      timerRef.current = setInterval(() => {
        setTimeLeft((prev) => {
          if (prev <= 1) {
            if (timerRef.current) clearInterval(timerRef.current);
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

  const addWord = (w: string) => {
    const clean = w.trim().toLowerCase();
    if (!clean) return;

    if (words.includes(clean)) {
      setDuplicates((d) => d + 1);
      setCurrentWord("");
      return;
    }

    setWords((prev) => [...prev, clean]);
    setCurrentWord("");
  };

  const handleVoiceToggle = async () => {
    if (isListening) {
      if (recognizerRef.current) {
        await recognizerRef.current.stop();
      }
      setIsListening(false);
      return;
    }

    try {
      const locale = language === "hi" ? "hi-IN" : "en-IN";
      const recognizer = await createSpeechRecognizer("browser", locale);
      recognizer.onTranscript((result: { text: string }) => {
        const tokens = result.text.split(/\s+/);
        tokens.forEach((tok: string) => addWord(tok));
      });
      recognizer.onError(() => setIsListening(false));
      recognizerRef.current = recognizer;
      await recognizer.start();
      setIsListening(true);
    } catch {
      setIsListening(false);
    }
  };

  // Evaluate validity
  const validCount = words.filter((w) =>
    category.validList.some((v) => w.includes(v) || v.includes(w))
  ).length;

  // 6 valid words in 30s is benchmark score 80
  const score = Math.max(30, Math.min(100, Math.round((validCount / 6) * 80 + Math.min(20, words.length * 2))));

  return (
    <Dialog open onOpenChange={(v) => !v && close()}>
      <DialogContent className="game-dialog advanced-game max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <span>{category.icon}</span> Category Challenge
          </DialogTitle>
          <DialogDescription>
            {phase === "result"
              ? "Verbal fluency challenge complete"
              : `${category.name} · Level ${level}`}
          </DialogDescription>
        </DialogHeader>

        {phase === "ready" && (
          <div className="text-center py-6 space-y-4">
            <div className="w-20 h-20 rounded-3xl bg-amber-50 text-amber-600 border border-amber-200 flex items-center justify-center mx-auto text-4xl shadow-sm">
              {category.icon}
            </div>
            <h3 className="text-xl font-bold text-slate-800">{category.name}</h3>
            <p className="text-slate-600 text-sm max-w-sm mx-auto">
              {category.prompt}. Speak or type each item as quickly and smoothly as you can!
            </p>
            <button
              type="button"
              onClick={() => setPhase("active")}
              className="px-6 py-3.5 rounded-2xl bg-amber-500 hover:bg-amber-600 text-white font-bold shadow-md transition text-base"
            >
              Start 30-Second Challenge
            </button>
          </div>
        )}

        {phase === "active" && (
          <div className="space-y-4 py-2">
            <div className="flex items-center justify-between px-2">
              <span className="flex items-center gap-1.5 font-bold text-slate-700">
                <Clock className="w-5 h-5 text-amber-500" /> {timeLeft}s remaining
              </span>
              <span className="text-sm font-semibold text-slate-500">
                {words.length} items logged
              </span>
            </div>

            <Progress value={((30 - timeLeft) / 30) * 100} />

            {/* Chips of added words */}
            <div className="min-h-24 p-3 bg-slate-50 border border-slate-200 rounded-2xl flex flex-wrap gap-2 items-start content-start overflow-y-auto max-h-36">
              {words.length === 0 ? (
                <span className="text-xs text-slate-400 m-auto">
                  Words you speak or enter will appear here
                </span>
              ) : (
                words.map((w, i) => (
                  <span
                    key={i}
                    className="px-3 py-1 bg-white border border-slate-200 rounded-full text-xs font-semibold text-slate-700 shadow-xs"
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
                placeholder="Type item..."
                className="flex-1 px-4 py-2.5 border border-slate-200 rounded-xl text-sm outline-none focus:border-amber-500"
              />

              <button
                type="button"
                onClick={handleVoiceToggle}
                className={`w-11 h-11 rounded-xl flex items-center justify-center text-white transition shadow ${
                  isListening ? "bg-rose-500 animate-pulse" : "bg-amber-500 hover:bg-amber-600"
                }`}
                aria-label={isListening ? "Listening..." : "Speak item"}
              >
                {isListening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
              </button>

              <button
                type="submit"
                disabled={!currentWord.trim()}
                className="px-4 h-11 rounded-xl bg-slate-800 hover:bg-slate-900 text-white font-semibold text-sm disabled:opacity-40 transition flex items-center gap-1.5"
              >
                <Plus className="w-4 h-4" /> Add
              </button>
            </form>
          </div>
        )}

        {phase === "result" && (
          <div className="text-center py-6 space-y-4">
            <div className="w-16 h-16 rounded-full bg-amber-100 text-amber-600 flex items-center justify-center mx-auto text-3xl">
              {category.icon}
            </div>
            <h3 className="text-xl font-bold text-slate-800">Challenge Complete</h3>
            <div className="text-4xl font-extrabold text-amber-600">{score}/100</div>
            <p className="text-sm text-slate-600">
              {words.length} words named · {validCount} verified · Verbal fluency & word retrieval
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
              className="w-full py-3 rounded-xl bg-amber-500 text-white font-semibold hover:bg-amber-600 transition"
            >
              Save & Continue
            </button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
