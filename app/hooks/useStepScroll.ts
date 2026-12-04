"use client";

import { useCallback, useMemo, useRef, useState } from "react";
import { useScroll, useMotionValueEvent } from "framer-motion";

// One How It Works step: text plus one or more screenshots.
// An empty `images` list shows a placeholder.
export type StepSlide = {
  title: string;
  description: string;
  images: string[];
};

// One scroll position: a single screenshot of a step.
export type StepFrame = {
  step: number;
  src: string;
  // Position of this screenshot inside its step, and how many the step has.
  index: number;
  count: number;
};

export function toFrames(steps: StepSlide[]): StepFrame[] {
  return steps.flatMap((s, step) => {
    const images = s.images.length ? s.images : [""];
    return images.map((src, index) => ({ step, src, index, count: images.length }));
  });
}

// Scroll-driven stepper: every screenshot gets an equal slice of the scroll range.
// The step (and its text) only changes when the first screenshot of the next step is reached.
export function useStepScroll(steps: StepSlide[]) {
  const containerRef = useRef<HTMLDivElement>(null);
  const frames = useMemo(() => toFrames(steps), [steps]);
  const [activeFrame, setActiveFrame] = useState(0);

  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ["start start", "end end"],
  });

  useMotionValueEvent(scrollYProgress, "change", (value) => {
    if (frames.length === 0) return;
    setActiveFrame(Math.min(Math.max(Math.floor(value * frames.length), 0), frames.length - 1));
  });

  const scrollToFrame = useCallback(
    (frame: number) => {
      const el = containerRef.current;
      if (!el) return;
      setActiveFrame(frame);
      const top = el.getBoundingClientRect().top + window.scrollY;
      const range = el.offsetHeight - window.innerHeight;
      window.scrollTo({
        top: top + ((frame + 0.5) / frames.length) * range,
        behavior: "instant" as ScrollBehavior,
      });
    },
    [frames.length]
  );

  const activeStep = frames[activeFrame]?.step ?? 0;

  // Prev/next move one screenshot at a time, so a step with several screenshots
  // shows each of them before moving on to the next step.
  const goToFrame = useCallback(
    (frame: number) => {
      if (frame >= 0 && frame < frames.length) scrollToFrame(frame);
    },
    [frames.length, scrollToFrame]
  );

  return { containerRef, frames, activeFrame, activeStep, goToFrame };
}
