import React from "react";
import { RefundPolicyView } from "@/components/marketing/refund-policy-view";

export const metadata = {
  title: "Cancellation & Refund Policy — Neurovia",
  description:
    "Information on Neurovia's subscription cancellation terms, 7-day refund guarantee, and processing timelines.",
};

export default function RefundPolicyPage() {
  return <RefundPolicyView />;
}
