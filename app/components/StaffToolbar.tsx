"use client";

import { VercelToolbar } from "@vercel/toolbar/next";

const isToolbarEnabled = process.env.NEXT_PUBLIC_VERCEL_TOOLBAR === "true";

export default function StaffToolbar() {
  return isToolbarEnabled ? <VercelToolbar /> : null;
}
