// Single source of truth for service URL slugs.
// Slugs are language-neutral so /en, /km and /zh share the same path
// (keeps hreflang alternates aligned and survives language switching).
// Numeric ids are still used internally to look up translations.

export const SERVICE_SLUGS: Record<number, string> = {
  // General Cleaning hidden for now: same mechanism as Pest Control below.
  // Restore the slug to bring the page, nav/footer/home links and sitemap back.
  // 1: "general-cleaning",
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
  10: "refrigerator-cleaning",
};

// App deep links for services with a dedicated booking destination.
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
  10: "https://beasy.onelink.me/n7UZ/9aia2net",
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

// Search terms per service (merged with the site-wide set in lib/seo.ts)
const SERVICE_KEYWORDS: Record<number, Record<"en" | "km", string[]>> = {
  1: {
    en: ["general cleaning Phnom Penh", "regular house cleaning", "home cleaner Cambodia", "apartment cleaning Phnom Penh"],
    km: ["សម្អាតទូទៅ ភ្នំពេញ", "សម្អាតផ្ទះប្រចាំ", "សម្អាតអាផាតមិន ភ្នំពេញ"],
  },
  2: {
    en: ["deep cleaning Phnom Penh", "deep house cleaning Cambodia", "move-in cleaning", "kitchen and bathroom deep clean"],
    km: ["សម្អាតស៊ីជម្រៅ ភ្នំពេញ", "សម្អាតផ្ទះស៊ីជម្រៅ", "សម្អាតផ្ទះថ្មី"],
  },
  3: {
    en: ["office cleaning Phnom Penh", "commercial cleaning Cambodia", "workplace cleaning service", "janitorial service Phnom Penh"],
    km: ["សម្អាតការិយាល័យ ភ្នំពេញ", "សេវាសម្អាតអាជីវកម្ម", "សម្អាតកន្លែងធ្វើការ"],
  },
  4: {
    en: ["sofa cleaning Phnom Penh", "upholstery cleaning Cambodia", "mattress cleaning Phnom Penh", "carpet cleaning Phnom Penh"],
    km: ["សម្អាតសាឡុង ភ្នំពេញ", "សម្អាតគ្រឿងក្នុង", "សម្អាតពូក ភ្នំពេញ", "សម្អាតកំរាលព្រំ"],
  },
  6: {
    en: ["washing machine cleaning Phnom Penh", "washer mold removal", "washing machine service Cambodia"],
    km: ["សម្អាតម៉ាស៊ីនបោកគក់ ភ្នំពេញ", "កម្ចាត់ផ្សិតម៉ាស៊ីនបោកគក់"],
  },
  7: {
    en: ["post renovation cleaning Phnom Penh", "after construction cleaning Cambodia", "builders clean", "renovation dust cleaning"],
    km: ["សម្អាតក្រោយការជួសជុល ភ្នំពេញ", "សម្អាតក្រោយសំណង់", "សម្អាតធូលីសំណង់"],
  },
  8: {
    en: ["AC cleaning Phnom Penh", "air conditioner cleaning Cambodia", "aircon service Phnom Penh", "AC servicing"],
    km: ["សម្អាតម៉ាស៊ីនត្រជាក់ ភ្នំពេញ", "លាងម៉ាស៊ីនត្រជាក់", "ថែទាំម៉ាស៊ីនត្រជាក់"],
  },
  9: {
    en: ["instant cleaning Phnom Penh", "hourly cleaner Cambodia", "cleaner $15 per hour", "1 hour cleaning service", "2 hour cleaning service", "same-day cleaning Phnom Penh", "on-demand cleaning service", "cheap cleaning service Phnom Penh"],
    km: ["សម្អាតរហ័ស ភ្នំពេញ", "សម្អាតតាមម៉ោង", "សម្អាត ១ ម៉ោង $15", "សម្អាតភ្លាមៗ", "សេវាសម្អាតតម្លៃសមរម្យ"],
  },
  10: {
    en: ["refrigerator cleaning Phnom Penh", "fridge cleaning service Cambodia", "fridge deep clean", "fridge smell removal"],
    km: ["សម្អាតទូទឹកកក ភ្នំពេញ", "សេវាសម្អាតទូទឹកកក", "លាងទូទឹកកក"],
  },
};

export function getServiceKeywords(id: number | string, lang: string): string[] {
  const k = SERVICE_KEYWORDS[Number(id)];
  // zh has no per-service set; pages fall back to the site-wide Chinese keywords in lib/seo.ts
  if (lang === "zh") return [];
  return k ? (lang === "km" ? k.km : k.en) : [];
}

// Hand-written search snippets for services where price is the selling point
export const SERVICE_META_OVERRIDES: Record<number, Record<"en" | "km" | "zh", { title: string; description: string }>> = {
  9: {
    en: {
      title: "Instant Cleaning from $15/Hour in Phnom Penh | bEasy",
      description:
        "Book an hourly cleaner in Phnom Penh: $15 for 1 hour or $30 for 2 hours. Pick the rooms and tasks you want cleaned, no full package needed. Instant Cleaning by bEasy.",
    },
    km: {
      title: "សេវាសម្អាតរហ័ស ចាប់ពី $15/ម៉ោង នៅភ្នំពេញ | bEasy",
      description:
        "កក់អ្នកសម្អាតតាមម៉ោង នៅភ្នំពេញ៖ $15 សម្រាប់ 1 ម៉ោង ឬ $30 សម្រាប់ 2 ម៉ោង។ ជ្រើសរើសតំបន់ និងកិច្ចការដែលចង់សម្អាត មិនចាំបាច់កក់កញ្ចប់ពេញ។ សេវាសម្អាតរហ័ស bEasy។",
    },
    zh: {
      title: "金边即时清洁，每小时 $15 起 | bEasy",
      description:
        "在金边按小时预订清洁人员：1 小时 $15，2 小时 $30。自选区域和任务，无需预订整套服务。bEasy 即时清洁。",
    },
  },
};
