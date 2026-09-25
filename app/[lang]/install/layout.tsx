import type { Metadata } from "next";
import { pageMetadata, type LangParams } from "@/lib/seo";
// Thin page (heading + store buttons) that nothing links to: keep it reachable,
// but out of the index so it does not compete with the home page.
export async function generateMetadata({ params }: LangParams): Promise<Metadata> {
  const { lang } = await params;
  return pageMetadata(lang, "/install", {
    title: "Download the bEasy App",
    description: "Download the bEasy app to book cleaning and pest control services in Cambodia.",
    noindex: true,
  });
}

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
