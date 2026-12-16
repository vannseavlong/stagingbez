import { test } from "node:test";
import assert from "node:assert/strict";
import { compareFaqs, extractDollarAmounts, priceMismatches, similarity } from "../scripts/lib/app-sync.mjs";

const app = [
  { code: "FAQ-001", question: "Is a vacuum included?", questionEn: "Is a vacuum included?", answer: "No. A vacuum is not included.", section: "included", order: 1 },
  { code: "FAQ-002", question: "Can I choose what gets cleaned?", questionEn: "Can I choose what gets cleaned?", answer: "Yes, you choose the tasks.", section: "included", order: 2 },
  { code: "FAQ-003", question: "Do you clean windows?", questionEn: "Do you clean windows?", answer: "Inside windows only.", section: "included", order: 3 },
];

test("matches by code, flags differing answers and missing app FAQs", () => {
  const landing = [
    { id: "FAQ-001", question: "Is a vacuum included?", answer: "No. A vacuum is not included." },
    { id: "FAQ-002", question: "Can I choose what gets cleaned?", answer: "Maybe, ask the cleaner about everything." },
  ];
  const rows = compareFaqs({ landing, landingEn: landing, app });
  assert.deepEqual(rows.map((r) => r.status), ["IN_SYNC", "ANSWER_DIFFERS", "MISSING_ON_LANDING"]);
});

test("a legacy id matches the same question and reports it as uncoded", () => {
  const landing = [{ id: "3", question: "Do you clean windows?", answer: "Inside windows only." }];
  const [row] = compareFaqs({ landing, landingEn: landing, app });
  assert.equal(row.status, "IN_SYNC_UNCODED");
  assert.equal(row.code, "FAQ-003");
});

test("a similar question with an unrelated answer is not matched", () => {
  const landing = [{ id: "9", question: "Do you clean windows?", answer: "Totally different text about pricing and discounts." }];
  const rows = compareFaqs({ landing, landingEn: landing, app });
  assert.equal(rows[0].status, "LANDING_ONLY");
});

test("excluded app codes are not reported as missing", () => {
  const rows = compareFaqs({ landing: [], landingEn: [], app, excluded: new Set(["FAQ-001"]) });
  assert.equal(rows.find((r) => r.code === "FAQ-001").status, "EXCLUDED");
});

test("similarity ignores punctuation and case", () => {
  assert.equal(similarity("Hello, World!", "hello world"), 1);
});

test("extracts dollar amounts and flags those not in the live set", () => {
  assert.deepEqual(extractDollarAmounts("From $15 or $1,200.50"), [15, 1200.5]);
  const out = priceMismatches([{ path: "a", text: "$35 or $36" }], [35]);
  assert.deepEqual(out, [{ path: "a", amount: 36 }]);
});
