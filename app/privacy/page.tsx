import Link from "next/link";
import { ArrowLeft, Shield, AlertTriangle } from "lucide-react";

export const metadata = {
  title: "Privacy Policy | Neurovia",
  description: "Privacy practices, data protection, and user rights for the Neurovia cognitive care platform.",
};

export default function PrivacyPolicyPage() {
  return (
    <div className="min-h-screen bg-[#faf8f5] text-[#29231d] font-sans selection:bg-[#ede5d8]">
      {/* Top Header */}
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
        {/* Notice of Draft / Legal Counsel Review */}
        <div className="rounded-2xl border border-amber-300 bg-amber-50/80 p-5 flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
          <div className="text-xs text-amber-900 leading-relaxed">
            <strong className="font-semibold block text-sm mb-0.5">
              Draft Policy &mdash; Requires Legal Counsel Review
            </strong>
            This privacy policy is a structured draft template detailing Neurovia&apos;s data minimization, security architecture, and user rights under applicable privacy frameworks (including the Digital Personal Data Protection Act, 2023). It must be finalized with certified healthcare and legal counsel prior to formal certification.
          </div>
        </div>

        <div className="space-y-3">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#f0eae1] border border-[#e2d8c9] text-xs font-bold uppercase tracking-widest text-[#8a7a68]">
            <Shield className="w-3.5 h-3.5 text-emerald-700" />
            Data Protection & Privacy
          </div>
          <h1 className="font-serif text-3xl sm:text-4xl font-bold tracking-tight text-[#29231d]">
            Privacy Policy
          </h1>
          <p className="text-sm text-[#8a7a68]">
            Last updated: November 22, 2026 &bull; Version 1.0 (Draft)
          </p>
        </div>

        <article className="prose prose-stone max-w-none space-y-6 text-sm text-[#4a3f35] leading-relaxed">
          <section className="space-y-2">
            <h2 className="text-lg font-bold text-[#29231d]">1. Purpose and Scope</h2>
            <p>
              Neurovia (&ldquo;we&rdquo;, &ldquo;us&rdquo;, or &ldquo;our&rdquo;) provides cognitive wellness monitoring, autobiographical recall support, and emergency safety coordination tools for individuals experiencing memory challenges, alongside their authorized family caregivers and licensed clinicians.
            </p>
            <p>
              We treat patient well-being, dignity, and data autonomy with the highest degree of ethical and technical care. This policy describes how we collect, process, safeguard, and delete personal and health-related telemetry.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-bold text-[#29231d]">2. Non-Diagnostic Supportive Scope</h2>
            <p>
              Neurovia is an assistive cognitive stimulation and monitoring platform. <strong>It does not diagnose dementia, Alzheimer&apos;s disease, or any neurological disorder.</strong> All analytics, trends, and CDR analogs represent supportive behavioral observations intended solely for clinical review by a qualified neurologist or physician.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-bold text-[#29231d]">3. Information We Collect</h2>
            <ul className="list-disc pl-5 space-y-1.5">
              <li><strong>Account Credentials:</strong> Email addresses and cryptographic authentication tokens managed via Supabase Auth. We never see or store plaintext passwords.</li>
              <li><strong>Cognitive Wellness Logs:</strong> Game engagement scores, response latencies, and longitudinal completion times.</li>
              <li><strong>Safety & Geofencing Telemetry:</strong> Ephemeral GPS coordinates collected solely for active geofence alerts and emergency SOS dispatch. GPS locations are not permanently indexed once verified safe.</li>
              <li><strong>Emergency Contact Records:</strong> Phone numbers and names designated by the caregiver for WhatsApp and SMS emergency dispatch.</li>
              <li><strong>Payment Data:</strong> Payment order identifiers and transaction statuses processed securely by Razorpay. <strong>Neurovia never handles, sees, or stores credit/debit card numbers or UPI PINs.</strong></li>
            </ul>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-bold text-[#29231d]">4. Data Access and Doctor Linkage Controls</h2>
            <p>
              Patient data is strictly partitioned using PostgreSQL Row Level Security (RLS) and transaction-bound cryptographic sessions. A doctor cannot access patient data until:
            </p>
            <ol className="list-decimal pl-5 space-y-1">
              <li>The doctor account has been verified by the Neurovia clinical administrator.</li>
              <li>The patient or primary caregiver has explicitly authorized the link.</li>
            </ol>
            <p>
              Sensitive fields such as the patient&apos;s home street address and external messaging API keys are redacted and masked from doctor views to protect patient residential privacy.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-bold text-[#29231d]">5. Your Rights: Export and Deletion</h2>
            <p>
              Every user retains complete ownership of their data:
            </p>
            <ul className="list-disc pl-5 space-y-1.5">
              <li><strong>Right to Export:</strong> Download an encrypted JSON archive of all personal details, reminders, and activity histories at any time via <code className="text-xs bg-[#f0eae1] px-1.5 py-0.5 rounded">/api/account/export</code>.</li>
              <li><strong>Right to Erasure (&ldquo;Right to be Forgotten&rdquo;):</strong> Initiate complete permanent deletion of all patient profiles, uploaded media, reminders, and activity records via <code className="text-xs bg-[#f0eae1] px-1.5 py-0.5 rounded">/api/account/delete</code>. Payment receipt records are retained for statutory financial compliance with user identifiers permanently scrubbed.</li>
            </ul>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-bold text-[#29231d]">6. Contact Privacy Team</h2>
            <p>
              If you have any questions or data protection requests, please reach out to our privacy coordinator at <a href="mailto:privacy@neurovia.care" className="underline font-medium text-[#29231d]">privacy@neurovia.care</a>.
            </p>
          </section>
        </article>
      </main>
    </div>
  );
}
