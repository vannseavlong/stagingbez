import type { Metadata } from "next";

export const SITE_URL = "https://beasy.info";
export const LOCALES = ["en", "km", "zh"] as const;
export const DEFAULT_LOCALE = "km";
// Sitemap lastmod for pages that are not articles (home, services, about, ...).
// Set it by hand to the deploy date whenever their content really changes;
// never use the build time, or Google learns to ignore lastmod.
export const PAGES_LAST_MODIFIED = "2026-12-02";
// Per-page override, keyed by the sitemap path ("" = home, "/services/ac-cleaning", "/about-us").
// When ONE page's content really changes, add or bump its date here (yyyy-mm-dd, the deploy date)
// and leave the rest alone; pages without an entry use PAGES_LAST_MODIFIED above.
// Never add a date for a page whose visible content did not change.
export const PAGE_LAST_MODIFIED: Record<string, string> = {
  "/services/deep-cleaning": "2026-12-14",
};

const OG_LOCALES: Record<string, string> = {
  en: "en_US",
  km: "km_KH",
  zh: "zh_CN",
};

export const ogLocale = (lang: string) => OG_LOCALES[lang] ?? OG_LOCALES.en;

// Canonical + hreflang alternates for a path that exists in every locale.
// `path` is the part after the locale, e.g. "" for home or "/services/deep-cleaning".
export function localeAlternates(
  lang: string,
  path: string
): Metadata["alternates"] {
  return {
    canonical: `${SITE_URL}/${lang}${path}`,
    languages: {
      ...Object.fromEntries(LOCALES.map((l) => [l, `${SITE_URL}/${l}${path}`])),
      "x-default": `${SITE_URL}/${DEFAULT_LOCALE}${path}`,
    },
  };
}

const SITE_NAME = "bEasy Cambodia";

// Search terms shared by every page; pages add their own on top via `keywords`
const BASE_KEYWORDS: Record<string, string[]> = {
  en: [
    "instant cleaning Phnom Penh",
    "hourly cleaning service Phnom Penh",
    "cleaning service Phnom Penh",
    "house cleaning Phnom Penh",
    "home cleaning Cambodia",
    "office cleaning Phnom Penh",
    "deep cleaning Phnom Penh",
    "AC cleaning Phnom Penh",
    "sofa cleaning Phnom Penh",
    "book a cleaner online Cambodia",
    "bEasy",
  ],
  km: [
    "សេវាសម្អាតរហ័ស ភ្នំពេញ",
    "សម្អាតតាមម៉ោង ភ្នំពេញ",
    "សេវាសម្អាត ភ្នំពេញ",
    "សម្អាតផ្ទះ ភ្នំពេញ",
    "សេវាសម្អាតផ្ទះ កម្ពុជា",
    "សម្អាតការិយាល័យ ភ្នំពេញ",
    "សម្អាតម៉ាស៊ីនត្រជាក់ ភ្នំពេញ",
    "សម្អាតសាឡុង ភ្នំពេញ",
    "កក់អ្នកសម្អាត",
    "bEasy",
  ],
  zh: [
    "金边即时清洁",
    "金边按小时清洁",
    "金边家政清洁服务",
    "金边家居清洁",
    "柬埔寨家居清洁",
    "金边办公室清洁",
    "金边深度清洁",
    "金边空调清洗",
    "金边沙发清洁",
    "在线预约清洁人员 柬埔寨",
    "bEasy",
  ],
};

export const siteKeywords = (lang: string, extra: string[] = []) => [
  ...new Set([...extra, ...(BASE_KEYWORDS[lang] ?? BASE_KEYWORDS.en)]),
];

// 1200x630 branded share card per locale (public/images/og/)
export const defaultOgImage = (lang: string) => ({
  url: `/images/og/og-default-${LOCALES.includes(lang as (typeof LOCALES)[number]) ? lang : "en"}.jpg`,
  width: 1200,
  height: 630,
  alt: SITE_NAME,
});

// Trim to a search-snippet-friendly length without cutting mid-word
export function metaDescription(text: string, max = 160): string {
  const clean = String(text ?? "").replace(/\s+/g, " ").trim();
  if (clean.length <= max) return clean;
  const cut = clean.slice(0, max - 3);
  return `${cut.slice(0, cut.lastIndexOf(" ") > 80 ? cut.lastIndexOf(" ") : cut.length)}...`;
}

type PageMetaOptions = {
  title: string;
  description: string;
  // Page content exists in one language only: canonical points there, no hreflang
  canonicalLang?: string;
  noindex?: boolean;
  keywords?: string[];
};

// Full metadata for a locale page: title, description, canonical/hreflang, OG, Twitter
export function pageMetadata(
  lang: string,
  path: string,
  { title, description, canonicalLang, noindex, keywords }: PageMetaOptions
): Metadata {
  const fullTitle = `${title} | ${SITE_NAME}`;
  const desc = metaDescription(description);
  const url = `${SITE_URL}/${canonicalLang ?? lang}${path}`;
  return {
    title: fullTitle,
    description: desc,
    keywords: siteKeywords(lang, keywords),
    alternates: canonicalLang
      ? { canonical: url }
      : localeAlternates(lang, path),
    robots: noindex ? { index: false, follow: true } : undefined,
    openGraph: {
      type: "website",
      siteName: SITE_NAME,
      locale: ogLocale(lang),
      url,
      title: fullTitle,
      description: desc,
      images: [defaultOgImage(lang)],
    },
    twitter: {
      card: "summary_large_image",
      title: fullTitle,
      description: desc,
      images: [defaultOgImage(lang).url],
    },
  };
}

// Read `?lang` route param in layouts/pages (params is a Promise in Next 15+)
export type LangParams = { params: Promise<{ lang: string }> };
