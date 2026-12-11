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
import { type ActiveTier } from "@/lib/pricing";
import { useTranslation } from "@/lib/i18n";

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
  const { dict } = useTranslation();
  const dr = dict.drawer;
  const nv = dict.nav;
  const p = dict.pricing;
  const [copiedCode, setCopiedCode] = useState(false);
  const planNameMap: Record<ActiveTier, string> = {
    none: dr.noPlan,
    normal: p.normalName,
    lite: p.liteName,
    pro: p.proName,
  };
  const planName = planNameMap[activeTier];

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
              <img
                src="/neurovia-icon-192.png"
                alt=""
                width={32}
                height={32}
                className="w-8 h-8 rounded-xl shadow-sm"
              />
              <span className="font-serif font-bold text-xl tracking-tight text-[var(--ink)]">
                {dict.common.appName}
              </span>
            </div>
            <button
              type="button"
              onClick={() => onOpenChange(false)}
              className="w-8 h-8 rounded-lg flex items-center justify-center text-[var(--ink-soft)] hover:text-[var(--ink)] hover:bg-[var(--surface)] transition-all cursor-pointer"
              aria-label={nv.closeMenu}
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
                  {patientName || dr.connectedUser}
                </b>
                <span className="block text-[10px] text-[var(--ink-soft)] uppercase tracking-wider">
                  {isDoctor ? dr.roleDoctor : userRole === "caregiver" ? dr.roleCaregiver : dr.rolePatient}
                </span>
              </div>
            </div>
            {patientCode && (
              <div className="flex items-center justify-between gap-2 pt-2 border-t border-[var(--line)]">
                <div className="flex items-center gap-1.5 min-w-0">
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-[var(--ink-soft)]">
                    {isDoctor ? `${dr.doctorCodeLabel}:` : `${dr.patientCodeLabel}:`}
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
                  aria-label={dr.copyCodeAria}
                  title={dr.copyCodeAria}
                >
                  {copiedCode ? (
                    <>
                      <Check className="w-3 h-3 text-emerald-600" />
                      <span>{dict.common.copied}</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3 h-3" />
                      <span>{dict.common.copy}</span>
                    </>
                  )}
                </button>
              </div>
            )}
          </div>
          <SheetTitle className="sr-only">{dr.menuLabel}</SheetTitle>
          <SheetDescription className="sr-only">{dr.menuSublabel}</SheetDescription>
        </SheetHeader>

        {/* Navigation Items List */}
        <div className="flex-1 overflow-y-auto p-3 space-y-1">
          <div className="px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-[var(--ink-soft)]">
            {nv.navigationSection}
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
              <span>{nv.overview}</span>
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
              <span>{nv.brainGarden}</span>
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
              <span>{nv.reminders}</span>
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
              <span>{nv.safetyZone}</span>
            </div>
            {currentView === "safety" && <ChevronRight className="w-3.5 h-3.5 opacity-80" />}
          </button>

          <div className="pt-3 px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-[var(--ink-soft)]">
            {nv.careVaultSection}
          </div>

          {/* Memories & Photos */}
          <button
            type="button"
            onClick={() => handleItemClick(onOpenMemories)}
            className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-semibold text-[var(--ink)] hover:bg-[var(--surface-soft)] transition-all cursor-pointer"
          >
            <div className="flex items-center gap-3">
              <Images className="w-4 h-4 text-sky-600" />
              <span>{nv.memories}</span>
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
              <span>{nv.familyTree}</span>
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
              <span>{nv.patientProfile}</span>
            </div>
            <ChevronRight className="w-3.5 h-3.5 text-[var(--ink-soft)]" />
          </button>

          <div className="pt-3 px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-[var(--ink-soft)]">
            {nv.preferencesSection}
          </div>

          {/* Settings Section (Appearance, Language, Plan, Logout) */}
          <button
            type="button"
            onClick={() => handleItemClick(onOpenSettings)}
            className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-bold text-[var(--ink)] bg-[var(--surface-soft)] hover:bg-[var(--surface-soft)]/80 border border-[var(--line)] transition-all cursor-pointer"
          >
            <div className="flex items-center gap-3">
              <Settings className="w-4 h-4 text-[var(--accent)]" />
              <span>{nv.settings}</span>
            </div>
            <span className="text-[10px] px-2 py-0.5 rounded-full bg-[var(--surface)] text-[var(--ink-soft)] border border-[var(--line)]">
              {dr.fourOptions}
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
                  {dr.carePlan}
                </span>
                <b className="block text-xs text-[var(--ink)] font-bold">
                  {planName}
                </b>
              </div>
            </div>
            <span className="text-xs font-bold text-[var(--accent)] hover:underline">
              {activeTier === "none" ? nv.upgradePlan : dict.common.open}
            </span>
          </button>
        </div>
      </SheetContent>
    </Sheet>
  );
}
