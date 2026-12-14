import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

/** @type {import('next').NextConfig} */
const nextConfig = {
  // Resolve dynamic profile metadata before streaming so missing profiles return HTTP 404.
  htmlLimitedBots: /.*/,
  experimental: { serverActions: { bodySizeLimit: '4mb' } },
  outputFileTracingRoot: __dirname,
  images: {
    imageSizes: [16, 32, 48, 64, 96, 128, 256, 384, 480, 512],
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'fyexdnjvxphhgestfvrt.supabase.co',
        port: '',
        pathname: '/storage/v1/object/public/**',
      },
    ],
  },
  // Segurança: Mantendo headers, mas permitindo deploy com erros de lint legados
  typescript: {
    ignoreBuildErrors: false,
  },
  eslint: {
    ignoreDuringBuilds: true,
  },
  async headers() {
    return [
      { source: '/:path(dashboard|admin|management|login|signup|auth|api|streetup)/:rest*', headers: [{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }] },
      {
        source: '/(.*)',
        headers: [
          {
            key: 'X-Frame-Options',
            value: 'DENY',
          },
          {
            key: 'X-Content-Type-Options',
            value: 'nosniff',
          },
          {
            key: 'Referrer-Policy',
            value: 'strict-origin-when-cross-origin',
          },
          {
            key: 'Permissions-Policy',
            value: 'camera=(), microphone=(), geolocation=()',
          },
        ],
      },
    ];
  },
};

export default nextConfig;
