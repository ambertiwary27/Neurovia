import React from "react";
import type { Metadata } from "next";
import { FounderView } from "@/components/marketing/founder-view";

export const metadata: Metadata = {
  title: "Meet the Founders of Neurovia | Amber Kumar Tiwary & Simran Kumari",
  description:
    "Meet Amber Kumar Tiwary (Founder) and Simran Kumari (Co-Founder) of Neurovia — a calm, privacy-first cognitive care platform supporting people living with memory loss and their families.",
  alternates: {
    canonical: "/founder",
  },
  openGraph: {
    title: "Meet the Founders of Neurovia | Amber Kumar Tiwary & Simran Kumari",
    description:
      "Meet Amber Kumar Tiwary (Founder) and Simran Kumari (Co-Founder) of Neurovia — cognitive care for patients, family caregivers, and clinicians.",
    url: "https://www.neurovia-care.in/founder",
    siteName: "Neurovia",
    type: "website",
  },
};

export default function FounderPage() {
  return <FounderView />;
}
