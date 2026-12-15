import { SECTION_BODY, SECTION_DESC, SECTION_EYEBROW } from "@/app/components/common/sectionText";
import PolicyFeeTable from "@/app/components/policy/PolicyFeeTable";
import PolicySection from "@/app/components/policy/PolicySection";
import { getBookingPolicy } from "@/lib/booking-policy";
import type { LangParams } from "@/lib/seo";

const H2 = "text-[22px] md:text-[28px] font-bold leading-snug text-[#1a1a1a] font-sans";

export default async function ReschedulePolicyPage({ params }: LangParams) {
  const { lang } = await params;
  const { header, checkout, table, example, sections } = getBookingPolicy(lang);

  return (
    <div className="min-h-screen bg-white">
      <main className="mx-auto w-full max-w-4xl px-6 sm:px-8 py-12 md:py-16">
        <header className="mb-12">
          <p className={SECTION_EYEBROW}>{header.subtitle}</p>
          <h1 className="mt-2 text-[28px] md:text-[40px] font-bold leading-tight text-[#1a1a1a] font-sans">{header.title}</h1>
          <p className={`${SECTION_DESC} mt-6`}>{header.intro}</p>
        </header>

        <section aria-labelledby="checkout" className="mb-12">
          <h2 id="checkout" className={H2}>{checkout.title}</h2>
          <p className={`${SECTION_BODY} mt-3`}>{checkout.body}</p>
        </section>

        <section aria-labelledby="fees" className="mb-12">
          <h2 id="fees" className={`${H2} mb-6`}>{table.title}</h2>
          <PolicyFeeTable columns={table.columns} rows={table.rows} />
          <ul className="mt-6 flex flex-col gap-2 list-disc pl-5">
            {table.notes.map((note) => (
              <li key={note} className={SECTION_BODY}>{note}</li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="example" className="mb-12 rounded-xl bg-gray-50 p-6">
          <h2 id="example" className="text-[18px] md:text-[20px] font-bold text-[#1a1a1a] font-sans">{example.title}</h2>
          <p className={`${SECTION_BODY} mt-3`}>{example.body}</p>
        </section>

        {sections.map((section) => (
          <PolicySection key={section.id} node={section} />
        ))}
      </main>
    </div>
  );
}
