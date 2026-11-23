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
    <header className="sticky top-0 z-40 bg-[#FAFBF9]/95 backdrop-blur-xs border-b border-[#CBD3CE]">
      <div className="max-w-[1240px] mx-auto px-4 sm:px-8 h-20 flex items-center justify-between gap-4">
        {/* Brand */}
        <Link
          href="/"
          className="text-2xl font-serif font-bold text-[#14211F] tracking-tight hover:opacity-90 transition min-h-[48px] inline-flex items-center"
        >
          {t.brand}
        </Link>

        {/* Desktop Navigation */}
        <nav
          className="hidden md:flex items-center gap-8 text-[1.0625rem] font-medium text-[#4B5B58]"
          aria-label="Main Navigation"
        >
          <Link
            href="/overview"
            className={`min-h-[48px] inline-flex items-center hover:text-[#14211F] transition ${
              currentPath === "/overview" ? "text-[#14211F] font-bold" : ""
            }`}
          >
            {t.howItWorks}
          </Link>
          <Link
            href="/pricing"
            className={`min-h-[48px] inline-flex items-center hover:text-[#14211F] transition ${
              currentPath === "/pricing" ? "text-[#14211F] font-bold" : ""
            }`}
          >
            {t.pricing}
          </Link>
          <Link
            href="/contact"
            className={`min-h-[48px] inline-flex items-center hover:text-[#14211F] transition ${
              currentPath === "/contact" ? "text-[#14211F] font-bold" : ""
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
              className="bg-transparent text-sm font-medium text-[#4B5B58] border border-[#CBD3CE] rounded-[4px] px-2.5 py-1.5 min-h-[48px] focus:outline-2 focus:outline-[#0F5C5A] cursor-pointer"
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
            className="text-[1.0625rem] font-medium text-[#4B5B58] hover:text-[#14211F] px-2 min-h-[48px] inline-flex items-center transition"
          >
            {t.signIn}
          </Link>

          {/* Primary CTA (Desktop) */}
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
            className="md:hidden min-h-[48px] min-w-[48px] p-2 text-[#14211F] hover:bg-[#F1F3EF] rounded-[4px] inline-flex items-center justify-center cursor-pointer"
            aria-expanded={mobileMenuOpen}
            aria-label={mobileMenuOpen ? t.menuClose : t.menuOpen}
          >
            {mobileMenuOpen ? <CloseIcon /> : <MenuIcon />}
          </button>
        </div>
      </div>

      {/* Mobile Menu Dialog / Dropdown */}
      {mobileMenuOpen && (
        <div className="md:hidden border-t border-[#CBD3CE] bg-[#FAFBF9] px-6 py-6 space-y-4 shadow-lg animate-fadeIn">
          <nav className="flex flex-col space-y-3 text-lg font-medium text-[#14211F]">
            <Link
              href="/overview"
              onClick={() => setMobileMenuOpen(false)}
              className="min-h-[48px] flex items-center hover:text-[#0F5C5A]"
            >
              {t.howItWorks}
            </Link>
            <Link
              href="/pricing"
              onClick={() => setMobileMenuOpen(false)}
              className="min-h-[48px] flex items-center hover:text-[#0F5C5A]"
            >
              {t.pricing}
            </Link>
            <Link
              href="/contact"
              onClick={() => setMobileMenuOpen(false)}
              className="min-h-[48px] flex items-center hover:text-[#0F5C5A]"
            >
              {t.contact}
            </Link>
            <Link
              href="/auth"
              onClick={() => setMobileMenuOpen(false)}
              className="min-h-[48px] flex items-center hover:text-[#0F5C5A]"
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
