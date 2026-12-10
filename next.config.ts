import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  async rewrites() {
    return [{ source: "/ui", destination: "/index.html" }];
  },
};

export default nextConfig;
