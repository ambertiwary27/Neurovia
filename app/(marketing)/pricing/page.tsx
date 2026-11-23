"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import {
  PRICING_PLANS,
  PlanTier,
  BillingInterval,
  formatINR,
  getPrice,
} from "@/lib/pricing";
import { ArrowRightIcon, CheckIcon } from "@/components/marketing/icons";

declare global {
  interface Window {
    Razorpay: any;
  }
}

const comparisonFeatures = [
  { name: "Adaptive memory exercises", lite: "All 12 activities", pro: "All 12 activities" },
  { name: "Autobiographical photo & voice vault", lite: "Unlimited", pro: "Unlimited" },
  { name: "Daily medicine, hydration & meal reminders", lite: "Unlimited with voice cues", pro: "Unlimited with voice cues" },
  { name: "Live GPS safety zone & departure alerts", lite: "Included (300m–1km)", pro: "Included (300m–1km)" },
  { name: "Emergency 1-tap SOS SMS & WhatsApp", lite: "Included", pro: "Included" },
  { name: "Linked family caregivers", lite: "Up to 3 caregivers", pro: "Unlimited caregivers" },
  { name: "Regional Indian language voice prompts", lite: "7 languages", pro: "7 languages" },
  { name: "Longitudinal cognitive trend analysis", lite: "Basic progress", pro: "Advanced regression curves" },
  { name: "Doctor-ready printable PDF summaries", lite: "—", pro: "Included" },
  { name: "Direct doctor portal linking & telehealth", lite: "—", pro: "Included" },
  { name: "Zarit caregiver burden assessments", lite: "—", pro: "Included" },
];

const faqs = [
  {
    q: "Can I try Neurovia before paying?",
    a: "Yes. You can explore the platform, set up your profile, and test the daily reminder structure with no upfront payment or credit card required.",
  },
  {
    q: "What payment methods are supported?",
    a: "We support UPI, debit cards, credit cards, and net banking across all major Indian banks via Razorpay.",
  },
  {
    q: "What is your refund policy?",
    a: "We offer an unconditional 7-day refund guarantee on both monthly and yearly plans. If Neurovia does not feel right for your family, contact us for an immediate refund.",
  },
  {
    q: "Can multiple family members share one subscription?",
    a: "Yes. Your subscription covers the family care space. Siblings and spouses can be invited as co-caregivers at no additional cost.",
  },
];

export default function PricingPage() {
  const [interval, setInterval] = useState<BillingInterval>("monthly");
  const [loadingPlan, setLoadingPlan] = useState<PlanTier | null>(null);
  const [razorpayLoaded, setRazorpayLoaded] = useState(false);
  const [isAuthenticated, setIsAuthenticated] = useState<boolean | null>(null);
  const [activeSubscription, setActiveSubscription] = useState<{
    tier: PlanTier;
    interval: BillingInterval;
    expiresAt: string;
  } | null>(null);

  const [simulatedModal, setSimulatedModal] = useState<{
    orderId: string;
    amount: number;
    planId: PlanTier;
    interval: BillingInterval;
  } | null>(null);

  const [successNotice, setSuccessNotice] = useState<string | null>(null);

  useEffect(() => {
    async function loadServerSubscription() {
      try {
        const res = await fetch("/api/subscription/status");
        if (res.ok) {
          const data = await res.json();
          setIsAuthenticated(true);
          if (data.subscription) {
            setActiveSubscription({
              tier: data.subscription.tier,
              interval: data.subscription.interval,
              expiresAt: data.subscription.expiresAt,
            });
          }
        } else if (res.status === 401) {
          setIsAuthenticated(false);
        }
      } catch {
        // network error
      }
    }
    loadServerSubscription();
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (window.Razorpay) {
      setRazorpayLoaded(true);
      return;
    }
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.async = true;
    script.onload = () => setRazorpayLoaded(true);
    script.onerror = () => console.warn("Razorpay script could not be loaded.");
    document.body.appendChild(script);
  }, []);

  const handleSubscribe = async (planId: PlanTier) => {
    setLoadingPlan(planId);
    setSuccessNotice(null);

    if (isAuthenticated === false) {
      window.location.href = `/auth?mode=signup&plan=${planId}&interval=${interval}`;
      return;
    }

    try {
      const res = await fetch("/api/subscription/create-order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ planId, interval }),
      });

      if (res.status === 401) {
        window.location.href = `/auth?mode=signup&plan=${planId}&interval=${interval}`;
        return;
      }

      if (!res.ok) {
        const err = await res.json();
        alert(err.error || "Failed to initiate subscription order.");
        setLoadingPlan(null);
        return;
      }

      const orderData = await res.json();

      if (orderData.isSimulated || !window.Razorpay) {
        setSimulatedModal({
          orderId: orderData.orderId,
          amount: orderData.amount,
          planId,
          interval,
        });
        setLoadingPlan(null);
        return;
      }

      const options = {
        key: orderData.keyId,
        amount: orderData.amount,
        currency: orderData.currency,
        name: "Neurovia Care",
        description: `${PRICING_PLANS[planId].name} Plan (${interval === "yearly" ? "Yearly" : "Monthly"})`,
        order_id: orderData.orderId,
        handler: async function (response: any) {
          await verifyPayment({
            razorpay_order_id: response.razorpay_order_id,
            razorpay_payment_id: response.razorpay_payment_id,
            razorpay_signature: response.razorpay_signature,
            planId,
            interval,
          });
        },
        theme: {
          color: "#16324F",
        },
      };

      const rzp = new window.Razorpay(options);
      rzp.on("payment.failed", function (response: any) {
        alert(`Payment could not be completed: ${response.error.description}`);
      });
      rzp.open();
    } catch (e: any) {
      alert("Error initiating subscription: " + e.message);
    } finally {
      setLoadingPlan(null);
    }
  };

  const verifyPayment = async (payload: any) => {
    try {
      const res = await fetch("/api/subscription/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (res.status === 401) {
        window.location.href = "/auth";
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
    } catch (err: any) {
      alert("Verification error: " + err.message);
    }
  };

  const plansToDisplay: PlanTier[] = ["lite", "pro"];

  return (
    <div className="space-y-16 sm:space-y-24 pb-24">
      {/* Page Title & Intro */}
      <section className="pt-10 sm:pt-16 max-w-[1240px] mx-auto px-4 sm:px-8">
        <div className="max-w-3xl space-y-4">
          <span className="text-sm font-bold text-[#1F5F8B] tracking-wide">
            Pricing
          </span>
          <h1 className="text-3xl sm:text-5xl font-serif font-medium text-[#14263A] leading-[1.15] tracking-tight">
            Clear, honest pricing for families.
          </h1>
          <p className="text-lg sm:text-xl text-[#435569] leading-relaxed max-w-[62ch]">
            Every plan includes our core safety and memory tools. Choose Lite for complete daily family care, or Pro when you need clinical summaries for your doctor.
          </p>
        </div>

        {/* Interval Selector */}
        <div className="pt-8 flex items-center gap-3">
          <div className="inline-flex rounded-lg border border-[#D9CDB6] bg-[#FBF7EF] p-1 shadow-xs">
            <button
              type="button"
              onClick={() => setInterval("monthly")}
              className={`px-4 py-2 text-sm font-semibold rounded-md transition ${
                interval === "monthly"
                  ? "bg-[#16324F] text-white shadow-xs"
                  : "text-[#435569] hover:text-[#14263A]"
              }`}
            >
              Billed monthly
            </button>
            <button
              type="button"
              onClick={() => setInterval("yearly")}
              className={`px-4 py-2 text-sm font-semibold rounded-md transition ${
                interval === "yearly"
                  ? "bg-[#16324F] text-white shadow-xs"
                  : "text-[#435569] hover:text-[#14263A]"
              }`}
            >
              Billed yearly
              <span
                className={`ml-1.5 text-xs font-semibold ${
                  interval === "yearly" ? "text-emerald-300" : "text-[#1F5F8B]"
                }`}
              >
                Save ~33%
              </span>
            </button>
          </div>
        </div>

        {successNotice && (
          <div className="mt-6 p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-sm font-medium">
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
                className={`p-8 rounded-3xl border ${
                  isLite
                    ? "bg-[#FBF7EF] border-[#1F5F8B] ring-1 ring-[#1F5F8B] shadow-md"
                    : "bg-[#FBF7EF] border-[#D9CDB6]"
                } flex flex-col justify-between space-y-8`}
              >
                <div className="space-y-5">
                  <div className="flex items-center justify-between">
                    <div>
                      <h2 className="text-2xl sm:text-3xl font-serif font-bold text-[#14263A]">
                        {plan.name}
                      </h2>
                      <p className="text-xs text-[#435569] mt-1">{plan.badge || "Subscription Plan"}</p>
                    </div>
                    {isLite ? (
                      <span className="text-xs font-bold uppercase tracking-wider text-[#1F5F8B] bg-[#1F5F8B]/10 px-3 py-1 rounded-md">
                        Recommended for families
                      </span>
                    ) : null}
                  </div>

                  <div className="pt-2">
                    <span className="text-4xl font-serif font-bold text-[#14263A]">
                      {formatINR(price)}
                    </span>
                    <span className="text-sm text-[#435569] ml-2">
                      / {interval === "yearly" ? "year" : "month"}
                    </span>
                  </div>

                  <p className="text-sm text-[#435569] leading-relaxed border-t border-[#D9CDB6] pt-4">
                    {plan.tagline}
                  </p>

                  <ul className="space-y-3 pt-2 text-sm text-[#14263A]">
                    {plan.features
                      .filter((f) => f.included)
                      .map((feature, fIdx) => (
                        <li key={fIdx} className="flex items-start gap-2.5">
                          <span className="text-[#1F5F8B] shrink-0 mt-0.5">
                            <CheckIcon />
                          </span>
                          <span>{feature.text}</span>
                        </li>
                      ))}
                  </ul>
                </div>

                <div className="pt-4 border-t border-[#D9CDB6]">
                  {isCurrent ? (
                    <div className="text-center py-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm font-bold">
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
                          : "marketing-btn-secondary w-full text-center"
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
        <div className="border-t border-[#D9CDB6] pt-16 sm:pt-20">
          <div className="max-w-2xl space-y-4 mb-10">
            <h2 className="text-2xl sm:text-3xl font-serif font-medium text-[#14263A]">
              Compare plan features
            </h2>
            <p className="text-base text-[#435569] leading-relaxed">
              A detailed breakdown of capabilities across Lite and Pro subscriptions.
            </p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse border border-[#D9CDB6] bg-[#FBF7EF] rounded-xl overflow-hidden">
              <thead>
                <tr className="border-b border-[#D9CDB6] bg-[#DCEBF7]/50 text-sm">
                  <th className="p-4 font-bold text-[#14263A] min-w-[260px]">Feature</th>
                  <th className="p-4 font-bold text-[#14263A] min-w-[180px]">Lite</th>
                  <th className="p-4 font-bold text-[#14263A] min-w-[180px]">Pro</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#D9CDB6] text-sm text-[#14263A]">
                {comparisonFeatures.map((row, idx) => (
                  <tr key={idx} className="hover:bg-[#F3EBDD]/60 transition">
                    <td className="p-4 font-medium">{row.name}</td>
                    <td className="p-4 text-[#435569]">{row.lite}</td>
                    <td className="p-4 text-[#14263A] font-semibold">{row.pro}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* FAQs */}
      <section className="max-w-[1240px] mx-auto px-4 sm:px-8">
        <div className="border-t border-[#D9CDB6] pt-16 sm:pt-20">
          <div className="max-w-2xl space-y-4 mb-10">
            <h2 className="text-2xl sm:text-3xl font-serif font-medium text-[#14263A]">
              Frequently asked questions
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 max-w-4xl">
            {faqs.map((faq, idx) => (
              <div
                key={idx}
                className="p-6 rounded-2xl bg-[#FBF7EF] border border-[#D9CDB6] space-y-2"
              >
                <h3 className="font-serif font-bold text-lg text-[#14263A]">
                  {faq.q}
                </h3>
                <p className="text-sm text-[#435569] leading-relaxed">
                  {faq.a}
                </p>
              </div>
            ))}
          </div>

          <div className="pt-8 text-sm text-[#435569]">
            Have other questions? Read our{" "}
            <Link href="/refund-policy" className="text-[#1F5F8B] underline font-medium">
              refund policy
            </Link>{" "}
            or{" "}
            <Link href="/contact" className="text-[#1F5F8B] underline font-medium">
              contact our team
            </Link>.
          </div>
        </div>
      </section>

      {/* Simulated Dev Payment Modal */}
      {simulatedModal && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4"
        >
          <div className="bg-[#FBF7EF] border border-[#D9CDB6] rounded-3xl max-w-md w-full p-8 shadow-2xl space-y-6">
            <div className="space-y-2">
              <span className="text-xs font-bold uppercase tracking-wider text-[#1F5F8B]">
                Development Sandbox Mode
              </span>
              <h3 className="text-2xl font-serif font-bold text-[#14263A]">
                Confirm Subscription Test
              </h3>
              <p className="text-sm text-[#435569]">
                Razorpay test keys are active. Simulate a successful transaction or cancel.
              </p>
            </div>

            <div className="p-4 rounded-xl bg-[#F3EBDD] border border-[#D9CDB6] text-sm space-y-1">
              <div className="flex justify-between">
                <span className="text-[#435569]">Plan:</span>
                <span className="font-bold text-[#14263A]">{PRICING_PLANS[simulatedModal.planId].name}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#435569]">Interval:</span>
                <span className="font-bold text-[#14263A] capitalize">{simulatedModal.interval}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#435569]">Amount:</span>
                <span className="font-bold text-[#14263A]">{formatINR(simulatedModal.amount)}</span>
              </div>
            </div>

            <div className="flex gap-3">
              <button
                type="button"
                onClick={() =>
                  verifyPayment({
                    razorpay_order_id: simulatedModal.orderId,
                    razorpay_payment_id: "pay_simulated_" + Date.now(),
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
                className="marketing-btn-secondary"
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
