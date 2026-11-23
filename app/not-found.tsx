import React from "react";
import Link from "next/link";
import { ArrowRightIcon } from "@/components/marketing/icons";

export const metadata = {
  title: "Page Not Found (404) — Neurovia",
  description: "The page you requested could not be found.",
};

export default function NotFound() {
  return (
    <div className="min-h-screen bg-[#FDFDFE] text-[#0F172A] flex flex-col justify-between p-6 sm:p-12 font-sans relative overflow-hidden">
      {/* Ambient Sky Blue Glow */}
      <div
        aria-hidden="true"
        className="absolute top-1/3 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[400px] bg-[#0099FF]/10 blur-3xl rounded-full pointer-events-none"
      />

      <header className="max-w-4xl mx-auto w-full flex items-center justify-between relative z-10">
        <Link
          href="/"
          className="text-xl sm:text-2xl font-bold text-[#0F172A] tracking-tight inline-flex items-center gap-1"
        >
          <span>Neurovia</span>
          <span className="w-2 h-2 rounded-full bg-[#E8250E]" />
        </Link>
        <span className="text-xs uppercase font-bold tracking-wider text-[#64748B] bg-slate-100 px-3 py-1 rounded-full border border-slate-200">
          Error 404
        </span>
      </header>

      <main className="max-w-xl mx-auto w-full text-center space-y-6 py-16 relative z-10">
        <div className="w-16 h-16 rounded-2xl bg-[#0099FF] text-white mx-auto flex items-center justify-center text-2xl font-bold shadow-lg shadow-[#0099FF]/20 border border-white/20">
          N
        </div>

        <div className="space-y-3">
          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0099FF] uppercase tracking-wider bg-[#0099FF]/10 px-3.5 py-1.5 rounded-full border border-[#0099FF]/20">
            Page Not Found
          </span>
          <h1 className="text-3xl sm:text-5xl font-bold text-[#0F172A] tracking-tight">
            We couldn&apos;t find that page.
          </h1>
          <p className="text-base sm:text-lg text-[#475569] leading-relaxed max-w-[48ch] mx-auto">
            The link you followed may have moved or no longer exists. Let&apos;s guide you back to where you need to be.
          </p>
        </div>

        <div className="pt-4 flex flex-col sm:flex-row items-center justify-center gap-4">
          <Link
            href="/"
            className="marketing-btn-primary w-full sm:w-auto"
          >
            Return to home
          </Link>
          <Link
            href="/contact"
            className="marketing-btn-outline w-full sm:w-auto"
          >
            Contact support
          </Link>
        </div>
      </main>

      <footer className="max-w-4xl mx-auto w-full text-center text-xs text-[#64748B] border-t border-slate-200 pt-6 relative z-10">
        Neurovia cognitive care platform &bull; Supportive family tools
      </footer>
    </div>
  );
}
