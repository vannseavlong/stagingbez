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
  async headers() {
    // Unhashed static assets: 30 days so a replaced file still reaches users within a month
    const staticCache = [{ key: "Cache-Control", value: "public, max-age=2592000, stale-while-revalidate=86400" }];
    return [
      { source: "/images/:path*", headers: staticCache },
      { source: "/icons/:path*", headers: staticCache },
    ];
  },
  poweredByHeader: false,
  // Old numeric service URLs (/km/service-detail/3) -> slug URLs (/km/services/office-cleaning)
  // Old numeric media URLs (/km/media-detail/3) -> slug URLs (/km/media/instant-cleaning-vs-deep-cleaning for the retired article 3)
  async redirects() {
    const services = Object.entries(SERVICE_SLUGS).map(([id, slug]) => ({
      source: `/:lang(en|km|zh)/service-detail/${id}`,
      destination: `/:lang/services/${slug}`,
      permanent: true,
    }));
    // Old numeric URLs under /services/ (/en/services/8) -> slug URLs
    const numericServiceRedirects = [...Object.entries(SERVICE_SLUGS), ["1", SERVICE_SLUGS[9]]].map(([id, slug]) => ({
      source: `/:lang(en|km|zh)/services/${id}`,
      destination: `/:lang/services/${slug}`,
      permanent: true,
    }));
    // Singular/legacy prefixes (/en/service/8, /en/service/ac-cleaning, /en/service-detail/ac-cleaning) -> /services/{slug}
    const legacyPrefixes = ["service", "service-detail"];
    const legacyPrefixRedirects = legacyPrefixes.flatMap((prefix) => [
      ...Object.entries(SERVICE_SLUGS).flatMap(([id, slug]) => [
        { source: `/:lang(en|km|zh)/${prefix}/${slug}`, destination: `/:lang/services/${slug}`, permanent: true },
        ...(prefix === "service" ? [{ source: `/:lang(en|km|zh)/${prefix}/${id}`, destination: `/:lang/services/${slug}`, permanent: true }] : []),
      ]),
      ...(prefix === "service" ? [{ source: `/:lang(en|km|zh)/${prefix}/1`, destination: `/:lang/services/${SERVICE_SLUGS[9]}`, permanent: true }] : []),
      { source: `/:lang(en|km|zh)/${prefix}/general-cleaning`, destination: `/:lang/services/${SERVICE_SLUGS[9]}`, permanent: true },
    ]);
    // Add explicit redirects for discontinued services
    const extraServiceRedirects = [
      {
        source: `/:lang(en|km|zh)/service-detail/1`,
        destination: `/:lang/services/${SERVICE_SLUGS[9]}`,
        permanent: true,
      },
      {
        source: `/:lang(en|km|zh)/services/general-cleaning`,
        destination: `/:lang/services/${SERVICE_SLUGS[9]}`,
        permanent: true,
      },
      // Pest Control (5) is discontinued: its URLs return 410 Gone in middleware.ts
      // Old privacy URL from the previous site
      {
        source: `/en-privacy-and-policy`,
        destination: `/en/privacy-policy`,
        permanent: true,
      },
    ];
    const media = mediaEn.articles.map((a) => {
      // Redirect obsolete General Cleaning vs Deep Cleaning article to Instant vs Deep
      if (a.id === 3) {
        return {
          source: `/:lang(en|km|zh)/media-detail/${a.id}`,
          destination: `/:lang/media/${getMediaSlug(11)}`,
          permanent: true,
        };
      }
      return {
        source: `/:lang(en|km|zh)/media-detail/${a.id}`,
        destination: `/:lang/media/${getMediaSlug(a.id)}`,
        permanent: true,
      };
    });
    // Also redirect media slug for the old article
    const extraMediaRedirects = [
      {
        source: `/:lang(en|km|zh)/media/general-cleaning-vs-deep-cleaning`,
        destination: `/:lang/media/${getMediaSlug(11)}`,
        permanent: true,
      },
    ];
    const mediaListing = {
      source: `/:lang(en|km|zh)/media`,
      destination: `/:lang/media-page`,
      permanent: true,
    };
    return [...services, ...numericServiceRedirects, ...legacyPrefixRedirects, ...extraServiceRedirects, ...media, ...extraMediaRedirects, mediaListing];
  },
};

export default nextConfig;
