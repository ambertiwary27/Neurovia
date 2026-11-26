import { NextResponse } from "next/server";
import { getPrice, BillingInterval } from "@/lib/pricing";
import { createOrderInputSchema, validateStrict } from "@/lib/validation";
import { getAuthenticatedUser } from "@/lib/server/auth";
import { systemTransaction } from "@/lib/server/runtime";
import { getClientIp } from "@/lib/rate-limit";
import { limitAction } from "@/lib/server/rate-limit";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    // 1. Authenticate user
    const { user } = await getAuthenticatedUser(request);
    if (!user) {
      return NextResponse.json({ error: "Sign in required to initiate subscription." }, { status: 401 });
    }

    // Rate limit per-IP and per-account for order creation
    const ip = getClientIp(request);
    const [ipLimit, accountLimit] = await Promise.all([
      limitAction("payment", `ip:${ip}`),
      limitAction("payment", `user:${user.id}`),
    ]);
    const denied = !ipLimit.success ? ipLimit : !accountLimit.success ? accountLimit : null;
    if (denied) {
      return NextResponse.json(
        { error: "Too many payment attempts. Please wait a moment before trying again." },
        {
          status: 429,
          headers: { "Retry-After": String(denied.retryAfterSeconds || 60) },
        }
      );
    }

    // 2. Validate input schema
    const body = await request.json();
    const validation = validateStrict(createOrderInputSchema, body);
    if (!validation.success) {
      return NextResponse.json(
        { error: validation.error, validationErrors: validation.errors },
        { status: 400 }
      );
    }

    const planId = validation.data.planId;
    const interval: BillingInterval = validation.data.interval || "monthly";

    // 3. Server-side price calculation (Never trust client amount)
    const priceInINR = getPrice(planId, interval);
    const amountInPaise = priceInINR * 100;

    const keyId = process.env.RAZORPAY_KEY_ID || process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID;
    const keySecret = process.env.RAZORPAY_KEY_SECRET;

    const isProduction = process.env.NODE_ENV === "production";
    const allowSimulation = process.env.ALLOW_PAYMENT_SIMULATION === "true";

    // 4. Real Razorpay Orders API
    if (keyId && keySecret) {
      const authHeader = Buffer.from(`${keyId}:${keySecret}`).toString("base64");
      const receipt = `rcpt_${planId}_${Date.now().toString().slice(-8)}`;
      const orderPayload = {
        amount: amountInPaise,
        currency: "INR",
        receipt,
        notes: {
          userId: user.id,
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
        const errorData = await razorpayRes.json().catch(() => ({}));
        console.error("Razorpay order creation failed:", {
          status: razorpayRes.status,
          code: errorData?.error?.code,
        });
        return NextResponse.json(
          { error: errorData.error?.description || "Failed to create order with Razorpay." },
          { status: 502 }
        );
      }

      const orderData = await razorpayRes.json();

      // Persist order in database
      try {
        await systemTransaction(async (sql) => {
          await sql`
            INSERT INTO payments (
              user_id, order_id, amount, currency, plan_id, interval, status, receipt, raw_response
            ) VALUES (
              ${user.id}::uuid, ${orderData.id}, ${amountInPaise}, 'INR', ${planId}, ${interval}, 'created', ${receipt}, ${sql.json(orderData)}
            )
          `;
        });
      } catch (dbErr) {
        console.warn("Could not persist payment record to DB (continuing for order checkout):", dbErr);
      }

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

    // 5. Simulation Guard: Only permitted when NOT in production AND simulation explicitly allowed
    if (!isProduction && allowSimulation) {
      const simulatedOrderId = `order_sim_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
      
      try {
        await systemTransaction(async (sql) => {
          await sql`
            INSERT INTO payments (
              user_id, order_id, amount, currency, plan_id, interval, status, receipt
            ) VALUES (
              ${user.id}::uuid, ${simulatedOrderId}, ${amountInPaise}, 'INR', ${planId}, ${interval}, 'created', ${`rcpt_sim_${Date.now()}`}
            )
          `;
        });
      } catch (dbErr) {
        console.warn("Could not persist simulated payment record:", dbErr);
      }

      return NextResponse.json({
        orderId: simulatedOrderId,
        amount: amountInPaise,
        currency: "INR",
        keyId: "rzp_test_simulated_key",
        planId,
        interval,
        isSimulated: true,
        message: "Sandbox payment simulation active (development only).",
      });
    }

    // Production without configured credentials
    return NextResponse.json(
      { error: "Payment gateway credentials are not configured on the server." },
      { status: 503 }
    );
  } catch (error) {
    console.error("Subscription create-order error:", error);
    return NextResponse.json({ error: "Internal server error while initializing payment." }, { status: 500 });
  }
}
