import type { NextConfig } from "next";
const config: NextConfig = {
  turbopack: { root: process.cwd() },
  async rewrites() {
    const upstream = (
      (process.env.NODE_ENV === "development" && process.env.SUPABASE_PROXY_ORIGIN) ||
      process.env.NEXT_PUBLIC_SUPABASE_URL || ""
    ).replace(/\/$/, "");
    if (!upstream) return [];
    return ["auth", "rest", "storage", "functions"].map((service) => ({
      source: `/supabase/${service}/v1/:path*`,
      destination: `${upstream}/${service}/v1/:path*`,
    }));
  },
};
export default config;
