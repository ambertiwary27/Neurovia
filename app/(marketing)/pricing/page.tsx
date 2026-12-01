"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  PRICING_PLANS,
  BillingInterval,
  PlanTier,
  UserSubscription,
  getPrice,
  formatINR,
  getStoredSubscription,
  saveStoredSubscription,
} from "@/lib/pricing";
import { supabase } from "@/lib/supabase";
import { useTranslation } from "@/lib/i18n";
import { CheckIcon, ArrowRightIcon } from "@/components/marketing/icons";
import { ArrowLeft, CheckCircle2, Loader2, ShieldCheck, Sparkles } from "lucide-react";

const PENDING_VERIFICATION_KEY = "neurovia_pending_verification";

interface RazorpayResponse {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
}

interface RazorpayFailureEvent {
  error: {
    code: string;
    description: string;
    source: string;
    step: string;
    reason: string;
  };
}

interface RazorpayOptions {
  key: string;
  amount: number;
  currency: string;
  name: string;
  description: string;
  order_id: string;
  handler: (response: RazorpayResponse) => void | Promise<void>;
  theme?: {
    color?: string;
  };
}

interface RazorpayInstance {
  new (options: RazorpayOptions): {
    open: () => void;
    on: (event: string, callback: (response: RazorpayFailureEvent) => void) => void;
  };
}

interface PendingVerificationPayload {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
  planId: PlanTier;
  interval: BillingInterval;
}

declare global {
  interface Window {
    Razorpay?: RazorpayInstance;
  }
}

const comparisonFeatures = [
  {
    name: "Cognitive Memory & Word Games",
    normal: "3 Core games",
    lite: "All 12 adaptive games",
    pro: "All 12 adaptive games",
  },
  {
    name: "Adaptive Difficulty Tuning",
    normal: "Standard baseline",
    lite: "50 Dynamic levels",
    pro: "50 Dynamic levels",
  },
  {
    name: "Family Vault (Photos & Voice)",
    normal: "5 Photo cards",
    lite: "Unlimited uploads & audio",
    pro: "Unlimited uploads & audio",
  },
  {
    name: "Location Safety Zone & Alerts",
    normal: "Manual SOS only",
    lite: "Automated SMS & WhatsApp",
    pro: "Automated SMS & WhatsApp",
  },
  {
    name: "Spoken Voice Prompts & Languages",
    normal: "English & Hindi",
    lite: "9 Supported languages",
    pro: "9 Supported languages",
  },
  {
    name: "Care Circle Access",
    normal: "Up to 2 caregivers",
    lite: "Up to 3 caregivers",
    pro: "Unlimited family + verified clinicians",
  },
  {
    name: "Clinical CDR Trajectory Engine",
    normal: "—",
    lite: "—",
    pro: "Included",
  },
  {
    name: "Explainable Trend Factors",
    normal: "—",
    lite: "—",
    pro: "Included",
  },
  {
    name: "Doctor-Ready PDF Summaries",
    normal: "—",
    lite: "—",
    pro: "1-Click PDF export",
  },
  {
    name: "Caregiver Burnout Check-ins",
    normal: "—",
    lite: "—",
    pro: "Monthly wellness assessments",
  },
  {
    name: "Support Channel",
    normal: "Community FAQ",
    lite: "Standard email assistance",
    pro: "Priority response from care specialists",
  },
];

const faqs = [
  {
    q: "Can I try Neurovia before paying?",
    a: "Yes. Basic memory tools, simple reminders, and manual SOS are accessible for all registered families under the Normal tier (₹1). You can upgrade to Lite or Pro whenever you need adaptive games, automated boundary alerts, or clinical summaries.",
  },
  {
    q: "How does the annual billing discount work?",
    a: "When you select annual billing, you pay for the entire year upfront at a discounted rate (e.g. ₹3/year for Lite instead of ₹2/month, or ₹4/year for Pro instead of ₹3/month).",
  },
  {
    q: "Where does my payment go?",
    a: "All payments are processed securely through Razorpay and settled directly into the platform's registered Indian bank account via NEFT/IMPS settlement.",
  },
  {
    q: "Which payment methods are supported?",
    a: "We accept all major Indian payment methods: UPI (Google Pay, PhonePe, Paytm, BHIM), Indian RuPay/Visa/MasterCard Debit & Credit cards, and NetBanking across 50+ banks.",
  },
  {
    q: "Why is the Normal tier ₹1?",
    a: "The ₹1 nominal token fee verifies the digital identity of the registered care account, preventing automated spam bots while keeping essential cognitive exercises accessible to every family.",
  },
  {
    q: "Can I cancel or change plans anytime?",
    a: "Yes. You can cancel anytime directly from your dashboard or switch between Monthly and Yearly billing. Your existing memory records and gameplay logs are never deleted upon tier change.",
  },
  {
    q: "Can other family members use the app without paying separately?",
    a: "Yes. Subscriptions apply to the family care circle. Once one caregiver subscribes, all linked family members and the person with memory loss access the covered features without extra charges.",
  },
  {
    q: "How do cancellations and refunds work?",
    a: "You can cancel anytime directly from your dashboard. We offer a full 14-day refund on initial subscriptions with no complicated questions.",
  },
];

const loadRazorpay = (): Promise<boolean> => {
  return new Promise((resolve) => {
    if (typeof window === "undefined") return resolve(false);
    if (window.Razorpay) return resolve(true);
    const existing = document.getElementById("razorpay-checkout-script");
    if (existing) {
      existing.addEventListener("load", () => resolve(true));
      existing.addEventListener("error", () => resolve(false));
      return;
    }
    const script = document.createElement("script");
    script.id = "razorpay-checkout-script";
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.async = true;
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
};

async function getValidAuthHeaders(forceRefresh = false): Promise<{
  headers: Record<string, string>;
  token: string | null;
}> {
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  try {
    let {
      data: { session },
    } = await supabase.auth.getSession();

    const needsRefresh =
      forceRefresh ||
      !session ||
      (typeof session.expires_at === "number" &&
        session.expires_at * 1000 < Date.now() + 60_000);

    if (needsRefresh) {
      const { data: refreshed } = await supabase.auth.refreshSession();
      if (refreshed?.session) {
        session = refreshed.session;
      }
    }

    if (session?.access_token) {
      headers.Authorization = `Bearer ${session.access_token}`;
      return { headers, token: session.access_token };
    }
  } catch {
    // Fallback cleanly to HTTP cookies
  }
  return { headers, token: null };
}

export default function PricingPage() {
  const router = useRouter();
  const { dict, formatDate, translateError, formatCurrencyINR } = useTranslation();
  const p = dict.pricing;
  const planCopy: Record<
    PlanTier,
    { name: string; badge: string; tagline: string; cta: string; features: string[] }
  > = {
    normal: {
      name: p.normalName,
      badge: p.normalSubtitle,
      tagline: p.normalTagline,
      cta: p.normalCta,
      features: p.normalFeatures,
    },
    lite: {
      name: p.liteName,
      badge: p.liteSubtitle,
      tagline: p.liteTagline,
      cta: p.liteCta,
      features: p.liteFeatures,
    },
    pro: {
      name: p.proName,
      badge: p.proSubtitle,
      tagline: p.proTagline,
      cta: p.proCta,
      features: p.proFeatures,
    },
  };
  const [interval, setInterval] = useState<BillingInterval>("monthly");
  const [loadingPlan, setLoadingPlan] = useState<PlanTier | null>(null);
  const [verifying, setVerifying] = useState(false);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [checkoutError, setCheckoutError] = useState<string | null>(null);
  const [simulatedModal, setSimulatedModal] = useState<{
    planId: PlanTier;
    interval: BillingInterval;
    amount: number;
    orderId: string;
  } | null>(null);
  const [activeSubscription, setActiveSubscription] = useState<{
    tier: PlanTier;
    interval: BillingInterval;
    expiresAt?: string;
    sharedViaCareCircle?: boolean;
  } | null>(null);
  const [successNotice, setSuccessNotice] = useState<string | null>(null);
  const redirectTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (redirectTimerRef.current) clearTimeout(redirectTimerRef.current);
    };
  }, []);

  const redirectToAuthForPricing = useCallback(
    (planId?: PlanTier, targetInterval: BillingInterval = interval) => {
      const qs = new URLSearchParams();
      if (planId) qs.set("plan", planId);
      if (targetInterval) qs.set("interval", targetInterval);
      const pricingReturn = `/pricing${qs.toString() ? `?${qs.toString()}` : ""}`;
      router.push(`/auth?redirect=${encodeURIComponent(pricingReturn)}`);
    },
    [interval, router]
  );

  const verifyPayment = useCallback(
    async (payload: PendingVerificationPayload) => {
      setVerifying(true);
      setCheckoutError(null);

      try {
        let { headers } = await getValidAuthHeaders();
        let res = await fetch("/api/subscription/verify", {
          method: "POST",
          headers,
          credentials: "include",
          body: JSON.stringify(payload),
        });

        // If short-lived JWT expired during UPI/bank checkout, refresh and retry immediately
        if (res.status === 401) {
          const refreshed = await getValidAuthHeaders(true);
          headers = refreshed.headers;
          if (refreshed.token) {
            res = await fetch("/api/subscription/verify", {
              method: "POST",
              headers,
              credentials: "include",
              body: JSON.stringify(payload),
            });
          }
        }

        if (res.status === 401) {
          // Preserve payment verification details across login so payment is never lost
          if (typeof window !== "undefined") {
            sessionStorage.setItem(PENDING_VERIFICATION_KEY, JSON.stringify(payload));
          }
          redirectToAuthForPricing(payload.planId, payload.interval);
          return;
        }

        const data = await res.json();
        if (data.verified) {
          if (typeof window !== "undefined") {
            sessionStorage.removeItem(PENDING_VERIFICATION_KEY);
          }

          const tier = (data.planId || payload.planId) as PlanTier;
          const billingInterval = (data.interval || payload.interval) as BillingInterval;
          const expiresAt =
            data.expiresAt ||
            new Date(
              Date.now() + (billingInterval === "yearly" ? 365 : 30) * 86400000
            ).toISOString();

          const sub: UserSubscription = {
            tier,
            interval: billingInterval,
            expiresAt,
          };

          saveStoredSubscription(sub);
          window.dispatchEvent(new Event("storage"));
          setActiveSubscription(sub);
          setIsAuthenticated(true);
          setSimulatedModal(null);

          setSuccessNotice(
            `${planCopy[tier].name} (${billingInterval === "yearly" ? p.yearly : p.monthly}) — ${p.activeOnAccount}`
          );

          if (redirectTimerRef.current) clearTimeout(redirectTimerRef.current);
          redirectTimerRef.current = setTimeout(() => {
            router.push("/dashboard?subscription=activated");
          }, 1500);
        } else {
          setCheckoutError(data.error ? translateError(data.error) : p.errVerifyFailed);
        }
      } catch (err: unknown) {
        const msg = err instanceof Error ? translateError(err.message) : p.errVerifyFailed;
        setCheckoutError(msg);
      } finally {
        setVerifying(false);
      }
    },
    [p.activeOnAccount, p.errVerifyFailed, p.monthly, p.yearly, planCopy, redirectToAuthForPricing, router, translateError]
  );

  // Sync URL query params, auth session, server subscription status & resume interrupted verifications
  useEffect(() => {
    let active = true;

    const stored = getStoredSubscription();
    if (stored) {
      setActiveSubscription(stored);
    }

    const params = new URLSearchParams(window.location.search);
    const intervalParam = params.get("interval");
    if (intervalParam === "yearly" || intervalParam === "monthly") {
      setInterval(intervalParam);
    } else if (stored?.interval) {
      setInterval(stored.interval);
    }

    const syncPricingState = async () => {
      const { headers, token } = await getValidAuthHeaders();
      if (!active) return;

      if (token) {
        setIsAuthenticated(true);
      }

      try {
        const res = await fetch("/api/subscription/status", {
          headers,
          credentials: "include",
          cache: "no-store",
        });
        if (!active) return;

        if (res.ok) {
          const data = await res.json();
          setIsAuthenticated(true);
          if (data.subscription) {
            const sub: UserSubscription = {
              tier: data.subscription.tier,
              interval: data.subscription.interval,
              expiresAt: data.subscription.expiresAt,
            };
            saveStoredSubscription(sub);
            setActiveSubscription({
              ...sub,
              sharedViaCareCircle: data.subscription.sharedViaCareCircle,
            });
            if (intervalParam !== "yearly" && intervalParam !== "monthly") {
              setInterval(sub.interval);
            }
          }

          // Finish any verification that was deferred during an unexpected logout
          if (typeof window !== "undefined") {
            const rawPending = sessionStorage.getItem(PENDING_VERIFICATION_KEY);
            if (rawPending) {
              try {
                const pending = JSON.parse(rawPending) as PendingVerificationPayload;
                sessionStorage.removeItem(PENDING_VERIFICATION_KEY);
                await verifyPayment(pending);
              } catch {
                sessionStorage.removeItem(PENDING_VERIFICATION_KEY);
              }
            }
          }
        }
      } catch {
        // Non-blocking status sync
      }
    };

    void syncPricingState();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!active) return;
      setIsAuthenticated(Boolean(session));
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, [verifyPayment]);

  const handleSubscribe = async (planId: PlanTier) => {
    setLoadingPlan(planId);
    setSuccessNotice(null);
    setCheckoutError(null);

    try {
      const auth = await getValidAuthHeaders();
      let headers = auth.headers;
      const token = auth.token;
      if (!token) {
        redirectToAuthForPricing(planId, interval);
        return;
      }

      // Ensure Razorpay SDK is loaded
      await loadRazorpay();

      let res = await fetch("/api/subscription/create-order", {
        method: "POST",
        headers,
        credentials: "include",
        body: JSON.stringify({ planId, interval }),
      });

      if (res.status === 401) {
        const refreshed = await getValidAuthHeaders(true);
        if (refreshed.token) {
          headers = refreshed.headers;
          res = await fetch("/api/subscription/create-order", {
            method: "POST",
            headers,
            credentials: "include",
            body: JSON.stringify({ planId, interval }),
          });
        }
      }

      if (res.status === 401) {
        redirectToAuthForPricing(planId, interval);
        return;
      }

      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error ? translateError(err.error) : p.errInitOrder);
      }

      const orderData = await res.json();

      if (orderData.isSimulated || orderData.simulated || !window.Razorpay) {
        setSimulatedModal({
          planId,
          interval,
          amount: Math.round(orderData.amount / 100), // convert paise to rupees for display
          orderId: orderData.orderId,
        });
        return;
      }

      const options: RazorpayOptions = {
        key: orderData.keyId,
        amount: orderData.amount,
        currency: orderData.currency,
        name: dict.common.appName,
        description: `${planCopy[planId].name} (${interval === "yearly" ? p.yearly : p.monthly})`,
        order_id: orderData.orderId,
        handler: async function (response: RazorpayResponse) {
          await verifyPayment({
            razorpay_order_id: response.razorpay_order_id,
            razorpay_payment_id: response.razorpay_payment_id,
            razorpay_signature: response.razorpay_signature,
            planId,
            interval,
          });
        },
        theme: {
          color: "#0099FF",
        },
      };

      const rzp = new window.Razorpay(options);
      rzp.on("payment.failed", function (response: RazorpayFailureEvent) {
        setCheckoutError(`${p.errCheckoutFailed} ${translateError(response.error.description)}`);
      });
      rzp.open();
    } catch (e: unknown) {
      const msg = e instanceof Error ? translateError(e.message) : p.errUnexpected;
      setCheckoutError(msg);
    } finally {
      setLoadingPlan(null);
    }
  };

  const plansToDisplay: PlanTier[] = ["lite", "pro"];

  return (
    <div className="space-y-16 sm:space-y-24 pb-28">
      {/* Page Title & Intro */}
      <section className="pt-12 sm:pt-20 max-w-[1240px] mx-auto px-4 sm:px-8">
        {(isAuthenticated || Boolean(activeSubscription)) && (
          <div className="mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-2xl bg-sky-50 border border-sky-200/80 text-sm">
            <div className="flex items-center gap-2.5 text-ink font-semibold">
              {activeSubscription ? (
                <>
                  <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                  <span>
                    {p.currentPlanPrefix}:{" "}
                    <strong>
                      {planCopy[activeSubscription.tier].name} (
                      {activeSubscription.interval === "yearly" ? p.yearly : p.monthly})
                    </strong>
                    {activeSubscription.expiresAt
                      ? ` · ${dict.settings.validUntilLabel} ${formatDate(activeSubscription.expiresAt, { day: "numeric", month: "short", year: "numeric" })}`
                      : ""}
                  </span>
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4 text-sky shrink-0" />
                  <span>{p.chooseBelowActivate}</span>
                </>
              )}
            </div>
            <Link
              href="/dashboard"
              className="inline-flex items-center gap-1.5 font-bold text-ink bg-white hover:bg-slate-50 border border-[var(--card-border)] rounded-xl px-4 py-2 min-h-[44px] self-start sm:self-auto shrink-0 transition"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>{dict.marketing.header.dashboard}</span>
            </Link>
          </div>
        )}

        <div className="max-w-3xl space-y-4">
          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-ink uppercase tracking-wider bg-slate-100 px-3.5 py-1.5 rounded-full border border-[var(--card-border)]">
            <span className="w-2 h-2 rounded-full bg-sky" />
            {p.badge}
          </span>
          <h1 className="text-3xl sm:text-5xl font-bold text-ink leading-[1.15] tracking-tight">
            {p.pageTitle}
          </h1>
          <p className="text-lg sm:text-xl text-ink-soft leading-relaxed max-w-[62ch]">
            {p.pageSubtitle}
          </p>
        </div>

        {/* Interval Selector */}
        <div className="pt-8 flex items-center gap-3">
          <div className="inline-flex rounded-2xl border border-[var(--card-border)] bg-white p-1.5 shadow-xs">
            <button
              type="button"
              onClick={() => setInterval("monthly")}
              className={`min-h-[48px] px-5 py-2.5 text-sm font-bold rounded-xl transition-all cursor-pointer inline-flex items-center justify-center ${
                interval === "monthly"
                  ? "bg-ink text-white shadow-xs"
                  : "text-ink-soft hover:text-ink"
              }`}
            >
              {p.monthly}
            </button>
            <button
              type="button"
              onClick={() => setInterval("yearly")}
              className={`min-h-[48px] px-5 py-2.5 text-sm font-bold rounded-xl transition-all cursor-pointer inline-flex items-center justify-center ${
                interval === "yearly"
                  ? "bg-ink text-white shadow-xs"
                  : "text-ink-soft hover:text-ink"
              }`}
            >
              {p.yearly}
              <span
                className={`ml-1.5 text-xs font-bold px-2 py-0.5 rounded-full ${
                  interval === "yearly"
                    ? "text-emerald-300 bg-white/10"
                    : "text-ink bg-slate-100"
                }`}
              >
                {p.saveBadge}
              </span>
            </button>
          </div>
        </div>

        {verifying && (
          <div className="mt-6 p-4 rounded-2xl bg-sky-50 border border-sky-200 text-ink text-sm font-semibold flex items-center gap-2.5">
            <Loader2 className="w-4 h-4 animate-spin text-sky shrink-0" />
            <span>{p.verifyPaymentNote}</span>
          </div>
        )}

        {checkoutError && (
          <div className="mt-6 p-4 rounded-2xl bg-red-50 border border-red-200 text-red-900 text-sm font-semibold">
            {checkoutError}
          </div>
        )}

        {successNotice && (
          <div className="mt-6 p-5 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-950 text-sm font-semibold flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
              <span>{successNotice}</span>
            </div>
            <Link
              href="/dashboard?subscription=activated"
              className="marketing-btn-primary shrink-0 text-center"
            >
              {dict.marketing.header.dashboard} →
            </Link>
          </div>
        )}
      </section>

      {/* Plan Cards */}
      <section className="max-w-[1240px] mx-auto px-4 sm:px-8 space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 max-w-4xl">
          {plansToDisplay.map((planId) => {
            const localizedPlan = planCopy[planId];
            const price = getPrice(planId, interval);
            const isLite = planId === "lite";
            const isCurrent =
              activeSubscription?.tier === planId &&
              activeSubscription?.interval === interval;

            return (
              <div
                key={planId}
                className={`p-8 sm:p-10 rounded-3xl border transition-all duration-300 ${
                  isLite
                    ? "bg-gradient-to-b from-white via-white to-sky-50 border-2 border-sky ring-4 ring-sky/10 shadow-xl shadow-sky/10"
                    : "bg-white border-[var(--card-border)] hover:border-slate-300 shadow-sm hover:shadow-md"
                } flex flex-col justify-between space-y-8`}
              >
                <div className="space-y-5">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                    <div>
                      <h2 className="text-2xl sm:text-3xl font-bold text-ink">
                        {localizedPlan.name}
                      </h2>
                      <p className="text-xs text-ink-soft mt-1">{localizedPlan.badge}</p>
                    </div>
                    {isLite ? (
                      <span className="text-xs font-bold uppercase tracking-wider text-ink bg-slate-100 px-3 py-1 rounded-full border border-[var(--card-border)] flex items-center gap-1.5 self-start sm:self-auto shrink-0">
                        <span className="w-2 h-2 rounded-full bg-sky" />
                        {p.recommendedBadge}
                      </span>
                    ) : null}
                  </div>

                  <div className="pt-2">
                    <span className="text-4xl font-extrabold text-ink tabular-nums">
                      {formatCurrencyINR(price)}
                    </span>
                    <span className="text-sm text-ink-soft ml-2 font-medium">
                      {interval === "yearly" ? p.perYear : p.perMonth}
                    </span>
                  </div>

                  <p className="text-sm text-ink-soft leading-relaxed border-t border-[var(--card-border)] pt-4">
                    {localizedPlan.tagline}
                  </p>

                  <ul className="space-y-3 pt-2 text-sm text-ink">
                    {localizedPlan.features.map((feature, fIdx) => (
                      <li key={fIdx} className="flex items-start gap-2.5">
                        <span className="text-sky shrink-0 mt-0.5">
                          <CheckIcon />
                        </span>
                        <span>{feature}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="pt-4 border-t border-[var(--card-border)] space-y-2.5">
                  {isCurrent ? (
                    <div className="space-y-2.5">
                      <div className="text-center py-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm font-bold">
                        {p.activeOnAccount}
                      </div>
                      <Link
                        href="/dashboard"
                        className="marketing-btn-primary w-full text-center block"
                      >
                        {dict.marketing.header.dashboard} →
                      </Link>
                    </div>
                  ) : (
                    <button
                      type="button"
                      disabled={loadingPlan === planId || verifying}
                      onClick={() => handleSubscribe(planId)}
                      className={
                        isLite
                          ? "marketing-btn-primary w-full text-center"
                          : "marketing-btn-outline w-full text-center"
                      }
                    >
                      {loadingPlan === planId
                        ? p.openingGateway
                        : verifying
                          ? dict.common.loading
                          : localizedPlan.cta}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Starter Normal Plan Option */}
        <div className="max-w-4xl p-6 rounded-2xl bg-white dark:bg-slate-900 border border-[var(--card-border)] dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-xs">
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-lg font-bold text-ink dark:text-slate-100">{planCopy.normal.name}</h3>
              <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-ink dark:text-slate-200 border border-[var(--card-border)] dark:border-slate-700 tabular-nums">
                {formatCurrencyINR(getPrice("normal", interval))} {interval === "yearly" ? p.perYear : p.perMonth}
              </span>
            </div>
            <p className="text-sm text-ink-soft dark:text-slate-400 mt-1">
              {planCopy.normal.tagline}
            </p>
          </div>
          {activeSubscription?.tier === "normal" ? (
            <Link href="/dashboard" className="marketing-btn-primary shrink-0 text-center">
              {p.currentBadge} · {dict.marketing.header.dashboard}
            </Link>
          ) : (
            <button
              type="button"
              disabled={loadingPlan === "normal" || verifying}
              onClick={() => handleSubscribe("normal")}
              className="marketing-btn-outline shrink-0 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              {loadingPlan === "normal" ? p.openingGateway : planCopy.normal.cta}
            </button>
          )}
        </div>
      </section>

      {/* Feature Comparison Table */}
      <section className="max-w-[1240px] mx-auto px-4 sm:px-8">
        <div className="border-t border-[var(--card-border)] dark:border-slate-800 pt-16 sm:pt-20">
          <div className="max-w-2xl space-y-4 mb-10">
            <h2 className="text-2xl sm:text-3xl font-bold text-ink dark:text-slate-100 tracking-tight">
              {p.compareTitle}
            </h2>
            <p className="text-base text-ink-soft dark:text-slate-400 leading-relaxed">
              {p.compareSubtitle}
            </p>
          </div>

          <div className="overflow-x-auto touch-pan-x [-webkit-overflow-scrolling:touch]">
            <table className="w-full text-left border-collapse border border-[var(--card-border)] dark:border-slate-800 bg-white dark:bg-slate-900 rounded-2xl overflow-hidden shadow-xs">
              <thead>
                <tr className="border-b border-[var(--card-border)] dark:border-slate-800 bg-gradient-to-r from-sky-50 to-white dark:from-slate-800/80 dark:to-slate-900 text-sm">
                  <th className="p-4 sm:p-5 font-bold text-ink dark:text-slate-100 min-w-[240px]">{p.colFeature}</th>
                  <th className="p-4 sm:p-5 font-bold text-ink dark:text-slate-100 min-w-[140px] text-center">{planCopy.normal.name} ({formatINR(getPrice("normal", interval))})</th>
                  <th className="p-4 sm:p-5 font-bold text-ink dark:text-slate-100 min-w-[170px] text-center bg-sky-50/60 dark:bg-sky-950/40 rounded-t-xl">
                    <span className="inline-flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-sky" />
                      {planCopy.lite.name} ({formatINR(getPrice("lite", interval))})
                    </span>
                  </th>
                  <th className="p-4 sm:p-5 font-bold text-ink dark:text-slate-100 min-w-[170px] text-center bg-sky-100/40 dark:bg-sky-900/30 rounded-t-xl">
                    {planCopy.pro.name} ({formatINR(getPrice("pro", interval))})
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-sm text-ink dark:text-slate-200">
                {p.comparisonRows.map((row, idx) => (
                  <tr key={idx} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/50 transition-colors">
                    <td className="p-4 sm:p-5 font-medium">{row.name}</td>
                    <td className="p-4 sm:p-5 text-ink-soft dark:text-slate-400 text-center">{row.normal}</td>
                    <td className="p-4 sm:p-5 text-ink dark:text-slate-200 font-semibold text-center bg-sky-50/30 dark:bg-sky-950/20">{row.lite}</td>
                    <td className="p-4 sm:p-5 text-ink dark:text-slate-200 font-semibold text-center bg-sky-100/20 dark:bg-sky-900/20">{row.pro}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* FAQs */}
      <section className="max-w-[1240px] mx-auto px-4 sm:px-8">
        <div className="border-t border-[var(--card-border)] dark:border-slate-800 pt-16 sm:pt-20">
          <div className="max-w-2xl space-y-4 mb-10">
            <h2 className="text-2xl sm:text-3xl font-bold text-ink dark:text-slate-100 tracking-tight">
              {p.faqTitle}
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 sm:gap-8 max-w-4xl">
            {p.faqs.map((faq, idx) => (
              <div
                key={idx}
                className="p-6 sm:p-8 rounded-2xl bg-white dark:bg-slate-900 border border-[var(--card-border)] dark:border-slate-800 space-y-2.5 shadow-xs hover:border-sky-200 dark:hover:border-sky-700 transition-colors"
              >
                <h3 className="font-bold text-lg text-ink dark:text-slate-100">
                  {faq.q}
                </h3>
                <p className="text-sm text-ink-soft dark:text-slate-400 leading-relaxed">
                  {faq.a}
                </p>
              </div>
            ))}
          </div>

          <div className="pt-8 text-sm text-ink-soft flex flex-wrap gap-2 items-center">
            <Link href="/refund-policy" className="text-ink underline font-bold hover:text-accent">
              {dict.marketing.footer.refundLink}
            </Link>
            <span>·</span>
            <Link href="/contact" className="text-ink underline font-bold hover:text-accent">
              {dict.marketing.footer.contactLink}
            </Link>
          </div>

          {/* Security & Compliance Banner */}
          <div className="mt-8 p-6 sm:p-8 rounded-3xl bg-surface border border-line shadow-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <div className="w-12 h-12 rounded-2xl bg-sky-50 text-sky flex items-center justify-center shrink-0 border border-sky-100">
                <ShieldCheck className="w-6 h-6" />
              </div>
              <div>
                <strong className="text-ink block font-bold text-base">{dict.loading.privateEncrypted}</strong>
                <span className="text-sm text-ink-soft">
                  {p.securityNote}
                </span>
              </div>
            </div>
            <Link
              href="/overview"
              className="text-accent hover:text-accent-hover font-bold text-sm flex items-center gap-1.5 shrink-0 min-h-[48px]"
            >
              <span>{dict.marketing.overview.badge}</span>
              <ArrowRightIcon />
            </Link>
          </div>
        </div>
      </section>

      {/* Simulated Dev Payment Modal */}
      {simulatedModal && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div className="bg-white border border-[var(--card-border)] rounded-3xl max-w-md w-full p-8 shadow-2xl space-y-6 animate-fadeIn">
            <div className="space-y-2">
              <span className="text-xs font-bold uppercase tracking-wider text-ink bg-slate-100 px-2.5 py-1 rounded-full border border-[var(--card-border)]">
                {p.modalEyebrow}
              </span>
              <h3 className="text-2xl font-bold text-ink mt-2">
                {p.modalTitle}
              </h3>
              <p className="text-sm text-ink-soft">
                {p.securityNote}
              </p>
            </div>

            <div className="p-4 rounded-2xl bg-slate-50 border border-[var(--card-border)] text-sm space-y-1.5">
              <div className="flex justify-between">
                <span className="text-ink-soft">{dict.drawer.carePlan}:</span>
                <span className="font-bold text-ink">{planCopy[simulatedModal.planId].name}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-ink-soft">{dict.settings.billingCycleLabel}:</span>
                <span className="font-bold text-ink capitalize">{simulatedModal.interval === "yearly" ? p.yearly : p.monthly}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-ink-soft">{dict.common.status}:</span>
                <span className="font-bold text-ink">{formatCurrencyINR(simulatedModal.amount)}</span>
              </div>
            </div>

            <div className="flex gap-3">
              <button
                type="button"
                onClick={() =>
                  verifyPayment({
                    razorpay_order_id: simulatedModal.orderId,
                    razorpay_payment_id: "pay_sim_" + Date.now(),
                    razorpay_signature: "simulated_signature",
                    planId: simulatedModal.planId,
                    interval: simulatedModal.interval,
                  })
                }
                className="marketing-btn-primary flex-1"
              >
                {dict.common.confirm}
              </button>
              <button
                type="button"
                onClick={() => setSimulatedModal(null)}
                className="marketing-btn-outline"
              >
                {dict.common.cancel}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
