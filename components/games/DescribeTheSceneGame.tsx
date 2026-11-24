"use client";

import React, { useState, useRef, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "../ui/dialog";
import { Mic, MicOff, Send, AlertCircle, Loader2 } from "lucide-react";
import { createSpeechRecognizer } from "../../voice";

type Props = {
  level: number;
  close: () => void;
  save: (score: number, duration: number, raw?: Record<string, unknown>) => Promise<void>;
  language: string;
  t: Record<string, string>;
};

const SCENES = [
  {
    name: "Morning in the Park",
    emojiScene: "🌳 🚶‍♂️ 🐕 🌺 🪑 ☀️ 🐦",
    prompt: "Describe what you notice in this peaceful morning park scene:",
    concepts: ["tree", "dog", "walk", "person", "man", "flower", "bench", "chair", "sun", "bird", "morning", "green", "park"],
  },
  {
    name: "Busy Village Market",
    emojiScene: "🍎 🍌 🛒 👩‍🌾 🧺 🥕 🫖 ☀️",
    prompt: "Describe what you notice in this vibrant market scene:",
    concepts: ["apple", "fruit", "banana", "basket", "vegetable", "carrot", "woman", "farmer", "cart", "market", "tea", "pot"],
  },
  {
    name: "Cozy Living Room",
    emojiScene: "🛋️ 🐱 📖 ☕ 🪴 📻 🕯️",
    prompt: "Describe what you notice in this relaxing cozy room scene:",
    concepts: ["sofa", "couch", "cat", "book", "reading", "tea", "coffee", "cup", "plant", "radio", "music", "candle", "room"],
  },
  {
    name: "Golden Seaside Beach",
    emojiScene: "🏖️ 🌊 ⛵ 🦀 🐚 🌴 ☀️",
    prompt: "Describe what you notice along this calm seaside beach:",
    concepts: ["beach", "sea", "ocean", "water", "wave", "waves", "boat", "sail", "crab", "shell", "palm", "tree", "sun", "sand"],
  },
];

type VoiceState = "idle" | "listening" | "processing" | "error";

export function DescribeTheSceneGame({ level, close, save, language, t }: Props) {
  // Anchor the scene into stable React state so it never resets across renders or mic events
  const [scene] = useState(() => SCENES[(Math.max(1, level) - 1) % SCENES.length] || SCENES[0]);
  const [description, setDescription] = useState("");
  const [interimText, setInterimText] = useState("");
  const [voiceState, setVoiceState] = useState<VoiceState>("idle");
  const [voiceError, setVoiceError] = useState<string | null>(null);
  const [phase, setPhase] = useState<"active" | "result">("active");
  const [startedAt] = useState(Date.now());

  const recognizerRef = useRef<any>(null);
  const textBeforeListenRef = useRef("");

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

  useEffect(() => {
    return () => {
      stopRecognizer();
    };
  }, []);

  const handleVoiceToggle = async () => {
    if (voiceState === "listening" || voiceState === "processing") {
      await stopRecognizer();
      setVoiceState("idle");
      setInterimText("");
      return;
    }

    setVoiceError(null);
    textBeforeListenRef.current = description;

    try {
      const locale = language === "hi" ? "hi-IN" : "en-IN";
      const recognizer = await createSpeechRecognizer("browser", locale);

      recognizer.onTranscript((result: { text: string; final?: boolean }) => {
        if (!result.text) return;

        if (result.final) {
          setDescription((prev) => {
            const base = prev.trim();
            const addition = result.text.trim();
            return base ? `${base} ${addition}` : addition;
          });
          setInterimText("");
        } else {
          setInterimText(result.text.trim());
        }
      });

      recognizer.onError((err: { message?: string }) => {
        setVoiceState("error");
        setVoiceError(
          err?.message || "Microphone access unavailable. You can type your description below."
        );
        setInterimText("");
      });

      recognizerRef.current = recognizer;
      await recognizer.start();
      setVoiceState("listening");
    } catch (err: any) {
      setVoiceState("error");
      setVoiceError(
        err?.message || "Could not start microphone. Please type your thoughts directly."
      );
      setInterimText("");
    }
  };

  const words = description.trim().split(/\s+/).filter(Boolean);
  const matchedConcepts = scene.concepts.filter((c) =>
    description.toLowerCase().includes(c)
  );

  const duration = Math.max(1, Math.round((Date.now() - startedAt) / 1000));
  const score = Math.max(40, Math.min(100, Math.round(matchedConcepts.length * 15 + Math.min(40, words.length * 2))));

  return (
    <Dialog open onOpenChange={(v) => !v && close()}>
      <DialogContent className="game-dialog advanced-game max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <span>🏞️</span> Describe The Scene
          </DialogTitle>
          <DialogDescription>
            {phase === "result"
              ? "Scene description complete"
              : `${scene.name} · Level ${level}`}
          </DialogDescription>
        </DialogHeader>

        {phase === "active" ? (
          <div className="space-y-4 py-2">
            {/* Visual Scene Banner - Stable across all mic events */}
            <div className="p-6 bg-linear-to-r from-emerald-50 via-teal-50 to-sky-50 border border-emerald-200/80 rounded-3xl text-center space-y-2">
              <div className="text-4xl tracking-widest py-2 select-none drop-shadow-xs">
                {scene.emojiScene}
              </div>
              <p className="text-xs font-semibold text-teal-800 uppercase tracking-wider">
                {scene.name}
              </p>
            </div>

            <p className="text-sm font-medium text-slate-700">
              {scene.prompt}
            </p>

            {/* Voice Status Indicator */}
            {voiceState === "listening" && (
              <div className="p-3 bg-rose-50 border border-rose-200 text-rose-800 rounded-2xl flex items-center justify-between text-xs font-semibold animate-pulse">
                <span className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-rose-500 animate-ping" />
                  Listening to your voice... Speak freely
                </span>
                {interimText && <span className="italic text-slate-500 truncate max-w-[180px]">&ldquo;{interimText}&rdquo;</span>}
              </div>
            )}

            {voiceError && (
              <div className="p-3 bg-amber-50 border border-amber-200 text-amber-900 rounded-2xl flex items-center gap-2 text-xs">
                <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
                <span>{voiceError}</span>
              </div>
            )}

            {/* Input area */}
            <div className="space-y-2">
              <textarea
                value={interimText ? `${description ? `${description} ` : ""}${interimText}` : description}
                onChange={(e) => {
                  setDescription(e.target.value);
                  setInterimText("");
                }}
                rows={4}
                placeholder="Say or type your observations (e.g., I see green trees, a person walking with a friendly dog...)"
                className="w-full p-3.5 border border-slate-200 rounded-2xl text-sm outline-none focus:border-teal-500 shadow-xs resize-none"
              />

              <div className="flex items-center justify-between">
                <button
                  type="button"
                  onClick={handleVoiceToggle}
                  className={`px-4 py-2.5 rounded-xl font-semibold text-xs text-white transition shadow-sm flex items-center gap-2 active:scale-95 ${
                    voiceState === "listening"
                      ? "bg-rose-500 ring-4 ring-rose-200 animate-pulse"
                      : "bg-teal-600 hover:bg-teal-700"
                  }`}
                >
                  {voiceState === "listening" ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
                  {voiceState === "listening" ? "Stop Listening" : "Speak Description"}
                </button>

                <span className="text-xs text-slate-500 font-medium">
                  {words.length} words · {matchedConcepts.length} key items
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                stopRecognizer();
                setPhase("result");
              }}
              disabled={words.length < 2}
              className="w-full py-3.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold text-sm shadow disabled:opacity-40 transition flex items-center justify-center gap-2 active:scale-95"
            >
              <Send className="w-4 h-4" /> Complete Observation
            </button>
          </div>
        ) : (
          <div className="text-center py-6 space-y-4">
            <div className="w-16 h-16 rounded-full bg-teal-100 text-teal-600 flex items-center justify-center mx-auto text-3xl">
              🏞️
            </div>
            <h3 className="text-xl font-bold text-slate-800">Scene Description Complete</h3>
            <div className="text-4xl font-extrabold text-teal-600">{score}/100</div>
            <p className="text-sm text-slate-600 max-w-sm mx-auto">
              {words.length} words expressed · {matchedConcepts.length} concepts observed · Verbal organization & language flow
            </p>
            <button
              type="button"
              onClick={() =>
                save(score, duration, {
                  totalWordsCount: words.length,
                  matchedConceptsCount: matchedConcepts.length,
                  responseDurationSeconds: duration,
                })
              }
              className="w-full py-3.5 rounded-xl bg-teal-600 text-white font-semibold hover:bg-teal-700 shadow-md transition active:scale-95"
            >
              Save & Continue
            </button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
