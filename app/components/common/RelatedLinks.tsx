import Link from "next/link";
import MediaCard from "@/app/components/common/mediaCard";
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

function guideArticle(lang: string, id: number) {
  const list = (lang === "km" ? mediaKm : lang === "zh" ? mediaZh : mediaEn).articles;
  return list.find((a) => a.id === id);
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
  className = "mb-12 md:mb-16",
}: {
  lang: string;
  guideIds?: number[];
  serviceIds?: number[];
  className?: string;
}) {
  const key = lang === "km" || lang === "zh" ? lang : "en";
  // Must be published in this language too, or the link would 404
  const published = new Set(
    (key === "km" ? mediaKm : key === "zh" ? mediaZh : mediaEn).articles.filter(isMediaPublished).map((a) => a.id)
  );
  const guides = guideIds
    .filter((id) => published.has(id))
    .map((id) => ({ id, a: guideArticle(lang, id) }))
    .filter((g) => g.a?.title);
  const services = serviceIds
    .filter(isServiceVisible)
    .map((id) => ({ href: serviceHref(lang, id), label: serviceTitle(lang, id) }))
    .filter((l) => l.label);

  if (!guides.length && !services.length) return null;

  return (
    <nav aria-label="Related" className={`space-y-10 ${className}`}>
      {guides.length > 0 && (
        <div>
          <h2 className="text-[20px] lg:text-[24px] font-bold text-black mb-5">
            {HEADINGS.guides[key]}
          </h2>
          {/* Same cards as "You might also like" on the media pages */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 md:gap-8">
            {guides.map(({ id, a }) => (
              <Link key={id} href={mediaHref(lang, id)} className="hover:opacity-90 transition block">
                <MediaCard
                  image={a!.image ?? ""}
                  date={a!.date ?? ""}
                  title={a!.title ?? ""}
                  body={a!.body ?? ""}
                />
              </Link>
            ))}
          </div>
        </div>
      )}
      {services.length > 0 && (
        <div>
          <h2 className="text-[18px] md:text-[24px] font-semibold mb-3">{HEADINGS.services[key]}</h2>
          <ul className="list-disc pl-5 md:pl-6 space-y-1.5 text-[15px] md:text-[18px] text-black/80">
            {services.map((l) => (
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
      )}
    </nav>
  );
}
