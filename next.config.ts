import type { NextConfig } from "next";
import os from "os";

function getLocalNetworkOrigins(): string[] {
  const origins = ["127.0.0.1", "localhost", "0.0.0.0", "*.trycloudflare.com"];
  const nets = os.networkInterfaces();
  for (const list of Object.values(nets)) {
    for (const iface of list ?? []) {
      if (iface.family === "IPv4" && !iface.internal) {
        origins.push(iface.address);
      }
    }
  }
  return origins;
}

const nextConfig: NextConfig = {
  reactStrictMode: true,
  allowedDevOrigins: getLocalNetworkOrigins(),
  images: {
    unoptimized: false,
  },
};

export default nextConfig;
