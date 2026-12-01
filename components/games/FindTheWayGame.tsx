"use client";

import React, { useState, useEffect, useCallback } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "../ui/dialog";
import { useTranslation } from "@/lib/i18n";

type Props = {
  level: number;
  close: () => void;
  save: (score: number, duration: number, raw?: Record<string, unknown>) => Promise<void>;
  language: string;
  t: Record<string, string>;
};

// 5x5 Maze grids: 0 = Path, 1 = Wall, 2 = Start, 3 = Goal
const MAZES = [
  // Maze 1 (Level 1)
  [
    [2, 0, 1, 0, 0],
    [1, 0, 1, 0, 1],
    [0, 0, 0, 0, 1],
    [0, 1, 1, 0, 0],
    [0, 0, 0, 1, 3],
  ],
  // Maze 2 (Level 2)
  [
    [2, 0, 0, 0, 1],
    [1, 1, 1, 0, 1],
    [0, 0, 0, 0, 0],
    [0, 1, 1, 1, 0],
    [0, 0, 0, 1, 3],
  ],
  // Maze 3 (Level 3)
  [
    [2, 0, 0, 1, 0],
    [1, 1, 0, 1, 0],
    [0, 0, 0, 0, 0],
    [0, 1, 1, 0, 1],
    [0, 0, 1, 0, 3],
  ],
  // Maze 4 (Level 4+)
  [
    [2, 0, 1, 0, 0],
    [0, 1, 1, 0, 1],
    [0, 0, 0, 0, 0],
    [1, 1, 0, 1, 0],
    [0, 0, 0, 1, 3],
  ],
];

export function FindTheWayGame({ level, close, save }: Props) {
  const { dict, interpolate } = useTranslation();
  const fw = dict.games.findWay;
  const sh = dict.games.shared;
  const maze = MAZES[(level - 1) % MAZES.length] || MAZES[0];
  const [pos, setPos] = useState<[number, number]>([0, 0]);
  const [moves, setMoves] = useState(0);
  const [wrongTurns, setWrongTurns] = useState(0);
  const [hitWall, setHitWall] = useState(false);
  const [phase, setPhase] = useState<"playing" | "result">("playing");
  const [startedAt] = useState(Date.now());

  const move = useCallback(
    (dr: number, dc: number) => {
      if (phase !== "playing") return;
      const nr = pos[0] + dr;
      const nc = pos[1] + dc;

      // Check boundary and wall
      if (nr < 0 || nr >= 5 || nc < 0 || nc >= 5 || maze[nr][nc] === 1) {
        setWrongTurns((w) => w + 1);
        setHitWall(true);
        setTimeout(() => setHitWall(false), 400);
        return;
      }

      setMoves((m) => m + 1);
      setPos([nr, nc]);

      if (maze[nr][nc] === 3) {
        setPhase("result");
      }
    },
    [phase, pos, maze]
  );

  // Keyboard controls for elderly desktop users
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (phase !== "playing") return;
      if (e.key === "ArrowUp" || e.key === "w" || e.key === "W") {
        e.preventDefault();
        move(-1, 0);
      } else if (e.key === "ArrowDown" || e.key === "s" || e.key === "S") {
        e.preventDefault();
        move(1, 0);
      } else if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") {
        e.preventDefault();
        move(0, -1);
      } else if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") {
        e.preventDefault();
        move(0, 1);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [phase, move]);

  const duration = Math.max(1, Math.round((Date.now() - startedAt) / 1000));
  const score = Math.max(40, Math.min(100, Math.round(100 - wrongTurns * 5 - Math.max(0, moves - 10) * 3)));

  return (
    <Dialog open onOpenChange={(v) => !v && close()}>
      <DialogContent className="game-dialog advanced-game max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <span>🧭</span> {fw.title}
          </DialogTitle>
          <DialogDescription>
            {phase === "result"
              ? fw.doneDesc
              : `${fw.guideText} · ${sh.levelPrefix} ${level}`}
          </DialogDescription>
        </DialogHeader>

        {phase === "playing" ? (
          <div className="space-y-4 py-2 text-center">
            {/* 5x5 Maze Display */}
            <div
              className={`inline-grid grid-cols-5 gap-2 p-4 bg-slate-100 border-2 ${
                hitWall ? "border-amber-400 bg-amber-50/50" : "border-slate-300"
              } rounded-3xl mx-auto shadow-inner transition-colors`}
            >
              {maze.map((row, r) =>
                row.map((cell, c) => {
                  const isPlayer = pos[0] === r && pos[1] === c;
                  const isWall = cell === 1;
                  const isGoal = cell === 3;
                  const isStart = cell === 2;

                  return (
                    <div
                      key={`${r}-${c}`}
                      className={`w-12 h-12 sm:w-14 sm:h-14 rounded-2xl flex items-center justify-center font-bold text-xl sm:text-2xl transition-all select-none ${
                        isPlayer
                          ? "bg-indigo-600 text-white shadow-lg ring-4 ring-indigo-200 scale-105 z-10"
                          : isWall
                          ? "bg-slate-800 text-slate-400 border border-slate-700"
                          : isGoal
                          ? "bg-emerald-500 text-white shadow-md animate-bounce"
                          : isStart
                          ? "bg-sky-100 text-sky-800 border border-sky-300"
                          : "bg-white border border-[var(--card-border)] shadow-xs"
                      }`}
                    >
                      {isPlayer ? "🚶" : isGoal ? "🏁" : isStart ? "S" : isWall ? "🧱" : ""}
                    </div>
                  );
                })
              )}
            </div>

            {/* Stats */}
            <div className="flex justify-center items-center gap-6 text-sm font-semibold text-slate-600">
              <span className="px-3 py-1 bg-slate-100 rounded-xl">{fw.movesLabel}: <b className="text-slate-900">{moves}</b></span>
              <span className="px-3 py-1 bg-slate-100 rounded-xl">{fw.blockedStepsLabel}: <b className="text-rose-600">{wrongTurns}</b></span>
            </div>

            {/* Directional Pad - Large, High Contrast, Unmistakable SVGs */}
            <div className="pt-2">
              <p className="text-xs text-slate-400 mb-2 font-medium">
                {fw.arrowHint}
              </p>
              <div className="flex flex-col items-center gap-2">
                {/* UP Button */}
                <button
                  type="button"
                  onClick={() => move(-1, 0)}
                  className="w-16 h-16 sm:w-20 sm:h-20 min-w-[64px] min-h-[64px] rounded-2xl bg-indigo-600 hover:bg-indigo-700 active:bg-indigo-800 text-white flex flex-col items-center justify-center shadow-lg active:scale-95 transition-all border-2 border-indigo-400/40 focus:outline-hidden focus:ring-4 focus:ring-indigo-300"
                  aria-label={fw.upAria}
                  title={fw.upAria}
                >
                  <svg
                    width="32"
                    height="32"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="#FFFFFF"
                    strokeWidth="3.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="shrink-0 drop-shadow-sm"
                  >
                    <path d="m18 15-6-6-6 6" />
                  </svg>
                  <span className="text-[10px] font-extrabold tracking-wider mt-0.5 text-indigo-100">{fw.upLabel}</span>
                </button>

                {/* LEFT, DOWN, RIGHT Buttons */}
                <div className="flex gap-3 sm:gap-5 justify-center">
                  <button
                    type="button"
                    onClick={() => move(0, -1)}
                    className="w-16 h-16 sm:w-20 sm:h-20 min-w-[64px] min-h-[64px] rounded-2xl bg-indigo-600 hover:bg-indigo-700 active:bg-indigo-800 text-white flex flex-col items-center justify-center shadow-lg active:scale-95 transition-all border-2 border-indigo-400/40 focus:outline-hidden focus:ring-4 focus:ring-indigo-300"
                    aria-label={fw.leftAria}
                    title={fw.leftAria}
                  >
                    <svg
                      width="32"
                      height="32"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="#FFFFFF"
                      strokeWidth="3.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      className="shrink-0 drop-shadow-sm"
                    >
                      <path d="m15 18-6-6 6-6" />
                    </svg>
                    <span className="text-[10px] font-extrabold tracking-wider mt-0.5 text-indigo-100">{fw.leftLabel}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => move(1, 0)}
                    className="w-16 h-16 sm:w-20 sm:h-20 min-w-[64px] min-h-[64px] rounded-2xl bg-indigo-600 hover:bg-indigo-700 active:bg-indigo-800 text-white flex flex-col items-center justify-center shadow-lg active:scale-95 transition-all border-2 border-indigo-400/40 focus:outline-hidden focus:ring-4 focus:ring-indigo-300"
                    aria-label={fw.downAria}
                    title={fw.downAria}
                  >
                    <svg
                      width="32"
                      height="32"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="#FFFFFF"
                      strokeWidth="3.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      className="shrink-0 drop-shadow-sm"
                    >
                      <path d="m6 9 6 6 6-6" />
                    </svg>
                    <span className="text-[10px] font-extrabold tracking-wider mt-0.5 text-indigo-100">{fw.downLabel}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => move(0, 1)}
                    className="w-16 h-16 sm:w-20 sm:h-20 min-w-[64px] min-h-[64px] rounded-2xl bg-indigo-600 hover:bg-indigo-700 active:bg-indigo-800 text-white flex flex-col items-center justify-center shadow-lg active:scale-95 transition-all border-2 border-indigo-400/40 focus:outline-hidden focus:ring-4 focus:ring-indigo-300"
                    aria-label={fw.rightAria}
                    title={fw.rightAria}
                  >
                    <svg
                      width="32"
                      height="32"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="#FFFFFF"
                      strokeWidth="3.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      className="shrink-0 drop-shadow-sm"
                    >
                      <path d="m9 18 6-6-6-6" />
                    </svg>
                    <span className="text-[10px] font-extrabold tracking-wider mt-0.5 text-indigo-100">{fw.rightLabel}</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="text-center py-6 space-y-4">
            <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto text-3xl">
              🏁
            </div>
            <h3 className="text-xl font-bold text-slate-800">{fw.goalTitle}</h3>
            <div className="text-4xl font-extrabold text-emerald-600">{score}/100</div>
            <p className="text-sm text-slate-600">
              {interpolate(fw.completedSummary, { moves, seconds: duration })}
            </p>
            <button
              type="button"
              onClick={() =>
                save(score, duration, {
                  moves,
                  wrongTurns,
                  completionTimeMs: duration * 1000,
                })
              }
              className="w-full py-3.5 rounded-xl bg-emerald-600 text-white font-semibold hover:bg-emerald-700 shadow-md transition active:scale-95"
            >
              {sh.saveContinue}
            </button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
