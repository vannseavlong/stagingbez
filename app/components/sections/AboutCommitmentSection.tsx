import type { AboutUsContent } from "@/app/hooks/useAboutUsContent";
import { SECTION_BODY, SECTION_EYEBROW, SECTION_TITLE } from "@/app/components/common/sectionText";

// About Us: short "Our commitment" text block.
export default function AboutCommitmentSection({ content }: { content: AboutUsContent["commitment"] }) {
  return (
    <section className="bg-white text-center max-w-3xl mx-auto">
      <p className={`${SECTION_EYEBROW} mb-4`}>
        {content.subtitle}
      </p>
      <h2 className={`${SECTION_TITLE} mb-6`}>
        {content.title}
      </h2>
      <div className="space-y-4">
        {content.paragraphs.map((p) => (
          <p key={p} className={SECTION_BODY}>
            {p}
          </p>
        ))}
      </div>
    </section>
  );
}
