import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { runInNewContext } from "node:vm";
import { test } from "node:test";
import ts from "typescript";

const require = createRequire(import.meta.url);
const {
  unstable_doesMiddlewareMatch,
} = require("next/experimental/testing/server");
const id = "a0000000-0000-4000-8000-000000000001";
const PaymentInvoice = () => null;

function load(file, mocks = {}) {
  const source = readFileSync(new URL(`../${file}`, import.meta.url), "utf8");
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      jsx: ts.JsxEmit.ReactJSX,
      target: ts.ScriptTarget.ES2022,
      esModuleInterop: true,
    },
  });
  const exports = {};
  runInNewContext(outputText, {
    exports,
    URLSearchParams,
    require: (name) => {
      if (name in mocks) return mocks[name];
      if (["react", "react/jsx-runtime", "next/server"].includes(name))
        return require(name);
      throw new Error(`Unexpected route dependency: ${name}`);
    },
  });
  return exports;
}

function renderRoute(route, query) {
  const page = load(`app/(payments)/${route}/page.tsx`, {
    "next/navigation": {
      useSearchParams: () => new URLSearchParams(query),
      redirect: (destination) => {
        throw Object.assign(new Error("Redirect"), { destination });
      },
    },
    "@/app/components/payment/PaymentInvoice": {
      __esModule: true,
      default: PaymentInvoice,
    },
  });
  const content = page.default().props.children;
  return content.type(content.props);
}

test("the direct-sale route loads the shared invoice with the stable order reference", () => {
  const view = renderRoute("direct-sale-payment", `order=${id}&id=216`);
  assert.equal(view.type, PaymentInvoice);
  assert.equal(view.props.id, id);
  assert.equal(view.props.kind, "direct");
});

test("the direct-sale route never treats a legacy payment ID as an order reference", () => {
  for (const query of ["", "id=216", "order=&id=216"]) {
    const view = renderRoute("direct-sale-payment", query);
    assert.equal(view.props.id, "");
    assert.equal(view.props.kind, "direct");
  }
});

test("coupon and general payment URLs keep the legacy invoice flow", () => {
  for (const query of ["id=216", "id=216&order="]) {
    const view = renderRoute("purchase-coupon", query);
    assert.equal(view.type, PaymentInvoice);
    assert.equal(view.props.id, "216");
    assert.equal(view.props.kind, "legacy");
  }
});

test("previously shared direct-sale links redirect before rendering a payment invoice", () => {
  assert.throws(
    () => renderRoute("purchase-coupon", `order=${id}&id=216&utm_source=admin`),
    (error) => {
      const destination = new URL(error.destination, "https://example.test");
      assert.equal(destination.pathname, "/direct-sale-payment");
      assert.equal(destination.searchParams.get("order"), id);
      assert.equal(destination.searchParams.get("utm_source"), "admin");
      assert.equal(destination.searchParams.has("id"), false);
      return true;
    },
  );
});

test("legacy-link redirects retain encoded query values on the local payment route", () => {
  const value = "https://example.test/?unexpected=value&other=1";
  assert.throws(
    () =>
      renderRoute(
        "purchase-coupon",
        new URLSearchParams({ order: value }).toString(),
      ),
    (error) => {
      const destination = new URL(error.destination, "https://landing.test");
      assert.equal(destination.origin, "https://landing.test");
      assert.equal(destination.pathname, "/direct-sale-payment");
      assert.equal(destination.searchParams.get("order"), value);
      assert.equal(destination.searchParams.has("other"), false);
      return true;
    },
  );
});

test("payment routes and static homepages bypass locale redirects", () => {
  const { config } = load("middleware.ts");
  for (const pathname of [
    `/purchase-coupon?id=216`,
    `/purchase-coupon/?order=${id}`,
    `/direct-sale-payment?order=${id}`,
    `/direct-sale-payment/?order=${id}`,
    "/en",
    "/km/",
    "/zh?embed=true",
  ]) {
    assert.equal(
      unstable_doesMiddlewareMatch({
        config,
        url: `https://example.test${pathname}`,
      }),
      false,
      pathname,
    );
  }
  for (const pathname of ["/", "/contact", "/en/contact", "/zh/services/instant-cleaning"]) {
    assert.equal(
      unstable_doesMiddlewareMatch({
        config,
        url: `https://example.test${pathname}`,
      }),
      true,
      pathname,
    );
  }
});

test("the shared payment layout keeps invoices outside search indexing", () => {
  const layout = load("app/(payments)/layout.tsx", {
    "../globals.css": {},
    "../fonts": {
      inter: { variable: "inter" },
      geistMono: { variable: "mono" },
    },
  });
  assert.equal(layout.metadata.robots.index, false);
  assert.equal(layout.metadata.robots.follow, false);
  const content = layout.default({ children: "invoice" });
  assert.equal(content.type, "html");
  assert.equal(content.props.children.type, "body");
  assert.equal(content.props.children.props.children, "invoice");
});
