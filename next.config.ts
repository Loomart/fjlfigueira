import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Fotos carregadas no painel podem ter alguns megabytes.
  experimental: {
    serverActions: { bodySizeLimit: "10mb" },
  },
};

export default nextConfig;
