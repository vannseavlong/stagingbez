import type { Metadata } from "next";
import { breadcrumbJsonLd } from "@/lib/jsonld";
import { SITE_URL, metaDescription, pageMetadata, type LangParams } from "@/lib/seo";
import en from "@/app/translations/English/aboutUs.json";
import km from "@/app/translations/Khmer/aboutUs.json";
import zh from "@/app/translations/Chinese/aboutUs.json";

const t: Record<string, typeof en> = { en, km, zh };
const PATH = "/about-us";

export async function generateMetadata({ params }: LangParams): Promise<Metadata> {
  const { lang } = await params;
  const { title, description } = (t[lang] ?? en).seo;
  const meta = pageMetadata(lang, PATH, { title, description });
  // The approved SEO title already names the brand, so skip the "| bEasy Cambodia" suffix.
  return {
    ...meta,
    title: { absolute: title },
    openGraph: { ...meta.openGraph, title },
    twitter: { ...meta.twitter, title },
  };
}

export default async function Layout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ lang: string }>;
}) {
  const { lang } = await params;
  const { seo } = t[lang] ?? en;
  // Same (truncated) description as the meta tag.
  const description = metaDescription(seo.description);
  const aboutPage = {
    "@context": "https://schema.org",
    "@type": "AboutPage",
    url: `${SITE_URL}/${lang}${PATH}`,
    name: seo.title,
    description,
    inLanguage: lang,
    about: { "@id": `${SITE_URL}/#business` },
  };
  const crumbs = breadcrumbJsonLd(lang, [
    { name: lang === "km" ? "ទំព័រដើម" : lang === "zh" ? "首页" : "Home", path: "" },
    { name: seo.breadcrumb, path: PATH },
  ]);
  return (
    <>
      {[aboutPage, crumbs].map((ld, i) => (
        <script
          key={i}
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(ld) }}
        />
      ))}
      {children}
    </>
  );
}
