"use client";

import { useRef, useCallback, useState } from "react";
import { motion, useScroll, useMotionValueEvent } from "framer-motion";
import Image from "next/image";
import { ChevronLeft, ChevronRight } from "lucide-react";

interface ScrollItem {
  title: string;
  description: string;
  imageUrl: string;
}

interface MobileScrollProps {
  items: ScrollItem[];
}

export function MobileScroll({ items }: MobileScrollProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [activeIndex, setActiveIndex] = useState(0);

  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ["start start", "end end"],
  });

  useMotionValueEvent(scrollYProgress, "change", (value) => {
    const index = Math.min(Math.floor(value * items.length), items.length - 1);
    setActiveIndex(index);
  });

  const scrollToItem = useCallback(
    (index: number) => {
      if (!containerRef.current) return;
      setActiveIndex(index);
      const containerTop =
        containerRef.current.getBoundingClientRect().top + window.scrollY;
      const containerHeight = containerRef.current.offsetHeight;
      const scrollRange = containerHeight - window.innerHeight;
      const targetProgress = (index + 0.5) / items.length;
      window.scrollTo({
        top: containerTop + targetProgress * scrollRange,
        behavior: "instant" as ScrollBehavior,
      });
    },
    [items.length]
  );

  return (
    <div
      ref={containerRef}
      className="relative"
      style={{ height: `${items.length * 120}vh` }}
    >
      <div className="sticky top-[10vh] h-[80vh] flex flex-col items-center justify-center px-4 py-0">
        {/* Text area */}
        <div className="w-full max-w-3xl mb-6">
          <div className="relative min-h-35 flex items-center justify-center">
            {items.map((item, index) => (
              <TextItem key={index} item={item} isActive={index === activeIndex} />
            ))}
          </div>
        </div>

        {/* Image area */}
        <div className="w-full max-w-xl flex-1 max-h-[45vh]">
          <div className="relative w-full h-full rounded-2xl overflow-hidden">
            {items.map((item, index) => (
              <ImageItem
                key={index}
                item={item}
                isActive={index === activeIndex}
                isPriority={index === 0}
              />
            ))}
          </div>
        </div>

        {/* Prev / Next buttons below the mock screen */}
        <div className="mt-6 flex gap-3">
          <button
            onClick={() => scrollToItem(activeIndex - 1)}
            disabled={activeIndex === 0}
            className="flex items-center justify-center w-10 h-10 rounded-full border border-gray-300 bg-white text-gray-700 hover:bg-gray-100 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
            aria-label="Previous"
          >
            <ChevronLeft size={20} />
          </button>
          <button
            onClick={() => scrollToItem(activeIndex + 1)}
            disabled={activeIndex === items.length - 1}
            className="flex items-center justify-center w-10 h-10 rounded-full border border-gray-300 bg-white text-gray-700 hover:bg-gray-100 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
            aria-label="Next"
          >
            <ChevronRight size={20} />
          </button>
        </div>
      </div>
    </div>
  );
}

function TextItem({
  item,
  isActive,
}: {
  item: ScrollItem;
  isActive: boolean;
}) {
  return (
    <motion.div
      animate={{ opacity: isActive ? 1 : 0, y: isActive ? 0 : 20 }}
      transition={{ duration: 0.35, ease: "easeInOut" }}
      className="absolute inset-0 flex flex-col items-center justify-center text-center"
    >
      <h3 className="text-lg md:text-xl font-bold text-[#1a1a1a] mb-4">
        {item.title}
      </h3>
      <p className="text-sm md:text-base font-medium text-[#1a1a1a]">
        {item.description}
      </p>
    </motion.div>
  );
}

function ImageItem({
  item,
  isActive,
  isPriority,
}: {
  item: ScrollItem;
  isActive: boolean;
  isPriority: boolean;
}) {
  return (
    <motion.div
      animate={{ opacity: isActive ? 1 : 0, scale: isActive ? 1 : 0.96 }}
      transition={{ duration: 0.35, ease: "easeInOut" }}
      className="absolute inset-0 flex items-center justify-center"
    >
      <div className="relative w-full h-full">
        <Image
          src={item.imageUrl}
          alt={item.title}
          fill
          className="object-contain"
          priority={isPriority}
        />
      </div>
    </motion.div>
  );
}
