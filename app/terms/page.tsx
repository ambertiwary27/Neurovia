import Link from "next/link";
import { ArrowLeft, FileText, AlertTriangle } from "lucide-react";

export const metadata = {
  title: "Terms of Service | Neurovia",
  description: "Terms and conditions governing the use of the Neurovia cognitive care platform.",
};

export default function TermsOfServicePage() {
  return (
    <div className="min-h-screen bg-[#faf8f5] text-[#29231d] font-sans selection:bg-[#ede5d8]">
      <header className="border-b border-[#e8dfd3] bg-[#faf8f5]/80 backdrop-blur sticky top-0 z-10 px-6 py-4">
        <div className="max-w-4xl mx-auto flex items-center justify-between">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-sm font-medium text-[#615443] hover:text-[#29231d] transition"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Neurovia
          </Link>
          <span className="text-xs font-semibold uppercase tracking-wider text-[#8a7a68]">
            Legal Document
          </span>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-6 py-12 space-y-8">
        <div className="rounded-2xl border border-amber-300 bg-amber-50/80 p-5 flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
          <div className="text-xs text-amber-900 leading-relaxed">
            <strong className="font-semibold block text-sm mb-0.5">
              Draft Terms &mdash; Requires Legal Counsel Review
            </strong>
            These terms represent the operational agreements, limitation of liability, and service boundaries for the Neurovia platform. This document must be formally reviewed and certified by registered legal counsel before commercial deployment.
          </div>
        </div>

        <div className="space-y-3">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#f0eae1] border border-[#e2d8c9] text-xs font-bold uppercase tracking-widest text-[#8a7a68]">
            <FileText className="w-3.5 h-3.5 text-[#29231d]" />
            Agreement & Conditions
          </div>
          <h1 className="font-serif text-3xl sm:text-4xl font-bold tracking-tight text-[#29231d]">
            Terms of Service
          </h1>
          <p className="text-sm text-[#8a7a68]">
            Last updated: November 22, 2026 &bull; Version 1.0 (Draft)
          </p>
        </div>

        <article className="prose prose-stone max-w-none space-y-6 text-sm text-[#4a3f35] leading-relaxed">
          <section className="space-y-2">
            <h2 className="text-lg font-bold text-[#29231d]">1. Acceptance of Terms</h2>
            <p>
              By creating an account, accessing, or utilizing the Neurovia web application (&ldquo;Service&rdquo;), you agree to be bound by these Terms of Service. If you do not agree to these terms, do not use the Service.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-bold text-[#29231d]">2. Non-Medical and Supportive Emergency Notice</h2>
            <p>
              <strong>NEUROVIA IS NOT AN EMERGENCY DISPATCH SERVICE OR A CERTIFIED MEDICAL DEVICE.</strong>
            </p>
            <p>
              The 1-tap SOS feature provides secondary assistive notifications to pre-registered caregivers via WhatsApp and telephone links. In the event of a life-threatening medical emergency, acute wandering crisis, or immediate danger, always immediately contact official local emergency services (e.g., 112 in India or 911 internationally).
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-bold text-[#29231d]">3. Subscriptions and Payments</h2>
            <p>
              Neurovia operates tiered subscription plans (Normal &mdash; Token Verification Access at &#8377;1/month; Lite &mdash; Family Peace of Mind at &#8377;2/month or &#8377;4/year; Pro &mdash; Telehealth & Clinical Insights at &#8377;3/month or &#8377;6/year).
            </p>
            <p>
              Payments are processed securely via Razorpay. Your subscription grants access to the platform features for the duration of the purchased billing interval.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-bold text-[#29231d]">4. Acceptable Use and Caregiver Authority</h2>
            <p>
              Users registering on behalf of a patient warrant that they hold valid family, legal, or caregiver authority to monitor the patient and configure emergency contacts. Account sharing outside the immediate caregiving team is strictly prohibited.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-bold text-[#29231d]">5. Limitation of Liability</h2>
            <p>
              To the fullest extent permitted by applicable law, Neurovia and its team members disclaim all liability for indirect, incidental, or consequential damages resulting from network connectivity failures, SMS carrier delivery delays, or GPS positioning inaccuracies.
            </p>
          </section>
        </article>
      </main>
    </div>
  );
}
