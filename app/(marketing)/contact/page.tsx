import React from "react";
import Link from "next/link";
import { ArrowRightIcon } from "@/components/marketing/icons";

export const metadata = {
  title: "Contact & Support — Neurovia",
  description:
    "Get in touch with the Neurovia team for caregiver support, clinical partnerships, or questions.",
};

const contacts = [
  {
    category: "Caregiver & Family Support",
    email: "support@neurovia.care",
    description:
      "Assistance with daily reminder setup, patient profile configuration, and app questions.",
  },
  {
    category: "Clinical & Doctor Inquiries",
    email: "clinical@neurovia.care",
    description:
      "Neurologist verification, clinical trial data access, and telehealth integration.",
  },
  {
    category: "Data Privacy & Legal",
    email: "privacy@neurovia.care",
    description:
      "Requests concerning data portability, data erasure, or the Digital Personal Data Protection Act.",
  },
];

export default function ContactPage() {
  return (
    <div className="max-w-[900px] mx-auto px-4 sm:px-8 py-12 sm:py-20 space-y-12">
      <div className="space-y-4">
        <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0F172A] uppercase tracking-wider bg-slate-100 px-3.5 py-1.5 rounded-full border border-slate-200">
          <span className="w-2 h-2 rounded-full bg-[#0099FF]" />
          Contact & Support
        </span>
        <h1 className="text-3xl sm:text-5xl font-bold text-[#0F172A] leading-[1.15] tracking-tight">
          We are here to support your family.
        </h1>
        <p className="text-lg text-[#475569] leading-relaxed max-w-[60ch]">
          Whether you need help introducing Neurovia to your loved one or have clinical inquiries, our team responds directly.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {contacts.map((c, idx) => (
          <div
            key={idx}
            className="p-6 rounded-2xl bg-white border border-slate-200 shadow-xs hover:border-[#BAE6FD] hover:shadow-md transition-all flex flex-col justify-between space-y-4"
          >
            <div className="space-y-2">
              <h2 className="font-bold text-lg text-[#0F172A]">
                {c.category}
              </h2>
              <p className="text-xs sm:text-sm text-[#475569] leading-relaxed">
                {c.description}
              </p>
            </div>
            <div className="pt-3 border-t border-slate-100">
              <a
                href={`mailto:${c.email}`}
                className="text-[1.1875rem] font-bold text-[#E8250E] hover:underline"
              >
                {c.email}
              </a>
            </div>
          </div>
        ))}
      </div>

      <div className="p-6 sm:p-8 rounded-3xl bg-gradient-to-br from-white via-white to-[#F0F8FF] border border-[#BAE6FD] shadow-xs space-y-3">
        <h2 className="font-bold text-xl text-[#0F172A]">
          Emergency Notice
        </h2>
        <p className="text-sm text-[#475569] leading-relaxed">
          Please note that support inboxes are not monitored for acute medical emergencies. If your loved one is in immediate physical danger, experiencing an acute medical crisis, or has wandered into an unsafe environment, contact local emergency services immediately (112 in India).
        </p>
      </div>

      <div className="pt-4 border-t border-slate-200">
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
