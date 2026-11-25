import React from "react";
import Link from "next/link";
import { ArrowRightIcon } from "@/components/marketing/icons";
import { ShieldAlert, Trash2, CheckCircle2, ArrowLeft } from "lucide-react";

export const metadata = {
  title: "Account & Data Deletion Request — Neurovia",
  description:
    "Request permanent deletion of your Neurovia account, patient profiles, memory files, and family telemetry.",
};

export default function DeleteAccountPage() {
  return (
    <div className="max-w-[900px] mx-auto px-4 sm:px-8 py-12 sm:py-20 space-y-12">
      <div className="space-y-4">
        <span className="inline-flex items-center gap-1.5 text-xs font-bold text-ink uppercase tracking-wider bg-rose-50 text-rose-700 px-3.5 py-1.5 rounded-full border border-rose-200">
          <Trash2 className="w-3.5 h-3.5 text-rose-600" />
          Data Privacy & Erasure
        </span>
        <h1 className="text-3xl sm:text-5xl font-bold text-ink leading-[1.15] tracking-tight">
          Account & Data Deletion Request
        </h1>
        <p className="text-sm text-ink-soft">
          Published under Google Play Data Safety & Digital Personal Data Protection (DPDP) Guidelines &bull; Version 1.0
        </p>
      </div>

      <div className="space-y-8 text-base text-ink leading-relaxed">
        {/* Highlight Banner */}
        <div className="p-6 rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3">
          <h2 className="text-lg font-bold text-ink flex items-center gap-2">
            <ShieldAlert className="w-5 h-5 text-rose-600 shrink-0" />
            Your Right to Complete Erasure
          </h2>
          <p className="text-sm text-ink-soft leading-relaxed">
            In compliance with Google Play Store policies and international data protection standards, any Neurovia user can permanently delete their account and all associated personal and patient data at any time, directly within the application or via this public request page.
          </p>
        </div>

        {/* Section 1: In-App Deletion */}
        <section className="space-y-4">
          <h2 className="text-2xl font-bold text-ink tracking-tight">
            1. How to Delete Your Account Inside the Neurovia App
          </h2>
          <p className="text-ink-soft">
            If you have the Neurovia application installed or are logged in on the web:
          </p>
          <ol className="list-decimal pl-6 space-y-2 text-ink-soft">
            <li>Open the Neurovia app and sign in with your credentials.</li>
            <li>Tap the <strong>Menu (☰)</strong> icon in the top left header to open the Navigation Drawer.</li>
            <li>Select <strong>Settings</strong>, then switch to the <strong>Account & Logout</strong> tab.</li>
            <li>Scroll to the danger zone and click <strong>&quot;Delete Account & Patient Records&quot;</strong>.</li>
            <li>Confirm your decision. All records are purged immediately from active database tables.</li>
          </ol>
          <div className="pt-2">
            <Link
              href="/dashboard"
              className="inline-flex items-center gap-2 text-sm font-bold text-white bg-rose-600 hover:bg-rose-700 px-4 py-2.5 rounded-xl transition"
            >
              <span>Go to App Settings →</span>
            </Link>
          </div>
        </section>

        {/* Section 2: Web / Email Deletion Request */}
        <section className="space-y-4">
          <h2 className="text-2xl font-bold text-ink tracking-tight">
            2. Deletion Request if You Have Uninstalled the App
          </h2>
          <p className="text-ink-soft">
            If you have uninstalled the app or no longer have access to your device, you can request manual deletion by contacting our Data Privacy Desk:
          </p>
          <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3 shadow-xs">
            <div className="space-y-1">
              <span className="text-xs font-bold text-sky uppercase tracking-wide">Data Privacy Desk Email</span>
              <p className="text-lg font-bold text-ink">
                <a href="mailto:privacy@neurovia.care?subject=Account%20Deletion%20Request" className="text-accent underline hover:text-accent-hover">
                  privacy@neurovia.care
                </a>
              </p>
            </div>
            <p className="text-sm text-ink-soft">
              Please send the email from the email address registered with your Neurovia account with the subject line <strong>&quot;Account Deletion Request&quot;</strong>. Requests are processed within <strong>24 to 48 hours</strong>, and a confirmation email will be sent once erasure is complete.
            </p>
          </div>
        </section>

        {/* Section 3: Data Categories Deleted */}
        <section className="space-y-4">
          <h2 className="text-2xl font-bold text-ink tracking-tight">
            3. What Data Is Permanently Deleted
          </h2>
          <p className="text-ink-soft">
            Upon confirmation of your deletion request, the following records are immediately and permanently erased from our PostgreSQL database and media storage:
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
            <div className="flex items-start gap-2.5 p-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              <span><strong>Patient Profiles & Demographics:</strong> Name, age, condition, comfort triggers, help instructions.</span>
            </div>
            <div className="flex items-start gap-2.5 p-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              <span><strong>Family Vault Media:</strong> All uploaded patient and family member photos, cropped avatars, and audio notes.</span>
            </div>
            <div className="flex items-start gap-2.5 p-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              <span><strong>Safety & Location Traces:</strong> Defined safe zones, geofences, and emergency SOS event logs.</span>
            </div>
            <div className="flex items-start gap-2.5 p-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              <span><strong>Cognitive Assessment History:</strong> Longitudinal memory game scores, reaction times, and baseline metrics.</span>
            </div>
            <div className="flex items-start gap-2.5 p-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              <span><strong>Care Circle Links:</strong> Caregiver and clinician authorization links and shared access tokens.</span>
            </div>
            <div className="flex items-start gap-2.5 p-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              <span><strong>Auth Credentials:</strong> User account profile, login sessions, and authentication tokens in Supabase.</span>
            </div>
          </div>
        </section>

        {/* Section 4: Retention */}
        <section className="space-y-3">
          <h2 className="text-2xl font-bold text-ink tracking-tight">
            4. Data Retention for Legal & Tax Compliance
          </h2>
          <p className="text-ink-soft">
            Statutory accounting regulations require payment gateway records (e.g. Razorpay order transaction IDs and dates) to be maintained for financial audit and tax compliance. When an account is deleted, these financial records are completely anonymized (all user references and personal identifiers are unlinked and set to null). No health telemetry or patient records are ever retained.
          </p>
        </section>
      </div>

      <div className="pt-8 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between">
        <Link
          href="/"
          className="marketing-link text-accent font-semibold flex items-center gap-2"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Return to home page</span>
        </Link>
        <Link
          href="/privacy"
          className="text-sm font-semibold text-ink-soft hover:text-ink underline"
        >
          View Privacy Policy
        </Link>
      </div>
    </div>
  );
}
