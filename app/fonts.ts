import { Geist_Mono, Inter } from "next/font/google";

// Shared by both root layouts ([lang] site and /purchase-coupon)
export const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
});

export const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});
