// components/HeroSection.tsx
"use client";

import { getImageProps } from "next/image";
import Link from "next/link";
import { Swiper, SwiperSlide } from "swiper/react";
import { Navigation, Autoplay, Pagination } from "swiper/modules";
import { useTranslate } from "@/app/hooks/useTranslate";
import mobileHeroSrcSets from "@/data/mobile-hero-srcsets.json";
import { serviceHref } from "@/lib/services";

const staticMobileSrcSets: Readonly<Record<string, string | undefined>> = mobileHeroSrcSets;

interface Slide {
  alt?: string;
  title?: string;
  image_landscape?: string;
  image_vertical?: string;
  booking?: { serviceId: number; label: string };
}

// --- Component Implementation ---
export default function HeroSection() {
  const { getSection, currentLanguage } = useTranslate();
  const sectionAData = getSection("sectionA") as { slides?: Slide[] } | null;

  const slides = (sectionAData?.slides ?? []).filter(
    (slide) => slide.image_landscape || slide.image_vertical,
  );

  return (
    <section className="w-full overflow-hidden bg-white">
      <Swiper
        key={slides.map((s) => s.image_landscape || s.image_vertical || s.title).join("|")}
        modules={[Navigation, Autoplay, Pagination]}
        navigation={true}
        pagination={{ clickable: true }}
        autoplay={{ delay: 7000, disableOnInteraction: false }}
        loop={slides.length > 1}
        initialSlide={0}
        className="w-full"
      >
        {slides.map((slide, idx) => {
          const desktopSrc = slide.image_landscape || slide.image_vertical;
          if (!desktopSrc) return null;

          const alt = slide.alt || slide.title || "Banner";
          const { props: desktop } = getImageProps({
            src: desktopSrc,
            alt,
            width: 2400,
            height: 1200,
            sizes: "100vw",
            loading: idx === 0 ? "eager" : "lazy",
            fetchPriority: idx === 0 ? "high" : "low",
          });
          const mobileSrc = slide.image_vertical || desktopSrc;
          // The first mobile slide is served directly from Hosting on a cache miss.
          const staticMobileSrcSet = idx === 0 ? staticMobileSrcSets[mobileSrc] : undefined;
          const mobileSrcSet = staticMobileSrcSet ?? getImageProps({
            src: mobileSrc,
            alt,
            width: 1600,
            height: 2400,
            sizes: "100vw",
          }).props.srcSet;

          const picture = (
            <picture className="block aspect-[2/3] min-[769px]:aspect-[2/1]">
              <source media="(max-width: 768px)" srcSet={mobileSrcSet} sizes="100vw" />
              <img
                {...desktop}
                alt={alt}
                className="w-full h-full select-none object-cover"
                draggable={false}
              />
            </picture>
          );

          return (
            <SwiperSlide key={idx} className="w-full">
              <div className="relative w-full overflow-hidden">
                {slide.booking ? (
                  <Link
                    href={serviceHref(currentLanguage, slide.booking.serviceId)}
                    aria-label={slide.booking.label}
                    prefetch={false}
                    className="block focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-blue-700"
                  >
                    {picture}
                  </Link>
                ) : (
                  picture
                )}
              </div>
            </SwiperSlide>
          );
        })}
      </Swiper>
    </section>
  );
}
