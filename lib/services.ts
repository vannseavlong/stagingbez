// Single source of truth for service URL slugs.
// Slugs are language-neutral so /en, /km and /zh share the same path
// (keeps hreflang alternates aligned and survives language switching).
// Numeric ids are still used internally to look up translations.

export const SERVICE_SLUGS: Record<number, string> = {
  1: "general-cleaning",
  2: "deep-cleaning",
  3: "office-cleaning",
  4: "upholstery-cleaning",
  // Pest Control hidden for now: removing its slug drops the detail page,
  // sitemap/JSON-LD entry, and its links in the navbar, footer and home page.
  // 5: "pest-control",
  6: "washing-machine-cleaning",
  7: "post-renovation-cleaning",
  8: "ac-cleaning",
  9: "instant-cleaning",
};

export function getServiceSlug(id: number | string): string | undefined {
  return SERVICE_SLUGS[Number(id)];
}

// Services without a slug (e.g. temporarily hidden ones) are not listed anywhere
export function isServiceVisible(id: number | string | undefined): boolean {
  return id !== undefined && getServiceSlug(id) !== undefined;
}

export function getServiceIdBySlug(slug: string): number | undefined {
  const entry = Object.entries(SERVICE_SLUGS).find(([, s]) => s === slug);
  return entry ? Number(entry[0]) : undefined;
}

// Build a service page href; falls back to the services section on the home page
// if the id has no slug (should not happen for known services).
export function serviceHref(lang: string, id: number | string): string {
  const slug = getServiceSlug(id);
  return slug ? `/${lang}/services/${slug}` : `/${lang}`;
}
