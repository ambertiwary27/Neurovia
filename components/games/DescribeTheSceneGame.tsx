"use client";

import React, { useState, useRef } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "../ui/dialog";
import { Mic, MicOff, Send, Sparkles } from "lucide-react";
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
];

export function DescribeTheSceneGame({ level, close, save, language, t }: Props) {
  const scene = SCENES[Math.floor(Math.random() * SCENES.length)];
  const [description, setDescription] = useState("");
  const [isListening, setIsListening] = useState(false);
  const [phase, setPhase] = useState<"active" | "result">("active");
  const [startedAt] = useState(Date.now());
  const recognizerRef = useRef<any>(null);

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
          setDescription((prev) => (prev ? `${prev} ${result.text}` : result.text));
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

  const words = description.trim().split(/\s+/).filter(Boolean);
  const matchedConcepts = scene.concepts.filter((c) =>
    description.toLowerCase().includes(c)
  );

  const duration = Math.max(1, Math.round((Date.now() - startedAt) / 1000));
  // Score based on words and matched concepts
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
            {/* Visual Scene Banner */}
            <div className="p-6 bg-linear-to-r from-emerald-50 via-teal-50 to-sky-50 border border-emerald-200/80 rounded-3xl text-center space-y-2">
              <div className="text-4xl tracking-widest py-2 select-none">
                {scene.emojiScene}
              </div>
              <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                {scene.name}
              </p>
            </div>

            <p className="text-sm font-medium text-slate-700">
              {scene.prompt}
            </p>

            {/* Input area */}
            <div className="space-y-2">
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows={4}
                placeholder="Say or type your observations (e.g., I see tall green trees, a person walking with a friendly dog, colorful flowers...)"
                className="w-full p-3.5 border border-slate-200 rounded-2xl text-sm outline-none focus:border-teal-500 shadow-xs resize-none"
              />

              <div className="flex items-center justify-between">
                <button
                  type="button"
                  onClick={handleVoiceToggle}
                  className={`px-4 py-2.5 rounded-xl font-semibold text-xs text-white transition shadow flex items-center gap-2 ${
                    isListening ? "bg-rose-500 animate-pulse" : "bg-teal-600 hover:bg-teal-700"
                  }`}
                >
                  {isListening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
                  {isListening ? "Stop Listening" : "Speak Description"}
                </button>

                <span className="text-xs text-slate-500 font-medium">
                  {words.length} words · {matchedConcepts.length} key items noticed
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setPhase("result")}
              disabled={words.length < 3}
              className="w-full py-3.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold text-sm shadow disabled:opacity-40 transition flex items-center justify-center gap-2"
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
              className="w-full py-3 rounded-xl bg-teal-600 text-white font-semibold hover:bg-teal-700 transition"
            >
              Save & Continue
            </button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
