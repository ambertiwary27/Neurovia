import type { NextConfig } from "next";

// Enforced per-request nonce Content-Security-Policy is generated in proxy.ts (lib/security/csp.ts).
const securityHeaders = [
  {
    key: "Strict-Transport-Security",
    value: "max-age=63072000; includeSubDomains; preload",
  },
  {
    key: "X-Content-Type-Options",
    value: "nosniff",
  },
  {
    key: "X-Frame-Options",
    value: "SAMEORIGIN",
  },
  {
    key: "Referrer-Policy",
    value: "strict-origin-when-cross-origin",
  },
  {
    key: "Permissions-Policy",
    value: 'camera=(self), microphone=(self), geolocation=(self), payment=(self "https://checkout.razorpay.com")',
  },
  {
    key: "X-Permitted-Cross-Domain-Policies",
    value: "none",
  },
];

const nextConfig: NextConfig = {
  // Keep the database CA in every deployed API function.
  outputFileTracingIncludes: {
    "/api/**/*": ["./prod-ca-2021.crt"],
  },
  async redirects() {
    return [
      {
        source: "/refund",
        destination: "/refund-policy",
        permanent: true,
      },
    ];
  },
  async headers() {
    const rawAppUrl =
      process.env.NEXT_PUBLIC_APP_URL || "https://neurovia-care.vercel.app";
    let allowedOrigin = "https://neurovia-care.vercel.app";
    try {
      const parsed = new URL(rawAppUrl);
      if (parsed.origin && parsed.origin !== "null") {
        allowedOrigin = parsed.origin;
      }
    } catch {
      allowedOrigin = "https://neurovia-care.vercel.app";
    }
    return [
      {
        source: "/api/:path*",
        headers: [
          {
            key: "Access-Control-Allow-Origin",
            value: allowedOrigin,
          },
          {
            key: "Vary",
            value: "Origin",
          },
          {
            key: "Access-Control-Allow-Methods",
            value: "GET, POST, PUT, DELETE, OPTIONS",
          },
          {
            key: "Access-Control-Allow-Headers",
            value: "Content-Type, Authorization, Idempotency-Key",
          },
        ],
      },
      {
        source: "/(.*)",
        headers: securityHeaders,
      },
    ];
  },
};

export default nextConfig;
