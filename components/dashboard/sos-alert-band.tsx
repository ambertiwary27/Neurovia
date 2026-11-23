"use client";

import React from "react";
import { AlertCircle, Bell, ArrowRight } from "lucide-react";

export interface SosAlertBandProps {
  onTriggerSos: () => void;
  title?: string;
  description?: string;
  buttonLabel?: string;
  isLocked?: boolean;
}

export function SosAlertBand({
  onTriggerSos,
  title = "Emergency — Notify Caregiver",
  description = "Send immediate distress alert with your live GPS location to your care circle.",
  buttonLabel = "Send SOS",
  isLocked = false,
}: SosAlertBandProps) {
  return (
    <div
      role="region"
      aria-label="Emergency SOS Band"
      className="w-full rounded-2xl bg-alert text-on-accent p-5 sm:p-6 flex flex-col sm:flex-row items-center justify-between gap-5 shadow-lg border border-alert/20"
    >
      <div className="flex items-center gap-4 w-full sm:w-auto">
        <div className="w-12 h-12 rounded-xl bg-white/20 flex items-center justify-center shrink-0">
          <Bell className="w-6 h-6 text-white animate-pulse" />
        </div>
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="font-extrabold text-xs uppercase px-2.5 py-0.5 rounded-full bg-white text-alert tracking-wider shadow-xs">
              SOS
            </span>
            <h3 className="text-lg sm:text-xl font-bold text-white tracking-tight">
              {title}
            </h3>
          </div>
          <p className="text-sm text-white/90 leading-snug">
            {description}
          </p>
        </div>
      </div>

      <button
        type="button"
        onClick={onTriggerSos}
        className="w-full sm:w-auto min-h-[48px] px-6 py-3 rounded-xl bg-white text-alert hover:bg-white/95 active:scale-95 font-bold text-base transition-all shadow-md flex items-center justify-center gap-2 shrink-0 focus-visible:outline-white"
      >
        <span>{isLocked ? "Unlock Emergency SOS" : buttonLabel}</span>
        <ArrowRight className="w-4 h-4" />
      </button>
    </div>
  );
}
