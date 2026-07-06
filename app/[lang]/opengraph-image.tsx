// import { ImageResponse } from "next/og";
// import fs from "node:fs/promises";
// import path from "node:path";
// import enAbout from "@/app/translations/English/aboutSection.json";
// import kmAbout from "@/app/translations/Khmer/aboutSection.json";
// import zhAbout from "@/app/translations/Chinese/aboutSection.json";

// export const alt = "bEasy Cambodia — Cleaning & Pest Services";
// export const size = { width: 1200, height: 630 };
// export const contentType = "image/png";

// export function generateStaticParams() {
//   return [{ lang: "en" }, { lang: "km" }, { lang: "zh" }];
// }

// const COPY: Record<
//   string,
//   { overline: string; headline: string; sub: string; fontFamily: string }
// > = {
//   en: {
//     overline: enAbout.header.subtitle,
//     headline: enAbout.header.title,
//     sub: "Professional cleaning & pest control across Phnom Penh, Cambodia.",
//     fontFamily: "Inter",
//   },
//   km: {
//     overline: kmAbout.header.subtitle,
//     headline: kmAbout.header.title,
//     sub: "សេវាកម្មសម្អាត និងកម្ចាត់សត្វល្អិតទូទាំងកម្ពុជា។",
//     fontFamily: "Noto Sans Khmer",
//   },
//   zh: {
//     overline: zhAbout.header.subtitle,
//     headline: zhAbout.header.title,
//     sub: "柬埔寨金边专业清洁与害虫防治服务。",
//     fontFamily: "Noto Sans SC",
//   },
// };

// // Google serves TTF (rather than WOFF2, which Satori can't parse) to
// // non-browser user agents, so a plain fetch without spoofed headers works.
// async function loadGoogleFont(fontFamily: string, text: string) {
//   const familyParam = fontFamily.replace(/ /g, "+");
//   const css = await fetch(
//     `https://fonts.googleapis.com/css2?family=${familyParam}:wght@700&text=${encodeURIComponent(text)}`
//   ).then((res) => res.text());

//   const match = css.match(/src: url\(([^)]+)\) format\('(?:opentype|truetype)'\)/);
//   if (!match) {
//     throw new Error(`Could not resolve font source for ${fontFamily}`);
//   }
//   const fontRes = await fetch(match[1]);
//   return fontRes.arrayBuffer();
// }

// export default async function Image({
//   params,
// }: {
//   params: { lang: string } | Promise<{ lang: string }>;
// }) {
//   const resolvedParams = await params;
//   const lang = (resolvedParams as { lang?: string })?.lang ?? "km";

//   // Satori (next/og's renderer) doesn't shape Khmer split vowels (e.g. the
//   // au sign in "នៅ") correctly and renders a stray dotted-circle glyph, so
//   // Khmer uses a pre-rendered image (real browser text shaping) instead of
//   // on-the-fly generation.
//   if (lang === "km") {
//     const staticBuffer = await fs.readFile(
//       path.join(process.cwd(), "public/images/og-km.png")
//     );
//     return new Response(new Uint8Array(staticBuffer), {
//       headers: { "Content-Type": "image/png" },
//     });
//   }

//   const rawCopy = COPY[lang] ?? COPY.en;
//   const copy = {
//     ...rawCopy,
//     overline: rawCopy.overline.normalize("NFC"),
//     headline: rawCopy.headline.normalize("NFC"),
//     sub: rawCopy.sub.normalize("NFC"),
//   };

//   const logoBuffer = await fs.readFile(
//     path.join(process.cwd(), "public/images/bEasy_logo.png")
//   );
//   const logoSrc = `data:image/png;base64,${logoBuffer.toString("base64")}`;

//   const text = `${copy.overline}${copy.headline}${copy.sub}bEasy Cambodiabeasy.info`;
//   const fontData = await loadGoogleFont(copy.fontFamily, text);

//   return new ImageResponse(
//     (
//       <div
//         style={{
//           width: "100%",
//           height: "100%",
//           display: "flex",
//           flexDirection: "column",
//           justifyContent: "center",
//           padding: "80px 90px",
//           backgroundImage:
//             "linear-gradient(135deg, #0B1F4D 0%, #1450C4 60%, #1E63E8 100%)",
//           fontFamily: copy.fontFamily,
//           color: "white",
//           position: "relative",
//         }}
//       >
//         <div
//           style={{
//             display: "flex",
//             alignItems: "center",
//             position: "absolute",
//             top: 60,
//             left: 90,
//           }}
//         >
//           {/* eslint-disable-next-line @next/next/no-img-element */}
//           <img
//             src={logoSrc}
//             width={56}
//             height={56}
//             style={{ borderRadius: 12, marginRight: 16 }}
//           />
//           <span style={{ display: "flex", fontSize: 32, fontWeight: 700 }}>
//             bEasy Cambodia
//           </span>
//         </div>

//         <div
//           style={{
//             display: "flex",
//             fontSize: 26,
//             letterSpacing: 2,
//             color: "#FFD54A",
//             fontWeight: 700,
//             marginBottom: 20,
//           }}
//         >
//           {copy.overline}
//         </div>

//         <div
//           style={{
//             display: "flex",
//             fontSize: 58,
//             fontWeight: 700,
//             lineHeight: 1.15,
//             maxWidth: 950,
//           }}
//         >
//           {copy.headline}
//         </div>

//         <div
//           style={{
//             display: "flex",
//             fontSize: 28,
//             marginTop: 28,
//             opacity: 0.85,
//             maxWidth: 850,
//           }}
//         >
//           {copy.sub}
//         </div>

//         <div
//           style={{
//             display: "flex",
//             position: "absolute",
//             bottom: 50,
//             left: 90,
//             fontSize: 24,
//             opacity: 0.7,
//           }}
//         >
//           beasy.info
//         </div>
//       </div>
//     ),
//     {
//       ...size,
//       fonts: [
//         { name: copy.fontFamily, data: fontData, style: "normal", weight: 700 },
//       ],
//     }
//   );
// }
