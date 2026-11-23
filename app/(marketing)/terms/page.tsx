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
    <div className="max-w-[900px] mx-auto px-4 sm:px-8 py-10 sm:py-16 space-y-12">
      {/* Draft Notice */}
      <div className="p-5 rounded-2xl border border-amber-300 bg-amber-50/70 text-amber-900 text-xs sm:text-sm leading-relaxed space-y-1">
        <div className="font-bold uppercase tracking-wider text-amber-800 text-xs">
          Draft Document &bull; Legal Counsel Review Required
        </div>
        <p>
          These terms establish the operational guidelines, limitation of liability, and service boundaries for Neurovia. This document is an engineering draft and must be reviewed and certified by registered legal counsel before commercial availability.
        </p>
      </div>

      <div className="space-y-4">
        <span className="text-sm font-bold text-[#0F5C5A] tracking-wide">
          Terms of Service
        </span>
        <h1 className="text-3xl sm:text-5xl font-serif font-medium text-[#14211F] leading-[1.15] tracking-tight">
          Terms of Service
        </h1>
        <p className="text-sm text-[#4B5B58]">
          Last updated: November 22, 2026 &bull; Version 1.0 (Draft)
        </p>
      </div>

      <div className="space-y-8 text-base text-[#14211F] leading-relaxed">
        <section className="space-y-3">
          <h2 className="text-2xl font-serif font-bold text-[#14211F]">
            1. Acceptance of Terms
          </h2>
          <p className="text-[#4B5B58]">
            By registering for an account, accessing, or using the Neurovia web and mobile applications (&ldquo;Service&rdquo;), you agree to be bound by these Terms of Service. If you do not agree to these terms, do not access or use the Service.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-2xl font-serif font-bold text-[#14211F]">
            2. Non-Medical and Emergency Assistance Notice
          </h2>
          <p className="text-[#4B5B58]">
            <strong>NEUROVIA IS NOT AN EMERGENCY MEDICAL DISPATCH SERVICE OR A CERTIFIED MEDICAL DEVICE.</strong>
          </p>
          <p className="text-[#4B5B58]">
            The 1-tap SOS feature and safe zone perimeter notifications are secondary assistive tools that transmit messages to caregiver-provided phone numbers. In the event of an acute medical emergency, life-threatening situation, or critical wandering incident, always contact local emergency authorities immediately (e.g. 112 in India).
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-2xl font-serif font-bold text-[#14211F]">
            3. Subscription Terms and Payments
          </h2>
          <p className="text-[#4B5B58]">
            Neurovia provides subscription plans for families (Lite at ₹2/month or ₹4/year; Pro at ₹3/month or ₹6/year) and a basic verification tier. Subscriptions are billed in advance on a fixed interval basis and are processed securely through Razorpay.
          </p>
          <p className="text-[#4B5B58]">
            You may cancel your subscription renewal at any time. When cancelled, access continues through the end of the current paid billing cycle.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-2xl font-serif font-bold text-[#14211F]">
            4. Caregiver Authorization and Patient Consent
          </h2>
          <p className="text-[#4B5B58]">
            If you create an account on behalf of a family member living with cognitive impairment, you warrant that you hold legitimate family, legal, or caregiver authority to configure their care space and designate safety contacts.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-2xl font-serif font-bold text-[#14211F]">
            5. Limitation of Liability
          </h2>
          <p className="text-[#4B5B58]">
            To the maximum extent permitted by applicable law, Neurovia shall not be liable for indirect, incidental, or consequential damages resulting from mobile carrier outages, SMS transmission delays, temporary GPS inaccuracy, or hardware battery depletion.
          </p>
        </section>
      </div>

      <div className="pt-8 border-t border-[#CBD3CE]">
        <Link
          href="/"
          className="marketing-link text-[#0F5C5A] font-semibold flex items-center gap-1.5"
        >
          <span>Return to home page</span>
          <ArrowRightIcon />
        </Link>
      </div>
    </div>
  );
}
