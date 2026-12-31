import type { NextConfig } from "next";

const isCloudflareExport = process.env.CF_EXPORT === "1";

const nextConfig: NextConfig = isCloudflareExport
  ? {
      output: "export",
      images: { unoptimized: true },
      turbopack: {
        rules: {
          "*.css": {
            loaders: ["@tailwindcss/turbopack"],
            as: "*.css",
          },
        },
      },
    }
  : {
      cacheComponents: true,
      partialPrefetching: true,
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
