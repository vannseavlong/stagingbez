import React from "react";
import Image, { type StaticImageData } from "next/image";

type Props = {
  title: string;
  // path to image in public/external URL OR a static import (StaticImageData)
  imageSrc?: string | StaticImageData;
  price?: string | number;
  className?: string;
  href?: string;
};

export default function ServiceItem({
  title,
  imageSrc = "/images/services/sofa.png",
  price = "0",
  className = "",
  href,
}: Props) {
  const Wrapper = href
    ? ({ children }: { children: React.ReactNode }) => (
      <a href={href} target="_blank" rel="noopener noreferrer" className="block">
        {children}
      </a>
    )
    : ({ children }: { children: React.ReactNode }) => <>{children}</>;

  return (
    <Wrapper>
      <article
        className={`bg-white rounded-2xl border border-gray-200 shadow-sm p-6 flex flex-col justify-between max-h-56.5 max-w-77.5 w-full cursor-pointer hover:shadow-md transition-shadow ${className}`}
        style={{ boxSizing: "border-box" }}
      >
        <div>
          <div className="inline-block rounded-lg p-2 bg-white border border-gray-100">
            {/* Use plain <img> to reliably load from /public; Next/Image sometimes needs static imports */}
            <Image
              src={imageSrc}
              alt={title}
              width={48}
              height={48}
              className="w-12 h-12 object-contain"
            />
          </div>

          <h4 className="mt-4 text-[18px] font-semibold text-gray-900 leading-tight">
            {title}
          </h4>
        </div>

        <>
          {/* make divider span the full card width including padded edges */}
          <hr className="-mx-6 my-6 border-t border-gray-200" />

          <div className="flex items-center justify-between">
            <span className="text-sm font-semibold bg-clip-text text-transparent bg-linear-to-r from-[#1B4CFA] to-[#102C90] hover:underline cursor-pointer">
              Book Now
            </span>
            <div className="text-lg font-extrabold text-gray-900">${price}</div>
          </div>
        </>
      </article>
    </Wrapper>
  );
}
