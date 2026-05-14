import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  typescript: {
    ignoreBuildErrors: true,
  },
  reactStrictMode: false,
  allowedDevOrigins: [
    ".space-z.ai",
  ],
  serverExternalPackages: ["@prisma/client", "z-ai-web-dev-sdk"],
};

export default nextConfig;
