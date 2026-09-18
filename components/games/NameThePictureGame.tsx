"use client";

import React, { useState, useEffect, useRef } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "../ui/dialog";
import { Progress } from "../ui/progress";
import { Mic, MicOff, Send, HelpCircle, ArrowRight } from "lucide-react";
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

export function NameThePictureGame({ level, close, save, language, t }: Props) {
  const [round, setRound] = useState(0);
  const [inputVal, setInputVal] = useState("");
  const [isListening, setIsListening] = useState(false);
  const [showHint, setShowHint] = useState(false);
  const [correctCount, setCorrectCount] = useState(0);
  const [hintsUsed, setHintsUsed] = useState(0);
  const [phase, setPhase] = useState<"guessing" | "result">("guessing");
  const [startedAt] = useState(Date.now());
  const [feedback, setFeedback] = useState<string | null>(null);

  const recognizerRef = useRef<any>(null);
  const target = PICTURES[round % PICTURES.length];

  const checkAnswer = (text: string) => {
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
      if (round >= 4) {
        setPhase("result");
      } else {
        setRound((r) => r + 1);
      }
    }, 1500);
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
        if (result.text) {
          setInputVal(result.text);
          setIsListening(false);
          checkAnswer(result.text);
        }
      });
      recognizer.onError(() => setIsListening(false));
      recognizerRef.current = recognizer;
      await recognizer.start();
      setIsListening(true);
    } catch {
      setIsListening(false);
    }
  };

  const handleTextSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputVal.trim()) return;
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

            {/* Picture Display */}
            <div className="flex flex-col items-center justify-center p-6 bg-slate-50 border border-slate-200 rounded-3xl text-7xl shadow-sm my-2">
              <span className="drop-shadow-sm">{target.icon}</span>
              <p className="text-xs font-semibold text-slate-400 mt-3 uppercase tracking-wider">
                Say or type what you see
              </p>
            </div>

            {feedback && (
              <div className="p-3 bg-emerald-50 text-emerald-800 text-center font-medium rounded-xl text-sm animate-fade-in">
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
              <div className="flex gap-2">
                <input
                  type="text"
                  value={inputVal}
                  onChange={(e) => setInputVal(e.target.value)}
                  placeholder="Type object name..."
                  className="flex-1 px-4 py-3 border border-slate-200 rounded-2xl text-base outline-none focus:border-indigo-500 shadow-sm"
                  disabled={Boolean(feedback)}
                />

                <button
                  type="button"
                  onClick={handleVoiceToggle}
                  className={`w-12 h-12 rounded-2xl flex items-center justify-center text-white transition shadow ${
                    isListening ? "bg-rose-500 animate-pulse" : "bg-indigo-600 hover:bg-indigo-700"
                  }`}
                  aria-label={isListening ? "Listening..." : "Speak answer"}
                >
                  {isListening ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
                </button>

                <button
                  type="submit"
                  disabled={!inputVal.trim() || Boolean(feedback)}
                  className="w-12 h-12 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white flex items-center justify-center disabled:opacity-40 transition shadow"
                  aria-label="Submit answer"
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
              className="w-full py-3 rounded-xl bg-emerald-600 text-white font-semibold hover:bg-emerald-700 transition"
            >
              Save & Continue
            </button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
