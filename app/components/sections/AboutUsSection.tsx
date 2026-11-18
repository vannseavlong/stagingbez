"use client";

import { useRef } from "react";
import { useInView } from "framer-motion";
import { useTranslate } from "@/app/hooks/useTranslate";
import CoreValue from "@/app/components/common/core-value";
import { SECTION_DESC, SECTION_EYEBROW, SECTION_TITLE } from "@/app/components/common/sectionText";

// ✅ Main section (AboutUs)

type AboutContent = {
  header?: { subtitle?: string; title?: string; description?: string };
  items?: Array<{ key: string; title?: string; description?: string }>;
};

type Props = {
  serviceId?: string | number;
  suppressBackground?: boolean;
  // Page-specific copy (e.g. About Us) instead of the shared "about" section.
  content?: AboutContent;
  // Icon overrides by item key; keys not listed use the default icons.
  icons?: Record<string, string>;
};

export default function AboutUsSection({
  serviceId,
  suppressBackground,
  content,
  icons,
}: Props) {
  const { getSection } = useTranslate();
  const backgroundWindow = useRef<HTMLDivElement>(null);
  const showBackground = useInView(backgroundWindow, { once: true, margin: "500px 0px" });

  const defaultAbout = getSection("about") as {
    header?: {
      subtitle?: string;
      title?: string;
      description?: string;
      Imagebg?: string | { mobile?: string; tablet?: string; desktop?: string };
    };
    items?: Array<{ key: string; title?: string; description?: string }>;
  };

  // If a serviceId is provided, try to load the service-specific about entry
  // from the translations (registered under `serviceDetailAbout` in useTranslate).
  let aboutSection: any = content ?? defaultAbout;
  if (!content && typeof serviceId !== "undefined" && serviceId !== null) {
    const serviceAboutMap = getSection("serviceDetailAbout") as Record<
      string,
      any
    > | null;
    const entry = serviceAboutMap?.[String(serviceId)] ?? null;
    if (entry) aboutSection = entry;
  }

  // Default backgrounds for About Us (can be overridden by translation data)
  const defaultBackgrounds = {
    mobile: "/images/about/Why_Us_mini.jpg",
    tablet: "/images/Why_Choose_us_tablet.png",
    desktop: "/images/about/Why_Us.webp",
  };

  // Allow override via aboutSection.header.Imagebg (object or string)
  let backgrounds = { ...defaultBackgrounds };
  if (aboutSection.header?.Imagebg) {
    if (typeof aboutSection.header.Imagebg === "string") {
      backgrounds = {
        mobile: aboutSection.header.Imagebg,
        tablet: aboutSection.header.Imagebg,
        desktop: aboutSection.header.Imagebg,
      };
    } else if (typeof aboutSection.header.Imagebg === "object") {
      backgrounds = {
        ...backgrounds,
        ...aboutSection.header.Imagebg,
      };
    }
  }

  const imageMap: Record<string, string> = {
    quickBooking: "/images/about/Quick_Booking.webp",

    flexibleSchedule: "/images/about/Flexible_Schedule.webp",

    safetyFirst: "/images/about/Sefty.webp",

    professionalTeam: "/images/about/Professional_Cleaner.webp",
  };

  const DEFAULT_ICON = "/images/about/Quick_Booking.webp";

  const itemIcons: string[] | null = Array.isArray(aboutSection["item-icons"])
    ? aboutSection["item-icons"]
    : null;

  const useServiceIcons =
    typeof serviceId !== "undefined" &&
    serviceId !== null &&
    !!itemIcons &&
    itemIcons.length > 0;

  const features = (
    Array.isArray(aboutSection.items) ? aboutSection.items : []
  ).map((it: any, idx: number) => ({
    icon:
      icons?.[it?.key] ??
      (useServiceIcons
        ? itemIcons![idx] ?? DEFAULT_ICON
        : imageMap[it?.key] ?? DEFAULT_ICON),
    title: it.title || "",
    description: it.description || "",
  }));

  return (
    <section className="text-white font-sans overflow-x-hidden relative">
      {/* Responsive background image inside AboutUsSection (optional) */}
      {!suppressBackground && showBackground && (
        <div className="fixed top-0 left-1/2 -translate-x-1/2 w-full lg:max-w-[1440px] h-full -z-10 px-16 pointer-events-none select-none">
          {/* Mobile */}
          <div
            className="block md:hidden bg-no-repeat bg-contain bg-center bg-fixed h-full w-full"
            style={{ backgroundImage: `url('${backgrounds.mobile}')` }}
          ></div>
          {/* Tablet */}
          <div
            className="hidden md:block lg:hidden bg-no-repeat bg-contain bg-center bg-fixed h-full w-full"
            style={{ backgroundImage: `url('${backgrounds.tablet}')` }}
          ></div>
          {/* Desktop */}
          <div
            className="hidden lg:block bg-no-repeat bg-center bg-contain bg-fixed h-full w-full"
            style={{ backgroundImage: `url('${backgrounds.desktop}')` }}
          ></div>
        </div>
      )}
      <div className="bg-white">
        <div className="lg:max-w-[1440px] lg:mx-auto px-6 sm:px-8 lg:px-16 pb-16">
          <div className="mb-4 pt-30 lg:pt-40">
            <div className="flex items-center text-black mb-3 lg:mb-0 md:mb-3">
              <p className={`${SECTION_EYEBROW} mr-3 whitespace-nowrap`}>
                {aboutSection.header?.subtitle}
              </p>
            </div>
          </div>
          <div className="flex flex-col lg:flex-row justify-between items-start gap-6 lg:gap-8 md:gap-6 text-left">
            <h2 className={`${SECTION_TITLE} w-full lg:w-[420px]`}>
              {aboutSection.header?.title}
            </h2>
            <div className="flex justify-start w-full mb-6 lg:mb-0 md:justify-start lg:justify-end lg:w-[60%] lg:py-0">
              <p className={`${SECTION_DESC} lg:max-w-[560px] md:max-w-[520px] text-left`}>
                {aboutSection.header?.description}
              </p>
            </div>
          </div>
        </div>
      </div>

      <div
        ref={suppressBackground ? undefined : backgroundWindow}
        className="relative bg-transparent w-full h-[250px] md:h-[400px] overflow-hidden flex justify-center"
      />

      <div className="bg-white">
        <div className="lg:max-w-[1440px] lg:mx-auto px-6 sm:px-8 lg:px-16">
          <div className="mx-0">
            <CoreValue items={features} />
          </div>
        </div>
      </div>
    </section>
  );
}
