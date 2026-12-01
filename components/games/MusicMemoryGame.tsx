"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "../ui/dialog";
import { Progress } from "../ui/progress";
import { Music, Sparkles, Volume2 } from "lucide-react";
import { triggerHaptic } from "@/lib/mobile/nativeBridge";
import { useTranslation } from "@/lib/i18n";

type Props = {
  level: number;
  close: () => void;
  save: (score: number, duration: number, raw?: Record<string, unknown>) => Promise<void>;
  language: string;
  t: Record<string, string>;
};

// Soothing Pentatonic Chimes: C4, D4, E4, G4, A4
const CHIMES = [
  { id: 0, note: "C4", freq: 261.63, label: "Ruby Chime", color: "bg-rose-500 hover:bg-rose-600 active:bg-rose-700", ring: "ring-rose-400" },
  { id: 1, note: "D4", freq: 293.66, label: "Amber Chime", color: "bg-amber-500 hover:bg-amber-600 active:bg-amber-700", ring: "ring-amber-400" },
  { id: 2, note: "E4", freq: 329.63, label: "Jade Chime", color: "bg-emerald-500 hover:bg-emerald-600 active:bg-emerald-700", ring: "ring-emerald-400" },
  { id: 3, note: "G4", freq: 392.00, label: "Teal Chime", color: "bg-teal-500 hover:bg-teal-600 active:bg-teal-700", ring: "ring-teal-400" },
  { id: 4, note: "A4", freq: 440.00, label: "Cobalt Chime", color: "bg-blue-500 hover:bg-blue-600 active:bg-blue-700", ring: "ring-blue-400" },
];

export function MusicMemoryGame({ level, close, save, language, t }: Props) {
  const [phase, setPhase] = useState<"ready" | "playing_sequence" | "player_turn" | "feedback" | "result">("ready");
  const [round, setRound] = useState(1);
  const maxRounds = 4;
  const baseLength = Math.min(6, 3 + Math.floor(level / 12));

  const [sequence, setSequence] = useState<number[]>([]);
  const [playerSequence, setPlayerSequence] = useState<number[]>([]);
  const [activePad, setActivePad] = useState<number | null>(null);
  const [errors, setErrors] = useState(0);
  const [correctRounds, setCorrectRounds] = useState(0);
  const [reactionTimes, setReactionTimes] = useState<number[]>([]);
  const [saving, setSaving] = useState(false);

  const audioCtxRef = useRef<AudioContext | null>(null);
  const noteStartTimeRef = useRef<number>(0);
  const gameStartTimeRef = useRef<number>(Date.now());

  // Safe AudioContext getter
  const playTone = useCallback((freq: number, durationMs = 400) => {
    try {
      if (!audioCtxRef.current || audioCtxRef.current.state === "closed") {
        const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
        if (AudioCtx) {
          audioCtxRef.current = new AudioCtx();
        }
      }
      if (audioCtxRef.current && audioCtxRef.current.state === "suspended") {
        audioCtxRef.current.resume();
      }
      if (!audioCtxRef.current) return;

      const osc = audioCtxRef.current.createOscillator();
      const gain = audioCtxRef.current.createGain();

      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, audioCtxRef.current.currentTime);

      // Smooth attack & decay for a peaceful bell/chime sound
      gain.gain.setValueAtTime(0, audioCtxRef.current.currentTime);
      gain.gain.linearRampToValueAtTime(0.3, audioCtxRef.current.currentTime + 0.05);
      gain.gain.exponentialRampToValueAtTime(0.001, audioCtxRef.current.currentTime + durationMs / 1000);

      osc.connect(gain);
      gain.connect(audioCtxRef.current.destination);

      osc.start();
      osc.stop(audioCtxRef.current.currentTime + durationMs / 1000);
    } catch {
      // Audio context restricted or unsupported
    }
  }, []);

  // Flash pad visually and play note
  const triggerPad = useCallback((padId: number, durationMs = 400) => {
    setActivePad(padId);
    playTone(CHIMES[padId].freq, durationMs);
    setTimeout(() => {
      setActivePad((curr) => (curr === padId ? null : curr));
    }, durationMs - 50);
  }, [playTone]);

  // Start a new round
  const startRound = useCallback((roundNum: number) => {
    const len = baseLength + (roundNum - 1);
    const newSeq: number[] = [];
    for (let i = 0; i < len; i++) {
      newSeq.push(Math.floor(Math.random() * CHIMES.length));
    }
    setSequence(newSeq);
    setPlayerSequence([]);
    setPhase("playing_sequence");

    // Play sequence note-by-note with delays
    newSeq.forEach((noteIdx, i) => {
      setTimeout(() => {
        triggerPad(noteIdx, 450);
        if (i === newSeq.length - 1) {
          setTimeout(() => {
            setPhase("player_turn");
            noteStartTimeRef.current = Date.now();
          }, 600);
        }
      }, 700 * (i + 1));
    });
  }, [baseLength, triggerPad]);

  useEffect(() => {
    gameStartTimeRef.current = Date.now();
    startRound(1);
    return () => {
      if (audioCtxRef.current) {
        audioCtxRef.current.close().catch(() => {});
      }
    };
  }, [startRound]);

  // Handle user tap on a chime
  const handlePadTap = (padId: number) => {
    if (phase !== "player_turn") return;

    // Record reaction time
    if (noteStartTimeRef.current > 0) {
      setReactionTimes((prev) => [...prev, Date.now() - noteStartTimeRef.current]);
      noteStartTimeRef.current = Date.now();
    }

    triggerPad(padId, 300);
    triggerHaptic("light");
    const nextPlayerSeq = [...playerSequence, padId];
    setPlayerSequence(nextPlayerSeq);

    const stepIndex = nextPlayerSeq.length - 1;

    // Check if correct note
    if (nextPlayerSeq[stepIndex] !== sequence[stepIndex]) {
      // Wrong note
      triggerHaptic("warning");
      setErrors((e) => e + 1);
      setPhase("feedback");
      setTimeout(() => {
        if (round < maxRounds) {
          setRound((r) => r + 1);
          startRound(round + 1);
        } else {
          finishGame(correctRounds, errors + 1);
        }
      }, 1000);
      return;
    }

    // Checked all notes correctly
    if (nextPlayerSeq.length === sequence.length) {
      triggerHaptic("success");
      setCorrectRounds((c) => c + 1);
      setPhase("feedback");
      setTimeout(() => {
        if (round < maxRounds) {
          setRound((r) => r + 1);
          startRound(round + 1);
        } else {
          finishGame(correctRounds + 1, errors);
        }
      }, 1000);
    }
  };

  const finishGame = async (roundsWon: number, totalErrors: number) => {
    setPhase("result");
    setSaving(true);
    const duration = Math.round((Date.now() - gameStartTimeRef.current) / 1000);
    const accuracy = maxRounds > 0 ? roundsWon / maxRounds : 0.5;
    const avgReaction =
      reactionTimes.length > 0
        ? Math.round(reactionTimes.reduce((a, b) => a + b, 0) / reactionTimes.length)
        : 650;

    const baseScore = Math.round(accuracy * 80 + Math.max(0, 20 - totalErrors * 5));
    const finalScore = Math.max(20, Math.min(100, baseScore));

    try {
      await save(finalScore, duration, {
        accuracy,
        reactionTimeMs: avgReaction,
        averageReactionTimeMs: avgReaction,
        errors: totalErrors,
        correctAnswers: roundsWon,
        incorrectAnswers: maxRounds - roundsWon,
        score: finalScore,
        sequence_length: sequence.length,
      });
    } finally {
      setSaving(false);
    }
  };

  const { dict, interpolate } = useTranslation();
  const mm = dict.games.musicMemory;
  const sh = dict.games.shared;

  return (
    <Dialog open onOpenChange={(open) => !open && close()}>
      <DialogContent className="max-w-md w-full bg-white dark:bg-slate-900 border border-[var(--card-border)] dark:border-slate-800 rounded-3xl p-6 shadow-2xl">
        <DialogHeader className="space-y-1 text-center">
          <div className="w-12 h-12 rounded-2xl bg-teal-100 dark:bg-teal-900/60 text-teal-700 dark:text-teal-300 flex items-center justify-center mx-auto mb-2">
            <Music className="w-6 h-6" />
          </div>
          <DialogTitle className="text-xl font-bold text-slate-900 dark:text-white">
            {mm.title}
          </DialogTitle>
          <DialogDescription className="text-xs text-slate-500 dark:text-slate-400">
            {phase === "playing_sequence"
              ? mm.descListen
              : phase === "player_turn"
              ? mm.descReplay
              : phase === "feedback"
              ? mm.descCheck
              : mm.descDefault}
          </DialogDescription>
        </DialogHeader>

        {phase !== "result" ? (
          <div className="space-y-6 my-4">
            {/* Round progress */}
            <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
              <span>{interpolate(sh.roundOf, { round, total: maxRounds })}</span>
              <span>{mm.sequenceLabel}: {sequence.length} {mm.notesUnit}</span>
            </div>
            <Progress value={(round / maxRounds) * 100} className="h-2 bg-slate-100 dark:bg-slate-800" />

            {/* Note sequence status beads */}
            <div className="flex justify-center gap-2 py-2">
              {sequence.map((_, idx) => {
                const filled = playerSequence.length > idx;
                return (
                  <span
                    key={idx}
                    className={`w-3 h-3 rounded-full transition-all duration-200 ${
                      filled
                        ? "bg-teal-600 scale-110"
                        : "bg-slate-200 dark:bg-slate-700"
                    }`}
                  />
                );
              })}
            </div>

            {/* 5 Pentatonic Chime Pads */}
            <div className="grid grid-cols-5 gap-2 pt-2">
              {CHIMES.map((chime) => {
                const isLit = activePad === chime.id;
                return (
                  <button
                    key={chime.id}
                    type="button"
                    onClick={() => handlePadTap(chime.id)}
                    disabled={phase !== "player_turn"}
                    aria-label={mm.chimes[chime.id] || chime.label}
                    className={`h-28 rounded-2xl flex flex-col items-center justify-end pb-3 text-white font-bold text-xs shadow-md transition-all duration-150 select-none ${
                      chime.color
                    } ${
                      isLit
                        ? `ring-4 ${chime.ring} scale-105 brightness-125 shadow-xl`
                        : "opacity-90 hover:opacity-100"
                    } ${phase !== "player_turn" ? "cursor-default" : "active:scale-95"}`}
                  >
                    <Volume2 className={`w-4 h-4 mb-2 ${isLit ? "animate-bounce" : "opacity-80"}`} />
                    <span>{chime.note}</span>
                  </button>
                );
              })}
            </div>
          </div>
        ) : (
          /* Results View */
          <div className="py-6 text-center space-y-4">
            <div className="w-16 h-16 rounded-3xl bg-teal-100 dark:bg-teal-900 text-teal-700 dark:text-teal-300 flex items-center justify-center mx-auto">
              <Sparkles className="w-8 h-8" />
            </div>
            <h3 className="text-2xl font-bold text-slate-900 dark:text-white">
              {mm.completeTitle}
            </h3>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              {interpolate(mm.completedDesc, { correct: correctRounds, total: maxRounds })}
            </p>
            <div className="p-4 bg-slate-50 dark:bg-slate-800/50 rounded-2xl flex justify-around text-center text-sm font-semibold">
              <div>
                <div className="text-xs text-slate-400">{sh.score}</div>
                <div className="text-lg text-teal-700 dark:text-teal-400 font-black">
                  {Math.round((correctRounds / maxRounds) * 100)}%
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-400">{sh.accuracy}</div>
                <div className="text-lg text-slate-800 dark:text-slate-200 font-black">
                  {Math.round((correctRounds / maxRounds) * 100)}%
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-400">{sh.errors}</div>
                <div className="text-lg text-rose-600 font-black">{errors}</div>
              </div>
            </div>

            <button
              onClick={close}
              disabled={saving}
              className="w-full py-3.5 rounded-2xl bg-teal-700 hover:bg-teal-800 text-white font-bold shadow-lg transition-all"
            >
              {saving ? sh.savingSession : sh.continueBtn}
            </button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
