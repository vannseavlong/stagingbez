import { test } from "node:test";
import assert from "node:assert/strict";
import { isSupportedNode } from "../scripts/check-node-version.mjs";

test("accepts Node 24.12 and newer within 24", () => {
  for (const v of ["v24.12.0", "v24.22.3", "24.99.0"]) assert.equal(isSupportedNode(v), true, v);
});

test("rejects older and other major versions", () => {
  for (const v of ["v24.11.1", "v22.20.0", "v18.0.0", "v25.0.0", "v26.3.0"]) assert.equal(isSupportedNode(v), false, v);
});
