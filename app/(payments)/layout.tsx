import type { Metadata } from "next";
import "../globals.css";
import { inter, geistMono } from "../fonts";

// Payment pages live outside the [lang] site and must stay out of search results.
export const metadata: Metadata = {
  title: "Invoice | bEasy Cambodia",
  robots: { index: false, follow: false },
  icons: {
    icon: [
      { url: "/images/bEasy_logo.png", sizes: "64x64", type: "image/png" },
    ],
  },
};

export default function PaymentLayout({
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
