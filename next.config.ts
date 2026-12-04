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
    // Vercel's image optimizer is currently rejected by the R2 origin.
    // Keep media available by serving its source URLs directly.
    unoptimized: true,
    remotePatterns: [
      { protocol: 'https', hostname: FLEET_MEDIA_HOST, pathname: '/**', search: '' },
    ],
  },
};

export default nextConfig;
