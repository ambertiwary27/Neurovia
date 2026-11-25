"use client";

import React, { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Sun,
  Moon,
  Laptop,
  Languages,
  CreditCard,
  LogOut,
  Check,
  Sparkles,
  Zap,
  ShieldCheck,
  Lock,
  AlertTriangle,
  ChevronRight,
  ExternalLink,
} from "lucide-react";
import {
  type ActiveTier,
  type BillingInterval,
  type PlanTier,
  PRICING_PLANS,
  getPrice,
  formatINR,
} from "@/lib/pricing";

export type ThemeOption = "light" | "dark" | "system";

export interface SettingsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  // Appearance
  currentTheme: ThemeOption;
  onThemeChange: (theme: ThemeOption) => void;
  // Language
  currentLanguage: string;
  languages: { id: string; name: string }[];
  onLanguageChange: (langId: string) => Promise<void> | void;
  // Plan & Subscription
  activeTier: ActiveTier;
  activeInterval: BillingInterval | null;
  subscriptionExpiresAt?: string | null;
  onOpenPricingModal: () => void;
  onTestActivateTier?: (tier: PlanTier) => void;
  onResetUnsubscribed?: () => void;
  // Logout
  onLogout: () => Promise<void> | void;
  // User info
  userEmail?: string;
  userName?: string;
  userRole?: string;
}

export function SettingsDialog({
  open,
  onOpenChange,
  currentTheme,
  onThemeChange,
  currentLanguage,
  languages,
  onLanguageChange,
  activeTier,
  activeInterval,
  subscriptionExpiresAt,
  onOpenPricingModal,
  onTestActivateTier,
  onResetUnsubscribed,
  onLogout,
  userEmail,
  userName,
  userRole,
}: SettingsDialogProps) {
  const [activeTab, setActiveTab] = useState<"appearance" | "language" | "plan" | "logout">("appearance");
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [languageChanging, setLanguageChanging] = useState(false);

  const planDetails = activeTier !== "none" ? PRICING_PLANS[activeTier] : null;
  const billingInterval = activeInterval || "monthly";
  const planPrice = activeTier !== "none" ? getPrice(activeTier, billingInterval) : 0;
  const intervalLabel = billingInterval === "yearly" ? "Yearly" : "Monthly";

  const handleSelectLanguage = async (langId: string) => {
    if (langId === currentLanguage || languageChanging) return;
    setLanguageChanging(true);
    try {
      await onLanguageChange(langId);
    } finally {
      setLanguageChanging(false);
    }
  };

  const handleConfirmLogout = async () => {
    setLoggingOut(true);
    try {
      await onLogout();
    } finally {
      setLoggingOut(false);
      setShowLogoutConfirm(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="settings-modal-content max-w-2xl p-0 flex flex-col max-h-[min(94dvh,720px)] rounded-3xl border border-[var(--line)] bg-[var(--surface)] shadow-2xl overflow-hidden">
        <DialogHeader className="shrink-0 p-5 sm:p-6 pb-3 sm:pb-4 border-b border-[var(--line)] bg-[var(--surface-soft)]">
          <div className="flex items-center gap-2 text-xs font-bold tracking-wider uppercase text-[var(--accent)] mb-1">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Preferences & Settings</span>
          </div>
          <DialogTitle className="text-2xl font-bold font-serif text-[var(--ink)] tracking-tight">
            Settings
          </DialogTitle>
          <DialogDescription className="text-sm text-[var(--ink-soft)]">
            Manage your appearance, language, care plan subscription, and account session.
          </DialogDescription>
        </DialogHeader>

        {/* Settings Navigation Tabs */}
        <div className="shrink-0 grid grid-cols-4 border-b border-[var(--line)] bg-[var(--surface-soft)]/50 text-xs font-semibold text-[var(--ink-soft)]">
          <button
            type="button"
            onClick={() => setActiveTab("appearance")}
            className={`flex flex-col sm:flex-row items-center justify-center gap-1.5 py-3 px-2 border-b-2 transition-all cursor-pointer ${
              activeTab === "appearance"
                ? "border-[var(--accent)] text-[var(--accent)] bg-[var(--surface)] font-bold shadow-sm"
                : "border-transparent hover:text-[var(--ink)] hover:bg-[var(--surface)]/60"
            }`}
          >
            {currentTheme === "dark" ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
            <span>Appearance</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("language")}
            className={`flex flex-col sm:flex-row items-center justify-center gap-1.5 py-3 px-2 border-b-2 transition-all cursor-pointer ${
              activeTab === "language"
                ? "border-[var(--accent)] text-[var(--accent)] bg-[var(--surface)] font-bold shadow-sm"
                : "border-transparent hover:text-[var(--ink)] hover:bg-[var(--surface)]/60"
            }`}
          >
            <Languages className="w-4 h-4" />
            <span>Language</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("plan")}
            className={`flex flex-col sm:flex-row items-center justify-center gap-1.5 py-3 px-2 border-b-2 transition-all cursor-pointer ${
              activeTab === "plan"
                ? "border-[var(--accent)] text-[var(--accent)] bg-[var(--surface)] font-bold shadow-sm"
                : "border-transparent hover:text-[var(--ink)] hover:bg-[var(--surface)]/60"
            }`}
          >
            <CreditCard className="w-4 h-4" />
            <span>Plan & Billing</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("logout")}
            className={`flex flex-col sm:flex-row items-center justify-center gap-1.5 py-3 px-2 border-b-2 transition-all cursor-pointer ${
              activeTab === "logout"
                ? "border-[var(--accent)] text-[var(--accent)] bg-[var(--surface)] font-bold shadow-sm"
                : "border-transparent hover:text-[var(--ink)] hover:bg-[var(--surface)]/60"
            }`}
          >
            <LogOut className="w-4 h-4" />
            <span>Account</span>
          </button>
        </div>

        {/* Tab Content Panes */}
        <div className="p-6 max-h-[65vh] overflow-y-auto">
          {/* TAB 1: APPEARANCE */}
          {activeTab === "appearance" && (
            <div className="space-y-4">
              <div>
                <h3 className="text-base font-bold text-[var(--ink)]">Theme Preference</h3>
                <p className="text-xs text-[var(--ink-soft)] mt-0.5">
                  Choose how Neurovia looks to you. Preferences persist across logins and reloads.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
                {/* Light Mode */}
                <button
                  type="button"
                  onClick={() => onThemeChange("light")}
                  className={`flex flex-col items-start p-4 rounded-2xl border text-left transition-all cursor-pointer ${
                    currentTheme === "light"
                      ? "border-[var(--accent)] bg-[var(--accent)]/5 shadow-md ring-2 ring-[var(--accent)]/20"
                      : "border-[var(--line)] bg-[var(--surface)] hover:border-[var(--control-border)]"
                  }`}
                >
                  <div className="flex items-center justify-between w-full mb-3">
                    <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center border border-amber-200">
                      <Sun className="w-5 h-5" />
                    </div>
                    {currentTheme === "light" && (
                      <span className="w-6 h-6 rounded-full bg-[var(--accent)] text-white flex items-center justify-center">
                        <Check className="w-3.5 h-3.5" />
                      </span>
                    )}
                  </div>
                  <b className="text-sm text-[var(--ink)] font-bold">Light Mode</b>
                  <span className="text-xs text-[var(--ink-soft)] mt-1">
                    Warm cloudy white surfaces and calm daylight contrast.
                  </span>
                </button>

                {/* Dark Mode */}
                <button
                  type="button"
                  onClick={() => onThemeChange("dark")}
                  className={`flex flex-col items-start p-4 rounded-2xl border text-left transition-all cursor-pointer ${
                    currentTheme === "dark"
                      ? "border-[var(--accent)] bg-[var(--accent)]/5 shadow-md ring-2 ring-[var(--accent)]/20"
                      : "border-[var(--line)] bg-[var(--surface)] hover:border-[var(--control-border)]"
                  }`}
                >
                  <div className="flex items-center justify-between w-full mb-3">
                    <div className="w-10 h-10 rounded-xl bg-slate-900 text-sky-400 flex items-center justify-center border border-slate-700">
                      <Moon className="w-5 h-5" />
                    </div>
                    {currentTheme === "dark" && (
                      <span className="w-6 h-6 rounded-full bg-[var(--accent)] text-white flex items-center justify-center">
                        <Check className="w-3.5 h-3.5" />
                      </span>
                    )}
                  </div>
                  <b className="text-sm text-[var(--ink)] font-bold">Dark Mode</b>
                  <span className="text-xs text-[var(--ink-soft)] mt-1">
                    Deep navy tones for restful night viewing and reduced glare.
                  </span>
                </button>

                {/* System Default */}
                <button
                  type="button"
                  onClick={() => onThemeChange("system")}
                  className={`flex flex-col items-start p-4 rounded-2xl border text-left transition-all cursor-pointer ${
                    currentTheme === "system"
                      ? "border-[var(--accent)] bg-[var(--accent)]/5 shadow-md ring-2 ring-[var(--accent)]/20"
                      : "border-[var(--line)] bg-[var(--surface)] hover:border-[var(--control-border)]"
                  }`}
                >
                  <div className="flex items-center justify-between w-full mb-3">
                    <div className="w-10 h-10 rounded-xl bg-[var(--surface-soft)] text-[var(--ink)] flex items-center justify-center border border-[var(--line)]">
                      <Laptop className="w-5 h-5" />
                    </div>
                    {currentTheme === "system" && (
                      <span className="w-6 h-6 rounded-full bg-[var(--accent)] text-white flex items-center justify-center">
                        <Check className="w-3.5 h-3.5" />
                      </span>
                    )}
                  </div>
                  <b className="text-sm text-[var(--ink)] font-bold">System Default</b>
                  <span className="text-xs text-[var(--ink-soft)] mt-1">
                    Automatically syncs with your device operating system setting.
                  </span>
                </button>
              </div>
            </div>
          )}

          {/* TAB 2: LANGUAGE */}
          {activeTab === "language" && (
            <div className="space-y-4">
              <div>
                <h3 className="text-base font-bold text-[var(--ink)]">Select Language</h3>
                <p className="text-xs text-[var(--ink-soft)] mt-0.5">
                  Neurovia supports 9 regional languages. Changes are applied immediately and saved to your profile.
                </p>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 pt-2">
                {languages.map((lang) => {
                  const isSelected = currentLanguage === lang.id;
                  return (
                    <button
                      key={lang.id}
                      type="button"
                      disabled={languageChanging}
                      onClick={() => handleSelectLanguage(lang.id)}
                      className={`flex items-center justify-between p-3.5 rounded-xl border text-left transition-all cursor-pointer ${
                        isSelected
                          ? "border-[var(--accent)] bg-[var(--accent)]/10 text-[var(--accent)] font-bold shadow-sm ring-1 ring-[var(--accent)]/20"
                          : "border-[var(--line)] bg-[var(--surface)] text-[var(--ink)] hover:border-[var(--control-border)] hover:bg-[var(--surface-soft)]"
                      }`}
                    >
                      <span className="text-sm font-medium">{lang.name}</span>
                      {isSelected ? (
                        <Check className="w-4 h-4 text-[var(--accent)]" />
                      ) : (
                        <span className="w-2 h-2 rounded-full bg-[var(--line)]" />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* TAB 3: PLAN & SUBSCRIPTION */}
          {activeTab === "plan" && (
            <div className="space-y-4">
              <div>
                <h3 className="text-base font-bold text-[var(--ink)]">Subscription Status</h3>
                <p className="text-xs text-[var(--ink-soft)] mt-0.5">
                  View your active care tier and upgrade directly without leaving the dashboard.
                </p>
              </div>

              {/* Current Plan Card */}
              <div className="p-5 rounded-2xl border border-[var(--line)] bg-[var(--surface-soft)]/70 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold uppercase tracking-wider text-[var(--ink-soft)]">
                        Current Plan
                      </span>
                      {activeTier === "none" ? (
                        <span className="px-2 py-0.5 text-[10px] font-bold rounded-full bg-amber-100 text-amber-800 border border-amber-300">
                          Inactive / Locked
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 text-[10px] font-bold rounded-full bg-emerald-100 text-emerald-800 border border-emerald-300">
                          Active · Verified
                        </span>
                      )}
                    </div>
                    <div className="text-xl font-bold font-serif text-[var(--ink)] mt-1 flex items-center gap-2">
                      {activeTier === "none" && <Lock className="w-5 h-5 text-amber-600" />}
                      {activeTier === "normal" && <Sparkles className="w-5 h-5 text-amber-600" />}
                      {activeTier === "lite" && <Zap className="w-5 h-5 text-sky-600" />}
                      {activeTier === "pro" && <ShieldCheck className="w-5 h-5 text-emerald-600" />}
                      <span>
                        {planDetails ? planDetails.name : "No Active Plan"}
                      </span>
                      {activeTier !== "none" && (
                        <span className="text-sm font-sans font-normal text-[var(--ink-soft)]">
                          ({formatINR(planPrice)} / {billingInterval === "yearly" ? "year" : "month"})
                        </span>
                      )}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      onOpenChange(false);
                      onOpenPricingModal();
                    }}
                    className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white font-bold text-sm shadow-sm transition-all cursor-pointer whitespace-nowrap"
                  >
                    <Sparkles className="w-4 h-4" />
                    <span>{activeTier === "none" ? "Choose a Plan" : "Change or Upgrade Plan"}</span>
                  </button>
                </div>

                {activeTier !== "none" && (
                  <div className="pt-2 border-t border-[var(--line)] text-xs text-[var(--ink-soft)] flex flex-wrap gap-y-1 gap-x-4">
                    <span>
                      <b>Billing:</b> {intervalLabel} cycle
                    </span>
                    {subscriptionExpiresAt && (
                      <span>
                        <b>Valid until:</b> {new Date(subscriptionExpiresAt).toLocaleDateString()}
                      </span>
                    )}
                  </div>
                )}
              </div>

              {/* Plan Benefits Summary */}
              {planDetails && (
                <div className="space-y-2">
                  <span className="text-xs font-bold uppercase tracking-wider text-[var(--ink-soft)]">
                    Features Unlocked with {planDetails.name}
                  </span>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-[var(--ink)]">
                    {planDetails.features.map((feat, idx) => (
                      <div key={idx} className="flex items-start gap-2 p-2 rounded-lg bg-[var(--surface)] border border-[var(--line)]">
                        <Check className="w-3.5 h-3.5 text-emerald-600 mt-0.5 shrink-0" />
                        <span>{typeof feat === "string" ? feat : feat.text}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Developer Test Switcher */}
              {(onTestActivateTier || onResetUnsubscribed) && (
                <div className="pt-3 border-t border-[var(--line)]">
                  <span className="text-[11px] font-bold text-[var(--ink-soft)] uppercase tracking-wider">
                    Quick Verification Switcher (Instant Test)
                  </span>
                  <div className="flex flex-wrap gap-2 mt-2">
                    {onResetUnsubscribed && (
                      <button
                        type="button"
                        onClick={() => onResetUnsubscribed()}
                        className={`text-xs px-2.5 py-1.5 rounded-lg border font-medium cursor-pointer ${
                          activeTier === "none"
                            ? "bg-amber-100 text-amber-900 border-amber-300 font-bold"
                            : "bg-[var(--surface)] text-[var(--ink-soft)] border-[var(--line)] hover:border-amber-400"
                        }`}
                      >
                        🔒 No Plan
                      </button>
                    )}
                    {onTestActivateTier && (
                      <>
                        <button
                          type="button"
                          onClick={() => onTestActivateTier("normal")}
                          className={`text-xs px-2.5 py-1.5 rounded-lg border font-medium cursor-pointer ${
                            activeTier === "normal"
                              ? "bg-amber-100 text-amber-900 border-amber-400 font-bold"
                              : "bg-[var(--surface)] text-[var(--ink-soft)] border-[var(--line)] hover:border-amber-400"
                          }`}
                        >
                          ⭐ Normal (₹1)
                        </button>
                        <button
                          type="button"
                          onClick={() => onTestActivateTier("lite")}
                          className={`text-xs px-2.5 py-1.5 rounded-lg border font-medium cursor-pointer ${
                            activeTier === "lite"
                              ? "bg-sky-100 text-sky-900 border-sky-400 font-bold"
                              : "bg-[var(--surface)] text-[var(--ink-soft)] border-[var(--line)] hover:border-sky-400"
                          }`}
                        >
                          ⚡ Lite (₹2)
                        </button>
                        <button
                          type="button"
                          onClick={() => onTestActivateTier("pro")}
                          className={`text-xs px-2.5 py-1.5 rounded-lg border font-medium cursor-pointer ${
                            activeTier === "pro"
                              ? "bg-slate-900 text-amber-400 border-slate-700 font-bold"
                              : "bg-[var(--surface)] text-[var(--ink-soft)] border-[var(--line)] hover:border-slate-800"
                          }`}
                        >
                          👑 Pro (₹3)
                        </button>
                      </>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* TAB 4: LOGOUT & ACCOUNT */}
          {activeTab === "logout" && (
            <div className="space-y-4">
              <div>
                <h3 className="text-base font-bold text-[var(--ink)]">Account & Session</h3>
                <p className="text-xs text-[var(--ink-soft)] mt-0.5">
                  View your account credentials and securely sign out of your session.
                </p>
              </div>

              {/* User Identity Details */}
              <div className="p-4 rounded-2xl border border-[var(--line)] bg-[var(--surface-soft)] space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs text-[var(--ink-soft)]">Display Name</span>
                  <b className="text-sm text-[var(--ink)] font-semibold">{userName || "Neurovia User"}</b>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-xs text-[var(--ink-soft)]">Email Address</span>
                  <span className="text-xs text-[var(--ink)] font-mono">{userEmail || "Connected"}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-xs text-[var(--ink-soft)]">Care Role</span>
                  <span className="text-xs font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-[var(--surface)] border border-[var(--line)] text-[var(--ink)]">
                    {userRole || "Patient"}
                  </span>
                </div>
              </div>

              {/* Logout Trigger or Confirmation Dialog */}
              {!showLogoutConfirm ? (
                <div className="pt-2">
                  <button
                    type="button"
                    onClick={() => setShowLogoutConfirm(true)}
                    className="w-full flex items-center justify-center gap-2 p-3.5 rounded-xl border border-red-200 dark:border-red-900/40 bg-red-50 dark:bg-red-950/20 text-red-700 dark:text-red-400 hover:bg-red-100 dark:hover:bg-red-950/40 font-bold text-sm transition-all cursor-pointer"
                  >
                    <LogOut className="w-4 h-4" />
                    <span>Sign Out of Neurovia</span>
                  </button>
                </div>
              ) : (
                <div className="p-4 rounded-2xl border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/20 space-y-3">
                  <div className="flex items-start gap-3">
                    <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                    <div>
                      <b className="text-sm font-bold text-[var(--ink)]">Are you sure you want to sign out?</b>
                      <p className="text-xs text-[var(--ink-soft)] mt-0.5">
                        You will need to sign in again to access your private memory vault, cognitive tracking, and caregiver alerts.
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-end gap-2 pt-2">
                    <button
                      type="button"
                      disabled={loggingOut}
                      onClick={() => setShowLogoutConfirm(false)}
                      className="px-4 py-2 rounded-xl border border-[var(--line)] bg-[var(--surface)] text-[var(--ink)] text-xs font-bold hover:bg-[var(--surface-soft)] cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      disabled={loggingOut}
                      onClick={handleConfirmLogout}
                      className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold shadow-sm transition-all cursor-pointer flex items-center gap-1.5"
                    >
                      {loggingOut ? "Signing out…" : "Yes, Sign Out"}
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
