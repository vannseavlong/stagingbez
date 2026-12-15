import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { runInNewContext } from "node:vm";
import { test } from "node:test";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import ts from "typescript";
const require = createRequire(import.meta.url);
const invoice = (changes) => ({
  kind: "direct",
  id: "test",
  version: 1,
  orderId: "test-order",
  customer: "Test Customer",
  items: [{ name: "Cleaning", quantity: 1, amountCents: 10000 }],
  subtotalCents: 10000,
  vatCents: 1000,
  vatPercent: 10,
  totalCents: 11000,
  paidCents: 0,
  dueCents: 3300,
  balanceCents: 11000,
  purpose: "DEPOSIT",
  canPay: true,
  message: "",
  ...changes,
});
function pageHarness(client, props = { id: "test", kind: "direct" }, storage = new Map()) {
  const slots = [];
  let index = 0;
  const effects = [];
  const redirects = [];
  const documentEvents = {};
  const windowEvents = {};
  let visibilityState = "visible";
  const state = (init) => {
    const slot = index++;
    if (!(slot in slots))
      slots[slot] = typeof init === "function" ? init() : init;
    return [
      slots[slot],
      (next) => {
        slots[slot] = typeof next === "function" ? next(slots[slot]) : next;
      },
    ];
  };
  const callback = (fn, deps) => {
    const slot = index++;
    const old = slots[slot];
    if (!old || deps.some((value, i) => value !== old.deps[i]))
      slots[slot] = { fn, deps };
    return slots[slot].fn;
  };
  const hooks = {
    ...React,
    useState: state,
    useRef: (init) => state(() => ({ current: init }))[0],
    useCallback: callback,
    useEffect: (effect, deps) => {
      const slot = index++;
      const old = slots[slot];
      if (!old || deps.some((value, i) => value !== old.deps[i])) {
        const next = { deps, cleanup: old?.cleanup };
        slots[slot] = next;
        effects.push(() => { old?.cleanup?.(); next.cleanup = effect(); });
      }
    },
  };
  const exports = {};
  const source = readFileSync(
    new URL("../app/components/payment/PaymentInvoice.tsx", import.meta.url),
    "utf8",
  );
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      jsx: ts.JsxEmit.ReactJSX,
      target: ts.ScriptTarget.ES2022,
      esModuleInterop: true,
    },
  });
  runInNewContext(outputText, {
    exports,
    AbortController,
    Error,
    Date,
    setTimeout,
    clearTimeout,
    setInterval,
    clearInterval,
    document: {
      get visibilityState() { return visibilityState; },
      addEventListener: (name, handler) => {
        documentEvents[name] = handler;
      },
      removeEventListener: (name) => {
        delete documentEvents[name];
      },
    },
    window: {
      sessionStorage: {
        setItem: (key, value) => storage.set(key, value),
        getItem: (key) => storage.get(key) || null,
        removeItem: (key) => storage.delete(key),
      },
      location: { assign: (value) => redirects.push(value) },
      addEventListener: (name, handler) => {
        windowEvents[name] = handler;
      },
      removeEventListener: (name) => {
        delete windowEvents[name];
      },
    },
    require: (name) => {
      if (name === "react") return hooks;
      if (name === "react/jsx-runtime") return require(name);
      if (name === "next/image")
        return { __esModule: true, default: ({ src, alt, width, height, className }) =>
          React.createElement("img", { src, alt, width, height, className }) };
      if (name === "@/lib/payment-client")
        return {
          money: (cents) => `$${(cents / 100).toFixed(2)}`,
          checkoutUrls: (value) => ({ app: value.abapay_deeplink }),
          ...client,
        };
      throw new Error(name);
    },
  });
  return {
    redirects,
    storage,
    documentEvents,
    windowEvents,
    setVisibility: value => {
      visibilityState = value;
      documentEvents.visibilitychange?.();
    },
    render: () => {
      index = 0;
      return exports.default(props);
    },
    mount: () => effects.splice(0).map((effect) => effect()),
    unmount: () => slots.forEach(slot => slot?.cleanup?.()),
  };
}
function buttons(node) {
  if (!node || typeof node !== "object") return [];
  const children = React.Children.toArray(node.props?.children).flatMap(
    buttons,
  );
  return node.type === "button" ? [node, ...children] : children;
}
const flush = () => new Promise((resolve) => setImmediate(resolve));
test("QR countdown uses the saved expiry, catches up after suspension, and stops at expiry", async t => {
  const start = Date.parse("2026-11-07T06:00:00Z");
  t.mock.timers.enable({ apis: ["Date", "setTimeout", "setInterval"], now: start });
  const image = "data:image/png;base64,iVBORw0KGgo=";
  let checkouts = 0;
  let reads = 0;
  const page = pageHarness({
    loadInvoice: async () => { reads++; return invoice({ version: 1, attemptId: 41 }); },
    createCheckoutOperation: () => ({ requestId: "test", attemptId: 41, quoteVersion: 1, retry: false }),
    prepareCheckout: async () => { checkouts++; return { checkout: { id: 41 } }; },
    checkoutUrls: () => ({ app: "abamobilebank://ababank.com?qrcode=test",
      qr: { image, expiresAt: start + 7200000 } }),
  });
  t.after(() => page.unmount());
  const render = () => {
    const html = renderToStaticMarkup(page.render());
    page.mount();
    return html;
  };
  render(); await flush();
  await buttons(page.render())[0].props.onClick();
  assert.match(render(), /QR expires in.*02:00:00/);
  t.mock.timers.tick(1000);
  assert.match(render(), /01:59:59/);
  buttons(page.render())[0].props.onClick();
  assert.doesNotMatch(render(), /QR expires in/);
  t.mock.timers.tick(1000);
  buttons(page.render())[0].props.onClick();
  assert.match(render(), /01:59:58/);
  assert.equal(checkouts, 1);
  // Timers may be suspended while the customer is in a banking app.
  t.mock.timers.setTime(start + 7198500);
  t.mock.timers.tick(1000);
  await flush();
  assert.match(render(), /00:00:01/);
  t.mock.timers.tick(500);
  await flush();
  const expired = render();
  assert.doesNotMatch(expired, /QR expires in|Open ABA Mobile/);
  assert.ok(!expired.includes(image));
  assert.equal(checkouts, 1);
  const readsAfterExpiry = reads;
  t.mock.timers.tick(15000);
  await flush();
  assert.equal(reads, readsAfterExpiry);
});
test("an expired web QR offers renewal and never starts checkout by itself", async () => {
  let requests = 0;
  const operation = { requestId: "renew", attemptId: 41, quoteVersion: 1, retry: true };
  const page = pageHarness({
    loadInvoice: async () => invoice({ attemptId: 41, webCheckout: "EXPIRED", qrChannel: "WEB", checkoutStarted: true }),
    createCheckoutOperation: () => operation,
    prepareCheckout: async (_invoice, _signal, sent) => {
      requests++;
      assert.equal(sent, operation);
      return { updated: invoice({ canPay: false, receipt: { attemptId: 41, amountCents: 3300 } }) };
    },
  });
  page.render();
  page.mount();
  await flush();
  assert.equal(requests, 0);
  const renew = buttons(page.render())[0];
  assert.equal(renew.props.children, "Get a new QR");
  await renew.props.onClick();
  assert.equal(requests, 1);
  assert.match(renderToStaticMarkup(page.render()), /Successful Payment/);
});

test("a seven-day QR shows days and time remaining from its saved expiry", async t => {
  const start = Date.parse("2026-11-07T06:00:00Z");
  t.mock.timers.enable({ apis: ["Date", "setTimeout", "setInterval"], now: start });
  const image = "data:image/png;base64,iVBORw0KGgo=";
  const day = 24 * 60 * 60 * 1000;
  const page = pageHarness({
    loadInvoice: async () => invoice({ version: 1, attemptId: 41 }),
    createCheckoutOperation: () => ({ requestId: "test", attemptId: 41, quoteVersion: 1, retry: false }),
    prepareCheckout: async () => ({ checkout: { id: 41 } }),
    checkoutUrls: () => ({ app: "abamobilebank://ababank.com?qrcode=test",
      qr: { image, expiresAt: start + 7 * day } }),
  });
  t.after(() => page.unmount());
  page.render();
  page.mount();
  await flush();
  await buttons(page.render())[0].props.onClick();
  const countdown = () => renderToStaticMarkup(page.render());
  assert.match(countdown(), /QR expires in.*7 days 00:00:00/);
  page.mount();
  t.mock.timers.tick(1000);
  assert.match(countdown(), /QR expires in.*6 days 23:59:59/);
  t.mock.timers.setTime(start + 6 * day - 1000);
  t.mock.timers.tick(1000);
  assert.match(countdown(), /QR expires in.*1 day 00:00:00/);
  t.mock.timers.tick(1000);
  assert.match(countdown(), /QR expires in.*>23:59:59</);
});
test("Pay Now replaces the invoice with the QR screen and returns to the invoice after payment", async () => {
  const image = "data:image/png;base64,iVBORw0KGgo=";
  const app = "abamobilebank://ababank.com?qrcode=test";
  let paid = false;
  const page = pageHarness({
    loadInvoice: async () => invoice({ version: 1, attemptId: 41, canPay: !paid,
      message: paid ? "Payment received." : "" }),
    createCheckoutOperation: () => ({ requestId: "test", attemptId: 41, quoteVersion: 1, retry: false }),
    prepareCheckout: async () => ({ checkout: { id: 41, abapay_deeplink: app, qrImage: image } }),
    checkoutUrls: () => ({ app, qr: { image, expiresAt: Date.now() + 7200000 } }),
  });
  page.render();
  page.mount();
  await flush();
  await buttons(page.render())[0].props.onClick();
  const open = renderToStaticMarkup(page.render());
  assert.ok(open.includes(image));
  assert.match(open, /width="216" height="448"/);
  assert.match(open, /mx-auto h-auto w-auto max-w-full/);
  assert.match(open, /Back to invoice/);
  assert.doesNotMatch(open, /ITEM DETAIL|Subtotal|Deposit due now|Billed to/);
  assert.match(open, /Open ABA Mobile/);
  assert.match(open, /abamobilebank:/);
  assert.deepEqual(page.redirects, []);
  paid = true;
  page.documentEvents.visibilitychange();
  await flush();
  const settled = renderToStaticMarkup(page.render());
  assert.match(settled, /Payment received/);
  assert.match(settled, /ITEM DETAIL/);
  assert.ok(!settled.includes(image));
  assert.doesNotMatch(settled, /Open ABA Mobile|Pay Now/);
});
test("web QR follows an early retry hint and stops checking after payment", async t => {
  const start = Date.parse("2026-11-07T06:00:00Z");
  t.mock.timers.enable({ apis: ["Date", "setTimeout", "setInterval"], now: start });
  const pending = invoice({ attemptId: 41, webCheckout: "AVAILABLE", qrChannel: "WEB" });
  const checks = [];
  const page = pageHarness({
    loadInvoice: async (_id, _kind, _signal, attemptId, checkWebQr) => {
      if (!checkWebQr) return pending;
      assert.equal(attemptId, 41);
      checks.push(Date.now() - start);
      if (checks.length === 1) return { ...pending, nextCheckInMs: 20 };
      return { ...pending, canPay: false, receipt: { attemptId, amountCents: 3300 } };
    },
    createCheckoutOperation: () => ({ attemptId: 41, quoteVersion: 1 }),
    prepareCheckout: async () => ({ checkout: { id: 41 } }),
    checkoutUrls: () => ({ app: "abamobilebank://ababank.com", qr: { image: "qr", expiresAt: start + 60000 } }),
  });
  t.after(() => page.unmount());
  page.render(); page.mount(); await flush();
  await buttons(page.render())[0].props.onClick();
  page.render(); page.mount();
  t.mock.timers.tick(5000); await flush();
  t.mock.timers.tick(19); await flush();
  assert.deepEqual(checks, [5000]);
  t.mock.timers.tick(1); await flush();
  assert.match(renderToStaticMarkup(page.render()), /Successful Payment/);
  page.mount();
  t.mock.timers.tick(10000); await flush();
  assert.deepEqual(checks, [5000, 5020]);
});

test("a web QR replacing a Purchase checkout polls its new attempt and displays its receipt", async t => {
  const start = Date.parse("2026-11-07T06:00:00Z");
  t.mock.timers.enable({ apis: ["Date", "setTimeout", "setInterval"], now: start });
  const purchase = invoice({ attemptId: 41, checkoutStarted: true });
  const replacement = invoice({ attemptId: 42, webCheckout: "AVAILABLE", qrChannel: "WEB" });
  const checks = [];
  const page = pageHarness({
    loadInvoice: async (_id, _kind, _signal, attemptId, checkWebQr) => {
      if (attemptId === undefined) return purchase;
      assert.equal(attemptId, 42);
      assert.equal(checkWebQr, true);
      checks.push(Date.now() - start);
      if (checks.length < 3) return replacement;
      return { ...replacement, canPay: false, receipt: { attemptId, amountCents: 3300 } };
    },
    createCheckoutOperation: () => ({ attemptId: 41, quoteVersion: 1, retry: true }),
    prepareCheckout: async (_invoice, _signal, operation) => {
      assert.equal(operation.attemptId, 41);
      assert.equal(operation.retry, true);
      return { checkout: { id: 42, qrChannel: "WEB" } };
    },
    checkoutUrls: () => ({ app: "abamobilebank://ababank.com", qr: { image: "qr", expiresAt: start + 300000 } }),
  });
  t.after(() => page.unmount());
  page.render(); page.mount(); await flush();
  await buttons(page.render())[0].props.onClick();
  page.render(); page.mount();
  t.mock.timers.tick(4999); await flush();
  assert.deepEqual(checks, []);
  t.mock.timers.tick(1); await flush();
  t.mock.timers.tick(5000); await flush();
  t.mock.timers.tick(5000); await flush();
  const html = renderToStaticMarkup(page.render());
  assert.match(html, /Successful Payment/);
  assert.doesNotMatch(html, /Open ABA Mobile|Scan to pay this invoice/);
  page.mount();
  t.mock.timers.tick(10000); await flush();
  assert.deepEqual(checks, [5000, 10000, 15000]);
});

test("web QR waits for a slow request, retries after failure, and stops at expiry", async t => {
  const start = Date.parse("2026-11-07T06:00:00Z");
  t.mock.timers.enable({ apis: ["Date", "setTimeout", "setInterval"], now: start });
  const pending = invoice({ attemptId: 41, webCheckout: "AVAILABLE", qrChannel: "WEB" });
  const checks = [];
  let completeCheck;
  const page = pageHarness({
    loadInvoice: async (_id, _kind, _signal, _attemptId, checkWebQr) => {
      if (!checkWebQr) return pending;
      checks.push(Date.now() - start);
      if (checks.length === 1) return new Promise(resolve => { completeCheck = resolve; });
      if (checks.length === 2) throw new Error("Status temporarily unavailable");
      return pending;
    },
    createCheckoutOperation: () => ({ attemptId: 41, quoteVersion: 1 }),
    prepareCheckout: async () => ({ checkout: { id: 41 } }),
    checkoutUrls: () => ({ app: "abamobilebank://ababank.com", qr: { image: "qr", expiresAt: start + 20000 } }),
  });
  t.after(() => page.unmount());
  page.render(); page.mount(); await flush();
  await buttons(page.render())[0].props.onClick();
  page.render(); page.mount();
  t.mock.timers.tick(5000); await flush();
  t.mock.timers.tick(6000); await flush();
  assert.deepEqual(checks, [5000]);
  completeCheck({ ...pending, nextCheckInMs: 0 }); await flush();
  t.mock.timers.tick(10); await flush();
  t.mock.timers.tick(5000); await flush();
  assert.match(renderToStaticMarkup(page.render()), /QR expires in/);
  t.mock.timers.tick(3980); await flush();
  assert.match(renderToStaticMarkup(page.render()), /QR expires in/);
  t.mock.timers.tick(10); await flush();
  assert.doesNotMatch(renderToStaticMarkup(page.render()), /QR expires in/);
  assert.deepEqual(checks, [5000, 11010, 16010]);
});

for (const { hideAt = 5000, returnAt, checkAt, description } of [
  { returnAt: 8000, checkAt: 10000, description: "before a check is due" },
  { returnAt: 9990, checkAt: 10030, description: "while a check becomes due during the invoice read" },
  { hideAt: 9990, returnAt: 10010, checkAt: 10050, description: "just after a missed deadline" },
  { returnAt: 25500, checkAt: 25540, description: "after several missed intervals" },
]) test(`returning to a web QR resumes one check ${description}`, async t => {
  const start = Date.parse("2026-11-07T06:00:00Z");
  t.mock.timers.enable({ apis: ["Date", "setTimeout", "setInterval"], now: start });
  const pending = invoice({ attemptId: 41, webCheckout: "AVAILABLE", qrChannel: "WEB" });
  const checks = [];
  const foregroundReads = [];
  let finishRead;
  const page = pageHarness({
    loadInvoice: async (_id, _kind, signal, attemptId, checkWebQr) => {
      if (checkWebQr) {
        checks.push(Date.now() - start);
        return { ...pending, nextCheckInMs: 5000 };
      }
      if (attemptId === undefined) return pending;
      foregroundReads.push(signal);
      return new Promise(resolve => { finishRead = resolve; });
    },
    createCheckoutOperation: () => ({ attemptId: 41, quoteVersion: 1 }),
    prepareCheckout: async () => ({ checkout: { id: 41 } }),
    checkoutUrls: () => ({ app: "abamobilebank://ababank.com", qr: { image: "qr", expiresAt: start + 60000 } }),
  });
  t.after(() => page.unmount());
  page.render(); page.mount(); await flush();
  await buttons(page.render())[0].props.onClick();
  page.render(); page.mount();
  t.mock.timers.tick(5000); await flush();
  t.mock.timers.tick(hideAt - 5000); await flush();
  page.setVisibility("hidden");
  t.mock.timers.tick(returnAt - hideAt); await flush();
  assert.deepEqual(checks, [5000]);
  page.setVisibility("visible");
  page.windowEvents.pageshow();
  assert.equal(foregroundReads.length, 1);
  t.mock.timers.tick(0); await flush();
  t.mock.timers.tick(40); await flush();
  assert.deepEqual(checks, [5000]);
  assert.equal(foregroundReads[0].aborted, false);
  finishRead(pending); await flush();
  if (checkAt > returnAt + 40) {
    assert.deepEqual(checks, [5000]);
    t.mock.timers.tick(checkAt - (returnAt + 40)); await flush();
  }
  assert.deepEqual(checks, [5000, checkAt]);
});

for (const result of ["approved", "pending", "failed", "recovered on return", "replaced", "unmounted"]) {
  test(`web QR expiry handles an in-flight check that is ${result}`, async t => {
    const start = Date.parse("2026-11-07T06:00:00Z");
    t.mock.timers.enable({ apis: ["Date", "setTimeout", "setInterval"], now: start });
    const pending = invoice({ attemptId: 41, webCheckout: "AVAILABLE", qrChannel: "WEB" });
    const expired = { ...pending, webCheckout: "EXPIRED" };
    let verification;
    let statusReads = 0;
    let checkouts = 0;
    const page = pageHarness({
      loadInvoice: async (_id, _kind, signal, attemptId, checkWebQr) => {
        if (attemptId === undefined) return pending;
        assert.equal(attemptId, 41);
        if (checkWebQr) {
          return new Promise((resolve, reject) => { verification = { signal, resolve, reject }; });
        }
        statusReads++;
        if (["failed", "recovered on return"].includes(result) && statusReads === 1) throw new Error("Status unavailable");
        if (result === "recovered on return" && statusReads === 2) return pending;
        return result === "replaced" ? { ...pending, attemptId: 42, webCheckout: "READY" } : expired;
      },
      createCheckoutOperation: () => ({ attemptId: 41, quoteVersion: 1 }),
      prepareCheckout: async () => { checkouts++; return { checkout: { id: 41 } }; },
      checkoutUrls: () => ({ app: "abamobilebank://ababank.com", qr: { image: "qr", expiresAt: start + 7000 } }),
    });
    t.after(() => page.unmount());
    page.render(); page.mount(); await flush();
    await buttons(page.render())[0].props.onClick();
    page.render(); page.mount();
    t.mock.timers.tick(5000); await flush();
    page.documentEvents.visibilitychange();
    page.windowEvents.pageshow();
    t.mock.timers.tick(2000); await flush();
    assert.equal(verification.signal.aborted, false);
    assert.equal(statusReads, 0);
    const waiting = renderToStaticMarkup(page.render());
    page.mount();
    assert.match(waiting, /Checking payment status/);
    assert.doesNotMatch(waiting, /QR expires in|Open ABA Mobile|Get a new QR|Pay Now/);
    if (result === "unmounted") page.unmount();
    if (result === "failed") verification.reject(new Error("Verification unavailable"));
    else if (result === "approved") {
      verification.resolve({ ...expired, canPay: false, receipt: { attemptId: 41, amountCents: 3300 } });
    } else verification.resolve(pending);
    await flush();
    if (result === "unmounted") {
      assert.equal(verification.signal.aborted, true);
      assert.equal(statusReads, 0);
      return;
    }
    const final = renderToStaticMarkup(page.render());
    if (result === "approved") {
      assert.match(final, /Successful Payment/);
      assert.equal(statusReads, 0);
    } else {
      assert.equal(statusReads, 1);
      assert.doesNotMatch(final, /Successful Payment|Checking payment status/);
      if (result === "failed" || result === "recovered on return") {
        assert.match(final, /Retry status/);
        assert.doesNotMatch(final, /Get a new QR|Pay Now/);
        if (result === "failed") {
          const retry = buttons(page.render()).find(button => button.props.children === "Retry status");
          retry.props.onClick();
        } else {
          page.setVisibility("hidden");
          page.setVisibility("visible");
          await flush();
          assert.match(renderToStaticMarkup(page.render()), /Retry status/);
          page.setVisibility("hidden");
          page.setVisibility("visible");
        }
        await flush();
        assert.equal(statusReads, result === "failed" ? 2 : 3);
        const recovered = renderToStaticMarkup(page.render());
        assert.match(recovered, /Get a new QR/);
        assert.doesNotMatch(recovered, /Retry status/);
        assert.equal(checkouts, 1);
      } else if (result === "replaced") {
        assert.match(final, /Pay Now/);
        assert.doesNotMatch(final, /Get a new QR/);
      } else assert.match(final, /Get a new QR/);
    }
  });
}

test("the displayed deposit gets its own success screen and Done returns to the partially paid invoice", async t => {
  const start = Date.parse("2026-11-07T06:00:00Z");
  t.mock.timers.enable({ apis: ["Date", "setTimeout", "setInterval"], now: start });
  const lookups = [];
  const page = pageHarness({
    loadInvoice: async (_id, _kind, _signal, attemptId) => {
      lookups.push(attemptId);
      return invoice(attemptId === 41 ? { canPay: false, paidCents: 3300, balanceCents: 7700,
        receipt: { attemptId, amountCents: 3300, reference: "QR-41", paidAt: "2026-11-07T06:00:00Z" } }
        : { attemptId: 41 });
    },
    createCheckoutOperation: () => ({ attemptId: 41, quoteVersion: 1 }),
    prepareCheckout: async () => ({ checkout: { id: 41 } }),
    checkoutUrls: () => ({ app: "abamobilebank://ababank.com", qr: { image: "qr", expiresAt: start + 60000 } }),
  });
  t.after(() => page.unmount());
  page.render(); page.mount(); await flush();
  await buttons(page.render())[0].props.onClick();
  page.render(); page.mount();
  t.mock.timers.tick(15000); await flush();
  const html = renderToStaticMarkup(page.render());
  assert.deepEqual(lookups, [undefined, 41]);
  for (const text of ["Successful Payment", "$33.00", "ABA KHQR", "QR-41", "13:00", "Done"]) assert.ok(html.includes(text), text);
  assert.doesNotMatch(html, /QR expires|Open ABA Mobile|ITEM DETAIL/);
  buttons(page.render())[0].props.onClick();
  assert.match(renderToStaticMarkup(page.render()), /ITEM DETAIL/);
});
test("replacing a viewed QR closes it without confirming payment", async t => {
  let replaced = false;
  const page = pageHarness({
    loadInvoice: async () => invoice({ version: replaced ? 2 : 1, attemptId: replaced ? 42 : 41 }),
    createCheckoutOperation: () => ({ attemptId: 41, quoteVersion: 1 }),
    prepareCheckout: async () => ({ checkout: { id: 41 } }),
    checkoutUrls: () => ({ app: "abamobilebank://ababank.com", qr: { image: "qr", expiresAt: Date.now() + 60000 } }),
  });
  t.after(() => page.unmount());
  page.render(); page.mount(); await flush();
  await buttons(page.render())[0].props.onClick();
  assert.match(renderToStaticMarkup(page.render()), /QR expires in/);
  replaced = true;
  page.documentEvents.visibilitychange(); await flush();
  const html = renderToStaticMarkup(page.render());
  assert.match(html, /ITEM DETAIL/);
  assert.doesNotMatch(html, /Successful Payment|QR expires in/);
});
test("switching between the invoice and QR screen preserves the same payment attempt", async () => {
  const image = "data:image/png;base64,iVBORw0KGgo=";
  const app = "abamobilebank://ababank.com?qrcode=test";
  let checkouts = 0;
  const page = pageHarness({
    loadInvoice: async () => invoice({ version: 1, attemptId: 41 }),
    createCheckoutOperation: () => ({ requestId: "test", attemptId: 41, quoteVersion: 1, retry: false }),
    prepareCheckout: async () => { checkouts++; return { checkout: { id: 41 } }; },
    checkoutUrls: () => ({ app, qr: { image, expiresAt: Date.now() + 7200000 } }),
  });
  page.render(); page.mount(); await flush();
  await buttons(page.render())[0].props.onClick();
  buttons(page.render())[0].props.onClick();
  const invoiceView = renderToStaticMarkup(page.render());
  assert.match(invoiceView, /ITEM DETAIL|Subtotal/);
  assert.match(invoiceView, /Back to payment/);
  assert.ok(!invoiceView.includes(image));
  assert.doesNotMatch(invoiceView, /Pay Now|Open ABA Mobile/);
  buttons(page.render())[0].props.onClick();
  const qrView = renderToStaticMarkup(page.render());
  assert.ok(qrView.includes(image));
  assert.ok(qrView.includes(app));
  assert.doesNotMatch(qrView, /ITEM DETAIL|Subtotal/);
  assert.equal(checkouts, 1);
});
test("compact QR display keeps the ABA title, square size and mobile deeplink", async () => {
  const image = "data:image/png;base64,iVBORw0KGgo=";
  const app = "abamobilebank://ababank.com?qrcode=test";
  const page = pageHarness({
    loadInvoice: async () => invoice({ version: 1, attemptId: 41 }),
    createCheckoutOperation: () => ({ requestId: "test", attemptId: 41, quoteVersion: 1, retry: false }),
    prepareCheckout: async () => ({ checkout: { id: 41 } }),
    checkoutUrls: () => ({ app, qr: { image, expiresAt: Date.now() + 7200000, compact: true } }),
  });
  page.render();
  page.mount();
  await flush();
  await buttons(page.render())[0].props.onClick();
  const html = renderToStaticMarkup(page.render());
  assert.match(html, /ABA PAY/);
  assert.match(html, /width="240" height="240"/);
  assert.match(html, /w-\[240px\] max-w-full/);
  assert.match(html, /Open ABA Mobile/);
  assert.ok(html.includes(app));
  assert.deepEqual(page.redirects, []);
});
test("invoice layout shows full total and deposit, loads without checkout, and guards duplicate Pay clicks", async () => {
  let checkouts = 0;
  let resolve;
  const pending = new Promise((done) => {
    resolve = done;
  });
  const page = pageHarness({
    loadInvoice: async () => invoice(),
    prepareCheckout: async () => {
      checkouts++;
      await pending;
      return { checkout: { abapay_deeplink: "abamobilebank://fixture" } };
    },
  });
  page.render();
  page.mount();
  await flush();
  let view = page.render();
  const html = renderToStaticMarkup(view);
  assert.match(html, /Invoice/);
  assert.match(html, /Payment Method<\/div><div[^>]*>ABA KHQR</);
  assert.match(html, /\$110.00/);
  assert.match(html, /Deposit due now/);
  assert.match(html, /\$33.00/);
  assert.doesNotMatch(
    html,
    /Payment received|Balance after deposit|Refresh payment status/,
  );
  assert.equal(buttons(view).length, 1);
  assert.equal(buttons(view)[0].props.children, "Pay Now");
  assert.equal(checkouts, 0);
  const pay = buttons(view)[0];
  const first = pay.props.onClick();
  await pay.props.onClick();
  assert.equal(checkouts, 1);
  assert.equal(buttons(page.render())[0].props.disabled, true);
  resolve();
  await first;
  assert.deepEqual(page.redirects, ["abamobilebank://fixture"]);
  assert.equal(buttons(page.render())[0].props.disabled, false);
});
test("Pay Now retains its wording while advancing retry steps without duplicate clicks", async () => {
  const calls = [];
  const saved = { requestId: "retry-operation", attemptId: 41, quoteVersion: 1, retry: true };
  const page = pageHarness({
    loadInvoice: async () => invoice({ attemptId: 41, checkoutStarted: true }),
    createCheckoutOperation: () => saved,
    prepareCheckout: async (value, signal, operation) => {
      calls.push(operation);
      return calls.length < 3 ? { pending: true } : {
        checkout: { id: 42, abapay_deeplink: "abamobilebank://fresh" },
      };
    },
  });
  page.render();
  page.mount();
  await flush();
  const view = page.render();
  assert.equal(buttons(view)[0].props.children, "Pay Now");
  assert.doesNotMatch(renderToStaticMarkup(view), /closes the previous checkout/);
  const first = buttons(view)[0].props.onClick();
  assert.equal(buttons(page.render())[0].props.children, "Loading...");
  await buttons(view)[0].props.onClick();
  await first;
  assert.equal(calls.length, 3);
  assert.ok(calls.every(call => call === saved));
  assert.deepEqual(page.redirects, ["abamobilebank://fresh"]);
  assert.equal(page.storage.size, 0);
});
test("a network timeout retains the retry operation across page reloads", async () => {
  const saved = { requestId: "retry-operation", attemptId: 41, quoteVersion: 1, retry: true };
  const storage = new Map();
  const first = pageHarness({
    loadInvoice: async () => invoice({ attemptId: 41, checkoutStarted: true }),
    createCheckoutOperation: () => saved,
    prepareCheckout: async () => { throw new Error("Temporary failure"); },
  }, undefined, storage);
  first.render();
  first.mount();
  await flush();
  await buttons(first.render())[0].props.onClick();
  assert.equal(storage.size, 1);
  let received;
  const second = pageHarness({
    loadInvoice: async () => invoice({ attemptId: 42, checkoutStarted: false }),
    createCheckoutOperation: () => { throw new Error("Must resume"); },
    prepareCheckout: async (value, signal, operation) => {
      received = operation;
      return { checkout: { id: 42, abapay_deeplink: "abamobilebank://fresh" } };
    },
  }, undefined, storage);
  second.render();
  second.mount();
  await flush();
  await buttons(second.render())[0].props.onClick();
  assert.equal(JSON.stringify(received), JSON.stringify(saved));
  assert.equal(storage.size, 0);
});
test("an unfinished retry remains actionable while ordinary checkout is blocked", async () => {
  const page = pageHarness({
    loadInvoice: async () => invoice({ canPay: false, attemptId: 41, checkoutStarted: true, retryRequestId: "pending" }),
    createCheckoutOperation: () => ({ requestId: "pending", attemptId: 41, quoteVersion: 1, retry: true }),
    prepareCheckout: async () => ({ updated: invoice({ canPay: false, paidCents: 3300, message: "Payment received." }) }),
  });
  page.render();
  page.mount();
  await flush();
  assert.equal(buttons(page.render())[0].props.children, "Pay Now");
  await buttons(page.render())[0].props.onClick();
  assert.equal(buttons(page.render()).length, 0);
  assert.match(renderToStaticMarkup(page.render()), /Payment received/);
  assert.equal(page.redirects.length, 0);
});
for (const [receiptAttemptId, showsReceipt] of [[42, true], [41, false]]) {
  test(`balance retry ${showsReceipt ? "shows the balance receipt" : "ignores the deposit receipt"}`, async t => {
    const page = pageHarness({
      loadInvoice: async () => invoice({ attemptId: 42, checkoutStarted: true, paidCents: 3300, dueCents: 7700 }),
      createCheckoutOperation: () => ({ requestId: "balance-retry", attemptId: 42, quoteVersion: 1, retry: true }),
      prepareCheckout: async () => ({ updated: invoice({ canPay: false, paidCents: 11000, balanceCents: 0,
        receipt: { attemptId: receiptAttemptId, amountCents: receiptAttemptId === 42 ? 7700 : 3300,
          reference: `QR-${receiptAttemptId}` } }) }),
    });
    t.after(() => page.unmount());
    page.render(); page.mount(); await flush();
    await buttons(page.render())[0].props.onClick();
    const html = renderToStaticMarkup(page.render());
    assert.equal(html.includes("Successful Payment"), showsReceipt);
    assert.equal(html.includes("QR-42"), showsReceipt);
    assert.doesNotMatch(html, /QR-41/);
    assert.deepEqual(page.redirects, []);
    if (showsReceipt) {
      assert.match(html, /\$77\.00/);
      buttons(page.render())[0].props.onClick();
      assert.match(renderToStaticMarkup(page.render()), /ITEM DETAIL/);
    }
  });
}
test("100% checkout uses full-payment wording without changing the invoice layout", async () => {
  const page = pageHarness({
    loadInvoice: async () => invoice({ depositPercent: 100, dueCents: 11000 }),
  });
  page.render();
  page.mount();
  await flush();
  const view = page.render();
  const html = renderToStaticMarkup(view);
  assert.match(html, /Full payment due now/);
  assert.match(html, /\$110.00/);
  assert.doesNotMatch(html, /Deposit due now/);
  assert.equal(buttons(view)[0].props.children, "Pay Now");
});
test("updated quotes display a review message and do not navigate until the next Pay click", async () => {
  let calls = 0;
  const page = pageHarness({
    loadInvoice: async () => invoice(),
    prepareCheckout: async (value) => {
      calls++;
      return calls === 1
        ? { updated: invoice({ version: 2, dueCents: 5500 }) }
        : {
            checkout: { abapay_deeplink: `abamobilebank://v${value.version}` },
          };
    },
  });
  page.render();
  page.mount();
  await flush();
  await buttons(page.render())[0].props.onClick();
  const view = page.render();
  const html = renderToStaticMarkup(view);
  assert.match(html, /Review the updated amount/);
  assert.match(html, /Deposit due now/);
  assert.match(html, /\$55.00/);
  assert.equal(buttons(view)[0].props.children, "Pay Now");
  assert.equal(page.redirects.length, 0);
  await buttons(view)[0].props.onClick();
  assert.deepEqual(page.redirects, ["abamobilebank://v2"]);
});
test("temporary checkout errors leave Pay available for retry", async () => {
  const page = pageHarness({
    loadInvoice: async () => invoice(),
    prepareCheckout: async () => {
      throw new Error("Temporary failure");
    },
  });
  page.render();
  page.mount();
  await flush();
  await buttons(page.render())[0].props.onClick();
  const view = page.render();
  assert.match(renderToStaticMarkup(view), /Temporary failure/);
  assert.equal(buttons(view)[0].props.disabled, false);
});

test("balance collection shows the amount due separately from the order total", async () => {
  const page = pageHarness({
    loadInvoice: async () =>
      invoice({
        purpose: "BALANCE",
        paidCents: 3300,
        dueCents: 7700,
        balanceCents: 7700,
      }),
  });
  page.render();
  page.mount();
  await flush();
  const view = page.render();
  const html = renderToStaticMarkup(view);
  assert.match(html, /Amount paid/);
  assert.match(html, /\$33.00/);
  assert.match(html, /Balance due/);
  assert.doesNotMatch(html, /Balance due now/);
  assert.match(html, /\$77.00/);
  assert.match(html, /\$110.00/);
  assert.doesNotMatch(html, /Deposit due now/);
  assert.equal(buttons(view).length, 1);
  assert.equal(buttons(view)[0].props.children, "Pay Now");
});

test("legacy invoices keep the original single Pay Now button without direct-sale rows", async () => {
  const page = pageHarness(
    {
      loadInvoice: async (id, kind) => {
        assert.equal(id, "216");
        assert.equal(kind, "legacy");
        return invoice({ kind: "legacy", dueCents: 11000 });
      },
    },
    { id: "216", kind: "legacy" },
  );
  page.render();
  page.mount();
  await flush();
  const view = page.render();
  const html = renderToStaticMarkup(view);
  assert.match(html, /Payment Method<\/div><div[^>]*>ABA Pay</);
  assert.doesNotMatch(
    html,
    /Deposit due now|Balance due now|Refresh payment status/,
  );
  assert.equal(buttons(view).length, 1);
  assert.equal(buttons(view)[0].props.children, "Pay Now");
});

test("returning from ABA still refreshes status and removes Pay after settlement", async () => {
  let loads = 0;
  const page = pageHarness({
    loadInvoice: async () =>
      ++loads === 1
        ? invoice()
        : invoice({
            canPay: false,
            paidCents: 11000,
            dueCents: 0,
            balanceCents: 0,
            message: "Payment received. Thank you.",
          }),
  });
  page.render();
  page.mount();
  await flush();
  assert.equal(buttons(page.render()).length, 1);
  page.documentEvents.visibilitychange();
  await flush();
  const view = page.render();
  assert.equal(loads, 2);
  assert.match(renderToStaticMarkup(view), /Payment received. Thank you./);
  assert.equal(buttons(view).length, 0);
});

test("invoice retains issue and due fields, showing missing dates without inventing today's date", async () => {
  const page = pageHarness({
    loadInvoice: async () =>
      invoice({ date: undefined, dueDate: "invalid-date" }),
  });
  page.render();
  page.mount();
  await flush();
  const html = renderToStaticMarkup(page.render());
  assert.match(html, /Issue Date/);
  assert.match(html, /Date Due/);
  assert.equal((html.match(/>—</g) || []).length, 2);
  assert.doesNotMatch(html, /Invalid Date/);
});

test("invoice renders billing details, dates, currency, and item amounts in the original invoice card", async () => {
  const page = pageHarness({
    loadInvoice: async () =>
      invoice({
        customerAddress: "Test address",
        customerVatNo: "TEST-VAT",
        date: "2026-10-01T20:00:00.000Z",
        dueDate: "2026-11-10T01:00:00.000Z",
        adjustments: [
          { label: "Discount", cents: -1000 },
          { label: "Transport fee", cents: 1000 },
        ],
      }),
  });
  page.render();
  page.mount();
  await flush();
  const html = renderToStaticMarkup(page.render());
  for (const text of [
    "Billed to",
    "Test Customer",
    "TEST-VAT",
    "Invoice Number",
    "02 Oct 2026",
    "10 Nov 2026",
    "AMOUNT (USD)",
    "$100.00",
    "Discount",
    "Transport fee",
    "−$10.00",
  ])
    assert.ok(html.includes(text), text);
  assert.match(html, /max-w-md bg-white rounded-3xl/);
  assert.doesNotMatch(html, /Test address|Seller address|Billing details/);
});
