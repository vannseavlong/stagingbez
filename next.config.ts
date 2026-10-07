import type { NextConfig } from "next";
import { SERVICE_SLUGS } from "./lib/services";
import { getMediaSlug } from "./lib/media";
import mediaEn from "./app/translations/English/media.json";

const nextConfig: NextConfig = {
  allowedDevOrigins: ["10.2.20.196"],
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "**",
      },
    ],
    deviceSizes: [640, 750, 828, 1080, 1200, 1920, 2048, 3840],
    imageSizes: [16, 32, 48, 64, 96, 128, 256, 384],
    formats: ["image/avif", "image/webp"],
    minimumCacheTTL: 60 * 60 * 24, // 1 day caching for optimized images
  },
  reactStrictMode: true,
  poweredByHeader: false,
  // Old numeric service URLs (/km/service-detail/3) -> slug URLs (/km/services/office-cleaning)
  // Old numeric media URLs (/km/media-detail/3) -> slug URLs (/km/media/general-cleaning-vs-deep-cleaning)
  async redirects() {
    const services = Object.entries(SERVICE_SLUGS).map(([id, slug]) => ({
      source: `/:lang(en|km)/service-detail/${id}`,
      destination: `/:lang/services/${slug}`,
      permanent: true,
    }));
    const media = mediaEn.articles.map((a) => ({
      source: `/:lang(en|km)/media-detail/${a.id}`,
      destination: `/:lang/media/${getMediaSlug(a.id)}`,
      permanent: true,
    }));
    return [...services, ...media];
  },
};

export default nextConfig;
