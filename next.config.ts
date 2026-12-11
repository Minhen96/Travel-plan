import type { NextConfig } from 'next';

// Static export: the whole app is client-side. Cloudflare serves ./out; worker/index.ts handles /api/*.
const nextConfig: NextConfig = {
  reactStrictMode: true,
  output: 'export',
};

export default nextConfig;
