"use client";

import React, { useState } from "react";
import Link from "next/link";
import { marketingContent } from "@/content/marketing.en";
import { MenuIcon, CloseIcon } from "./icons";

interface HeaderProps {
  currentPath?: string;
}

export function MarketingHeader({ currentPath = "/" }: HeaderProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [selectedLanguage, setSelectedLanguage] = useState("en");

  const t = marketingContent.nav;

  const languages = [
    { code: "en", label: "English" },
    { code: "hi", label: "हिंदी" },
    { code: "as", label: "অসমীয়া" },
    { code: "bn", label: "বাংলা" },
    { code: "kha", label: "Khasi" },
    { code: "mni", label: "মৈতৈলোন্" },
    { code: "nag", label: "Nagamese" },
  ];

  return (
    <header className="sticky top-0 z-40 bg-[#FDFDFE]/95 backdrop-blur-md border-b border-slate-200/80 transition-all">
      <div className="max-w-[1240px] mx-auto px-4 sm:px-8 h-20 flex items-center justify-between gap-4">
        {/* Brand */}
        <Link
          href="/"
          className="text-2xl font-bold text-[#0F172A] tracking-tight hover:opacity-95 transition min-h-[48px] inline-flex items-center gap-1.5 group"
        >
          <span>{t.brand}</span>
          <span className="w-2 h-2 rounded-full bg-[#E8250E] inline-block mb-1 group-hover:scale-125 transition-transform" />
        </Link>

        {/* Desktop Navigation */}
        <nav
          className="hidden md:flex items-center gap-8 text-[1rem] font-medium text-[#475569]"
          aria-label="Main Navigation"
        >
          <Link
            href="/overview"
            className={`min-h-[48px] inline-flex items-center hover:text-[#E8250E] transition-colors relative py-1 ${
              currentPath === "/overview"
                ? "text-[#E8250E] font-semibold after:absolute after:bottom-2 after:left-0 after:right-0 after:h-0.5 after:bg-[#E8250E] after:rounded-full"
                : ""
            }`}
          >
            {t.howItWorks}
          </Link>
          <Link
            href="/pricing"
            className={`min-h-[48px] inline-flex items-center hover:text-[#E8250E] transition-colors relative py-1 ${
              currentPath === "/pricing"
                ? "text-[#E8250E] font-semibold after:absolute after:bottom-2 after:left-0 after:right-0 after:h-0.5 after:bg-[#E8250E] after:rounded-full"
                : ""
            }`}
          >
            {t.pricing}
          </Link>
          <Link
            href="/contact"
            className={`min-h-[48px] inline-flex items-center hover:text-[#E8250E] transition-colors relative py-1 ${
              currentPath === "/contact"
                ? "text-[#E8250E] font-semibold after:absolute after:bottom-2 after:left-0 after:right-0 after:h-0.5 after:bg-[#E8250E] after:rounded-full"
                : ""
            }`}
          >
            {t.contact}
          </Link>
        </nav>

        {/* Actions & Language Switcher */}
        <div className="flex items-center gap-3 sm:gap-4">
          {/* Accessible Language Switcher */}
          <div className="relative inline-flex items-center">
            <label htmlFor="language-switcher" className="sr-only">
              {t.languageSelect}
            </label>
            <select
              id="language-switcher"
              value={selectedLanguage}
              onChange={(e) => setSelectedLanguage(e.target.value)}
              className="bg-[#FDFDFE] text-xs font-semibold text-[#0F172A] border border-slate-300 rounded-xl px-3 py-1.5 min-h-[48px] focus:outline-none focus:border-[#E8250E] focus:ring-2 focus:ring-[#E8250E]/20 cursor-pointer transition shadow-xs"
            >
              {languages.map((lang) => (
                <option key={lang.code} value={lang.code}>
                  {lang.label}
                </option>
              ))}
            </select>
          </div>

          {/* Sign In Link */}
          <Link
            href="/auth"
            className="text-[0.95rem] font-semibold text-[#475569] hover:text-[#E8250E] px-2 min-h-[48px] inline-flex items-center transition-colors"
          >
            {t.signIn}
          </Link>

          {/* Primary CTA (Desktop) in Amber Red */}
          <Link
            href="/auth?mode=signup"
            className="hidden sm:inline-flex marketing-btn-primary"
          >
            {t.getStarted}
          </Link>

          {/* Mobile Menu Toggle Button */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="md:hidden min-h-[48px] min-w-[48px] p-2 text-[#0F172A] hover:text-[#E8250E] hover:bg-slate-100/70 rounded-xl inline-flex items-center justify-center cursor-pointer transition-colors"
            aria-expanded={mobileMenuOpen}
            aria-label={mobileMenuOpen ? t.menuClose : t.menuOpen}
          >
            {mobileMenuOpen ? <CloseIcon /> : <MenuIcon />}
          </button>
        </div>
      </div>

      {/* Mobile Menu Dialog / Dropdown */}
      {mobileMenuOpen && (
        <div className="md:hidden border-t border-slate-200 bg-[#FDFDFE] px-6 py-6 space-y-4 shadow-xl">
          <nav className="flex flex-col space-y-3 text-lg font-medium text-[#0F172A]">
            <Link
              href="/overview"
              onClick={() => setMobileMenuOpen(false)}
              className="min-h-[48px] flex items-center hover:text-[#E8250E] transition-colors"
            >
              {t.howItWorks}
            </Link>
            <Link
              href="/pricing"
              onClick={() => setMobileMenuOpen(false)}
              className="min-h-[48px] flex items-center hover:text-[#E8250E] transition-colors"
            >
              {t.pricing}
            </Link>
            <Link
              href="/contact"
              onClick={() => setMobileMenuOpen(false)}
              className="min-h-[48px] flex items-center hover:text-[#E8250E] transition-colors"
            >
              {t.contact}
            </Link>
            <Link
              href="/auth"
              onClick={() => setMobileMenuOpen(false)}
              className="min-h-[48px] flex items-center hover:text-[#E8250E] transition-colors"
            >
              {t.signIn}
            </Link>
          </nav>
          <div className="pt-2">
            <Link
              href="/auth?mode=signup"
              onClick={() => setMobileMenuOpen(false)}
              className="w-full marketing-btn-primary"
            >
              {t.getStarted}
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
