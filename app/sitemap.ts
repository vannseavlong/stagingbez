import type { MetadataRoute } from "next";
import { existsSync } from "fs";
import { join } from "path";
import { DEFAULT_LOCALE, LOCALES, PAGES_LAST_MODIFIED, PAGE_LAST_MODIFIED, SITE_URL } from "@/lib/seo";
import { sortDateToIso } from "@/lib/utils";
import { SERVICE_SLUGS } from "@/lib/services";
import { getMediaSlug, onlyPublished } from "@/lib/media";
import { aboutUsImages, collectImagePaths, contactImages, homeImages, serviceImages } from "@/lib/page-images";
import mediaEn from "@/app/translations/English/media.json";
import mediaKm from "@/app/translations/Khmer/media.json";
import mediaZh from "@/app/translations/Chinese/media.json";

type Entry = {
  path: string;
  priority: number;
  // Content exists in one language only; that URL is canonical, so list just it
  only?: string;
  // yyyy-mm-dd; defaults to PAGE_LAST_MODIFIED[path], then PAGES_LAST_MODIFIED
  lastModified?: string;
  images?: (lang: string) => Array<string | undefined>;
};

// Absolute image URLs for files that actually exist in /public (so a renamed or
// deleted image can never end up in the sitemap)
function imageUrls(paths: Array<string | undefined>): string[] | undefined {
  const urls = [...new Set(paths)]
    .filter((p): p is string => !!p && p.startsWith("/"))
    .filter((p) => existsSync(join(process.cwd(), "public", p)))
    .map((p) => `${SITE_URL}${p}`);
  return urls.length ? urls : undefined;
}

// /install is deliberately absent (noindex)
const STATIC_PATHS: Entry[] = [
  {
    path: "",
    priority: 1.0,
    images: homeImages,
  },
  { path: "/about-us", priority: 0.7, images: aboutUsImages },
  { path: "/contact", priority: 0.6, images: contactImages },
  { path: "/faq", priority: 0.6 },
  { path: "/media-page", priority: 0.6 },
  { path: "/reschedule-cancellation-policy", priority: 0.4 },
  { path: "/privacy-policy", priority: 0.2, only: "en" },
  { path: "/term-of-condition", priority: 0.2, only: "en" },
];

export default function sitemap(): MetadataRoute.Sitemap {
  const entries: Entry[] = [
    ...STATIC_PATHS,
    ...Object.entries(SERVICE_SLUGS).map(([id, slug]) => ({
      path: `/services/${slug}`,
      priority: id === "9" ? 1.0 : 0.9,
      images: (lang: string) => serviceImages(lang, id),
    })),
    ...onlyPublished(mediaEn.articles).map((a) => ({
      path: `/media/${getMediaSlug(a.id)}`,
      priority: 0.5,
      lastModified: sortDateToIso(a.sortDate),
      // Khmer guides can carry their own language-specific banner
      images: (lang: string) => {
        const localized = (lang === "km" ? mediaKm.articles : lang === "zh" ? mediaZh.articles : mediaEn.articles).find((x) => x.id === a.id);
        return [localized?.image ?? a.image, ...collectImagePaths(localized ?? a)];
      },
    })),
  ];

  return entries.flatMap(
    ({ path, priority, only, images, lastModified = PAGE_LAST_MODIFIED[path] ?? PAGES_LAST_MODIFIED }): MetadataRoute.Sitemap => {
      if (only) {
        return [
          {
            url: `${SITE_URL}/${only}${path}`,
            lastModified,
            changeFrequency: "yearly",
            priority,
          },
        ];
      }
      const languages = {
        ...Object.fromEntries(
          LOCALES.map((l) => [l, `${SITE_URL}/${l}${path}`])
        ),
        "x-default": `${SITE_URL}/${DEFAULT_LOCALE}${path}`,
      };
      return LOCALES.map((lang) => ({
        url: `${SITE_URL}/${lang}${path}`,
        lastModified,
        changeFrequency: "weekly",
        priority,
        alternates: { languages },
        images: images ? imageUrls(images(lang)) : undefined,
      }));
    }
  );
}
