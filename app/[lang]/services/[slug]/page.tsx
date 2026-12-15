import React from "react";
import { notFound } from "next/navigation";
import AboutUsSection from "@/app/components/sections/AboutUsSection";
import Banner from "@/app/components/common/banner";
import TaskInfo from "@/app/components/common/TaskInfo";
import ServiceCarouselWithHeader from "@/app/components/common/ServiceCarouselWithHeader";
import ServiceItem from "@/app/components/common/ServiceItem";
import serviceDetailEn from "@/app/translations/English/serviceDetail.json";
import serviceDetailKm from "@/app/translations/Khmer/serviceDetail.json";
import serviceDetailZh from "@/app/translations/Chinese/serviceDetail.json";
import serviceDetailAboutEn from "@/app/translations/English/serviceDetailAbout.json";
// import HowItWorkBlog from "@/app/components/sections/HowItWorkBlog";
import FAQServiceDetail from "@/app/components/sections/faq-service-detail";
import InstallSection from "@/app/components/sections/InstallAppSection";
import { ContainWrapper } from "@/app/components/layout";
import type { Metadata } from "next";
import { LOCALES, SITE_URL, defaultOgImage, localeAlternates, ogLocale } from "@/lib/seo";
import { SERVICE_SLUGS, getServiceBookingLink, getServiceIdBySlug, getServiceKeywords, SERVICE_META_OVERRIDES, SERVICE_META_DESCRIPTIONS } from "@/lib/services";
import { siteKeywords } from "@/lib/seo";
import { breadcrumbJsonLd, faqJsonLd } from "@/lib/jsonld";
import { serviceImages } from "@/lib/page-images";
import RelatedLinks from "@/app/components/common/RelatedLinks";
import { guidesForService } from "@/lib/related";
import faqServiceEn from "@/app/translations/English/faq-service-detail.json";
import faqServiceKm from "@/app/translations/Khmer/faq-service-detail.json";
import faqServiceZh from "@/app/translations/Chinese/faq-service-detail.json";
import { getServiceExtras } from "@/lib/service-extras";
import { resolvePriceCards, sortPriceCardsAscending } from "@/lib/price-cards";
import ServiceSteps from "@/app/components/service-detail/ServiceSteps";

type Params = Promise<{ lang: string; slug: string }>;

const serviceDetailMap: Record<string, any> = {
  en: serviceDetailEn,
  km: serviceDetailKm,
  zh: serviceDetailZh,
};

// Resolve the route's slug to the service id and its translated detail entry
function getServiceDetail(lang: string, slug: string) {
  const id = getServiceIdBySlug(slug);
  if (id === undefined) return { id, detail: null };
  const serviceDetail = serviceDetailMap[lang] || serviceDetailEn;
  return { id, detail: serviceDetail?.[String(id)] ?? null };
}

// "<Service> in Phnom Penh", phrased naturally per language, for local search
function localTitle(lang: string, service: string): string {
  // Some titles (e.g. Office Cleaning) already name the city; do not add it twice
  if (/phnom penh|ភ្នំពេញ|金边/i.test(service)) return service;
  if (lang === "km") return `${service} នៅភ្នំពេញ`;
  if (lang === "zh") return `金边${service}`;
  return `${service} in Phnom Penh`;
}

export function generateStaticParams() {
  return LOCALES.flatMap((lang) =>
    Object.values(SERVICE_SLUGS).map((slug) => ({ lang, slug }))
  );
}

// Unknown slugs 404 instead of rendering on demand
export const dynamicParams = false;

export async function generateMetadata({
  params,
}: {
  params: Params;
}): Promise<Metadata> {
  const { lang, slug } = await params;
  const { detail } = getServiceDetail(lang, slug);
  if (!detail) return {};

  const metaLang = lang === "km" || lang === "zh" ? lang : "en";
  const serviceId = Number(getServiceIdBySlug(slug));
  const override = SERVICE_META_OVERRIDES[serviceId]?.[metaLang];
  const title =
    override?.title ?? `${localTitle(lang, detail.banner?.title ?? "")} | bEasy`;
  const description: string =
    override?.description ??
    SERVICE_META_DESCRIPTIONS[serviceId]?.[metaLang] ??
    detail.banner?.description ??
    "";
  const image = detail.banner?.landscape;
  const url = `${SITE_URL}/${lang}/services/${slug}`;

  const id = getServiceIdBySlug(slug);

  return {
    title,
    description,
    keywords: siteKeywords(lang, id ? getServiceKeywords(id, lang) : []),
    alternates: localeAlternates(lang, `/services/${slug}`),
    openGraph: {
      type: "website",
      siteName: "bEasy Cambodia",
      locale: ogLocale(lang),
      url,
      title,
      description,
      images: image
        ? [{ url: image, alt: detail.banner?.title }]
        : [defaultOgImage(lang)],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [image ?? defaultOgImage(lang).url],
    },
  };
}

export default async function ServiceDetailPage({
  params,
}: {
  params: Params;
}) {
  const { lang: languageCode, slug } = await params;
  const { id, detail } = getServiceDetail(languageCode, slug);

  if (id === undefined || !detail) {
    // No matching service detail for this slug — show Next.js 404 page
    notFound();
  }
  const currentId = id;
  const bookingHref = getServiceBookingLink(currentId);

  // Load the service-detail-specific 'about' translations for the route
  const serviceDetailAboutMap: Record<string, any> = {
    en: serviceDetailAboutEn,
    // Fallback to English if other-language serviceDetailAbout files are not present
    km: serviceDetailAboutEn,
    zh: serviceDetailAboutEn,
  };

  const serviceDetailAbout =
    serviceDetailAboutMap[languageCode] || serviceDetailAboutEn;
  const aboutEntry = serviceDetailAbout?.[String(currentId)] ?? null;

  // "Start from" cards: only products/options active in the app, with API prices
  const { labels: extraLabels, extras } = getServiceExtras(languageCode, currentId);
  // Active cards with API prices, cheapest first
  const priceCards: any[] = sortPriceCardsAscending(
    resolvePriceCards(currentId, detail.serviceType?.items ?? [], extras?.products ?? null),
  );
  const serviceName = detail.banner?.title ?? "";

  const serviceJsonLd = {
    "@context": "https://schema.org",
    "@type": "Service",
    name: detail.banner?.title,
    description: detail.banner?.description,
    serviceType: detail.banner?.title,
    url: `${SITE_URL}/${languageCode}/services/${slug}`,
    image: serviceImages(languageCode, String(currentId)).map((src) => `${SITE_URL}${src}`),
    areaServed: { "@type": "City", name: "Phnom Penh" },
    provider: { "@id": `${SITE_URL}/#business` },
    offers: priceCards
      .map((it: any) => ({
        "@type": "Offer",
        name: [it.description, it.priceText].filter(Boolean).join(" – "),
        price: String(it.price ?? "").replace(/[^0-9.]/g, ""),
        priceCurrency: "USD",
        availability: "https://schema.org/InStock",
        url: `${SITE_URL}/${languageCode}/services/${slug}`,
      }))
      .filter((o: any) => o.price),
  };

  const homeName = languageCode === "km" ? "ទំព័រដើម" : languageCode === "zh" ? "首页" : "Home";
  const breadcrumbs = breadcrumbJsonLd(languageCode, [
    { name: homeName, path: "" },
    { name: detail.banner?.title ?? "", path: `/services/${slug}` },
  ]);
  const faqData: Record<string, { items?: { question?: string; answer?: string }[] }> =
    languageCode === "km" ? faqServiceKm : languageCode === "zh" ? faqServiceZh : faqServiceEn;
  const faqLd = faqJsonLd(faqData[String(currentId)]?.items ?? []);

  return (
    <div className="font-sans min-h-screen">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(serviceJsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbs) }}
      />
      {faqLd && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(faqLd) }}
        />
      )}
      <main>
        {/* Background container with max-width */}
        <div className="fixed top-0 left-1/2 -translate-x-1/2 w-full lg:max-w-360 h-full -z-10 px-6 md:px-8 lg:px-16 ">
          {/* Use service-specific Imagebg fields when available; fall back to decorative defaults */}
          {(() => {
            const header = aboutEntry?.header ?? {};
            const mobileBg =
              header.ImagebgMobile ??
              header.Imagebg ??
              "/images/about/Why_Us_mini.jpg";
            const tabletBg =
              header.ImagebgTablet ??
              header.Imagebg ??
              "/images/Why_Choose_us_tablet.png";
            const desktopBg =
              header.ImagebgDesktop ??
              header.Imagebg ??
              "/images/about/Why_Us.webp";

            return (
              <>
                {/* Mobile */}
                <div
                  className="block md:hidden bg-no-repeat bg-contain bg-center bg-fixed h-full w-full"
                  style={{ backgroundImage: `url('${mobileBg}')` }}
                />

                {/* Tablet */}
                <div
                  className="hidden md:block lg:hidden bg-no-repeat bg-contain bg-center bg-fixed h-full w-full"
                  style={{ backgroundImage: `url('${tabletBg}')` }}
                />

                {/* Desktop */}
                <div
                  className="hidden lg:block bg-no-repeat bg-center bg-contain bg-fixed h-full w-full"
                  style={{ backgroundImage: `url('${desktopBg}')` }}
                />
              </>
            );
          })()}
        </div>
        {/* Banner (full-viewport sliding hero) - populated from translations */}
        <Banner
          slides={[
            {
              landscape:
                detail?.banner?.landscape ||
                "/images/hero/PC_Web_Luxury_Eng.webp",
              portrait:
                detail?.banner?.portrait ||
                "/images/hero/Mobile_Luxury_EN.webp",
              alt: localTitle(languageCode, detail?.banner?.title ?? "Cleaning service"),
            },
          ]}
          title={detail?.banner?.title || "Upholstery Cleaning Service"}
          description={
            detail?.banner?.description ||
            "Renew your furniture with bEasy's upholstery cleaning - we remove stains, dust, and allergens for a fresher home."
          }
          showDownloadButton={Boolean(detail?.banner?.downloadButton)}
          className="bg-white"
        />


        {/* About section (top of page) */}
        <AboutUsSection serviceId={currentId} suppressBackground={true} />

        <div className="w-full bg-white">
          <div className="overflow-visible">
            <ContainWrapper>
              <TaskInfo
                title={detail?.taskInfo?.title}
                imageAlt={[localTitle(languageCode, detail?.banner?.title ?? ""), detail?.taskInfo?.title].filter(Boolean).join(" – ")}
                imageSrc={
                  // Prefer a service item image if present, otherwise fall back to banner
                  detail?.taskInfo?.imageSrc || detail?.banner?.landscape
                }
                taskList={detail?.taskList}
              />
            </ContainWrapper>
          </div>

          {/* Services carousel ("Start from" prices, always above How it works) */}
          <ContainWrapper>
            <div>
              <ServiceCarouselWithHeader
                subtitle={detail?.serviceType?.subtitle || "SERVICE PRICES"}
                title={detail?.serviceType?.title || "Find Your Perfect Plan"}
              >
                {/* Cards from translations, filtered to active products (lib/price-cards.ts) */}
                {priceCards.map((it: any, idx: number) => {
                  const rawPrice = String(it?.price ?? "");
                  // ServiceItem adds the "$"; no number (e.g. "Custom") shows priceText instead of "$0"
                  const cleanPrice = rawPrice.replace(/[^0-9.]/g, "");

                  return (
                    <div
                      key={it?.key ?? idx}
                      className="min-w-77.5 w-77.5 shrink-0"
                    >
                      <ServiceItem
                        title={it?.description || it?.key || "Service"}
                        imageSrc={it?.imageSrc}
                        price={cleanPrice || undefined}
                        priceText={it?.priceText}
                        bookNow={detail?.serviceType?.bookNow}
                        href={bookingHref}
                      />
                    </div>
                  );
                })}
              </ServiceCarouselWithHeader>
            </div>
          </ContainWrapper>

          {/* How it works (steps synced from the app), below the prices */}
          {extras && extras.howItWorks.length > 0 && (
            <ContainWrapper>
              <ServiceSteps label={extraLabels.howItWorks} steps={extras.howItWorks} serviceName={serviceName} />
            </ContainWrapper>
          )}

          {/* How it works */}
          {/* <ContainWrapper>
            <HowItWorkBlog />
          </ContainWrapper> */}

          {/* FAQ */}
          <ContainWrapper>
            <FAQServiceDetail serviceKey={String(currentId)} />
          </ContainWrapper>

          {/* Article cards: same nested containers as the FAQ above (ContainWrapper
              without its 160px top padding), so both share one left edge at every width.
              Part of the FAQ block (64px below it); the margin sits on RelatedLinks, which renders
              nothing when there are no published guides, so the next section keeps the standard gap. */}
          <div className="bg-white">
            <div className="lg:max-w-[1440px] lg:mx-auto px-6 sm:px-8 lg:px-16">
              <div className="max-w-360 mx-auto px-4">
                <div className="max-w-4xl mx-auto">
                  <RelatedLinks lang={languageCode} guideIds={guidesForService(currentId)} className="mt-16" />
                </div>
              </div>
            </div>
          </div>

          {/* Install app section */}
          <ContainWrapper>
            <InstallSection />
          </ContainWrapper>
        </div>
      </main>
    </div>
  );
}
