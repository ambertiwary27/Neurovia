import { NextResponse } from "next/server";
import crypto from "crypto";
import { verifyPaymentInputSchema, validateStrict } from "@/lib/validation";
import { getAuthenticatedUser } from "@/lib/server/auth";
import { getPrice, type BillingInterval } from "@/lib/pricing";
import { activateCapturedPayment } from "@/lib/server/subscriptions";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    // 1. Authenticate user
    const { user } = await getAuthenticatedUser(request);
    if (!user) {
      return NextResponse.json({ error: "Sign in required to verify subscription." }, { status: 401 });
    }

    // 2. Validate input schema
    const body = await request.json();
    const validation = validateStrict(verifyPaymentInputSchema, body);
    if (!validation.success) {
      return NextResponse.json(
        { error: validation.error, validationErrors: validation.errors },
        { status: 400 }
      );
    }

    const {
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
      planId,
    } = validation.data;
    const interval: BillingInterval = validation.data.interval || "monthly";

    const isProduction = process.env.NODE_ENV === "production";
    const allowSimulation = process.env.ALLOW_PAYMENT_SIMULATION === "true";

    // 3. Handle Simulation Mode
    if (
      razorpay_order_id.startsWith("order_sim_") ||
      razorpay_signature === "simulated_signature" ||
      razorpay_payment_id.startsWith("pay_sim")
    ) {
      if (isProduction || !allowSimulation) {
        return NextResponse.json(
          { error: "Payment simulation is disabled in production." },
          { status: 403 }
        );
      }

      const result = await activateCapturedPayment({
        userId: user.id,
        orderId: razorpay_order_id,
        paymentId: razorpay_payment_id,
        signature: razorpay_signature,
        planId,
        interval,
      });

      return NextResponse.json({
        verified: true,
        planId,
        interval,
        status: "active",
        paymentId: razorpay_payment_id,
        orderId: razorpay_order_id,
        activatedAt: result.activatedAt,
        expiresAt: result.expiresAt,
        isSimulated: true,
      });
    }

    // 4. Real Razorpay Signature Verification using timingSafeEqual
    const keySecret = process.env.RAZORPAY_KEY_SECRET;
    if (!keySecret) {
      return NextResponse.json({ error: "Server missing Razorpay secret key." }, { status: 500 });
    }

    if (!razorpay_signature) {
      return NextResponse.json({ error: "Missing payment signature from gateway." }, { status: 400 });
    }

    const expectedSignature = crypto
      .createHmac("sha256", keySecret)
      .update(`${razorpay_order_id}|${razorpay_payment_id}`)
      .digest("hex");

    const expectedBuf = Buffer.from(expectedSignature, "utf8");
    const actualBuf = Buffer.from(razorpay_signature, "utf8");

    if (expectedBuf.length !== actualBuf.length || !crypto.timingSafeEqual(expectedBuf, actualBuf)) {
      return NextResponse.json(
        { error: "Invalid cryptographic signature. Payment verification failed." },
        { status: 400 }
      );
    }

    // 5. Razorpay Gateway API verification (Verify payment was captured with expected amount)
    const keyId = process.env.RAZORPAY_KEY_ID || process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID;
    const expectedPriceInPaise = getPrice(planId, interval) * 100;
    let verifiedPaymentPayload: unknown = undefined;

    if (keyId && keySecret) {
      const authHeader = Buffer.from(`${keyId}:${keySecret}`).toString("base64");
      const rzpPaymentRes = await fetch(`https://api.razorpay.com/v1/payments/${razorpay_payment_id}`, {
        headers: { Authorization: `Basic ${authHeader}` },
        cache: "no-store",
      });

      if (rzpPaymentRes.ok) {
        const paymentData = await rzpPaymentRes.json();
        verifiedPaymentPayload = paymentData;
        if (paymentData.status !== "captured" && paymentData.status !== "authorized") {
          return NextResponse.json(
            { error: `Payment is not in captured status (current: ${paymentData.status}).` },
            { status: 400 }
          );
        }
        if (paymentData.amount !== expectedPriceInPaise) {
          return NextResponse.json(
            { error: `Payment amount (${paymentData.amount}) does not match expected plan price (${expectedPriceInPaise}).` },
            { status: 400 }
          );
        }
        if (paymentData.order_id && paymentData.order_id !== razorpay_order_id) {
          return NextResponse.json(
            { error: "Payment does not match the specified order ID." },
            { status: 400 }
          );
        }
      }
    }

    // 6. Database Verification, Idempotency & Atomic Subscription Activation
    let activation: { activatedAt: string; expiresAt: string; alreadyFulfilled: boolean };
    try {
      activation = await activateCapturedPayment({
        userId: user.id,
        orderId: razorpay_order_id,
        paymentId: razorpay_payment_id,
        signature: razorpay_signature,
        planId,
        interval,
        amountInPaise: expectedPriceInPaise,
        rawResponse: verifiedPaymentPayload,
      });
    } catch (err: unknown) {
      if (err instanceof Error && err.message === "ORDER_OWNERSHIP_MISMATCH") {
        return NextResponse.json(
          { error: "Order does not belong to the authenticated user." },
          { status: 403 }
        );
      }
      console.error("Database error during subscription activation:", err);
      return NextResponse.json(
        { error: "Payment verified, but subscription activation failed. Please refresh to reconcile." },
        { status: 500 }
      );
    }

    return NextResponse.json(
      {
        verified: true,
        planId,
        interval,
        status: "active",
        paymentId: razorpay_payment_id,
        orderId: razorpay_order_id,
        activatedAt: activation.activatedAt,
        expiresAt: activation.expiresAt,
        isSimulated: false,
      },
      { headers: { "Cache-Control": "private, no-store" } }
    );
  } catch (error) {
    console.error("Subscription verification error:", error);
    return NextResponse.json({ error: "Internal server error during verification." }, { status: 500 });
  }
}
