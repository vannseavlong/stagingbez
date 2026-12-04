import Link from "next/link";
import type { ReactNode } from "react";
import { isServiceVisible, serviceHref } from "@/lib/services";

const INLINE = /\*\*(.+?)\*\*|\[([^\]]+)\]\(([^)]+)\)/g;
export const inlineLinkClass = "text-[#1B4CFA] underline underline-offset-2 hover:text-[#102C90]";

type Props = {
  text: string;
  lang: string;
  // Resolves other "kind:id" targets (e.g. article:12). Unresolved targets render as plain text.
  linkFor?: (kind: string, id: string) => string | undefined;
};

// Renders **bold**, [label](service:ID), [label](url) and, via `linkFor`, other kind:ID targets.
// Kept free of heavy data imports so any page can use it (GuideBody adds article links).
export function InlineText({ text, lang, linkFor }: Props) {
  const nodes: ReactNode[] = [];
  let last = 0;
  let key = 0;
  for (const m of text.matchAll(INLINE)) {
    if (m.index > last) nodes.push(text.slice(last, m.index));
    if (m[1] !== undefined) {
      nodes.push(
        <strong key={key++}>
          <InlineText text={m[1]} lang={lang} linkFor={linkFor} />
        </strong>
      );
    } else {
      const [label, target] = [m[2], m[3]];
      const ref = target.match(/^([a-z]+):(\d+)$/);
      if (!ref) {
        // A plain URL or path.
        nodes.push(<a key={key++} href={target} className={inlineLinkClass}>{label}</a>);
      } else {
        const [, kind, id] = ref;
        // Hidden services have no page: keep the label as plain text.
        const href =
          kind === "service" ? (isServiceVisible(id) ? serviceHref(lang, id) : undefined) : linkFor?.(kind, id);
        nodes.push(
          href ? (
            <Link key={key++} href={href} className={inlineLinkClass}>{label}</Link>
          ) : (
            label
          )
        );
      }
    }
    last = m.index + m[0].length;
  }
  if (last < text.length) nodes.push(text.slice(last));
  return <>{nodes}</>;
}
