// Site-wide LocalBusiness structured data, rendered in every locale page <head>.
// Contact details must match what the site shows (contactSection.json / footer).
import serviceDetailEn from "../app/translations/English/serviceDetail.json";
import { SITE_URL } from "./seo";
import { SERVICE_SLUGS } from "./services";
import { CONTACT_PHONE_E164, OPENING_HOURS_SCHEMA } from "./contact";

type ServiceBanner = {
  banner?: { title?: string; description?: string };
  serviceType?: { items?: { price?: string }[] };
};

const services = Object.entries(SERVICE_SLUGS).map(([id, slug]) => {
  const banner = (serviceDetailEn as Record<string, ServiceBanner>)[id]?.banner;
  const prices = (
    (serviceDetailEn as Record<string, ServiceBanner>)[id]?.serviceType?.items ?? []
  )
    .map((i) => parseFloat(String(i.price ?? "").replace(/[^0-9.]/g, "")))
    .filter((n) => n > 0);
  return {
    "@type": "Offer",
    ...(prices.length && { price: Math.min(...prices), priceCurrency: "USD" }),
    itemOffered: {
      "@type": "Service",
      name: banner?.title,
      description: banner?.description,
      url: `${SITE_URL}/en/services/${slug}`,
    },
  };
});

export const localBusinessJsonLd = {
  "@context": "https://schema.org",
  "@type": "LocalBusiness",
  "@id": `${SITE_URL}/#business`,
  name: "bEasy Cambodia",
  // Operating company, same legal name as the invoices and the About Us page.
  legalName: "Suntel Technology (Cambodia) Co., Ltd.",
  parentOrganization: {
    "@type": "Organization",
    name: "Suntel Technology (Cambodia) Co., Ltd.",
    url: "https://suntel.io",
  },
  description:
    "Book home, office, deep, AC, washing machine, refrigerator, sofa and post-renovation cleaning in Phnom Penh with the bEasy app.",
  url: SITE_URL,
  telephone: CONTACT_PHONE_E164,
  email: "support@beasy.info",
  address: {
    "@type": "PostalAddress",
    streetAddress: "#72 Street 608, Village 8, Sangkat Boeung Kak 2",
    addressLocality: "Khan Toul Kork, Phnom Penh",
    addressCountry: "KH",
  },
  openingHours: OPENING_HOURS_SCHEMA,
  image: [
    `${SITE_URL}/images/bEasy_logo.webp`,
    `${SITE_URL}/images/services/general.webp`,
  ],
  logo: `${SITE_URL}/images/bEasy_logo.png`,
  priceRange: "$$",
  areaServed: {
    "@type": "City",
    name: "Phnom Penh",
  },
  sameAs: [
    "https://www.facebook.com/bEasy.apps",
    "https://www.instagram.com/beasy.cambodia",
    "https://www.tiktok.com/@beasy_kh",
    "https://www.youtube.com/@bEasy_kh",
    "https://t.me/bEasy_Cs",
    "https://play.google.com/store/apps/details?id=suntel.beasy.app",
    "https://apps.apple.com/app/id6745190697",
  ],
  hasOfferCatalog: {
    "@type": "OfferCatalog",
    name: "Cleaning Services",
    itemListElement: services,
  },
};

// BreadcrumbList for inner pages. `path` is relative to the locale (e.g. "/services/ac-cleaning").
export function breadcrumbJsonLd(
  lang: string,
  crumbs: { name: string; path: string }[]
) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: crumbs.map((c, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: c.name,
      item: `${SITE_URL}/${lang}${c.path}`,
    })),
  };
}

import { stripLinks } from "@/lib/linked-text";

// FAQPage built from the same Q&A the page renders (Google requires they match)
export function faqJsonLd(items: { question?: string; answer?: string }[]) {
  const valid = items.filter((i) => i.question && i.answer);
  if (!valid.length) return null;
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: valid.map((i) => ({
      "@type": "Question",
      name: i.question,
      acceptedAnswer: { "@type": "Answer", text: stripLinks(i.answer ?? "") },
    })),
  };
}
