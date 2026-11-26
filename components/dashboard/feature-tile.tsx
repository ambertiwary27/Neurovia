"use client";

import React from "react";
import { Lock, ArrowRight } from "lucide-react";
import { useTranslation } from "@/lib/i18n";

export interface FeatureTileProps {
  title: string;
  detail: React.ReactNode;
  icon: React.ReactNode;
  actionText?: string;
  isLocked?: boolean;
  requiredPlan?: "normal" | "lite" | "pro";
  onClick: () => void;
  className?: string;
  ariaLabel?: string;
}

export function FeatureTile({
  title,
  detail,
  icon,
  actionText,
  isLocked = false,
  requiredPlan,
  onClick,
  className = "",
  ariaLabel,
}: FeatureTileProps) {
  const { dict } = useTranslation();
  const ft = dict.dashboard.featureTile;
  const p = dict.pricing;
  const localizedTier =
    requiredPlan === "normal"
      ? p.normalName
      : requiredPlan === "lite"
      ? p.liteName
      : requiredPlan === "pro"
      ? p.proName
      : "";
  const planLabel = requiredPlan
    ? `${localizedTier} ${ft.planSuffix}`
    : ft.proPlan;

  const resolvedAction = isLocked
    ? `${ft.upgradeTo} ${requiredPlan ? localizedTier : p.proName}`
    : actionText || ft.defaultAction;

  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={ariaLabel || title}
      className={`group w-full text-left p-6 sm:p-7 rounded-3xl border transition-all duration-200 flex flex-col justify-between min-h-[200px] sm:min-h-[220px] focus-visible:outline-focus ${
        isLocked
          ? "bg-sky-100 border-focus shadow-xs hover:border-focus hover:shadow-floating"
          : "bg-surface border-line hover:border-sky hover:shadow-card hover:-translate-y-1"
      } ${className}`}
    >
      {/* Row 1: Icon container (44px, light sky tint) + Plan Badge Pill */}
      <div className="w-full flex items-center justify-between mb-3.5">
        <div
          className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${
            isLocked
              ? "bg-surface text-focus border border-focus/30"
              : "bg-sky-50 text-link border border-line"
          }`}
        >
          {icon}
        </div>

        {isLocked && (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-surface text-ink text-xs font-semibold border border-focus shadow-xs">
            <Lock className="w-3.5 h-3.5 text-focus" />
            <span>{planLabel}</span>
          </span>
        )}
      </div>

      {/* Row 2: Title (20-22px, weight 600, sentence case) */}
      <h3 className="text-xl sm:text-[22px] font-semibold text-ink leading-tight tracking-tight mb-2">
        {title}
      </h3>

      {/* Row 3: Detail line (16px, --ink-soft) */}
      <p className="text-base text-ink-soft leading-relaxed line-clamp-2 mb-4">
        {detail}
      </p>

      {/* Row 4: Action row at bottom (margin-top: auto) */}
      <div className="mt-auto pt-3.5 flex items-center justify-between border-t border-line/60 w-full">
        <span
          className={`text-sm font-semibold flex items-center gap-1.5 transition-colors ${
            isLocked
              ? "text-focus font-bold"
              : "text-link group-hover:text-link group-hover:underline"
          }`}
        >
          <span>{resolvedAction}</span>
          <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
        </span>
      </div>
    </button>
  );
}
