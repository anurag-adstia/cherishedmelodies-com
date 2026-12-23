import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Old single-funnel paths go to funnel A (see app/lib/funnels.ts).
  async redirects() {
    return [
      { source: "/products/personalized-song", destination: "/cherished-musical-memories/0560zbddh", permanent: false },
      { source: "/pages/preview", destination: "/cherished-musical-memories/0560zbddh/preview", permanent: false },
      // Funnel A's landing page is the root.
      { source: "/landers/0560zbddh", destination: "/", permanent: true },
      // The song form used to live at /quiz; old links and emails keep working.
      { source: "/quiz/:path*", destination: "/cherished-musical-memories/:path*", permanent: true },
    ];
  },
};

export default nextConfig;
