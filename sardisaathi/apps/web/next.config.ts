import path from 'node:path';
import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  distDir: process.env.NODE_ENV === 'development' ? '.next-dev' : '.next',
  outputFileTracingRoot: path.resolve(__dirname, '../..'),
  devIndicators: false,
  // Keep recently visited routes compiled while switching between demo workspaces.
  onDemandEntries: { maxInactiveAge: 10 * 60_000, pagesBufferLength: 24 },
  webpack(config) {
    config.resolve.extensionAlias = {
      ...config.resolve.extensionAlias,
      '.js': ['.js', '.ts', '.tsx'],
    };
    return config;
  },
  transpilePackages: ['@sardisaathi/shared-contracts'],
};

export default nextConfig;
