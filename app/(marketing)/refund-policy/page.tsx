import React from "react";
import Link from "next/link";
import { ArrowRightIcon } from "@/components/marketing/icons";

export const metadata = {
  title: "Cancellation & Refund Policy — Neurovia",
  description:
    "Information on Neurovia's subscription cancellation terms, 7-day refund guarantee, and processing timelines.",
};

export default function RefundPolicyPage() {
  return (
    <div className="max-w-[900px] mx-auto px-4 sm:px-8 py-12 sm:py-20 space-y-12">
      {/* Draft Notice */}
      <div className="p-6 rounded-2xl border border-amber-300 bg-amber-50/80 text-amber-900 text-xs sm:text-sm leading-relaxed space-y-1 shadow-xs">
        <div className="font-bold uppercase tracking-wider text-amber-800 text-xs">
          Draft Document &bull; Legal Counsel Review Required
        </div>
        <p>
          This cancellation and refund policy sets out our family satisfaction commitments and processing timelines. It is an engineering draft template subject to final legal and payment gateway compliance approval.
        </p>
      </div>

      <div className="space-y-4">
        <span className="inline-flex items-center gap-1.5 text-xs font-bold text-ink uppercase tracking-wider bg-slate-100 px-3.5 py-1.5 rounded-full border border-slate-200">
          <span className="w-2 h-2 rounded-full bg-sky" />
          Billing & Cancellations
        </span>
        <h1 className="text-3xl sm:text-5xl font-bold text-ink leading-[1.15] tracking-tight">
          Cancellation & Refund Policy
        </h1>
        <p className="text-sm text-ink-soft">
          Last updated: November 22, 2026 &bull; Version 1.0 (Draft)
        </p>
      </div>

      <div className="space-y-8 text-base text-ink leading-relaxed">
        <section className="space-y-3">
          <h2 className="text-2xl font-bold text-ink tracking-tight">
            1. Overview
          </h2>
          <p className="text-ink-soft">
            We want caregiving families to feel confident and supported at every stage. We operate an honest and transparent billing policy with no hidden lock-ins or unexpected renewal charges.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-2xl font-bold text-ink tracking-tight">
            2. Subscription Cancellation
          </h2>
          <p className="text-ink-soft">
            You can cancel your subscription at any time directly through your account settings or by emailing support. When you cancel, future renewal charges stop immediately. You will continue to have full access to all features in your active plan until the end of your paid billing period.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-2xl font-bold text-ink tracking-tight">
            3. 7-Day Unconditional Refund Window
          </h2>
          <p className="text-ink-soft">
            If you subscribe to the Lite or Pro plan and decide that Neurovia is not the right fit for your family, or if you encounter any difficulty using the features, you are eligible for a full refund within <strong>7 days</strong> of purchase.
          </p>
          <p className="text-ink-soft">
            To request a refund, contact our support team at{" "}
            <a href="mailto:support@neurovia.care" className="text-[1.1875rem] font-bold text-accent underline hover:text-accent-hover">
              support@neurovia.care
            </a>{" "}
            with your registered email and payment ID.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-2xl font-bold text-ink tracking-tight">
            4. Refund Processing Timeline
          </h2>
          <p className="text-ink-soft">
            Approved refunds are initiated immediately through our Razorpay payment processor. The funds typically reflect in your original payment source (UPI account, debit card, or credit card) within <strong>5 to 7 business days</strong> depending on your bank&apos;s processing schedule.
          </p>
        </section>
      </div>

      <div className="pt-8 border-t border-slate-200">
        <Link
          href="/"
          className="marketing-link text-accent font-semibold flex items-center gap-2"
        >
          <span>Return to home page</span>
          <ArrowRightIcon />
        </Link>
      </div>
    </div>
  );
}
