import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import { test } from "node:test";
import { webcrypto } from "node:crypto";
import ts from "typescript";
const id = "a0000000-0000-4000-8000-000000000001";
const quote = (changes = {}) => ({
  success: true,
  bulkOrderId: "test-order",
  quoteVersion: 1,
  quote: {
    items: [
      { name: "Cleaning", option: "Standard", quantity: 2, amountCents: 10000 },
    ],
    discountCents: 0,
    fees: { additionalCents: 0, transportCents: 0, serviceCents: 0 },
    subtotalCents: 10000,
    vatCents: 1000,
  },
  totalCents: 11000,
  paidCents: 0,
  balanceCents: 11000,
  orderStatus: "PENDING",
  payment: { amountCents: 3300, purpose: "DEPOSIT", state: "READY" },
  ...changes,
});
function client(responses) {
  const requests = [];
  const timers = new Set();
  const source = readFileSync(
    new URL("../lib/payment-client.ts", import.meta.url),
    "utf8",
  );
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2020,
    },
  });
  const exports = {};
  runInNewContext(outputText, {
    exports,
    URL,
    AbortController,
    crypto: webcrypto,
    Date,
    process: { env: { NEXT_PUBLIC_API_BASE_URL: "https://mock.invalid/api/" } },
    setTimeout: (fn, delay) => {
      const timer = setTimeout(fn, delay);
      timers.add(timer);
      return timer;
    },
    clearTimeout: (timer) => {
      timers.delete(timer);
      clearTimeout(timer);
    },
    fetch: async (url, options) => {
      requests.push({ url, ...options });
      const response = responses.shift();
      assert.ok(response, "Unexpected network call");
      if (response instanceof Error) throw response;
      return { ok: !response.httpError, json: async () => response };
    },
  });
  return { ...exports, requests, timers };
}
test("direct-sale checkout accepts a current QR image and refuses expired or unsafe targets", () => {
  const api = client([]);
  const checkout = { abapay_deeplink: "abamobilebank://ababank.com?qrcode=test",
    qrImage: "data:image/png;base64,iVBORw0KGgo=", expiresAt: new Date(Date.now() + 60000).toISOString() };
  assert.equal(api.checkoutUrls(checkout).qr.image, checkout.qrImage);
  assert.equal(api.checkoutUrls(checkout).qr.compact, false);
  assert.equal(api.checkoutUrls({ ...checkout, qrImageLayout: "compact" }).qr.compact, true);
  assert.throws(() => api.checkoutUrls({ ...checkout, expiresAt: "2000-01-01" }), /unavailable/);
  assert.throws(() => api.checkoutUrls({ ...checkout, qrImage: "data:image/svg+xml,unsafe" }), /unavailable/);
  assert.throws(() => api.checkoutUrls({ ...checkout, abapay_deeplink: "javascript:alert(1)" }), /unavailable/);
});
test("opening an unpaid order fetches only details, with deposit separate from full VAT-inclusive total", async () => {
  const api = client([quote()]);
  const invoice = await api.loadInvoice(id, "direct");
  assert.equal(invoice.totalCents, 11000);
  assert.equal(invoice.dueCents, 3300);
  assert.equal(invoice.items[0].name, "Cleaning · Standard");
  assert.equal(invoice.canPay, true);
  assert.equal(api.requests.length, 1);
  assert.match(api.requests[0].url, /guest\/direct-sale-payment\//);
  assert.equal(api.timers.size, 0);
});
test("only web status responses supply a valid delay for the next check", async () => {
  const payment = { ...quote().payment, id: 41, qrChannel: "WEB", webCheckout: "AVAILABLE" };
  const api = client([20, 0, -1, "20", 20].map(nextCheckInMs => quote({ payment, nextCheckInMs })));
  for (const expected of [20, 0, undefined, undefined]) {
    const invoice = await api.loadInvoice(id, "direct", undefined, 41, true);
    assert.equal(invoice.nextCheckInMs, expected);
  }
  assert.equal((await api.loadInvoice(id, "direct")).nextCheckInMs, undefined);
});
test("direct checkout uses the displayed attempt and a stable request ID", async () => {
  const api = client([quote({ payment: { ...quote().payment, id: 41, started: false } }),
    { checkout_qr_url: "https://checkout.example/qr", id: 41 }]);
  const invoice = await api.loadInvoice(id, "direct");
  const operation = api.createCheckoutOperation(invoice);
  assert.match(operation.requestId, /^[0-9a-f-]{36}$/);
  assert.equal(operation.retry, false);
  await api.prepareCheckout(invoice, undefined, operation);
  assert.deepEqual(JSON.parse(api.requests[1].body), JSON.parse(JSON.stringify(operation)));
});
test("only an expired web QR uses renewal while an active web QR reopens", async () => {
  const payment = { ...quote().payment, id: 41, started: true, state: "OPEN" };
  const api = client([
    quote({ payment: { ...payment, qrChannel: "WEB", webCheckout: "AVAILABLE" } }),
    quote({ payment: { ...payment, qrChannel: "WEB", webCheckout: "EXPIRED" } }),
    quote({ payment: { ...payment, qrChannel: "PRINT", webCheckout: "PRINT_ONLY" } }),
    quote({ payment: { ...payment, qrChannel: "PRINT", webCheckout: "ADMIN_REQUIRED" } }),
  ]);
  const activeWeb = await api.loadInvoice(id, "direct");
  assert.equal(api.createCheckoutOperation(activeWeb).retry, false);
  const expiredWeb = await api.loadInvoice(id, "direct");
  assert.equal(expiredWeb.canPay, true);
  assert.equal(api.createCheckoutOperation(expiredWeb).retry, true);
  for (const message of [/printed invoice/, /sales representative/]) {
    const print = await api.loadInvoice(id, "direct");
    assert.equal(print.canPay, false);
    assert.match(print.message, message);
  }
  assert.equal(api.requests.every(request => request.method === "GET"), true);
});
test("web QR status requests scope verification and the receipt to the displayed attempt", async () => {
  const api = client([quote({ payment: null, paidCents: 3300, balanceCents: 7700,
    receipt: { attemptId: 41, amountCents: 3300 } })]);
  const result = await api.loadInvoice(id, "direct", undefined, 41, true);
  assert.equal(result.receipt.attemptId, 41);
  assert.equal(result.canPay, false);
  assert.match(api.requests[0].url, /checkout\/direct-sale\/.*\/status$/);
  assert.deepEqual(JSON.parse(api.requests[0].body), { attemptId: 41 });
});
test("an initiated checkout uses the retry endpoint and resumes each step with the same operation", async () => {
  const api = client([quote({ payment: { ...quote().payment, id: 41, started: true } }),
    { pending: true }, { pending: true }, { checkout: { id: 42, checkout_qr_url: "https://checkout.example/new" } }]);
  const invoice = await api.loadInvoice(id, "direct");
  const operation = api.createCheckoutOperation(invoice);
  assert.equal(operation.retry, true);
  assert.equal((await api.prepareCheckout(invoice, undefined, operation)).pending, true);
  assert.equal((await api.prepareCheckout(invoice, undefined, operation)).pending, true);
  assert.equal((await api.prepareCheckout(invoice, undefined, operation)).checkout.id, 42);
  assert.equal(new Set(api.requests.slice(1).map(request => request.body)).size, 1);
  assert.ok(api.requests.slice(1).every(request => request.url.endsWith("/retry")));
});
test("a blocked customer retry can resume from server metadata after a reload", async () => {
  const requestId = "b0000000-0000-4000-8000-000000000002";
  const api = client([quote({ checkoutBlocked: true,
    payment: { ...quote().payment, id: 41, started: true, state: "CLOSING", retryRequestId: requestId } }),
  { pending: true }]);
  const invoice = await api.loadInvoice(id, "direct");
  assert.equal(invoice.canPay, false);
  const operation = api.createCheckoutOperation(invoice);
  assert.equal(operation.requestId, requestId);
  assert.equal((await api.prepareCheckout(invoice, undefined, operation)).pending, true);
});

test("a confirmed QR rejection refreshes the same invoice and allows a deliberate new attempt", async () => {
  const payment = { ...quote().payment, id: 41 };
  const message = "The payment QR could not be created. You can try again.";
  const api = client([quote({ payment }),
    { success: false, code: "DIRECT_SALE_QR_NOT_CREATED", message },
    quote({ payment: { ...payment, id: 42, state: "READY", started: false } }),
    { id: 42 }]);
  const invoice = await api.loadInvoice(id, "direct");
  const first = api.createCheckoutOperation(invoice);
  const result = await api.prepareCheckout(invoice, undefined, first);
  assert.equal(result.message, message);
  assert.equal(result.updated.canPay, true);
  assert.equal(result.updated.id, invoice.id);
  assert.equal(api.requests.filter(request => request.method === "POST").length, 1);
  const next = api.createCheckoutOperation(result.updated);
  assert.equal(next.retry, false);
  assert.equal(next.attemptId, 42);
  assert.notEqual(next.requestId, first.requestId);
  assert.equal((await api.prepareCheckout(result.updated, undefined, next)).checkout.id, 42);
  assert.ok(api.requests.at(-1).url.endsWith("/" + id));
});
test("a payment discovered during retry refreshes the invoice without starting a balance payment", async () => {
  const api = client([quote({ payment: { ...quote().payment, id: 41, started: true } }),
    { updated: true }, quote({ paidCents: 3300, balanceCents: 7700, payment: null,
      receipt: { attemptId: 41, amountCents: 3300, reference: "QR-41" } })]);
  const invoice = await api.loadInvoice(id, "direct");
  const result = await api.prepareCheckout(invoice, undefined, api.createCheckoutOperation(invoice));
  assert.equal(result.updated.canPay, false);
  assert.equal(result.updated.paidCents, 3300);
  assert.equal(result.updated.receipt?.reference, "QR-41");
  assert.ok(api.requests.at(-1).url.endsWith("/detail?attemptId=41"));
  assert.equal(api.requests.filter(request => request.method === "POST").length, 1);
});
test("retry transport failure does not turn into a different request or fall back to a cached URL", async () => {
  const api = client([quote({ payment: { ...quote().payment, id: 41, started: true } }),
    new Error("timeout"), { pending: true }]);
  const invoice = await api.loadInvoice(id, "direct");
  const operation = api.createCheckoutOperation(invoice);
  await assert.rejects(api.prepareCheckout(invoice, undefined, operation), /Unable to connect/);
  await api.prepareCheckout(invoice, undefined, operation);
  assert.equal(api.requests[1].body, api.requests[2].body);
  assert.equal(api.requests[1].url, api.requests[2].url);
});
test("100% invoice retains its agreed percentage and requests the full quoted amount", async () => {
  const api = client([
    quote({
      quote: { ...quote().quote, depositPercent: 100 },
      payment: { amountCents: 11000, purpose: "DEPOSIT", state: "READY" },
    }),
  ]);
  const invoice = await api.loadInvoice(id, "direct");
  assert.equal(invoice.depositPercent, 100);
  assert.equal(invoice.dueCents, invoice.totalCents);
  assert.equal(invoice.canPay, true);
});
test("Pay sends the displayed version, and does not cache checkout URLs across clicks", async () => {
  const api = client([
    quote(),
    { success: true, abapay_deeplink: "abamobilebank://first" },
    { success: true, abapay_deeplink: "abamobilebank://second" },
  ]);
  const invoice = await api.loadInvoice(id, "direct");
  assert.equal(
    (await api.prepareCheckout(invoice)).checkout.abapay_deeplink,
    "abamobilebank://first",
  );
  assert.equal(
    (await api.prepareCheckout(invoice)).checkout.abapay_deeplink,
    "abamobilebank://second",
  );
  assert.equal(api.requests[1].method, "POST");
  assert.deepEqual(JSON.parse(api.requests[1].body), { quoteVersion: 1 });
});
test("invoice fields preserve saved dates and full line totals, with discounts and fees before VAT", async () => {
  const api = client([
    quote({
      invoiceNumber: "DS-test-order",
      issuedAt: "2026-10-01T08:00:00.000Z",
      dueAt: "2026-11-10T01:00:00.000Z",
      customer: {
        name: "Test Customer",
        address: "Test address",
        vatNo: "TEST-VAT",
      },
      quote: {
        items: [{ name: "Cleaning", quantity: 2, amountCents: 10000 }],
        discountCents: 1000,
        fees: { additionalCents: 0, transportCents: 300, serviceCents: 200 },
        subtotalCents: 9500,
        vatCents: 950,
      },
      totalCents: 10450,
      balanceCents: 10450,
      payment: { amountCents: 3135, purpose: "DEPOSIT", state: "READY" },
    }),
  ]);
  const value = await api.loadInvoice(id, "direct");
  assert.equal(value.orderId, "DS-test-order");
  assert.equal(value.customer, "Test Customer");
  assert.equal(value.customerAddress, "Test address");
  assert.equal(value.customerVatNo, "TEST-VAT");
  assert.equal(value.date, "2026-10-01T08:00:00.000Z");
  assert.equal(value.dueDate, "2026-11-10T01:00:00.000Z");
  assert.equal(value.items[0].amountCents, 10000);
  assert.equal(
    value.items[0].amountCents +
      value.adjustments.reduce((sum, row) => sum + row.cents, 0),
    value.subtotalCents,
  );
  assert.equal(value.totalCents, value.subtotalCents + value.vatCents);
  assert.equal(value.vatPercent, 10);
  assert.equal(value.dueCents, 3135);
});
test("legacy issue dates use creation rather than checkout and expiry is not an invoice due date", async () => {
  const api = client([
    {
      data: {
        type: "GENERAL",
        status: "PENDING",
        amount: 100,
        vatFee: 10,
        total: 110,
        createdAt: "2026-10-01T08:00:00.000Z",
        tranInitDate: "2026-10-02T08:00:00.000Z",
        expireDate: "2099-11-10",
      },
    },
  ]);
  const value = await api.loadInvoice("1", "legacy");
  assert.equal(value.orderId, "PL-1");
  assert.equal(value.date, "2026-10-01T08:00:00.000Z");
  assert.equal(value.dueDate, undefined);
  assert.equal(value.expiry, "2099-11-10");
  assert.equal(value.items[0].amountCents, 10000);
  assert.equal(value.vatPercent, undefined);
});
test("zero VAT retains its actual rate and total on legacy payment requests", async () => {
  const api = client([
    {
      data: {
        type: "GENERAL",
        status: "PENDING",
        amount: 100,
        vat: 0,
        vatFee: 0,
        total: 100,
      },
    },
  ]);
  const value = await api.loadInvoice("1", "legacy");
  assert.equal(value.vatPercent, 0);
  assert.equal(value.vatCents, 0);
  assert.equal(value.totalCents, 10000);
});
test("stale quotes fetch new details and require another Pay call before checkout", async () => {
  const api = client([
    quote(),
    { httpError: true, code: "DIRECT_SALE_STALE_QUOTE" },
    quote({
      quoteVersion: 2,
      payment: { amountCents: 5500, purpose: "DEPOSIT", state: "READY" },
    }),
  ]);
  const result = await api.prepareCheckout(await api.loadInvoice(id, "direct"));
  assert.equal(result.updated.version, 2);
  assert.equal(result.updated.dueCents, 5500);
  assert.equal(api.requests.filter((r) => r.method === "POST").length, 1);
  assert.equal("checkout" in result, false);
});
test("same-amount replacement still requires version review", async () => {
  const api = client([
    quote(),
    { httpError: true, code: "DIRECT_SALE_STALE_QUOTE" },
    quote({ quoteVersion: 2 }),
  ]);
  const result = await api.prepareCheckout(await api.loadInvoice(id, "direct"));
  assert.equal(result.updated.version, 2);
  assert.equal(result.updated.dueCents, 3300);
});
for (const [title, changes] of [
  ["paid", { paidCents: 11000, balanceCents: 0, payment: null }],
  ["deposit received", { paidCents: 3300, balanceCents: 7700, payment: null }],
  [
    "full payment followed by an added balance awaiting a link",
    {
      quote: { ...quote().quote, depositPercent: 100 },
      totalCents: 16500,
      paidCents: 11000,
      balanceCents: 5500,
      payment: null,
    },
  ],
  ["blocked", { checkoutBlocked: true }],
  ["cancelled", { orderStatus: "CANCELLED" }],
  [
    "closed",
    { payment: { amountCents: 3300, purpose: "DEPOSIT", state: "CLOSED" } },
  ],
])
  test(`${title} does not offer another charge`, async () => {
    const api = client([quote(changes)]);
    const invoice = await api.loadInvoice(id, "direct");
    assert.equal(invoice.canPay, false);
    if (changes.payment === null) {
      assert.equal(invoice.balanceCents, changes.balanceCents);
      assert.equal(
        invoice.message,
        changes.balanceCents > 0
          ? "Payment received. Your balance payment link is not available yet."
          : "Payment received. Thank you.",
      );
    }
    await assert.rejects(api.prepareCheckout(invoice));
    assert.equal(api.requests.length, 1);
  });
test("completed orders may pay only the issued balance, without VAT being added twice", async () => {
  const api = client([
    quote({
      orderStatus: "COMPLETED",
      paidCents: 3300,
      balanceCents: 7700,
      payment: { amountCents: 7700, purpose: "BALANCE", state: "READY" },
    }),
  ]);
  const invoice = await api.loadInvoice(id, "direct");
  assert.equal(invoice.canPay, true);
  assert.equal(invoice.dueCents, 7700);
  assert.equal(invoice.totalCents, 11000);
});
test("network errors and provider failures are retryable and clear timeouts", async () => {
  const api = client([
    quote(),
    new Error("connection lost"),
    { status: false, code: "ERROR", message: "Please retry" },
    { success: true, abapay_deeplink: "abamobilebank://success" },
  ]);
  const invoice = await api.loadInvoice(id, "direct");
  await assert.rejects(api.prepareCheckout(invoice), /Unable to connect/);
  await assert.rejects(api.prepareCheckout(invoice), /Please retry/);
  assert.equal(
    (await api.prepareCheckout(invoice)).checkout.abapay_deeplink,
    "abamobilebank://success",
  );
  assert.equal(api.timers.size, 0);
});
test("legacy links keep the old endpoints and safely handle null customers/coupons", async () => {
  const legacy = {
    status: true,
    data: {
      type: "COUPON",
      status: "PENDING",
      amount: 1.15,
      vatFee: 0.11,
      total: 1.26,
      user: null,
      coupons: null,
    },
  };
  const api = client([
    legacy,
    legacy,
    { status: true, data: { abapay_deeplink: "abamobilebank://legacy" } },
  ]);
  const invoice = await api.loadInvoice("292", "legacy");
  assert.equal(invoice.customer, "Customer");
  assert.equal(invoice.totalCents, 126);
  assert.equal(invoice.items.length, 0);
  await api.prepareCheckout(invoice);
  assert.match(api.requests[2].url, /checkout\/payment-link\/rest\/292$/);
});
test("legacy changes are shown before checkout and missing totals never become free payments", async () => {
  const api = client([
    {
      data: {
        type: "GENERAL",
        status: "PENDING",
        amount: 1,
        vatFee: 0.1,
        total: 1.1,
      },
    },
    {
      data: {
        type: "GENERAL",
        status: "PENDING",
        amount: 2,
        vatFee: 0.2,
        total: 2.2,
      },
    },
    { data: { amount: 1, total: null } },
  ]);
  const result = await api.prepareCheckout(
    await api.loadInvoice("1", "legacy"),
  );
  assert.equal(result.updated.totalCents, 220);
  await assert.rejects(api.loadInvoice("2", "legacy"), /amount is unavailable/);
});
test("invalid link identifiers make no requests and unsafe redirects are rejected", async () => {
  const api = client([]);
  await assert.rejects(api.loadInvoice("../private", "direct"));
  await assert.rejects(api.loadInvoice("", "legacy"));
  assert.equal(api.requests.length, 0);
  assert.throws(() =>
    api.checkoutUrls({
      abapay_deeplink: "javascript:alert(1)",
      checkout_qr_url: "http://unsafe.test",
    }),
  );
  assert.equal(
    api.checkoutUrls({ checkout_qr_url: "https://example.test/qr" }).fallback,
    "https://example.test/qr",
  );
});

test("receipt lookups match the viewed attempt and ignore another attempt or an older API response", async () => {
  const receipt = { attemptId: 41, amountCents: 3300, reference: "qr-41", paidAt: null };
  const api = client([quote({ receipt }), quote({ receipt }), quote()]);
  const confirmed = await api.loadInvoice(id, "direct", undefined, 41);
  assert.match(api.requests[0].url, /detail\?attemptId=41$/);
  assert.equal(confirmed.receipt.amountCents, 3300);
  assert.equal(confirmed.receipt.paidAt, undefined);
  assert.equal((await api.loadInvoice(id, "direct", undefined, 42)).receipt, undefined);
  assert.equal((await api.loadInvoice(id, "direct", undefined, 41)).receipt, undefined);
});
