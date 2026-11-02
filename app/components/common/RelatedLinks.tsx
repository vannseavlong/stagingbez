import Link from "next/link";
import { isMediaPublished, mediaHref } from "@/lib/media";
import { isServiceVisible, serviceHref } from "@/lib/services";
import mediaEn from "@/app/translations/English/media.json";
import mediaKm from "@/app/translations/Khmer/media.json";
import mediaZh from "@/app/translations/Chinese/media.json";
import serviceDetailEn from "@/app/translations/English/serviceDetail.json";
import serviceDetailKm from "@/app/translations/Khmer/serviceDetail.json";
import serviceDetailZh from "@/app/translations/Chinese/serviceDetail.json";

const HEADINGS = {
  guides: { en: "Related guides", km: "អត្ថបទដែលពាក់ព័ន្ធ", zh: "相关指南" },
  services: { en: "Related services", km: "សេវាកម្មដែលពាក់ព័ន្ធ", zh: "相关服务" },
} as const;

type Titles = Record<string, { banner?: { title?: string } }>;

function guideTitle(lang: string, id: number) {
  const list = (lang === "km" ? mediaKm : lang === "zh" ? mediaZh : mediaEn).articles;
  return list.find((a) => a.id === id)?.title;
}

function serviceTitle(lang: string, id: number) {
  const data = (lang === "km" ? serviceDetailKm : lang === "zh" ? serviceDetailZh : serviceDetailEn) as Titles;
  return data[String(id)]?.banner?.title;
}

// Plain server-rendered <a> links so crawlers see the cluster in the HTML
export default function RelatedLinks({
  lang,
  guideIds = [],
  serviceIds = [],
}: {
  lang: string;
  guideIds?: number[];
  serviceIds?: number[];
}) {
  const key = lang === "km" || lang === "zh" ? lang : "en";
  // Must be published in this language too, or the link would 404
  const published = new Set(
    (key === "km" ? mediaKm : key === "zh" ? mediaZh : mediaEn).articles.filter(isMediaPublished).map((a) => a.id)
  );
  const groups = [
    {
      heading: HEADINGS.guides[key],
      links: guideIds
        .filter((id) => published.has(id))
        .map((id) => ({ href: mediaHref(lang, id), label: guideTitle(lang, id) })),
    },
    {
      heading: HEADINGS.services[key],
      links: serviceIds
        .filter(isServiceVisible)
        .map((id) => ({ href: serviceHref(lang, id), label: serviceTitle(lang, id) })),
    },
  ].map((g) => ({ ...g, links: g.links.filter((l) => l.label) }));

  if (groups.every((g) => !g.links.length)) return null;

  return (
    <nav aria-label="Related" className="space-y-6 mb-12 md:mb-16">
      {groups
        .filter((g) => g.links.length)
        .map((g) => (
          <div key={g.heading}>
            <h2 className="text-[18px] md:text-[24px] font-semibold mb-3">{g.heading}</h2>
            <ul className="list-disc pl-5 md:pl-6 space-y-1.5 text-[15px] md:text-[18px] text-black/80">
              {g.links.map((l) => (
                <li key={l.href}>
                  <Link
                    href={l.href}
                    className="text-[#1B4CFA] underline underline-offset-2 hover:text-[#102C90]"
                  >
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
    </nav>
  );
}
