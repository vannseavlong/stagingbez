// Media article URL slugs. Like services, slugs are language-neutral so every
// locale shares the same path. Article content is still looked up by numeric id.
// Relative import: this file is also loaded by next.config.ts, where "@/" is not resolved
import mediaEn from "../app/translations/English/media.json";

// Locked slugs for published articles — changing one breaks indexed URLs,
// so add a new entry rather than editing an existing one.
const MEDIA_SLUGS: Record<number, string> = {
  1: "what-is-beasy",
  2: "beasy-events",
  3: "general-cleaning-vs-deep-cleaning",
  4: "5-tips-to-keep-your-sofa-clean",
  5: "childrens-day-fun-fair-black-friday",
  6: "family-event-at-arakawa",
  7: "chipmong-271-mega-mall",
  8: "support-to-refugees-in-preah-vihear",
  9: "walkstreet-engagement",
  // SEO guides (Month 1)
  10: "how-much-does-house-cleaning-cost-in-phnom-penh",
  11: "instant-cleaning-vs-deep-cleaning",
  12: "how-often-should-you-deep-clean-your-home",
  13: "how-to-clean-your-house-fast-before-guests-arrive",
  // Month 2-3 guides
  14: "how-much-does-sofa-cleaning-cost-in-phnom-penh",
  15: "how-often-should-you-clean-a-mattress",
  16: "how-often-should-you-clean-your-ac-in-cambodia",
  17: "why-does-my-washing-machine-smell",
  18: "how-to-clean-a-home-after-renovation",
  19: "move-in-cleaning-checklist-for-cambodia",
  20: "simple-weekly-cleaning-routine-for-busy-phnom-penh-homes",
  21: "office-cleaning-checklist-for-phnom-penh-businesses",
};

function slugify(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[’']/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

// New articles without a locked slug fall back to their English title
// (plus id, so two similar titles can never collide).
export function getMediaSlug(id: number | string): string {
  const n = Number(id);
  if (MEDIA_SLUGS[n]) return MEDIA_SLUGS[n];
  const title = mediaEn.articles.find((a) => Number(a.id) === n)?.title ?? "";
  return [slugify(title), String(id)].filter(Boolean).join("-");
}

export function getAllMediaSlugs(): string[] {
  return mediaEn.articles.filter(isMediaPublished).map((a) => getMediaSlug(a.id));
}

export function getMediaIdBySlug(slug: string): number | undefined {
  const article = mediaEn.articles.find((a) => getMediaSlug(a.id) === slug);
  return article ? Number(article.id) : undefined;
}

export function mediaHref(lang: string, id: number | string): string {
  return `/${lang}/media/${getMediaSlug(id)}`;
}

// Manual release: an article is live unless it is marked `draft: true` in media.json.
// Dates are display/sort only and never publish anything by themselves.
// To release a draft, remove `draft` from its entry in every language's media.json
// (and set `date`/`sortDate` to the release date so it sorts as newest).
// Takes `object` rather than `{ draft?: boolean }`: a type with only optional
// properties rejects articles that have no `draft` field (true once nothing is a draft).
export function isMediaPublished(article: object | undefined): boolean {
  return !!article && !(article as { draft?: boolean }).draft;
}

export function onlyPublished<T extends object>(articles: T[]): T[] {
  return articles.filter((a) => isMediaPublished(a));
}
