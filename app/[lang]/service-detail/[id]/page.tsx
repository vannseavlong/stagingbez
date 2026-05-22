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

export default async function ServiceDetailPage({ params }: { params: any }) {
  const awaitedParams = await params;
  const languageCode = String(awaitedParams?.lang || "en");
  const languageMap: Record<string, any> = {
    en: serviceDetailEn,
    km: serviceDetailKm,
    zh: serviceDetailZh,
  };

  // Select the translation data for the route's language
  const serviceDetail = languageMap[languageCode] || serviceDetailEn;
  const currentId = Number(awaitedParams?.id ?? NaN);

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
  let detail: any = null;
  if (Array.isArray(serviceDetail)) {
    detail = serviceDetail.find((s: any) => Number(s.id) === currentId) ?? null;
  } else if (serviceDetail && typeof serviceDetail === "object") {
    // Prefer keyed lookup when present: serviceDetail["3"]
    const key = String(currentId);
    if (Object.prototype.hasOwnProperty.call(serviceDetail, key)) {
      detail = serviceDetail[key];
    } else if (
      typeof (serviceDetail as any).id !== "undefined" &&
      Number((serviceDetail as any).id) === currentId
    ) {
      // Backwards-compatible single-object shape
      detail = serviceDetail;
    } else {
      detail = null;
    }
  }

  if (!detail) {
    // No matching service detail for this id — show Next.js 404 page
    notFound();
  }

  return (
    <div className="font-sans min-h-screen">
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
              alt: detail?.banner?.title || "Service",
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

        <div className="hidden lg:block bg-white h-16" />

        {/* About section (top of page) */}
        <AboutUsSection serviceId={currentId} suppressBackground={true} />

        <div className="w-full bg-white">
          <div className="overflow-visible">
            <ContainWrapper>
              <TaskInfo
                title={detail?.taskInfo?.title}
                imageSrc={
                  // Prefer a service item image if present, otherwise fall back to banner
                  detail?.taskInfo?.imageSrc || detail?.banner?.landscape
                }
                taskList={detail?.taskList}
              />
            </ContainWrapper>
          </div>

          {/* Services carousel */}
          <ContainWrapper>
            <div className="pt-8">
              <ServiceCarouselWithHeader
                subtitle={detail?.serviceType?.subtitle || "SERVICE PRICES"}
                title={detail?.serviceType?.title || "Find Your Perfect Plan"}
              >
                {/* Render service items from translations */}
                {detail?.serviceType?.items?.map((it: any, idx: number) => {
                  const rawPrice = String(it?.price ?? "");
                  const cleanPrice = rawPrice.replace(/[^0-9.]/g, "");

                  return (
                    <div
                      key={it?.key ?? idx}
                      className="min-w-77.5 w-77.5 shrink-0"
                    >
                      <ServiceItem
                        title={it?.description || it?.key || "Service"}
                        imageSrc={it?.imageSrc}
                        price={cleanPrice || "0"}
                        priceText={it?.priceText}
                        bookNow={detail?.serviceType?.bookNow}
                        href={`https://mobile.beasy.info/#/service/${detail?.categoryId}`}
                      />
                    </div>
                  );
                })}
              </ServiceCarouselWithHeader>
            </div>
          </ContainWrapper>

          {/* How it works */}
          {/* <ContainWrapper>
            <HowItWorkBlog />
          </ContainWrapper> */}

          {/* FAQ */}
          <ContainWrapper>
            <FAQServiceDetail serviceKey={String(currentId)} />
          </ContainWrapper>

          {/* Install app section */}
          <ContainWrapper>
            <InstallSection />
          </ContainWrapper>
        </div>
      </main>
    </div>
  );
}
