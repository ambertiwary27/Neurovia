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
    <div className="max-w-[900px] mx-auto px-4 sm:px-8 py-12 sm:py-20 space-y-12">
      {/* Draft Disclaimer Notice */}
      <div className="p-6 rounded-2xl border border-amber-300 bg-amber-50/80 text-amber-900 text-xs sm:text-sm leading-relaxed space-y-1 shadow-xs">
        <div className="font-bold uppercase tracking-wider text-amber-800 text-xs">
          Draft Document &bull; Legal Counsel Review Required
        </div>
        <p>
          This policy details Neurovia&apos;s data minimization, regional storage encryption, and user rights under the Digital Personal Data Protection Act (DPDP Act, 2023) and related privacy regulations. It represents an engineering draft and must be finalized by qualified legal and healthcare compliance counsel before commercial certification.
        </p>
      </div>

      <div className="space-y-4">
        <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0F172A] uppercase tracking-wider bg-slate-100 px-3.5 py-1.5 rounded-full border border-slate-200">
          <span className="w-2 h-2 rounded-full bg-[#0099FF]" />
          Legal & Privacy
        </span>
        <h1 className="text-3xl sm:text-5xl font-bold text-[#0F172A] leading-[1.15] tracking-tight">
          Privacy Policy
        </h1>
        <p className="text-sm text-[#475569]">
          Last updated: November 22, 2026 &bull; Version 1.0 (Draft)
        </p>
      </div>

      <div className="space-y-8 text-base text-[#0F172A] leading-relaxed">
        <section className="space-y-3">
          <h2 className="text-2xl font-bold text-[#0F172A] tracking-tight">
            1. Purpose and Scope
          </h2>
          <p className="text-[#475569]">
            Neurovia (&ldquo;we&rdquo;, &ldquo;us&rdquo;, or &ldquo;our&rdquo;) provides supportive memory cues, daily rhythm assistance, and location safety alerts for people living with cognitive decline, alongside their family caregivers and licensed clinicians.
          </p>
          <p className="text-[#475569]">
            We hold patient dignity, security, and family autonomy as core design principles. This document outlines how we collect, store, partition, and delete personal and health telemetry.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-2xl font-bold text-[#0F172A] tracking-tight">
            2. Non-Diagnostic Supportive Scope
          </h2>
          <p className="text-[#475569]">
            Neurovia is an assistive daily life support application. <strong>It does not diagnose dementia, Alzheimer&apos;s disease, or any medical condition.</strong> All longitudinal trend patterns and behavioral observations represent supportive data designed solely to assist qualified neurologists and physicians during in-person clinical consultations.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-2xl font-bold text-[#0F172A] tracking-tight">
            3. Information We Collect and Process
          </h2>
          <ul className="list-disc pl-6 space-y-2 text-[#475569]">
            <li>
              <strong className="text-[#0F172A]">Account Credentials:</strong> Email addresses and cryptographic authentication tokens managed through secure Supabase Authentication. We never store or see plaintext passwords.
            </li>
            <li>
              <strong className="text-[#0F172A]">Cognitive Wellness Telemetry:</strong> Self-paced game completion times, response patterns, and daily engagement records.
            </li>
            <li>
              <strong className="text-[#0F172A]">Location and Geofence Coordinates:</strong> Ephemeral latitude and longitude readings gathered exclusively to confirm safe zone presence or dispatch emergency SOS alerts. Coordinates are not permanently indexed once safe status is confirmed.
            </li>
            <li>
              <strong className="text-[#0F172A]">Care Circle and Contact Information:</strong> Names and phone numbers designated by the family for SMS and WhatsApp safety dispatch.
            </li>
            <li>
              <strong className="text-[#0F172A]">Payment Data:</strong> Order tokens and verification signatures handled securely by Razorpay. <strong>Neurovia never collects, sees, or stores debit/credit card numbers or UPI PINs.</strong>
            </li>
          </ul>
        </section>

        <section className="space-y-3">
          <h2 className="text-2xl font-bold text-[#0F172A] tracking-tight">
            4. Access Control and Doctor Sharing Permissions
          </h2>
          <p className="text-[#475569]">
            All patient records are strictly isolated using PostgreSQL Row Level Security (RLS). A medical doctor cannot view a patient&apos;s profile or cognitive metrics until two conditions are met:
          </p>
          <ol className="list-decimal pl-6 space-y-1.5 text-[#475569]">
            <li>The doctor&apos;s medical credentials have been verified by our clinical desk.</li>
            <li>The family caregiver has explicitly approved the doctor link inside the Care Circle.</li>
          </ol>
          <p className="text-[#475569]">
            Residential street addresses and private contact numbers remain masked from clinician views to protect home privacy.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-2xl font-bold text-[#0F172A] tracking-tight">
            5. Your Rights: Complete Export and Deletion
          </h2>
          <p className="text-[#475569]">
            Every family retains uncompromised ownership of their data:
          </p>
          <ul className="list-disc pl-6 space-y-2 text-[#475569]">
            <li>
              <strong className="text-[#0F172A]">Data Portability:</strong> You can download a complete JSON export of all reminders, memory vault metadata, and activity sessions with a single click.
            </li>
            <li>
              <strong className="text-[#0F172A]">Permanent Erasure:</strong> When you request account deletion, all database records, family photo links, and location traces are permanently purged from active storage in accordance with DPDP regulations.
            </li>
          </ul>
        </section>

        <section className="space-y-3">
          <h2 className="text-2xl font-bold text-[#0F172A] tracking-tight">
            6. Contacting the Data Privacy Desk
          </h2>
          <p className="text-[#475569]">
            For questions about data protection, privacy rights, or data deletion, contact our privacy desk at{" "}
            <a href="mailto:privacy@neurovia.care" className="text-[1.1875rem] font-bold text-[#E8250E] underline hover:text-[#C71F0B]">
              privacy@neurovia.care
            </a>.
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
