import React from "react";
import { OverviewView } from "@/components/marketing/overview-view";

export const metadata = {
  title: "How it works — Neurovia",
  description:
    "How Neurovia supports families caring for someone with dementia: setup in minutes, gentle daily reminders, safety zones, adaptive exercises, and shared clinical summaries.",
  alternates: {
    canonical: "/overview",
  },
};

export default function OverviewPage() {
  return <OverviewView />;
}
