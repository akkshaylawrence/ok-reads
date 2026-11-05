import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",
  allowedDevOrigins: ["127.0.0.1"],
  experimental: { authInterrupts: true },
  images: {
    minimumCacheTTL: 86_400,
    deviceSizes: [640, 750, 1080, 1440],
  },
};

export default nextConfig;
