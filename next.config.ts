import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Keep the database CA in every deployed API function.
  outputFileTracingIncludes: {
    "/api/**/*": ["./prod-ca-2021.crt"],
  },
};

export default nextConfig;
