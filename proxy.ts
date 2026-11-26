import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { checkRequestRateLimit, getClientIp } from "@/lib/rate-limit";
import { buildCspHeader, generateNonce } from "@/lib/security/csp";

function isRateLimitedRoute(pathname: string, request: NextRequest): boolean {
  const isPrefetch =
    request.headers.get("next-router-prefetch") === "1" ||
    request.headers.get("purpose") === "prefetch";
  if (isPrefetch) return false;

  return (
    pathname === "/" ||
    pathname.startsWith("/auth") ||
    pathname.startsWith("/dashboard") ||
    pathname.startsWith("/api/")
  );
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
        rateLimitResult.error || "Too many requests. Please try again later.",
        {
          status: 429,
          headers: {
            "Content-Type": "text/plain",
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
