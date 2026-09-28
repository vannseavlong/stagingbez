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

// App deep links (AppsFlyer OneLink) for each service's "Book Now" buttons
const DEFAULT_BOOKING_LINK = "https://beasy.onelink.me/n7UZ/6tsirqzp";

const SERVICE_BOOKING_LINKS: Record<number, string> = {
  1: "https://beasy.onelink.me/n7UZ/uf1duqd3",
  2: "https://beasy.onelink.me/n7UZ/j2woz63h",
  3: "https://beasy.onelink.me/n7UZ/9bc1c99o",
  4: "https://beasy.onelink.me/n7UZ/rr4cxrbr",
  6: "https://beasy.onelink.me/n7UZ/dxq7gxpk",
  7: "https://beasy.onelink.me/n7UZ/jmh0c54e",
  8: "https://beasy.onelink.me/n7UZ/164n3mv6",
  9: "https://beasy.onelink.me/n7UZ/d2d1vbm5",
};

export function getServiceBookingLink(id: number | string | undefined): string {
  return SERVICE_BOOKING_LINKS[Number(id)] ?? DEFAULT_BOOKING_LINK;
}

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
