import { SECTION_DESC } from "@/app/components/common/sectionText";
import { PAGE_CONTAINER as container } from "@/app/components/layout/ContainWrapper";

type HeroProps = {
  title?: string;
  // First paragraph is the hero lead; the rest render in an intro strip below the image.
  paragraphs?: string[];
  // Localized alt text from the page content.
  imageAlt: string;
  backgroundMobile: string;
  backgroundTablet: string;
  backgroundDesktop: string;
};


export default function AboutUsHero({
  title,
  paragraphs = [],
  imageAlt,
  backgroundMobile,
  backgroundTablet,
  backgroundDesktop,
}: HeroProps) {
  const [lead, ...rest] = paragraphs;

  return (
    <>
      <section className="relative isolate overflow-hidden bg-[#0b1020]">
        <picture>
          <source media="(max-width: 767px)" srcSet={backgroundMobile} />
          <source media="(min-width: 768px) and (max-width: 1023px)" srcSet={backgroundTablet} />
          <source media="(min-width: 1024px)" srcSet={backgroundDesktop} />
          <img
            src={backgroundDesktop}
            alt={imageAlt}
            fetchPriority="high"
            className="absolute inset-0 -z-10 h-full w-full object-cover object-[65%_center]"
          />
        </picture>

        {/* Darker behind the text, lighter where the photo is: top-to-bottom on mobile, left-to-right on desktop */}
        <div className="absolute inset-0 -z-10 bg-gradient-to-b from-black/75 via-black/60 to-black/75 lg:bg-gradient-to-r lg:from-black/80 lg:via-black/55 lg:to-black/10" />

        <div className={`${container} py-20 md:py-28 lg:py-0 lg:min-h-[600px] lg:flex lg:items-center`}>
          <div className="max-w-[680px] text-white">
            <h1
              className="text-[32px] md:text-[44px] lg:text-[52px] font-bold leading-[1.15] tracking-tight"
              data-aos="fade-up"
              data-aos-delay="200"
            >
              {title}
            </h1>
            {lead && (
              <p
                className="mt-6 max-w-[600px] text-[16px] md:text-[20px] leading-[1.6] text-white/90"
                data-aos="fade-up"
                data-aos-delay="400"
              >
                {lead}
              </p>
            )}
          </div>
        </div>
      </section>

      {rest.length > 0 && (
        <section className="bg-white">
          <div className={`${container} pt-12 md:pt-16`}>
            <div className="max-w-[880px] space-y-4">
              {rest.map((p) => (
                <p key={p} className={SECTION_DESC}>
                  {p}
                </p>
              ))}
            </div>
          </div>
        </section>
      )}
    </>
  );
}
