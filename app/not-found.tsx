import React from "react";
import Link from "next/link";
import { ArrowRightIcon } from "@/components/marketing/icons";

export const metadata = {
  title: "Page Not Found (404) — Neurovia",
  description: "The page you requested could not be found.",
};

export default function NotFound() {
  return (
    <div className="min-h-screen bg-[#F1F3EF] text-[#14211F] flex flex-col justify-between p-6 sm:p-12 font-sans selection:bg-[#0F5C5A]/10">
      <header className="max-w-4xl mx-auto w-full flex items-center justify-between">
        <Link
          href="/"
          className="text-xl sm:text-2xl font-serif font-bold text-[#14211F] tracking-tight"
        >
          Neurovia
        </Link>
        <span className="text-xs uppercase font-bold tracking-wider text-[#4B5B58]">
          Error 404
        </span>
      </header>

      <main className="max-w-xl mx-auto w-full text-center space-y-6 py-16">
        <div className="w-16 h-16 rounded-2xl bg-[#153F45] text-white mx-auto flex items-center justify-center font-serif text-2xl font-bold shadow-md">
          N
        </div>

        <div className="space-y-3">
          <span className="text-xs font-bold uppercase tracking-widest text-[#0F5C5A] px-3 py-1 rounded-full bg-[#0F5C5A]/10 border border-[#CBD3CE]">
            Page Not Found
          </span>
          <h1 className="text-3xl sm:text-5xl font-serif font-medium text-[#14211F] tracking-tight">
            We couldn&apos;t find that page.
          </h1>
          <p className="text-base sm:text-lg text-[#4B5B58] leading-relaxed max-w-[48ch] mx-auto">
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
            className="marketing-btn-secondary w-full sm:w-auto"
          >
            Contact support
          </Link>
        </div>
      </main>

      <footer className="max-w-4xl mx-auto w-full text-center text-xs text-[#4B5B58] border-t border-[#CBD3CE] pt-6">
        Neurovia cognitive care platform &bull; Supportive family tools
      </footer>
    </div>
  );
}
