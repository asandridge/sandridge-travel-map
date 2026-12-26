import type { NextConfig } from "next";

// GitHub Pages serves this project at https://<user>.github.io/sandridge-travel-map/,
// so production builds live under that path. `npm run dev` stays at the site root.
const basePath = process.env.NODE_ENV === "production" ? "/sandridge-travel-map" : "";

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
