import aboutUsEn from "@/app/translations/English/aboutUs.json";
import aboutUsKm from "@/app/translations/Khmer/aboutUs.json";
import aboutUsZh from "@/app/translations/Chinese/aboutUs.json";
import aboutSectionEn from "@/app/translations/English/aboutSection.json";
import aboutSectionKm from "@/app/translations/Khmer/aboutSection.json";
import aboutSectionZh from "@/app/translations/Chinese/aboutSection.json";
import blogSectionEn from "@/app/translations/English/blogSection.json";
import blogSectionKm from "@/app/translations/Khmer/blogSection.json";
import blogSectionZh from "@/app/translations/Chinese/blogSection.json";
import seenOnEn from "@/app/translations/English/seenOn.json";
import seenOnKm from "@/app/translations/Khmer/seenOn.json";
import seenOnZh from "@/app/translations/Chinese/seenOn.json";
import sectionAEn from "@/app/translations/English/sectionA.json";
import sectionAKm from "@/app/translations/Khmer/sectionA.json";
import sectionAZh from "@/app/translations/Chinese/sectionA.json";
import serviceDetailEn from "@/app/translations/English/serviceDetail.json";
import serviceDetailKm from "@/app/translations/Khmer/serviceDetail.json";
import serviceDetailZh from "@/app/translations/Chinese/serviceDetail.json";
import serviceDetailAboutEn from "@/app/translations/English/serviceDetailAbout.json";
import serviceDetailAboutKm from "@/app/translations/Khmer/serviceDetailAbout.json";
import serviceDetailAboutZh from "@/app/translations/Chinese/serviceDetailAbout.json";
import serviceExtrasEn from "@/app/translations/English/serviceExtras.json";
import serviceExtrasKm from "@/app/translations/Khmer/serviceExtras.json";
import serviceExtrasZh from "@/app/translations/Chinese/serviceExtras.json";

// Content images only: icons, flags, footer icons and OG cards never go to image search
const CONTENT_IMAGE = /^\/images\/(?!og\/|footer_icon\/).+\.(webp|png|jpe?g)$/i;

// Every content image path found anywhere inside a translation object
export function collectImagePaths(value: unknown, found = new Set<string>()): string[] {
  if (typeof value === "string") {
    if (CONTENT_IMAGE.test(value)) found.add(value);
  } else if (Array.isArray(value)) {
    value.forEach((v) => collectImagePaths(v, found));
  } else if (value && typeof value === "object") {
    Object.values(value).forEach((v) => collectImagePaths(v, found));
  }
  return [...found];
}

type ByLang<T> = Record<string, T>;
const pick = <T,>(en: T, km: T, zh: T): ByLang<T> => ({ en, km, zh });

const aboutUs = pick(aboutUsEn, aboutUsKm, aboutUsZh);
const aboutSection = pick(aboutSectionEn, aboutSectionKm, aboutSectionZh);
const blogSection = pick(blogSectionEn, blogSectionKm, blogSectionZh);
const seenOn = pick(seenOnEn, seenOnKm, seenOnZh);
const sectionA = pick(sectionAEn, sectionAKm, sectionAZh);
const serviceDetail = pick<Record<string, unknown>>(serviceDetailEn, serviceDetailKm, serviceDetailZh);
const serviceDetailAbout = pick<Record<string, unknown>>(serviceDetailAboutEn, serviceDetailAboutKm, serviceDetailAboutZh);
const serviceExtras = pick<{ services: Record<string, unknown> }>(serviceExtrasEn, serviceExtrasKm, serviceExtrasZh);

const MOCK_SCREEN: Record<string, string> = {
  en: "/images/mock-screen_EN_v2.webp",
  km: "/images/mock-screen_KH_v2.webp",
  zh: "/images/mock-screen_CN_v2.webp",
};

// Rendered by components with a hard-coded path (not in translations); keep in step with them
const HOME_COMPONENT_IMAGES = [
  "/images/serviceDetail/Instant/Instant.webp",
  "/images/services/general.webp",
  "/images/services/deep.webp",
  "/images/services/office.webp",
  "/images/services/uphol.webp",
  "/images/services/washing.webp",
  "/images/services/Post_Reno.webp",
  "/images/services/AC_cleaning.webp",
  "/images/services/refrigerator.webp",
  "/images/testimonial/loung_coffee.webp",
  "/images/testimonial/willow_coffee.webp",
  "/images/testimonial/pang_coffee.webp",
  "/images/testimonial/aircon.webp",
  "/images/testimonial/all_in_bEasy.webp",
  "/images/testimonial/FreshNews.webp",
  "/images/compare/before-v2.webp",
  "/images/compare/after-v2.webp",
];

const ABOUT_COMPONENT_IMAGES = [
  "/images/about/aboutHero.webp",
  "/images/about/OUR_STORY.webp",
  "/images/about/OUR_VISION.webp",
  "/images/compare/before-v2.webp",
  "/images/compare/after-v2.webp",
  "/images/testimonial/loung_coffee.webp",
  "/images/testimonial/willow_coffee.webp",
  "/images/testimonial/pang_coffee.webp",
  "/images/testimonial/aircon.webp",
  "/images/testimonial/all_in_bEasy.webp",
  "/images/testimonial/FreshNews.webp",
];

export function homeImages(lang: string): string[] {
  return [
    "/images/bEasy_logo.webp",
    ...collectImagePaths(sectionA[lang]),
    ...collectImagePaths(aboutSection[lang]),
    ...collectImagePaths(blogSection[lang]),
    ...collectImagePaths(seenOn[lang]),
    ...HOME_COMPONENT_IMAGES,
    MOCK_SCREEN[lang],
  ];
}

export function aboutUsImages(lang: string): string[] {
  return [
    ...collectImagePaths(aboutUs[lang]),
    ...collectImagePaths(aboutSection[lang]),
    ...collectImagePaths(blogSection[lang]),
    ...ABOUT_COMPONENT_IMAGES,
    MOCK_SCREEN[lang],
  ];
}

export const contactImages = (): string[] => ["/images/bEasy-map.webp"];

// Hero, task photo, "why choose us" art and how-it-works step photos of one service
export function serviceImages(lang: string, id: string): string[] {
  return [
    ...collectImagePaths(serviceDetail[lang][id]),
    ...collectImagePaths(serviceDetailAbout[lang][id]),
    ...collectImagePaths(serviceExtras[lang].services[id]),
  ];
}
