import React from "react";
import { RefundPolicyView } from "@/components/marketing/refund-policy-view";

export const metadata = {
  title: "Billing, Free Trial & Cancellation Policy — Neurovia",
  description:
    "Information on Neurovia's 7-day Normal plan free trial, instant plan switching, subscription cancellation, and non-refundable billing policy.",
};

export default function RefundPolicyPage() {
  return <RefundPolicyView />;
}
