import React from "react";
import Link from "next/link";
import { ArrowRightIcon } from "@/components/marketing/icons";

export const metadata = {
  title: "Terms of Service — Neurovia",
  description:
    "Terms and conditions governing the use of the Neurovia cognitive care and family coordination platform.",
};

export default function TermsOfServicePage() {
  return (
    <div className="max-w-[900px] mx-auto px-4 sm:px-8 py-12 sm:py-20 space-y-12">
      {/* Draft Notice */}
      <div className="p-6 rounded-2xl border border-amber-300 bg-amber-50/80 text-amber-900 text-xs sm:text-sm leading-relaxed space-y-1 shadow-xs">
        <div className="font-bold uppercase tracking-wider text-amber-800 text-xs">
          Draft Document &bull; Legal Counsel Review Required
        </div>
        <p>
          These terms establish the operational guidelines, limitation of liability, and service boundaries for Neurovia. This document is an engineering draft and must be reviewed and certified by registered legal counsel before commercial availability.
        </p>
      </div>

      <div className="space-y-4">
        <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0F172A] uppercase tracking-wider bg-slate-100 px-3.5 py-1.5 rounded-full border border-slate-200">
          <span className="w-2 h-2 rounded-full bg-[#0099FF]" />
          Terms of Service
        </span>
        <h1 className="text-3xl sm:text-5xl font-bold text-[#0F172A] leading-[1.15] tracking-tight">
          Terms of Service
        </h1>
        <p className="text-sm text-[#475569]">
          Last updated: November 22, 2026 &bull; Version 1.0 (Draft)
        </p>
      </div>

      <div className="space-y-8 text-base text-[#0F172A] leading-relaxed">
        <section className="space-y-3">
          <h2 className="text-2xl font-bold text-[#0F172A] tracking-tight">
            1. Acceptance of Terms
          </h2>
          <p className="text-[#475569]">
            By registering for an account, accessing, or using the Neurovia web and mobile applications (&ldquo;Service&rdquo;), you agree to be bound by these Terms of Service. If you do not agree to these terms, do not access or use the Service.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-2xl font-bold text-[#0F172A] tracking-tight">
            2. Non-Medical and Emergency Assistance Notice
          </h2>
          <p className="text-[#475569]">
            <strong>NEUROVIA IS NOT AN EMERGENCY MEDICAL DISPATCH SERVICE OR A CERTIFIED MEDICAL DEVICE.</strong>
          </p>
          <p className="text-[#475569]">
            The 1-tap SOS feature and safe zone perimeter notifications are secondary assistive tools that transmit messages to caregiver-provided phone numbers. In the event of an acute medical emergency, life-threatening situation, or critical wandering incident, always contact local emergency authorities immediately (e.g. 112 in India).
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-2xl font-bold text-[#0F172A] tracking-tight">
            3. Subscription Terms and Payments
          </h2>
          <p className="text-[#475569]">
            Neurovia provides subscription plans for families (Lite at ₹2/month or ₹4/year; Pro at ₹3/month or ₹6/year) and a basic verification tier. Subscriptions are billed in advance on a fixed interval basis and are processed securely through Razorpay.
          </p>
          <p className="text-[#475569]">
            You may cancel your subscription renewal at any time. When cancelled, access continues through the end of the current paid billing cycle.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-2xl font-bold text-[#0F172A] tracking-tight">
            4. Caregiver Authorization and Patient Consent
          </h2>
          <p className="text-[#475569]">
            If you create an account on behalf of a family member living with cognitive impairment, you warrant that you hold legitimate family, legal, or caregiver authority to configure their care space and designate safety contacts.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-2xl font-bold text-[#0F172A] tracking-tight">
            5. Limitation of Liability
          </h2>
          <p className="text-[#475569]">
            To the maximum extent permitted by applicable law, Neurovia shall not be liable for indirect, incidental, or consequential damages resulting from mobile carrier outages, SMS transmission delays, temporary GPS inaccuracy, or hardware battery depletion.
          </p>
        </section>
      </div>

      <div className="pt-8 border-t border-slate-200">
        <Link
          href="/"
          className="marketing-link text-[#E8250E] font-semibold flex items-center gap-2"
        >
          <span>Return to home page</span>
          <ArrowRightIcon />
        </Link>
      </div>
    </div>
  );
}
