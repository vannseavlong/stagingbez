"use client";

import React from "react";
import Comparer from "@/app/components/common/comparer";
import { useTranslate } from "@/app/hooks/useTranslate";

// Static imports ensure caching. Real bEasy job photos (same sofa, same framing).
import beforeImgFile from "../../../public/images/compare/before-v2.webp";
import afterImgFile from "../../../public/images/compare/after-v2.webp";
import { SECTION_DESC, SECTION_EYEBROW, SECTION_TITLE } from "@/app/components/common/sectionText";

export default function CompareSection() {
  const { getSection } = useTranslate();
  const compare = getSection("compare") as any;
  const header = (compare && compare.header) || {};

  return (
    <section className="w-full bg-white">
      <div className="max-w-[1440px] mx-auto">
        <div className="grid lg:grid-cols-2 items-center gap-12">
          <div className="order-1 lg:order-1 text-center lg:text-left flex flex-col items-center lg:items-start justify-center">
            <div className="mb-4">
              <span
                className={SECTION_EYEBROW}
              >
                {header.subtitle || "BEFORE & AFTER"}
              </span>
            </div>

            <h2 className={`${SECTION_TITLE} mb-6`}>
              {header.title || "Transformations You’ll Love"}
            </h2>

            <p className={`${SECTION_DESC} max-w-xl`}>
              {header.description ||
                "See the difference our on-demand cleaning service makes. From cluttered living rooms to sparkling spaces, our professional cleaners deliver results that speak for themselves."}
            </p>
          </div>

          <div className="order-2 lg:order-2 flex justify-center px-4 lg:px-0">
            <div className="w-full max-w-full sm:max-w-[400px] md:max-w-[600px] lg:max-w-[650px]">
              <Comparer
                beforeImg={beforeImgFile}
                afterImg={afterImgFile}
                beforeAlt={compare?.images?.beforeAlt}
                afterAlt={compare?.images?.afterAlt}
                className="shadow-lg w-full"
                initialPosition={0.5}
                handleSize={32}
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
