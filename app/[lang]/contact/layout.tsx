import type { Metadata } from "next";
import { pageMetadata, type LangParams } from "@/lib/seo";
import en from "@/app/translations/English/contactSection.json";
import km from "@/app/translations/Khmer/contactSection.json";
import zh from "@/app/translations/Chinese/contactSection.json";

const t: Record<string, typeof en> = { en, km, zh };

export async function generateMetadata({ params }: LangParams): Promise<Metadata> {
  const { lang } = await params;
  const { title, description } = (t[lang] ?? en).header;
  return pageMetadata(lang, "/contact", { title, description });
}

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
