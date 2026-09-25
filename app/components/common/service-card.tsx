"use client";

import Image from "next/image";
import Link from "next/link";
import { trackEvent } from "@/lib/analytics";
import { useLanguage } from "@/app/contexts/LanguageContext";
import { serviceHref } from "@/lib/services";
import { useTranslate } from "@/app/hooks/useTranslate";

interface ServiceCardProps {
  id: number | string;
  image: string;
  title: string;
  description: string;
  onClick?: () => void;
}
export default function ServiceCard({
  id,
  image,
  title,
  description,
  onClick,
}: ServiceCardProps) {
  const { currentLanguageCode } = useLanguage();
  const { t } = useTranslate();
  return (
    <Link
      href={serviceHref(currentLanguageCode, id)}
      className="group flex flex-col text-left w-62.5 shrink-0 cursor-pointer"
      onClick={() => {
        try {
          trackEvent("service_card_click", { title });
        } catch {}
        if (onClick) onClick();
      }}
    >
      {/* Image */}
      <div className="w-62.5 h-62.5 overflow-hidden  mb-6">
        <Image
          src={image}
          alt={title}
          width={250}
          height={250}
          className="w-62.5 h-62.5 object-cover transition-transform duration-300 group-hover:scale-105"
        />
      </div>

      {/* Title */}
      <h3 className="text-black text-[18px] md:text-lg font-bold tracking-wide mb-4 font-sans">
        {title}
      </h3>

      {/* Description */}
      <p className="text-black text-[16px] md:text-[16px] leading-7 opacity-80 ">
        {description}
      </p>

      {/* View More link */}
      <div className="mt-4">
        <span className="view-more text-sm">
          {t("service.header.viewMore", "View More")}
        </span>
      </div>
    </Link>
  );
}
