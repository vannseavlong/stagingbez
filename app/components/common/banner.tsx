"use client";
import React, { useEffect, useState } from "react";
import DownloadAppButton from "@/app/components/common/DownloadAppButton";
import { getImageProps } from "next/image";

type Slide = {
  landscape: string;
  portrait?: string;
  alt?: string;
};

type Props = {
  slides: Slide[];
  title?: string;
  description?: string;
  showDownloadButton?: boolean;
  intervalMs?: number;
  className?: string;
};

export default function Banner({
  slides,
  title,
  description,
  showDownloadButton = true,
  intervalMs = 5000,
  className = "",
}: Props) {
  const [index, setIndex] = useState(0);

  useEffect(() => {
    if (!slides || slides.length <= 1) return;
    const id = setInterval(() => {
      setIndex((i) => (i + 1) % slides.length);
    }, intervalMs);
    return () => clearInterval(id);
  }, [slides, intervalMs]);

  return (
    <section
      className={`relative w-full h-screen overflow-hidden ${className}`}
    >
      <div className="absolute inset-0">
        {slides.map((s, i) => {
          const isActive = i === index;
          const common = { alt: s.alt || title || "bEasy cleaning service in Phnom Penh", fill: true, sizes: "100vw" };
          const { props: landscape } = getImageProps({ ...common, src: s.landscape });
          const { props: mobile } = getImageProps({ ...common, src: s.portrait || s.landscape });
          return (
            <div
              key={i}
              className={`absolute inset-0 transition-opacity duration-800 ease-in-out ${
                isActive ? "opacity-100" : "opacity-0 pointer-events-none"
              }`}
              aria-hidden={!isActive}
            >
              {/* <picture> so each screen size downloads only its own hero */}
              <picture>
                <source media="(min-width: 1024px)" srcSet={landscape.srcSet} sizes="100vw" />
                <img
                  {...mobile}
                  alt={common.alt}
                  loading={i === 0 ? "eager" : "lazy"}
                  fetchPriority={i === 0 ? "high" : "auto"}
                  style={{ ...mobile.style, objectFit: "cover" }}
                />
              </picture>
            </div>
          );
        })}
      </div>

      {/* Overlay content */}
      <div className="relative z-30 flex items-center justify-center h-full">
        <div className="text-center px-6 sm:px-8 lg:px-0 max-w-4xl">
          {title && (
            <h1 className="text-3xl md:text-5xl lg:text-6xl font-bold text-white drop-shadow-md mb-4">
              {title}
            </h1>
          )}
          {description && (
            <p className="text-sm md:text-lg text-white/90 mb-6">
              {description}
            </p>
          )}

          {showDownloadButton && (
            <div className="flex items-center justify-center">
              <DownloadAppButton />
            </div>
          )}
        </div>
      </div>

      {/* full-image uniform dim overlay so the title is readable on all slides */}
      <div className="absolute inset-0 bg-black/40 pointer-events-none z-20" />
    </section>
  );
}
