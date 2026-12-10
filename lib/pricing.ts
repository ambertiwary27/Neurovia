export type PlanTier = "normal" | "lite" | "pro";
export type ActiveTier = "none" | PlanTier;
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
    monthlyPrice: 49, // ₹49 / month
    yearlyPrice: 399,  // ₹399 / year
    features: [
      { text: "3 Core Cognitive Games (Color Recall, Word Scramble, Sound Match)", included: true },
      { text: "Up to 5 Autobiographical Memories & Photo Cards", included: true },
      { text: "Manual 1-Tap Emergency SOS Button", included: true },
      { text: "1 Registered Caregiver Contact", included: true },
      { text: "English & Hindi Languages", included: true },
      { text: "Continuous GPS Geofencing with Auto SMS", included: false },
      { text: "Cognitive Trend Insights & Longitudinal Analytics", included: false },
      { text: "Doctor Portal & Telehealth Appointments", included: false },
      { text: "Support for 9 Languages (Worldwide Positioning)", included: false },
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
    monthlyPrice: 199,     // ₹199 / month
    yearlyPrice: 1499,      // ₹1,499 / year
    popular: true,
    features: [
      { text: "All 12 Adaptive Cognitive Games with AI Difficulty Progression", included: true, highlight: true },
      { text: "Unlimited Autobiographical Memory Vault & Audio Stories", included: true, highlight: true },
      { text: "Live GPS Geofencing + Automated Fast2SMS Boundary Alerts", included: true, highlight: true },
      { text: "Instant WhatsApp Location Pin Sharing", included: true },
      { text: "All 9 Languages (English, Hindi, Assamese, Bengali, Khasi, Meitei, etc.)", included: true },
      { text: "Voice-First Natural Language Navigation & Spoken Prompts", included: true },
      { text: "Up to 3 Linked Family Caregiver Accounts", included: true },
      { text: "Cognitive Trend Insights & Regression Analysis", included: false },
      { text: "Doctor Telehealth Portal & Doctor-Ready PDF Summary", included: false },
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
    monthlyPrice: 299,     // ₹299 / month
    yearlyPrice: 2399,      // ₹2,399 / year
    features: [
      { text: "Everything included in the Lite plan", included: true, highlight: true },
      { text: "Cognitive Trend Insights with Longitudinal Regression Slopes", included: true, highlight: true },
      { text: "Explainable Trend Factors & Attribution Insights", included: true, highlight: true },
      { text: "1-Click Downloadable Doctor-Ready PDF Summary", included: true, highlight: true },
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

export const CORE_GAMES: readonly string[] = [
  "Color Recall",
  "Word Scramble",
  "Pattern Recall",
];

export type FeatureKey =
  | "game_core"          // 3 core games: Color Recall, Word Scramble, Pattern Recall
  | "game_advanced"      // 12 adaptive games
  | "reminders_basic"    // Daily routine & baseline reminders
  | "memories_basic"     // up to 5 biographical memories
  | "memories_unlimited" // unlimited audio stories & memory vault
  | "sos_manual"         // 1-tap manual emergency SOS
  | "geofence_sms"       // live GPS boundary & auto Fast2SMS
  | "ai_voice_assistant" // voice navigation & spoken prompts
  | "languages_regional" // regional Indian languages
  | "caregiver_multi"    // multi-caregiver link
  | "clinical_cdr"       // Clinical CDR Risk Engine & Longitudinal Regression
  | "treeshap"           // TreeSHAP Explainable AI diagnostic attribution
  | "clinical_pdf"       // 1-Click Clinical PDF export for neurologists
  | "doctor_portal"      // Doctor Telehealth integration & rooms
  | "burnout_checkin";   // Zarit Caregiver Burnout Scale assessment

export interface FeatureAccessResult {
  allowed: boolean;
  requiredTier: PlanTier;
  featureTitle: string;
  planName: string;
  price: number;
}

export function canAccessFeature(feature: FeatureKey, currentTier: ActiveTier): FeatureAccessResult {
  const meta: Record<FeatureKey, { requiredTier: PlanTier; title: string }> = {
    game_core: { requiredTier: "normal", title: "Core Cognitive Games" },
    game_advanced: { requiredTier: "lite", title: "Full Adaptive Cognitive Games Library" },
    reminders_basic: { requiredTier: "normal", title: "Care Plan Reminders & Routines" },
    memories_basic: { requiredTier: "normal", title: "Life Story Memory Vault (Up to 5 Moments)" },
    memories_unlimited: { requiredTier: "lite", title: "Unlimited Autobiographical Memory Vault & Audio Stories" },
    sos_manual: { requiredTier: "normal", title: "1-Tap Emergency SOS Alert" },
    geofence_sms: { requiredTier: "lite", title: "Continuous GPS Geofencing & Automated SMS" },
    ai_voice_assistant: { requiredTier: "lite", title: "Voice-First AI Assistant Navigation" },
    languages_regional: { requiredTier: "lite", title: "9 Supported Languages" },
    caregiver_multi: { requiredTier: "lite", title: "Multi-Caregiver Family Sync" },
    clinical_cdr: { requiredTier: "pro", title: "Cognitive Trend Insights & Longitudinal Analytics" },
    treeshap: { requiredTier: "pro", title: "Explainable Trend Factors & Insights" },
    clinical_pdf: { requiredTier: "pro", title: "Doctor-Ready PDF Summary" },
    doctor_portal: { requiredTier: "pro", title: "Doctor Telehealth Portal & Consultations" },
    burnout_checkin: { requiredTier: "pro", title: "Zarit Caregiver Burnout Scale Tracking" },
  };

  const item = meta[feature];
  const requiredTier = item.requiredTier;
  const plan = PRICING_PLANS[requiredTier];

  if (currentTier === "none") {
    return {
      allowed: false,
      requiredTier,
      featureTitle: item.title,
      planName: plan.name,
      price: plan.monthlyPrice,
    };
  }

  if (currentTier === "pro") {
    return {
      allowed: true,
      requiredTier,
      featureTitle: item.title,
      planName: plan.name,
      price: plan.monthlyPrice,
    };
  }

  if (currentTier === "lite") {
    const isProOnly = requiredTier === "pro";
    return {
      allowed: !isProOnly,
      requiredTier,
      featureTitle: item.title,
      planName: plan.name,
      price: plan.monthlyPrice,
    };
  }

  if (currentTier === "normal") {
    const isNormal = requiredTier === "normal";
    return {
      allowed: isNormal,
      requiredTier,
      featureTitle: item.title,
      planName: plan.name,
      price: plan.monthlyPrice,
    };
  }

  return {
    allowed: false,
    requiredTier,
    featureTitle: item.title,
    planName: plan.name,
    price: plan.monthlyPrice,
  };
}

export function isGameAllowed(gameName: string, tier: ActiveTier): FeatureAccessResult {
  const isCore = CORE_GAMES.some((c) => c.toLowerCase() === gameName.trim().toLowerCase());
  const feature: FeatureKey = isCore ? "game_core" : "game_advanced";
  return canAccessFeature(feature, tier);
}

export interface UserSubscription {
  tier: PlanTier;
  interval: BillingInterval;
  expiresAt: string;
}

export const SUBSCRIPTION_STORAGE_KEY = "neurovia_subscription";

export function getStoredSubscription(): UserSubscription | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(SUBSCRIPTION_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as UserSubscription;
    if (!parsed || !parsed.tier || !PRICING_PLANS[parsed.tier]) return null;
    if (parsed.expiresAt) {
      const expiresMs = Date.parse(parsed.expiresAt);
      if (!Number.isNaN(expiresMs) && expiresMs <= Date.now()) {
        localStorage.removeItem(SUBSCRIPTION_STORAGE_KEY);
        return null;
      }
    }
    return parsed;
  } catch {
    return null;
  }
}

export function getStoredActiveTier(): ActiveTier {
  const sub = getStoredSubscription();
  return sub ? sub.tier : "none";
}

export function saveStoredSubscription(sub: UserSubscription): void {
  if (typeof window === "undefined") return;
  localStorage.setItem(SUBSCRIPTION_STORAGE_KEY, JSON.stringify(sub));
}

export function clearStoredSubscription(): void {
  if (typeof window === "undefined") return;
  localStorage.removeItem(SUBSCRIPTION_STORAGE_KEY);
}

export function getPrice(planId: PlanTier, interval: BillingInterval): number {
  const plan = PRICING_PLANS[planId];
  return interval === "yearly" ? plan.yearlyPrice : plan.monthlyPrice;
}

export function getPlanFeatures(tier: ActiveTier) {
  if (tier === "none") {
    return {
      maxMemories: 0,
      maxCaregiverAccounts: 0,
      geofenceAlerts: false,
      smsAlerts: false,
      doctorPortal: false,
      clinicalRiskEngine: false,
      clinicalPdfReports: false,
      explainableAI: false,
    };
  }
  const plan = PRICING_PLANS[tier];
  return {
    maxMemories: plan.limits.memoryLimit === "unlimited" ? Infinity : plan.limits.memoryLimit,
    maxCaregiverAccounts: plan.limits.caregiversAllowed === 999 || plan.limits.caregiversAllowed > 10 ? Infinity : plan.limits.caregiversAllowed,
    geofenceAlerts: plan.limits.geofenceAlerts,
    smsAlerts: plan.limits.smsAlerts,
    doctorPortal: plan.limits.doctorPortal,
    clinicalRiskEngine: tier === "pro",
    clinicalPdfReports: plan.limits.clinicalPdfReports,
    explainableAI: plan.limits.treeShapExplainability,
  };
}

export function formatINR(amount: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount);
}
