import React from "react";

export function FloatingColorSwatches() {
  return (
    <div className="relative flex flex-col gap-4 select-none pointer-events-none sm:pointer-events-auto">
      {/* 1. Sky Blue Swatch Card */}
      <div className="w-[175px] sm:w-[190px] rounded-2xl bg-[#0099FF] text-white p-4 sm:p-5 shadow-xl shadow-[#0099FF]/25 border border-white/20 transform hover:-translate-y-1 transition-all duration-300 animate-float-slow">
        <div className="space-y-1">
          <span className="text-[0.7rem] uppercase tracking-wider font-semibold text-white/80 block">
            Primary Blue
          </span>
          <h4 className="text-lg sm:text-xl font-bold leading-tight tracking-tight text-white">
            Sky Blue
          </h4>
        </div>
        <div className="mt-3 pt-2.5 border-t border-white/25 flex items-center justify-between">
          <span className="font-mono text-xs font-bold tracking-wider text-white">
            #0099FF
          </span>
          <span className="w-2.5 h-2.5 rounded-full bg-white/90" />
        </div>
      </div>

      {/* 2. Cloudy White Swatch Card */}
      <div className="w-[175px] sm:w-[190px] rounded-2xl bg-[#FDFDFE] text-[#0F172A] p-4 sm:p-5 shadow-xl shadow-slate-900/10 border border-slate-200/90 transform hover:-translate-y-1 transition-all duration-300 animate-float-delayed">
        <div className="space-y-1">
          <span className="text-[0.7rem] uppercase tracking-wider font-semibold text-slate-500 block">
            Base White
          </span>
          <h4 className="text-lg sm:text-xl font-bold leading-tight tracking-tight text-[#0F172A]">
            Cloudy White
          </h4>
        </div>
        <div className="mt-3 pt-2.5 border-t border-slate-200 flex items-center justify-between">
          <span className="font-mono text-xs font-bold tracking-wider text-slate-600">
            #FDFDFE
          </span>
          <span className="w-2.5 h-2.5 rounded-full bg-[#0099FF]" />
        </div>
      </div>

      {/* 3. Amber Red Interaction Swatch Card */}
      <div className="w-[175px] sm:w-[190px] rounded-2xl bg-[#E8250E] text-white p-4 sm:p-5 shadow-xl shadow-[#E8250E]/25 border border-white/20 transform hover:-translate-y-1 transition-all duration-300 animate-float-slow">
        <div className="space-y-1">
          <span className="text-[0.7rem] uppercase tracking-wider font-semibold text-white/80 block">
            Interaction
          </span>
          <h4 className="text-lg sm:text-xl font-bold leading-tight tracking-tight text-white">
            Amber Red
          </h4>
        </div>
        <div className="mt-3 pt-2.5 border-t border-white/25 flex items-center justify-between">
          <span className="font-mono text-xs font-bold tracking-wider text-white">
            #E8250E
          </span>
          <span className="w-2.5 h-2.5 rounded-full bg-white" />
        </div>
      </div>
    </div>
  );
}

export function CaregiverFeaturePill({
  title,
  subtitle,
  status,
  className = "",
}: {
  title: string;
  subtitle: string;
  status: string;
  className?: string;
}) {
  return (
    <div
      className={`rounded-2xl bg-[#FDFDFE]/95 backdrop-blur-md p-4 shadow-lg shadow-[#0099FF]/10 border border-[#BAE6FD]/80 flex items-center gap-3.5 ${className}`}
    >
      <div className="w-10 h-10 rounded-xl bg-[#0099FF]/10 flex items-center justify-center shrink-0 text-[#0099FF]">
        <svg
          className="w-5 h-5"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          strokeWidth="2.2"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
          />
        </svg>
      </div>
      <div>
        <div className="flex items-center gap-2">
          <h5 className="text-sm font-bold text-[#0F172A] leading-none">{title}</h5>
          <span className="inline-block text-[0.65rem] font-bold text-[#E8250E] bg-[#E8250E]/10 px-1.5 py-0.5 rounded-full">
            {status}
          </span>
        </div>
        <p className="text-xs text-[#475569] mt-0.5">{subtitle}</p>
      </div>
    </div>
  );
}
