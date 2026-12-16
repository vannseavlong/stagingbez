// Pure helpers for the app-sync audit: no network, no files, so they can be tested with `node --test`.

const LANG_SUFFIX = { English: "En", Khmer: "Km", Chinese: "Cn" };
export const langSuffix = (folder) => LANG_SUFFIX[folder];

export const FAQ_CODE = /^FAQ-\d+$/;
export const SAME_QUESTION = 0.75;
export const SAME_ANSWER_FLOOR = 0.3;
export const MINOR_WORDING = 0.9;

export function normalize(text) {
  return String(text ?? "")
    .toLowerCase()
    .replace(/<[^>]*>/g, " ")
    .replace(/[\s​]+/g, " ")
    .replace(/[“”"'’‘.,;:!?()\-–—•·។៖]/g, "")
    .trim();
}

function bigrams(s) {
  const out = new Map();
  for (let i = 0; i < s.length - 1; i++) out.set(s.slice(i, i + 2), (out.get(s.slice(i, i + 2)) ?? 0) + 1);
  return out;
}

// Dice coefficient on character bigrams: works for English, Khmer and Chinese alike.
export function similarity(a, b) {
  const x = normalize(a);
  const y = normalize(b);
  if (!x || !y) return 0;
  if (x === y) return 1;
  const bx = bigrams(x);
  const by = bigrams(y);
  let hit = 0;
  for (const [g, n] of bx) hit += Math.min(n, by.get(g) ?? 0);
  return (2 * hit) / (Math.max(x.length - 1, 0) + Math.max(y.length - 1, 0));
}

// Flattens a help-centre service/topic page into one list per FAQ code.
export function appItems(sections, sfx, categoryId) {
  const seen = new Set();
  const out = [];
  for (const section of sections ?? []) {
    for (const item of section.items ?? []) {
      if (seen.has(item.code)) continue;
      seen.add(item.code);
      const link = (item.serviceLinks ?? []).find((l) => l.categoryId === categoryId);
      out.push({
        code: item.code,
        section: section.code,
        order: link?.sortOrder ?? null,
        question: item["question" + sfx] ?? item.questionEn ?? "",
        answer: item["answer" + sfx] ?? item.answerEn ?? "",
        questionEn: item.questionEn ?? item.question ?? "",
      });
    }
  }
  return out;
}

/**
 * Compares one landing service FAQ list with the app list for the same language.
 * Landing items with an `FAQ-nnn` id match by code; older items match by the closest English question.
 * `excluded` is a Set of app codes the team chose not to show on the landing page.
 */
export function compareFaqs({ landing, landingEn, app, excluded = new Set() }) {
  const byCode = new Map(app.map((a) => [a.code, a]));
  const used = new Set();
  const rows = [];

  const matches = new Array(landing.length).fill(null);

  // Pass 1: exact FAQ code. Pass 2: closest English question for the rest, only if the answers also look related.
  landing.forEach((item, index) => {
    const match = FAQ_CODE.test(String(item.id)) ? byCode.get(item.id) : undefined;
    if (match && !used.has(match.code)) {
      used.add(match.code);
      matches[index] = { match, viaQuestion: false };
    }
  });
  landing.forEach((item, index) => {
    if (matches[index]) return;
    const questionEn = landingEn[index]?.question ?? item.question;
    let best = null;
    for (const a of app) {
      if (used.has(a.code)) continue;
      const score = similarity(questionEn, a.questionEn);
      if (score >= SAME_QUESTION && similarity(item.answer, a.answer) >= SAME_ANSWER_FLOOR && (!best || score > best.score)) best = { a, score };
    }
    if (best) {
      used.add(best.a.code);
      matches[index] = { match: best.a, viaQuestion: true };
    }
  });

  landing.forEach((item, index) => {
    if (!matches[index]) {
      rows.push({ status: "LANDING_ONLY", id: item.id, question: item.question });
      return;
    }
    const { match, viaQuestion } = matches[index];
    const score = similarity(item.answer, match.answer);
    const status = score === 1 ? "IN_SYNC" : score >= MINOR_WORDING ? "MINOR_WORDING" : "ANSWER_DIFFERS";
    rows.push({
      status: viaQuestion && status === "IN_SYNC" ? "IN_SYNC_UNCODED" : status,
      id: item.id,
      code: match.code,
      viaQuestion,
      score,
      question: item.question,
      landingAnswer: item.answer,
      appAnswer: match.answer,
    });
  });

  for (const a of app) {
    if (used.has(a.code)) continue;
    rows.push({
      status: excluded.has(a.code) ? "EXCLUDED" : "MISSING_ON_LANDING",
      code: a.code,
      order: a.order,
      section: a.section,
      question: a.question,
      appAnswer: a.answer,
    });
  }
  return rows;
}

// "$15", "$1,200", "$12.50" -> numbers
export function extractDollarAmounts(text) {
  const found = [];
  for (const m of String(text ?? "").matchAll(/\$\s?(\d{1,3}(?:,\d{3})+|\d+)(\.\d+)?/g)) {
    found.push(Number.parseFloat(m[1].replace(/,/g, "") + (m[2] ?? "")));
  }
  return found;
}

// Every string in a JSON value with its path, so a price can be traced to the key that holds it.
export function* walkStrings(value, path = []) {
  if (typeof value === "string") yield { path: path.join("."), text: value };
  else if (Array.isArray(value)) for (let i = 0; i < value.length; i++) yield* walkStrings(value[i], [...path, i]);
  else if (value && typeof value === "object") for (const [k, v] of Object.entries(value)) yield* walkStrings(v, [...path, k]);
}

/** `$` amounts in `texts` that are not a live price. Returns [{ path, amount }]. */
export function priceMismatches(texts, livePrices) {
  const live = new Set(livePrices);
  const out = [];
  for (const { path, text } of texts) {
    for (const amount of extractDollarAmounts(text)) if (!live.has(amount)) out.push({ path, amount });
  }
  return out;
}
