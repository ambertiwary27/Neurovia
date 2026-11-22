import Link from "next/link";
import { ArrowLeft, Mail, Phone, MapPin, HeartHandshake } from "lucide-react";

export const metadata = {
  title: "Contact & Support | Neurovia",
  description: "Get in touch with the Neurovia team for patient support, clinician partnerships, and feedback.",
};

export default function ContactPage() {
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
            Customer Support
          </span>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-6 py-12 space-y-10">
        <div className="space-y-3">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#f0eae1] border border-[#e2d8c9] text-xs font-bold uppercase tracking-widest text-[#8a7a68]">
            <HeartHandshake className="w-3.5 h-3.5 text-rose-700" />
            We&apos;re Here to Help
          </div>
          <h1 className="font-serif text-3xl sm:text-4xl font-bold tracking-tight text-[#29231d]">
            Contact Neurovia Support
          </h1>
          <p className="text-sm text-[#615443] max-w-xl leading-relaxed">
            Whether you are a caregiver seeking guidance on cognitive exercises, a neurologist interested in telehealth integration, or need help with your account, our support team is available.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="rounded-3xl border border-[#e8dfd3] bg-[#faf8f5] p-6 space-y-4 shadow-sm">
            <div className="w-12 h-12 rounded-2xl bg-[#ede5d8] text-[#29231d] flex items-center justify-center">
              <Mail className="w-6 h-6" />
            </div>
            <div>
              <h3 className="font-serif font-bold text-base text-[#29231d]">Caregiver & User Desk</h3>
              <p className="text-xs text-[#8a7a68] mt-1">General support and questions</p>
            </div>
            <a
              href="mailto:support@neurovia.care"
              className="inline-block text-sm font-semibold text-[#29231d] hover:underline"
            >
              support@neurovia.care
            </a>
          </div>

          <div className="rounded-3xl border border-[#e8dfd3] bg-[#faf8f5] p-6 space-y-4 shadow-sm">
            <div className="w-12 h-12 rounded-2xl bg-[#ede5d8] text-[#29231d] flex items-center justify-center">
              <Phone className="w-6 h-6" />
            </div>
            <div>
              <h3 className="font-serif font-bold text-base text-[#29231d]">Clinician Inquiries</h3>
              <p className="text-xs text-[#8a7a68] mt-1">Doctor portal & clinic onboarding</p>
            </div>
            <a
              href="mailto:clinical@neurovia.care"
              className="inline-block text-sm font-semibold text-[#29231d] hover:underline"
            >
              clinical@neurovia.care
            </a>
          </div>

          <div className="rounded-3xl border border-[#e8dfd3] bg-[#faf8f5] p-6 space-y-4 shadow-sm">
            <div className="w-12 h-12 rounded-2xl bg-[#ede5d8] text-[#29231d] flex items-center justify-center">
              <MapPin className="w-6 h-6" />
            </div>
            <div>
              <h3 className="font-serif font-bold text-base text-[#29231d]">Data Privacy Officer</h3>
              <p className="text-xs text-[#8a7a68] mt-1">DPDP / Data deletion requests</p>
            </div>
            <a
              href="mailto:privacy@neurovia.care"
              className="inline-block text-sm font-semibold text-[#29231d] hover:underline"
            >
              privacy@neurovia.care
            </a>
          </div>
        </div>

        <div className="rounded-3xl border border-[#e8dfd3] bg-[#f5ede3] p-8 space-y-4">
          <h2 className="font-serif text-xl font-bold text-[#29231d]">Emergency Situations Notice</h2>
          <p className="text-xs sm:text-sm text-[#615443] leading-relaxed">
            Please note that our email and contact forms are not monitored for acute medical emergencies. If you believe a patient is experiencing an immediate health crisis, acute delirium, or has wandered into an unsafe environment, contact emergency medical response immediately (e.g. 112 in India).
          </p>
        </div>
      </main>
    </div>
  );
}
