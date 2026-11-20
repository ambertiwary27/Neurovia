"use client";

import Link from "next/link";
import { useState, useEffect } from "react";
import {
  ArrowRight,
  Brain,
  Check,
  CheckCircle2,
  HelpCircle,
  Lock,
  Minus,
  ShieldCheck,
  Sparkles,
  Zap,
} from "lucide-react";
import {
  PRICING_PLANS,
  PlanTier,
  BillingInterval,
  formatINR,
  getPrice,
} from "@/lib/pricing";

declare global {
  interface Window {
    Razorpay: any;
  }
}

export default function PricingPage() {
  const [interval, setInterval] = useState<BillingInterval>("monthly");
  const [loadingPlan, setLoadingPlan] = useState<PlanTier | null>(null);
  const [razorpayLoaded, setRazorpayLoaded] = useState(false);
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

  // Load active subscription from localStorage if present
  useEffect(() => {
    try {
      const saved = localStorage.getItem("neurovia_subscription");
      if (saved) {
        setActiveSubscription(JSON.parse(saved));
      }
    } catch {
      // ignore
    }
  }, []);

  // Dynamically load Razorpay checkout script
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

    try {
      const res = await fetch("/api/subscription/create-order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ planId, interval }),
      });

      if (!res.ok) {
        const err = await res.json();
        alert(err.error || "Failed to initiate payment.");
        setLoadingPlan(null);
        return;
      }

      const orderData = await res.json();

      // If simulated sandbox mode (no live Razorpay keys set in .env)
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

      // Real Razorpay checkout modal
      const options = {
        key: orderData.keyId,
        amount: orderData.amount,
        currency: orderData.currency,
        name: "Neurovia Cognitive Care",
        description: `${PRICING_PLANS[planId].name} Plan (${interval === "yearly" ? "Yearly" : "Monthly"})`,
        image: "/neurovia-icon-192.svg",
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
        prefill: {
          name: "Caregiver",
          email: "caregiver@example.com",
          contact: "9999999999",
        },
        theme: {
          color: "#4f46e5",
        },
      };

      const rzp = new window.Razorpay(options);
      rzp.on("payment.failed", function (response: any) {
        alert(`Payment failed: ${response.error.description}`);
      });
      rzp.open();
    } catch (e: any) {
      console.error(e);
      alert("Error initializing payment: " + e.message);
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

      const data = await res.json();
      if (data.verified) {
        const subData = {
          tier: payload.planId as PlanTier,
          interval: payload.interval as BillingInterval,
          expiresAt: data.expiresAt,
        };
        setActiveSubscription(subData);
        localStorage.setItem("neurovia_subscription", JSON.stringify(subData));
        setSuccessNotice(
          `🎉 Successfully activated ${PRICING_PLANS[payload.planId as PlanTier].name} plan!`
        );
        setSimulatedModal(null);
      } else {
        alert(data.error || "Payment verification failed.");
      }
    } catch (err: any) {
      alert("Verification network error: " + err.message);
    }
  };

  return (
    <div className="min-h-screen bg-[#f7f5f0] text-slate-900 selection:bg-indigo-100 selection:text-indigo-900 font-sans">
      {/* Top Header */}
      <header className="sticky top-0 z-50 backdrop-blur-md bg-white/85 border-b border-stone-200/80 px-4 sm:px-8 py-3.5 transition-all">
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-4">
          <Link href="/" className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-indigo-600 to-violet-500 text-white flex items-center justify-center shadow-md shadow-indigo-500/20">
              <Brain className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-serif text-xl sm:text-2xl font-bold tracking-tight text-slate-900">
                  Neurovia
                </span>
                <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                  Plans
                </span>
              </div>
            </div>
          </Link>

          <nav className="flex items-center gap-3 text-xs sm:text-sm font-semibold">
            <Link
              href="/overview"
              className="text-slate-600 hover:text-slate-900 px-3 py-1.5 rounded-lg transition"
            >
              Project Overview
            </Link>
            <Link
              href="/dashboard"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white shadow-xs transition"
            >
              Go to Dashboard
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </nav>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-6xl mx-auto px-4 sm:px-8 py-12 sm:py-16 space-y-12">
        {/* Hero Section */}
        <div className="text-center space-y-4 max-w-3xl mx-auto">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-indigo-50 border border-indigo-200/70 text-indigo-700 text-xs font-semibold shadow-xs">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Accessible, Transparent Care Tiers</span>
          </div>

          <h1 className="font-serif text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight text-slate-900 leading-[1.15]">
            Simple, Dignified Pricing for <br />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-700 via-violet-600 to-teal-600">
              Patients, Families & Clinicians
            </span>
          </h1>

          <p className="text-slate-600 text-sm sm:text-base leading-relaxed">
            Choose the subscription tier tailored to your family or clinical practice. All payments are
            settled directly via instant UPI, NetBanking, and RuPay/Visa/MasterCard.
          </p>

          {/* Active Plan Banner if upgraded */}
          {activeSubscription && (
            <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs sm:text-sm flex items-center justify-between gap-3 shadow-xs">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                <span>
                  Active Plan: <strong>{PRICING_PLANS[activeSubscription.tier].name}</strong> (
                  {activeSubscription.interval}) · Valid until{" "}
                  {new Date(activeSubscription.expiresAt).toLocaleDateString()}
                </span>
              </div>
              <Link
                href="/dashboard"
                className="px-3 py-1 bg-emerald-600 text-white rounded-lg font-bold text-xs hover:bg-emerald-700 transition"
              >
                Access Features
              </Link>
            </div>
          )}

          {successNotice && (
            <div className="p-4 rounded-2xl bg-indigo-50 border border-indigo-200 text-indigo-800 text-sm font-semibold flex items-center justify-center gap-2 animate-fade-in">
              {successNotice}
            </div>
          )}

          {/* Monthly / Yearly Switch */}
          <div className="pt-6 flex items-center justify-center">
            <div className="bg-stone-200/70 p-1.5 rounded-2xl flex items-center gap-2 border border-stone-300">
              <button
                type="button"
                onClick={() => setInterval("monthly")}
                className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all ${
                  interval === "monthly"
                    ? "bg-white text-slate-900 shadow-sm"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                Monthly Billing
              </button>
              <button
                type="button"
                onClick={() => setInterval("yearly")}
                className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all flex items-center gap-1.5 ${
                  interval === "yearly"
                    ? "bg-white text-indigo-700 shadow-sm"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                <span>Yearly Billing</span>
                <span className="px-2 py-0.5 rounded-full text-[10px] uppercase tracking-wider bg-indigo-100 text-indigo-800 font-extrabold">
                  Save ~17%
                </span>
              </button>
            </div>
          </div>
        </div>

        {/* 3 Pricing Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 items-stretch pt-4">
          {/* Card 1: Normal */}
          <div className="bg-white rounded-3xl p-7 border border-stone-200 shadow-xs flex flex-col justify-between hover:shadow-md transition">
            <div className="space-y-6">
              <div className="space-y-2">
                <span className="text-[11px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full bg-stone-100 text-stone-700 border border-stone-200">
                  {PRICING_PLANS.normal.badge}
                </span>
                <h2 className="font-serif text-2xl sm:text-3xl font-bold text-slate-900 pt-1">
                  {PRICING_PLANS.normal.name}
                </h2>
                <p className="text-xs text-slate-500 leading-relaxed">
                  {PRICING_PLANS.normal.tagline}
                </p>
              </div>

              <div className="pt-2 border-t border-stone-100">
                <div className="flex items-baseline gap-1">
                  <span className="font-serif text-4xl font-extrabold text-slate-900">
                    {formatINR(getPrice("normal", interval))}
                  </span>
                  <span className="text-xs text-slate-500 font-medium">
                    / {interval === "yearly" ? "year" : "month"}
                  </span>
                </div>
                <div className="text-[11px] text-slate-400 mt-1">
                  Token verification fee
                </div>
              </div>

              <ul className="space-y-2.5 text-xs text-slate-600">
                {PRICING_PLANS.normal.features.map((feat, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    {feat.included ? (
                      <Check className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                    ) : (
                      <Minus className="w-4 h-4 text-slate-300 shrink-0 mt-0.5" />
                    )}
                    <span className={feat.included ? "text-slate-800" : "text-slate-400 line-through"}>
                      {feat.text}
                    </span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="pt-8">
              <button
                type="button"
                onClick={() => handleSubscribe("normal")}
                disabled={loadingPlan === "normal"}
                className="w-full py-3 px-4 rounded-xl font-bold text-xs sm:text-sm bg-stone-100 hover:bg-stone-200 text-slate-800 transition active:scale-95 border border-stone-300"
              >
                {loadingPlan === "normal"
                  ? "Processing..."
                  : activeSubscription?.tier === "normal"
                  ? "Current Active Plan"
                  : `Get Started for ${formatINR(getPrice("normal", interval))}`}
              </button>
            </div>
          </div>

          {/* Card 2: Lite (Popular) */}
          <div className="bg-white rounded-3xl p-7 border-2 border-indigo-600 shadow-lg relative flex flex-col justify-between hover:shadow-xl transition">
            <div className="absolute -top-3.5 left-1/2 -translate-x-1/2 px-3 py-1 rounded-full bg-gradient-to-r from-indigo-600 to-violet-600 text-white text-[11px] font-extrabold uppercase tracking-wider shadow-sm flex items-center gap-1">
              <Zap className="w-3 h-3" />
              Most Popular Caregiver Choice
            </div>

            <div className="space-y-6">
              <div className="space-y-2 pt-2">
                <span className="text-[11px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200">
                  {PRICING_PLANS.lite.badge}
                </span>
                <h2 className="font-serif text-2xl sm:text-3xl font-bold text-slate-900 pt-1">
                  {PRICING_PLANS.lite.name}
                </h2>
                <p className="text-xs text-slate-500 leading-relaxed">
                  {PRICING_PLANS.lite.tagline}
                </p>
              </div>

              <div className="pt-2 border-t border-stone-100">
                <div className="flex items-baseline gap-1">
                  <span className="font-serif text-4xl font-extrabold text-indigo-700">
                    {formatINR(getPrice("lite", interval))}
                  </span>
                  <span className="text-xs text-slate-500 font-medium">
                    / {interval === "yearly" ? "year" : "month"}
                  </span>
                </div>
                <div className="text-[11px] text-emerald-600 font-medium mt-1">
                  {interval === "yearly"
                    ? "Effective ₹166/month (2 Months Free)"
                    : "Billed monthly"}
                </div>
              </div>

              <ul className="space-y-2.5 text-xs text-slate-600">
                {PRICING_PLANS.lite.features.map((feat, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    {feat.included ? (
                      <Check className="w-4 h-4 text-indigo-600 shrink-0 mt-0.5" />
                    ) : (
                      <Minus className="w-4 h-4 text-slate-300 shrink-0 mt-0.5" />
                    )}
                    <span
                      className={
                        feat.included
                          ? feat.highlight
                            ? "text-slate-900 font-semibold"
                            : "text-slate-800"
                          : "text-slate-400 line-through"
                      }
                    >
                      {feat.text}
                    </span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="pt-8">
              <button
                type="button"
                onClick={() => handleSubscribe("lite")}
                disabled={loadingPlan === "lite"}
                className="w-full py-3.5 px-4 rounded-xl font-bold text-xs sm:text-sm bg-indigo-600 hover:bg-indigo-700 text-white shadow-md shadow-indigo-600/25 transition active:scale-95 flex items-center justify-center gap-2"
              >
                {loadingPlan === "lite"
                  ? "Processing..."
                  : activeSubscription?.tier === "lite"
                  ? "Current Active Plan"
                  : `Upgrade to Lite (${formatINR(getPrice("lite", interval))})`}
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Card 3: Pro */}
          <div className="bg-white rounded-3xl p-7 border border-stone-200 shadow-xs flex flex-col justify-between hover:shadow-md transition">
            <div className="space-y-6">
              <div className="space-y-2">
                <span className="text-[11px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full bg-violet-50 text-violet-700 border border-violet-200">
                  {PRICING_PLANS.pro.badge}
                </span>
                <h2 className="font-serif text-2xl sm:text-3xl font-bold text-slate-900 pt-1">
                  {PRICING_PLANS.pro.name}
                </h2>
                <p className="text-xs text-slate-500 leading-relaxed">
                  {PRICING_PLANS.pro.tagline}
                </p>
              </div>

              <div className="pt-2 border-t border-stone-100">
                <div className="flex items-baseline gap-1">
                  <span className="font-serif text-4xl font-extrabold text-slate-900">
                    {formatINR(getPrice("pro", interval))}
                  </span>
                  <span className="text-xs text-slate-500 font-medium">
                    / {interval === "yearly" ? "year" : "month"}
                  </span>
                </div>
                <div className="text-[11px] text-emerald-600 font-medium mt-1">
                  {interval === "yearly"
                    ? "Effective ₹499/month (2 Months Free)"
                    : "Billed monthly"}
                </div>
              </div>

              <ul className="space-y-2.5 text-xs text-slate-600">
                {PRICING_PLANS.pro.features.map((feat, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    {feat.included ? (
                      <Check className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                    ) : (
                      <Minus className="w-4 h-4 text-slate-300 shrink-0 mt-0.5" />
                    )}
                    <span
                      className={
                        feat.included
                          ? feat.highlight
                            ? "text-slate-900 font-semibold"
                            : "text-slate-800"
                          : "text-slate-400 line-through"
                      }
                    >
                      {feat.text}
                    </span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="pt-8">
              <button
                type="button"
                onClick={() => handleSubscribe("pro")}
                disabled={loadingPlan === "pro"}
                className="w-full py-3 px-4 rounded-xl font-bold text-xs sm:text-sm bg-slate-900 hover:bg-slate-800 text-white shadow-xs transition active:scale-95"
              >
                {loadingPlan === "pro"
                  ? "Processing..."
                  : activeSubscription?.tier === "pro"
                  ? "Current Active Plan"
                  : `Upgrade to Pro (${formatINR(getPrice("pro", interval))})`}
              </button>
            </div>
          </div>
        </div>

        {/* Feature Comparison Matrix */}
        <section className="bg-white rounded-3xl p-6 sm:p-10 border border-stone-200 shadow-xs space-y-6">
          <div className="text-center max-w-xl mx-auto">
            <h3 className="font-serif text-2xl sm:text-3xl font-bold text-slate-900">
              Detailed Feature Breakdown
            </h3>
            <p className="text-xs sm:text-sm text-slate-500 mt-1">
              Compare each tier side by side to choose the best fit for your care routine.
            </p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-stone-200 text-slate-500">
                  <th className="py-3 px-4 font-semibold">Capability</th>
                  <th className="py-3 px-4 font-semibold text-center">Normal (₹1)</th>
                  <th className="py-3 px-4 font-semibold text-center text-indigo-700 bg-indigo-50/50 rounded-t-xl">
                    Lite ({formatINR(getPrice("lite", interval))})
                  </th>
                  <th className="py-3 px-4 font-semibold text-center">
                    Pro ({formatINR(getPrice("pro", interval))})
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100 text-slate-700">
                <tr>
                  <td className="py-3 px-4 font-medium">Cognitive Gym Activities</td>
                  <td className="py-3 px-4 text-center">3 Core Games</td>
                  <td className="py-3 px-4 text-center font-bold text-indigo-700 bg-indigo-50/50">
                    All 10+ Adaptive Games
                  </td>
                  <td className="py-3 px-4 text-center">All 10+ Adaptive Games</td>
                </tr>
                <tr>
                  <td className="py-3 px-4 font-medium">Multi-Armed Bandit Level Tuning</td>
                  <td className="py-3 px-4 text-center text-slate-400">—</td>
                  <td className="py-3 px-4 text-center font-bold text-emerald-600 bg-indigo-50/50">
                    50 Dynamic Levels
                  </td>
                  <td className="py-3 px-4 text-center font-bold text-emerald-600">50 Dynamic Levels</td>
                </tr>
                <tr>
                  <td className="py-3 px-4 font-medium">Autobiographical Memories Vault</td>
                  <td className="py-3 px-4 text-center">5 Photo Cards</td>
                  <td className="py-3 px-4 text-center font-bold text-indigo-700 bg-indigo-50/50">
                    Unlimited Photos & Voice
                  </td>
                  <td className="py-3 px-4 text-center">Unlimited Photos & Voice</td>
                </tr>
                <tr>
                  <td className="py-3 px-4 font-medium">Safety Zone Geofence Alerts</td>
                  <td className="py-3 px-4 text-center">Manual SOS Only</td>
                  <td className="py-3 px-4 text-center font-bold text-emerald-600 bg-indigo-50/50">
                    Automated SMS & WhatsApp
                  </td>
                  <td className="py-3 px-4 text-center font-bold text-emerald-600">
                    Automated SMS & WhatsApp
                  </td>
                </tr>
                <tr>
                  <td className="py-3 px-4 font-medium">Languages & Spoken Voice TTS</td>
                  <td className="py-3 px-4 text-center">English & Hindi</td>
                  <td className="py-3 px-4 text-center font-bold text-indigo-700 bg-indigo-50/50">
                    7 Regional Languages
                  </td>
                  <td className="py-3 px-4 text-center">7 Regional Languages</td>
                </tr>
                <tr>
                  <td className="py-3 px-4 font-medium">Clinical CDR Risk Engine & Regression</td>
                  <td className="py-3 px-4 text-center text-slate-400">—</td>
                  <td className="py-3 px-4 text-center text-slate-400 bg-indigo-50/50">—</td>
                  <td className="py-3 px-4 text-center font-bold text-emerald-600">Included</td>
                </tr>
                <tr>
                  <td className="py-3 px-4 font-medium">TreeSHAP Explainable Diagnostics</td>
                  <td className="py-3 px-4 text-center text-slate-400">—</td>
                  <td className="py-3 px-4 text-center text-slate-400 bg-indigo-50/50">—</td>
                  <td className="py-3 px-4 text-center font-bold text-emerald-600">Included</td>
                </tr>
                <tr>
                  <td className="py-3 px-4 font-medium">Downloadable Neurologist PDF Report</td>
                  <td className="py-3 px-4 text-center text-slate-400">—</td>
                  <td className="py-3 px-4 text-center text-slate-400 bg-indigo-50/50">—</td>
                  <td className="py-3 px-4 text-center font-bold text-emerald-600">1-Click PDF Export</td>
                </tr>
                <tr>
                  <td className="py-3 px-4 font-medium">Doctor Directory & Telehealth Room</td>
                  <td className="py-3 px-4 text-center text-slate-400">—</td>
                  <td className="py-3 px-4 text-center text-slate-400 bg-indigo-50/50">—</td>
                  <td className="py-3 px-4 text-center font-bold text-emerald-600">Full Video & Voice</td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        {/* FAQ Section */}
        <section className="bg-white rounded-3xl p-6 sm:p-10 border border-stone-200 shadow-xs space-y-6">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-700 flex items-center justify-center">
              <HelpCircle className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-serif text-2xl font-bold text-slate-900">
                Frequently Asked Questions
              </h3>
              <p className="text-xs text-slate-500">
                Everything you need to know about billing, payment safety, and clinical support.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2 text-xs sm:text-sm">
            <div className="p-4 rounded-2xl bg-stone-50 border border-stone-200/80 space-y-1.5">
              <h4 className="font-bold text-slate-900">Where does my payment go?</h4>
              <p className="text-slate-600 leading-relaxed">
                All payments are processed securely through <strong>Razorpay</strong> and settled
                directly into the platform administrator&apos;s registered Indian bank account via NEFT/IMPS
                settlement.
              </p>
            </div>

            <div className="p-4 rounded-2xl bg-stone-50 border border-stone-200/80 space-y-1.5">
              <h4 className="font-bold text-slate-900">Which payment methods are supported?</h4>
              <p className="text-slate-600 leading-relaxed">
                We accept all major Indian payment methods: <strong>UPI</strong> (Google Pay, PhonePe,
                Paytm, BHIM), Indian RuPay/Visa/MasterCard Debit & Credit cards, and NetBanking across 50+
                banks.
              </p>
            </div>

            <div className="p-4 rounded-2xl bg-stone-50 border border-stone-200/80 space-y-1.5">
              <h4 className="font-bold text-slate-900">Why is the Normal tier ₹1?</h4>
              <p className="text-slate-600 leading-relaxed">
                The ₹1 nominal token fee verifies the digital identity of the registered care account,
                preventing automated spam bots while keeping essential cognitive exercises accessible to
                every family.
              </p>
            </div>

            <div className="p-4 rounded-2xl bg-stone-50 border border-stone-200/80 space-y-1.5">
              <h4 className="font-bold text-slate-900">Can I cancel or change plans anytime?</h4>
              <p className="text-slate-600 leading-relaxed">
                Yes. You can switch between Monthly and Yearly billing or upgrade your plan whenever
                needed. Your existing memory records and gameplay logs are never deleted upon tier change.
              </p>
            </div>
          </div>
        </section>

        {/* Security / Trust Banner */}
        <div className="p-6 rounded-2xl bg-gradient-to-r from-stone-100 to-indigo-50/50 border border-stone-200 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-600">
          <div className="flex items-center gap-3">
            <ShieldCheck className="w-8 h-8 text-indigo-600 shrink-0" />
            <div>
              <strong className="text-slate-900 block text-sm">256-Bit Encrypted Transactions</strong>
              <span>
                All checkout flows adhere to RBI tokenization and PCI-DSS Level 1 compliance standards.
              </span>
            </div>
          </div>
          <Link
            href="/overview"
            className="text-indigo-600 hover:text-indigo-800 font-semibold flex items-center gap-1 shrink-0"
          >
            Learn about our Clinical Standards
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </main>

      {/* Simulated Sandbox Checkout Modal for Instant Testing */}
      {simulatedModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-stone-200 space-y-5 animate-scale-up">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
                  <Zap className="w-4 h-4" />
                </div>
                <h3 className="font-bold text-slate-900 text-base">
                  Sandbox Payment Simulation
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSimulatedModal(null)}
                className="text-slate-400 hover:text-slate-600 text-sm font-bold p-1"
              >
                ✕
              </button>
            </div>

            <div className="p-4 rounded-2xl bg-stone-50 border border-stone-200 text-xs space-y-2">
              <div className="flex justify-between">
                <span className="text-slate-500">Selected Plan:</span>
                <strong className="text-slate-900">
                  {PRICING_PLANS[simulatedModal.planId].name} ({simulatedModal.interval})
                </strong>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Order ID:</span>
                <span className="font-mono text-slate-600">{simulatedModal.orderId}</span>
              </div>
              <div className="flex justify-between border-t border-stone-200/80 pt-2 text-sm font-bold">
                <span className="text-slate-700">Payable Amount:</span>
                <span className="text-indigo-700">
                  {formatINR(simulatedModal.amount / 100)}
                </span>
              </div>
            </div>

            <p className="text-xs text-slate-500 leading-relaxed">
              💡 <em>Note:</em> Live Razorpay keys have not been added to <code>.env.local</code> yet.
              You can test the full activation flow now by clicking &quot;Simulate Successful Payment&quot; below.
            </p>

            <div className="flex items-center gap-3 pt-2">
              <button
                type="button"
                onClick={() =>
                  verifyPayment({
                    razorpay_order_id: simulatedModal.orderId,
                    razorpay_payment_id: `pay_sim_${Date.now()}`,
                    planId: simulatedModal.planId,
                    interval: simulatedModal.interval,
                  })
                }
                className="w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs sm:text-sm shadow-md transition active:scale-95"
              >
                Simulate Successful Payment (Instant Upgrade)
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Footer */}
      <footer className="border-t border-stone-200/80 bg-white py-8 px-4 sm:px-8 text-center text-xs text-slate-500 space-y-2">
        <p>© {new Date().getFullYear()} Neurovia. Built with care for patients and their caregivers.</p>
        <p>Supportive care platform only — not a substitute for formal neurological diagnosis.</p>
      </footer>
    </div>
  );
}
