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

interface DeskScrollProps {
  items: ScrollItem[];
}

export function DeskScroll({ items }: DeskScrollProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [activeIndex, setActiveIndex] = useState(0);

  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ["start start", "end end"],
  });

  // Update active item discretely as scroll crosses each boundary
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
      style={{ height: `${items.length * 100}vh` }}
    >
      <div className="sticky top-20 grid h-[80vh] items-center gap-2 lg:grid-cols-2 lg:gap-4 px-4">
        {/* Left Side - Text Steps */}
        <div className="relative h-full">
          {/* Center the text + buttons as one block */}
          <div className="absolute inset-0 flex items-center">
            <div className="w-full">
              {/* Fixed-height container so text items overlay for cross-fade */}
              <div className="relative h-40">
                {items.map((item, index) => (
                  <TextItem key={index} item={item} isActive={index === activeIndex} />
                ))}
              </div>

              {/* Buttons 40px below the text block */}
              <div className="mt-10 flex gap-3">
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
        </div>

        {/* Right Side - Images */}
        <div className="relative h-full items-center flex">
          <div className="relative h-105 w-full">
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
      className="absolute inset-0 flex items-center pointer-events-none"
    >
      <div className="w-full">
        <h2 className="text-[20px] md:text-[24px] font-bold mb-6 text-[#1a1a1a]">
          {item.title}
        </h2>
        <p className="text-[16px] md:text-[18px] font-medium text-[#1a1a1a] max-w-xl">
          {item.description}
        </p>
      </div>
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
      className="absolute inset-0"
    >
      <div className="h-full w-full overflow-hidden">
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
