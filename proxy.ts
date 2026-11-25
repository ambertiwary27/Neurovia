import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { checkRequestRateLimit, getClientIp } from "@/lib/rate-limit";

export async function proxy(request: NextRequest) {
  const pathname = request.nextUrl.pathname;
  const ip = getClientIp(request);

  let response = NextResponse.next({ request });
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

  if (!url || !key) {
    return NextResponse.redirect(new URL("/auth?error=configuration", request.url));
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
        response = NextResponse.next({ request });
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

  // Rate Limiting Evaluation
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
          headers: rateLimitResult.headers,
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
        },
      }
    );
  }

  // Inject standard rate limit headers onto successful response
  for (const [headerName, headerValue] of Object.entries(rateLimitResult.headers)) {
    response.headers.set(headerName, headerValue);
  }

  // Dashboard protection: anonymous requests redirect to /auth
  if (!user && pathname.startsWith("/dashboard")) {
    const isDevPreview =
      process.env.NODE_ENV !== "production" &&
      request.cookies.get("neurovia_dev_preview")?.value === "1";
    if (!isDevPreview) {
      const redirect = NextResponse.redirect(new URL("/auth", request.url));
      response.cookies.getAll().forEach((c) => redirect.cookies.set(c));
      return redirect;
    }
  }

  // Logged-in root redirect: authenticated users opening / are routed to /dashboard
  if (user && pathname === "/") {
    const redirect = NextResponse.redirect(new URL("/dashboard", request.url));
    response.cookies.getAll().forEach((c) => redirect.cookies.set(c));
    return redirect;
  }

  response.headers.set("Cache-Control", "private, no-store");
  return response;
}

export const config = {
  matcher: ["/", "/dashboard/:path*", "/api/:path*"],
};

