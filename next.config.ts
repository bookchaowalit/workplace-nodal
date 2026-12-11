import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  // Sentry's diagnostics hooks resolve their worker by package name at runtime.
  serverExternalPackages: ["@sentry/server-runtime-injection"],
};

export default nextConfig;

