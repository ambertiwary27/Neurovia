import { NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/lib/server/auth";
import { systemTransaction } from "@/lib/server/runtime";
import { getPlanFeatures, PlanTier, BillingInterval } from "@/lib/pricing";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const { user } = await getAuthenticatedUser(request);
    if (!user) {
      return NextResponse.json({ error: "Sign in required" }, { status: 401 });
    }

    let activeSub: {
      tier: PlanTier;
      interval: BillingInterval;
      expiresAt: string;
      status: string;
    } | null = null;

    try {
      await systemTransaction(async (sql) => {
        // Query active subscription that has not expired
        const rows = await sql`
          SELECT plan_id, interval, current_period_end, status
          FROM subscriptions
          WHERE user_id = ${user.id}::uuid AND status = 'active' AND current_period_end > now()
          ORDER BY current_period_end DESC LIMIT 1
        `;

        if (rows.length > 0) {
          activeSub = {
            tier: rows[0].plan_id as PlanTier,
            interval: rows[0].interval as BillingInterval,
            expiresAt: new Date(rows[0].current_period_end).toISOString(),
            status: rows[0].status,
          };
        }
      });
    } catch (dbErr) {
      console.warn("Could not query subscriptions from DB:", dbErr);
    }

    const effectiveTier: PlanTier | "none" = activeSub ? (activeSub as { tier: PlanTier }).tier : "none";
    const features = getPlanFeatures(effectiveTier);

    return NextResponse.json({
      authenticated: true,
      userId: user.id,
      subscription: activeSub,
      effectiveTier,
      features,
    });
  } catch (error) {
    console.error("Subscription status error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
