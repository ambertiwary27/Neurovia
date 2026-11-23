import React from "react";
import Link from "next/link";
import Image from "next/image";
import { ArrowRightIcon, CheckIcon } from "@/components/marketing/icons";

export const metadata = {
  title: "How it works — Neurovia",
  description:
    "How Neurovia supports families caring for someone with dementia: setup in minutes, gentle daily reminders, safety zones, and shared clinical summaries.",
};

const steps = [
  {
    number: "01",
    title: "Set up the family care space in minutes",
    description:
      "Create a private profile for your family member. Add key details like daily waking hours, preferred spoken language, and the phone numbers of trusted family members. The patient's screen stays simple and clutter-free, displaying only what they need for today.",
    points: [
      "No complex technical setup or wearable devices required",
      "Works on any standard smartphone or tablet",
      "Available in 7 regional Indian languages with spoken voice cues",
    ],
    screenshot: "/screenshots/hero-patient-phone.png",
    screenshotAlt: "Patient profile view showing simplified large-text daily dashboard",
  },
  {
    number: "02",
    title: "Establish a calm, predictable daily rhythm",
    description:
      "Schedule daily reminders for medication, hydration, and meals. When a reminder sounds, it can play a familiar recorded voice note. When your loved one confirms with a single tap, everyone in the family care circle sees the update immediately.",
    points: [
      "Large, high-contrast tap targets designed for older adults",
      "Optional spoken voice prompts from sons, daughters, or grandchildren",
      "Caregivers receive reassurance without having to make repetitive check-in calls",
    ],
    screenshot: "/screenshots/reminders-feature.png",
    screenshotAlt: "Daily reminder prompt with large confirm button and familiar voice option",
  },
  {
    number: "03",
    title: "Safety nets that protect independence",
    description:
      "Set a safe boundary around home or the neighborhood. If your family member steps outside the area, designated caregivers receive an immediate notification with a Google Maps location link. An always-accessible 1-tap SOS button allows instant alerts in moments of confusion.",
    points: [
      "Battery-efficient background GPS monitoring with accuracy checks",
      "Instant SMS and WhatsApp alert fallbacks",
      "Preserves dignity and autonomy by avoiding intrusive tracking",
    ],
    screenshot: "/screenshots/safety-feature.png",
    screenshotAlt: "Safety zone map view showing safe boundary perimeter and emergency contact",
  },
  {
    number: "04",
    title: "Share objective insights with your doctor",
    description:
      "Daily activity completion, memory game responses, and routine trends are compiled into quiet, longitudinal summaries. When you visit the neurologist or physician, you can share doctor-ready PDF reports or link your verified clinician directly to the care circle.",
    points: [
      "Replaces fuzzy recall with clear, month-by-month trends",
      "Only approved clinicians can access medical summaries",
      "Non-diagnostic supportive data that respects clinical judgment",
    ],
    screenshot: "/screenshots/circle-feature.png",
    screenshotAlt: "Care circle screen showing linked family members and clinical consult status",
  },
];

export default function OverviewPage() {
  return (
    <div className="space-y-20 sm:space-y-28 pb-28">
      {/* Overview Hero Header */}
      <section className="pt-12 sm:pt-20 max-w-[1240px] mx-auto px-4 sm:px-8">
        <div className="max-w-3xl space-y-6">
          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0F172A] uppercase tracking-wider bg-slate-100 px-3.5 py-1.5 rounded-full border border-slate-200">
            <span className="w-2 h-2 rounded-full bg-[#0099FF]" />
            How it works
          </span>
          <h1 className="text-3xl sm:text-5xl font-bold text-[#0F172A] leading-[1.15] tracking-tight">
            Thoughtful care coordination, step by step.
          </h1>
          <p className="text-lg sm:text-xl text-[#475569] leading-relaxed max-w-[62ch]">
            Neurovia connects people living with memory loss, their family caregivers, and doctors through simple daily rhythms and shared peace of mind.
          </p>
        </div>
      </section>

      {/* 4 Steps Section */}
      <section className="max-w-[1240px] mx-auto px-4 sm:px-8 space-y-24 sm:space-y-32">
        {steps.map((step, idx) => {
          const isEven = idx % 2 === 1;
          return (
            <div
              key={step.number}
              className={`border-t border-slate-200/80 pt-16 sm:pt-20 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-16 items-center ${
                isEven ? "lg:grid-flow-dense" : ""
              }`}
            >
              {/* Text Column */}
              <div
                className={`space-y-6 ${
                  isEven ? "lg:col-span-6 lg:col-start-7" : "lg:col-span-6"
                }`}
              >
                <div className="flex items-center gap-3">
                  <span className="text-xs font-mono font-bold text-[#0F172A] px-3 py-1 rounded-full bg-slate-100 border border-slate-200">
                    Step {step.number}
                  </span>
                </div>
                <h2 className="text-2xl sm:text-3xl font-bold text-[#0F172A] tracking-tight">
                  {step.title}
                </h2>
                <p className="text-base sm:text-lg text-[#475569] leading-relaxed">
                  {step.description}
                </p>

                <ul className="space-y-3 pt-2 text-sm text-[#0F172A]">
                  {step.points.map((pt, pIdx) => (
                    <li key={pIdx} className="flex items-start gap-2.5">
                      <span className="text-[#0099FF] shrink-0 mt-0.5">
                        <CheckIcon />
                      </span>
                      <span>{pt}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Screenshot Column */}
              <div
                className={`overflow-hidden rounded-2xl p-1 bg-gradient-to-b from-[#0099FF]/20 to-transparent ${
                  isEven ? "lg:col-span-6 lg:col-start-1" : "lg:col-span-6"
                }`}
              >
                <Image
                  src={step.screenshot}
                  alt={step.screenshotAlt}
                  width={1200}
                  height={800}
                  className="marketing-screenshot w-full"
                  sizes="(max-width: 1024px) 100vw, 560px"
                />
              </div>
            </div>
          );
        })}
      </section>

      {/* Closing CTA Band */}
      <section className="max-w-[1240px] mx-auto px-4 sm:px-8">
        <div className="p-8 sm:p-14 rounded-3xl bg-gradient-to-br from-white via-white to-[#F0F8FF] border border-[#BAE6FD]/80 shadow-md text-center space-y-6 max-w-3xl mx-auto">
          <h2 className="text-2xl sm:text-4xl font-bold text-[#0F172A] tracking-tight">
            Ready to give your family greater peace of mind?
          </h2>
          <p className="text-base sm:text-lg text-[#475569] max-w-[50ch] mx-auto leading-relaxed">
            Create an account in two minutes. Start with basic daily tools or explore the full family subscription.
          </p>
          <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link
              href="/auth?mode=signup"
              className="marketing-btn-primary w-full sm:w-auto"
            >
              Get started
            </Link>
            <Link
              href="/pricing"
              className="marketing-link flex items-center gap-2 px-2"
            >
              <span>View plans and pricing</span>
              <ArrowRightIcon />
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
