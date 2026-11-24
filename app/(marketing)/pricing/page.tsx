"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  PRICING_PLANS,
  BillingInterval,
  PlanTier,
  getPrice,
  formatINR,
} from "@/lib/pricing";
import { CheckIcon, ArrowRightIcon } from "@/components/marketing/icons";
import { ShieldCheck } from "lucide-react";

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
    lite: "Up to 5 caregivers",
    pro: "Unlimited family + verified clinicians",
  },
  {
    name: "Clinical CDR Trajectory Engine",
    normal: "—",
    lite: "—",
    pro: "Included",
  },
  {
    name: "TreeSHAP Explainable Diagnostics",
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

export default function PricingPage() {
  const router = useRouter();
  const [interval, setInterval] = useState<BillingInterval>("monthly");
  const [loadingPlan, setLoadingPlan] = useState<PlanTier | null>(null);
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
  } | null>(null);
  const [successNotice, setSuccessNotice] = useState<string | null>(null);

  const handleSubscribe = async (planId: PlanTier) => {
    setLoadingPlan(planId);
    setSuccessNotice(null);

    try {
      // Ensure Razorpay SDK is loaded
      await loadRazorpay();

      const res = await fetch("/api/subscription/create-order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ planId, interval }),
      });

      if (res.status === 401) {
        router.push(`/auth?redirect=/pricing&plan=${planId}`);
        return;
      }

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || "Failed to create subscription order.");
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
        name: "Neurovia Care",
        description: `${PRICING_PLANS[planId].name} Plan (${interval === "yearly" ? "Yearly" : "Monthly"})`,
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
        alert(`Payment could not be completed: ${response.error.description}`);
      });
      rzp.open();
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : "Error initiating subscription";
      alert("Error initiating subscription: " + msg);
    } finally {
      setLoadingPlan(null);
    }
  };

  const verifyPayment = async (payload: {
    razorpay_order_id: string;
    razorpay_payment_id: string;
    razorpay_signature: string;
    planId: PlanTier;
    interval: BillingInterval;
  }) => {
    try {
      const res = await fetch("/api/subscription/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (res.status === 401) {
        router.push("/auth");
        return;
      }

      const data = await res.json();
      if (data.verified) {
        setActiveSubscription({
          tier: payload.planId,
          interval: payload.interval,
          expiresAt: data.expiresAt,
        });
        setSuccessNotice(
          `Subscription active: ${PRICING_PLANS[payload.planId as PlanTier].name} plan confirmed.`
        );
        setSimulatedModal(null);
      } else {
        alert(data.error || "Payment verification failed.");
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Verification error";
      alert("Verification error: " + msg);
    }
  };

  const plansToDisplay: PlanTier[] = ["lite", "pro"];

  return (
    <div className="space-y-16 sm:space-y-24 pb-28">
      {/* Page Title & Intro */}
      <section className="pt-12 sm:pt-20 max-w-[1240px] mx-auto px-4 sm:px-8">
        <div className="max-w-3xl space-y-4">
          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-ink uppercase tracking-wider bg-slate-100 px-3.5 py-1.5 rounded-full border border-slate-200">
            <span className="w-2 h-2 rounded-full bg-sky" />
            Subscription & Pricing
          </span>
          <h1 className="text-3xl sm:text-5xl font-bold text-ink leading-[1.15] tracking-tight">
            Clear, honest pricing for families.
          </h1>
          <p className="text-lg sm:text-xl text-ink-soft leading-relaxed max-w-[62ch]">
            Every plan includes our core safety and memory tools. Choose Lite for complete daily family care, or Pro when you need clinical summaries for your doctor.
          </p>
        </div>

        {/* Interval Selector */}
        <div className="pt-8 flex items-center gap-3">
          <div className="inline-flex rounded-2xl border border-slate-200 bg-white p-1.5 shadow-xs">
            <button
              type="button"
              onClick={() => setInterval("monthly")}
              className={`min-h-[48px] px-5 py-2.5 text-sm font-bold rounded-xl transition-all cursor-pointer inline-flex items-center justify-center ${
                interval === "monthly"
                  ? "bg-ink text-white shadow-xs"
                  : "text-ink-soft hover:text-ink"
              }`}
            >
              Billed monthly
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
              Billed yearly
              <span
                className={`ml-1.5 text-xs font-bold px-2 py-0.5 rounded-full ${
                  interval === "yearly"
                    ? "text-emerald-300 bg-white/10"
                    : "text-ink bg-slate-100"
                }`}
              >
                Save 17%
              </span>
            </button>
          </div>
        </div>

        {successNotice && (
          <div className="mt-6 p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-sm font-semibold">
            {successNotice}
          </div>
        )}
      </section>

      {/* Plan Cards */}
      <section className="max-w-[1240px] mx-auto px-4 sm:px-8">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 max-w-4xl">
          {plansToDisplay.map((planId) => {
            const plan = PRICING_PLANS[planId];
            const price = getPrice(planId, interval);
            const isLite = planId === "lite";
            const isCurrent = activeSubscription?.tier === planId;

            return (
              <div
                key={planId}
                className={`p-8 sm:p-10 rounded-3xl border transition-all duration-300 ${
                  isLite
                    ? "bg-gradient-to-b from-white via-white to-sky-50 border-2 border-sky ring-4 ring-sky/10 shadow-xl shadow-sky/10"
                    : "bg-white border-slate-200 hover:border-slate-300 shadow-sm hover:shadow-md"
                } flex flex-col justify-between space-y-8`}
              >
                <div className="space-y-5">
                  <div className="flex items-center justify-between">
                    <div>
                      <h2 className="text-2xl sm:text-3xl font-bold text-ink">
                        {plan.name}
                      </h2>
                      <p className="text-xs text-ink-soft mt-1">{plan.badge || "Subscription Plan"}</p>
                    </div>
                    {isLite ? (
                      <span className="text-xs font-bold uppercase tracking-wider text-ink bg-slate-100 px-3 py-1 rounded-full border border-slate-200 flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-full bg-sky" />
                        Recommended for families
                      </span>
                    ) : null}
                  </div>

                  <div className="pt-2">
                    <span className="text-4xl font-bold text-ink">
                      {formatINR(price)}
                    </span>
                    <span className="text-sm text-ink-soft ml-2 font-medium">
                      / {interval === "yearly" ? "year" : "month"}
                    </span>
                  </div>

                  <p className="text-sm text-ink-soft leading-relaxed border-t border-slate-200 pt-4">
                    {plan.tagline}
                  </p>

                  <ul className="space-y-3 pt-2 text-sm text-ink">
                    {plan.features
                      .filter((f) => f.included)
                      .map((feature, fIdx) => (
                        <li key={fIdx} className="flex items-start gap-2.5">
                          <span className="text-sky shrink-0 mt-0.5">
                            <CheckIcon />
                          </span>
                          <span>{feature.text}</span>
                        </li>
                      ))}
                  </ul>
                </div>

                <div className="pt-4 border-t border-slate-200">
                  {isCurrent ? (
                    <div className="text-center py-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm font-bold">
                      Your current active plan
                    </div>
                  ) : (
                    <button
                      type="button"
                      disabled={loadingPlan === planId}
                      onClick={() => handleSubscribe(planId)}
                      className={
                        isLite
                          ? "marketing-btn-primary w-full text-center"
                          : "marketing-btn-outline w-full text-center"
                      }
                    >
                      {loadingPlan === planId
                        ? "Opening checkout..."
                        : `Get started with ${plan.name}`}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Feature Comparison Table */}
      <section className="max-w-[1240px] mx-auto px-4 sm:px-8">
        <div className="border-t border-slate-200/80 pt-16 sm:pt-20">
          <div className="max-w-2xl space-y-4 mb-10">
            <h2 className="text-2xl sm:text-3xl font-bold text-ink tracking-tight">
              Compare plan features
            </h2>
            <p className="text-base text-ink-soft leading-relaxed">
              A detailed breakdown of capabilities across Lite and Pro subscriptions.
            </p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse border border-slate-200 bg-white rounded-2xl overflow-hidden shadow-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-gradient-to-r from-sky-50 to-white text-sm">
                  <th className="p-4 sm:p-5 font-bold text-ink min-w-[240px]">Capability</th>
                  <th className="p-4 sm:p-5 font-bold text-ink min-w-[140px] text-center">Normal (₹1)</th>
                  <th className="p-4 sm:p-5 font-bold text-ink min-w-[170px] text-center bg-sky-50/60 rounded-t-xl">
                    <span className="inline-flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-sky" />
                      Lite ({formatINR(getPrice("lite", interval))})
                    </span>
                  </th>
                  <th className="p-4 sm:p-5 font-bold text-ink min-w-[170px] text-center bg-sky-100/40 rounded-t-xl">
                    Pro ({formatINR(getPrice("pro", interval))})
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-sm text-ink">
                {comparisonFeatures.map((row, idx) => (
                  <tr key={idx} className="hover:bg-slate-50/80 transition-colors">
                    <td className="p-4 sm:p-5 font-medium">{row.name}</td>
                    <td className="p-4 sm:p-5 text-ink-soft text-center">{row.normal}</td>
                    <td className="p-4 sm:p-5 text-ink font-semibold text-center bg-sky-50/30">{row.lite}</td>
                    <td className="p-4 sm:p-5 text-ink font-semibold text-center bg-sky-100/20">{row.pro}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* FAQs */}
      <section className="max-w-[1240px] mx-auto px-4 sm:px-8">
        <div className="border-t border-slate-200/80 pt-16 sm:pt-20">
          <div className="max-w-2xl space-y-4 mb-10">
            <h2 className="text-2xl sm:text-3xl font-bold text-ink tracking-tight">
              Frequently asked questions
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 sm:gap-8 max-w-4xl">
            {faqs.map((faq, idx) => (
              <div
                key={idx}
                className="p-6 sm:p-8 rounded-2xl bg-white border border-slate-200 space-y-2.5 shadow-xs hover:border-sky-200 transition-colors"
              >
                <h3 className="font-bold text-lg text-ink">
                  {faq.q}
                </h3>
                <p className="text-sm text-ink-soft leading-relaxed">
                  {faq.a}
                </p>
              </div>
            ))}
          </div>

          <div className="pt-8 text-sm text-ink-soft">
            Have other questions? Read our{" "}
            <Link href="/refund-policy" className="text-ink underline font-bold hover:text-accent">
              refund policy
            </Link>{" "}
            or{" "}
            <Link href="/contact" className="text-ink underline font-bold hover:text-accent">
              contact our team
            </Link>.
          </div>

          {/* Security & Compliance Banner */}
          <div className="mt-8 p-6 sm:p-8 rounded-3xl bg-surface border border-line shadow-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <div className="w-12 h-12 rounded-2xl bg-sky-50 text-sky flex items-center justify-center shrink-0 border border-sky-100">
                <ShieldCheck className="w-6 h-6" />
              </div>
              <div>
                <strong className="text-ink block font-bold text-base">256-Bit Encrypted Transactions</strong>
                <span className="text-sm text-ink-soft">
                  All checkout flows adhere to RBI tokenization and PCI-DSS compliance standards through Razorpay.
                </span>
              </div>
            </div>
            <Link
              href="/overview"
              className="text-accent hover:text-accent-hover font-bold text-sm flex items-center gap-1.5 shrink-0 min-h-[48px]"
            >
              <span>Learn about clinical standards</span>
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
          <div className="bg-white border border-slate-200 rounded-3xl max-w-md w-full p-8 shadow-2xl space-y-6 animate-fadeIn">
            <div className="space-y-2">
              <span className="text-xs font-bold uppercase tracking-wider text-ink bg-slate-100 px-2.5 py-1 rounded-full border border-slate-200">
                Development Sandbox Mode
              </span>
              <h3 className="text-2xl font-bold text-ink mt-2">
                Confirm Subscription Test
              </h3>
              <p className="text-sm text-ink-soft">
                Razorpay test keys are active. Simulate a successful transaction or cancel.
              </p>
            </div>

            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 text-sm space-y-1.5">
              <div className="flex justify-between">
                <span className="text-ink-soft">Plan:</span>
                <span className="font-bold text-ink">{PRICING_PLANS[simulatedModal.planId].name}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-ink-soft">Interval:</span>
                <span className="font-bold text-ink capitalize">{simulatedModal.interval}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-ink-soft">Amount:</span>
                <span className="font-bold text-ink">{formatINR(simulatedModal.amount)}</span>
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
                Simulate Payment
              </button>
              <button
                type="button"
                onClick={() => setSimulatedModal(null)}
                className="marketing-btn-outline"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
