import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  serverExternalPackages: ['mongoose', 'bcryptjs', 'jsonwebtoken'],
  experimental: {
    cpus: 1,
    optimizePackageImports: ['@phosphor-icons/react'],
  },
};

export default nextConfig;
