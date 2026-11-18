// Shared type styles for section headings, so every section (Home, About Us, ...)
// uses the same label, title and intro text. Add spacing/alignment at the call site.

// Small gradient label above a section title ("OUR STORY", "HOW IT WORKS"). Write the copy in
// capitals; no CSS uppercase, so the brand stays "bEasy".
export const SECTION_EYEBROW =
  "text-[16px] font-bold leading-8 tracking-wide text-beasy-gradient font-sans";

// Section title (h2).
export const SECTION_TITLE =
  "text-[24px] md:text-[32px] font-bold leading-snug text-[#1a1a1a] font-sans";

// Short intro line under a section title.
export const SECTION_DESC =
  "text-[16px] md:text-[18px] font-medium leading-[150%] text-[#3D3D3D] font-sans";

// Longer body paragraphs inside a section.
export const SECTION_BODY = "text-[16px] md:text-[18px] leading-[150%] text-[#3D3D3D] font-sans";
