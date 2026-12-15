"use client";

import Image from "next/image";
import Link from "next/link";

import { useLanguage } from "@/app/contexts/LanguageContext";
import { useTranslate } from "@/app/hooks/useTranslate";
import { trackEvent } from "@/lib/analytics";
import { CONTACT_PHONE_DISPLAY, CONTACT_PHONE_HREF } from "@/lib/contact";
import { POLICY_PATH } from "@/lib/linked-text";
import { isServiceVisible, serviceHref } from "@/lib/services";

export default function FooterSection() {
  const { currentLanguageCode } = useLanguage();
  const { getSection, ti } = useTranslate();

  const footer = getSection("footer") as {
    header?: { description?: string };
    links?: {
      company?: Array<{ key: string; title: string; href?: string }>;
      services?: Array<{ key: string; title: string }>;
    };
    social?: string;
    phoneLabel?: string;
    logoAlt?: string;
    socialAlt?: string;
    hours?: string;
    companyTitle?: string;
    servicesTitle?: string;
  };
  const header = footer?.header || {};
  const links = footer?.links || {};
  const serviceSection = getSection("service") as any;
  const serviceItems: Array<any> = Array.isArray(serviceSection?.items)
    ? serviceSection.items
    : [];
  const socialAlt = (platform: string) =>
    (footer?.socialAlt || "bEasy on {platform}").replace("{platform}", platform);
  const socialLabel = footer?.social || "Find us on";
  const handleSocialClick = (platform: string, href?: string) => {
    try {
      trackEvent("footer_media_click", { platform, href });
    } catch {
      // ignore
    }
  };

  return (
    <footer
      className="text-black font-sans py-20 pb-10  relative overflow-hidden bg-white"
      aria-label="Footer section"
    >
      <div className="max-w-360 mx-auto px-6 sm:px-8 lg:px-16 mt-16">
        <div className="grid grid-cols-1 gap-10 lg:gap-30 md:grid-cols-1 lg:grid-cols-2">
          {/* Column 1: Logo & Company Info */}
          <div className="flex flex-col gap-6">
            <div className="flex items-center gap-4">
              <Image
                className="w-30 h-12 object-contain"
                src="/images/new-logo.png"
                alt={footer?.logoAlt || "bEasy Cambodia logo"}
                width={96}
                height={96}
                priority
              />
            </div>

            <p className="text-[16px] text-[#1A1A1A] opacity-80 font-medium leading-relaxed max-w-md">
              {header.description}
            </p>

            <p className="text-[16px] text-[#1A1A1A] font-medium leading-relaxed">
              {footer.phoneLabel || "Phone"}:{" "}
              <a href={CONTACT_PHONE_HREF} className="hover:underline">
                {CONTACT_PHONE_DISPLAY}
              </a>
              {footer.hours ? <span className="block opacity-80">{footer.hours}</span> : null}
            </p>

            <h3 className="text-[16px] font-medium text-bllack mt-4 ">
              {socialLabel}
            </h3>
            <div className="flex flex-row md:flex-row justify-left md:justify-start items-center gap-6">
              <div className="flex space-x-3 md:space-x-6 ">
                <a
                  href="https://t.me/bEasy_Cs"
                  aria-label="Telegram"
                  className="flex justify-center items-center w-12 h-12 hover:opacity-80 transition-all duration-200"
                  onClick={() =>
                    handleSocialClick("Telegram", "https://t.me/bEasy_Cs")
                  }
                >
                  <Image
                    src="/images/footer_icon/telegram.png"
                    alt={socialAlt("Telegram")}
                    width={40}
                    height={40}
                    className="object-contain"
                  />
                </a>
                <a
                  href="https://www.facebook.com/bEasy.apps"
                  aria-label="Facebook"
                  className="flex justify-center items-center w-12 h-12 hover:opacity-80 transition-all duration-200"
                  onClick={() =>
                    handleSocialClick(
                      "Facebook",
                      "https://www.facebook.com/bEasy.apps"
                    )
                  }
                >
                  <Image
                    src="/images/footer_icon/facebook.png"
                    alt={socialAlt("Facebook")}
                    width={40}
                    height={40}
                    className="object-contain"
                  />
                </a>

                <a
                  href="https://www.tiktok.com/@beasy_kh?_t=ZS-90hWgLOiOZu&_r=1"
                  aria-label="TikTok"
                  className="flex justify-center items-center w-12 h-12 hover:opacity-80 transition-all duration-200"
                  onClick={() =>
                    handleSocialClick(
                      "TikTok",
                      "https://www.tiktok.com/@beasy_kh"
                    )
                  }
                >
                  <Image
                    src="/images/footer_icon/tiktok.png"
                    alt={socialAlt("TikTok")}
                    width={40}
                    height={40}
                    className="object-contain"
                  />
                </a>
                <a
                  href="https://www.instagram.com/beasy.cambodia?igsh=MTB4Nm82bjN1enl2YQ=="
                  aria-label="Instagram"
                  className="flex justify-center items-center w-12 h-12 hover:opacity-80 transition-all duration-200"
                  onClick={() =>
                    handleSocialClick(
                      "Instagram",
                      "https://www.instagram.com/beasy.cambodia"
                    )
                  }
                >
                  <Image
                    src="/images/footer_icon/instagram.png"
                    alt={socialAlt("Instagram")}
                    width={40}
                    height={40}
                    className="object-contain"
                  />
                </a>
                <a
                  href="https://www.youtube.com/@bEasy_kh"
                  aria-label="YouTube"
                  className="flex justify-center items-center w-12 h-12 hover:opacity-80 transition-all duration-200"
                  onClick={() =>
                    handleSocialClick(
                      "YouTube",
                      "https://www.youtube.com/@bEasy_kh"
                    )
                  }
                >
                  <Image
                    src="/images/footer_icon/youtube.svg"
                    alt={socialAlt("YouTube")}
                    width={40}
                    height={40}
                    className="object-contain"
                  />
                </a>
                <a
                  href="https://www.xiaohongshu.com/user/profile/68086663000000000d0099d2?xsec_token=YBHcAGxILC4VcSrFPUH1q1K6H17pJXIiIR78VD3yc0SWc%3D&xsec_source=app_share&xhsshare=CopyLink&shareRedId=ODk5MEhHPTk2NzUyOTgwNjdJOTg7OTpB&apptime=1762182553&share_id=d8f329dda0474128add3e2280ff373d3&share_channel=copy_link"
                  aria-label="RedNote"
                  className="flex justify-center items-center w-12 h-12 hover:opacity-80 transition-all duration-200"
                  onClick={() =>
                    handleSocialClick(
                      "RedNote",
                      "https://www.xiaohongshu.com/user/profile/68086663000000000d0099d2"
                    )
                  }
                >
                  <Image
                    src="/images/footer_icon/xiaohongshu.png"
                    alt={socialAlt("RedNote")}
                    width={40}
                    height={40}
                    className="object-contain"
                  />
                </a>
              </div>
            </div>
          </div>

          {/* Column 2: Contact Info */}
          <div className="flex justify-center lg:justify-end gap-10 md:justify-start lg:px-15">
            <div className="flex flex-cols-2 gap-10">
              <div className="flex flex-wrap gap-20">
                {/* Company */}
                <div>
                  <h3 className="text-lg text-black font-bold  tracking-wide mb-4">
                    {footer.companyTitle || "Company"}
                  </h3>
                  <ul className="text-base font-medium text-black space-y-4">
                    <li>
                      <Link
                        href={`/${currentLanguageCode}/about-us`}
                        className="hover:underline text-[16px] transition-colors"
                      >
                        {links.company && links.company[0]?.title
                          ? links.company[0].title
                          : "About Us"}
                      </Link>
                    </li>
                    <li>
                      <Link
                        href={`/${currentLanguageCode}/media-page`}
                        className="hover:underline text-[16px] transition-colors"
                      >
                        {links.company && links.company[1]?.title
                          ? links.company[1].title
                          : "Media"}
                      </Link>
                    </li>
                  </ul>
                </div>

                {/* Services */}
                <div className="gap-10 space-y-4">
                  <h3 className="text-lg text-black font-bold  tracking-wide mb-4">
                    {footer.servicesTitle || "Services"}
                  </h3>
                  <ul className="text-base font-medium text-black space-y-4 hover:text-beasy-gradient">
                    {(links.services || [])
                      .filter((s: { id?: number | string; key?: string }) =>
                        isServiceVisible(
                          s.id ??
                            serviceItems.find((si) => si?.key === s.key)?.id
                        )
                      )
                      .map(
                      (s: {
                        id?: number | string;
                        key?: string;
                        title: string;
                      }) => {
                        const resolvedId =
                          s.id ??
                          serviceItems.find((si) => si?.key === s.key)?.id ??
                          s.key;
                        return (
                          <li key={s.key ?? String(s.id)}>
                            <Link
                              href={serviceHref(currentLanguageCode, resolvedId)}
                              className="hover:underline text-[16px]  transition-colors"
                            >
                              {s.title}
                            </Link>
                          </li>
                        );
                      }
                    )}
                  </ul>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className=" border-t mt-16 pt-6 flex flex-col sm:flex-row justify-between items-center text-[16px] text-[#1A1A1A] font-medium space-y-4 sm:space-y-0">
          <p>{ti("footer.bottomText", { year: new Date().getFullYear() })}</p>

          <div className="flex flex-wrap justify-center sm:justify-end gap-4 ">
            <Link
              href={
                links.company && links.company[2]?.href
                  ? links.company[2].href.replace("{lang}", currentLanguageCode)
                  : `/${currentLanguageCode}/term-of-condition`
              }
              className=" hover:underline text-sm transition-colors "
              aria-label="Terms of Service"
            >
              {links.company && links.company[2]?.title
                ? links.company[2].title
                : "Terms of Service"}
            </Link>
            <span className=" text-black">•</span>
            <Link
              href={
                links.company && links.company[4]?.href
                  ? links.company[4].href.replace("{lang}", currentLanguageCode)
                  : `/${currentLanguageCode}${POLICY_PATH}`
              }
              className=" hover:underline text-sm transition-colors "
              aria-label="Cancellation and rescheduling fees"
            >
              {links.company && links.company[4]?.title
                ? links.company[4].title
                : "Cancellation and rescheduling fees"}
            </Link>
            <span className=" text-black">•</span>
            <Link
              href={
                links.company && links.company[3]?.href
                  ? links.company[3].href.replace("{lang}", currentLanguageCode)
                  : `/${currentLanguageCode}/privacy-policy`
              }
              className=" hover:underline text-sm  transition-colors "
              aria-label="Privacy Policy"
            >
              {links.company && links.company[3]?.title
                ? links.company[3].title
                : "Privacy Policy"}
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
