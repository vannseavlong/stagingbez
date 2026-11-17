import Link from "next/link";
import { Fragment, type ReactNode } from "react";
import type { GuideBlock } from "@/data/guides/types";
import { isMediaPublished, mediaHref } from "@/lib/media";
import mediaEn from "@/app/translations/English/media.json";
import { getServiceBookingLink, serviceHref } from "@/lib/services";
import { TELEGRAM_SUPPORT_URL } from "@/lib/constants";
import GuideCta from "@/app/components/common/GuideCta";

const INLINE = /\*\*(.+?)\*\*|\[([^\]]+)\]\(([^)]+)\)/g;
const linkClass = "text-[#1B4CFA] underline underline-offset-2 hover:text-[#102C90]";

// Guides cross-link to each other, but a not-yet-published article must not be
// linked (it would 404). Drop its "See: …" pointer; a bare link falls back to plain text.
const publishedIds = new Set(
  mediaEn.articles.filter((a) => isMediaPublished(a)).map((a) => String(a.id))
);
const isLive = (id: string) => publishedIds.has(id);

function withoutDeadLinks(text: string): string {
  return text
    .replace(/\s*(?:See:|មើលបន្ថែម៖)\s*\[[^\]]+\]\(article:(\d+)\)/g, (m, id) => (isLive(id) ? m : ""))
    .replace(/\[([^\]]+)\]\(article:(\d+)\)/g, (m, label, id) => (isLive(id) ? m : label));
}

// Renders **bold**, [label](service:ID), [label](article:ID) and [label](https://…)
function Inline({ text: rawText, lang }: { text: string; lang: string }) {
  const text = withoutDeadLinks(rawText);
  const nodes: ReactNode[] = [];
  let last = 0;
  let key = 0;
  for (const m of text.matchAll(INLINE)) {
    if (m.index > last) nodes.push(text.slice(last, m.index));
    if (m[1] !== undefined) {
      nodes.push(<strong key={key++}><Inline text={m[1]} lang={lang} /></strong>);
    } else {
      const [label, target] = [m[2], m[3]];
      const [kind, id] = target.split(":");
      if (kind === "service") {
        nodes.push(<Link key={key++} href={serviceHref(lang, id)} className={linkClass}>{label}</Link>);
      } else if (kind === "article") {
        nodes.push(<Link key={key++} href={mediaHref(lang, id)} className={linkClass}>{label}</Link>);
      } else {
        nodes.push(<a key={key++} href={target} className={linkClass}>{label}</a>);
      }
    }
    last = m.index + m[0].length;
  }
  if (last < text.length) nodes.push(text.slice(last));
  return <>{nodes}</>;
}

const body = "text-[15px] md:text-[18px] leading-[1.7] md:leading-relaxed text-black/80";

export default function GuideBody({
  blocks,
  lang,
  articleId,
}: {
  blocks: GuideBlock[];
  lang: string;
  articleId?: number;
}) {
  return (
    <div className="space-y-4 md:space-y-6 mb-10 md:mb-12">
      {blocks.map((b, i) => {
        switch (b.type) {
          case "p":
            return <p key={i} className={body}><Inline text={b.text} lang={lang} /></p>;
          case "h2":
            return <h2 key={i} className="text-[18px] md:text-[24px] font-semibold leading-snug pt-3 md:pt-4 text-black">{b.text}</h2>;
          case "h3":
            return <h3 key={i} className="text-[16px] md:text-[20px] font-semibold leading-snug pt-1 md:pt-2 text-black">{b.text}</h3>;
          case "h4":
            return <h4 key={i} className="text-[15px] md:text-[18px] font-semibold text-black">{b.text}</h4>;
          case "ul":
          case "ol": {
            const List = b.type;
            return (
              <List key={i} className={`${body} ${b.type === "ul" ? "list-disc" : "list-decimal"} pl-5 md:pl-6 space-y-1.5 md:space-y-2`}>
                {b.items.map((item, j) => (
                  <li key={j}><Inline text={item} lang={lang} /></li>
                ))}
              </List>
            );
          }
          case "checklist":
            return (
              <ul key={i} className={`${body} space-y-1.5 md:space-y-2`}>
                {b.items.map((item, j) => (
                  <li key={j} className="flex gap-3">
                    <span aria-hidden className="mt-1.5 h-4 w-4 shrink-0 rounded border border-black/30" />
                    <span><Inline text={item} lang={lang} /></span>
                  </li>
                ))}
              </ul>
            );
          case "table":
            return (
              <div key={i} className="overflow-x-auto rounded-lg border border-black/10">
                <table className="w-full text-left text-[13px] md:text-[16px] leading-snug">
                  <thead className="bg-black/[0.04]">
                    <tr>
                      {b.head.map((h, j) => (
                        <th key={j} className="px-3 py-2 md:px-4 md:py-3 font-semibold text-black">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {b.rows.map((row, r) => (
                      <tr key={r} className="border-t border-black/10 align-top">
                        {row.map((cell, c) => (
                          <Fragment key={c}>
                            {c === 0 ? (
                              <th scope="row" className="px-3 py-2 md:px-4 md:py-3 font-medium text-black"><Inline text={cell} lang={lang} /></th>
                            ) : (
                              <td className="px-3 py-2 md:px-4 md:py-3 text-black/80"><Inline text={cell} lang={lang} /></td>
                            )}
                          </Fragment>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            );
          case "callout":
            return (
              <aside key={i} className="rounded-lg bg-[#F1F5FF] p-4 md:p-5">
                {b.title && <p className="mb-1 font-semibold text-black">{b.title}</p>}
                <p className={body}><Inline text={b.text} lang={lang} /></p>
              </aside>
            );
          case "cta":
            return (
              <div key={i} className="rounded-xl bg-[#F1F5FF] p-4 md:p-8 flex flex-col items-start gap-3 md:gap-4">
                <p className="text-[15px] md:text-[18px] leading-[1.6] md:leading-relaxed font-medium text-black">
                  <Inline text={b.text} lang={lang} />
                </p>
                <GuideCta
                  href={b.service === 3 ? TELEGRAM_SUPPORT_URL : getServiceBookingLink(b.service)}
                  label={b.label}
                  articleId={articleId}
                  serviceId={b.service}
                />
              </div>
            );
        }
      })}
    </div>
  );
}
