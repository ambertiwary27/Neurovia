"use client";

import { useEffect } from "react";
import Link from "next/link";
import { AlertCircle, RotateCcw, Home } from "lucide-react";

export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    // Log sanitized error metrics to monitoring, never exposing stack traces to UI
    console.error("[Neurovia Client Error Boundary]", {
      name: error.name,
      message: error.message,
      digest: error.digest,
    });
  }, [error]);

  return (
    <div className="min-h-screen bg-[#faf8f5] text-[#29231d] font-sans flex flex-col items-center justify-center p-6">
      <div className="max-w-md w-full text-center space-y-6">
        <div className="w-16 h-16 rounded-3xl bg-amber-50 text-amber-700 mx-auto flex items-center justify-center border border-amber-200 shadow-sm">
          <AlertCircle className="w-8 h-8" />
        </div>

        <div className="space-y-2">
          <span className="text-xs font-bold uppercase tracking-widest text-[#8a7a68] px-3 py-1 rounded-full bg-[#f0eae1] border border-[#e2d8c9]">
            Application Notice
          </span>
          <h1 className="font-serif text-3xl font-bold tracking-tight text-[#29231d] pt-2">
            Something unexpected occurred
          </h1>
          <p className="text-sm text-[#615443] leading-relaxed">
            Your patient records and data remain safe. An unexpected condition interrupted this view.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row gap-3 pt-2 justify-center">
          <button
            type="button"
            onClick={() => reset()}
            className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-2xl bg-[#29231d] hover:bg-[#1a1612] text-[#faf8f5] text-sm font-semibold transition shadow-sm cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            Try Again
          </button>
          <Link
            href="/"
            className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-2xl bg-[#ede5d8] hover:bg-[#e2d8c8] text-[#29231d] text-sm font-semibold transition border border-[#dcd3c3]"
          >
            <Home className="w-4 h-4" />
            Return Home
          </Link>
        </div>

        {error.digest && (
          <p className="text-[11px] font-mono text-[#8a7a68]">
            Reference Code: {error.digest}
          </p>
        )}
      </div>
    </div>
  );
}
