// Plain text with [label](/path) or [label](https://...) links, used in FAQ answers.
// No imports, so it can be tested with plain `node --test`.

export type TextPart = { text: string; href?: string };

const LINK = /\[([^\]]+)\]\(((?:\/|https:\/\/)[^)\s]*)\)/g;

export const POLICY_PATH = "/reschedule-cancellation-policy";

export function splitLinks(text: string): TextPart[] {
  const parts: TextPart[] = [];
  let last = 0;
  for (const m of text.matchAll(LINK)) {
    if (m.index > last) parts.push({ text: text.slice(last, m.index) });
    parts.push({ text: m[1], href: m[2] });
    last = m.index + m[0].length;
  }
  if (last < text.length) parts.push({ text: text.slice(last) });
  return parts;
}

// For JSON-LD and anywhere a link cannot be shown: keep the label only.
export function stripLinks(text: string): string {
  return text.replace(LINK, "$1");
}
