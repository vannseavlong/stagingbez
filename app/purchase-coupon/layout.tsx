import type { Metadata } from "next";
import "../globals.css";
import { inter, geistMono } from "../fonts";

// Standalone root layout: this invoice page lives outside the [lang] site.
// It shows per-customer data from the query string, so keep it out of search.
export const metadata: Metadata = {
  title: "Invoice | bEasy Cambodia",
  robots: { index: false, follow: false },
  icons: {
    icon: [
      { url: "/images/bEasy_logo.png", sizes: "64x64", type: "image/png" },
    ],
  },
};

export default function PurchaseCouponLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body
        className={`${inter.variable} ${geistMono.variable} antialiased font-inter`}
        suppressHydrationWarning
      >
        {children}
      </body>
    </html>
  );
}
