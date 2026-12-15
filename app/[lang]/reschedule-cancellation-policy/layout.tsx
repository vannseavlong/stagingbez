import type { Metadata } from "next";
import { getBookingPolicy, POLICY_PATH } from "@/lib/booking-policy";
import { breadcrumbJsonLd } from "@/lib/jsonld";
import { pageMetadata, type LangParams } from "@/lib/seo";

export async function generateMetadata({ params }: LangParams): Promise<Metadata> {
  const { lang } = await params;
  const { title, description } = getBookingPolicy(lang).meta;
  return pageMetadata(lang, POLICY_PATH, { title, description });
}

export default async function Layout({ children, params }: { children: React.ReactNode } & LangParams) {
  const { lang } = await params;
  const crumbs = breadcrumbJsonLd(lang, [
    { name: lang === "km" ? "ទំព័រដើម" : lang === "zh" ? "首页" : "Home", path: "" },
    { name: getBookingPolicy(lang).header.title, path: POLICY_PATH },
  ]);
  return (
    <>
      {crumbs && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(crumbs) }} />}
      {children}
    </>
  );
}
