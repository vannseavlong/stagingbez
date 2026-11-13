import Image from "next/image";
import SectionHeader from "./SectionHeader";
import type { SectionLabel, ServiceStep } from "@/lib/service-extras";

type Props = { label: SectionLabel; steps: ServiceStep[]; serviceName: string };

export default function ServiceSteps({ label, steps, serviceName }: Props) {
  if (!steps.length) return null;
  const wide = steps.length === 4 ? "xl:grid-cols-4" : "";

  return (
    <section>
      <SectionHeader subtitle={label.subtitle} title={label.title} />
      <ol className={`grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 ${wide} gap-6`}>
        {steps.map((step, i) => (
          <li key={step.id} className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden flex flex-col">
            {step.image && (
              <div className="relative aspect-2/1 bg-gray-100">
                <Image
                  src={step.image}
                  alt={`${serviceName}: ${step.title}`}
                  fill
                  sizes="(min-width: 1280px) 25vw, (min-width: 640px) 50vw, 100vw"
                  className="object-cover"
                />
              </div>
            )}
            <div className="p-5 flex flex-col gap-2">
              <span className="text-sm font-semibold text-[#1B4CFA]">{String(i + 1).padStart(2, "0")}</span>
              <h3 className="text-[18px] font-semibold text-gray-900 leading-snug">{step.title}</h3>
              <p className="text-[14px] md:text-[15px] text-gray-700 leading-[150%]">{step.description}</p>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}
