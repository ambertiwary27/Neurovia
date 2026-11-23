"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  PRICING_PLANS,
  BillingInterval,
  PlanTier,
  getPrice,
  formatINR,
} from "@/lib/pricing";
import { CheckIcon } from "@/components/marketing/icons";

declare global {
  interface Window {
    Razorpay: any;
  }
}

const comparisonFeatures = [
  {
    name: "Daily Routine & Hydration Reminders",
    lite: "Unlimited schedule with voice note support",
    pro: "Unlimited schedule with voice note support",
  },
  {
    name: "Cognitive Memory & Word Games",
    lite: "All 12 adaptive stimulation games",
    pro: "All 12 adaptive stimulation games",
  },
  {
    name: "Family Vault (Photos & Voice)",
    lite: "Unlimited uploads & recordings",
    pro: "Unlimited uploads & recordings",
  },
  {
    name: "Location Safety Zone & Alerts",
    lite: "1 Active zone with GPS monitoring",
    pro: "Multiple zones with priority dispatch",
  },
  {
    name: "Care Circle Access",
    lite: "Up to 5 family members",
    pro: "Unlimited family + verified clinicians",
  },
  {
    name: "Doctor Consultation Summaries",
    lite: "Standard adherence log",
    pro: "Doctor-ready PDF reports & longitudinal trends",
  },
  {
    name: "Clinical Burnout Check-ins",
    lite: "Not included",
    pro: "Monthly caregiver wellness assessments",
  },
  {
    name: "Support Channel",
    lite: "Standard email assistance",
    pro: "Priority response from care specialists",
  },
];

const faqs = [
  {
    q: "Can I try Neurovia before paying?",
    a: "Yes. Basic memory tools, simple reminders, and manual SOS are accessible for all registered families. You can upgrade to Lite or Pro whenever you need adaptive games, automated boundary alerts, or clinical summaries.",
  },
  {
    q: "How does the annual billing discount work?",
    a: "When you select annual billing, you pay for the entire year upfront at a discounted rate (e.g. ₹4/year for Lite instead of ₹2/month, saving you roughly 33%).",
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

export default function PricingPage() {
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
      const res = await fetch("/api/subscription/create-order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ planId, interval }),
      });

      if (res.status === 401) {
        window.location.href = `/auth?redirect=/pricing&plan=${planId}`;
        return;
      }

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || "Failed to create subscription order.");
      }

      const orderData = await res.json();

      if (orderData.simulated || !window.Razorpay) {
        setSimulatedModal({
          planId,
          interval,
          amount: orderData.amount,
          orderId: orderData.orderId,
        });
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
          color: "#0099FF",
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
    <div className="space-y-16 sm:space-y-24 pb-28">
      {/* Page Title & Intro */}
      <section className="pt-12 sm:pt-20 max-w-[1240px] mx-auto px-4 sm:px-8">
        <div className="max-w-3xl space-y-4">
          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0F172A] uppercase tracking-wider bg-slate-100 px-3.5 py-1.5 rounded-full border border-slate-200">
            <span className="w-2 h-2 rounded-full bg-[#0099FF]" />
            Subscription & Pricing
          </span>
          <h1 className="text-3xl sm:text-5xl font-bold text-[#0F172A] leading-[1.15] tracking-tight">
            Clear, honest pricing for families.
          </h1>
          <p className="text-lg sm:text-xl text-[#475569] leading-relaxed max-w-[62ch]">
            Every plan includes our core safety and memory tools. Choose Lite for complete daily family care, or Pro when you need clinical summaries for your doctor.
          </p>
        </div>

        {/* Interval Selector */}
        <div className="pt-8 flex items-center gap-3">
          <div className="inline-flex rounded-2xl border border-slate-200 bg-white p-1.5 shadow-xs">
            <button
              type="button"
              onClick={() => setInterval("monthly")}
              className={`px-5 py-2.5 text-sm font-bold rounded-xl transition-all cursor-pointer ${
                interval === "monthly"
                  ? "bg-[#0F172A] text-white shadow-xs"
                  : "text-[#475569] hover:text-[#0F172A]"
              }`}
            >
              Billed monthly
            </button>
            <button
              type="button"
              onClick={() => setInterval("yearly")}
              className={`px-5 py-2.5 text-sm font-bold rounded-xl transition-all cursor-pointer ${
                interval === "yearly"
                  ? "bg-[#0F172A] text-white shadow-xs"
                  : "text-[#475569] hover:text-[#0F172A]"
              }`}
            >
              Billed yearly
              <span
                className={`ml-1.5 text-xs font-bold px-1.5 py-0.5 rounded ${
                  interval === "yearly"
                    ? "text-emerald-300 bg-white/10"
                    : "text-[#0F172A] bg-slate-100"
                }`}
              >
                Save ~33%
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
                    ? "bg-gradient-to-b from-white via-white to-[#F0F8FF] border-2 border-[#0099FF] ring-4 ring-[#0099FF]/10 shadow-xl shadow-[#0099FF]/10"
                    : "bg-white border-slate-200 hover:border-slate-300 shadow-sm hover:shadow-md"
                } flex flex-col justify-between space-y-8`}
              >
                <div className="space-y-5">
                  <div className="flex items-center justify-between">
                    <div>
                      <h2 className="text-2xl sm:text-3xl font-bold text-[#0F172A]">
                        {plan.name}
                      </h2>
                      <p className="text-xs text-[#475569] mt-1">{plan.badge || "Subscription Plan"}</p>
                    </div>
                    {isLite ? (
                      <span className="text-xs font-bold uppercase tracking-wider text-[#0F172A] bg-slate-100 px-3 py-1 rounded-full border border-slate-200 flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-full bg-[#0099FF]" />
                        Recommended for families
                      </span>
                    ) : null}
                  </div>

                  <div className="pt-2">
                    <span className="text-4xl font-bold text-[#0F172A]">
                      {formatINR(price)}
                    </span>
                    <span className="text-sm text-[#475569] ml-2 font-medium">
                      / {interval === "yearly" ? "year" : "month"}
                    </span>
                  </div>

                  <p className="text-sm text-[#475569] leading-relaxed border-t border-slate-200 pt-4">
                    {plan.tagline}
                  </p>

                  <ul className="space-y-3 pt-2 text-sm text-[#0F172A]">
                    {plan.features
                      .filter((f) => f.included)
                      .map((feature, fIdx) => (
                        <li key={fIdx} className="flex items-start gap-2.5">
                          <span className="text-[#0099FF] shrink-0 mt-0.5">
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
            <h2 className="text-2xl sm:text-3xl font-bold text-[#0F172A] tracking-tight">
              Compare plan features
            </h2>
            <p className="text-base text-[#475569] leading-relaxed">
              A detailed breakdown of capabilities across Lite and Pro subscriptions.
            </p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse border border-slate-200 bg-white rounded-2xl overflow-hidden shadow-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-gradient-to-r from-[#EBF5FF] to-white text-sm">
                  <th className="p-4 sm:p-5 font-bold text-[#0F172A] min-w-[260px]">Feature</th>
                  <th className="p-4 sm:p-5 font-bold text-[#0F172A] min-w-[180px]">
                    <span className="inline-flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-[#0099FF]" />
                      Lite
                    </span>
                  </th>
                  <th className="p-4 sm:p-5 font-bold text-[#0F172A] min-w-[180px]">Pro</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-sm text-[#0F172A]">
                {comparisonFeatures.map((row, idx) => (
                  <tr key={idx} className="hover:bg-slate-50/80 transition-colors">
                    <td className="p-4 sm:p-5 font-medium">{row.name}</td>
                    <td className="p-4 sm:p-5 text-[#475569]">{row.lite}</td>
                    <td className="p-4 sm:p-5 text-[#0F172A] font-semibold">{row.pro}</td>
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
            <h2 className="text-2xl sm:text-3xl font-bold text-[#0F172A] tracking-tight">
              Frequently asked questions
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 sm:gap-8 max-w-4xl">
            {faqs.map((faq, idx) => (
              <div
                key={idx}
                className="p-6 sm:p-8 rounded-2xl bg-white border border-slate-200 space-y-2.5 shadow-xs hover:border-[#BAE6FD] transition-colors"
              >
                <h3 className="font-bold text-lg text-[#0F172A]">
                  {faq.q}
                </h3>
                <p className="text-sm text-[#475569] leading-relaxed">
                  {faq.a}
                </p>
              </div>
            ))}
          </div>

          <div className="pt-8 text-sm text-[#475569]">
            Have other questions? Read our{" "}
            <Link href="/refund-policy" className="text-[#0F172A] underline font-bold hover:text-[#E8250E]">
              refund policy
            </Link>{" "}
            or{" "}
            <Link href="/contact" className="text-[#0F172A] underline font-bold hover:text-[#E8250E]">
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
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div className="bg-white border border-slate-200 rounded-3xl max-w-md w-full p-8 shadow-2xl space-y-6 animate-fadeIn">
            <div className="space-y-2">
              <span className="text-xs font-bold uppercase tracking-wider text-[#0F172A] bg-slate-100 px-2.5 py-1 rounded-full border border-slate-200">
                Development Sandbox Mode
              </span>
              <h3 className="text-2xl font-bold text-[#0F172A] mt-2">
                Confirm Subscription Test
              </h3>
              <p className="text-sm text-[#475569]">
                Razorpay test keys are active. Simulate a successful transaction or cancel.
              </p>
            </div>

            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 text-sm space-y-1.5">
              <div className="flex justify-between">
                <span className="text-[#475569]">Plan:</span>
                <span className="font-bold text-[#0F172A]">{PRICING_PLANS[simulatedModal.planId].name}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#475569]">Interval:</span>
                <span className="font-bold text-[#0F172A] capitalize">{simulatedModal.interval}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#475569]">Amount:</span>
                <span className="font-bold text-[#0F172A]">{formatINR(simulatedModal.amount)}</span>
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
