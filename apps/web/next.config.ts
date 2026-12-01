import type { NextConfig } from 'next';

const apiOrigin = process.env.API_ORIGIN?.trim() || 'http://127.0.0.1:3001';

const nextConfig: NextConfig = {
  agentRules: false,
  devIndicators: false,
  poweredByHeader: false,
  async rewrites() {
    return [
      {
        source: '/api/v1/:path*',
        destination: new URL('/api/v1/:path*', apiOrigin).href,
      },
    ];
  },
};

export default nextConfig;
