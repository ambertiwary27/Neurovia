"use client";

import React, { useState, useEffect, useRef } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "../ui/dialog";
import { Progress } from "../ui/progress";
import { Sparkles, Check, ArrowRight, Trophy } from "lucide-react";
import { useTranslation } from "@/lib/i18n";

type Props = {
  level: number;
  close: () => void;
  save: (score: number, duration: number, raw?: Record<string, unknown>) => Promise<void>;
  language: string;
  t: Record<string, string>;
};

const COLOR_HEX = ["#F43F5E", "#10B981", "#0EA5E9", "#F59E0B", "#8B5CF6", "#F97316"];

export function ColorRecallGame({ level: initialLevel, close, save }: Props) {
  const { dict, interpolate } = useTranslation();
  const cr = dict.games.colorRecall;
  const sh = dict.games.shared;
  const COLOR_PALETTE = COLOR_HEX.map((color, idx) => ({
    name: cr.colors[idx]?.name || `Color ${idx + 1}`,
    label: cr.colors[idx]?.label || `Color ${idx + 1}`,
    color,
  }));
  // Support real session level progression
  const [currentLevel, setCurrentLevel] = useState(Math.max(1, initialLevel || 1));
  const [levelTransitionMessage, setLevelTransitionMessage] = useState<string | null>(null);

  // Logical difficulty scaling by level
  const gridSize = currentLevel >= 8 ? 9 : 4; // 2x2 for L1-7, 3x3 for L8+
  const colorCount = currentLevel <= 3 ? 3 : currentLevel <= 7 ? 4 : 6;
  const availableColors = COLOR_PALETTE.slice(0, colorCount);
  const displaySeconds = currentLevel <= 3 ? 4 : currentLevel <= 7 ? 3 : 2;

  const [round, setRound] = useState(0);
  const [phase, setPhase] = useState<"memorize" | "recall" | "feedback" | "result">("memorize");
  const [targetGrid, setTargetGrid] = useState<string[]>([]);
  const [playerGrid, setPlayerGrid] = useState<string[]>([]);
  const [selectedColor, setSelectedColor] = useState<string>(availableColors[0].color);
  const [correctRounds, setCorrectRounds] = useState(0);
  const [totalErrors, setTotalErrors] = useState(0);
  const [startedAt, setStartedAt] = useState(Date.now());
  const [countdown, setCountdown] = useState(displaySeconds);
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  const generateRound = () => {
    const grid: string[] = [];
    for (let i = 0; i < gridSize; i++) {
      const randomColor = availableColors[Math.floor(Math.random() * availableColors.length)].color;
      grid.push(randomColor);
    }
    setTargetGrid(grid);
    setPlayerGrid(new Array(gridSize).fill(""));
    setPhase("memorize");
    setCountdown(displaySeconds);
  };

  // Generate a round when round or currentLevel changes
  useEffect(() => {
    generateRound();
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [round, currentLevel]);

  // Memorize countdown
  useEffect(() => {
    if (phase === "memorize") {
      timerRef.current = setInterval(() => {
        setCountdown((prev) => {
          if (prev <= 1) {
            if (timerRef.current) clearInterval(timerRef.current);
            setPhase("recall");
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

  const handleCellClick = (index: number) => {
    if (phase !== "recall") return;
    const next = [...playerGrid];
    next[index] = selectedColor;
    setPlayerGrid(next);
  };

  const handleCheck = () => {
    let errors = 0;
    for (let i = 0; i < gridSize; i++) {
      if (playerGrid[i] !== targetGrid[i]) errors++;
    }

    setTotalErrors((prev) => prev + errors);
    if (errors === 0) setCorrectRounds((prev) => prev + 1);

    setPhase("feedback");

    setTimeout(() => {
      if (round >= 4) {
        setPhase("result");
      } else {
        setRound((r) => r + 1);
      }
    }, 1500);
  };

  const handleContinueToNextLevel = async () => {
    // Save current level accomplishment
    await save(finalScore, durationSeconds, {
      accuracy: correctRounds / 5,
      errors: totalErrors,
      attempts: 5,
      gridSize,
      completedLevel: currentLevel,
    });

    const nextLvl = currentLevel + 1;
    setLevelTransitionMessage(`${sh.levelPrefix} ${currentLevel} → ${nextLvl} 🎉`);
    setTimeout(() => {
      setLevelTransitionMessage(null);
      setCurrentLevel(nextLvl);
      setRound(0);
      setCorrectRounds(0);
      setTotalErrors(0);
      setStartedAt(Date.now());
      setPhase("memorize");
    }, 1200);
  };

  const isFilled = playerGrid.every((c) => c !== "");
  const durationSeconds = Math.max(1, Math.round((Date.now() - startedAt) / 1000));
  const finalScore = Math.max(0, Math.min(100, Math.round((correctRounds / 5) * 80 + Math.max(0, 20 - totalErrors * 2))));
  const hasPassed = finalScore >= 70;

  return (
    <Dialog open onOpenChange={(v) => !v && close()}>
      <DialogContent className="game-dialog advanced-game max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <span>🎨</span> {cr.title}
          </DialogTitle>
          <DialogDescription>
            {phase === "result"
              ? `${sh.levelPrefix} ${currentLevel}`
              : `${interpolate(sh.roundOf, { round: round + 1, total: 5 })} · ${sh.levelPrefix} ${currentLevel} (${gridSize === 9 ? "3×3" : "2×2"})`}
          </DialogDescription>
        </DialogHeader>

        {levelTransitionMessage && (
          <div className="p-4 bg-emerald-500 text-white font-bold text-center rounded-2xl shadow-md animate-fade-in flex items-center justify-center gap-2">
            <Sparkles className="w-5 h-5 animate-spin" />
            <span>{levelTransitionMessage}</span>
          </div>
        )}

        {phase !== "result" ? (
          <div className="space-y-4 py-2">
            <Progress value={((round + (phase === "recall" ? 0.5 : 0)) / 5) * 100} />

            {phase === "memorize" && (
              <div className="text-center space-y-3">
                <p className="text-sm font-bold text-amber-900 bg-amber-100/80 rounded-xl py-2 px-4 inline-block shadow-xs">
                  {cr.memorizeDesc} ({countdown}s)
                </p>
                <div
                  className="grid gap-3 mx-auto justify-center p-3 bg-slate-100/70 rounded-3xl border border-[var(--card-border)]"
                  style={{
                    gridTemplateColumns: `repeat(${gridSize === 9 ? 3 : 2}, minmax(0, 76px))`,
                  }}
                >
                  {targetGrid.map((col, idx) => (
                    <div
                      key={idx}
                      className="w-18 h-18 sm:w-20 sm:h-20 rounded-2xl shadow-md border-2 border-white transition-all transform hover:scale-105"
                      style={{ backgroundColor: col }}
                    />
                  ))}
                </div>
              </div>
            )}

            {(phase === "recall" || phase === "feedback") && (
              <div className="text-center space-y-4">
                <p className="text-sm font-semibold text-slate-700">
                  {phase === "feedback"
                    ? cr.checkDesc
                    : cr.recallDesc}
                </p>

                {/* Grid */}
                <div
                  className="grid gap-3 mx-auto justify-center p-3 bg-slate-100/70 rounded-3xl border border-[var(--card-border)]"
                  style={{
                    gridTemplateColumns: `repeat(${gridSize === 9 ? 3 : 2}, minmax(0, 76px))`,
                  }}
                >
                  {playerGrid.map((col, idx) => {
                    const isCorrect = col === targetGrid[idx];
                    return (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => handleCellClick(idx)}
                        disabled={phase === "feedback"}
                        className={`w-18 h-18 sm:w-20 sm:h-20 rounded-2xl border-3 transition-all flex items-center justify-center font-bold text-xl shadow-xs active:scale-95 ${
                          !col ? "border-dashed border-slate-300 bg-white hover:bg-slate-50" : "border-white shadow-md"
                        }`}
                        style={{ backgroundColor: col || undefined }}
                      >
                        {phase === "feedback" && (
                          <span className="text-white drop-shadow-md text-2xl font-black">
                            {isCorrect ? "✓" : "✗"}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>

                {/* Palette */}
                {phase === "recall" && (
                  <div className="space-y-2 pt-2 border-t border-[var(--card-border)]">
                    <p className="text-xs text-slate-500 font-semibold">{cr.selectColorPrompt}</p>
                    <div className="flex gap-2.5 justify-center flex-wrap">
                      {availableColors.map((c) => (
                        <button
                          key={c.name}
                          type="button"
                          onClick={() => setSelectedColor(c.color)}
                          className={`w-11 h-11 rounded-full border-3 transition-transform ${
                            selectedColor === c.color ? "scale-115 border-slate-900 shadow-md ring-2 ring-slate-400" : "border-white shadow-xs"
                          }`}
                          style={{ backgroundColor: c.color }}
                          aria-label={c.label}
                          title={c.label}
                        />
                      ))}
                    </div>
                  </div>
                )}

                {phase === "recall" && (
                  <button
                    type="button"
                    onClick={handleCheck}
                    disabled={!isFilled}
                    className="w-full py-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 active:bg-emerald-800 text-white font-bold shadow-md disabled:opacity-50 transition-all flex items-center justify-center gap-2 active:scale-95"
                  >
                    <Check className="w-5 h-5" /> {cr.checkColorsBtn}
                  </button>
                )}
              </div>
            )}
          </div>
        ) : (
          <div className="text-center py-6 space-y-4">
            <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto text-3xl">
              {hasPassed ? <Trophy className="w-9 h-9 text-amber-500" /> : "🎨"}
            </div>
            <h3 className="text-xl font-bold text-slate-800">
              {hasPassed ? `${sh.levelPrefix} ${currentLevel} · ${cr.completeTitle}` : cr.completeTitle}
            </h3>
            <div className="text-4xl font-extrabold text-emerald-600">{finalScore}/100</div>
            <p className="text-sm text-slate-600 max-w-xs mx-auto">
              {interpolate(cr.perfectSummary, { correct: correctRounds })}
            </p>

            <div className="pt-2 flex flex-col gap-2.5">
              {hasPassed && currentLevel < 50 && (
                <button
                  type="button"
                  onClick={handleContinueToNextLevel}
                  className="w-full py-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold shadow-md transition flex items-center justify-center gap-2 active:scale-95"
                >
                  {interpolate(cr.continueLevelBtn, { level: currentLevel + 1 })} <ArrowRight className="w-4 h-4" />
                </button>
              )}

              <button
                type="button"
                onClick={() =>
                  save(finalScore, durationSeconds, {
                    accuracy: correctRounds / 5,
                    errors: totalErrors,
                    attempts: 5,
                    gridSize,
                    completedLevel: currentLevel,
                  }).then(() => close())
                }
                className={`w-full py-3.5 rounded-xl font-bold transition active:scale-95 ${
                  hasPassed
                    ? "bg-slate-100 hover:bg-slate-200 text-slate-700"
                    : "bg-emerald-600 hover:bg-emerald-700 text-white shadow-md"
                }`}
              >
                {sh.saveFinish}
              </button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
