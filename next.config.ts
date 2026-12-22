import type { NextConfig } from 'next';
import { buildSecurityHeaders } from './src/lib/security/security-headers';

const securityHeaders = buildSecurityHeaders({
  nodeEnv: process.env.NODE_ENV,
  siteUrl: process.env.NEXT_PUBLIC_SITE_URL,
  apiBaseUrl: process.env.NEXT_PUBLIC_API_BASE_URL,
  enableHsts: process.env.HEROINE_ENABLE_HSTS === 'true',
}).filter((h) => h.key !== 'Content-Security-Policy');

const nextConfig: NextConfig = {
  images: {
    formats: ['image/avif', 'image/webp'],
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'lh3.googleusercontent.com',
      },
    ],
  },
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: securityHeaders,
      },
    ];
  },
};

export default nextConfig;
