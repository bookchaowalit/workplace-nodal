import type { NextConfig } from "next";

// File names in public/fonts hold a content hash (app/fonts.css).
const FONT_CACHE = {
  source: "/fonts/:file*",
  headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }],
};

const nextConfig: NextConfig = {
  async headers() {
    return [FONT_CACHE];
  },
  reactStrictMode: true,
  // Sentry's diagnostics hooks resolve their worker by package name at runtime.
  serverExternalPackages: ["@sentry/server-runtime-injection"],
};

export default nextConfig;

