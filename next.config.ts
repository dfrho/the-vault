import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Emit a self-contained server bundle for the Docker runner stage.
  output: "standalone",
  experimental: {
    // Server Actions receive file uploads; allow a little headroom over the
    // per-file cap enforced in code.
    serverActions: {
      bodySizeLimit: "12mb",
    },
  },
};

export default nextConfig;
