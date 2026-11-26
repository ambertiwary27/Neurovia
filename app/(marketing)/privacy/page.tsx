import React from "react";
import { PrivacyPolicyView } from "@/components/marketing/privacy-view";

export const metadata = {
  title: "Privacy Policy — Neurovia",
  description:
    "How Neurovia protects patient telemetry, memory files, and family records under applicable privacy standards.",
};

export default function PrivacyPolicyPage() {
  return <PrivacyPolicyView />;
}
