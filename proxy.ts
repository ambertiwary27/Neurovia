import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { checkRequestRateLimit, getClientIp } from "@/lib/rate-limit";
import { buildCspHeader, generateNonce } from "@/lib/security/csp";

function isRateLimitedRoute(pathname: string, request: NextRequest): boolean {
  const isPrefetch =
    request.headers.get("next-router-prefetch") === "1" ||
    request.headers.get("purpose") === "prefetch";
  if (isPrefetch) return false;

  const isReadMethod = request.method === "GET" || request.method === "HEAD";
  if (pathname === "/" && isReadMethod) return false;
  if (pathname.startsWith("/auth") && isReadMethod) return false;

  return (
    pathname.startsWith("/auth") ||
    pathname.startsWith("/dashboard") ||
    pathname.startsWith("/api/")
  );
}

function buildRateLimitHtml(message: string, retryAfterSeconds: number): string {
  const safeSeconds = Math.max(1, Math.min(300, Math.round(retryAfterSeconds || 15)));
  const escapedMessage = message
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <meta http-equiv="refresh" content="${safeSeconds}" />
  <title>Please wait — Neurovia</title>
  <style>
    body { margin: 0; min-height: 100vh; display: grid; place-items: center; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; background: #FDFDFE; color: #0F2A44; padding: 24px; }
    .card { max-width: 440px; width: 100%; background: #FFFFFF; border: 1px solid #E2E8F0; border-radius: 20px; padding: 32px; box-shadow: 0 10px 30px rgba(15, 42, 68, 0.06); text-align: center; }
    h1 { font-size: 20px; margin: 0 0 10px; }
    p { font-size: 15px; line-height: 1.55; color: #475569; margin: 0 0 20px; }
    a { display: inline-block; background: #E8250E; color: #FFFFFF; text-decoration: none; font-weight: 600; font-size: 14px; padding: 11px 22px; border-radius: 999px; }
  </style>
</head>
<body>
  <div class="card">
    <h1>Taking a quick breather</h1>
    <p>${escapedMessage}</p>
    <a href="">Try again</a>
  </div>
</body>
</html>`;
}

export async function proxy(request: NextRequest) {
  const pathname = request.nextUrl.pathname;
  const ip = getClientIp(request);

  const nonce = generateNonce();
  const isHttps =
    request.nextUrl.protocol === "https:" ||
    request.headers.get("x-forwarded-proto") === "https";
  const cspHeader = buildCspHeader({ nonce, isHttps });
  const cspHeaderName =
    process.env.CSP_REPORT_ONLY === "true"
      ? "Content-Security-Policy-Report-Only"
      : "Content-Security-Policy";

  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-nonce", nonce);

  const createNextResponse = () =>
    NextResponse.next({
      request: {
        headers: requestHeaders,
      },
    });

  let response = createNextResponse();
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

  if (!url || !key) {
    if (!pathname.startsWith("/auth") && !pathname.startsWith("/api/")) {
      const redirect = NextResponse.redirect(new URL("/auth?error=configuration", request.url));
      redirect.headers.set(cspHeaderName, cspHeader);
      return redirect;
    }
    response.headers.set(cspHeaderName, cspHeader);
    response.headers.set("Cache-Control", "private, no-store");
    return response;
  }

  const client = createServerClient(url, key, {
    cookieOptions: {
      path: "/",
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
    },
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll(values) {
        values.forEach(({ name, value }) => request.cookies.set(name, value));
        response = createNextResponse();
        values.forEach(({ name, value, options }) =>
          response.cookies.set(name, value, {
            ...options,
            path: "/",
            sameSite: "lax",
            secure: process.env.NODE_ENV === "production",
          })
        );
      },
    },
  });

  const {
    data: { user },
  } = await client.auth.getUser();

  // Rate Limiting Evaluation on app/auth/API routes
  if (isRateLimitedRoute(pathname, request)) {
    const rateLimitResult = checkRequestRateLimit({
      pathname,
      method: request.method,
      ip,
      userId: user?.id,
      isAuthenticated: Boolean(user),
    });

    if (!rateLimitResult.allowed) {
      if (pathname.startsWith("/api/")) {
        return NextResponse.json(
          {
            error: rateLimitResult.error || "Too many requests. Please try again later.",
            retryAfter: rateLimitResult.retryAfter,
          },
          {
            status: 429,
            headers: {
              ...rateLimitResult.headers,
              [cspHeaderName]: cspHeader,
            },
          }
        );
      }

      return new NextResponse(
        buildRateLimitHtml(
          rateLimitResult.error || "Too many requests. Please try again later.",
          rateLimitResult.retryAfter ?? 15
        ),
        {
          status: 429,
          headers: {
            "Content-Type": "text/html; charset=utf-8",
            ...rateLimitResult.headers,
            [cspHeaderName]: cspHeader,
          },
        }
      );
    }

    for (const [headerName, headerValue] of Object.entries(rateLimitResult.headers)) {
      response.headers.set(headerName, headerValue);
    }
  }

  // Dashboard protection: anonymous requests redirect to /auth
  if (!user && pathname.startsWith("/dashboard")) {
    const isDevPreview =
      process.env.NODE_ENV !== "production" &&
      request.cookies.get("neurovia_dev_preview")?.value === "1";
    if (!isDevPreview) {
      const redirect = NextResponse.redirect(new URL("/auth", request.url));
      response.cookies.getAll().forEach((c) => redirect.cookies.set(c));
      redirect.headers.set(cspHeaderName, cspHeader);
      return redirect;
    }
  }

  // Logged-in root redirect: authenticated users opening / are routed to /dashboard
  if (user && pathname === "/") {
    const redirect = NextResponse.redirect(new URL("/dashboard", request.url));
    response.cookies.getAll().forEach((c) => redirect.cookies.set(c));
    redirect.headers.set(cspHeaderName, cspHeader);
    return redirect;
  }

  response.headers.set(cspHeaderName, cspHeader);
  response.headers.set("Cache-Control", "private, no-store");
  return response;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|sw\\.js|sw-register\\.js|manifest\\.webmanifest|robots\\.txt|sitemap\\.xml|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|woff2?)$).*)",
  ],
};
