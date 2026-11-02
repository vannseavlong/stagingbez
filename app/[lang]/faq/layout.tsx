import type { Metadata } from "next";
import { breadcrumbJsonLd, faqJsonLd } from "@/lib/jsonld";
import { pageMetadata, type LangParams } from "@/lib/seo";
import en from "@/app/translations/English/faqSection.json";
import km from "@/app/translations/Khmer/faqSection.json";
import zh from "@/app/translations/Chinese/faqSection.json";

const t: Record<string, typeof en> = { en, km, zh };

export async function generateMetadata({ params }: LangParams): Promise<Metadata> {
  const { lang } = await params;
  const { subtitle, title, description } = (t[lang] ?? en).header;
  return pageMetadata(lang, "/faq", { title: `${subtitle} – ${title}`, description });
}

export default async function Layout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ lang: string }>;
}) {
  const { lang } = await params;
  const data = t[lang] ?? en;
  const faq = faqJsonLd(data.faqs.flatMap((c) => c.items));
  const crumbs = breadcrumbJsonLd(lang, [
    { name: lang === "km" ? "ទំព័រដើម" : lang === "zh" ? "首页" : "Home", path: "" },
    { name: data.header.subtitle, path: "/faq" },
  ]);
  return (
    <>
      {[faq, crumbs].map(
        (ld, i) =>
          ld && (
            <script
              key={i}
              type="application/ld+json"
              dangerouslySetInnerHTML={{ __html: JSON.stringify(ld) }}
            />
          )
      )}
      {children}
    </>
  );
}
