// Single source of truth for service URL slugs.
// Slugs are language-neutral so /en, /km and /zh share the same path
// (keeps hreflang alternates aligned and survives language switching).
// Numeric ids are still used internally to look up translations.

export const SERVICE_SLUGS: Record<number, string> = {
  1: "general-cleaning",
  2: "deep-cleaning",
  3: "office-cleaning",
  4: "upholstery-cleaning",
  5: "pest-control",
  6: "washing-machine-cleaning",
  7: "post-renovation-cleaning",
  8: "ac-cleaning",
  9: "instant-cleaning",
};

export function getServiceSlug(id: number | string): string | undefined {
  return SERVICE_SLUGS[Number(id)];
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
