"use client";

import Image from "next/image";
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { useTranslate } from "@/app/hooks/useTranslate";

interface MediaCardProps {
  image: string;
  imageSizes?: string;
  date: string;
  title: string;
  body: string;
}

export default function MediaCard({
  image,
  imageSizes = "100vw",
  date,
  title,
  body,
}: MediaCardProps) {
  const { t } = useTranslate();
  return (
    <Card className="text-black bg-transparent shadow-none border-0 overflow-hidden">
      {/* Image */}
      {image && (
        <CardHeader className="relative h-50 md:h-55 lg:h-54 p-0">
          <Image
            src={image}
            alt={title}
            fill
            sizes={imageSizes}
            loading="lazy"
            className="object-cover"
          />
        </CardHeader>
      )}

      {/* Content */}
      <CardContent className="p-0 ">
        <CardDescription className="text-sm md:text-sm opacity-80 font-medium text-[#1A1A1A] mb-4">
          {date}
        </CardDescription>

        {/* <CardTitle className="h-[30px] md:w-[304px] md:h-[60px] lg:h-[60px] text-black  items-end justify-items-end font-[Inter] text-[20px] md:text-xl font-bold tracking-[1px] mb-4 line-clamp-2">
          {title}
        </CardTitle> */}

        <CardTitle
          className="text-black text-[20px] md:text-xl font-bold mb-4 line-clamp-2"
        >
          {title}
        </CardTitle>

        <p className="text-[#1A1A1A] font-medium text-[16px] md:text-base leading-relaxed opacity-80 line-clamp-3">
          {body}
        </p>
      </CardContent>

      {/* Footer */}
      <CardFooter className="p-0">
        <button
          type="button"
          className="flex items-center text-[14px] gap-2 view-more transition-colors font-medium"
        >
          {t("media.header.readMore", "Read More")}
          {/* <img 
    src={arrowright} 
    alt="arrow right" 
    className="w-6 h-6 object-contain" 
  /> */}
        </button>
      </CardFooter>
    </Card>
  );
}
