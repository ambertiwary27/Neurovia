"use client";

import React, { useState, useEffect } from "react";
import {
  X,
  Check,
  CheckCircle2,
  Sparkles,
  Zap,
  ShieldCheck,
  Loader2,
  Lock,
  ArrowRight,
  Shield,
  HelpCircle,
} from "lucide-react";
import {
  ActiveTier,
  BillingInterval,
  PlanTier,
  PRICING_PLANS,
  UserSubscription,
  formatINR,
  getPrice,
  saveStoredSubscription,
} from "@/lib/pricing";

interface InAppPricingModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  activeTier: ActiveTier;
  activeInterval: BillingInterval | null;
  subscriptionExpiresAt: string | null;
  token?: string;
  initialSelectedTier?: PlanTier;
  onSubscriptionUpdated: (sub: UserSubscription) => void;
}

const loadRazorpay = (): Promise<boolean> => {
  return new Promise((resolve) => {
    if (typeof window === "undefined") return resolve(false);
    if ((window as any).Razorpay) return resolve(true);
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

export function InAppPricingModal({
  open,
  onOpenChange,
  activeTier,
  activeInterval,
  subscriptionExpiresAt,
  token,
  initialSelectedTier,
  onSubscriptionUpdated,
}: InAppPricingModalProps) {
  const [interval, setInterval] = useState<BillingInterval>(activeInterval || "yearly");
  const [loadingPlan, setLoadingPlan] = useState<PlanTier | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setErrorMsg(null);
      setSuccessMsg(null);
      if (activeInterval) {
        setInterval(activeInterval);
      }
    }
  }, [open, activeInterval]);

  if (!open) return null;

  const handleSubscribe = async (planId: PlanTier) => {
    setLoadingPlan(planId);
    setErrorMsg(null);
    setSuccessMsg(null);

    try {
      await loadRazorpay();

      const headers: Record<string, string> = {
        "Content-Type": "application/json",
      };
      if (token) {
        headers["Authorization"] = `Bearer ${token}`;
      }

      // 1. Create Order
      const orderRes = await fetch("/api/subscription/create-order", {
        method: "POST",
        headers,
        credentials: "include",
        body: JSON.stringify({ planId, interval }),
      });

      if (!orderRes.ok) {
        const err = await orderRes.json().catch(() => ({}));
        throw new Error(err.error || "Failed to initialize payment order.");
      }

      const orderData = await orderRes.json();

      // Helper to finalize verification
      const completeVerification = async (verifyPayload: any) => {
        const verifyRes = await fetch("/api/subscription/verify", {
          method: "POST",
          headers,
          credentials: "include",
          body: JSON.stringify(verifyPayload),
        });

        if (!verifyRes.ok) {
          const vErr = await verifyRes.json().catch(() => ({}));
          throw new Error(vErr.error || "Payment verification failed.");
        }

        const verifyData = await verifyRes.json();
        if (verifyData.verified) {
          const activatedSub: UserSubscription = {
            tier: planId,
            interval,
            expiresAt:
              verifyData.expiresAt ||
              new Date(
                Date.now() + (interval === "yearly" ? 365 : 30) * 86400000
              ).toISOString(),
          };

          saveStoredSubscription(activatedSub);
          window.dispatchEvent(new Event("storage"));
          onSubscriptionUpdated(activatedSub);

          setSuccessMsg(
            `${PRICING_PLANS[planId].name} (${interval === "yearly" ? "Yearly" : "Monthly"}) activated successfully! All features are unlocked.`
          );

          setTimeout(() => {
            onOpenChange(false);
          }, 1800);
        } else {
          throw new Error(verifyData.error || "Verification unconfirmed.");
        }
      };

      // Simulated sandbox handler
      if (orderData.isSimulated || orderData.simulated || !(window as any).Razorpay) {
        await completeVerification({
          razorpay_order_id: orderData.orderId,
          razorpay_payment_id: `pay_sim_${Date.now()}`,
          razorpay_signature: "simulated_signature",
          planId,
          interval,
        });
        return;
      }

      // 2. Real Razorpay modal (opens in-app without leaving the page)
      const options = {
        key: orderData.keyId,
        amount: orderData.amount,
        currency: orderData.currency,
        name: "Neurovia Care",
        description: `${PRICING_PLANS[planId].name} Plan (${interval === "yearly" ? "Yearly" : "Monthly"})`,
        order_id: orderData.orderId,
        handler: async function (response: any) {
          try {
            await completeVerification({
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
              planId,
              interval,
            });
          } catch (vErr: any) {
            setErrorMsg(vErr.message || "Payment verification error.");
          } finally {
            setLoadingPlan(null);
          }
        },
        modal: {
          ondismiss: function () {
            setLoadingPlan(null);
          },
        },
        theme: {
          color: "#0099FF",
        },
      };

      const rzp = new (window as any).Razorpay(options);
      rzp.on("payment.failed", function (failRes: any) {
        setLoadingPlan(null);
        setErrorMsg(failRes.error?.description || "Payment could not be completed.");
      });
      rzp.open();
    } catch (err: any) {
      setErrorMsg(err.message || "An unexpected error occurred.");
      setLoadingPlan(null);
    }
  };

  const planTiers: PlanTier[] = ["normal", "lite", "pro"];

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-[120] flex items-center justify-center p-3 sm:p-5 bg-ink/70 backdrop-blur-xs animate-in fade-in duration-200"
      onClick={() => onOpenChange(false)}
    >
      <div
        className="w-full max-w-4xl bg-surface rounded-3xl border border-line p-5 sm:p-8 shadow-2xl text-ink relative max-h-[92dvh] overflow-y-auto flex flex-col justify-between"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Close Button */}
        <button
          type="button"
          onClick={() => onOpenChange(false)}
          className="absolute top-4 right-4 w-10 h-10 min-h-[40px] min-w-[40px] rounded-full bg-sky-50 hover:bg-sky-100 text-ink-soft hover:text-ink flex items-center justify-center transition border border-line cursor-pointer"
          aria-label="Close plans"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Modal Header */}
        <div className="space-y-3 pr-10">
          <div className="flex items-center gap-2">
            <span className="text-xs uppercase font-extrabold tracking-wider px-2.5 py-0.5 rounded-full bg-sky-100 text-sky border border-sky-200">
              In-App Plan Access
            </span>
            <span className="text-xs text-ink-soft">· Stay on this page</span>
          </div>
          <h2 className="font-heading text-2xl sm:text-3xl font-bold text-ink tracking-tight">
            Choose Your Family Care Plan
          </h2>
          <p className="text-xs sm:text-sm text-ink-soft leading-relaxed max-w-2xl">
            Upgrade or switch plans instantly without leaving your dashboard or losing your session. Payments are processed securely via 256-bit encrypted Razorpay.
          </p>

          {/* Current Active Plan Status Strip */}
          <div className="p-3.5 rounded-2xl bg-sky-50 border border-sky-200/80 text-xs sm:text-sm flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 text-ink font-semibold">
              {activeTier === "none" ? (
                <>
                  <Lock className="w-4 h-4 text-accent shrink-0" />
                  <span>
                    Current Status: <strong className="text-accent">No Active Plan (Features Locked)</strong>. Choose an option below to activate.
                  </span>
                </>
              ) : (
                <>
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>
                    Current Plan: <strong>{PRICING_PLANS[activeTier]?.name} ({activeInterval === "yearly" ? "Yearly" : "Monthly"})</strong>
                    {subscriptionExpiresAt
                      ? ` · Valid until ${new Date(subscriptionExpiresAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}`
                      : ""}
                  </span>
                </>
              )}
            </div>
            {activeTier !== "none" && (
              <span className="text-xs font-bold text-emerald-800 bg-emerald-100/80 px-2.5 py-1 rounded-full self-start sm:self-auto shrink-0">
                Active Member
              </span>
            )}
          </div>
        </div>

        {/* Success or Error Notice */}
        {successMsg && (
          <div className="my-4 p-4 rounded-2xl bg-emerald-50 border border-emerald-300 text-emerald-900 text-sm font-semibold flex items-center gap-3 animate-in fade-in">
            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
            <span>{successMsg}</span>
          </div>
        )}

        {errorMsg && (
          <div className="my-4 p-4 rounded-2xl bg-red-50 border border-red-200 text-red-800 text-sm font-medium flex items-center gap-3 animate-in fade-in">
            <span className="w-2 h-2 rounded-full bg-red-600 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Interval Billing Selector Toggle */}
        <div className="my-5 flex items-center justify-center">
          <div className="inline-flex items-center bg-white border border-slate-200 rounded-full p-1 shadow-xs">
            <button
              type="button"
              onClick={() => setInterval("monthly")}
              className={`px-5 py-2 rounded-full text-xs sm:text-sm font-bold transition ${
                interval === "monthly"
                  ? "bg-slate-900 text-white shadow-xs"
                  : "text-ink-soft hover:text-ink"
              }`}
            >
              Billed monthly
            </button>
            <button
              type="button"
              onClick={() => setInterval("yearly")}
              className={`px-5 py-2 rounded-full text-xs sm:text-sm font-bold transition flex items-center gap-2 ${
                interval === "yearly"
                  ? "bg-slate-900 text-white shadow-xs"
                  : "text-ink-soft hover:text-ink"
              }`}
            >
              <span>Billed yearly</span>
              <span className="text-[10px] uppercase font-extrabold bg-emerald-500 text-white px-2 py-0.5 rounded-full">
                Save 17%
              </span>
            </button>
          </div>
        </div>

        {/* Plans Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-5 my-2">
          {planTiers.map((pId) => {
            const plan = PRICING_PLANS[pId];
            const price = getPrice(pId, interval);
            const isCurrent = activeTier === pId && activeInterval === interval;
            const isFeatured = pId === "lite" || pId === "pro";
            const isLoading = loadingPlan === pId;

            return (
              <div
                key={pId}
                className={`p-5 rounded-3xl border flex flex-col justify-between transition relative ${
                  isCurrent
                    ? "bg-emerald-500/10 border-emerald-400 ring-2 ring-emerald-500/20 shadow-sm"
                    : pId === "pro"
                    ? "bg-surface border-sky-500/40 shadow-sm ring-1 ring-sky-500/20"
                    : pId === "lite"
                    ? "bg-surface border-sky-300 dark:border-sky-500/30 shadow-sm"
                    : "bg-surface border-line"
                }`}
              >
                {/* Popular or Pro Badge */}
                {pId === "lite" && (
                  <span className="absolute -top-3 left-6 text-[10px] font-extrabold uppercase tracking-wider bg-sky text-white px-3 py-1 rounded-full shadow-xs">
                    Caregiver Favorite
                  </span>
                )}
                {pId === "pro" && (
                  <span className="absolute -top-3 left-6 text-[10px] font-extrabold uppercase tracking-wider bg-slate-900 text-white px-3 py-1 rounded-full shadow-xs">
                    Clinical Grade
                  </span>
                )}

                <div className="space-y-3">
                  <div className="flex items-center justify-between pt-1">
                    <div className="flex items-center gap-2">
                      {pId === "normal" && <Sparkles className="w-4 h-4 text-ink-soft" />}
                      {pId === "lite" && <Zap className="w-4 h-4 text-sky" />}
                      {pId === "pro" && <ShieldCheck className="w-4 h-4 text-emerald-600" />}
                      <h3 className="font-heading font-bold text-lg text-ink">
                        {plan.name}
                      </h3>
                    </div>
                    {isCurrent && (
                      <span className="text-[11px] font-extrabold text-emerald-700 bg-emerald-100 px-2.5 py-0.5 rounded-full flex items-center gap-1">
                        <Check className="w-3 h-3" /> Current
                      </span>
                    )}
                  </div>

                  <p className="text-xs text-ink-soft leading-snug min-h-[32px]">
                    {plan.tagline}
                  </p>

                  <div className="py-2 border-y border-line/60">
                    <div className="flex items-baseline gap-1.5">
                      <span className="font-heading text-3xl font-extrabold text-ink tabular-nums">
                        {formatINR(price)}
                      </span>
                      <span className="text-xs text-ink-soft font-semibold">
                        {interval === "yearly" ? "/ year" : "/ month"}
                      </span>
                    </div>
                    {interval === "yearly" && (
                      <span className="text-[10px] text-ink-soft block mt-0.5">
                        Yearly rate ({formatINR(plan.monthlyPrice)}/mo standard)
                      </span>
                    )}
                  </div>

                  <ul className="text-xs text-ink-soft space-y-2 pt-1">
                    {plan.features.slice(0, 4).map((f, fIdx) => (
                      <li key={fIdx} className="flex items-start gap-2">
                        <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                        <span className="text-ink leading-tight">{f.text}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="pt-5 mt-4 border-t border-line">
                  {isCurrent ? (
                    <div className="w-full py-2.5 px-3 rounded-xl bg-emerald-100 text-emerald-800 text-xs font-bold text-center">
                      ✓ Active On This Account
                    </div>
                  ) : (
                    <button
                      type="button"
                      disabled={isLoading || loadingPlan !== null}
                      onClick={() => handleSubscribe(pId)}
                      className={`w-full min-h-[44px] py-2.5 px-4 rounded-xl font-bold text-xs sm:text-sm shadow-xs transition flex items-center justify-center gap-2 cursor-pointer ${
                        pId === "pro"
                          ? "bg-slate-900 hover:bg-black text-white"
                          : pId === "lite"
                          ? "bg-sky hover:bg-sky-600 text-white"
                          : "bg-surface hover:bg-slate-100 text-ink border border-line"
                      } disabled:opacity-50 disabled:cursor-not-allowed`}
                    >
                      {isLoading ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" />
                          <span>Opening Gateway…</span>
                        </>
                      ) : (
                        <>
                          <span>
                            {activeTier === "none"
                              ? `Activate ${plan.name} (${formatINR(price)})`
                              : `Switch to ${plan.name} (${formatINR(price)})`}
                          </span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </>
                      )}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Security & Support Guarantee */}
        <div className="pt-4 mt-3 border-t border-line flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-ink-soft">
          <div className="flex items-center gap-2">
            <Shield className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>RBI-compliant 256-bit encrypted checkout. Instant activation, no reload.</span>
          </div>
          <span className="font-semibold text-ink">
            Cancel anytime &bull; 14-day family reassurance guarantee
          </span>
        </div>
      </div>
    </div>
  );
}
