"use client";

import React, { useState, useEffect, useRef, useMemo } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "../ui/dialog";
import { Progress } from "../ui/progress";
import { Mic, MicOff, Send, HelpCircle, ArrowRight, AlertCircle, Loader2 } from "lucide-react";
import { createSpeechRecognizer } from "../../voice";

type Props = {
  level: number;
  close: () => void;
  save: (score: number, duration: number, raw?: Record<string, unknown>) => Promise<void>;
  language: string;
  t: Record<string, string>;
};

const PICTURES = [
  { icon: "🍎", name: "Apple", synonyms: ["apple", "seb", "xeb", "aple", "red apple", "fruit"], hint: "A sweet red fruit you can eat" },
  { icon: "⏰", name: "Clock", synonyms: ["clock", "alarm", "watch", "ghadi", "ghari", "timepiece"], hint: "Tells you what time of day it is" },
  { icon: "🪑", name: "Chair", synonyms: ["chair", "kursi", "seat", "stool", "armchair"], hint: "Something you sit on in a room" },
  { icon: "☕", name: "Cup", synonyms: ["cup", "mug", "tea cup", "chai", "coffee cup"], hint: "Used for drinking hot tea or coffee" },
  { icon: "🚲", name: "Bicycle", synonyms: ["bicycle", "cycle", "bike"], hint: "Has two wheels and pedals to ride" },
  { icon: "☂️", name: "Umbrella", synonyms: ["umbrella", "chhatri", "parasol", "rain umbrella"], hint: "Protects you from heavy rain and sun" },
  { icon: "👓", name: "Glasses", synonyms: ["glasses", "spectacles", "chashma", "specs"], hint: "Worn over eyes to help see clearly" },
  { icon: "📖", name: "Book", synonyms: ["book", "kitab", "novel", "reader"], hint: "Full of pages you read" },
];

type VoiceState = "idle" | "listening" | "processing" | "error";

export function NameThePictureGame({ level, close, save, language, t }: Props) {
  // Deterministic set of 5 pictures stable for this session
  const sessionPictures = useMemo(() => {
    const offset = Math.max(0, (level - 1) * 2);
    const list = [];
    for (let i = 0; i < 5; i++) {
      list.push(PICTURES[(offset + i) % PICTURES.length]);
    }
    return list;
  }, [level]);

  const [round, setRound] = useState(0);
  const [inputVal, setInputVal] = useState("");
  const [voiceState, setVoiceState] = useState<VoiceState>("idle");
  const [voiceErrorMessage, setVoiceErrorMessage] = useState<string | null>(null);
  const [showHint, setShowHint] = useState(false);
  const [correctCount, setCorrectCount] = useState(0);
  const [hintsUsed, setHintsUsed] = useState(0);
  const [phase, setPhase] = useState<"guessing" | "result">("guessing");
  const [startedAt] = useState(Date.now());
  const [feedback, setFeedback] = useState<string | null>(null);

  const recognizerRef = useRef<any>(null);
  const autoSubmitTimer = useRef<NodeJS.Timeout | null>(null);
  const target = sessionPictures[round] || sessionPictures[0];

  // Cleanup on unmount or round change
  const stopRecognizer = async () => {
    if (autoSubmitTimer.current) {
      clearTimeout(autoSubmitTimer.current);
      autoSubmitTimer.current = null;
    }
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

  useEffect(() => {
    return () => {
      stopRecognizer();
    };
  }, []);

  const checkAnswer = (text: string) => {
    stopRecognizer();
    setVoiceState("idle");

    const clean = text.trim().toLowerCase();
    const matched = target.synonyms.some((s) => clean.includes(s) || s.includes(clean));

    if (matched) {
      setCorrectCount((c) => c + 1);
      setFeedback("Correct! Well remembered.");
    } else {
      setFeedback(`Good try! That is a ${target.name}.`);
    }

    setTimeout(() => {
      setFeedback(null);
      setInputVal("");
      setShowHint(false);
      setVoiceErrorMessage(null);
      if (round >= 4) {
        setPhase("result");
      } else {
        setRound((r) => r + 1);
      }
    }, 1500);
  };

  const handleVoiceToggle = async () => {
    if (voiceState === "listening" || voiceState === "processing") {
      await stopRecognizer();
      setVoiceState("idle");
      return;
    }

    setVoiceErrorMessage(null);
    try {
      const locale = language === "hi" ? "hi-IN" : "en-IN";
      const recognizer = await createSpeechRecognizer("browser", locale);

      recognizer.onTranscript((result: { text: string; final?: boolean }) => {
        if (!result.text) return;
        setInputVal(result.text);

        // Only auto-evaluate when speech recognition reports final result
        if (result.final) {
          setVoiceState("processing");
          if (autoSubmitTimer.current) clearTimeout(autoSubmitTimer.current);
          autoSubmitTimer.current = setTimeout(() => {
            checkAnswer(result.text);
          }, 650);
        }
      });

      recognizer.onError((err: { message?: string }) => {
        setVoiceState("error");
        setVoiceErrorMessage(
          err?.message || "Microphone access unavailable. You can type your answer below."
        );
      });

      recognizerRef.current = recognizer;
      await recognizer.start();
      setVoiceState("listening");
    } catch (err: any) {
      setVoiceState("error");
      setVoiceErrorMessage(
        err?.message || "Could not access microphone. Please type your answer."
      );
    }
  };

  const handleTextSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputVal.trim() || Boolean(feedback)) return;
    checkAnswer(inputVal);
  };

  const duration = Math.max(1, Math.round((Date.now() - startedAt) / 1000));
  const finalScore = Math.max(20, Math.min(100, Math.round((correctCount / 5) * 85 + Math.max(0, 15 - hintsUsed * 3))));

  return (
    <Dialog open onOpenChange={(v) => !v && close()}>
      <DialogContent className="game-dialog advanced-game max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <span>🖼️</span> Name The Picture
          </DialogTitle>
          <DialogDescription>
            {phase === "result" ? "Session complete" : `Picture ${round + 1} of 5 · Level ${level}`}
          </DialogDescription>
        </DialogHeader>

        {phase !== "result" ? (
          <div className="space-y-4 py-2">
            <Progress value={(round / 5) * 100} />

            {/* Picture Display - Stays stable across voice events */}
            <div className="flex flex-col items-center justify-center p-6 bg-slate-50 border border-slate-200 rounded-3xl text-7xl shadow-sm my-2">
              <span className="drop-shadow-sm select-none">{target.icon}</span>
              <p className="text-xs font-semibold text-slate-500 mt-3 uppercase tracking-wider">
                Say or type what you see
              </p>
            </div>

            {/* Voice Status Indicator Banner */}
            {voiceState === "listening" && (
              <div className="p-3 bg-rose-50 border border-rose-200 text-rose-800 rounded-2xl flex items-center justify-center gap-2 text-sm font-semibold animate-pulse">
                <span className="w-3 h-3 rounded-full bg-rose-500 animate-ping" />
                Listening... Speak clearly now
              </div>
            )}

            {voiceState === "processing" && (
              <div className="p-3 bg-indigo-50 border border-indigo-200 text-indigo-800 rounded-2xl flex items-center justify-center gap-2 text-sm font-semibold">
                <Loader2 className="w-4 h-4 animate-spin text-indigo-600" />
                Checking your spoken answer...
              </div>
            )}

            {voiceErrorMessage && (
              <div className="p-3 bg-amber-50 border border-amber-200 text-amber-900 rounded-2xl flex items-center gap-2 text-xs">
                <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
                <span>{voiceErrorMessage}</span>
              </div>
            )}

            {feedback && (
              <div className="p-3 bg-emerald-50 text-emerald-800 text-center font-medium rounded-xl text-sm animate-fade-in border border-emerald-200">
                {feedback}
              </div>
            )}

            {showHint && (
              <div className="p-3 bg-amber-50 text-amber-800 text-center text-sm rounded-xl border border-amber-200">
                💡 <b>Hint:</b> {target.hint}
              </div>
            )}

            {/* Input Controls */}
            <form onSubmit={handleTextSubmit} className="space-y-3">
              <div className="flex gap-2 items-center">
                <input
                  type="text"
                  value={inputVal}
                  onChange={(e) => setInputVal(e.target.value)}
                  placeholder="Type object name or use mic..."
                  className="flex-1 px-4 py-3 border border-slate-200 rounded-2xl text-base outline-none focus:border-indigo-500 shadow-sm"
                  disabled={Boolean(feedback)}
                  autoComplete="off"
                />

                <button
                  type="button"
                  onClick={handleVoiceToggle}
                  disabled={Boolean(feedback)}
                  className={`w-12 h-12 rounded-2xl flex items-center justify-center text-white transition shadow shrink-0 ${
                    voiceState === "listening"
                      ? "bg-rose-500 ring-4 ring-rose-200 animate-pulse"
                      : voiceState === "processing"
                      ? "bg-indigo-400 cursor-wait"
                      : "bg-indigo-600 hover:bg-indigo-700 active:scale-95"
                  }`}
                  aria-label={voiceState === "listening" ? "Stop listening" : "Speak answer"}
                  title={voiceState === "listening" ? "Stop listening" : "Speak answer"}
                >
                  {voiceState === "listening" ? (
                    <MicOff className="w-5 h-5" />
                  ) : voiceState === "processing" ? (
                    <Loader2 className="w-5 h-5 animate-spin" />
                  ) : (
                    <Mic className="w-5 h-5" />
                  )}
                </button>

                <button
                  type="submit"
                  disabled={!inputVal.trim() || Boolean(feedback)}
                  className="w-12 h-12 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white flex items-center justify-center disabled:opacity-40 transition shadow shrink-0 active:scale-95"
                  aria-label="Submit answer"
                  title="Submit answer"
                >
                  <Send className="w-5 h-5" />
                </button>
              </div>

              <div className="flex items-center justify-between pt-1 text-sm text-slate-500">
                <button
                  type="button"
                  onClick={() => {
                    setShowHint(true);
                    setHintsUsed((h) => h + 1);
                  }}
                  className="text-amber-600 hover:text-amber-700 font-medium flex items-center gap-1.5"
                >
                  <HelpCircle className="w-4 h-4" /> Need a gentle hint?
                </button>

                <button
                  type="button"
                  onClick={() => checkAnswer("")}
                  className="text-slate-400 hover:text-slate-600 flex items-center gap-1"
                >
                  Skip <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </form>
          </div>
        ) : (
          <div className="text-center py-6 space-y-4">
            <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto text-3xl">
              🖼️
            </div>
            <h3 className="text-xl font-bold text-slate-800">Exercise Complete</h3>
            <div className="text-4xl font-extrabold text-emerald-600">{finalScore}/100</div>
            <p className="text-sm text-slate-600">
              {correctCount} of 5 named correctly · Language naming & word retrieval
            </p>
            <button
              type="button"
              onClick={() =>
                save(finalScore, duration, {
                  accuracy: correctCount / 5,
                  hintsUsed,
                  correctAnswers: correctCount,
                })
              }
              className="w-full py-3.5 rounded-xl bg-emerald-600 text-white font-semibold hover:bg-emerald-700 shadow-md transition active:scale-95"
            >
              Save & Continue
            </button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
