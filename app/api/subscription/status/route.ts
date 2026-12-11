import { NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/lib/server/auth";
import { getPlanFeatures, type ActiveTier } from "@/lib/pricing";
import {
  getEffectiveUserSubscription,
  isUserEligibleForNormalTrial,
} from "@/lib/server/subscriptions";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const { user } = await getAuthenticatedUser(request);
    if (!user) {
      return NextResponse.json({ error: "Sign in required" }, { status: 401 });
    }

    const [activeSub, trialEligible] = await Promise.all([
      getEffectiveUserSubscription(user.id),
      isUserEligibleForNormalTrial(user.id),
    ]);
    const effectiveTier: ActiveTier = activeSub ? activeSub.tier : "none";
    const features = getPlanFeatures(effectiveTier);

    return NextResponse.json(
      {
        authenticated: true,
        userId: user.id,
        subscription: activeSub,
        effectiveTier,
        trialEligible,
        features,
      },
      { headers: { "Cache-Control": "private, no-store" } }
    );
  } catch (error) {
    console.error("Subscription status error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
