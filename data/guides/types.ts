// Block-based content for SEO guide articles (media.json entries with type "guide").
//
// Inline text supports:
//   **bold**
//   [label](service:9)   -> service page (id from lib/services.ts)
//   [label](article:11)  -> another media article (id from media.json)
//   [label](https://…)   -> external link
export type GuideBlock =
  | { type: "p"; text: string }
  | { type: "h2" | "h3" | "h4"; text: string }
  | { type: "ul" | "ol"; items: string[] }
  | { type: "checklist"; items: string[] }
  | { type: "table"; head: string[]; rows: string[][] }
  | { type: "callout"; text: string; title?: string }
  // Booking call-to-action; `service` picks that service's app deep link
  | { type: "cta"; text: string; label: string; service?: number };

export interface GuideContent {
  // Exact <title>/meta description for search results; fall back to title/excerpt
  seoTitle?: string;
  metaDescription?: string;
  blocks: GuideBlock[];
}

export type Guide = Record<"en" | "km" | "zh", GuideContent>;
