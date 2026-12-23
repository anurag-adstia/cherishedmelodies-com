import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Old single-funnel paths go to funnel A (see app/lib/funnels.ts).
  async redirects() {
    return [
      { source: "/products/personalized-song", destination: "/quiz/0560zbddh", permanent: false },
      { source: "/pages/preview", destination: "/quiz/0560zbddh/preview", permanent: false },
    ];
  },
};

export default nextConfig;
