"use client";

import React, { useState, useEffect, useRef } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "../ui/dialog";
import { Progress } from "../ui/progress";
import { Eye, Sparkles } from "lucide-react";
import { useTranslation } from "@/lib/i18n";

type Props = {
  level: number;
  close: () => void;
  save: (score: number, duration: number, raw?: Record<string, unknown>) => Promise<void>;
  language: string;
  t: Record<string, string>;
};

type SceneItem = {
  id: number;
  symbol: string;
  name: string;
  x: number; // percentage
  y: number; // percentage
  isDifferent: boolean;
  diffSymbol?: string;
  found?: boolean;
};

const BASE_ITEMS = [
  { id: 1, symbol: "☀️", name: "Sun", diffSymbol: "🌤️" },
  { id: 2, symbol: "🌸", name: "Flower", diffSymbol: "🌻" },
  { id: 3, symbol: "🏠", name: "House", diffSymbol: "🏡" },
  { id: 4, symbol: "🌳", name: "Tree", diffSymbol: "🌲" },
  { id: 5, symbol: "🦋", name: "Butterfly", diffSymbol: "🐝" },
  { id: 6, symbol: "🍎", name: "Apple", diffSymbol: "🍐" },
  { id: 7, symbol: "🐦", name: "Bird", diffSymbol: "🦉" },
  { id: 8, symbol: "⛵", name: "Boat", diffSymbol: "🚢" },
];

export function SpotDifferenceGame({ level, close, save }: Props) {
  const { dict, interpolate } = useTranslation();
  const sd = dict.games.spotDiff;
  const sh = dict.games.shared;
  const [items, setItems] = useState<SceneItem[]>([]);
  const [totalDiffs, setTotalDiffs] = useState(3);
  const [foundIds, setFoundIds] = useState<Set<number>>(new Set());
  const [misses, setMisses] = useState(0);
  const [phase, setPhase] = useState<"playing" | "result">("playing");
  const [saving, setSaving] = useState(false);

  const gameStartTimeRef = useRef<number>(Date.now());

  useEffect(() => {
    gameStartTimeRef.current = Date.now();
    const diffCount = level >= 15 ? 4 : 3;
    setTotalDiffs(diffCount);

    // Pick 6 random items
    const selected = [...BASE_ITEMS].sort(() => Math.random() - 0.5).slice(0, 6);

    // Positions on a 3x2 grid with jitter
    const gridPositions = [
      { x: 20, y: 25 },
      { x: 50, y: 20 },
      { x: 80, y: 25 },
      { x: 20, y: 70 },
      { x: 50, y: 75 },
      { x: 80, y: 70 },
    ];

    // Pick which items have differences
    const diffIndices = new Set<number>();
    while (diffIndices.size < diffCount) {
      diffIndices.add(Math.floor(Math.random() * selected.length));
    }

    const sceneItems: SceneItem[] = selected.map((base, idx) => ({
      id: base.id,
      symbol: base.symbol,
      name: base.name,
      x: gridPositions[idx].x,
      y: gridPositions[idx].y,
      isDifferent: diffIndices.has(idx),
      diffSymbol: diffIndices.has(idx) ? base.diffSymbol : base.symbol,
    }));

    setItems(sceneItems);
  }, [level]);

  const handleTapModifiedItem = (item: SceneItem) => {
    if (phase !== "playing") return;

    if (item.isDifferent) {
      if (!foundIds.has(item.id)) {
        const nextFound = new Set(foundIds);
        nextFound.add(item.id);
        setFoundIds(nextFound);

        if (nextFound.size === totalDiffs) {
          setTimeout(() => {
            finishGame(nextFound.size, misses);
          }, 600);
        }
      }
    } else {
      setMisses((m) => m + 1);
    }
  };

  const finishGame = async (foundCount: number, errorCount: number) => {
    setPhase("result");
    setSaving(true);
    const duration = Math.round((Date.now() - gameStartTimeRef.current) / 1000);
    const accuracy = totalDiffs > 0 ? foundCount / (foundCount + errorCount || 1) : 1;
    const finalScore = Math.max(30, Math.min(100, Math.round(accuracy * 100)));

    try {
      await save(finalScore, duration, {
        accuracy,
        completionTimeMs: duration * 1000,
        errors: errorCount,
        differences_found: foundCount,
        score: finalScore,
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open onOpenChange={(open) => !open && close()}>
      <DialogContent className="max-w-xl w-full bg-white dark:bg-slate-900 border border-[var(--card-border)] dark:border-slate-800 rounded-3xl p-6 shadow-2xl">
        <DialogHeader className="space-y-1 text-center">
          <div className="w-12 h-12 rounded-2xl bg-amber-100 dark:bg-amber-900/60 text-amber-700 dark:text-amber-300 flex items-center justify-center mx-auto mb-2">
            <Eye className="w-6 h-6" />
          </div>
          <DialogTitle className="text-xl font-bold text-slate-900 dark:text-white">
            {sd.title}
          </DialogTitle>
          <DialogDescription className="text-xs text-slate-500 dark:text-slate-400">
            {phase === "playing"
              ? `${sd.foundLabel}: ${foundIds.size} / ${totalDiffs} ${sd.differencesUnit}`
              : sd.doneDesc}
          </DialogDescription>
        </DialogHeader>

        {phase === "playing" ? (
          <div className="space-y-4 my-2">
            {/* Status */}
            <div className="flex justify-between items-center text-xs font-semibold text-slate-600 dark:text-slate-300">
              <span className="text-teal-700 dark:text-teal-400 font-bold">
                {sd.foundLabel}: {foundIds.size} / {totalDiffs} {sd.differencesUnit}
              </span>
              <span>{sd.errorsLabel}: {misses}</span>
            </div>
            <Progress value={(foundIds.size / totalDiffs) * 100} className="h-2 bg-slate-100 dark:bg-slate-800" />

            {/* Side by side scene comparison */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
              {/* Left Panel: Original */}
              <div className="relative h-56 bg-slate-50 dark:bg-slate-800/40 rounded-2xl border border-[var(--card-border)] dark:border-slate-700 p-2 overflow-hidden shadow-inner">
                <span className="absolute top-2 left-2 text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-lg bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200">
                  {sd.panelA}
                </span>
                {items.map((item) => (
                  <div
                    key={item.id}
                    style={{ left: `${item.x}%`, top: `${item.y}%` }}
                    className="absolute -translate-x-1/2 -translate-y-1/2 text-4xl select-none"
                  >
                    {item.symbol}
                  </div>
                ))}
              </div>

              {/* Right Panel: Modified (Interactive) */}
              <div className="relative h-56 bg-teal-50/40 dark:bg-teal-950/20 rounded-2xl border-2 border-teal-300 dark:border-teal-700 p-2 overflow-hidden shadow-inner">
                <span className="absolute top-2 left-2 text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-lg bg-teal-600 text-white shadow-sm">
                  {sd.panelB}
                </span>
                {items.map((item) => {
                  const isFound = foundIds.has(item.id);
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleTapModifiedItem(item)}
                      style={{ left: `${item.x}%`, top: `${item.y}%` }}
                      className={`absolute -translate-x-1/2 -translate-y-1/2 text-4xl p-2 rounded-2xl transition-transform active:scale-90 ${
                        isFound
                          ? "ring-4 ring-emerald-500 bg-emerald-100 dark:bg-emerald-900/60 scale-110"
                          : "hover:scale-110 cursor-pointer"
                      }`}
                    >
                      {item.diffSymbol}
                      {isFound && (
                        <span className="absolute -top-1 -right-1 w-5 h-5 bg-emerald-600 text-white rounded-full flex items-center justify-center text-[10px] shadow">
                          ✓
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        ) : (
          /* Results */
          <div className="py-6 text-center space-y-4">
            <div className="w-16 h-16 rounded-3xl bg-amber-100 dark:bg-amber-900 text-amber-700 dark:text-amber-300 flex items-center justify-center mx-auto">
              <Sparkles className="w-8 h-8" />
            </div>
            <h3 className="text-2xl font-bold text-slate-900 dark:text-white">
              {sd.completeTitle}
            </h3>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              {interpolate(sd.spottedSummary, { count: foundIds.size })}
            </p>

            <div className="p-4 bg-slate-50 dark:bg-slate-800/50 rounded-2xl flex justify-around text-center text-sm font-semibold">
              <div>
                <div className="text-xs text-slate-400">{sd.differencesMetric}</div>
                <div className="text-lg text-emerald-600 font-black">
                  {foundIds.size}/{totalDiffs}
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-400">{sd.mistakesMetric}</div>
                <div className="text-lg text-slate-800 dark:text-slate-200 font-black">{misses}</div>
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
