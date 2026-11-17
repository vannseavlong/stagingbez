import { Geist_Mono, Inter } from "next/font/google";

// Shared by both root layouts ([lang] site and payment pages).
export const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
});

export const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
  // Keep the monospace font available without competing with the first paint.
  preload: false,
});
