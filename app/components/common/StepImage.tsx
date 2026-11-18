import Image from "next/image";

type Props = {
  src: string;
  alt: string;
  // Rendered width hint for next/image; the scroll layouts pass their own.
  sizes?: string;
};

// Step screenshot for the How It Works scroll layouts. Fills its positioned parent.
// An empty `src` shows a phone-sized placeholder box with the step title.
export function StepImage({ src, alt, sizes = "(min-width: 1024px) 50vw, 90vw" }: Props) {
  if (!src) {
    return (
      <div className="absolute inset-0 flex items-center justify-center">
        <div
          role="img"
          aria-label={alt}
          className="flex h-[90%] aspect-[9/19] max-w-full items-center justify-center rounded-[32px] border-2 border-dashed border-gray-300 bg-gray-50 p-6 text-center text-[14px] font-semibold text-gray-500"
        >
          {alt}
        </div>
      </div>
    );
  }
  // Lazy: the section is far below the fold (same as main's change to the scroll layouts).
  return <Image src={src} alt={alt} fill sizes={sizes} className="object-contain" loading="lazy" />;
}

// Which screenshot of a multi-screenshot step is showing. Keeps its height when hidden
// so the layout does not jump between steps.
export function StepImageDots({ count, active }: { count: number; active: number }) {
  return (
    <div className={`flex h-2 justify-center gap-1.5 ${count > 1 ? "" : "invisible"}`} aria-hidden>
      {Array.from({ length: Math.max(count, 1) }, (_, i) => (
        <span
          key={i}
          className={`h-2 rounded-full transition-all duration-300 ${i === active ? "w-5 bg-[#1B4CFA]" : "w-2 bg-gray-300"}`}
        />
      ))}
    </div>
  );
}
