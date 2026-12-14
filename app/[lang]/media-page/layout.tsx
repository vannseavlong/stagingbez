import type { Metadata } from "next";
import { pageMetadata, type LangParams } from "@/lib/seo";
import en from "@/app/translations/English/media.json";
import km from "@/app/translations/Khmer/media.json";
import zh from "@/app/translations/Chinese/media.json";

const t: Record<string, typeof en> = { en, km, zh };

export async function generateMetadata({ params }: LangParams): Promise<Metadata> {
  const { lang } = await params;
  const { seoTitle: title, seoDescription: description } = (t[lang] ?? en).header;
  return pageMetadata(lang, "/media-page", { title, description });
}

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
