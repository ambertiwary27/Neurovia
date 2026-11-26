"use client";

import React, { useState } from "react";
import { Download, FileText, CheckCircle2, Loader2 } from "lucide-react";
import { generateWeeklyPdfReport, type WeeklyReportParams } from "@/lib/services/reportService";
import { useTranslation } from "@/lib/i18n";

type Props = {
  reportParams: WeeklyReportParams;
  label?: string;
  variant?: "primary" | "secondary" | "outline";
  className?: string;
};

export function WeeklyReportButton({
  reportParams,
  label,
  variant = "outline",
  className = "",
}: Props) {
  const { dict } = useTranslation();
  const wr = dict.dashboard.weeklyReport;
  const resolvedLabel = label || wr.buttonLabel;
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);

  const handleDownload = async () => {
    try {
      setLoading(true);
      const doc = await generateWeeklyPdfReport(reportParams);
      const safeName = (reportParams.patientName || "Patient").replace(/\s+/g, "_");
      const dateStr = new Date().toISOString().split("T")[0];
      doc.save(`Neurovia_Report_${safeName}_${dateStr}.pdf`);
      setSuccess(true);
      setTimeout(() => setSuccess(false), 3000);
    } catch (err) {
      console.error("Failed to generate PDF report:", err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <button
      type="button"
      onClick={handleDownload}
      disabled={loading}
      className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold transition-all shadow-sm ${
        variant === "primary"
          ? "bg-accent hover:bg-accent-hover text-on-accent shadow-button"
          : "bg-cloudy-white border border-line text-deep-navy hover:bg-slate-50"
      } ${className}`}
    >
      {loading ? (
        <Loader2 className="w-4 h-4 animate-spin text-sky" />
      ) : success ? (
        <CheckCircle2 className="w-4 h-4 text-emerald-600" />
      ) : (
        <FileText className={`w-4 h-4 ${variant === "primary" ? "text-white" : "text-sky"}`} />
      )}
      <span>{loading ? wr.generating : success ? wr.downloaded : resolvedLabel}</span>
      {!loading && !success && <Download className="w-3.5 h-3.5 opacity-80" />}
    </button>
  );
}
