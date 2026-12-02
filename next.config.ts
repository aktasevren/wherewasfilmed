import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  serverExternalPackages: ['pg'],
  turbopack: {
    root: process.cwd(),
  },
  images: {
    // TMDB görselleri zaten boyutlandırılmış geliyor; Vercel görsel işleme kotasını harcamamak için kapalı.
    unoptimized: true,
  },
  // Vercel deployment için optimize edilmiş ayarlar
  experimental: {
    // Serverless functions için optimize
    serverActions: {
      bodySizeLimit: '2mb',
    },
  },
  // Performance optimizations
  compress: true,
  poweredByHeader: false,
  reactStrictMode: true,
  // swcMinify is enabled by default in Next.js 16, no need to specify
  compiler: {
    removeConsole: process.env.NODE_ENV === 'production',
  },
};

export default nextConfig;
