"use client";

import React, { useState } from "react";
import { Download, FileText, CheckCircle2, Loader2 } from "lucide-react";
import { generateWeeklyPdfReport, type WeeklyReportParams } from "@/lib/services/reportService";

type Props = {
  reportParams: WeeklyReportParams;
  label?: string;
  variant?: "primary" | "secondary" | "outline";
  className?: string;
};

export function WeeklyReportButton({
  reportParams,
  label = "Download Weekly PDF Report",
  variant = "outline",
  className = "",
}: Props) {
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
      className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl text-xs font-bold transition-all shadow-sm ${
        variant === "primary"
          ? "bg-teal-700 hover:bg-teal-800 text-white"
          : "bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700"
      } ${className}`}
    >
      {loading ? (
        <Loader2 className="w-4 h-4 animate-spin text-teal-600" />
      ) : success ? (
        <CheckCircle2 className="w-4 h-4 text-emerald-600" />
      ) : (
        <FileText className="w-4 h-4 text-teal-600" />
      )}
      <span>{loading ? "Generating PDF..." : success ? "PDF Downloaded!" : label}</span>
      {!loading && !success && <Download className="w-3.5 h-3.5 opacity-60" />}
    </button>
  );
}
