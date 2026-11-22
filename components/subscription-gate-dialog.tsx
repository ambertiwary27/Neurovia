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
}

export function SubscriptionGateDialog({
  open,
  onOpenChange,
  featureTitle,
  requiredTier,
  currentTier,
  onInstantTestActivate,
}: SubscriptionGateDialogProps) {
  if (!open) return null;

  const targetPlan = PRICING_PLANS[requiredTier];
  const monthlyCost = formatINR(targetPlan.monthlyPrice);

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#1a1612]/60 backdrop-blur-xs animate-in fade-in duration-200"
      onClick={() => onOpenChange(false)}
    >
      <div
        className="w-full max-w-md bg-[#fffdfa] rounded-3xl border border-[#ded5c6] p-6 sm:p-7 shadow-2xl space-y-5 text-[#29231d] relative"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Close Button */}
        <button
          type="button"
          onClick={() => onOpenChange(false)}
          className="absolute top-4 right-4 w-8 h-8 rounded-full bg-[#f4ede2] hover:bg-[#eae0d2] text-[#5c4e3f] flex items-center justify-center transition"
          aria-label="Close dialog"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Lock Icon Header */}
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-2xl bg-[#efe7db] text-[#5c4e3f] flex items-center justify-center shadow-xs">
            <Lock className="w-6 h-6 text-[#7a5c2e]" />
          </div>
          <div>
            <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-[#faedd9] text-[#82541a] border border-[#e8d2b0]">
              Subscription Required
            </span>
            <h2 className="font-serif text-xl sm:text-2xl font-bold text-[#29231d] pt-0.5">
              {featureTitle}
            </h2>
          </div>
        </div>

        {/* Status Explanation */}
        <div className="p-3.5 rounded-2xl bg-[#f7f2ea] border border-[#ded5c6]/80 text-xs sm:text-sm text-[#5c4e3f] leading-relaxed">
          {currentTier === "none" ? (
            <p>
              You are currently viewing Neurovia <strong>without an active subscription</strong>. All features are locked until an introductory plan is activated starting at just <strong>₹1</strong>.
            </p>
          ) : (
            <p>
              Your active plan is <strong>{PRICING_PLANS[currentTier]?.name} ({formatINR(PRICING_PLANS[currentTier]?.monthlyPrice)}/mo)</strong>. This feature requires the <strong>{targetPlan.name} Plan</strong> ({monthlyCost}/mo).
            </p>
          )}
        </div>

        {/* Target Tier Card Preview */}
        <div className="p-4 rounded-2xl bg-[#ffffff] border-2 border-[#806c57] shadow-xs space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              {requiredTier === "normal" && <Sparkles className="w-4 h-4 text-[#857159]" />}
              {requiredTier === "lite" && <Zap className="w-4 h-4 text-[#7a5c2e]" />}
              {requiredTier === "pro" && <ShieldCheck className="w-4 h-4 text-[#29231d]" />}
              <span className="font-serif font-bold text-base text-[#29231d]">
                {targetPlan.name} Plan
              </span>
            </div>
            <div className="flex items-baseline gap-1">
              <span className="font-serif text-2xl font-extrabold text-[#29231d]">
                {monthlyCost}
              </span>
              <span className="text-[11px] text-[#786b59]">/ month</span>
            </div>
          </div>
          <p className="text-[11px] text-[#665846] leading-snug">
            {targetPlan.tagline}
          </p>
          <ul className="text-[11px] text-[#524433] space-y-1 pt-1 border-t border-[#eee8dc]">
            {targetPlan.features.slice(0, 3).map((f, idx) => (
              <li key={idx} className="flex items-center gap-1.5">
                <Check className="w-3.5 h-3.5 text-[#5c4e3f] shrink-0" />
                <span>{f.text}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* Actions */}
        <div className="space-y-2 pt-1">
          <Link
            href="/pricing"
            onClick={() => onOpenChange(false)}
            className="w-full py-3 px-4 rounded-xl font-bold text-xs sm:text-sm bg-[#29231d] hover:bg-[#1a1612] text-[#faf8f5] shadow-md transition flex items-center justify-center gap-2"
          >
            <span>View All Plans & Subscribe (From ₹1)</span>
            <ArrowRight className="w-4 h-4" />
          </Link>

          {onInstantTestActivate && (
            <div className="pt-2 border-t border-[#ede7db] flex items-center justify-between text-[11px] text-[#786b59]">
              <span>Test feature instantly:</span>
              <button
                type="button"
                onClick={() => {
                  onInstantTestActivate(requiredTier);
                  onOpenChange(false);
                }}
                className="px-2.5 py-1 rounded-lg bg-[#efe8de] hover:bg-[#e4dcce] text-[#29231d] font-bold transition border border-[#d6cbba]"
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
