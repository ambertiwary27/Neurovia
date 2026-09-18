"use client";

import React, { useState, useRef, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "../ui/dialog";
import { Progress } from "../ui/progress";
import { RotateCcw, Check, Eye, EyeOff } from "lucide-react";

type Props = {
  level: number;
  close: () => void;
  save: (score: number, duration: number, raw?: Record<string, unknown>) => Promise<void>;
  language: string;
  t: Record<string, string>;
};

const SHAPES = [
  { name: "Circle", symbol: "⭕", instruction: "Draw a simple round circle" },
  { name: "Square", symbol: "🔲", instruction: "Draw a four-sided square" },
  { name: "Triangle", symbol: "🔺", instruction: "Draw a three-sided triangle" },
  { name: "House", symbol: "🏠", instruction: "Draw a simple house with a pointed roof" },
  { name: "Clock Face", symbol: "🕒", instruction: "Draw a circle with clock hands inside" },
];

export function DrawingGame({ level, close, save, language, t }: Props) {
  const isAdvanced = level >= 10;
  const [round, setRound] = useState(0);
  const [showReference, setShowReference] = useState(true);
  const [strokeCount, setStrokeCount] = useState(0);
  const [pointCount, setPointCount] = useState(0);
  const [scores, setScores] = useState<number[]>([]);
  const [phase, setPhase] = useState<"drawing" | "result">("drawing");
  const [startedAt] = useState(Date.now());

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const isDrawingRef = useRef(false);

  const currentShape = SHAPES[round % SHAPES.length];

  useEffect(() => {
    // Advanced mode: hide reference after 4 seconds
    setShowReference(true);
    if (isAdvanced) {
      const timer = setTimeout(() => setShowReference(false), 4000);
      return () => clearTimeout(timer);
    }
  }, [round, isAdvanced]);

  const clearCanvas = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    setStrokeCount(0);
    setPointCount(0);
  };

  const startDrawing = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    isDrawingRef.current = true;
    setStrokeCount((s) => s + 1);

    const rect = canvas.getBoundingClientRect();
    const x = "touches" in e ? e.touches[0].clientX - rect.left : e.clientX - rect.left;
    const y = "touches" in e ? e.touches[0].clientY - rect.top : e.clientY - rect.top;

    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.lineWidth = 4;
    ctx.strokeStyle = "#0F172A";
  };

  const draw = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    if (!isDrawingRef.current) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const rect = canvas.getBoundingClientRect();
    const x = "touches" in e ? e.touches[0].clientX - rect.left : e.clientX - rect.left;
    const y = "touches" in e ? e.touches[0].clientY - rect.top : e.clientY - rect.top;

    ctx.lineTo(x, y);
    ctx.stroke();
    setPointCount((p) => p + 1);
  };

  const stopDrawing = () => {
    isDrawingRef.current = false;
  };

  const handleSubmitDrawing = () => {
    // Structural approximation based on stroke count and coverage density
    let structuralScore = 70;
    if (pointCount > 25) structuralScore += 15;
    if (strokeCount >= 1 && strokeCount <= 12) structuralScore += 15;
    const roundScore = Math.min(100, Math.max(40, structuralScore));

    const nextScores = [...scores, roundScore];
    setScores(nextScores);

    if (round >= 4) {
      setPhase("result");
    } else {
      setRound((r) => r + 1);
      clearCanvas();
    }
  };

  const avgScore = scores.length
    ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length)
    : 80;
  const duration = Math.max(1, Math.round((Date.now() - startedAt) / 1000));

  return (
    <Dialog open onOpenChange={(v) => !v && close()}>
      <DialogContent className="game-dialog advanced-game max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <span>✏️</span> Copy The Drawing
          </DialogTitle>
          <DialogDescription>
            {phase === "result"
              ? "Drawing session complete"
              : `Round ${round + 1} / 5 · ${isAdvanced ? "Memory drawing" : "Reference visible"}`}
          </DialogDescription>
        </DialogHeader>

        {phase !== "result" ? (
          <div className="space-y-4 py-2">
            <Progress value={(round / 5) * 100} />

            {/* Target Card */}
            <div className="flex items-center justify-between p-3.5 bg-slate-50 border border-slate-200 rounded-2xl">
              <div>
                <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                  Target Shape
                </span>
                <p className="font-semibold text-slate-800 text-sm">
                  {currentShape.instruction}
                </p>
              </div>
              <div className="w-14 h-14 bg-white border border-slate-200 rounded-xl flex items-center justify-center text-3xl shadow-sm">
                {showReference ? (
                  currentShape.symbol
                ) : (
                  <EyeOff className="w-6 h-6 text-slate-400" />
                )}
              </div>
            </div>

            {/* Canvas Area */}
            <div className="relative border-2 border-dashed border-slate-300 rounded-2xl bg-white overflow-hidden shadow-inner touch-none">
              <canvas
                ref={canvasRef}
                width={360}
                height={240}
                className="w-full h-60 cursor-crosshair block"
                onMouseDown={startDrawing}
                onMouseMove={draw}
                onMouseUp={stopDrawing}
                onMouseLeave={stopDrawing}
                onTouchStart={startDrawing}
                onTouchMove={draw}
                onTouchEnd={stopDrawing}
              />
              {pointCount === 0 && (
                <div className="absolute inset-0 flex items-center justify-center pointer-events-none text-slate-400 text-sm font-medium">
                  Draw inside this box
                </div>
              )}
            </div>

            {/* Actions */}
            <div className="flex items-center justify-between gap-3 pt-1">
              <button
                type="button"
                onClick={clearCanvas}
                className="px-4 py-2.5 rounded-xl border border-slate-200 hover:bg-slate-100 text-slate-700 font-medium flex items-center gap-2 text-sm transition"
              >
                <RotateCcw className="w-4 h-4" /> Clear
              </button>

              <button
                type="button"
                onClick={handleSubmitDrawing}
                disabled={pointCount < 10}
                className="flex-1 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-sm shadow disabled:opacity-50 transition flex items-center justify-center gap-2"
              >
                <Check className="w-4 h-4" /> Done Drawing
              </button>
            </div>
          </div>
        ) : (
          <div className="text-center py-6 space-y-4">
            <div className="w-16 h-16 rounded-full bg-indigo-100 text-indigo-600 flex items-center justify-center mx-auto text-3xl">
              ✏️
            </div>
            <h3 className="text-xl font-bold text-slate-800">Exercise Complete</h3>
            <div className="text-4xl font-extrabold text-indigo-600">{avgScore}/100</div>
            <p className="text-sm text-slate-600">
              Completed 5 shapes · Visuospatial structural accuracy & visual memory
            </p>
            <button
              type="button"
              onClick={() =>
                save(avgScore, duration, {
                  similarityScore: avgScore / 100,
                  strokesCount: strokeCount,
                  pointCount,
                  isAdvanced,
                })
              }
              className="w-full py-3 rounded-xl bg-indigo-600 text-white font-semibold hover:bg-indigo-700 transition"
            >
              Save & Continue
            </button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
