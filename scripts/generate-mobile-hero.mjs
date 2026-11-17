// After changing a locale's first hero slide, run npm run generate:mobile-hero
// and commit the manifest and new WebP files. Keep old hashed URLs available
// for visitors who may still have the previous homepage cached.
import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { parse, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const root = fileURLToPath(new URL("../", import.meta.url));
const locales = ["English", "Khmer", "Chinese"];
const widths = [480, 750, 828, 1200, 1600];
const outputUrl = "/images/hero/mobile";
const outputDir = resolve(root, `public${outputUrl}`);
const srcSets = {};

await mkdir(outputDir, { recursive: true });

for (const locale of locales) {
  const translation = resolve(root, "app/translations", locale, "sectionA.json");
  const { slides } = JSON.parse(await readFile(translation, "utf8"));
  const firstSlide = slides.find((slide) => slide.image_landscape || slide.image_vertical);
  const src = firstSlide?.image_vertical ?? firstSlide?.image_landscape;
  if (!src || !/^\/images\/hero\/[\w.-]+\.(webp|png|jpe?g)$/i.test(src)) {
    throw new Error(`Expected a local first hero image for ${locale}, got ${src}`);
  }
  if (srcSets[src]) continue;

  const original = sharp(resolve(root, `public${src}`));
  const { width } = await original.metadata();
  if (!width) throw new Error(`Could not read the width of ${src}`);
  const candidates = [...new Set(widths.map((candidate) => Math.min(candidate, width)))];
  const variants = [];

  for (const candidate of candidates) {
    const image = await original.clone().resize({ width: candidate }).webp({ quality: 75 }).toBuffer();
    const hash = createHash("sha256").update(image).digest("hex").slice(0, 12);
    const filename = `${parse(src).name}-${candidate}.${hash}.webp`;
    await writeFile(resolve(outputDir, filename), image);
    variants.push(`${outputUrl}/${filename} ${candidate}w`);
  }

  srcSets[src] = variants.join(", ");
}

await writeFile(resolve(root, "data/mobile-hero-srcsets.json"), `${JSON.stringify(srcSets, null, 2)}\n`);
