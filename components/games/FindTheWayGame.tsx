"use client";

import React, { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "../ui/dialog";
import { ArrowUp, ArrowDown, ArrowLeft, ArrowRight, RotateCcw, Flag } from "lucide-react";

type Props = {
  level: number;
  close: () => void;
  save: (score: number, duration: number, raw?: Record<string, unknown>) => Promise<void>;
  language: string;
  t: Record<string, string>;
};

// 5x5 Maze grid: 0 = Path, 1 = Wall, 2 = Start, 3 = Goal
const MAZES = [
  [
    [2, 0, 1, 0, 0],
    [1, 0, 1, 0, 1],
    [0, 0, 0, 0, 1],
    [0, 1, 1, 0, 0],
    [0, 0, 0, 1, 3],
  ],
  [
    [2, 0, 0, 0, 1],
    [1, 1, 1, 0, 1],
    [0, 0, 0, 0, 0],
    [0, 1, 1, 1, 0],
    [0, 0, 0, 1, 3],
  ],
];

export function FindTheWayGame({ level, close, save, language, t }: Props) {
  const maze = MAZES[level % MAZES.length];
  const [pos, setPos] = useState<[number, number]>([0, 0]);
  const [moves, setMoves] = useState(0);
  const [wrongTurns, setWrongTurns] = useState(0);
  const [phase, setPhase] = useState<"playing" | "result">("playing");
  const [startedAt] = useState(Date.now());

  const move = (dr: number, dc: number) => {
    if (phase !== "playing") return;
    const nr = pos[0] + dr;
    const nc = pos[1] + dc;

    if (nr < 0 || nr >= 5 || nc < 0 || nc >= 5 || maze[nr][nc] === 1) {
      setWrongTurns((w) => w + 1);
      return;
    }

    setMoves((m) => m + 1);
    setPos([nr, nc]);

    if (maze[nr][nc] === 3) {
      setPhase("result");
    }
  };

  const duration = Math.max(1, Math.round((Date.now() - startedAt) / 1000));
  // Score based on optimal moves (~8) vs actual moves and wrong turns
  const score = Math.max(40, Math.min(100, Math.round(100 - wrongTurns * 5 - Math.max(0, moves - 10) * 3)));

  return (
    <Dialog open onOpenChange={(v) => !v && close()}>
      <DialogContent className="game-dialog advanced-game max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <span>🧭</span> Find The Way
          </DialogTitle>
          <DialogDescription>
            {phase === "result"
              ? "Navigation complete"
              : `Navigate from Start to Goal · Level ${level}`}
          </DialogDescription>
        </DialogHeader>

        {phase === "playing" ? (
          <div className="space-y-4 py-2 text-center">
            {/* 5x5 Maze Display */}
            <div className="inline-grid grid-cols-5 gap-1.5 p-3.5 bg-slate-100 border border-slate-200 rounded-3xl mx-auto shadow-inner">
              {maze.map((row, r) =>
                row.map((cell, c) => {
                  const isPlayer = pos[0] === r && pos[1] === c;
                  const isWall = cell === 1;
                  const isGoal = cell === 3;
                  const isStart = cell === 2;

                  return (
                    <div
                      key={`${r}-${c}`}
                      className={`w-12 h-12 rounded-xl flex items-center justify-center font-bold text-lg transition-all ${
                        isPlayer
                          ? "bg-indigo-600 text-white shadow-md scale-105 z-10"
                          : isWall
                          ? "bg-slate-700 rounded-lg"
                          : isGoal
                          ? "bg-emerald-500 text-white shadow-sm"
                          : isStart
                          ? "bg-sky-100 text-sky-700"
                          : "bg-white"
                      }`}
                    >
                      {isPlayer ? "🚶" : isGoal ? "🏁" : isStart ? "S" : ""}
                    </div>
                  );
                })
              )}
            </div>

            {/* Stats */}
            <div className="flex justify-center gap-6 text-xs font-semibold text-slate-500">
              <span>Moves: <b>{moves}</b></span>
              <span>Wrong turns: <b>{wrongTurns}</b></span>
            </div>

            {/* Directional Pad */}
            <div className="flex flex-col items-center gap-2 pt-2">
              <button
                type="button"
                onClick={() => move(-1, 0)}
                className="w-14 h-14 rounded-2xl bg-slate-800 hover:bg-slate-900 text-white flex items-center justify-center shadow-md active:scale-95 transition"
                aria-label="Move Up"
              >
                <ArrowUp className="w-6 h-6" />
              </button>
              <div className="flex gap-4">
                <button
                  type="button"
                  onClick={() => move(0, -1)}
                  className="w-14 h-14 rounded-2xl bg-slate-800 hover:bg-slate-900 text-white flex items-center justify-center shadow-md active:scale-95 transition"
                  aria-label="Move Left"
                >
                  <ArrowLeft className="w-6 h-6" />
                </button>
                <button
                  type="button"
                  onClick={() => move(1, 0)}
                  className="w-14 h-14 rounded-2xl bg-slate-800 hover:bg-slate-900 text-white flex items-center justify-center shadow-md active:scale-95 transition"
                  aria-label="Move Down"
                >
                  <ArrowDown className="w-6 h-6" />
                </button>
                <button
                  type="button"
                  onClick={() => move(0, 1)}
                  className="w-14 h-14 rounded-2xl bg-slate-800 hover:bg-slate-900 text-white flex items-center justify-center shadow-md active:scale-95 transition"
                  aria-label="Move Right"
                >
                  <ArrowRight className="w-6 h-6" />
                </button>
              </div>
            </div>
          </div>
        ) : (
          <div className="text-center py-6 space-y-4">
            <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto text-3xl">
              🏁
            </div>
            <h3 className="text-xl font-bold text-slate-800">Goal Reached!</h3>
            <div className="text-4xl font-extrabold text-emerald-600">{score}/100</div>
            <p className="text-sm text-slate-600">
              Completed in {moves} moves ({duration}s) · Visuospatial planning & attention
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
