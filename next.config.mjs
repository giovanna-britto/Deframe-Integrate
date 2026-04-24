import { fileURLToPath } from 'node:url';

const farcasterMiniAppSolanaStub = fileURLToPath(
  new URL('./lib/emptyFarcasterMiniAppSolana.ts', import.meta.url),
);

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: false,
  turbopack: {
    resolveAlias: {
      '@farcaster/mini-app-solana': farcasterMiniAppSolanaStub,
    },
  },
  webpack: (config) => {
    config.resolve.alias = {
      ...(config.resolve.alias ?? {}),
      '@farcaster/mini-app-solana': farcasterMiniAppSolanaStub,
    };

    return config;
  },
};

export default nextConfig;
