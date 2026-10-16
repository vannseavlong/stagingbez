"use client";

import { trackEvent } from "@/lib/analytics";

interface GuideCtaProps {
  href: string;
  label: string;
  articleId?: number;
  serviceId?: number;
}

export default function GuideCta({ href, label, articleId, serviceId }: GuideCtaProps) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      onClick={() =>
        trackEvent("guide_cta_click", {
          article_id: articleId,
          service_id: serviceId,
          href,
        })
      }
      className="bg-beasy-gradient inline-flex items-center justify-center rounded-full px-5 py-2 md:px-6 md:py-3 text-[14px] md:text-[16px] font-semibold text-white transition-opacity hover:opacity-90"
    >
      {label}
    </a>
  );
}
