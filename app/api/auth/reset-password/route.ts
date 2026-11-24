import { NextResponse } from "next/server";
import { checkAuthRateLimit, getClientIp, recordAuthFailure, recordAuthSuccess } from "@/lib/rate-limit";
import { resetPasswordInputSchema, validateStrict } from "@/lib/validation";
import { serverSupabase } from "@/lib/supabase/server";
import { verifyTurnstileToken } from "@/lib/server/turnstile";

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

  const { email, turnstileToken } = validation.data;

  // Cloudflare Turnstile bot verification (Task 6.3)
  const turnstileCheck = await verifyTurnstileToken(turnstileToken, ip);
  if (!turnstileCheck.success) {
    return NextResponse.json(
      { error: turnstileCheck.error || "Bot verification challenge failed." },
      { status: 403 }
    );
  }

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
    // Log the error internally for server observability, but never leak account existence to clients
    console.warn("Password reset error for requested address:", error.message);
    const failure = recordAuthFailure(email, ip);
    if (failure.backoffActive && failure.retryAfterSeconds) {
      return NextResponse.json(
        {
          error: "Too many attempts. Please try again later.",
          retryAfter: failure.retryAfterSeconds,
        },
        {
          status: 429,
          headers: { "Retry-After": String(failure.retryAfterSeconds) },
        }
      );
    }
  } else {
    recordAuthSuccess(email, ip);
  }

  // Consistent generic response preventing account enumeration (OWASP ASVS / Auth Cheat Sheet)
  return NextResponse.json({
    success: true,
    message: `If an account exists with ${email}, password reset instructions have been sent.`,
  });
}
