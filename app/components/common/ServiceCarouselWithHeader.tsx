"use client";
import React, { ReactNode, useRef, useEffect, useState, useCallback } from "react";
import ServiceCarousel, { ServiceCarouselHandle } from "./ServiceCarousel";
import { ChevronLeft, ChevronRight } from "lucide-react";

type Props = {
  title?: string;
  subtitle?: string;
  children: ReactNode;
};

export default function ServiceCarouselWithHeader({
  title,
  subtitle,
  children,
}: Props) {
  const ref = useRef<ServiceCarouselHandle | null>(null);
  const [showNav, setShowNav] = useState(true);
  const [edges, setEdges] = useState({ atStart: true, atEnd: false });
  const handleEdgesChange = useCallback(
    (next: { atStart: boolean; atEnd: boolean }) => setEdges(next),
    []
  );

  useEffect(() => {
    const check = () => {
      const isOverflow = ref.current?.isOverflowing() ?? false;
      setShowNav(isOverflow);
    };

    // Check initially and on resize
    check();
    // also schedule a delayed check to allow children to render and measure
    const t = setTimeout(check, 120);
    window.addEventListener("resize", check);
    return () => {
      window.removeEventListener("resize", check);
      clearTimeout(t);
    };
  }, []);

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          {subtitle && (
            <p className="text-sm font-semibold text-[#0f4ac9]">{subtitle}</p>
          )}
          {title && <h3 className="text-2xl font-bold mt-2">{title}</h3>}
        </div>

        {showNav && (
          // Desktop/tablet: buttons beside the title (mobile uses overlay buttons below)
          <div className="hidden md:flex gap-3 items-center">
            <button
              onClick={() => ref.current?.prev()}
              aria-label="previous"
              className="border rounded-full border-gray-400 p-2 hover:bg-gray-300 transition"
            >
              <ChevronLeft className="text-black" />
            </button>
            <button
              onClick={() => ref.current?.next()}
              aria-label="next"
              className="border rounded-full border-gray-400 p-2 hover:bg-gray-300 transition"
            >
              <ChevronRight className="text-black" />
            </button>
          </div>
        )}
      </div>

      {/* Mobile: same overlay buttons as the Home page service scroll */}
      <div className="relative">
        {showNav && (
          <button
            onClick={() => ref.current?.prev()}
            disabled={edges.atStart}
            aria-label="previous"
            className="md:hidden absolute left-2 bottom-2 translate-y-1/2 z-20 bg-gray-200 hover:bg-gray-300 text-black rounded-full p-3 shadow transition disabled:opacity-30"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
        )}

        <ServiceCarousel ref={ref} onEdgesChange={handleEdgesChange}>
          {children}
        </ServiceCarousel>

        {showNav && (
          <button
            onClick={() => ref.current?.next()}
            disabled={edges.atEnd}
            aria-label="next"
            className="md:hidden absolute right-2 bottom-2 translate-y-1/2 z-20 bg-gray-200 hover:bg-gray-300 text-black rounded-full p-3 shadow transition disabled:opacity-30"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        )}
      </div>
    </div>
  );
}
