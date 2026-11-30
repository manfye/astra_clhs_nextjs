/** @type {import('next').NextConfig} */
const config = {
  // This app prerenders a handful of pages. Extra workers spend more time
  // starting Next.js than they save on static generation.
  experimental: { cpus: 2 },
  async headers() {
    if (process.env.NODE_ENV === 'development') return [];
    const immutableAssets = [
      '/campus/campus/campus-overview-:hash([a-f0-9]{16}).glb',
      '/campus/campus/surface-detail-:hash([a-f0-9]{16}).bin',
      '/campus/modules/:chunk([a-zA-Z0-9-]+-[A-Z0-9]{8}).mjs',
    ];
    return immutableAssets.map(source => ({
      source,
      headers: [{ key: 'Cache-Control', value: 'public, max-age=31536000, immutable' }],
    }));
  },
};

export default config;
