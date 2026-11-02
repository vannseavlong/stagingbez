import Image from "next/image";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import SimilarMedia from "@/app/components/sections/similarMedia";
import InstallSection from "@/app/components/sections/InstallAppSection";
import { ReactNode } from "react";
import { parseSortDate } from "@/lib/utils";
import { LOCALES, SITE_URL, defaultOgImage, localeAlternates, ogLocale } from "@/lib/seo";
import { getAllMediaSlugs, getMediaIdBySlug, isMediaPublished } from "@/lib/media";
import { getGuide } from "@/data/guides";
import GuideBody from "@/app/components/sections/GuideBody";
import RelatedLinks from "@/app/components/common/RelatedLinks";
import { servicesForGuide } from "@/lib/related";
import mediaEn from "@/app/translations/English/media.json";
import mediaKm from "@/app/translations/Khmer/media.json";
import mediaZh from "@/app/translations/Chinese/media.json";

interface MediaArticle {
  id?: number;
  image?: string;
  images?: string[] | string;
  date?: string;
  sortDate?: string;
  title?: string;
  description?: string;
  body?: string;
  sections?: Array<{
    heading?: string;
    content?: string;
    bullet?: string[];
    quote?: string;
  }>;
  highlight?: string;
  type?: string;
  draft?: boolean;
  fullBanner?: boolean; // display full banner in media detail page
}

type Params = Promise<{ lang: string; slug: string }>;

const mediaMap: Record<string, { articles?: MediaArticle[] }> = {
  en: mediaEn,
  km: mediaKm,
  zh: mediaZh,
};

// Resolve the slug to the article in the route's language (English fallback)
function getArticle(lang: string, slug: string): MediaArticle | undefined {
  const id = getMediaIdBySlug(slug);
  if (id === undefined) return undefined;
  const find = (articles?: MediaArticle[]) =>
    articles?.find((a) => Number(a?.id) === id);
  return find(mediaMap[lang]?.articles) ?? find(mediaEn.articles);
}

function excerpt(article: MediaArticle): string {
  const text = String(
    article.highlight || article.body || article.description || ""
  )
    .replace(/\s+/g, " ")
    .trim();
  return text.length > 160 ? `${text.slice(0, 157).trimEnd()}...` : text;
}

export function generateStaticParams() {
  return LOCALES.flatMap((lang) =>
    getAllMediaSlugs().map((slug) => ({ lang, slug }))
  );
}

// Unknown slugs 404 instead of rendering on demand
export const dynamicParams = false;

export async function generateMetadata({
  params,
}: {
  params: Params;
}): Promise<Metadata> {
  const { lang, slug } = await params;
  const article = getArticle(lang, slug);
  if (!article || !isMediaPublished(article)) return {};

  const guide = getGuide(article.id, lang);
  const title = guide?.seoTitle ?? `${article.title} | bEasy Cambodia`;
  const description = guide?.metaDescription ?? excerpt(article);
  const images = article.image
    ? [{ url: article.image, alt: article.title }]
    : [defaultOgImage(lang)];

  return {
    title,
    description,
    alternates: localeAlternates(lang, `/media/${slug}`),
    openGraph: {
      type: "article",
      siteName: "bEasy Cambodia",
      locale: ogLocale(lang),
      url: `${SITE_URL}/${lang}/media/${slug}`,
      title,
      description,
      images,
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [article.image ?? defaultOgImage(lang).url],
    },
  };
}

export default async function MediaDetail({ params }: { params: Params }) {
  const { lang, slug } = await params;
  const article = getArticle(lang, slug);

  // Drafts 404 until released
  if (!article || !isMediaPublished(article)) {
    notFound();
  }

  const guide = getGuide(article.id, lang);

  // parseSortDate returns local midnight; format as a plain date so the
  // build machine's timezone can't shift it to the previous day
  const publishedMs = parseSortDate(article.sortDate);
  const publishedDate = publishedMs ? new Date(publishedMs) : null;
  const published = publishedDate
    ? `${publishedDate.getFullYear()}-${String(publishedDate.getMonth() + 1).padStart(2, "0")}-${String(publishedDate.getDate()).padStart(2, "0")}`
    : undefined;
  const articleJsonLd = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: article.title,
    description: guide?.metaDescription ?? excerpt(article),
    image: article.image ? `${SITE_URL}${article.image}` : undefined,
    datePublished: published,
    inLanguage: lang,
    mainEntityOfPage: `${SITE_URL}/${lang}/media/${slug}`,
    author: { "@type": "Organization", name: "bEasy Cambodia", url: SITE_URL },
    publisher: {
      "@type": "Organization",
      name: "bEasy Cambodia",
      logo: {
        "@type": "ImageObject",
        url: `${SITE_URL}/images/bEasy_logo.png`,
      },
    },
  };

  // Build paragraphs: prefer body, fall back to description
  const rawBody: string = String(article.body || article.description || "");
  const paragraphs = rawBody
    .split(/\n+/)
    .map((p: string) => p.trim())
    .filter(Boolean) as string[];

  return (
    <section className="bg-white text-black py-12 lg:py-20 md:py-16 pt-20">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(articleJsonLd) }}
      />
      <div className="max-w-[1440px] mx-auto px-6 md:px-30 lg:px-75">
        {/* Hero Image: `fullBanner: true` in media.json shows the whole 16:9 image; otherwise the legacy cropped banner */}
        {article.image && article.fullBanner && (
          <div className="mb-10 md:mb-12 flex items-center justify-center">
            <div className="relative w-full max-w-[900px] aspect-video overflow-hidden bg-gray-100">
              <Image
                src={article.image}
                alt={article.title || "Media Image"}
                fill
                priority
                sizes="(min-width: 1024px) 900px, 100vw"
                className="object-contain"
              />
            </div>
          </div>
        )}
        {article.image && !article.fullBanner && (
          <div className="mb-10 md:mb-12 items-center justify-center flex">
            <div className="relative lg:w-[900px] lg:h-[340px] w-[400px] h-[234px] md:w-[528px] md:h-[240px] overflow-hidden bg-gray-100">
              <Image
                src={article.image}
                alt={article.title || "Media Image"}
                fill
                priority
                className="object-cover"
              />
            </div>
          </div>
        )}

        {/* Title + Date */}
        <header
          className="mb-8 md:mb-10 flex flex-col gap-4"
          data-aos="fade-up"
        >
          <h1 className="text-[24px] md:text-[32px] font-bold leading-tight font-sans">
            {article.title || "Untitled"}
          </h1>
          {article.date && (
            <div className="flex items-center gap-2 text-gray-500 text-[16px] md:text-[16px]">
              <span>{article.date}</span>
            </div>
          )}
        </header>

        {/* Guide articles: block-based content */}
        {guide && (
          <GuideBody blocks={guide.blocks} lang={lang} articleId={article.id} />
        )}

        {/* Body paragraphs */}
        <div className={guide ? undefined : "space-y-6 md:space-y-7 mb-12"}>
          {!guide && paragraphs.map((p: string, i: number) => (
            <p
              key={i}
              className="text-[16px] md:text-[18px] leading-relaxed font-normal"
              data-aos="fade-up"
              data-aos-delay={i * 60}
            >
              {p}
            </p>
          ))}
        </div>

        {/* Highlight sentence */}
        {article.highlight && (
          <p
            className="font-semibold text-[16px] md:text-[18px] mb-6 md:mb-8"
            data-aos="fade-up"
          >
            {article.highlight}
          </p>
        )}

        {/* Structured sections */}
        {Array.isArray(article.sections) && article.sections.length > 0 && (
          <div className="space-y-10 md:space-y-12 mb-16">
            {article.sections.map((sec: any, idx: number) => (
              <div
                key={idx}
                data-aos="fade-up"
                data-aos-delay={idx * 80}
                className="space-y-4"
              >
                {sec.heading && (
                  <h2 className="text-[20px] md:text-[24px] font-semibold">
                    {idx + 1}. {sec.heading}
                  </h2>
                )}
                {sec.content && (
                  <p className="text-[16px] md:text-[18px] leading-relaxed text-black/80">
                    {sec.content}
                  </p>
                )}

                {sec.bullet && (
                  <ul className="list-disc list-inside text-[16px] md:text-[18px] leading-relaxed text-black/80">
                    {sec.bullet.map((item: any, i: number) => (
                      <li key={i}>{item}</li>
                    ))}
                  </ul>
                )}

                {sec.quote && (
                  <blockquote className="italic text-[16px] md:text-[18px] leading-relaxed text-black/80">
                    {sec.quote}
                  </blockquote>
                )}
              </div>
            ))}
          </div>
        )}

        <RelatedLinks lang={lang} serviceIds={servicesForGuide(Number(article.id))} />

        {/* Similar Articles */}
        <div className="mb-16 md:mb-24" data-aos="fade-up">
          <SimilarMedia excludeId={Number(article.id)} />
        </div>
      </div>

      <ContainWrapper>
        <section id="install">
          <InstallSection />
        </section>
      </ContainWrapper>
    </section>
  );
}

const ContainWrapper = ({ children }: { children: ReactNode }) => {
  return (
    <div className="bg-white">
      <div className="lg:max-w-[1440px] lg:mx-auto px-6 sm:px-8 lg:px-16">
        {children}
      </div>
    </div>
  );
};
