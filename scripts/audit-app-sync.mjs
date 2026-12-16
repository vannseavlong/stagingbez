// Read-only audit: compares landing FAQs and prices with what production serves to the mobile app.
// Never edits translation files. Review the report, then change the JSON by hand.
//
//   yarn audit:app-sync                  # FAQ + prices, report on screen
//   yarn audit:app-sync --faq            # FAQ only      (--prices: prices only)
//   yarn audit:app-sync --out report.md  # also write the report to a file
//   yarn audit:app-sync --strict         # exit 1 when anything needs a change (for CI)
//
// App side: public customer API, help-centre articles (`help-center/services/:categoryId`, `help-center/topics/:code`)
// and live product prices (`category/:id/product/list`, `product/:id/detail`, `product/v2/:id/options`).
import fs from "node:fs/promises";
import path from "node:path";
import { CARD_PRODUCTS, cardPriceValue } from "../lib/price-cards.ts";
import { appItems, compareFaqs, langSuffix, priceMismatches, similarity, SAME_QUESTION, walkStrings } from "./lib/app-sync.mjs";

const API = process.env.BEASY_PUBLIC_API ?? "https://api.beasy.info/api/customer";
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const args = process.argv.slice(2);
const only = args.includes("--faq") ? "faq" : args.includes("--prices") ? "prices" : "all";
const strict = args.includes("--strict");
const outFile = args.includes("--out") ? args[args.indexOf("--out") + 1] : null;

// Landing service id -> app category id. Instant (9) is not in the public app lists, so it cannot be checked here.
const SERVICES = {
  2: { name: "Deep Cleaning", category: 2 },
  3: { name: "Office Cleaning", category: 7 },
  4: { name: "Upholstery", category: 9 },
  6: { name: "Washing Machine", category: 17 },
  7: { name: "Post Renovation", category: 16 },
  8: { name: "AC Cleaning", category: 15 },
  9: { name: "Instant Cleaning", category: null },
  10: { name: "Refrigerator", category: 21 },
};
const LANGS = ["English", "Khmer", "Chinese"];
const GENERAL_TOPICS = ["bookings", "reschedule-cancel", "payments-refunds", "account-app"];
const ACTION = { ANSWER_DIFFERS: "adjust landing", MINOR_WORDING: "check wording", MISSING_ON_LANDING: "add to landing" };

async function get(route) {
  const res = await fetch(`${API}/${route}`, { headers: { accept: "application/json" } });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`${route}: HTTP ${res.status}`);
  const body = await res.json();
  if (!body.status) throw new Error(`${route}: ${body.code} ${body.message}`);
  return body.data;
}
const readJson = async (rel) => JSON.parse(await fs.readFile(path.join(ROOT, rel), "utf8"));
const cell = (s, n = 90) => String(s ?? "").replace(/\s+/g, " ").replace(/\|/g, "\\|").slice(0, n);

async function loadConfig() {
  const config = await readJson("data/faq-sync-exclusions.json");
  return { exclusions: new Map(config.exclusions.map((e) => [e.code, e.reason])), knownPrices: config.knownPrices.map((k) => k.amount) };
}

async function auditServiceFaqs(exclusions) {
  const landing = Object.fromEntries(
    await Promise.all(LANGS.map(async (l) => [l, await readJson(`app/translations/${l}/faq-service-detail.json`)])),
  );
  const lines = [];
  const todo = { adjust: 0, add: 0, review: 0 };

  for (const [id, svc] of Object.entries(SERVICES)) {
    const page = svc.category ? await get(`help-center/services/${svc.category}`) : null;
    lines.push(`### ${svc.name} (landing ${id}, app category ${svc.category ?? "n/a"})`, "");
    if (!page) {
      const n = landing.English[id]?.items?.length ?? 0;
      lines.push(`No Help Centre page in the app for this service. ${n} landing FAQs cannot be compared; they stay the only source.`, "");
      continue;
    }
    const excluded = new Set(exclusions.keys());
    const rowsByLang = {};
    for (const lang of LANGS) {
      const items = landing[lang][id]?.items ?? [];
      const itemsEn = landing.English[id]?.items ?? [];
      const app = appItems(page.sections, langSuffix(lang), svc.category);
      const appEn = appItems(page.sections, "En", svc.category);
      const appByCode = new Map(appEn.map((a) => [a.code, a]));
      rowsByLang[lang] = compareFaqs({ landing: items, landingEn: itemsEn, app: app.map((a) => ({ ...a, questionEn: appByCode.get(a.code)?.question ?? a.question })), excluded });
      if (items.length !== itemsEn.length) lines.push(`> ${lang} has ${items.length} FAQs but English has ${itemsEn.length}: lists are out of step.`, "");
    }

    lines.push("| Status | Code | Landing id | Question | Fix |", "|---|---|---|---|---|");
    const en = rowsByLang.English;
    for (const row of en) {
      if (row.status === "IN_SYNC") continue;
      const khZh = ["Khmer", "Chinese"]
        .map((l) => rowsByLang[l].find((r) => (row.code ? r.code === row.code : r.id === row.id)))
        .map((r, i) => (r && r.status !== "IN_SYNC" ? `${["KM", "ZH"][i]}: ${r.status}` : null))
        .filter(Boolean);
      const fix = ACTION[row.status] ?? (row.status === "EXCLUDED" ? `skip (${exclusions.get(row.code)})` : row.status === "IN_SYNC_UNCODED" ? `rename id to ${row.code}` : "review: not in app");
      if (row.status === "ANSWER_DIFFERS") todo.adjust++;
      else if (row.status === "MISSING_ON_LANDING") todo.add++;
      else if (["LANDING_ONLY", "MINOR_WORDING", "IN_SYNC_UNCODED"].includes(row.status)) todo.review++;
      lines.push(`| ${row.status}${khZh.length ? ` (${khZh.join(", ")})` : ""} | ${row.code ?? ""} | ${row.id ?? ""} | ${cell(row.question)} | ${fix} |`);
    }
    const synced = en.filter((r) => r.status === "IN_SYNC").length;
    lines.push("", `In sync (English): ${synced} of ${en.filter((r) => r.status !== "EXCLUDED" && r.status !== "MISSING_ON_LANDING").length} landing FAQs.`, "");

    const differs = en.filter((r) => r.status === "ANSWER_DIFFERS" || r.status === "MINOR_WORDING");
    if (differs.length) {
      lines.push("<details><summary>Answer differences (English)</summary>", "");
      for (const r of differs) lines.push(`**${r.code}** ${cell(r.question, 120)} (match ${(r.score * 100).toFixed(0)}%)`, `- landing: ${cell(r.landingAnswer, 400)}`, `- app: ${cell(r.appAnswer, 400)}`, "");
      lines.push("</details>", "");
    }
  }
  return { lines, todo };
}

async function auditGeneralFaqs() {
  const general = (await readJson("app/translations/English/faqSection.json")).faqs.flatMap((c) => c.items.map((i) => ({ ...i, category: c.category })));
  const topics = [];
  for (const code of GENERAL_TOPICS) {
    const page = await get(`help-center/topics/${code}`);
    for (const section of page?.sections ?? []) for (const item of section.items) topics.push({ ...item, topic: code });
  }
  const unique = [...new Map(topics.map((t) => [t.code, t])).values()];
  const matchedApp = new Set();
  const lines = ["| Landing general FAQ | Closest app article | Match |", "|---|---|---|"];
  for (const g of general) {
    let best = { score: 0, t: null };
    for (const t of unique) {
      const score = similarity(g.question, t.questionEn ?? t.question);
      if (score > best.score) best = { score, t };
    }
    if (best.score >= SAME_QUESTION) matchedApp.add(best.t.code);
    const hit = best.score >= SAME_QUESTION;
    lines.push(`| ${cell(g.question)} | ${hit ? `${best.t.code} ${cell(best.t.questionEn ?? best.t.question, 60)}` : "-"} | ${hit ? `${(best.score * 100).toFixed(0)}%` : "no app equivalent"} |`);
  }
  lines.push("", "App help-centre articles with no landing general FAQ (candidates to add, by topic):", "");
  const notCovered = unique.filter((t) => !matchedApp.has(t.code));
  for (const t of notCovered) lines.push(`- ${t.topic} · ${t.code} · ${cell(t.questionEn ?? t.question, 110)}`);
  return { lines, count: notCovered.length };
}

async function livePrices(categoryId) {
  const list = await get(`category/${categoryId}/product/list`);
  const products = [];
  for (const p of list ?? []) {
    const detail = await get(`product/${p.id}/detail`);
    if (detail?.status !== true) continue;
    const options = ((await get(`product/v2/${p.id}/options`)) ?? []).filter((o) => o.status === true).map((o) => ({ id: o.id, price: o.amount }));
    const addOns = (detail.productAddOns ?? []).filter((a) => a.status !== false && typeof a.amount === "number").map((a) => a.amount);
    products.push({ id: p.id, name: detail.nameEn, options, addOns, from: options.length ? Math.min(...options.map((o) => o.price)) : null });
  }
  return products;
}

async function auditPrices(knownPrices) {
  const lines = [];
  let mismatches = 0;
  const detailByLang = Object.fromEntries(await Promise.all(LANGS.map(async (l) => [l, await readJson(`app/translations/${l}/serviceDetail.json`)])));
  const faqByLang = Object.fromEntries(await Promise.all(LANGS.map(async (l) => [l, await readJson(`app/translations/${l}/faq-service-detail.json`)])));

  for (const [id, svc] of Object.entries(SERVICES)) {
    lines.push(`### ${svc.name}`, "");
    if (!svc.category) {
      const amounts = [...walkStrings(faqByLang.English[id] ?? {}), ...walkStrings(detailByLang.English[id] ?? {})].filter((s) => /\$\d/.test(s.text));
      lines.push(`UNVERIFIED: Instant Cleaning has no public price list. Landing shows ${[...new Set(amounts.flatMap((s) => s.text.match(/\$\d+/g)))].join(", ")}; confirm in the app (Instant, Phnom Penh address).`, "");
      continue;
    }
    const products = await livePrices(svc.category);
    const prices = [...new Set(products.flatMap((p) => [...p.options.map((o) => o.price), ...p.addOns]))].sort((a, b) => a - b);
    lines.push(`Live prices in the app: ${prices.map((p) => `$${p}`).join(", ") || "none"} (${products.length} active product${products.length === 1 ? "" : "s"}).`, "");

    const cardRows = [];
    const cards = detailByLang.English[id]?.serviceType?.items ?? [];
    for (const card of cards) {
      const ref = CARD_PRODUCTS[id]?.[card.key];
      if (!ref) continue;
      const product = products.find((p) => p.id === ref.productId);
      const live = ref.optionId === undefined ? product?.from : product?.options.find((o) => o.id === ref.optionId)?.price;
      const written = cardPriceValue(card.price);
      if (live === undefined || live === null) cardRows.push(`| ${card.key} | $${written} | not active in app | hide card (the page already hides it) |`);
      else if (live !== written) cardRows.push(`| ${card.key} | $${written} | $${live} | update serviceDetail.json (static fallback) |`);
    }
    if (cardRows.length) {
      lines.push("Price cards:", "", "| Card | Landing | App | Fix |", "|---|---|---|---|", ...cardRows, "");
      mismatches += cardRows.length;
    }

    for (const lang of LANGS) {
      const texts = [...walkStrings(faqByLang[lang][id] ?? {}), ...walkStrings(detailByLang[lang][id] ?? {})];
      const bad = priceMismatches(texts, [...prices, ...knownPrices]);
      mismatches += lang === "English" ? bad.length : 0;
      if (bad.length) lines.push(`${lang}: ${bad.map((b) => `$${b.amount} at \`${b.path}\``).join(", ")} not found among live prices.`, "");
    }
  }
  return { lines, mismatches };
}

async function main() {
  const report = [`# Landing vs app sync audit (${new Date().toISOString().slice(0, 10)})`, "", `Source: ${API} (public, read only)`, ""];
  const { exclusions, knownPrices } = await loadConfig();
  let needsChange = 0;

  if (only !== "prices") {
    const faq = await auditServiceFaqs(exclusions);
    report.push("## Service FAQs vs Help Centre", "", `Summary: ${faq.todo.adjust} to adjust, ${faq.todo.add} missing to add, ${faq.todo.review} to review (English; KM/ZH shown per row).`, "", ...faq.lines);
    const general = await auditGeneralFaqs();
    report.push("## General FAQ vs Help Centre topics", "", ...general.lines, "");
    needsChange += faq.todo.adjust + faq.todo.add;
  }
  if (only !== "faq") {
    const prices = await auditPrices(knownPrices);
    report.push("## Prices vs live app prices", "", `Mismatches (English): ${prices.mismatches}`, "", ...prices.lines);
    needsChange += prices.mismatches;
  }

  const text = report.join("\n");
  console.log(text);
  if (outFile) await fs.writeFile(path.resolve(outFile), text + "\n");
  if (strict && needsChange > 0) process.exit(1);
}

main().catch((e) => {
  console.error(e.message);
  process.exit(1);
});
