import type { NextConfig } from 'next';
import { existsSync } from 'node:fs';
import { join } from 'node:path';

// Keep the previous homepage available until the full landing bundle is installed.
const landingFiles = [
  'index.html', 'assets/index-DOW9plsC.css', 'assets/index-FVvjuyJz.js',
  'assets/product-BKJd12cp.js', 'cow-face.webp', 'cow-static.webp',
  'eye-left.webp', 'eye-right.webp', 'favicon.webp', 'meadow.webp', 'smile.webp',
];
const nextConfig: NextConfig = {
  reactStrictMode: true,
  async rewrites() {
    const installed = landingFiles.every(file => existsSync(join(process.cwd(), 'public', 'landing', file)));
    return {
      beforeFiles: installed ? [{ source: '/', destination: '/landing/index.html' }] : [],
      afterFiles: [],
      fallback: [],
    };
  },
};
export default nextConfig;
