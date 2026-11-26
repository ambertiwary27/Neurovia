"use client";

import React, { useState } from "react";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from "@/components/ui/sheet";
import {
  LayoutDashboard,
  Gamepad2,
  Images,
  Users,
  Bell,
  MapPin,
  CircleUserRound,
  Settings,
  Sparkles,
  Zap,
  ShieldCheck,
  Lock,
  ChevronRight,
  HeartHandshake,
  Activity,
  X,
  Copy,
  Check,
} from "lucide-react";
import { type ActiveTier, PRICING_PLANS } from "@/lib/pricing";

export interface AppNavDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  currentView: string;
  onNavigate: (view: string) => void;
  onOpenPatientProfile: () => void;
  onOpenMemories: () => void;
  onOpenFamilyTree: () => void;
  onOpenSettings: () => void;
  onOpenPlanModal: () => void;
  activeTier: ActiveTier;
  patientName?: string;
  patientCode?: string;
  userRole?: string;
  isDoctor?: boolean;
}

export function AppNavDrawer({
  open,
  onOpenChange,
  currentView,
  onNavigate,
  onOpenPatientProfile,
  onOpenMemories,
  onOpenFamilyTree,
  onOpenSettings,
  onOpenPlanModal,
  activeTier,
  patientName,
  patientCode,
  userRole,
  isDoctor,
}: AppNavDrawerProps) {
  const [copiedCode, setCopiedCode] = useState(false);
  const planName = activeTier !== "none" ? PRICING_PLANS[activeTier].name : "No Plan";

  const handleItemClick = (action: () => void) => {
    onOpenChange(false);
    action();
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="left"
        showCloseButton={false}
        className="app-nav-drawer w-[min(320px,calc(100vw-1.5rem))] sm:w-[340px] p-0 flex flex-col bg-[var(--surface)] text-[var(--ink)] border-r border-[var(--line)] shadow-2xl z-[70]"
      >
        {/* Drawer Header */}
        <SheetHeader className="p-5 pb-4 border-b border-[var(--line)] bg-[var(--surface-soft)] text-left">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-[var(--accent)] text-white flex items-center justify-center font-serif font-black text-lg shadow-sm">
                N
              </div>
              <span className="font-serif font-bold text-xl tracking-tight text-[var(--ink)]">
                Neurovia
              </span>
            </div>
            <button
              type="button"
              onClick={() => onOpenChange(false)}
              className="w-8 h-8 rounded-lg flex items-center justify-center text-[var(--ink-soft)] hover:text-[var(--ink)] hover:bg-[var(--surface)] transition-all cursor-pointer"
              aria-label="Close navigation menu"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* User / Care Identity Chip */}
          <div className="mt-3.5 p-2.5 rounded-xl bg-[var(--surface)] border border-[var(--line)] space-y-2">
            <div className="flex items-center gap-2.5">
              <div className="w-7 h-7 rounded-lg bg-[var(--sky-100)] text-[var(--sky-deep)] flex items-center justify-center shrink-0">
                <CircleUserRound className="w-4 h-4" />
              </div>
              <div className="min-w-0 flex-1">
                <b className="block text-xs font-bold text-[var(--ink)] truncate">
                  {patientName || "Connected User"}
                </b>
                <span className="block text-[10px] text-[var(--ink-soft)] uppercase tracking-wider">
                  {isDoctor ? "Doctor Portal" : userRole === "caregiver" ? "Caregiver Account" : "Patient Account"}
                </span>
              </div>
            </div>
            {patientCode && (
              <div className="flex items-center justify-between gap-2 pt-2 border-t border-[var(--line)]">
                <div className="flex items-center gap-1.5 min-w-0">
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-[var(--ink-soft)]">
                    {isDoctor ? "Doctor Code:" : "Patient Code:"}
                  </span>
                  <code className="text-xs font-mono font-bold tracking-wider text-[var(--ink)] select-all">
                    {patientCode}
                  </code>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard?.writeText(patientCode);
                    setCopiedCode(true);
                    setTimeout(() => setCopiedCode(false), 1800);
                  }}
                  className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[10px] font-semibold border border-[var(--line)] bg-[var(--surface-soft)] hover:bg-[var(--sky-100)] text-[var(--ink)] transition-colors cursor-pointer shrink-0"
                  aria-label="Copy code"
                  title="Copy code"
                >
                  {copiedCode ? (
                    <>
                      <Check className="w-3 h-3 text-emerald-600" />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3 h-3" />
                      <span>Copy</span>
                    </>
                  )}
                </button>
              </div>
            )}
          </div>
          <SheetTitle className="sr-only">Neurovia Main Navigation Menu</SheetTitle>
          <SheetDescription className="sr-only">Access dashboard sections, memories, family tree, and settings</SheetDescription>
        </SheetHeader>

        {/* Navigation Items List */}
        <div className="flex-1 overflow-y-auto p-3 space-y-1">
          <div className="px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-[var(--ink-soft)]">
            Main Navigation
          </div>

          {/* Overview / Dashboard */}
          <button
            type="button"
            onClick={() => handleItemClick(() => onNavigate("overview"))}
            className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
              currentView === "overview"
                ? "bg-[var(--accent)] text-white font-bold shadow-sm"
                : "text-[var(--ink)] hover:bg-[var(--surface-soft)]"
            }`}
          >
            <div className="flex items-center gap-3">
              <LayoutDashboard className="w-4 h-4" />
              <span>Overview & Daily Care</span>
            </div>
            {currentView === "overview" && <ChevronRight className="w-3.5 h-3.5 opacity-80" />}
          </button>

          {/* Brain Garden / Games */}
          <button
            type="button"
            onClick={() => handleItemClick(() => onNavigate("games"))}
            className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
              currentView === "games"
                ? "bg-[var(--accent)] text-white font-bold shadow-sm"
                : "text-[var(--ink)] hover:bg-[var(--surface-soft)]"
            }`}
          >
            <div className="flex items-center gap-3">
              <Gamepad2 className="w-4 h-4" />
              <span>Brain Garden Activities</span>
            </div>
            {currentView === "games" && <ChevronRight className="w-3.5 h-3.5 opacity-80" />}
          </button>

          {/* Reminders & Schedule */}
          <button
            type="button"
            onClick={() => handleItemClick(() => onNavigate("reminders"))}
            className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
              currentView === "reminders"
                ? "bg-[var(--accent)] text-white font-bold shadow-sm"
                : "text-[var(--ink)] hover:bg-[var(--surface-soft)]"
            }`}
          >
            <div className="flex items-center gap-3">
              <Bell className="w-4 h-4" />
              <span>Reminders & Schedule</span>
            </div>
            {currentView === "reminders" && <ChevronRight className="w-3.5 h-3.5 opacity-80" />}
          </button>

          {/* Safety Zone */}
          <button
            type="button"
            onClick={() => handleItemClick(() => onNavigate("safety"))}
            className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
              currentView === "safety"
                ? "bg-[var(--accent)] text-white font-bold shadow-sm"
                : "text-[var(--ink)] hover:bg-[var(--surface-soft)]"
            }`}
          >
            <div className="flex items-center gap-3">
              <MapPin className="w-4 h-4" />
              <span>Safety Zone & Perimeter</span>
            </div>
            {currentView === "safety" && <ChevronRight className="w-3.5 h-3.5 opacity-80" />}
          </button>

          <div className="pt-3 px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-[var(--ink-soft)]">
            Care Vault & Connections
          </div>

          {/* Memories & Photos */}
          <button
            type="button"
            onClick={() => handleItemClick(onOpenMemories)}
            className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-semibold text-[var(--ink)] hover:bg-[var(--surface-soft)] transition-all cursor-pointer"
          >
            <div className="flex items-center gap-3">
              <Images className="w-4 h-4 text-sky-600" />
              <span>Memories & Photo Vault</span>
            </div>
            <ChevronRight className="w-3.5 h-3.5 text-[var(--ink-soft)]" />
          </button>

          {/* Family Tree */}
          <button
            type="button"
            onClick={() => handleItemClick(onOpenFamilyTree)}
            className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-semibold text-[var(--ink)] hover:bg-[var(--surface-soft)] transition-all cursor-pointer"
          >
            <div className="flex items-center gap-3">
              <Users className="w-4 h-4 text-amber-600" />
              <span>Family Tree & Faces</span>
            </div>
            <ChevronRight className="w-3.5 h-3.5 text-[var(--ink-soft)]" />
          </button>

          {/* Patient Profile Details */}
          <button
            type="button"
            onClick={() => handleItemClick(onOpenPatientProfile)}
            className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-semibold text-[var(--ink)] hover:bg-[var(--surface-soft)] transition-all cursor-pointer"
          >
            <div className="flex items-center gap-3">
              <CircleUserRound className="w-4 h-4 text-emerald-600" />
              <span>Patient Profile & Health</span>
            </div>
            <ChevronRight className="w-3.5 h-3.5 text-[var(--ink-soft)]" />
          </button>

          <div className="pt-3 px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-[var(--ink-soft)]">
            Preferences
          </div>

          {/* Settings Section (Appearance, Language, Plan, Logout) */}
          <button
            type="button"
            onClick={() => handleItemClick(onOpenSettings)}
            className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-bold text-[var(--ink)] bg-[var(--surface-soft)] hover:bg-[var(--surface-soft)]/80 border border-[var(--line)] transition-all cursor-pointer"
          >
            <div className="flex items-center gap-3">
              <Settings className="w-4 h-4 text-[var(--accent)]" />
              <span>Settings</span>
            </div>
            <span className="text-[10px] px-2 py-0.5 rounded-full bg-[var(--surface)] text-[var(--ink-soft)] border border-[var(--line)]">
              4 options
            </span>
          </button>
        </div>

        {/* Drawer Footer: Plan Badge & In-App Upgrade */}
        <div className="p-4 border-t border-[var(--line)] bg-[var(--surface-soft)]/50">
          <button
            type="button"
            onClick={() => handleItemClick(onOpenPlanModal)}
            className="w-full flex items-center justify-between p-3 rounded-xl border border-[var(--line)] bg-[var(--surface)] hover:border-[var(--control-border)] transition-all cursor-pointer"
          >
            <div className="flex items-center gap-2.5">
              {activeTier === "none" && <Lock className="w-4 h-4 text-amber-600 shrink-0" />}
              {activeTier === "normal" && <Sparkles className="w-4 h-4 text-amber-600 shrink-0" />}
              {activeTier === "lite" && <Zap className="w-4 h-4 text-sky-600 shrink-0" />}
              {activeTier === "pro" && <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />}
              <div className="text-left">
                <span className="block text-[10px] font-bold uppercase tracking-wider text-[var(--ink-soft)]">
                  Care Plan
                </span>
                <b className="block text-xs text-[var(--ink)] font-bold">
                  {planName}
                </b>
              </div>
            </div>
            <span className="text-xs font-bold text-[var(--accent)] hover:underline">
              {activeTier === "none" ? "Upgrade" : "Manage"}
            </span>
          </button>
        </div>
      </SheetContent>
    </Sheet>
  );
}
