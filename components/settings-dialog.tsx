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
  Trash2,
  PauseCircle,
  Eraser,
} from "lucide-react";
import {
  type ActiveTier,
  type BillingInterval,
  PRICING_PLANS,
  getPrice,
} from "@/lib/pricing";
import { useTranslation } from "@/lib/i18n";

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
  // Logout & Account Management
  onLogout: () => Promise<void> | void;
  onClearDatabaseData?: () => Promise<void>;
  onDeactivateAccount?: () => Promise<void>;
  onDeleteAccount?: () => Promise<void>;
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
  onLogout,
  onClearDatabaseData,
  onDeactivateAccount,
  onDeleteAccount,
  userEmail,
  userName,
  userRole,
}: SettingsDialogProps) {
  const { dict, formatDate, formatCurrencyINR } = useTranslation();
  const s = dict.settings;
  const p = dict.pricing;
  const [activeTab, setActiveTab] = useState<"appearance" | "language" | "plan" | "logout">("appearance");
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [languageChanging, setLanguageChanging] = useState(false);
  const [accountAction, setAccountAction] = useState<null | "clear" | "deactivate" | "delete">(null);
  const [accountBusy, setAccountBusy] = useState(false);
  const [accountError, setAccountError] = useState<string | null>(null);
  const [accountSuccess, setAccountSuccess] = useState<string | null>(null);
  const [deletePhrase, setDeletePhrase] = useState("");

  const planDetails = activeTier !== "none" ? PRICING_PLANS[activeTier] : null;
  const localizedPlanMap = {
    normal: { name: p.normalName, features: p.normalFeatures },
    lite: { name: p.liteName, features: p.liteFeatures },
    pro: { name: p.proName, features: p.proFeatures },
  };
  const localizedPlan = activeTier !== "none" ? localizedPlanMap[activeTier] : null;
  const billingInterval = activeInterval || "monthly";
  const planPrice = activeTier !== "none" ? getPrice(activeTier, billingInterval) : 0;
  const intervalLabel = billingInterval === "yearly" ? p.yearly : p.monthly;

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

  const runAccountAction = async (kind: "clear" | "deactivate" | "delete") => {
    setAccountBusy(true);
    setAccountError(null);
    setAccountSuccess(null);
    try {
      if (kind === "clear" && onClearDatabaseData) {
        await onClearDatabaseData();
        setAccountSuccess(s.clearDataSuccess);
        setAccountAction(null);
      } else if (kind === "deactivate" && onDeactivateAccount) {
        await onDeactivateAccount();
      } else if (kind === "delete" && onDeleteAccount) {
        await onDeleteAccount();
      }
    } catch (err) {
      setAccountError(err instanceof Error ? err.message : "Action failed. Please try again.");
    } finally {
      setAccountBusy(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="settings-modal-content max-w-2xl p-0 flex flex-col max-h-[min(94dvh,720px)] rounded-3xl border border-[var(--line)] bg-[var(--surface)] shadow-2xl overflow-hidden">
        <DialogHeader className="shrink-0 p-5 sm:p-6 pb-3 sm:pb-4 border-b border-[var(--line)] bg-[var(--surface-soft)]">
          <div className="flex items-center gap-2 text-xs font-bold tracking-wider uppercase text-[var(--accent)] mb-1">
            <Sparkles className="w-3.5 h-3.5" />
            <span>{s.eyebrow}</span>
          </div>
          <DialogTitle className="text-2xl font-bold font-serif text-[var(--ink)] tracking-tight">
            {s.title}
          </DialogTitle>
          <DialogDescription className="text-sm text-[var(--ink-soft)]">
            {s.subtitle}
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
            <span>{s.tabAppearance}</span>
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
            <span>{s.tabLanguage}</span>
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
            <span>{s.tabBilling}</span>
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
            <span>{s.tabAccount}</span>
          </button>
        </div>

        {/* Tab Content Panes */}
        <div className="p-6 max-h-[65vh] overflow-y-auto">
          {/* TAB 1: APPEARANCE */}
          {activeTab === "appearance" && (
            <div className="space-y-4">
              <div>
                <h3 className="text-base font-bold text-[var(--ink)]">{s.themeHeading}</h3>
                <p className="text-xs text-[var(--ink-soft)] mt-0.5">
                  {s.themeSubheading}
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
                  <b className="text-sm text-[var(--ink)] font-bold">{s.lightTitle}</b>
                  <span className="text-xs text-[var(--ink-soft)] mt-1">
                    {s.lightDesc}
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
                  <b className="text-sm text-[var(--ink)] font-bold">{s.darkTitle}</b>
                  <span className="text-xs text-[var(--ink-soft)] mt-1">
                    {s.darkDesc}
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
                  <b className="text-sm text-[var(--ink)] font-bold">{s.systemTitle}</b>
                  <span className="text-xs text-[var(--ink-soft)] mt-1">
                    {s.systemDesc}
                  </span>
                </button>
              </div>
            </div>
          )}

          {/* TAB 2: LANGUAGE */}
          {activeTab === "language" && (
            <div className="space-y-4">
              <div>
                <h3 className="text-base font-bold text-[var(--ink)]">{s.languageHeading}</h3>
                <p className="text-xs text-[var(--ink-soft)] mt-0.5">
                  {s.languageSubheading}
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
                <h3 className="text-base font-bold text-[var(--ink)]">{s.billingHeading}</h3>
                <p className="text-xs text-[var(--ink-soft)] mt-0.5">
                  {s.billingSubheading}
                </p>
              </div>

              {/* Current Plan Card */}
              <div className="p-5 rounded-2xl border border-[var(--line)] bg-[var(--surface-soft)]/70 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold uppercase tracking-wider text-[var(--ink-soft)]">
                        {s.currentPlanLabel}
                      </span>
                      {activeTier === "none" ? (
                        <span className="px-2 py-0.5 text-[10px] font-bold rounded-full bg-amber-100 text-amber-800 border border-amber-300">
                          {s.statusInactive}
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 text-[10px] font-bold rounded-full bg-emerald-100 text-emerald-800 border border-emerald-300">
                          {s.statusActive}
                        </span>
                      )}
                    </div>
                    <div className="text-xl font-bold font-serif text-[var(--ink)] mt-1 flex items-center gap-2">
                      {activeTier === "none" && <Lock className="w-5 h-5 text-amber-600" />}
                      {activeTier === "normal" && <Sparkles className="w-5 h-5 text-amber-600" />}
                      {activeTier === "lite" && <Zap className="w-5 h-5 text-sky-600" />}
                      {activeTier === "pro" && <ShieldCheck className="w-5 h-5 text-emerald-600" />}
                      <span>
                        {localizedPlan ? localizedPlan.name : s.noActivePlan}
                      </span>
                      {activeTier !== "none" && (
                        <span className="text-sm font-sans font-normal text-[var(--ink-soft)]">
                          ({formatCurrencyINR(planPrice)} {billingInterval === "yearly" ? p.perYear : p.perMonth})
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
                    <span>{activeTier === "none" ? s.choosePlan : s.changeOrUpgrade}</span>
                  </button>
                </div>

                {activeTier !== "none" && (
                  <div className="pt-2 border-t border-[var(--line)] text-xs text-[var(--ink-soft)] flex flex-wrap gap-y-1 gap-x-4">
                    <span>
                      <b>{s.billingCycleLabel}:</b> {intervalLabel}
                    </span>
                    {subscriptionExpiresAt && (
                      <span>
                        <b>{s.validUntilLabel}:</b> {formatDate(subscriptionExpiresAt)}
                      </span>
                    )}
                  </div>
                )}
              </div>

              {/* Plan Benefits Summary */}
              {(localizedPlan || planDetails) && (
                <div className="space-y-2">
                  <span className="text-xs font-bold uppercase tracking-wider text-[var(--ink-soft)]">
                    {s.featuresUnlockedWith} {localizedPlan?.name || planDetails?.name}
                  </span>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-[var(--ink)]">
                    {(localizedPlan?.features || []).map((feat, idx) => (
                      <div key={idx} className="flex items-start gap-2 p-2 rounded-lg bg-[var(--surface)] border border-[var(--line)]">
                        <Check className="w-3.5 h-3.5 text-emerald-600 mt-0.5 shrink-0" />
                        <span>{feat}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* TAB 4: LOGOUT & ACCOUNT */}
          {activeTab === "logout" && (
            <div className="space-y-4">
              <div>
                <h3 className="text-base font-bold text-[var(--ink)]">{s.accountHeading}</h3>
                <p className="text-xs text-[var(--ink-soft)] mt-0.5">
                  {s.accountSubheading}
                </p>
              </div>

              {/* User Identity Details */}
              <div className="p-4 rounded-2xl border border-[var(--line)] bg-[var(--surface-soft)] space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs text-[var(--ink-soft)]">{s.displayNameLabel}</span>
                  <b className="text-sm text-[var(--ink)] font-semibold">{userName || s.defaultUserName}</b>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-xs text-[var(--ink-soft)]">{s.emailLabel}</span>
                  <span className="text-xs text-[var(--ink)] font-mono">{userEmail || dict.drawer.activeStatus}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-xs text-[var(--ink-soft)]">{s.roleLabel}</span>
                  <span className="text-xs font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-[var(--surface)] border border-[var(--line)] text-[var(--ink)]">
                    {userRole === "caregiver" ? dict.drawer.roleCaregiver : userRole === "doctor" ? dict.drawer.roleDoctor : dict.drawer.rolePatient}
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
                    <span>{s.signOutButton}</span>
                  </button>
                </div>
              ) : (
                <div className="p-4 rounded-2xl border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/20 space-y-3">
                  <div className="flex items-start gap-3">
                    <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                    <div>
                      <b className="text-sm font-bold text-[var(--ink)]">{s.confirmSignOutTitle}</b>
                      <p className="text-xs text-[var(--ink-soft)] mt-0.5">
                        {s.confirmSignOutDesc}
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
                      {dict.common.cancel}
                    </button>
                    <button
                      type="button"
                      disabled={loggingOut}
                      onClick={handleConfirmLogout}
                      className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold shadow-sm transition-all cursor-pointer flex items-center gap-1.5"
                    >
                      {loggingOut ? s.signingOut : s.confirmSignOutBtn}
                    </button>
                  </div>
                </div>
              )}

              {/* Data & Account Management (Clear Data, Deactivate, Delete) */}
              {(onClearDatabaseData || onDeactivateAccount || onDeleteAccount) && (
                <div className="pt-4 mt-2 border-t border-[var(--line)] space-y-3">
                  <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-rose-700 dark:text-rose-400">
                    <AlertTriangle className="w-3.5 h-3.5" />
                    <span>{s.dangerZoneTitle}</span>
                  </div>

                  {accountError && (
                    <div className="p-3 rounded-xl border border-rose-300 bg-rose-50 dark:bg-rose-950/30 text-xs text-rose-800 dark:text-rose-300">
                      {accountError}
                    </div>
                  )}
                  {accountSuccess && (
                    <div className="p-3 rounded-xl border border-emerald-300 bg-emerald-50 dark:bg-emerald-950/30 text-xs text-emerald-800 dark:text-emerald-300">
                      {accountSuccess}
                    </div>
                  )}

                  {accountAction === null && (
                    <div className="space-y-2">
                      {onClearDatabaseData && (
                        <button
                          type="button"
                          onClick={() => {
                            setAccountError(null);
                            setAccountSuccess(null);
                            setAccountAction("clear");
                          }}
                          className="w-full flex items-center justify-between p-3 rounded-xl border border-[var(--line)] bg-[var(--surface)] hover:bg-[var(--surface-soft)] text-left text-xs font-semibold text-[var(--ink)] transition cursor-pointer"
                        >
                          <span className="flex items-center gap-2">
                            <Eraser className="w-4 h-4 text-amber-600 shrink-0" />
                            <span>{s.clearDataBtn}</span>
                          </span>
                          <ChevronRight className="w-4 h-4 text-[var(--ink-soft)]" />
                        </button>
                      )}

                      {onDeactivateAccount && (
                        <button
                          type="button"
                          onClick={() => {
                            setAccountError(null);
                            setAccountSuccess(null);
                            setAccountAction("deactivate");
                          }}
                          className="w-full flex items-center justify-between p-3 rounded-xl border border-amber-200 dark:border-amber-900/50 bg-amber-50/70 dark:bg-amber-950/20 hover:bg-amber-100/70 text-left text-xs font-semibold text-amber-900 dark:text-amber-300 transition cursor-pointer"
                        >
                          <span className="flex items-center gap-2">
                            <PauseCircle className="w-4 h-4 text-amber-600 shrink-0" />
                            <span>{s.deactivateAccountBtn}</span>
                          </span>
                          <ChevronRight className="w-4 h-4 opacity-70" />
                        </button>
                      )}

                      {onDeleteAccount && (
                        <button
                          type="button"
                          onClick={() => {
                            setAccountError(null);
                            setAccountSuccess(null);
                            setDeletePhrase("");
                            setAccountAction("delete");
                          }}
                          className="w-full flex items-center justify-between p-3 rounded-xl border border-rose-200 dark:border-rose-900/50 bg-rose-50 dark:bg-rose-950/20 hover:bg-rose-100 dark:hover:bg-rose-950/40 text-left text-xs font-bold text-rose-700 dark:text-rose-400 transition cursor-pointer"
                        >
                          <span className="flex items-center gap-2">
                            <Trash2 className="w-4 h-4 shrink-0" />
                            <span>{s.deleteAccountBtn}</span>
                          </span>
                          <ChevronRight className="w-4 h-4 opacity-70" />
                        </button>
                      )}
                    </div>
                  )}

                  {accountAction === "clear" && (
                    <div className="p-4 rounded-2xl border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/20 space-y-3">
                      <b className="text-sm font-bold text-[var(--ink)] block">{s.confirmClearTitle}</b>
                      <p className="text-xs text-[var(--ink-soft)]">{s.confirmClearDesc}</p>
                      <div className="flex justify-end gap-2">
                        <button
                          type="button"
                          disabled={accountBusy}
                          onClick={() => setAccountAction(null)}
                          className="px-3.5 py-2 rounded-xl border border-[var(--line)] bg-[var(--surface)] text-[var(--ink)] text-xs font-bold cursor-pointer"
                        >
                          {dict.common.cancel}
                        </button>
                        <button
                          type="button"
                          disabled={accountBusy}
                          onClick={() => runAccountAction("clear")}
                          className="px-3.5 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold cursor-pointer"
                        >
                          {accountBusy ? s.clearingData : s.clearDataBtn}
                        </button>
                      </div>
                    </div>
                  )}

                  {accountAction === "deactivate" && (
                    <div className="p-4 rounded-2xl border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/20 space-y-3">
                      <b className="text-sm font-bold text-[var(--ink)] block">{s.confirmDeactivateTitle}</b>
                      <p className="text-xs text-[var(--ink-soft)]">{s.confirmDeactivateDesc}</p>
                      <div className="flex justify-end gap-2">
                        <button
                          type="button"
                          disabled={accountBusy}
                          onClick={() => setAccountAction(null)}
                          className="px-3.5 py-2 rounded-xl border border-[var(--line)] bg-[var(--surface)] text-[var(--ink)] text-xs font-bold cursor-pointer"
                        >
                          {dict.common.cancel}
                        </button>
                        <button
                          type="button"
                          disabled={accountBusy}
                          onClick={() => runAccountAction("deactivate")}
                          className="px-3.5 py-2 rounded-xl bg-amber-700 hover:bg-amber-800 text-white text-xs font-bold cursor-pointer"
                        >
                          {accountBusy ? s.deactivating : s.deactivateAccountBtn}
                        </button>
                      </div>
                    </div>
                  )}

                  {accountAction === "delete" && (
                    <div className="p-4 rounded-2xl border border-rose-300 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/20 space-y-3">
                      <b className="text-sm font-bold text-rose-900 dark:text-rose-200 block">{s.confirmDeleteTitle}</b>
                      <p className="text-xs text-rose-800 dark:text-rose-300">{s.confirmDeleteDesc}</p>
                      <label className="block space-y-1.5">
                        <span className="text-[11px] font-semibold text-rose-800 dark:text-rose-300 block">
                          {s.confirmDeleteInputHint}
                        </span>
                        <input
                          type="text"
                          value={deletePhrase}
                          onChange={(e) => setDeletePhrase(e.target.value)}
                          placeholder="DELETE"
                          className="w-full px-3 py-2 rounded-xl border border-rose-300 dark:border-rose-700 bg-white dark:bg-slate-900 text-xs font-mono text-[var(--ink)]"
                        />
                      </label>
                      <div className="flex justify-end gap-2">
                        <button
                          type="button"
                          disabled={accountBusy}
                          onClick={() => setAccountAction(null)}
                          className="px-3.5 py-2 rounded-xl border border-[var(--line)] bg-[var(--surface)] text-[var(--ink)] text-xs font-bold cursor-pointer"
                        >
                          {dict.common.cancel}
                        </button>
                        <button
                          type="button"
                          disabled={accountBusy || deletePhrase.trim().toUpperCase() !== "DELETE"}
                          onClick={() => runAccountAction("delete")}
                          className="px-3.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 disabled:opacity-50 text-white text-xs font-bold cursor-pointer"
                        >
                          {accountBusy ? s.deletingAccount : s.confirmDeleteBtn}
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
