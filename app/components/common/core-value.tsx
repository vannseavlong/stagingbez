"use client";

import Image from "next/image";
import React from "react";

type CoreItem = {
  icon: string; // image src path
  title: string;
  description: string;
};

// Rendered once and laid out with responsive classes (mobile: one column, tablet: two
// columns, desktop: one row with dividers), so each heading appears once in the HTML.
// Desktop row has its own top border so it stays closed even when the photo above is not showing.
export default function CoreValue({ items }: { items: CoreItem[] }) {
  return (
    <section className="bg-white">
      <div className="max-w-[1440px] mx-auto">
        <div className="grid grid-cols-1 gap-4 mt-4 md:grid-cols-2 md:gap-0 md:mt-0 lg:flex lg:border-y lg:border-gray-200">
          {items.map((item, i) => (
            <div
              key={i}
              className="p-4 text-center md:border lg:flex-1 lg:px-6 lg:py-8 lg:border-y-0 lg:border-gray-200 lg:not-first:border-l-0"
            >
              <div className="flex justify-center mb-4">
                <Image
                  src={item.icon}
                  alt={item.title}
                  width={44}
                  height={44}
                  className="w-[44px] h-[44px]"
                />
              </div>
              <h3 className="text-base font-semibold text-gray-900 mb-4 md:mb-1 lg:mb-4 lg:text-[18px] lg:font-bold lg:text-[#1A1A1A] lg:font-sans">
                {item.title}
              </h3>
              <p className="text-gray-600 text-sm leading-relaxed mx-auto max-w-[220px] md:max-w-none lg:max-w-[260px] lg:text-[#3D3D3D]">
                {item.description}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
