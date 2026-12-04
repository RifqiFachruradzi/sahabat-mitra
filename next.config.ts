import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  eslint: { ignoreDuringBuilds: true },
  async redirects() {
    return [{ source: "/deal", destination: "/prospect", permanent: true }];
  },
};

export default nextConfig;
