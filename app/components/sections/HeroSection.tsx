// components/HeroSection.tsx
"use client";

import Link from "next/link";
import { Swiper, SwiperSlide } from "swiper/react";
import { Navigation, Autoplay, Pagination } from "swiper/modules";
import { useTranslate } from "@/app/hooks/useTranslate";
import { serviceHref } from "@/lib/services";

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

  // Use explicit slides array from JSON to ensure correct banner ordering
  const slides: Slide[] = [];
  if (sectionAData?.slides && Array.isArray(sectionAData.slides)) {
    for (const item of sectionAData.slides) {
      if (item && (item.image_landscape || item.image_vertical || item.title)) {
        slides.push(item);
      }
    }
  }

  // Tailwind Classes for the Hero Banner
  // Desktop/Default: aspect-[16/9], Mobile (<769px): max-md:aspect-[10/16]
  const bannerWrapperClasses = "relative w-full overflow-hidden";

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
        // Use a utility class for base Swiper styling, or just the default Swiper class
        className="w-full"
      >
        {slides.map((slide, idx) => {
          const picture = (
            <picture>
              <source media="(max-width: 768px)" srcSet={slide.image_vertical} />
              <source media="(min-width: 769px)" srcSet={slide.image_landscape} />
              <img
                src={slide.image_landscape}
                alt={slide.alt || slide.title || "Banner"}
                className="w-full h-auto select-none object-cover"
                draggable={false}
              />
            </picture>
          );

          return (
            <SwiperSlide key={idx} className="w-full">
              <div className={bannerWrapperClasses}>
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
