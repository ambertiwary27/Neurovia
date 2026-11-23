import React from "react";
import Link from "next/link";
import { ArrowRightIcon } from "@/components/marketing/icons";

export const metadata = {
  title: "Privacy Policy — Neurovia",
  description:
    "How Neurovia protects patient telemetry, memory files, and family records under applicable privacy standards.",
};

export default function PrivacyPolicyPage() {
  return (
    <div className="max-w-[900px] mx-auto px-4 sm:px-8 py-10 sm:py-16 space-y-12">
      {/* Draft Disclaimer Notice */}
      <div className="p-5 rounded-2xl border border-amber-300 bg-amber-50/70 text-amber-900 text-xs sm:text-sm leading-relaxed space-y-1">
        <div className="font-bold uppercase tracking-wider text-amber-800 text-xs">
          Draft Document &bull; Legal Counsel Review Required
        </div>
        <p>
          This policy details Neurovia&apos;s data minimization, regional storage encryption, and user rights under the Digital Personal Data Protection Act (DPDP Act, 2023) and related privacy regulations. It represents an engineering draft and must be finalized by qualified legal and healthcare compliance counsel before commercial certification.
        </p>
      </div>

      <div className="space-y-4">
        <span className="text-sm font-bold text-[#0F5C5A] tracking-wide">
          Legal & Privacy
        </span>
        <h1 className="text-3xl sm:text-5xl font-serif font-medium text-[#14211F] leading-[1.15] tracking-tight">
          Privacy Policy
        </h1>
        <p className="text-sm text-[#4B5B58]">
          Last updated: November 22, 2026 &bull; Version 1.0 (Draft)
        </p>
      </div>

      <div className="space-y-8 text-base text-[#14211F] leading-relaxed">
        <section className="space-y-3">
          <h2 className="text-2xl font-serif font-bold text-[#14211F]">
            1. Purpose and Scope
          </h2>
          <p className="text-[#4B5B58]">
            Neurovia (&ldquo;we&rdquo;, &ldquo;us&rdquo;, or &ldquo;our&rdquo;) provides supportive memory cues, daily rhythm assistance, and location safety alerts for people living with cognitive decline, alongside their family caregivers and licensed clinicians.
          </p>
          <p className="text-[#4B5B58]">
            We hold patient dignity, security, and family autonomy as core design principles. This document outlines how we collect, store, partition, and delete personal and health telemetry.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-2xl font-serif font-bold text-[#14211F]">
            2. Non-Diagnostic Supportive Scope
          </h2>
          <p className="text-[#4B5B58]">
            Neurovia is an assistive daily life support application. <strong>It does not diagnose dementia, Alzheimer&apos;s disease, or any medical condition.</strong> All longitudinal trend patterns and behavioral observations represent supportive data designed solely to assist qualified neurologists and physicians during in-person clinical consultations.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-2xl font-serif font-bold text-[#14211F]">
            3. Information We Collect and Process
          </h2>
          <ul className="list-disc pl-6 space-y-2 text-[#4B5B58]">
            <li>
              <strong className="text-[#14211F]">Account Credentials:</strong> Email addresses and cryptographic authentication tokens managed through secure Supabase Authentication. We never store or see plaintext passwords.
            </li>
            <li>
              <strong className="text-[#14211F]">Cognitive Wellness Telemetry:</strong> Self-paced game completion times, response patterns, and daily engagement records.
            </li>
            <li>
              <strong className="text-[#14211F]">Location and Geofence Coordinates:</strong> Ephemeral latitude and longitude readings gathered exclusively to confirm safe zone presence or dispatch emergency SOS alerts. Coordinates are not permanently indexed once safe status is confirmed.
            </li>
            <li>
              <strong className="text-[#14211F]">Care Circle and Contact Information:</strong> Names and phone numbers designated by the family for SMS and WhatsApp safety dispatch.
            </li>
            <li>
              <strong className="text-[#14211F]">Payment Data:</strong> Order tokens and verification signatures handled securely by Razorpay. <strong>Neurovia never collects, sees, or stores debit/credit card numbers or UPI PINs.</strong>
            </li>
          </ul>
        </section>

        <section className="space-y-3">
          <h2 className="text-2xl font-serif font-bold text-[#14211F]">
            4. Access Control and Doctor Sharing Permissions
          </h2>
          <p className="text-[#4B5B58]">
            All patient records are strictly isolated using PostgreSQL Row Level Security (RLS). A medical doctor cannot view a patient&apos;s profile or cognitive metrics until two conditions are met:
          </p>
          <ol className="list-decimal pl-6 space-y-1.5 text-[#4B5B58]">
            <li>The doctor&apos;s medical credentials have been verified by our clinical desk.</li>
            <li>The family caregiver has explicitly approved the doctor link inside the Care Circle.</li>
          </ol>
          <p className="text-[#4B5B58]">
            Residential street addresses and private contact numbers remain masked from clinician views to protect home privacy.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-2xl font-serif font-bold text-[#14211F]">
            5. Your Rights: Complete Export and Deletion
          </h2>
          <p className="text-[#4B5B58]">
            Every family retains uncompromised ownership of their data:
          </p>
          <ul className="list-disc pl-6 space-y-2 text-[#4B5B58]">
            <li>
              <strong className="text-[#14211F]">Data Portability:</strong> You can download a complete JSON export of all reminders, memory vault metadata, and activity sessions with a single click.
            </li>
            <li>
              <strong className="text-[#14211F]">Permanent Erasure:</strong> When you request account deletion, all database records, family photo links, and location traces are permanently purged from active storage in accordance with DPDP regulations.
            </li>
          </ul>
        </section>

        <section className="space-y-3">
          <h2 className="text-2xl font-serif font-bold text-[#14211F]">
            6. Contacting the Data Privacy Desk
          </h2>
          <p className="text-[#4B5B58]">
            For questions about data protection, privacy rights, or data deletion, contact our privacy desk at{" "}
            <a href="mailto:privacy@neurovia.care" className="text-[#0F5C5A] underline font-medium">
              privacy@neurovia.care
            </a>.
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
