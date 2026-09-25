import type { Metadata } from "next";
import { pageMetadata, type LangParams } from "@/lib/seo";
// Content is English-only, so every locale URL points its canonical at /en
export async function generateMetadata({ params }: LangParams): Promise<Metadata> {
  const { lang } = await params;
  return pageMetadata(lang, "/term-of-condition", {
    title: "Terms of Use",
    description: "Terms of use for the bEasy app and website, including bookings, payments, cancellations and your responsibilities as a customer.",
    canonicalLang: "en",
  });
}

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
