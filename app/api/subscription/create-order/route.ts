import { NextResponse } from "next/server";
import { getPrice, PlanTier, BillingInterval, PRICING_PLANS } from "@/lib/pricing";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { planId, interval = "monthly" } = body as {
      planId: PlanTier;
      interval: BillingInterval;
    };

    if (!planId || !PRICING_PLANS[planId]) {
      return NextResponse.json({ error: "Invalid plan specified." }, { status: 400 });
    }

    if (interval !== "monthly" && interval !== "yearly") {
      return NextResponse.json({ error: "Invalid billing interval." }, { status: 400 });
    }

    const priceInINR = getPrice(planId, interval);
    const amountInPaise = priceInINR * 100; // Razorpay expects amount in smallest currency unit (paise)

    const keyId = process.env.RAZORPAY_KEY_ID || process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID;
    const keySecret = process.env.RAZORPAY_KEY_SECRET;

    // If live/test Razorpay keys are provided, invoke Razorpay Orders API
    if (keyId && keySecret) {
      const authHeader = Buffer.from(`${keyId}:${keySecret}`).toString("base64");
      const orderPayload = {
        amount: amountInPaise,
        currency: "INR",
        receipt: `rcpt_${planId}_${Date.now().toString().slice(-8)}`,
        notes: {
          plan: planId,
          interval,
          platform: "Neurovia",
        },
      };

      const razorpayRes = await fetch("https://api.razorpay.com/v1/orders", {
        method: "POST",
        headers: {
          Authorization: `Basic ${authHeader}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(orderPayload),
      });

      if (!razorpayRes.ok) {
        const errorData = await razorpayRes.json();
        console.error("Razorpay order error:", errorData);
        return NextResponse.json(
          { error: errorData.error?.description || "Failed to create order with Razorpay." },
          { status: 502 }
        );
      }

      const orderData = await razorpayRes.json();

      return NextResponse.json({
        orderId: orderData.id,
        amount: orderData.amount,
        currency: orderData.currency,
        keyId,
        planId,
        interval,
        isSimulated: false,
      });
    }

    // Graceful fallback for sandbox / instant testing when keys are not yet configured in environment
    const simulatedOrderId = `order_sim_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;

    return NextResponse.json({
      orderId: simulatedOrderId,
      amount: amountInPaise,
      currency: "INR",
      keyId: "rzp_test_simulated_key",
      planId,
      interval,
      isSimulated: true,
      message: "Running in sandbox simulation mode. Add RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET for live gateway checkout.",
    });
  } catch (error) {
    console.error("Subscription create-order error:", error);
    return NextResponse.json({ error: "Internal server error while initializing payment." }, { status: 500 });
  }
}
