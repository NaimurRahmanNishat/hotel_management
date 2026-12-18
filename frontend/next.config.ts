import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactCompiler: true,
  skipTrailingSlashRedirect: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  async rewrites() {
    const backendOrigin = process.env.INTERNAL_BACKEND_URL;
    if (backendOrigin && process.env.USE_NGINX !== "true") {
      const cleanOrigin = backendOrigin.replace(/\/+$/, "");
      return {
        beforeFiles: [
          {
            source: "/api/v1/:path*/",
            destination: `${cleanOrigin}/api/v1/:path*/`,
          },
          {
            source: "/api/v1/:path*",
            destination: `${cleanOrigin}/api/v1/:path*/`,
          },
          {
            source: "/media/:path*",
            destination: `${cleanOrigin}/media/:path*`,
          },
        ],
      };
    }
    return { beforeFiles: [] };
  },
};

export default nextConfig;
