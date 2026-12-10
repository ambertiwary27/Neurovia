/**
 * Neurovia Public Marketing Content (English Source)
 *
 * All public marketing strings are centralized here for clean i18n
 * and human review without modifying components.
 * Tone: Calm, editorial, clear, human. Designed for family caregivers.
 * No filler words ("seamless", "revolutionise", "AI-powered").
 * No em dashes, no "not X but Y", no diagnostic claims.
 */

export const marketingContent = {
  nav: {
    brand: "Neurovia",
    howItWorks: "How it works",
    pricing: "Pricing",
    contact: "Contact",
    signIn: "Sign in",
    getStarted: "Get started",
    skipLink: "Skip to main content",
    menuOpen: "Open menu",
    menuClose: "Close menu",
    languageSelect: "Language",
  },
  hero: {
    headline: "Memory care feels lighter when you're together.",
    subheadline:
      "Simple daily reminders, gentle memory exercises, and location safety that help family caregivers care with confidence.",
    primaryCta: "Get started",
    secondaryCta: "See how it works",
    patientScreenAlt:
      "Phone screen showing the patient Today view with a large hydration reminder and simple next step",
    caregiverScreenAlt:
      "Laptop screen showing the caregiver dashboard with today's reminder status and active safety zone",
    caption: "Real product screens shown with sample data.",
  },
  reminders: {
    badge: "Daily reminders",
    headline: "Gentle reminders that keep the day on track.",
    description:
      "Large text, clear buttons, and optional spoken voice prompts for meals, hydration, and medication. When a reminder is confirmed, the family caregiver sees it update right away.",
    action: "Explore reminders",
    screenshotAlt:
      "Patient reminder card showing a scheduled afternoon medicine prompt with a large confirm button",
  },
  activities: {
    badge: "Memory activities",
    headline: "Games designed for gentle stimulation, never frustration.",
    description:
      "Twelve cognitive exercises that adapt to today's pace. From word recall to familiar image matching, sessions adjust difficulty automatically so your loved one feels supported, not tested.",
    action: "View the activities",
    screenshotAlt:
      "Cognitive activity screen showing an image association exercise with calm visual cues",
  },
  vault: {
    badge: "Family vault",
    headline: "Familiar faces and voices, always within reach.",
    description:
      "Store photos of children, grandchildren, and weddings alongside short voice recordings from family members. When confusion arises, a familiar voice offers immediate reassurance.",
    action: "Learn about the vault",
    screenshotAlt:
      "Family memory card displaying a daughter's photo and a one-tap voice message button",
  },
  safety: {
    badge: "Safety and SOS",
    headline: "Know they are safe without taking away their independence.",
    description:
      "Set a simple boundary around home or the neighborhood. If your family member steps outside the area, you receive an alert. A single tap on the phone sends an instant SOS to designated family contacts.",
    action: "See safety features",
    screenshotAlt:
      "Safety zone map screen showing an active green safe radius and one-tap emergency contact",
  },
  careCircle: {
    badge: "Care circle",
    headline: "One shared view for family and doctors.",
    description:
      "Coordinate care across siblings, spouse, and clinicians. Doctors with verified credentials can review longitudinal trend summaries with family consent, keeping medical visits focused on what matters.",
    action: "Read about doctor collaboration",
    screenshotAlt:
      "Care circle overview showing linked family members and verified clinical consultation access",
  },
  languages: {
    badge: "Languages",
    headline: "Spoken and written in languages for families everywhere.",
    description:
      "Care feels natural when it sounds like home. Neurovia supports 9 languages with native scripts and spoken voice cues.",
    list: [
      { code: "en", name: "English" },
      { code: "hi", name: "Hindi", script: "हिंदी" },
      { code: "as", name: "Assamese", script: "অসমীয়া" },
      { code: "bn", name: "Bengali", script: "বাংলা" },
      { code: "kha", name: "Khasi" },
      { code: "mni", name: "Meitei (Manipuri)", script: "মৈতৈলোন্" },
      { code: "nag", name: "Nagamese" },
      { code: "ta", name: "Tamil", script: "தமிழ்" },
      { code: "mr", name: "Marathi", script: "मराठी" },
    ],
  },
  pricingSummary: {
    badge: "Pricing",
    headline: "Simple, honest family pricing.",
    description:
      "Start with basic memory tools or choose full adaptive activities and automated safety alerts. No hidden fees or surprise renewals.",
    plans: [
      {
        id: "lite",
        name: "Lite",
        subtitle: "Family peace of mind",
        priceMonthly: "₹199 / month",
        priceYearly: "₹1,499 / year",
        features: [
          "All 12 adaptive cognitive activities",
          "Unlimited autobiographical memory vault",
          "Live GPS safety zones with boundary alerts",
          "Up to 3 linked family caregivers",
          "Available in 9 languages",
        ],
        highlight: true,
        recommended: true,
      },
      {
        id: "pro",
        name: "Pro",
        subtitle: "Clinical insights & telehealth",
        priceMonthly: "₹299 / month",
        priceYearly: "₹2,399 / year",
        features: [
          "Everything included in the Lite plan",
          "Cognitive trend insights and regression analysis",
          "Doctor-ready printable PDF summaries",
          "Doctor portal integration and video rooms",
          "Zarit caregiver burnout assessments",
        ],
        highlight: false,
        recommended: false,
      },
    ],
    cta: "View all pricing details",
  },
  dataPrivacy: {
    badge: "Data handling",
    headline: "Your family's memories belong only to your family.",
    description:
      "Health and location records are stored securely in dedicated regional database instances. We never sell personal data or share photos. You can export or permanently delete your complete record at any time.",
    linkText: "Read our privacy principles",
  },
  closingBand: {
    headline: "Begin a calmer care journey today.",
    subheadline:
      "Create your family care space in two minutes. No payment required to look around.",
    primaryCta: "Get started",
  },
  footer: {
    brandDescription:
      "A calm cognitive care platform supporting people living with memory loss and the families who walk beside them.",
    links: [
      { label: "How it works", href: "/overview" },
      { label: "Pricing", href: "/pricing" },
      { label: "Contact", href: "/contact" },
      { label: "Privacy policy", href: "/privacy" },
      { label: "Terms of service", href: "/terms" },
      { label: "Refund policy", href: "/refund-policy" },
    ],
    disclaimer:
      "Neurovia is a supportive monitoring and care coordination tool. It does not provide medical diagnosis or replace consultation with a qualified doctor.",
    copyright: "Neurovia. All rights reserved.",
    cookieNotice:
      "This site uses necessary cookies for secure authentication and basic preferences.",
  },
} as const;
