import type { NextConfig } from "next";
import { FLEET_MEDIA_HOST } from './app/lib/fleet-media';

const nextConfig: NextConfig = {
  experimental: { agentUpgrade: "security" },
  // `GOOGLE_MAPS_API_KEY` is set unprefixed in Vercel, but the Places SDK runs in
  // the browser (PlacesAutocompleteField is a client component). This inlines the
  // value into the client bundle at build time, the same way a NEXT_PUBLIC_ var
  // would. The key is public either way — restrict it by HTTP referrer in the
  // Google Cloud Console.
  env: {
    GOOGLE_MAPS_API_KEY: process.env.GOOGLE_MAPS_API_KEY,
  },
  images: {
    deviceSizes: [480, 640, 800, 960, 1200, 1600, 1920],
    remotePatterns: [
      { protocol: 'https', hostname: FLEET_MEDIA_HOST, pathname: '/**', search: '' },
    ],
  },
  async headers() {
    return [{
      source: '/media/fleet/:file',
      headers: [{ key: 'Cache-Control', value: 'public, max-age=31536000, immutable' }],
    }]
  },
};

export default nextConfig;
