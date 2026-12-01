"use client";

import React, { useState, useRef, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "../ui/dialog";
import { Mic, MicOff, Send, AlertCircle } from "lucide-react";
import { createSpeechRecognizer } from "../../voice";
import { useTranslation, LOCALE_BY_LANGUAGE } from "@/lib/i18n";

type Props = {
  level: number;
  close: () => void;
  save: (score: number, duration: number, raw?: Record<string, unknown>) => Promise<void>;
  language: string;
  t: Record<string, string>;
};

const SCENE_EMOJIS = [
  "🌳 🚶‍♂️ 🐕 🌺 🪑 ☀️ 🐦",
  "🍎 🍌 🛒 👩‍🌾 🧺 🥕 🫖 ☀️",
  "🛋️ 🐱 📖 ☕ 🪴 📻 🕯️",
  "🏖️ 🌊 ⛵ 🦀 🐚 🌴 ☀️",
];

type VoiceState = "idle" | "listening" | "processing" | "error";

export function DescribeTheSceneGame({ level, close, save }: Props) {
  const { lang, dict } = useTranslation();
  const ds = dict.games.describeScene;
  const sh = dict.games.shared;
  const [sceneIdx] = useState(() => (Math.max(1, level) - 1) % SCENE_EMOJIS.length);
  const scene = {
    ...(ds.scenes[sceneIdx] || ds.scenes[0]),
    emojiScene: SCENE_EMOJIS[sceneIdx] || SCENE_EMOJIS[0],
  };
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
      const locale = LOCALE_BY_LANGUAGE[lang] || "en-IN";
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
        setVoiceError(err?.message || sh.micPaused);
        setInterimText("");
      });

      recognizerRef.current = recognizer;
      await recognizer.start();
      setVoiceState("listening");
    } catch (err: any) {
      setVoiceState("error");
      setVoiceError(err?.message || sh.micUnavailable);
      setInterimText("");
    }
  };

  const words = description.trim().split(/\s+/).filter(Boolean);
  const matchedConcepts = scene.concepts.filter((c) =>
    description.toLowerCase().includes(c.toLowerCase())
  );

  const duration = Math.max(1, Math.round((Date.now() - startedAt) / 1000));
  const score = Math.max(40, Math.min(100, Math.round(matchedConcepts.length * 15 + Math.min(40, words.length * 2))));

  return (
    <Dialog open onOpenChange={(v) => !v && close()}>
      <DialogContent className="game-dialog advanced-game max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <span>🏞️</span> {ds.title}
          </DialogTitle>
          <DialogDescription>
            {phase === "result"
              ? ds.doneDesc
              : `${scene.name} · ${sh.levelPrefix} ${level}`}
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
                  {ds.listeningVoice}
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
                placeholder={ds.textareaPlaceholder}
                className="w-full p-3.5 border border-[var(--card-border)] rounded-2xl text-sm outline-none focus:border-teal-500 shadow-xs resize-none"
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
                  {voiceState === "listening" ? sh.stopListening : ds.speakDescBtn}
                </button>

                <span className="text-xs text-slate-500 font-medium">
                  {words.length} {ds.wordsUnit} · {matchedConcepts.length} {ds.keyItemsUnit}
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
              <Send className="w-4 h-4" /> {ds.completeBtn}
            </button>
          </div>
        ) : (
          <div className="text-center py-6 space-y-4">
            <div className="w-16 h-16 rounded-full bg-teal-100 text-teal-600 flex items-center justify-center mx-auto text-3xl">
              🏞️
            </div>
            <h3 className="text-xl font-bold text-slate-800">{ds.completeTitle}</h3>
            <div className="text-4xl font-extrabold text-teal-600">{score}/100</div>
            <p className="text-sm text-slate-600 max-w-sm mx-auto">
              {words.length} {ds.wordsExpressed} · {matchedConcepts.length} {ds.conceptsObserved}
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
              {sh.saveContinue}
            </button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
