/** @type {import('next').NextConfig} */
const nextConfig = {
  typescript: {
    ignoreBuildErrors: true,
  },
  images: {
    // Optimisation on (founder, 2026-12-01): photos are resized per screen and served as WebP.
    // Quality 85 keeps them looking as good as the originals at a fraction of the weight.
    qualities: [85],
    formats: ['image/webp'],
  },
}

export default nextConfig
