"use client";

import { useMemo } from "react";
import { useTranslate } from "@/app/hooks/useTranslate";
import { StepScroll } from "@/app/components/common/StepScroll";
import type { StepSlide } from "@/app/hooks/useStepScroll";
import { SECTION_DESC, SECTION_EYEBROW, SECTION_TITLE } from "@/app/components/common/sectionText";

type BlogItem = {
  id: string;
  title: string;
  description: string;
  // Framed screenshots (see scripts/frame-screenshots.mjs), shown in order; [] = placeholder.
  images: string[];
};

type BlogHeader = { subtitle?: string; title?: string; description?: string };

type BlogSection = {
  header?: BlogHeader;
  items?: BlogItem[];
};

// Steps always come from the shared "blogSection" copy (Home and About Us show the same
// steps); `header` replaces only the heading block (e.g. About Us SEO heading).
export default function HowItWorkBlog({ header: headerOverride }: { header?: BlogHeader } = {}) {
  const { getSection } = useTranslate();
  const section = (getSection("blogSection") as BlogSection) || {};
  const header = headerOverride ?? section.header ?? {};
  const slides: StepSlide[] = useMemo(
    () =>
      (section.items || []).map((item) => ({
        title: item.title,
        description: item.description,
        images: item.images ?? [],
      })),
    [section.items]
  );

  // Desktop: pinned with the steps so it stays visible. Mobile: scrolls away (see StepScroll).
  const heading = (
    <header className="text-center">
      <p className={`${SECTION_EYEBROW} mb-2 lg:mb-3`}>{header.subtitle || "HOW IT WORKS"}</p>
      <h2 className={`${SECTION_TITLE} mb-2 lg:mb-4`}>
        {header.title || "Effortless Clean, Every Time"}
      </h2>
      <p className={`${SECTION_DESC} max-w-2xl mx-auto`}>
        {header.description ||
          "Book using our app in just a few taps, and enjoy a spotless home without lifting a finger."}
      </p>
    </header>
  );

  return (
    <div className="bg-white max-w-360">
      <StepScroll items={slides} header={heading} />
    </div>
  );
}
