// Pulls service page content from the public customer API and writes it as static files.
// The site never calls the API at runtime: run this by hand, review the diff, commit.
//
//   yarn sync:services            # JSON + images
//   yarn sync:services --no-images
//
// Output:
//   app/translations/{English,Khmer,Chinese}/serviceExtras.json  (per landing service id)
//     howItWorks: steps with photos (translated)
//     products:   active products with active option prices, for the "Start from" cards
//   public/images/service-api/steps/*.webp
import fs from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

const API = process.env.BEASY_PUBLIC_API ?? "https://api.beasy.info/api/customer";
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const IMG_DIR = path.join(ROOT, "public/images/service-api");
const IMG_URL = "/images/service-api";
const withImages = !process.argv.includes("--no-images");

// Landing service id -> API category id. Instant (9) has no public product; hidden services are left out.
const SERVICES = { 2: 2, 3: 7, 4: 9, 6: 17, 7: 16, 8: 15, 10: 21 };

const LANGS = {
  English: { suffix: "En", labels: { howItWorks: { subtitle: "HOW IT WORKS", title: "Step by Step on the Day" } } },
  Khmer: { suffix: "Km", labels: { howItWorks: { subtitle: "ដំណើរការសេវា", title: "ជំហាននីមួយៗនៅថ្ងៃសម្អាត" } } },
  Chinese: { suffix: "Cn", labels: { howItWorks: { subtitle: "服务流程", title: "服务当天的每一步" } } },
};

const clean = (s) => (s ?? "").replace(/[​\t]/g, "").replace(/\s+/g, " ").trim();
const pick = (o, base, sfx) => clean(o?.[base + sfx]) || clean(o?.[base + "En"]);
// Only items the API marks active (status true) are shown; missing or false status counts as inactive.
const isActive = (x) => x?.status === true;

async function get(route) {
  const res = await fetch(`${API}/${route}`, { headers: { accept: "application/json" } });
  if (!res.ok) throw new Error(`${route}: HTTP ${res.status}`);
  const body = await res.json();
  if (!body.status) throw new Error(`${route}: ${body.code} ${body.message}`);
  return body.data;
}

// Downloads once per URL, converts to webp at a max width, returns the public path.
const saved = new Map();
async function saveImage(url, folder, name, maxWidth) {
  const key = `${folder}/${name}`;
  if (saved.has(key)) return saved.get(key);
  if (withImages) {
    const res = await fetch(url);
    if (!res.ok) throw new Error(`image ${url}: HTTP ${res.status}`);
    const file = path.join(IMG_DIR, folder, `${name}.webp`);
    await fs.mkdir(path.dirname(file), { recursive: true });
    await sharp(Buffer.from(await res.arrayBuffer()))
      .resize({ width: maxWidth, withoutEnlargement: true })
      .webp({ quality: 80 })
      .toFile(file);
  }
  const pub = `${IMG_URL}/${folder}/${name}.webp`;
  saved.set(key, pub);
  return pub;
}
const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const imageName = (url) => slug(new URL(url).pathname.split("/").slice(-2).join("-").replace(/\.\w+$/, ""));

async function loadService(categoryId) {
  const list = await get(`category/${categoryId}/product/list`);
  // The list has no status; the product detail does.
  const details = (await Promise.all(list.map((p) => get(`product/${p.id}/detail`)))).filter(isActive);
  const options = await Promise.all(details.map((d) => get(`product/v2/${d.id}/options`)));
  return { details, options };
}

// How it works: the first active product that has steps (the page shows one set per service).
const stepsOf = (details) =>
  details.find((d) => d.serviceDetails?.HowItWorks?.items?.length)?.serviceDetails.HowItWorks ?? null;

function build({ details, options }, sfx, stepImages) {
  const how = stepsOf(details);
  return {
    categoryId: details[0]?.category?.id ?? null,
    howItWorks: (how?.items ?? []).map((s) => ({
      id: s.id,
      title: pick(s, "title", sfx),
      description: pick(s, "description", sfx),
      image: stepImages.get(s.iconUrl) ?? null,
    })),
    // Language-neutral, repeated per file so each language file stands alone.
    products: details
      .map((d, i) => {
        const active = options[i].filter(isActive).map((o) => ({ id: o.id, price: o.amount }));
        return { id: d.id, from: active.length ? Math.min(...active.map((o) => o.price)) : null, options: active };
      })
      .filter((p) => p.options.length),
  };
}

async function main() {
  const raw = {};
  for (const [landingId, categoryId] of Object.entries(SERVICES)) raw[landingId] = await loadService(categoryId);

  // Step images are language-neutral: convert once, reuse in every language file.
  const stepImages = new Map();
  for (const r of Object.values(raw))
    for (const s of stepsOf(r.details)?.items ?? [])
      if (s.iconUrl) stepImages.set(s.iconUrl, await saveImage(s.iconUrl, "steps", imageName(s.iconUrl), 960));

  for (const [folder, { suffix, labels }] of Object.entries(LANGS)) {
    const services = Object.fromEntries(Object.entries(raw).map(([id, r]) => [id, build(r, suffix, stepImages)]));
    const out = { source: `${API} (public, read ${new Date().toISOString().slice(0, 10)})`, labels, services };
    const file = path.join(ROOT, "app/translations", folder, "serviceExtras.json");
    await fs.writeFile(file, JSON.stringify(out, null, 2) + "\n");
    console.log("wrote", path.relative(ROOT, file));
  }
  console.log("images:", saved.size, withImages ? "converted" : "(skipped)");
}

main().catch((e) => {
  console.error(e.message);
  process.exit(1);
});
