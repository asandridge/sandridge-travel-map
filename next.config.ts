import type { NextConfig } from "next";

// GitHub Pages serves this project from the root of its custom domain
// (https://travel.alexsandridge.com), so no base path is needed. If the site ever
// moves back to https://<user>.github.io/sandridge-travel-map/, set this to
// "/sandridge-travel-map" for production builds.
const basePath = "";

const nextConfig: NextConfig = {
  // Build a static site into ./out (no server needed). Static export doesn't support
  // cacheComponents / partialPrefetching yet, so those stay off.
  output: "export",
  basePath,
  env: { NEXT_PUBLIC_BASE_PATH: basePath },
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
