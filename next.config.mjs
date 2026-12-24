import { withPayload } from '@payloadcms/next/withPayload'

/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    // Optimisation on (founder, 2026-12-01): photos are resized per screen and served as WebP.
    // Quality 85 keeps them looking as good as the originals at a fraction of the weight.
    qualities: [85],
    formats: ['image/webp'],
  },
}

export default withPayload(nextConfig, { devBundleServerPackages: false })
