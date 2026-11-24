import { NextResponse } from "next/server";
import { checkAuthRateLimit, getClientIp, recordAuthFailure, recordAuthSuccess } from "@/lib/rate-limit";
import { signupInputSchema, validateStrict } from "@/lib/validation";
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

  // Strict schema validation (type, length, format, age confirmation, DPDP/COPPA consent)
  const validation = validateStrict(signupInputSchema, rawBody);
  if (!validation.success) {
    return NextResponse.json(
      { error: validation.error, validationErrors: validation.errors },
      { status: 400 }
    );
  }

  const {
    email,
    password,
    name,
    portal,
    turnstileToken,
    ageCategory,
    guardianName,
    guardianRelationship,
    consentVersion,
  } = validation.data;

  // Cloudflare Turnstile bot verification (Task 6.3)
  const turnstileCheck = await verifyTurnstileToken(turnstileToken, ip);
  if (!turnstileCheck.success) {
    return NextResponse.json(
      { error: turnstileCheck.error || "Bot verification challenge failed." },
      { status: 403 }
    );
  }

  // Rate limiting with exponential backoff on auth routes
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
  const consentTimestamp = new Date().toISOString();
  const { data, error } = await supabase.auth.signUp({
    email: email.trim(),
    password,
    options: {
      data: {
        full_name: (name || "").trim(),
        age_category: ageCategory || "adult_18_plus",
        guardian_name: guardianName || null,
        guardian_relationship: guardianRelationship || null,
        consent_timestamp: consentTimestamp,
        consent_version: consentVersion || "2026.1",
      },
      emailRedirectTo: `${origin}/auth/callback${portal === "doctor" ? "?portal=doctor" : ""}`,
    },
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
    user: data.user,
    session: data.session,
  });
}
