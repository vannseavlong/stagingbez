import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { isServiceVisible, serviceHref } from "@/lib/services";
import type { AboutUsContent } from "@/app/hooks/useAboutUsContent";
import { SECTION_EYEBROW, SECTION_TITLE } from "@/app/components/common/sectionText";

type Props = { content: AboutUsContent["services"]; lang: string };

// About Us: the live services, each linking to its service page.
export default function AboutServicesSection({ content, lang }: Props) {
  const items = content.items.filter((s) => isServiceVisible(s.serviceId));

  return (
    <section className="bg-white">
      <p className={`${SECTION_EYEBROW} mb-4`}>
        {content.subtitle}
      </p>
      <h2 className={`${SECTION_TITLE} mb-8 md:mb-10`}>
        {content.title}
      </h2>

      <ul className="grid gap-4 md:gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((s) => (
          <li key={s.serviceId}>
            <Link
              href={serviceHref(lang, s.serviceId)}
              className="group flex h-full flex-col rounded-2xl border border-gray-200 p-6 transition-colors hover:border-[#1B4CFA]"
            >
              <h3 className="text-[18px] md:text-[20px] font-semibold text-[#1a1a1a] mb-2">
                {s.title}
              </h3>
              <p className="text-[14px] md:text-[16px] leading-[150%] text-[#3D3D3D] mb-4 flex-1">
                {s.description}
              </p>
              <span className="inline-flex items-center gap-1 text-[14px] font-semibold text-[#1B4CFA]">
                {content.learnMore}
                <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" aria-hidden />
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
