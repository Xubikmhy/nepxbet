import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",
  typescript: {
    ignoreBuildErrors: true,
  },
  reactStrictMode: false,
  allowedDevOrigins: [
    "https://preview-chat-0487f880-2fed-456a-a72b-ec0d895ac024.space.z.ai",
  ],
};

export default nextConfig;
