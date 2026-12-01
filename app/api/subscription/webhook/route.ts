import { NextResponse } from "next/server";
import crypto from "crypto";
import { systemTransaction } from "@/lib/server/runtime";
import { handleWebhookPaymentCaptured } from "@/lib/server/subscriptions";

export const dynamic = "force-dynamic";

// Simple in-memory sliding window for webhook rate limiting (max 120 / min)
const webhookHits: number[] = [];
const WEBHOOK_RATE_LIMIT = 120;
const WEBHOOK_WINDOW_MS = 60 * 1000;

export async function POST(request: Request) {
  // 1. Rate Limiting Check
  const now = Date.now();
  while (webhookHits.length > 0 && webhookHits[0] <= now - WEBHOOK_WINDOW_MS) {
    webhookHits.shift();
  }
  if (webhookHits.length >= WEBHOOK_RATE_LIMIT) {
    return NextResponse.json(
      { error: "Webhook rate limit exceeded" },
      { status: 429, headers: { "Retry-After": "60" } }
    );
  }
  webhookHits.push(now);

  // 2. Body Size Limit (Max 100KB)
  const contentLength = Number(request.headers.get("content-length") || 0);
  if (contentLength > 100 * 1024) {
    return NextResponse.json({ error: "Payload too large" }, { status: 413 });
  }

  const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET;
  if (!webhookSecret) {
    console.error("RAZORPAY_WEBHOOK_SECRET is not configured");
    return NextResponse.json({ error: "Webhook secret unconfigured" }, { status: 503 });
  }

  const signature = request.headers.get("x-razorpay-signature");
  if (!signature) {
    return NextResponse.json({ error: "Missing x-razorpay-signature header" }, { status: 400 });
  }

  // 3. Read raw body text for cryptographic verification
  let rawBody: string;
  try {
    rawBody = await request.text();
  } catch {
    return NextResponse.json({ error: "Could not read request body" }, { status: 400 });
  }

  const expectedSignature = crypto
    .createHmac("sha256", webhookSecret)
    .update(rawBody)
    .digest("hex");

  const expectedBuf = Buffer.from(expectedSignature, "utf8");
  const actualBuf = Buffer.from(signature, "utf8");

  if (expectedBuf.length !== actualBuf.length || !crypto.timingSafeEqual(expectedBuf, actualBuf)) {
    return NextResponse.json({ error: "Invalid webhook signature" }, { status: 400 });
  }

  // 4. Parse payload and process events
  let eventData: any;
  try {
    eventData = JSON.parse(rawBody);
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 });
  }

  const eventType = eventData.event;
  const payload = eventData.payload;

  try {
    if (eventType === "payment.captured") {
      const payment = payload?.payment?.entity;
      if (payment?.order_id && payment?.id) {
        await handleWebhookPaymentCaptured(payment);
      } else if (payment?.order_id) {
        await systemTransaction(async (sql) => {
          await sql`
            UPDATE payments
            SET status = 'captured', payment_id = ${payment.id}, updated_at = now()
            WHERE order_id = ${payment.order_id}
          `;
        });
      }
    } else if (eventType === "payment.failed") {
      const payment = payload?.payment?.entity;
      if (payment?.order_id) {
        await systemTransaction(async (sql) => {
          await sql`
            UPDATE payments
            SET status = 'failed', updated_at = now()
            WHERE order_id = ${payment.order_id}
          `;
        });
      }
    } else if (eventType === "refund.processed") {
      const refund = payload?.refund?.entity;
      if (refund?.payment_id) {
        await systemTransaction(async (sql) => {
          await sql`
            UPDATE payments
            SET status = 'refunded', updated_at = now()
            WHERE payment_id = ${refund.payment_id}
          `;
          await sql`
            UPDATE subscriptions
            SET status = 'cancelled', updated_at = now()
            WHERE payment_id = ${refund.payment_id}
          `;
        });
      }
    }

    return NextResponse.json({ received: true });
  } catch (err) {
    console.error("Error processing Razorpay webhook event:", err);
    return NextResponse.json({ error: "Database transaction error" }, { status: 500 });
  }
}
