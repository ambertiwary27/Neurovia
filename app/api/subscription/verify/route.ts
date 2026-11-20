import { NextResponse } from "next/server";
import crypto from "crypto";
import { PRICING_PLANS, PlanTier, BillingInterval } from "@/lib/pricing";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const {
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
      planId,
      interval = "monthly",
    } = body as {
      razorpay_order_id: string;
      razorpay_payment_id: string;
      razorpay_signature?: string;
      planId: PlanTier;
      interval: BillingInterval;
    };

    if (!razorpay_order_id || !razorpay_payment_id || !planId) {
      return NextResponse.json({ error: "Missing required verification details." }, { status: 400 });
    }

    if (!PRICING_PLANS[planId]) {
      return NextResponse.json({ error: "Invalid plan identifier." }, { status: 400 });
    }

    // 1. Check if simulated sandbox order
    if (razorpay_order_id.startsWith("order_sim_")) {
      return NextResponse.json({
        verified: true,
        planId,
        interval,
        status: "active",
        paymentId: razorpay_payment_id,
        orderId: razorpay_order_id,
        activatedAt: new Date().toISOString(),
        expiresAt: new Date(Date.now() + (interval === "yearly" ? 365 : 30) * 24 * 60 * 60 * 1000).toISOString(),
        isSimulated: true,
      });
    }

    // 2. Real Razorpay signature verification
    const keySecret = process.env.RAZORPAY_KEY_SECRET;
    if (!keySecret) {
      return NextResponse.json({ error: "Server missing Razorpay secret key." }, { status: 500 });
    }

    if (!razorpay_signature) {
      return NextResponse.json({ error: "Missing payment signature from gateway." }, { status: 400 });
    }

    const generatedSignature = crypto
      .createHmac("sha256", keySecret)
      .update(`${razorpay_order_id}|${razorpay_payment_id}`)
      .digest("hex");

    if (generatedSignature !== razorpay_signature) {
      return NextResponse.json({ error: "Invalid cryptographic signature. Payment verification failed." }, { status: 400 });
    }

    // Verified successfully
    return NextResponse.json({
      verified: true,
      planId,
      interval,
      status: "active",
      paymentId: razorpay_payment_id,
      orderId: razorpay_order_id,
      activatedAt: new Date().toISOString(),
      expiresAt: new Date(Date.now() + (interval === "yearly" ? 365 : 30) * 24 * 60 * 60 * 1000).toISOString(),
      isSimulated: false,
    });
  } catch (error) {
    console.error("Subscription verification error:", error);
    return NextResponse.json({ error: "Internal server error during verification." }, { status: 500 });
  }
}
