import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // The E2E suite builds into its own folder so it never touches `.next` (see docs/e2e.md).
  distDir: process.env.NEXT_DIST_DIR || ".next",
  cacheComponents: true,
  partialPrefetching: true,
  experimental: {
    // Keep visited dynamic pages (library, stats…) in the browser so returning to
    // them is instant instead of showing the loading state again.
    staleTimes: { dynamic: 1800 },
  },
  images: {
    // OAuth profile pictures
    remotePatterns: [
      { protocol: "https", hostname: "lh3.googleusercontent.com" },
      { protocol: "https", hostname: "avatars.githubusercontent.com" },
    ],
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
