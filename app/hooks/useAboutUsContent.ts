"use client";

import en from "@/app/translations/English/aboutUs.json";
import { useTranslate } from "@/app/hooks/useTranslate";

// All three languages share the English shape (see TRANSLATIONS.md).
export type AboutUsContent = typeof en;

// About Us overrides for the "Why choose bEasy" card icons, by item key; other keys use
// AboutUsSection's default icons.
export const ABOUT_WHY_CHOOSE_ICONS: Record<string, string> = {
  safetyFirst: "/images/about/Reliable_Everytime.webp",
};

export function useAboutUsContent(): { content: AboutUsContent; lang: string } {
  const { getSection, currentLanguage } = useTranslate();
  const section = getSection("about-us") as unknown as Partial<AboutUsContent>;
  // getSection returns {} for a missing section, so check a key before trusting it.
  const content = section?.header ? (section as AboutUsContent) : en;
  return { content, lang: currentLanguage };
}
