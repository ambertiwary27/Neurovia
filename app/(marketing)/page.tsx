import React from "react";
import { MarketingHomeView } from "@/components/marketing/home-view";

export const metadata = {
  title: "Neurovia — Cognitive Care Platform",
  description:
    "Memory care feels lighter when you're together. Simple daily reminders, gentle memory exercises, and location safety for family caregivers.",
  alternates: {
    canonical: "/",
  },
};

export default function MarketingHomePage() {
  return <MarketingHomeView />;
}
