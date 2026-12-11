import { NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/lib/server/auth";
import { activateNormalFreeTrial } from "@/lib/server/subscriptions";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const { user } = await getAuthenticatedUser(request);
    if (!user) {
      return NextResponse.json(
        { error: "Sign in required to start your 7-day Normal free trial." },
        { status: 401 }
      );
    }

    const result = await activateNormalFreeTrial(user.id);
    return NextResponse.json({
      activated: true,
      planId: "normal",
      interval: "monthly",
      isTrial: true,
      trialDays: 7,
      activatedAt: result.activatedAt,
      expiresAt: result.expiresAt,
    });
  } catch (error) {
    if (error instanceof Error && error.message === "TRIAL_ALREADY_USED") {
      return NextResponse.json(
        { error: "Your 7-day Normal free trial has already been used or you already have a subscription." },
        { status: 409 }
      );
    }
    console.error("Free trial activation error:", error);
    return NextResponse.json({ error: "Failed to activate free trial." }, { status: 500 });
  }
}
