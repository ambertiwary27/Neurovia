import { NextResponse } from "next/server";
import crypto from "crypto";
import { verifyPaymentInputSchema, validateStrict } from "@/lib/validation";
import { getAuthenticatedUser } from "@/lib/server/auth";
import { systemTransaction } from "@/lib/server/runtime";
import { getPrice, BillingInterval } from "@/lib/pricing";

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
    if (razorpay_order_id.startsWith("order_sim_") || razorpay_signature === "simulated_signature" || razorpay_payment_id.startsWith("pay_sim")) {
      if (isProduction || !allowSimulation) {
        return NextResponse.json(
          { error: "Payment simulation is disabled in production." },
          { status: 403 }
        );
      }

      const durationDays = interval === "yearly" ? 365 : 30;
      const now = new Date();
      let expiresAt = new Date(now.getTime() + durationDays * 24 * 60 * 60 * 1000);

      try {
        await systemTransaction(async (sql) => {
          // Check existing active subscription to extend
          const existing = await sql`
            SELECT current_period_end FROM subscriptions
            WHERE user_id = ${user.id}::uuid AND status = 'active' AND current_period_end > now()
            ORDER BY current_period_end DESC LIMIT 1
          `;
          if (existing.length > 0 && new Date(existing[0].current_period_end) > now) {
            expiresAt = new Date(new Date(existing[0].current_period_end).getTime() + durationDays * 24 * 60 * 60 * 1000);
          }

          // Mark payment captured
          await sql`
            UPDATE payments
            SET status = 'captured', payment_id = ${razorpay_payment_id}, updated_at = now()
            WHERE order_id = ${razorpay_order_id} AND user_id = ${user.id}::uuid
          `;

          // Insert active subscription
          await sql`
            INSERT INTO subscriptions (
              user_id, plan_id, interval, status, current_period_start, current_period_end, payment_id
            ) VALUES (
              ${user.id}::uuid, ${planId}, ${interval}, 'active', now(), ${expiresAt.toISOString()}, ${razorpay_payment_id}
            )
          `;
        });
      } catch (dbErr) {
        console.warn("Could not record simulated subscription in DB:", dbErr);
      }

      return NextResponse.json({
        verified: true,
        planId,
        interval,
        status: "active",
        paymentId: razorpay_payment_id,
        orderId: razorpay_order_id,
        activatedAt: now.toISOString(),
        expiresAt: expiresAt.toISOString(),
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

    // 5. Razorpay Gateway API verification (Verify payment was actually captured with right amount)
    const keyId = process.env.RAZORPAY_KEY_ID || process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID;
    const expectedPriceInPaise = getPrice(planId, interval) * 100;

    if (keyId && keySecret) {
      const authHeader = Buffer.from(`${keyId}:${keySecret}`).toString("base64");
      const rzpPaymentRes = await fetch(`https://api.razorpay.com/v1/payments/${razorpay_payment_id}`, {
        headers: { Authorization: `Basic ${authHeader}` },
      });

      if (rzpPaymentRes.ok) {
        const paymentData = await rzpPaymentRes.json();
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

    // 6. Database Verification, Idempotency & Extension
    const durationDays = interval === "yearly" ? 365 : 30;
    const now = new Date();
    let expiresAt = new Date(now.getTime() + durationDays * 24 * 60 * 60 * 1000);

    try {
      await systemTransaction(async (sql) => {
        // Verify order ownership
        const orderRows = await sql`
          SELECT user_id, amount, status FROM payments WHERE order_id = ${razorpay_order_id}
        `;
        if (orderRows.length > 0) {
          const order = orderRows[0];
          if (order.user_id !== user.id) {
            throw new Error("ORDER_OWNERSHIP_MISMATCH");
          }
          if (order.status === "captured") {
            // Already fulfilled idempotently
            const existingSub = await sql`
              SELECT plan_id, interval, current_period_end FROM subscriptions
              WHERE payment_id = ${razorpay_payment_id} AND user_id = ${user.id}::uuid
              LIMIT 1
            `;
            if (existingSub.length > 0) {
              expiresAt = new Date(existingSub[0].current_period_end);
              return;
            }
          }
        }

        // Check active subscription to extend
        const existingActive = await sql`
          SELECT current_period_end FROM subscriptions
          WHERE user_id = ${user.id}::uuid AND status = 'active' AND current_period_end > now()
          ORDER BY current_period_end DESC LIMIT 1
        `;
        if (existingActive.length > 0 && new Date(existingActive[0].current_period_end) > now) {
          expiresAt = new Date(new Date(existingActive[0].current_period_end).getTime() + durationDays * 24 * 60 * 60 * 1000);
        }

        // Update payment status
        await sql`
          UPDATE payments
          SET status = 'captured', payment_id = ${razorpay_payment_id}, signature = ${razorpay_signature}, updated_at = now()
          WHERE order_id = ${razorpay_order_id} AND user_id = ${user.id}::uuid
        `;

        // Insert new active subscription
        await sql`
          INSERT INTO subscriptions (
            user_id, plan_id, interval, status, current_period_start, current_period_end, payment_id
          ) VALUES (
            ${user.id}::uuid, ${planId}, ${interval}, 'active', now(), ${expiresAt.toISOString()}, ${razorpay_payment_id}
          )
        `;
      });
    } catch (err: any) {
      if (err.message === "ORDER_OWNERSHIP_MISMATCH") {
        return NextResponse.json({ error: "Order does not belong to the authenticated user." }, { status: 403 });
      }
      console.warn("Database error during subscription activation:", err);
    }

    return NextResponse.json({
      verified: true,
      planId,
      interval,
      status: "active",
      paymentId: razorpay_payment_id,
      orderId: razorpay_order_id,
      activatedAt: now.toISOString(),
      expiresAt: expiresAt.toISOString(),
      isSimulated: false,
    });
  } catch (error) {
    console.error("Subscription verification error:", error);
    return NextResponse.json({ error: "Internal server error during verification." }, { status: 500 });
  }
}
