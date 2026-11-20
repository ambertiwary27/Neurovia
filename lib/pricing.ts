export type PlanTier = "normal" | "lite" | "pro";
export type BillingInterval = "monthly" | "yearly";

export interface PlanFeature {
  text: string;
  included: boolean;
  highlight?: boolean;
}

export interface PlanConfig {
  id: PlanTier;
  name: string;
  badge?: string;
  tagline: string;
  monthlyPrice: number; // in INR
  yearlyPrice: number;  // in INR
  popular?: boolean;
  features: PlanFeature[];
  limits: {
    gamesAllowed: "core" | "all";
    memoryLimit: number | "unlimited";
    geofenceAlerts: boolean;
    smsAlerts: boolean;
    doctorPortal: boolean;
    clinicalPdfReports: boolean;
    treeShapExplainability: boolean;
    caregiversAllowed: number;
    languages: "basic" | "all";
  };
}

export const PRICING_PLANS: Record<PlanTier, PlanConfig> = {
  normal: {
    id: "normal",
    name: "Normal",
    badge: "Token Access",
    tagline: "Essential cognitive wellness & verified basic safety.",
    monthlyPrice: 1, // ₹1 / month
    yearlyPrice: 1,  // ₹1 / year
    features: [
      { text: "3 Core Cognitive Games (Color Recall, Word Scramble, Sound Match)", included: true },
      { text: "Up to 5 Autobiographical Memories & Photo Cards", included: true },
      { text: "Manual 1-Tap Emergency SOS Button", included: true },
      { text: "1 Registered Caregiver Contact", included: true },
      { text: "English & Hindi Languages", included: true },
      { text: "Continuous GPS Geofencing with Auto SMS", included: false },
      { text: "Clinical CDR Risk Engine & Longitudinal Analytics", included: false },
      { text: "Doctor Portal & Telehealth Appointments", included: false },
      { text: "7 Regional Indian Languages (NER Focus)", included: false },
    ],
    limits: {
      gamesAllowed: "core",
      memoryLimit: 5,
      geofenceAlerts: false,
      smsAlerts: false,
      doctorPortal: false,
      clinicalPdfReports: false,
      treeShapExplainability: false,
      caregiversAllowed: 1,
      languages: "basic",
    },
  },
  lite: {
    id: "lite",
    name: "Lite",
    badge: "Family Peace of Mind",
    tagline: "Full adaptive cognitive exercises and automated safety alerts.",
    monthlyPrice: 199,   // ₹199 / month
    yearlyPrice: 1999,   // ₹1,999 / year (Save 17%)
    popular: true,
    features: [
      { text: "All 10+ Adaptive Cognitive Games with AI Difficulty Progression", included: true, highlight: true },
      { text: "Unlimited Autobiographical Memory Vault & Audio Stories", included: true, highlight: true },
      { text: "Live GPS Geofencing + Automated Fast2SMS Boundary Alerts", included: true, highlight: true },
      { text: "Instant WhatsApp Location Pin Sharing", included: true },
      { text: "All 7 Regional Indian Languages (Assamese, Bengali, Khasi, etc.)", included: true },
      { text: "Voice-First Natural Language Navigation & Spoken Prompts", included: true },
      { text: "Up to 3 Linked Family Caregiver Accounts", included: true },
      { text: "Clinical CDR Risk Engine & Regression Analysis", included: false },
      { text: "Doctor Telehealth Portal & Clinical PDF Exports", included: false },
    ],
    limits: {
      gamesAllowed: "all",
      memoryLimit: "unlimited",
      geofenceAlerts: true,
      smsAlerts: true,
      doctorPortal: false,
      clinicalPdfReports: false,
      treeShapExplainability: false,
      caregiversAllowed: 3,
      languages: "all",
    },
  },
  pro: {
    id: "pro",
    name: "Pro",
    badge: "Clinical & Telehealth",
    tagline: "Complete neurocognitive telemetry, doctor collaboration, and ML insights.",
    monthlyPrice: 599,   // ₹599 / month
    yearlyPrice: 5999,   // ₹5,999 / year (Save 17%)
    features: [
      { text: "Everything included in the Lite plan", included: true, highlight: true },
      { text: "Clinical CDR Risk Engine with Longitudinal Regression Slopes", included: true, highlight: true },
      { text: "TreeSHAP Explainable AI Diagnostic Attributions", included: true, highlight: true },
      { text: "1-Click Downloadable Clinical PDF Reports for Neurologists", included: true, highlight: true },
      { text: "Doctor Portal Integration & Video Teleconsultation Rooms", included: true },
      { text: "Zarit Caregiver Burnout Scale Assessment Tracking", included: true },
      { text: "Multi-Caregiver Priority Emergency Broadcast Alerts", included: true },
      { text: "Unlimited Family & Clinician Links", included: true },
      { text: "Priority Clinical Support & Dedicated Care Onboarding", included: true },
    ],
    limits: {
      gamesAllowed: "all",
      memoryLimit: "unlimited",
      geofenceAlerts: true,
      smsAlerts: true,
      doctorPortal: true,
      clinicalPdfReports: true,
      treeShapExplainability: true,
      caregiversAllowed: 999,
      languages: "all",
    },
  },
};

export function getPrice(planId: PlanTier, interval: BillingInterval): number {
  const plan = PRICING_PLANS[planId];
  return interval === "yearly" ? plan.yearlyPrice : plan.monthlyPrice;
}

export function formatINR(amount: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount);
}
