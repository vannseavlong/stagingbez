import { test } from "node:test";
import assert from "node:assert/strict";
import { resolvePriceCards, sortPriceCardsAscending } from "../lib/price-cards.ts";

const deepCards = [
  { key: "Villa", price: "$320" },
  { key: "Flat", price: "$115" },
  { key: "Condo", price: "$35" },
];

test("uses the lowest active price for mapped cards", () => {
  const out = resolvePriceCards(2, deepCards, [
    { id: 39, from: 280, options: [{ id: 1, price: 280 }] },
    { id: 38, from: 120, options: [{ id: 2, price: 120 }] },
    { id: 37, from: 35, options: [{ id: 3, price: 35 }] },
  ]);
  assert.deepEqual(out.map((c) => c.price), ["$280", "$120", "$35"]);
});

test("hides a card whose product is not active", () => {
  const out = resolvePriceCards(2, deepCards, [
    { id: 38, from: 120, options: [{ id: 2, price: 120 }] },
    { id: 37, from: 35, options: [{ id: 3, price: 35 }] },
  ]);
  assert.deepEqual(out.map((c) => c.key), ["Flat", "Condo"]);
});

test("option-level cards use their own option and hide when it is inactive", () => {
  const cards = [{ key: "TopLoad", price: "$1" }, { key: "FrontLoad", price: "$1" }];
  const out = resolvePriceCards(6, cards, [{ id: 204, from: 25, options: [{ id: 162, price: 25 }] }]);
  assert.deepEqual(out, [{ key: "TopLoad", price: "$25" }]);
});

test("unmapped cards and services without API data stay as written", () => {
  const office = [{ key: "General", price: "$1" }, { key: "Recurring", price: "Custom" }];
  assert.deepEqual(
    resolvePriceCards(3, office, [{ id: 40, from: 38, options: [{ id: 92, price: 38 }] }]).map((c) => c.price),
    ["$38", "Custom"],
  );
  const instant = [{ key: "Instant1", price: "$15" }];
  assert.deepEqual(resolvePriceCards(9, instant, []), instant);
  assert.deepEqual(resolvePriceCards(2, deepCards, null), deepCards);
});

test("sorts cards by start price, ascending, text prices last", () => {
  const out = sortPriceCardsAscending([
    { key: "Villa", price: "$280" },
    { key: "Custom", price: "Custom" },
    { key: "Condo", price: "$35" },
    { key: "Flat", price: "$120" },
    { key: "SameAsCondo", price: "$35" },
  ]);
  assert.deepEqual(out.map((c) => c.key), ["Condo", "SameAsCondo", "Flat", "Villa", "Custom"]);
});
