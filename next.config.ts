import type { NextConfig } from "next";

const cspHeader = `
  default-src 'self';
  script-src 'self' 'unsafe-inline' 'unsafe-eval' 'wasm-unsafe-eval' https://checkout.razorpay.com https://unpkg.com;
  style-src 'self' 'unsafe-inline' https://fonts.googleapis.com https://unpkg.com;
  img-src 'self' data: blob: https://*.tile.openstreetmap.org https://unpkg.com https://*.supabase.co https://checkout.razorpay.com;
  font-src 'self' https://fonts.gstatic.com data:;
  connect-src 'self' https://*.supabase.co wss://*.supabase.co https://api.razorpay.com https://lumberjack.razorpay.com https://checkout.razorpay.com https://api.callmebot.com https://www.fast2sms.com;
  frame-src 'self' https://api.razorpay.com https://checkout.razorpay.com;
  worker-src 'self' blob:;
  media-src 'self' blob: data:;
  object-src 'none';
  base-uri 'self';
  form-action 'self' https://wa.me;
`
  .replace(/\s{2,}/g, " ")
  .trim();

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
    value: "camera=(self), microphone=(self), geolocation=(self), payment=(self 'https://checkout.razorpay.com')",
  },
  {
    key: "Content-Security-Policy-Report-Only",
    value: cspHeader,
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
    return [
      {
        source: "/(.*)",
        headers: securityHeaders,
      },
    ];
  },
};

export default nextConfig;
