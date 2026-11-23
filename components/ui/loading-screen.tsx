"use client";

import React, { useEffect, useState } from "react";
import { Brain, ShieldCheck } from "lucide-react";

interface LoadingScreenProps {
  message?: string;
  submessage?: string;
  onComplete?: () => void;
}

export function LoadingScreen({
  message = "Opening your private care space",
  submessage = "Preparing your secure memories and daily schedule…",
  onComplete,
}: LoadingScreenProps) {
  const [progress, setProgress] = useState(20);

  useEffect(() => {
    const steps = [
      { target: 40, delay: 150 },
      { target: 65, delay: 350 },
      { target: 85, delay: 600 },
      { target: 100, delay: 850 },
    ];

    const timers = steps.map((step) =>
      setTimeout(() => {
        setProgress(step.target);
        if (step.target === 100 && onComplete) {
          setTimeout(onComplete, 120);
        }
      }, step.delay)
    );

    return () => {
      timers.forEach(clearTimeout);
    };
  }, [onComplete]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 neurovia-ambient-bg"
      role="status"
      aria-live="polite"
      aria-label={`${message}, ${progress}% loaded`}
    >
      {/* Ambient background glows */}
      <div
        aria-hidden="true"
        className="absolute top-1/4 left-1/2 -translate-x-1/2 w-[500px] h-[350px] bg-sky/15 blur-3xl rounded-full pointer-events-none"
      />

      <div className="relative card-floating max-w-md w-full p-8 sm:p-10 text-center space-y-6 bg-cloudy-white shadow-2xl border border-line">
        {/* Animated Brand Icon */}
        <div className="mx-auto w-16 h-16 rounded-2xl bg-sky-50 border border-sky-100 flex items-center justify-center text-sky shadow-inner">
          <Brain className="w-8 h-8 animate-pulse text-sky" />
        </div>

        {/* Headings */}
        <div className="space-y-2">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-sky-50 border border-sky-100 text-xs font-bold text-sky-deep uppercase tracking-wider">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Private & Encrypted</span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-serif font-bold text-deep-navy tracking-tight">
            {message}
          </h2>
          <p className="text-sm text-ink-soft leading-relaxed max-w-xs mx-auto">
            {submessage}
          </p>
        </div>

        {/* Progress bar with percentage */}
        <div className="space-y-2.5 pt-2">
          <div className="flex justify-between items-center text-xs font-bold">
            <span className="text-ink-soft">Loading workspace</span>
            <span className="text-deep-navy font-mono">{progress}%</span>
          </div>
          <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden p-0.5 border border-line">
            <div
              className="h-full bg-gradient-to-r from-sky to-sky-deep rounded-full transition-all duration-300 ease-out"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>

        {/* Subtle trust badge */}
        <p className="text-xs text-ink-soft/70 pt-2">
          Neurovia Cognitive Care • HIPAA & ABHA privacy standards
        </p>
      </div>
    </div>
  );
}
