import React from "react";
import Link from "next/link";
import Image from "next/image";
import { ArrowRightIcon, CheckIcon } from "@/components/marketing/icons";
import {
  Gamepad2,
  HeartHandshake,
  MapPin,
  BarChart3,
  Mic,
  Stethoscope,
  ShieldCheck,
  Cpu,
  Sparkles,
  CheckCircle2,
} from "lucide-react";

export const metadata = {
  title: "How it works — Neurovia",
  description:
    "How Neurovia supports families caring for someone with dementia: setup in minutes, gentle daily reminders, safety zones, adaptive exercises, and shared clinical summaries.",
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
      "Available in 9 languages with spoken voice cues",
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

const capabilities = [
  {
    title: "Adaptive Cognitive Gym",
    subtitle: "Multi-Armed Bandit Tuning",
    description:
      "A structured suite of 12 clinical-grade cognitive exercises covering working memory, pattern matching, routine sequencing, and face-name recognition. Difficulty adapts dynamically across 50 progressive stages to avoid frustration.",
    icon: Gamepad2,
    badge: "12 Games",
    points: [
      "Color Recall, Word Scramble & Pair Matching",
      "Daily Routine Sequencing & Wayfinding",
      "Face-Name association with real family photos",
    ],
  },
  {
    title: "Autobiographical Memory Vault",
    subtitle: "Digital Reminiscence Therapy",
    description:
      "Preserves identity and reduces sundowning agitation through structured reminiscence therapy. Families curate cherished photographs, milestone stories, and voice messages linked by date and relationship.",
    icon: HeartHandshake,
    badge: "Cloud Synced",
    points: [
      "End-to-end encrypted family cloud storage",
      "Kinship network and interactive family tree",
      "Familiar voice playback for soothing orientation",
    ],
  },
  {
    title: "Safety Zone & Jitter-Filtered SOS",
    subtitle: "Real-time Geofence Protection",
    description:
      "Configurable safety perimeters around home or community centers. Intelligent consecutive-reading jitter filters eliminate false GPS alarms caused by indoor multipath signals.",
    icon: MapPin,
    badge: "GPS + SMS/WA",
    points: [
      "Instant boundary breach SMS and WhatsApp dispatch",
      "High-contrast 1-tap SOS accessible from every screen",
      "Battery-preserving geofence polling algorithm",
    ],
  },
  {
    title: "Clinical CDR Risk Trajectory Engine",
    subtitle: "Longitudinal Parameter Mapping",
    description:
      "Translates daily game reaction times, error distributions, and session completions into objective clinical analogs referencing the Clinical Dementia Rating (CDR) framework.",
    icon: BarChart3,
    badge: "TreeSHAP AI",
    points: [
      "Transparent feature attribution with zero black-box scoring",
      "7-day and 30-day moving average trajectory graphs",
      "Doctor-ready 1-click clinical PDF export",
    ],
  },
  {
    title: "Voice-First Universal Accessibility",
    subtitle: "Designed for Older Adults",
    description:
      "Crafted specifically for seniors with low vision, tremor, or cognitive fatigue. Features generous 48px tap targets, WCAG AA compliant contrast ratios, and spoken audio cues.",
    icon: Mic,
    badge: "9 Languages",
    points: [
      "Spoken voice assistance in English, Hindi, and 7 regional languages",
      "Newsreader & Atkinson Hyperlegible high-contrast typography",
      "Native screen-reader and keyboard navigable layout",
    ],
  },
  {
    title: "Doctor & Caregiver Collaboration",
    subtitle: "Verified Clinical Portal",
    description:
      "Connects the family care circle directly with attending neurologists and geriatric specialists through a dedicated doctor portal with secure role-based access.",
    icon: Stethoscope,
    badge: "Care Circle",
    points: [
      "Longitudinal adherence and burnout metrics",
      "Caregiver wellness check-ins (Zarit Burden analog)",
      "Strict HIPAA / DISHA privacy safeguards with patient consent",
    ],
  },
];

export default function OverviewPage() {
  return (
    <div className="space-y-20 sm:space-y-28 pb-28">
      {/* Overview Hero Header */}
      <section className="pt-12 sm:pt-20 max-w-[1240px] mx-auto px-4 sm:px-8">
        <div className="max-w-3xl space-y-6">
          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-ink uppercase tracking-wider bg-sky-50 px-3.5 py-1.5 rounded-full border border-sky-100">
            <span className="w-2 h-2 rounded-full bg-sky" />
            How it works
          </span>
          <h1 className="text-3xl sm:text-5xl font-bold text-ink leading-[1.15] tracking-tight">
            Thoughtful care coordination, step by step.
          </h1>
          <p className="text-lg sm:text-xl text-ink-soft leading-relaxed max-w-[62ch]">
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
                <span className="text-xs font-mono font-bold text-ink px-3 py-1 rounded-full bg-sky-50 border border-sky-100">
                  Step {step.number}
                </span>
                <h2 className="text-2xl sm:text-3xl font-bold text-ink tracking-tight">
                  {step.title}
                </h2>
                <p className="text-base sm:text-lg text-ink-soft leading-relaxed">
                  {step.description}
                </p>
                <ul className="space-y-3 pt-2 text-sm text-ink">
                  {step.points.map((pt, pIdx) => (
                    <li key={pIdx} className="flex items-start gap-3">
                      <span className="text-sky shrink-0 mt-0.5">
                        <CheckIcon />
                      </span>
                      <span>{pt}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Screenshot Column */}
              <div
                className={`overflow-hidden rounded-2xl p-1 bg-gradient-to-b from-sky/20 to-transparent ${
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

      {/* Core Capabilities Section (Restored from Main) */}
      <section className="max-w-[1240px] mx-auto px-4 sm:px-8 border-t border-slate-200/80 pt-20 sm:pt-28 space-y-12">
        <div className="max-w-3xl space-y-4">
          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-ink uppercase tracking-wider bg-sky-50 px-3.5 py-1.5 rounded-full border border-sky-100">
            <Sparkles className="w-3.5 h-3.5 text-sky" />
            Core Capabilities
          </span>
          <h2 className="text-3xl sm:text-4xl font-bold text-ink tracking-tight">
            Six Pillars of Dignified Support
          </h2>
          <p className="text-base sm:text-lg text-ink-soft leading-relaxed">
            Every subsystem is engineered to reduce anxiety, preserve autonomy, and give family caregivers dependable insight.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8">
          {capabilities.map((cap, idx) => {
            const Icon = cap.icon;
            return (
              <div
                key={idx}
                className="p-6 sm:p-8 rounded-3xl bg-surface border border-line shadow-xs hover:border-sky-200 hover:shadow-md transition-all flex flex-col justify-between space-y-6"
              >
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="w-12 h-12 rounded-2xl bg-sky-50 text-sky flex items-center justify-center border border-sky-100">
                      <Icon className="w-6 h-6" />
                    </div>
                    <span className="text-xs font-bold text-ink-soft bg-sky-50 px-2.5 py-1 rounded-full border border-line">
                      {cap.badge}
                    </span>
                  </div>
                  <div>
                    <h3 className="text-xl font-bold text-ink tracking-tight">
                      {cap.title}
                    </h3>
                    <span className="text-xs font-semibold text-sky block mt-0.5">
                      {cap.subtitle}
                    </span>
                  </div>
                  <p className="text-sm text-ink-soft leading-relaxed">
                    {cap.description}
                  </p>
                </div>

                <div className="pt-4 border-t border-line">
                  <ul className="space-y-2 text-xs text-ink">
                    {cap.points.map((pt, pIdx) => (
                      <li key={pIdx} className="flex items-start gap-2">
                        <CheckCircle2 className="w-3.5 h-3.5 text-sky shrink-0 mt-0.5" />
                        <span>{pt}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Clinical AI & Trajectory Analytics Section */}
      <section className="max-w-[1240px] mx-auto px-4 sm:px-8 border-t border-slate-200/80 pt-20 sm:pt-28">
        <div className="p-8 sm:p-12 rounded-3xl bg-gradient-to-br from-surface via-surface to-sky-50 border border-sky-200/80 shadow-sm space-y-8">
          <div className="max-w-3xl space-y-3">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-ink uppercase tracking-wider bg-sky-100 px-3 py-1 rounded-full border border-sky-200">
              <BarChart3 className="w-3.5 h-3.5 text-ink" />
              Clinical Methodology
            </span>
            <h2 className="text-2xl sm:text-3xl font-bold text-ink tracking-tight">
              Transparent Cognitive Trajectory Modeling
            </h2>
            <p className="text-sm sm:text-base text-ink-soft leading-relaxed">
              Neurovia does not attempt automated medical diagnosis. Instead, it aggregates fine-grained reaction times, sequencing errors, and gameplay patterns into transparent statistical distributions that assist consulting physicians during clinical evaluations.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-2">
            <div className="p-5 rounded-2xl bg-surface border border-line space-y-2">
              <strong className="text-ink font-bold text-sm block">1. Baseline Calibration</strong>
              <p className="text-xs text-ink-soft leading-relaxed">
                Initial game sessions establish an individualized reference curve, adjusting for educational background, age, and preferred language.
              </p>
            </div>
            <div className="p-5 rounded-2xl bg-surface border border-line space-y-2">
              <strong className="text-ink font-bold text-sm block">2. TreeSHAP Attribution</strong>
              <p className="text-xs text-ink-soft leading-relaxed">
                Every metric change is decomposed into explicit contributing factors (e.g. latency vs error rate) so clinicians see the exact reasoning.
              </p>
            </div>
            <div className="p-5 rounded-2xl bg-surface border border-line space-y-2">
              <strong className="text-ink font-bold text-sm block">3. Doctor-Ready Export</strong>
              <p className="text-xs text-ink-soft leading-relaxed">
                Generate clean, longitudinal PDF summaries ready for quarterly neurological reviews, avoiding fragmented verbal recall.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Technical Architecture & Privacy Foundation */}
      <section className="max-w-[1240px] mx-auto px-4 sm:px-8 border-t border-slate-200/80 pt-20 sm:pt-28">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7 space-y-5">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-ink uppercase tracking-wider bg-sky-50 px-3 py-1 rounded-full border border-sky-100">
              <ShieldCheck className="w-3.5 h-3.5 text-sky" />
              Privacy & Security
            </span>
            <h2 className="text-2xl sm:text-3xl font-bold text-ink tracking-tight">
              Engineered with Zero Surveillance Architecture
            </h2>
            <p className="text-sm sm:text-base text-ink-soft leading-relaxed">
              Dignity is our core design requirement. Audio processing and speech recognition run entirely client-side on the device. Family memories and medical logs are protected by database row-level security (RLS) policies ensuring only verified caregivers and explicitly approved clinicians have access.
            </p>
            <div className="pt-2 flex flex-wrap gap-4 text-xs font-semibold text-ink">
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-sky-50 border border-line">
                <CheckIcon /> Client-side Voice Analysis
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-sky-50 border border-line">
                <CheckIcon /> Row-Level Security (RLS)
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-sky-50 border border-line">
                <CheckIcon /> RBI-Compliant Tokenization
              </span>
            </div>
          </div>

          <div className="lg:col-span-5 p-6 rounded-3xl bg-surface border border-line space-y-4 shadow-xs">
            <div className="flex items-center gap-3">
              <Cpu className="w-5 h-5 text-sky" />
              <strong className="text-ink font-bold text-sm">Technology Stack</strong>
            </div>
            <ul className="space-y-2 text-xs text-ink-soft divide-y divide-line/60">
              <li className="pt-2 flex justify-between">
                <span>Frontend Framework</span>
                <strong className="text-ink">Next.js 16 App Router</strong>
              </li>
              <li className="pt-2 flex justify-between">
                <span>Rendering Engine</span>
                <strong className="text-ink">React 19 Server Components</strong>
              </li>
              <li className="pt-2 flex justify-between">
                <span>Database & Auth</span>
                <strong className="text-ink">Supabase PostgreSQL + RLS</strong>
              </li>
              <li className="pt-2 flex justify-between">
                <span>Payment Infrastructure</span>
                <strong className="text-ink">Razorpay (PCI-DSS Level 1)</strong>
              </li>
              <li className="pt-2 flex justify-between">
                <span>Mobile Bridge</span>
                <strong className="text-ink">Capacitor 7 + PWA Service Worker</strong>
              </li>
            </ul>
          </div>
        </div>
      </section>

      {/* Closing CTA Band */}
      <section className="max-w-[1240px] mx-auto px-4 sm:px-8 border-t border-slate-200/80 pt-20">
        <div className="p-8 sm:p-14 rounded-3xl bg-gradient-to-br from-surface via-surface to-sky-50 border border-sky-200/80 shadow-md text-center space-y-6 max-w-3xl mx-auto">
          <h2 className="text-2xl sm:text-4xl font-bold text-ink tracking-tight">
            Ready to give your family greater peace of mind?
          </h2>
          <p className="text-base sm:text-lg text-ink-soft max-w-[50ch] mx-auto leading-relaxed">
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
