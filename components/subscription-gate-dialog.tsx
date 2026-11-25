"use client";

import React from "react";
import Link from "next/link";
import { Lock, Sparkles, Zap, ShieldCheck, ArrowRight, Check, X } from "lucide-react";
import {
  ActiveTier,
  PlanTier,
  PRICING_PLANS,
  formatINR,
  getPrice,
} from "@/lib/pricing";

interface SubscriptionGateDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  featureTitle: string;
  requiredTier: PlanTier;
  currentTier: ActiveTier;
  onInstantTestActivate?: (tier: PlanTier) => void;
  onOpenPlansModal?: (tier?: PlanTier) => void;
}

export function SubscriptionGateDialog({
  open,
  onOpenChange,
  featureTitle,
  requiredTier,
  currentTier,
  onInstantTestActivate,
  onOpenPlansModal,
}: SubscriptionGateDialogProps) {
  if (!open) return null;

  const targetPlan = PRICING_PLANS[requiredTier];
  const monthlyCost = formatINR(targetPlan.monthlyPrice);

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-[100] flex items-center justify-center p-3 sm:p-4 bg-ink/65 backdrop-blur-xs animate-in fade-in duration-200"
      onClick={() => onOpenChange(false)}
    >
      <div
        className="w-full max-w-md bg-surface rounded-3xl border border-line p-5 sm:p-7 shadow-2xl space-y-4 sm:space-y-5 text-ink relative max-h-[88dvh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Close Button */}
        <button
          type="button"
          onClick={() => onOpenChange(false)}
          className="absolute top-4 right-4 w-11 h-11 min-h-[44px] min-w-[44px] rounded-full bg-sky-50 hover:bg-sky-100 text-ink-soft hover:text-ink flex items-center justify-center transition border border-line focus-visible:outline-focus cursor-pointer"
          aria-label="Close dialog"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Lock Icon Header */}
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-2xl bg-sky-100 text-link flex items-center justify-center shadow-xs">
            <Lock className="w-6 h-6 text-link" />
          </div>
          <div>
            <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-sky-100 text-ink border border-line">
              Plan Upgrade Required
            </span>
            <h2 className="font-heading text-xl sm:text-2xl font-bold text-ink pt-1">
              {featureTitle}
            </h2>
          </div>
        </div>

        {/* Status Explanation */}
        <div className="p-3.5 rounded-2xl bg-sky-50 border border-line text-xs sm:text-sm text-ink-soft leading-relaxed">
          {currentTier === "none" ? (
            <p>
              You are currently viewing Neurovia <strong className="text-ink">without an active subscription</strong>. All features are locked until an introductory plan is activated starting at just <strong className="text-ink">₹1</strong>.
            </p>
          ) : (
            <p>
              Your active plan is <strong className="text-ink">{PRICING_PLANS[currentTier]?.name} ({formatINR(PRICING_PLANS[currentTier]?.monthlyPrice)}/mo)</strong>. This feature requires the <strong className="text-ink">{targetPlan.name} Plan</strong> ({monthlyCost}/mo).
            </p>
          )}
        </div>

        {/* Target Tier Card Preview */}
        <div className="p-4 rounded-2xl bg-surface border-2 border-focus shadow-xs space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              {requiredTier === "normal" && <Sparkles className="w-4 h-4 text-link" />}
              {requiredTier === "lite" && <Zap className="w-4 h-4 text-link" />}
              {requiredTier === "pro" && <ShieldCheck className="w-4 h-4 text-link" />}
              <span className="font-heading font-bold text-base text-ink">
                {targetPlan.name} Plan
              </span>
            </div>
            <div className="flex items-baseline gap-1">
              <span className="font-heading text-2xl font-extrabold text-ink tabular-nums">
                {monthlyCost}
              </span>
              <span className="text-xs text-ink-soft">/ month</span>
            </div>
          </div>
          <p className="text-xs text-ink-soft leading-snug">
            {targetPlan.tagline}
          </p>
          <ul className="text-xs text-ink-soft space-y-1.5 pt-1.5 border-t border-line">
            {targetPlan.features.slice(0, 3).map((f, idx) => (
              <li key={idx} className="flex items-center gap-1.5">
                <Check className="w-3.5 h-3.5 text-success shrink-0" />
                <span className="text-ink">{f.text}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* Actions */}
        <div className="space-y-2 pt-1">
          {onOpenPlansModal ? (
            <button
              type="button"
              onClick={() => {
                onOpenChange(false);
                onOpenPlansModal(requiredTier);
              }}
              className="w-full min-h-[48px] py-3 px-4 rounded-xl font-bold text-base bg-accent hover:bg-accent-hover active:bg-accent-pressed text-on-accent shadow-md transition flex items-center justify-center gap-2 focus-visible:outline-focus cursor-pointer"
            >
              <span>View Plans & Subscribe In-App</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          ) : (
            <Link
              href="/pricing"
              onClick={() => onOpenChange(false)}
              className="w-full min-h-[48px] py-3 px-4 rounded-xl font-bold text-base bg-accent hover:bg-accent-hover active:bg-accent-pressed text-on-accent shadow-md transition flex items-center justify-center gap-2 focus-visible:outline-focus"
            >
              <span>View All Plans & Subscribe</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          )}

          {onInstantTestActivate && (
            <div className="pt-2 border-t border-line flex items-center justify-between text-xs text-ink-soft">
              <span>Test feature instantly:</span>
              <button
                type="button"
                onClick={() => {
                  onInstantTestActivate(requiredTier);
                  onOpenChange(false);
                }}
                className="px-3 py-1.5 min-h-[36px] rounded-lg bg-sky-100 hover:bg-sky-200 text-ink font-semibold transition border border-line focus-visible:outline-focus"
              >
                Activate {targetPlan.name} ({monthlyCost})
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
