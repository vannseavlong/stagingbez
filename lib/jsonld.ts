// Site-wide LocalBusiness structured data, rendered in every locale page <head>.
// Contact details must match what the site shows (contactSection.json / footer).
import serviceDetailEn from "../app/translations/English/serviceDetail.json";
import { SITE_URL } from "./seo";
import { SERVICE_SLUGS } from "./services";

type ServiceBanner = { banner?: { title?: string; description?: string } };

const services = Object.entries(SERVICE_SLUGS).map(([id, slug]) => {
  const banner = (serviceDetailEn as Record<string, ServiceBanner>)[id]?.banner;
  return {
    "@type": "Offer",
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
  description:
    "Cleaning and pest control services in Phnom Penh and across Cambodia.",
  url: SITE_URL,
  telephone: "+85510957098",
  email: "support@beasy.info",
  address: {
    "@type": "PostalAddress",
    streetAddress: "#72 Street 608, Village 8, Sangkat Boeung Kak 2",
    addressLocality: "Khan Toul Kork, Phnom Penh",
    addressCountry: "KH",
  },
  openingHours: "Mo-Su 08:00-20:00",
  image: [
    `${SITE_URL}/images/bEasy_logo.webp`,
    `${SITE_URL}/images/services/general.webp`,
    // `${SITE_URL}/images/services/pest.webp`,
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
    "https://t.me/bEasy_Cs",
  ],
  hasOfferCatalog: {
    "@type": "OfferCatalog",
    name: "Cleaning and Pest Control Services",
    itemListElement: services,
  },
};
