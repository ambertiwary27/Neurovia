import "server-only";
import { getPrice, type BillingInterval, type PlanTier } from "@/lib/pricing";
import { systemTransaction } from "@/lib/server/runtime";

const TIER_PRIORITY: Record<PlanTier, number> = {
  normal: 1,
  lite: 2,
  pro: 3,
};

function isValidPlanTier(value: unknown): value is PlanTier {
  return value === "normal" || value === "lite" || value === "pro";
}

function isValidInterval(value: unknown): value is BillingInterval {
  return value === "monthly" || value === "yearly";
}

export interface ActivateCapturedPaymentInput {
  userId: string;
  orderId: string;
  paymentId: string;
  signature?: string;
  planId: PlanTier;
  interval: BillingInterval;
  amountInPaise?: number;
  receipt?: string;
  rawResponse?: unknown;
}

export interface ActivateCapturedPaymentResult {
  activatedAt: string;
  expiresAt: string;
  alreadyFulfilled: boolean;
}

/**
 * Atomically records a captured payment and creates (or extends) the user's
 * active subscription idempotently.
 */
export async function activateCapturedPayment(
  input: ActivateCapturedPaymentInput
): Promise<ActivateCapturedPaymentResult> {
  const {
    userId,
    orderId,
    paymentId,
    signature,
    planId,
    interval,
    amountInPaise = getPrice(planId, interval) * 100,
    receipt,
    rawResponse,
  } = input;

  const durationDays = interval === "yearly" ? 365 : 30;
  const now = new Date();
  let activatedAt = now.toISOString();
  let expiresAt = new Date(now.getTime() + durationDays * 24 * 60 * 60 * 1000).toISOString();
  let alreadyFulfilled = false;

  await systemTransaction(async (sql) => {
    // 1. Verify existing order ownership if order row already exists
    const orderRows = await sql`
      SELECT user_id, status FROM payments WHERE order_id = ${orderId} LIMIT 1
    `;
    if (orderRows.length > 0 && String(orderRows[0].user_id) !== String(userId)) {
      throw new Error("ORDER_OWNERSHIP_MISMATCH");
    }

    // 2. Check idempotency by payment_id
    const existingSubByPayment = await sql`
      SELECT current_period_start, current_period_end
      FROM subscriptions
      WHERE payment_id = ${paymentId} AND user_id = ${userId}::uuid
      ORDER BY created_at DESC LIMIT 1
    `;

    // Always ensure payment row exists & is captured BEFORE referencing payment_id in subscriptions
    await sql`
      INSERT INTO payments (
        user_id, order_id, payment_id, amount, currency, plan_id, interval, status, receipt, signature, raw_response
      ) VALUES (
        ${userId}::uuid,
        ${orderId},
        ${paymentId},
        ${amountInPaise},
        'INR',
        ${planId},
        ${interval},
        'captured',
        ${receipt ?? null},
        ${signature ?? null},
        ${rawResponse !== undefined ? sql.json(rawResponse as never) : null}
      )
      ON CONFLICT (order_id) DO UPDATE SET
        status = 'captured',
        payment_id = COALESCE(payments.payment_id, EXCLUDED.payment_id),
        signature = COALESCE(EXCLUDED.signature, payments.signature),
        raw_response = COALESCE(EXCLUDED.raw_response, payments.raw_response),
        updated_at = now()
    `;

    if (existingSubByPayment.length > 0) {
      activatedAt = new Date(existingSubByPayment[0].current_period_start as string).toISOString();
      expiresAt = new Date(existingSubByPayment[0].current_period_end as string).toISOString();
      alreadyFulfilled = true;
      return;
    }

    // 3. If switching plans or billing intervals, supersede previous own active plans so the switch takes effect immediately.
    // Only extend current_period_end when renewing the exact same plan_id and interval.
    const existingActive = await sql`
      SELECT id, plan_id, interval, current_period_end
      FROM subscriptions
      WHERE user_id = ${userId}::uuid AND status = 'active' AND current_period_end > now()
      ORDER BY current_period_end DESC
    `;

    const isSamePlanRenewal =
      existingActive.length > 0 &&
      existingActive[0].plan_id === planId &&
      existingActive[0].interval === interval;

    if (existingActive.length > 0 && !isSamePlanRenewal) {
      await sql`
        UPDATE subscriptions
        SET status = 'cancelled', updated_at = now()
        WHERE user_id = ${userId}::uuid AND status = 'active'
      `;
    }

    const baseTime =
      isSamePlanRenewal && new Date(existingActive[0].current_period_end as string) > now
        ? new Date(existingActive[0].current_period_end as string)
        : now;

    const computedExpires = new Date(baseTime.getTime() + durationDays * 24 * 60 * 60 * 1000);
    expiresAt = computedExpires.toISOString();

    await sql`
      INSERT INTO subscriptions (
        user_id, plan_id, interval, status, current_period_start, current_period_end, payment_id
      ) VALUES (
        ${userId}::uuid, ${planId}, ${interval}, 'active', ${activatedAt}, ${expiresAt}, ${paymentId}
      )
    `;
  });

  return { activatedAt, expiresAt, alreadyFulfilled };
}

interface RazorpayOrderPaymentEntity {
  id: string;
  order_id?: string;
  amount: number;
  status: string;
  captured?: boolean;
}

/**
 * Reconciles orphaned captured payments or pending Razorpay orders if client-side
 * verification was interrupted (for example during a UPI app switch or login redirect).
 */
export async function reconcilePendingRazorpayOrders(userId: string): Promise<void> {
  // 1. Activate any captured payments that don't yet have a subscription row
  const capturedWithoutSub = await systemTransaction(async (sql) => {
    return await sql`
      SELECT p.order_id, p.payment_id, p.plan_id, p.interval, p.amount
      FROM payments p
      LEFT JOIN subscriptions s ON s.payment_id = p.payment_id
      WHERE p.user_id = ${userId}::uuid
        AND p.status = 'captured'
        AND p.payment_id IS NOT NULL
        AND s.id IS NULL
        AND p.created_at > now() - interval '30 days'
      ORDER BY p.created_at DESC
      LIMIT 5
    `;
  });

  for (const row of capturedWithoutSub) {
    if (isValidPlanTier(row.plan_id) && isValidInterval(row.interval) && row.payment_id) {
      await activateCapturedPayment({
        userId,
        orderId: String(row.order_id),
        paymentId: String(row.payment_id),
        planId: row.plan_id,
        interval: row.interval,
        amountInPaise: Number(row.amount),
      });
    }
  }

  // 2. Check recent 'created' orders directly against Razorpay API
  const keyId = process.env.RAZORPAY_KEY_ID || process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID;
  const keySecret = process.env.RAZORPAY_KEY_SECRET;
  if (!keyId || !keySecret) return;

  const pendingOrders = await systemTransaction(async (sql) => {
    return await sql`
      SELECT order_id, plan_id, interval, amount
      FROM payments
      WHERE user_id = ${userId}::uuid
        AND status = 'created'
        AND order_id LIKE 'order_%'
        AND order_id NOT LIKE 'order_sim_%'
        AND created_at > now() - interval '7 days'
      ORDER BY created_at DESC
      LIMIT 5
    `;
  });

  if (pendingOrders.length === 0) return;

  const authHeader = Buffer.from(`${keyId}:${keySecret}`).toString("base64");

  for (const order of pendingOrders) {
    if (!isValidPlanTier(order.plan_id) || !isValidInterval(order.interval)) continue;
    const expectedPriceInPaise = getPrice(order.plan_id, order.interval) * 100;

    try {
      const rzpRes = await fetch(
        `https://api.razorpay.com/v1/orders/${encodeURIComponent(String(order.order_id))}/payments`,
        {
          headers: { Authorization: `Basic ${authHeader}` },
          cache: "no-store",
        }
      );
      if (!rzpRes.ok) continue;

      const data = (await rzpRes.json()) as { items?: RazorpayOrderPaymentEntity[] };
      const capturedPayment = (data.items || []).find(
        (p) =>
          (p.status === "captured" || p.captured === true) &&
          Number(p.amount) === expectedPriceInPaise &&
          (!p.order_id || p.order_id === order.order_id)
      );

      if (capturedPayment) {
        await activateCapturedPayment({
          userId,
          orderId: String(order.order_id),
          paymentId: capturedPayment.id,
          planId: order.plan_id,
          interval: order.interval,
          amountInPaise: Number(capturedPayment.amount),
          rawResponse: capturedPayment,
        });
      }
    } catch {
      // Best-effort reconciliation; ignore transient Razorpay errors
    }
  }
}

export async function isUserEligibleForNormalTrial(userId: string): Promise<boolean> {
  const rows = await systemTransaction(async (sql) => {
    return await sql`
      SELECT 1 FROM subscriptions
      WHERE user_id = ${userId}::uuid
      LIMIT 1
    `;
  });
  return rows.length === 0;
}

export async function activateNormalFreeTrial(userId: string): Promise<{
  activatedAt: string;
  expiresAt: string;
}> {
  const now = new Date();
  const activatedAt = now.toISOString();
  const expiresAt = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000).toISOString();

  await systemTransaction(async (sql) => {
    const existing = await sql`
      SELECT 1 FROM subscriptions
      WHERE user_id = ${userId}::uuid
      LIMIT 1
    `;
    if (existing.length > 0) {
      throw new Error("TRIAL_ALREADY_USED");
    }

    await sql`
      INSERT INTO subscriptions (
        user_id, plan_id, interval, status, current_period_start, current_period_end, payment_id
      ) VALUES (
        ${userId}::uuid, 'normal', 'monthly', 'active', ${activatedAt}, ${expiresAt}, NULL
      )
    `;
  });

  return { activatedAt, expiresAt };
}

export interface EffectiveSubscriptionInfo {
  tier: PlanTier;
  interval: BillingInterval;
  expiresAt: string;
  status: string;
  sharedViaCareCircle?: boolean;
}

/**
 * Fetches the effective active subscription for the user (including active linked
 * care-circle family members), reconciling pending Razorpay payments first.
 */
export async function getEffectiveUserSubscription(
  userId: string
): Promise<EffectiveSubscriptionInfo | null> {
  try {
    await reconcilePendingRazorpayOrders(userId);
  } catch (reconcileErr) {
    console.warn("Subscription reconciliation warning:", reconcileErr);
  }

  const rows = await systemTransaction(async (sql) => {
    return await sql`
      SELECT
        s.user_id,
        s.plan_id,
        s.interval,
        s.current_period_end,
        s.status,
        (s.user_id = ${userId}::uuid) AS is_owner
      FROM subscriptions s
      WHERE s.status = 'active'
        AND s.current_period_end > now()
        AND (
          s.user_id = ${userId}::uuid
          OR s.user_id IN (
            SELECT caregiver_id FROM caregiver_patient_links
            WHERE patient_id = ${userId}::uuid AND status = 'active'
            UNION
            SELECT patient_id FROM caregiver_patient_links
            WHERE caregiver_id = ${userId}::uuid AND status = 'active'
          )
        )
    `;
  });

  if (rows.length === 0) return null;

  const sorted = [...rows].sort((a, b) => {
    const tierDiff =
      (TIER_PRIORITY[b.plan_id as PlanTier] || 0) -
      (TIER_PRIORITY[a.plan_id as PlanTier] || 0);
    if (tierDiff !== 0) return tierDiff;
    if (Boolean(a.is_owner) !== Boolean(b.is_owner)) {
      return a.is_owner ? -1 : 1;
    }
    return (
      new Date(b.current_period_end as string).getTime() -
      new Date(a.current_period_end as string).getTime()
    );
  });

  const best = sorted[0];
  if (!isValidPlanTier(best.plan_id) || !isValidInterval(best.interval)) {
    return null;
  }

  return {
    tier: best.plan_id,
    interval: best.interval,
    expiresAt: new Date(best.current_period_end as string).toISOString(),
    status: String(best.status),
    sharedViaCareCircle: !best.is_owner,
  };
}

/**
 * Processes Razorpay webhook payment.captured event, ensuring both payment row
 * capture and subscription activation are committed.
 */
export async function handleWebhookPaymentCaptured(payment: {
  id: string;
  order_id?: string;
  amount?: number;
  notes?: Record<string, unknown>;
}): Promise<void> {
  if (!payment?.order_id || !payment?.id) return;

  const existingOrder = await systemTransaction(async (sql) => {
    const rows = await sql`
      SELECT user_id, plan_id, interval, amount
      FROM payments
      WHERE order_id = ${payment.order_id!}
      LIMIT 1
    `;
    return rows[0] || null;
  });

  const userId = existingOrder?.user_id
    ? String(existingOrder.user_id)
    : typeof payment.notes?.userId === "string"
      ? payment.notes.userId
      : null;

  const planCandidate = existingOrder?.plan_id ?? payment.notes?.plan;
  const intervalCandidate = existingOrder?.interval ?? payment.notes?.interval ?? "monthly";

  if (!userId || !isValidPlanTier(planCandidate) || !isValidInterval(intervalCandidate)) {
    return;
  }

  const expectedAmount = getPrice(planCandidate, intervalCandidate) * 100;
  if (typeof payment.amount === "number" && payment.amount !== expectedAmount) {
    console.warn("Webhook amount mismatch ignored for order:", payment.order_id);
    return;
  }

  await activateCapturedPayment({
    userId,
    orderId: payment.order_id,
    paymentId: payment.id,
    planId: planCandidate,
    interval: intervalCandidate,
    amountInPaise: expectedAmount,
    rawResponse: payment,
  });
}
