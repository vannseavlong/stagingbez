import type { Metadata } from "next";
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

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
