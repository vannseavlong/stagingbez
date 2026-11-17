import React from "react";
import Image, { type StaticImageData } from "next/image";

type Props = {
  title: string;
  imageSrc?: string | StaticImageData;
  price?: string | number;
  priceText?: string;
  bookNow?: string;
  className?: string;
  href?: string;
};

export default function ServiceItem({
  title,
  imageSrc = "/images/services/sofa.png",
  price,
  priceText,
  bookNow = "Book Now",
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
        className={`bg-white rounded-2xl border border-gray-200 shadow-sm px-6 pt-6 pb-4 flex flex-col justify-between max-h-64 max-w-77.5 w-full cursor-pointer hover:shadow-md transition-shadow ${className}`}
        style={{ boxSizing: "border-box" }}
      >
        <div>
          <div className="inline-block rounded-lg p-2 bg-white border border-gray-100">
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
          <hr className="-mx-6 my-6 border-t border-gray-200" />

          <div className="flex items-center justify-between">
            <div className="flex flex-col">
              {price != null && (
                <span className="text-xs text-gray-400">{priceText ?? "Start From:"}</span>
              )}
              <div className="text-lg font-extrabold text-gray-900">
                {price != null ? `$${price}` : priceText}
              </div>
            </div>
            <span className="text-sm font-semibold bg-clip-text text-transparent bg-linear-to-r from-[#1B4CFA] to-[#102C90] hover:underline cursor-pointer">
              {bookNow}
            </span>
          </div>
        </>
      </article>
    </Wrapper>
  );
}
