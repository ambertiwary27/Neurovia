"use client";

import React, { useState, useEffect, useRef } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "../ui/dialog";
import { Progress } from "../ui/progress";
import { Sparkles, Check, RotateCcw } from "lucide-react";

type Props = {
  level: number;
  close: () => void;
  save: (score: number, duration: number, raw?: Record<string, unknown>) => Promise<void>;
  language: string;
  t: Record<string, string>;
};

const COLOR_PALETTE = [
  { name: "Rose", color: "#F472B6", label: "Pink" },
  { name: "Mint", color: "#34D399", label: "Green" },
  { name: "Sky", color: "#60A5FA", label: "Blue" },
  { name: "Amber", color: "#FBBF24", label: "Yellow" },
  { name: "Purple", color: "#A78BFA", label: "Purple" },
  { name: "Orange", color: "#FB923C", label: "Orange" },
];

export function ColorRecallGame({ level, close, save, language, t }: Props) {
  const gridSize = level >= 15 ? 9 : 4; // 2x2 or 3x3
  const availableColors = COLOR_PALETTE.slice(0, level >= 10 ? 6 : 4);

  const [round, setRound] = useState(0);
  const [phase, setPhase] = useState<"memorize" | "recall" | "feedback" | "result">("memorize");
  const [targetGrid, setTargetGrid] = useState<string[]>([]);
  const [playerGrid, setPlayerGrid] = useState<string[]>([]);
  const [selectedColor, setSelectedColor] = useState<string>(availableColors[0].color);
  const [correctRounds, setCorrectRounds] = useState(0);
  const [totalErrors, setTotalErrors] = useState(0);
  const [startedAt] = useState(Date.now());
  const [countdown, setCountdown] = useState(3);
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
    setCountdown(Math.max(2, 4 - Math.floor(level / 15)));
  };

  useEffect(() => {
    generateRound();
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [round]);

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
    }, 1800);
  };

  const isFilled = playerGrid.every((c) => c !== "");
  const durationSeconds = Math.max(1, Math.round((Date.now() - startedAt) / 1000));
  const finalScore = Math.max(0, Math.min(100, Math.round((correctRounds / 5) * 80 + Math.max(0, 20 - totalErrors * 2))));

  return (
    <Dialog open onOpenChange={(v) => !v && close()}>
      <DialogContent className="game-dialog advanced-game max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <span>🎨</span> Color Recall
          </DialogTitle>
          <DialogDescription>
            {phase === "result"
              ? "Exercise completed"
              : `Round ${round + 1} / 5 · Level ${level}`}
          </DialogDescription>
        </DialogHeader>

        {phase !== "result" ? (
          <div className="space-y-4 py-2">
            <Progress value={((round + (phase === "recall" ? 0.5 : 0)) / 5) * 100} />

            {phase === "memorize" && (
              <div className="text-center space-y-3">
                <p className="text-sm font-medium text-amber-700 bg-amber-50 rounded-lg py-1.5">
                  Remember the colors! ({countdown}s)
                </p>
                <div
                  className="grid gap-3 mx-auto justify-center"
                  style={{
                    gridTemplateColumns: `repeat(${gridSize === 9 ? 3 : 2}, minmax(0, 72px))`,
                  }}
                >
                  {targetGrid.map((col, idx) => (
                    <div
                      key={idx}
                      className="w-18 h-18 rounded-2xl shadow-sm border border-slate-200 transition-all"
                      style={{ backgroundColor: col }}
                    />
                  ))}
                </div>
              </div>
            )}

            {(phase === "recall" || phase === "feedback") && (
              <div className="text-center space-y-4">
                <p className="text-sm font-medium text-slate-700">
                  {phase === "feedback"
                    ? "Reviewing your recall..."
                    : "Fill the grid with the colors you saw"}
                </p>

                {/* Grid */}
                <div
                  className="grid gap-3 mx-auto justify-center"
                  style={{
                    gridTemplateColumns: `repeat(${gridSize === 9 ? 3 : 2}, minmax(0, 72px))`,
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
                        className={`w-18 h-18 rounded-2xl border-2 transition-all flex items-center justify-center font-bold text-lg ${
                          !col ? "border-dashed border-slate-300 bg-slate-50 hover:bg-slate-100" : "border-slate-400"
                        }`}
                        style={{ backgroundColor: col || undefined }}
                      >
                        {phase === "feedback" && (
                          <span className="text-white drop-shadow-md">
                            {isCorrect ? "✓" : "✗"}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>

                {/* Palette */}
                {phase === "recall" && (
                  <div className="space-y-2 pt-2 border-t border-slate-100">
                    <p className="text-xs text-slate-500 font-medium">Select a color to paint:</p>
                    <div className="flex gap-2 justify-center flex-wrap">
                      {availableColors.map((c) => (
                        <button
                          key={c.name}
                          type="button"
                          onClick={() => setSelectedColor(c.color)}
                          className={`w-10 h-10 rounded-full border-2 transition-transform ${
                            selectedColor === c.color ? "scale-115 border-slate-800 shadow-md" : "border-white"
                          }`}
                          style={{ backgroundColor: c.color }}
                          aria-label={c.label}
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
                    className="w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold shadow disabled:opacity-50 transition-all flex items-center justify-center gap-2"
                  >
                    <Check className="w-5 h-5" /> Check Colors
                  </button>
                )}
              </div>
            )}
          </div>
        ) : (
          <div className="text-center py-6 space-y-4">
            <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto text-3xl">
              🎨
            </div>
            <h3 className="text-xl font-bold text-slate-800">Exercise Complete</h3>
            <div className="text-4xl font-extrabold text-emerald-600">{finalScore}/100</div>
            <p className="text-sm text-slate-600">
              {correctRounds} of 5 perfect grids · Visual memory & pattern recall
            </p>
            <button
              type="button"
              onClick={() =>
                save(finalScore, durationSeconds, {
                  accuracy: correctRounds / 5,
                  errors: totalErrors,
                  attempts: 5,
                  gridSize,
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
