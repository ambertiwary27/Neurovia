import React from "react";
import Link from "next/link";
import { ArrowRightIcon } from "@/components/marketing/icons";

export const metadata = {
  title: "Page Not Found (404) — Neurovia",
  description: "The page you requested could not be found.",
};

export default function NotFound() {
  return (
    <div className="min-h-screen bg-[#F3EBDD] text-[#14263A] flex flex-col justify-between p-6 sm:p-12 font-sans selection:bg-[#1F5F8B]/10">
      <header className="max-w-4xl mx-auto w-full flex items-center justify-between">
        <Link
          href="/"
          className="text-xl sm:text-2xl font-serif font-bold text-[#14263A] tracking-tight"
        >
          Neurovia
        </Link>
        <span className="text-xs uppercase font-bold tracking-wider text-[#435569]">
          Error 404
        </span>
      </header>

      <main className="max-w-xl mx-auto w-full text-center space-y-6 py-16">
        <div className="w-16 h-16 rounded-2xl bg-[#16324F] text-white mx-auto flex items-center justify-center font-serif text-2xl font-bold shadow-md">
          N
        </div>

        <div className="space-y-3">
          <span className="text-xs font-bold uppercase tracking-widest text-[#1F5F8B] px-3 py-1 rounded-full bg-[#1F5F8B]/10 border border-[#D9CDB6]">
            Page Not Found
          </span>
          <h1 className="text-3xl sm:text-5xl font-serif font-medium text-[#14263A] tracking-tight">
            We couldn&apos;t find that page.
          </h1>
          <p className="text-base sm:text-lg text-[#435569] leading-relaxed max-w-[48ch] mx-auto">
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

      <footer className="max-w-4xl mx-auto w-full text-center text-xs text-[#435569] border-t border-[#D9CDB6] pt-6">
        Neurovia cognitive care platform &bull; Supportive family tools
      </footer>
    </div>
  );
}
