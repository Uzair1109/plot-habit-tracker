import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  // Pin file tracing to this project so a lockfile in a parent folder cannot
  // widen the traced workspace root (keeps builds and Vercel deploys predictable).
  outputFileTracingRoot: process.cwd(),
};

export default nextConfig;
