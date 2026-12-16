import { SECTION_BODY } from "@/app/components/common/sectionText";
import PolicyDetailTable from "@/app/components/policy/PolicyDetailTable";
import type { PolicyNode } from "@/lib/booking-policy";

const HEADING = [
  "text-[22px] md:text-[28px] font-bold leading-snug text-[#1a1a1a] font-sans",
  "text-[18px] md:text-[22px] font-bold leading-snug text-[#1a1a1a] font-sans",
  "text-[16px] md:text-[18px] font-bold leading-snug text-[#1a1a1a] font-sans",
];

export default function PolicySection({ node, depth = 0 }: { node: PolicyNode; depth?: number }) {
  const level = Math.min(depth, HEADING.length - 1);
  const Heading = `h${Math.min(depth + 2, 4)}` as "h2" | "h3" | "h4";
  return (
    <section aria-labelledby={node.id} className={depth === 0 ? "mb-12" : "mt-8"}>
      <Heading id={node.id} className={HEADING[level]}>{node.title}</Heading>
      {node.paragraphs?.map((text) => (
        <p key={text} className={`${SECTION_BODY} mt-3`}>{text}</p>
      ))}
      {node.table && <PolicyDetailTable table={node.table} />}
      {node.items?.map((item) => (
        <p key={item.label} className={`${SECTION_BODY} mt-3`}>
          <strong className="font-semibold text-[#1a1a1a]">{item.label}.</strong> {item.text}
        </p>
      ))}
      {node.children?.map((child) => (
        <PolicySection key={child.id} node={child} depth={depth + 1} />
      ))}
    </section>
  );
}
