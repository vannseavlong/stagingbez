"use client";

import Image from "next/image";
import { InlineText } from "@/app/components/common/InlineText";
import type { AboutUsContent } from "@/app/hooks/useAboutUsContent";
import { SECTION_BODY, SECTION_EYEBROW, SECTION_TITLE } from "@/app/components/common/sectionText";

type Props = {
  story: AboutUsContent["story"];
  missionVision: AboutUsContent["missionVision"];
  lang: string;
};


const row = "grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-16 items-stretch text-left";
const imageCol = "lg:h-full";
const imageBox = "relative w-full aspect-[4/3] lg:aspect-auto lg:h-full lg:min-h-[420px] overflow-hidden rounded-2xl";

function Paragraphs({ items, lang }: { items: string[]; lang: string }) {
  return (
    <>
      {items.map((p) => (
        <p key={p} className={SECTION_BODY}>
          <InlineText text={p} lang={lang} />
        </p>
      ))}
    </>
  );
}

export default function OurStory({ story, missionVision, lang }: Props) {
  return (
    <section className="overflow-x-hidden bg-white">
      <div className="lg:max-w-360 lg:mx-auto">
        {/* Two equal columns; the image stretches to the text height so tops and bottoms line up */}
        <div className={`${row} mb-30 lg:mb-40`}>
          <div>
            <p className={`${SECTION_EYEBROW} mb-4`}>{story.subtitle}</p>
            <div className="space-y-4 md:space-y-6">
              <h2 className={SECTION_TITLE}>{story.title}</h2>
              <Paragraphs items={story.paragraphs} lang={lang} />
            </div>
          </div>

          <div className={imageCol}>
            <div className={imageBox}>
              <Image
                src="/images/about/about1.webp"
                alt={story.imageAlt}
                fill
                sizes="(min-width: 1024px) 50vw, 100vw"
                className="object-cover"
              />
            </div>
          </div>
        </div>

        <div className={row}>
          <div className={`${imageCol} order-2 lg:order-1`}>
            <div className={imageBox}>
              <Image
                src="/images/about/about2.webp"
                alt={missionVision.imageAlt}
                fill
                sizes="(min-width: 1024px) 50vw, 100vw"
                className="object-cover"
              />
            </div>
          </div>

          <div className="order-1 lg:order-2 space-y-10 md:space-y-12">
            {missionVision.items.map((item) => (
              <div key={item.key} className="space-y-4">
                <p className={SECTION_EYEBROW}>{item.subtitle}</p>
                <h2 className={SECTION_TITLE}>{item.title}</h2>
                <Paragraphs items={item.paragraphs} lang={lang} />
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
