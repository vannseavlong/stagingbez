import type { Metadata } from "next";
import React, { Suspense } from "react";
import "../globals.css";
import { inter, geistMono } from "../fonts";
import ParallaxProviderClient from "../components/ParallaxProviderClient";
import ImageProtection from "../components/ImageProtection";
import TelegramChatButton from "@/app/components/TelegramChatButton";
import AnalyticsProviderClient from "@/app/components/AnalyticsProviderClient";
import { LanguageProvider } from "../contexts/LanguageContext";
import { SiteFooter, SiteNav } from "../components/layout";
import { localBusinessJsonLd } from "@/lib/jsonld";
import EmbedFlagScript from "../components/EmbedFlagScript";
import StaffToolbar from "../components/StaffToolbar";

// Defaults only — every page overrides title/description/canonical/OG via
// pageMetadata() or its own generateMetadata. Canonical and hreflang must
// never be set here (they would apply to every page).
export const metadata: Metadata = {
  title: "bEasy Cambodia: Home & Office Cleaning in Phnom Penh",
  description:
    "Book home, office, deep, AC and refrigerator cleaning in Phnom Penh, Cambodia with the bEasy app.",
  icons: {
    icon: [
      { url: "/icons/beasy-64.png", sizes: "64x64", type: "image/png" },
    ],
    apple: { url: "/icons/beasy-apple-180.png", sizes: "180x180", type: "image/png" },
    shortcut: "/icons/beasy-64.png",
  },
  metadataBase: new URL("https://beasy.info/"),
  openGraph: {
    type: "website",
    siteName: "bEasy Cambodia",
    locale: "km_KH",
    title: "bEasy Cambodia: Home & Office Cleaning in Phnom Penh",
    description:
      "Book home, office, deep, AC and refrigerator cleaning in Phnom Penh, Cambodia with the bEasy app.",
  },
  twitter: {
    card: "summary_large_image",
  },
  verification: {
    google: "whBgyxWvVSMwCxgg3JkxZ6JKtp0Fbfzu3ccJuVX9A08",
  },
};

// Only en/km/zh exist: any other first segment (e.g. /sitemaps.xml) is a real 404, not the homepage
export const dynamicParams = false;

export async function generateStaticParams() {
  return [{ lang: "en" }, { lang: "km" }, { lang: "zh" }];
}

// This is the root layout for all locale pages, so <html lang> matches the URL
export default async function LangLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ lang: string }>;
}) {
  const { lang = "en" } = await params;
  const fontWrapperClass = lang === "km" ? "font-kantumruy" : "font-inter";

  return (
    <html lang={lang} suppressHydrationWarning>
      <head>
        {lang === "km" && (
          <link
            rel="stylesheet"
            href="https://fonts.googleapis.com/css2?family=Noto+Sans+Khmer:wght@300;400;500;700&display=swap"
          />
        )}
        {/* In-app embed mode (?embed=true); see the component for details */}
        <EmbedFlagScript />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(localBusinessJsonLd) }}
        />
      </head>
      <body
        className={`${inter.variable} ${geistMono.variable} antialiased font-inter`}
        suppressHydrationWarning
      >
        <ImageProtection />
        <ParallaxProviderClient>
          <LanguageProvider initialLanguage={lang}>
            <div className={fontWrapperClass}>
              <Suspense fallback={null}>
                <SiteNav />
              </Suspense>
              <>
                <Suspense fallback={null}>{children}</Suspense>
                {/* Analytics provider records UTM/referrer and emits page_view events */}
                <Suspense fallback={null}>
                  <AnalyticsProviderClient />
                </Suspense>
                {/* Telegram chat widget (client-only) */}
                <TelegramChatButton />
              </>
              <Suspense fallback={null}>
                <SiteFooter />
              </Suspense>
            </div>
          </LanguageProvider>
        </ParallaxProviderClient>
        <Suspense fallback={null}>
          <StaffToolbar />
        </Suspense>
      </body>
    </html>
  );
}
