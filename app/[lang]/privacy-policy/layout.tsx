import type { Metadata } from "next";
import { pageMetadata, type LangParams } from "@/lib/seo";
// Content is English-only, so every locale URL points its canonical at /en
export async function generateMetadata({ params }: LangParams): Promise<Metadata> {
  const { lang } = await params;
  return pageMetadata(lang, "/privacy-policy", {
    title: "Privacy Policy",
    description: "How bEasy and bPartner, engineered by Suntel Technology Co., Ltd., collect, use and protect your personal information.",
    canonicalLang: "en",
  });
}

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
