import Link from "next/link";
import { ArrowLeft, RefreshCw, AlertTriangle } from "lucide-react";

export const metadata = {
  title: "Cancellation & Refund Policy | Neurovia",
  description: "Subscription cancellation terms and refund policy for the Neurovia cognitive care platform.",
};

export default function RefundPolicyPage() {
  return (
    <div className="min-h-screen bg-[#faf8f5] text-[#29231d] font-sans selection:bg-[#ede5d8]">
      <header className="border-b border-[#e8dfd3] bg-[#faf8f5]/80 backdrop-blur sticky top-0 z-10 px-6 py-4">
        <div className="max-w-4xl mx-auto flex items-center justify-between">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-sm font-medium text-[#615443] hover:text-[#29231d] transition"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Neurovia
          </Link>
          <span className="text-xs font-semibold uppercase tracking-wider text-[#8a7a68]">
            Legal Document
          </span>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-6 py-12 space-y-8">
        <div className="rounded-2xl border border-amber-300 bg-amber-50/80 p-5 flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
          <div className="text-xs text-amber-900 leading-relaxed">
            <strong className="font-semibold block text-sm mb-0.5">
              Draft Policy &mdash; Requires Legal Counsel Review
            </strong>
            This refund and cancellation policy defines our customer care commitments, processing timelines, and exceptions. It must be finalized with merchant banking counsel prior to live payment gateway audits.
          </div>
        </div>

        <div className="space-y-3">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#f0eae1] border border-[#e2d8c9] text-xs font-bold uppercase tracking-widest text-[#8a7a68]">
            <RefreshCw className="w-3.5 h-3.5 text-indigo-700" />
            Billing & Returns
          </div>
          <h1 className="font-serif text-3xl sm:text-4xl font-bold tracking-tight text-[#29231d]">
            Cancellation & Refund Policy
          </h1>
          <p className="text-sm text-[#8a7a68]">
            Last updated: November 22, 2026 &bull; Version 1.0 (Draft)
          </p>
        </div>

        <article className="prose prose-stone max-w-none space-y-6 text-sm text-[#4a3f35] leading-relaxed">
          <section className="space-y-2">
            <h2 className="text-lg font-bold text-[#29231d]">1. Overview</h2>
            <p>
              At Neurovia, we want caregiving families to have peace of mind when using our platform. We aim to be transparent and straightforward regarding subscriptions, cancellation, and refund requests.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-bold text-[#29231d]">2. Subscription Cancellation</h2>
            <p>
              You can cancel your subscription at any time. Because Neurovia subscriptions are pre-paid fixed intervals (monthly or yearly), canceling stops renewal at the end of the current billing cycle. You and your patient will continue to have access to your plan features until the cycle ends.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-bold text-[#29231d]">3. 7-Day Refund Window</h2>
            <p>
              If you accidentally upgraded to a higher tier (Lite or Pro) or encountered technical difficulties that prevented you from using the features, you may request a full refund within <strong>7 days</strong> of the initial purchase date.
            </p>
            <p>
              To initiate a refund, email our support desk at <a href="mailto:support@neurovia.care" className="underline font-medium text-[#29231d]">support@neurovia.care</a> with your registered email and the Razorpay payment ID (e.g. <code>pay_...</code>).
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-bold text-[#29231d]">4. Token Verification Fee Notice</h2>
            <p>
              The &#8377;1 Normal tier is a nominal token access fee designed to verify caregiver identity, reduce bot spam, and bind authorized emergency contact numbers. This &#8377;1 fee is non-refundable once the account has been provisioned.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-bold text-[#29231d]">5. Refund Processing Timeline</h2>
            <p>
              Once approved, refunds are initiated immediately through the Razorpay payment gateway. Depending on your bank or payment method (UPI, NetBanking, RuPay/Visa/MasterCard), the credited amount typically reflects in your original payment account within <strong>5 to 7 business days</strong>.
            </p>
          </section>
        </article>
      </main>
    </div>
  );
}
