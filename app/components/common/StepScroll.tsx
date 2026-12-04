"use client";

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { motion } from "framer-motion";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { StepImage, StepImageDots } from "./StepImage";
import { useStepScroll, type StepFrame, type StepSlide } from "@/app/hooks/useStepScroll";

type Props = {
  items: StepSlide[];
  // Section heading. Rendered once (no duplicate h2/h3 in the HTML) for both layouts.
  header?: ReactNode;
};

// How It Works scroll layout, one tree for all screen sizes.
// Desktop: heading + steps pin together 32px under the 86px navbar (no own top/bottom padding,
// so the section keeps the standard gap); text left, screenshot right.
// Mobile: the panel pins with the heading pushed above the screen (sticky top = 80px navbar
// minus the heading height), so the heading scrolls away and the step + screenshot fill the screen.
export function StepScroll({ items, header }: Props) {
  const { containerRef, frames, activeFrame, activeStep, goToFrame } = useStepScroll(items);
  const current = frames[activeFrame];

  const headRef = useRef<HTMLDivElement>(null);
  const [headH, setHeadH] = useState(0);
  useEffect(() => {
    const el = headRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setHeadH(el.offsetHeight));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  if (frames.length === 0) return null;

  const nav = (
    <div className="flex shrink-0 gap-3">
      <NavButton label="Previous" disabled={activeFrame === 0} onClick={() => goToFrame(activeFrame - 1)}>
        <ChevronLeft size={20} />
      </NavButton>
      <NavButton
        label="Next"
        disabled={activeFrame === frames.length - 1}
        onClick={() => goToFrame(activeFrame + 1)}
      >
        <ChevronRight size={20} />
      </NavButton>
    </div>
  );

  return (
    <div
      ref={containerRef}
      // -mb-4: the mobile panel's bottom padding is only for the pinned view, not extra section gap.
      className="relative -mb-4 lg:mb-0 [--frame-h:100vh] lg:[--frame-h:85vh]"
      style={{ height: `calc(var(--frame-h) * ${frames.length})` }}
    >
      <div
        className="sticky top-[calc(80px-var(--head-h))] h-[calc(100svh-80px+var(--head-h))] flex flex-col px-4 pb-4 lg:top-[118px] lg:h-auto lg:pb-0"
        style={{ "--head-h": `${headH}px` } as CSSProperties}
      >
        {header && (
          <div ref={headRef} className="shrink-0 pb-6 lg:pb-10 xl:pb-12">
            {header}
          </div>
        )}

        <div className="flex min-h-0 flex-1 flex-col items-center pt-4 lg:pt-0 lg:grid lg:grid-cols-2 lg:items-center lg:gap-4">
          {/* Step text (cross-fades; the grid cell grows to the longest step) */}
          <div className="w-full max-w-3xl shrink-0 mb-3 lg:mb-0 lg:max-w-none">
            <div className="grid min-h-35 lg:min-h-40">
              {items.map((item, index) => (
                <TextItem key={index} item={item} isActive={index === activeStep} />
              ))}
            </div>
            <div className="hidden lg:mt-10 lg:flex">{nav}</div>
          </div>

          {/* Screenshot */}
          <div className="flex w-full min-h-0 flex-1 flex-col items-center lg:flex-none lg:justify-center lg:gap-4">
            <div className="relative w-full max-w-xl min-h-0 flex-1 max-h-[520px] lg:max-w-none lg:flex-none lg:max-h-none lg:h-[clamp(180px,calc(100vh-440px),600px)]">
              {frames.map((frame, index) => (
                <ImageItem
                  key={index}
                  frame={frame}
                  alt={items[frame.step]?.title ?? ""}
                  isActive={index === activeFrame}
                />
              ))}
            </div>
            <div className="mt-3 shrink-0 lg:mt-0">
              <StepImageDots count={current?.count ?? 1} active={current?.index ?? 0} />
            </div>
          </div>

          <div className="mt-3 lg:hidden">{nav}</div>
        </div>
      </div>
    </div>
  );
}

function NavButton({
  label,
  disabled,
  onClick,
  children,
}: {
  label: string;
  disabled: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      className="flex items-center justify-center w-10 h-10 rounded-full border border-gray-300 bg-white text-gray-700 hover:bg-gray-100 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
    >
      {children}
    </button>
  );
}

function TextItem({ item, isActive }: { item: StepSlide; isActive: boolean }) {
  return (
    <motion.div
      initial={false}
      animate={{ opacity: isActive ? 1 : 0, y: isActive ? 0 : 20 }}
      transition={{ duration: 0.35, ease: "easeInOut" }}
      className="col-start-1 row-start-1 flex flex-col items-center justify-center text-center pointer-events-none lg:items-start lg:text-left"
      aria-hidden={!isActive}
    >
      <h3 className="text-lg md:text-xl lg:text-[24px] font-bold text-[#1a1a1a] mb-2 md:mb-4 lg:mb-6">
        {item.title}
      </h3>
      <p className="text-sm md:text-base lg:text-[18px] font-medium text-[#1a1a1a] lg:max-w-xl">
        {item.description}
      </p>
    </motion.div>
  );
}

function ImageItem({ frame, alt, isActive }: { frame: StepFrame; alt: string; isActive: boolean }) {
  return (
    <motion.div
      initial={false}
      animate={{ opacity: isActive ? 1 : 0, scale: isActive ? 1 : 0.96 }}
      transition={{ duration: 0.35, ease: "easeInOut" }}
      className="absolute inset-0"
    >
      <StepImage
        src={frame.src}
        alt={frame.count > 1 ? `${alt} (${frame.index + 1}/${frame.count})` : alt}
        sizes="(min-width: 1440px) 650px, (min-width: 1024px) 50vw, (min-width: 640px) 576px, 100vw"
      />
    </motion.div>
  );
}
