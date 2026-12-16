import { test } from "node:test";
import assert from "node:assert/strict";
import { splitLinks, stripLinks } from "../lib/linked-text.ts";
import en from "../app/translations/English/bookingPolicy.json" with { type: "json" };
import km from "../app/translations/Khmer/bookingPolicy.json" with { type: "json" };
import zh from "../app/translations/Chinese/bookingPolicy.json" with { type: "json" };
import enFaq from "../app/translations/English/faqSection.json" with { type: "json" };
import kmFaq from "../app/translations/Khmer/faqSection.json" with { type: "json" };
import zhFaq from "../app/translations/Chinese/faqSection.json" with { type: "json" };

test("splits text into plain and link parts", () => {
  const parts = splitLinks("Read [the table](/policy) now, or [chat](https://t.me/x).");
  assert.deepEqual(parts, [
    { text: "Read " },
    { text: "the table", href: "/policy" },
    { text: " now, or " },
    { text: "chat", href: "https://t.me/x" },
    { text: "." },
  ]);
});

test("only local paths and https links become links", () => {
  assert.deepEqual(splitLinks("[x](javascript:alert(1))"), [{ text: "[x](javascript:alert(1))" }]);
});

test("stripLinks keeps the label only", () => {
  assert.equal(stripLinks("See [the fees](/p)."), "See the fees.");
});

test("all languages have the same fee table shape", () => {
  const shape = (c: typeof en) => c.table.rows.map((r) => [r.reschedule.kind, r.cancel.kind].join("/"));
  assert.deepEqual(shape(km as typeof en), shape(en));
  assert.deepEqual(shape(zh as typeof en), shape(en));
  assert.deepEqual(tree((km as typeof en).sections), tree(en.sections));
  assert.deepEqual(tree((zh as typeof en).sections), tree(en.sections));
});

type Node = { id: string; paragraphs?: string[]; items?: unknown[]; table?: { rows: unknown[] }; children?: Node[] };
function tree(nodes: Node[]): unknown[] {
  return nodes.map((n) => [n.id, n.paragraphs?.length ?? 0, n.items?.length ?? 0, n.table?.rows.length ?? 0, tree(n.children ?? [])]);
}

test("the Checkout and Order Details block is its own section after the intro", () => {
  for (const c of [en, km, zh]) {
    assert.ok(c.checkout.title && c.checkout.body);
    assert.ok(!c.header.intro.includes(c.checkout.body));
  }
});

test("fee table matches the approved policy", () => {
  const rows = en.table.rows.map((r) => [r.reschedule.text, r.cancel.text]);
  assert.deepEqual(rows[1], ["Free", "Free"]);
  assert.deepEqual(rows[2], ["Free", "10% or $3, whichever is higher"]);
  assert.deepEqual(rows[3], ["$3", "Unavailable"]);
  assert.deepEqual(rows[4], ["Unavailable", "Unavailable"]);
});

test("the home FAQ answers about cancelling link to the policy page in every language", () => {
  for (const faq of [enFaq, kmFaq, zhFaq]) {
    const answers = faq.faqs.flatMap((c) => c.items).filter((i) => i.id === "faq_6" || i.id === "faq_21");
    assert.equal(answers.length, 2);
    for (const a of answers) assert.ok(splitLinks(a.answer).some((p) => p.href === "/reschedule-cancellation-policy"), a.id);
  }
});
