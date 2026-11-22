import { NextResponse } from "next/server";
import { checkAuthRateLimit, getClientIp, recordAuthFailure, recordAuthSuccess } from "@/lib/rate-limit";
import { resetPasswordInputSchema, validateStrict } from "@/lib/validation";
import { serverSupabase } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const ip = getClientIp(request);
  let rawBody: unknown;

  try {
    rawBody = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON request body." }, { status: 400 });
  }

  // Strict schema validation (type, length, format)
  const validation = validateStrict(resetPasswordInputSchema, rawBody);
  if (!validation.success) {
    return NextResponse.json(
      { error: validation.error, validationErrors: validation.errors },
      { status: 400 }
    );
  }

  const { email } = validation.data;

  // Rate limiting with exponential backoff on password reset
  const rateLimitCheck = checkAuthRateLimit({ ip, account: email });
  if (!rateLimitCheck.allowed) {
    return NextResponse.json(
      {
        error: rateLimitCheck.error,
        retryAfter: rateLimitCheck.retryAfter,
        backoffActive: rateLimitCheck.backoffActive,
      },
      {
        status: 429,
        headers: rateLimitCheck.headers,
      }
    );
  }

  const supabase = await serverSupabase();
  if (!supabase) {
    return NextResponse.json({ error: "Authentication service is unconfigured." }, { status: 503 });
  }

  const origin = new URL(request.url).origin;
  const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
    redirectTo: `${origin}/auth/callback?recovery=1`,
  });

  if (error) {
    const failure = recordAuthFailure(email, ip);
    return NextResponse.json(
      {
        error: error.message,
        retryAfter: failure.retryAfterSeconds,
      },
      {
        status: failure.backoffActive ? 429 : 400,
        headers: failure.backoffActive && failure.retryAfterSeconds
          ? { "Retry-After": String(failure.retryAfterSeconds) }
          : {},
      }
    );
  }

  recordAuthSuccess(email, ip);

  return NextResponse.json({
    success: true,
    message: `A recovery code has been sent to ${email}.`,
  });
}
