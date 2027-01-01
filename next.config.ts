import type { NextConfig } from 'next';

const isDev = process.env.NODE_ENV === 'development';
const devApiHost = process.env.DEV_API_HOST || '127.0.0.1';
const devApiPort = process.env.DEV_API_PORT || '8000';

const nextConfig: NextConfig = {
  trailingSlash: false,
  images: { unoptimized: true },
  ...(isDev
    ? {
        async rewrites() {
          return [{ source: '/api/:path*', destination: `http://${devApiHost}:${devApiPort}/api/:path*` }];
        },
      }
    : { output: 'export' as const }),
};

export default nextConfig;
