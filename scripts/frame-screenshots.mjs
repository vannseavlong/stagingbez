#!/usr/bin/env node
// Wraps raw app screenshots in a phone frame for the How It Works section.
//
//   yarn frame:screens --in <folder with raw screenshots>   # -> public/images/how_it_works
//   yarn frame:screens --in <dir> --out <dir> --width 540
//
// Raw screenshots are not kept in the repo; point --in at wherever they are (e.g. ~/Downloads/hiw).
//
// - The whole screenshot is kept: it is scaled (never cropped) and the frame is sized
//   around it, so any aspect ratio works (tall Android, iPhone, tablet).
// - Only the screen's rounded corners hide pixels. The corner radius shrinks until
//   every hidden pixel is flat background, so no text or icon is cut off.
// - Output: transparent WebP named after the source in kebab-case
//   (Select-Service1.webp -> select-service-1.webp).

import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";

const args = Object.fromEntries(
  process.argv.slice(2).reduce((acc, a, i, all) => {
    if (a.startsWith("--")) acc.push([a.slice(2), all[i + 1]]);
    return acc;
  }, [])
);
const IN = args.in;
const OUT = args.out ?? "public/images/how_it_works";
const SCREEN_W = Number(args.width ?? 540); // screen width in the output, px

// Proportions of the frame, relative to the screen width.
const BEZEL = 0.035; // black border around the screen
const BUTTON = 0.012; // side buttons sticking out of the body
const MAX_RADIUS = 0.1; // preferred screen corner radius
// Real phone screens are rounded too, so the device never shows its corner pixels;
// a radius this small is always used, even over a photo.
const MIN_RADIUS = 0.06;
const FLAT_STDDEV = 6; // max colour spread (0-255) allowed in hidden corner pixels

const kebab = (name) =>
  name
    .replace(/([a-z])([A-Z])/g, "$1-$2")
    .replace(/([a-zA-Z])(\d)/g, "$1-$2")
    .replace(/[\s_]+/g, "-")
    .toLowerCase();

// Pixels outside a rounded corner of radius r, for one corner of the screenshot.
function hiddenCornerPixels(raw, w, h, ch, r, corner) {
  const out = [];
  for (let y = 0; y < r; y++) {
    for (let x = 0; x < r; x++) {
      const dx = r - x - 0.5;
      const dy = r - y - 0.5;
      if (dx * dx + dy * dy <= r * r) continue; // inside the curve: visible
      const px = corner.includes("r") ? w - 1 - x : x;
      const py = corner.includes("b") ? h - 1 - y : y;
      const i = (py * w + px) * ch;
      out.push([raw[i], raw[i + 1], raw[i + 2]]);
    }
  }
  return out;
}

function maxStddev(pixels) {
  if (pixels.length === 0) return 0;
  let worst = 0;
  for (let c = 0; c < 3; c++) {
    const mean = pixels.reduce((s, p) => s + p[c], 0) / pixels.length;
    const v = pixels.reduce((s, p) => s + (p[c] - mean) ** 2, 0) / pixels.length;
    worst = Math.max(worst, Math.sqrt(v));
  }
  return worst;
}

const CORNERS = ["tl", "tr", "bl", "br"];
const busyCorners = (raw, w, h, ch, r) =>
  CORNERS.filter((c) => maxStddev(hiddenCornerPixels(raw, w, h, ch, r, c)) > FLAT_STDDEV);

// Largest radius between MIN_RADIUS and MAX_RADIUS whose hidden corner pixels are flat.
// If even MIN_RADIUS hides something that is not flat, return the busy corners to review.
function safeRadius(raw, w, h, ch) {
  const min = Math.round(w * MIN_RADIUS);
  for (let r = Math.round(w * MAX_RADIUS); r >= min; r -= 2) {
    if (busyCorners(raw, w, h, ch, r).length === 0) return { radius: r, busy: [] };
  }
  return { radius: min, busy: busyCorners(raw, w, h, ch, min) };
}

function frameSvg({ width, height, bodyX, bezel, screenW, screenH, radius, btn }) {
  const bodyW = screenW + bezel * 2;
  const bodyH = screenH + bezel * 2;
  const bodyR = radius + bezel;
  const b = (x, y, h) =>
    `<rect x="${x}" y="${y}" width="${btn + 2}" height="${h}" rx="${btn / 2}" fill="#2a2a2e"/>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">
  <defs>
    <linearGradient id="rim" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#5a5a60"/><stop offset="0.5" stop-color="#2a2a2e"/><stop offset="1" stop-color="#4a4a50"/>
    </linearGradient>
  </defs>
  ${b(0, bodyH * 0.17, bodyH * 0.05)}
  ${b(0, bodyH * 0.25, bodyH * 0.09)}
  ${b(width - btn - 2, bodyH * 0.22, bodyH * 0.12)}
  <rect x="${bodyX}" y="0" width="${bodyW}" height="${bodyH}" rx="${bodyR}" fill="url(#rim)"/>
  <rect x="${bodyX + bezel * 0.18}" y="${bezel * 0.18}" width="${bodyW - bezel * 0.36}" height="${bodyH - bezel * 0.36}" rx="${bodyR - bezel * 0.18}" fill="#0b0b0d"/>
</svg>`;
}

async function frame(file) {
  const src = path.join(IN, file);
  const meta = await sharp(src).metadata();
  const screenW = SCREEN_W;
  const screenH = Math.round((meta.height * screenW) / meta.width);

  const { data: raw, info } = await sharp(src)
    .resize(screenW, screenH)
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const { radius, busy } = safeRadius(raw, info.width, info.height, info.channels);

  const bezel = Math.round(screenW * BEZEL);
  const btn = Math.max(2, Math.round(screenW * BUTTON));
  const bodyX = btn;
  const width = screenW + bezel * 2 + btn * 2;
  const height = screenH + bezel * 2;

  const mask = Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${screenW}" height="${screenH}"><rect width="${screenW}" height="${screenH}" rx="${radius}" fill="#fff"/></svg>`
  );
  const screen = await sharp(raw, { raw: info })
    .ensureAlpha()
    .composite([{ input: mask, blend: "dest-in" }])
    .png()
    .toBuffer();

  const name = kebab(path.parse(file).name) + ".webp";
  await sharp(Buffer.from(frameSvg({ width, height, bodyX, bezel, screenW, screenH, radius, btn })))
    .composite([{ input: screen, left: bodyX + bezel, top: bezel }])
    .webp({ quality: 88, alphaQuality: 100 })
    .toFile(path.join(OUT, name));

  const warn = busy.length
    ? `  CHECK corners ${busy.join(",")}: not flat at the ${radius}px minimum radius`
    : radius < Math.round(screenW * MAX_RADIUS)
      ? `  (corner radius ${radius}px to keep content)`
      : "";
  console.log(`${file} -> ${name}  ${width}x${height}${warn}`);
}

if (!IN || !fs.existsSync(IN)) {
  console.error(`Pass the folder with raw screenshots: yarn frame:screens --in <folder>${IN ? ` (not found: ${IN})` : ""}`);
  process.exit(1);
}
const files = fs.readdirSync(IN).filter((f) => /\.(png|jpe?g|webp)$/i.test(f)).sort();
if (files.length === 0) {
  console.error(`No images in ${IN}`);
  process.exit(1);
}
fs.mkdirSync(OUT, { recursive: true });
for (const f of files) await frame(f);
