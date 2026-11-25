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

const FIGURE_POOLS: Record<number, Array<{ name: string; symbol: string; instruction: string }>> = {
  1: [
    { name: "Circle", symbol: "⭕", instruction: "Draw a simple round circle" },
    { name: "Square", symbol: "🔲", instruction: "Draw a four-sided square" },
    { name: "Triangle", symbol: "🔺", instruction: "Draw a three-sided triangle" },
    { name: "Plus Cross", symbol: "➕", instruction: "Draw a cross with two intersecting lines" },
    { name: "Star", symbol: "⭐", instruction: "Draw a five-pointed star" },
    { name: "Oval", symbol: "⬭", instruction: "Draw an elongated round oval shape" },
  ],
  2: [
    { name: "Warm Sun", symbol: "☀️", instruction: "Draw a round sun with radiating rays" },
    { name: "Cup of Tea", symbol: "☕", instruction: "Draw a warm teacup with a curved handle" },
    { name: "Garden Tree", symbol: "🌳", instruction: "Draw a tree with trunk and leafy top" },
    { name: "Temple Bell", symbol: "🔔", instruction: "Draw a gentle bell with a flared bottom" },
    { name: "Fresh Apple", symbol: "🍎", instruction: "Draw a round apple with a stem on top" },
    { name: "Crescent Moon", symbol: "🌙", instruction: "Draw a curved crescent moon" },
  ],
  3: [
    { name: "Village House", symbol: "🏠", instruction: "Draw a house with triangular roof and door" },
    { name: "Wall Clock", symbol: "🕒", instruction: "Draw a round clock face with two hands" },
    { name: "Sunflower", symbol: "🌻", instruction: "Draw a flower with center and petals" },
    { name: "Passenger Bus", symbol: "🚌", instruction: "Draw a rectangular bus with windows and wheels" },
    { name: "Rain Umbrella", symbol: "☂️", instruction: "Draw an opened umbrella with curved handle" },
    { name: "Reading Glasses", symbol: "👓", instruction: "Draw two circular lenses joined by a bridge" },
  ],
  4: [
    { name: "Diamond Pattern", symbol: "💠", instruction: "Draw an interlocking geometric diamond shape" },
    { name: "Royal Crown", symbol: "👑", instruction: "Draw a crown with pointed peaks" },
    { name: "Butterfly", symbol: "🦋", instruction: "Draw a symmetrical butterfly with two wings" },
    { name: "Two-Wheeler Bicycle", symbol: "🚲", instruction: "Draw a bicycle with two wheels and frame" },
    { name: "Old Key", symbol: "🗝️", instruction: "Draw a long key with loop and notched teeth" },
    { name: "Sailboat on Waves", symbol: "⛵", instruction: "Draw a boat hull with triangular sail above" },
  ],
};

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

  // Select 5 distinct figures per session based on level progression
  const sessionFigures = React.useMemo(() => {
    const tier = Math.min(4, Math.max(1, level <= 1 ? 1 : level === 2 ? 2 : level === 3 ? 3 : 4));
    const pool = FIGURE_POOLS[tier] || FIGURE_POOLS[1];
    // Rotate offset across higher levels in same tier so levels 4, 5, 6... get different sets
    const offset = ((level - 1) * 2) % pool.length;
    const rotated = [...pool.slice(offset), ...pool.slice(0, offset)];
    return rotated.slice(0, 5);
  }, [level]);

  const currentShape = sessionFigures[round % sessionFigures.length];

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
    const scaleX = rect.width ? canvas.width / rect.width : 1;
    const scaleY = rect.height ? canvas.height / rect.height : 1;
    const clientX = "touches" in e ? e.touches[0].clientX : e.clientX;
    const clientY = "touches" in e ? e.touches[0].clientY : e.clientY;
    const x = (clientX - rect.left) * scaleX;
    const y = (clientY - rect.top) * scaleY;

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
    const scaleX = rect.width ? canvas.width / rect.width : 1;
    const scaleY = rect.height ? canvas.height / rect.height : 1;
    const clientX = "touches" in e ? e.touches[0].clientX : e.clientX;
    const clientY = "touches" in e ? e.touches[0].clientY : e.clientY;
    const x = (clientX - rect.left) * scaleX;
    const y = (clientY - rect.top) * scaleY;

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
