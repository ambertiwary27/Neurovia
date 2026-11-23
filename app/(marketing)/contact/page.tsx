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
    <div className="max-w-[900px] mx-auto px-4 sm:px-8 py-10 sm:py-16 space-y-12">
      <div className="space-y-4">
        <span className="text-sm font-bold text-[#1F5F8B] tracking-wide">
          Contact & Support
        </span>
        <h1 className="text-3xl sm:text-5xl font-serif font-medium text-[#14263A] leading-[1.15] tracking-tight">
          We are here to support your family.
        </h1>
        <p className="text-lg text-[#435569] leading-relaxed max-w-[60ch]">
          Whether you need help introducing Neurovia to your loved one or have clinical inquiries, our team responds directly.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {contacts.map((c, idx) => (
          <div
            key={idx}
            className="p-6 rounded-2xl bg-[#FBF7EF] border border-[#D9CDB6] flex flex-col justify-between space-y-4"
          >
            <div className="space-y-2">
              <h2 className="font-serif font-bold text-lg text-[#14263A]">
                {c.category}
              </h2>
              <p className="text-xs sm:text-sm text-[#435569] leading-relaxed">
                {c.description}
              </p>
            </div>
            <div className="pt-2 border-t border-[#D9CDB6]">
              <a
                href={`mailto:${c.email}`}
                className="text-sm font-bold text-[#1F5F8B] hover:underline"
              >
                {c.email}
              </a>
            </div>
          </div>
        ))}
      </div>

      <div className="p-6 sm:p-8 rounded-2xl bg-[#FBF7EF] border border-[#D9CDB6] space-y-3">
        <h2 className="font-serif font-bold text-xl text-[#14263A]">
          Emergency Notice
        </h2>
        <p className="text-sm text-[#435569] leading-relaxed">
          Please note that support inboxes are not monitored for acute medical emergencies. If your loved one is in immediate physical danger, experiencing an acute medical crisis, or has wandered into an unsafe environment, contact local emergency services immediately (112 in India).
        </p>
      </div>

      <div className="pt-4 border-t border-[#D9CDB6]">
        <Link
          href="/"
          className="marketing-link text-[#1F5F8B] font-semibold flex items-center gap-1.5"
        >
          <span>Return to home page</span>
          <ArrowRightIcon />
        </Link>
      </div>
    </div>
  );
}
