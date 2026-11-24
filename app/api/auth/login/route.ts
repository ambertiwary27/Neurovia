import { NextResponse } from "next/server";
import { checkAuthRateLimit, getClientIp, recordAuthFailure, recordAuthSuccess } from "@/lib/rate-limit";
import { loginInputSchema, validateStrict } from "@/lib/validation";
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

  // Strict input validation (type, length, format)
  const validation = validateStrict(loginInputSchema, rawBody);
  if (!validation.success) {
    return NextResponse.json(
      { error: validation.error, validationErrors: validation.errors },
      { status: 400 }
    );
  }

  const { email, password, turnstileToken } = validation.data;

  // Cloudflare Turnstile bot verification (Task 6.3)
  const turnstileCheck = await verifyTurnstileToken(turnstileToken, ip);
  if (!turnstileCheck.success) {
    return NextResponse.json(
      { error: turnstileCheck.error || "Bot verification challenge failed." },
      { status: 403 }
    );
  }

  // Check rate limits with exponential backoff on auth routes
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

  const { data, error } = await supabase.auth.signInWithPassword({
    email: email.trim(),
    password,
  });

  if (error) {
    const failure = recordAuthFailure(email, ip);

    if (failure.backoffActive) {
      return NextResponse.json(
        {
          error: `Too many failed login attempts for this account. Exponential backoff active. Please wait ${failure.retryAfterSeconds} seconds before trying again.`,
          retryAfter: failure.retryAfterSeconds,
          backoffActive: true,
        },
        {
          status: 429,
          headers: {
            "Retry-After": String(failure.retryAfterSeconds),
            "X-RateLimit-Backoff": "active",
          },
        }
      );
    }

    const errLower = error.message.toLowerCase();
    let clientMessage = "Invalid email or password. Please check your credentials and try again.";
    if (errLower.includes("email not confirmed")) {
      clientMessage = "Please confirm your email address. Check your inbox for the confirmation link.";
    }

    return NextResponse.json({ error: clientMessage }, { status: 401 });
  }

  // Clear failures upon successful authentication
  recordAuthSuccess(email, ip);

  return NextResponse.json({
    success: true,
    user: data.user,
    session: data.session,
  });
}
