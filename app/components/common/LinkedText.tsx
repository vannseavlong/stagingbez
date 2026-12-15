import { Fragment } from "react";
import Link from "next/link";
import { splitLinks } from "@/lib/linked-text";

const LINK_CLASS = "text-indigo-600 hover:text-indigo-800 underline";

type Props = { text: string; lang: string; tabIndex?: number };

export default function LinkedText({ text, lang, tabIndex }: Props) {
  return (
    <>
      {splitLinks(text).map((part, i) => {
        if (!part.href) return <Fragment key={i}>{part.text}</Fragment>;
        const external = part.href.startsWith("https://");
        return external ? (
          <a key={i} href={part.href} target="_blank" rel="noopener noreferrer" tabIndex={tabIndex} className={LINK_CLASS}>
            {part.text}
          </a>
        ) : (
          <Link key={i} href={`/${lang}${part.href}`} tabIndex={tabIndex} className={LINK_CLASS}>
            {part.text}
          </Link>
        );
      })}
    </>
  );
}
